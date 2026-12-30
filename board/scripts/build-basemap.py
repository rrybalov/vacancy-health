"""Builds public/map/*.json from the parquet files overture-download.py saves in the current folder.
Needs pyarrow and shapely."""
import pathlib
import pyarrow.parquet as pq,json,shapely as sh,collections as C
from shapely import wkb
from shapely.geometry import mapping,box
from shapely.ops import linemerge,unary_union
O=str(pathlib.Path(__file__).parent.parent/'public'/'map')+'/'
def rd(o,n):
    if isinstance(o,(list,tuple)):
        return [rd(x,n) for x in o] if o and isinstance(o[0],(list,tuple)) else [round(v,n) for v in o]
    return o
def feat(g,p,n=4):
    m=mapping(g);return {'type':'Feature','properties':p,'geometry':{'type':m['type'],'coordinates':rd(m['coordinates'],n)}}
def save(n,F):
    s=json.dumps({'type':'FeatureCollection','features':F},separators=(',',':'),ensure_ascii=False);open(O+n+'.json','w').write(s);print(n,len(F),len(s)//1024,'KB')
rows=lambda f:pq.read_table(f+'.parquet').to_pylist()
F=[];al=None
for r in rows('county'):
    if r['subtype']!='county' or r['class']!='land':continue
    g=wkb.loads(r['geometry']);nm=r['names']['primary']
    a=nm.startswith('Allegheny') and r['region']=='US-PA'
    if a: al=g
    F.append(feat(g.simplify(.0004 if a else .002),{'n':nm,'a':int(a),'pa':int(r['region']=='US-PA')},4))
save('counties',F)
A=al.buffer(.08);
W=[wkb.loads(r['geometry']) for r in rows('water')]
W=unary_union([w for w in W if w.geom_type in('Polygon','MultiPolygon')]).intersection(box(-80.75,40,-79.4,40.85)).simplify(.00015)
ps=[p for p in (W.geoms if hasattr(W,'geoms') else [W]) if p.area>2e-6]
# One polygon for a whole river system breaks the map's triangulation, so cut it into small cells.
ps=[q for p in ps for i in range(28) for j in range(18)
    for q in getattr(sh.make_valid(p.intersection(box(-80.75+i*.05,40+j*.05,-80.7+i*.05,40.05+j*.05))),'geoms',[p.intersection(box(-80.75+i*.05,40+j*.05,-80.7+i*.05,40.05+j*.05))]) if q.geom_type=='Polygon' and q.area>1e-8]
save('water',[feat(p,{},4) for p in ps])
F=[];B=C.defaultdict(list)
for r in rows('road'):B[{'trunk':'motorway'}.get(r['class'],r['class'])].append(wkb.loads(r['geometry']))
for k,v in B.items():
    g=unary_union(v).intersection(A);g=linemerge([x for x in getattr(g,'geoms',[g]) if x.geom_type=='LineString']);g=g.simplify(.00018)
    g=sh.MultiLineString([x for x in g.geoms if x.length>.0008]);F.append(feat(g,{'c':k},4))
save('roads',F)
v=[wkb.loads(r['geometry']).simplify(.002) for r in rows('roadpa')]
g=linemerge(unary_union(v)).simplify(.003);g=sh.MultiLineString([x for x in g.geoms if x.length>.02]);save('highways',[feat(g.difference(A),{},3)])
F=[]
for r in rows('loc'):
    g=wkb.loads(r['geometry']);inA=al.contains(g);n=r['names']['primary']
    if r['subtype']=='locality' and (r['class']=='city' or (r['class'] =='town' and r['region']=='US-PA') or (inA and r['class'] in('town','village'))): k='city' if n=='Pittsburgh' else 'big' if r['class']=='city' else 'town' if r['class']=='town' else 'village'
    elif r['subtype']=='neighborhood' and inA: k='hood'
    else: continue
    F.append(feat(g,{'n':n,'k':k},4))
save('places',F);print(C.Counter(f['properties']['k'] for f in F),[f['properties']['n'] for f in F if f['properties']['k']=='big'])
