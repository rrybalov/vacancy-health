"""Coordinates for facilities and shelters the directory has no location for, plus ZIP centers.
Run in the folder holding addr.parquet and pl.parquet (see overture-download.py):
  python geocode.py <allegheny_bh_providers.json>
Writes geo.json (scripts/inputs/geocodes.json) and zips.json. src/data/zips.json keeps only [lat, lng]."""
import sys
import pyarrow.parquet as pq,json,re,collections as C,statistics as S
T=pq.read_table('addr.parquet').to_pydict()
AB={'street':'st','avenue':'ave','road':'rd','boulevard':'blvd','drive':'dr','lane':'ln','place':'pl','highway':'hwy','extension':'ext','west':'w','east':'e','north':'n','south':'s','first':'1st','second':'2nd','third':'3rd','fourth':'4th','fifth':'5th','sixth':'6th','seventh':'7th','pike':'pike'}
def n(s):
    s=re.sub(r"[.'’]",'',(s or '').lower());return ' '.join(AB.get(w,w) for w in s.split())
idx=C.defaultdict(list);z=C.defaultdict(list)
for num,st,pc,b in zip(T['number'],T['street'],T['postcode'],T['bbox']):
    pc=(pc or '')[:5];xy=(b['xmin'],b['ymin'])
    if pc:z[pc].append(xy)
    idx[(num or '').lower(),n(st)].append((pc,xy))
P=pq.read_table('pl.parquet').to_pylist()
for q in P:
    for a in q['addresses'] or []:
        m=re.match(r'(\d+)(?:-\d+)? (.+?)(?:,| ste\b| suite\b| fl\b| #|$)',(a['freeform'] or '').lower());pc=(a['postcode'] or '')[:5]
        if not re.fullmatch(r'\d{5}',pc):continue
        xy=(q['bbox']['xmin'],q['bbox']['ymin']);z[pc].append(xy)
        if m: idx[m[1],n(m[2])].append((pc,xy))
print(len(z),'zips')
Z={k:[round(S.median(p[1] for p in v),4),round(S.median(p[0] for p in v),4),len(v)] for k,v in z.items() if len(v)>=5 and k[:2] in('15','16','17','18','19')}
json.dump(Z,open('zips.json','w'))
bystreet=C.defaultdict(list)
for (a,s),v in idx.items():
    for pc,xy in v: bystreet[s,pc].append((a,xy))
d=json.load(open(sys.argv[1]))
items=[(f['facility_id'],f['name'],f['address']['street'],f['address']['zip']) for f in d['facilities'] if any(p['domain']=='SUD' for p in f['programs']) and not(f['geo'] and f['geo'].get('lat'))]
items+=[('sh1','','700 Second Ave','15219'),('sh2','','6140 Station St','15206'),('sh3','','523 Sinclair St','15132'),('sh5','','1601 Fifth Ave','15219'),('sh6','','903 Watson St','15219'),('sh7','','234 Voeghtly St','15212'),('sh8','','2934 Smallman St','15201'),('sh9','','1601 Brighton Rd','15212')]
import math
def dist(a,b):return math.hypot((a[0]-b[0])*85,(a[1]-b[1])*111)
G={}
for id,name,st,zp in items:
    m=re.match(r"(\d+)(?:-\d+)?(?: 1/2)? (.+?)(?:,| \(|$)",st or '');r=None
    if m:
        num,s=m[1],n(m[2]);s=re.sub(r' (suite|floor|sixth).*','',s)
        cand=idx.get((num,s),[])
        c=Z.get(zp)
        ex=[x for x in cand if x[0]==zp] or ([x for x in cand if dist(x[1],(c[1],c[0]))<8] if c else [])
        if ex:r=(ex[0][1],'address')
        else:
            near=[(abs(int(re.sub(r'\D','',a) or 0)-int(num)),xy) for a,xy in bystreet.get((s,zp),[])]
            if near and min(near)[0]<=100:r=(min(near)[1],'street')
    if not r and zp in Z:r=((Z[zp][1],Z[zp][0]),'zip')
    if r:G[id]={'lat':round(r[0][1],5),'lng':round(r[0][0],5),'precision':r[1]}
    if not r or r[1]=='zip':print(id,name[:35],'|',st,zp,r and r[1])
json.dump(G,open('geo.json','w'),indent=0);print(C.Counter(v['precision'] for v in G.values()),len(items))
