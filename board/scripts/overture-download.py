"""Saves the Overture Maps extracts we use as parquet files in the current folder. Needs pyarrow.
Usage: python overture-download.py addr|pl|div|loc|water|road|roadpa|streets"""
import pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq, os, time,sys
p=os.environ.get('HTTPS_PROXY')
s=fs.S3FileSystem(anonymous=True,region='us-west-2',**({'proxy_options':p} if p else {}))
R='overturemaps-us-west-2/release/2026-12-16.0/'
def q(theme,typ,cols,b,extra=None,out=None):
    t=time.time();d=ds.dataset(R+f'theme={theme}/type={typ}/',filesystem=s,format='parquet')
    if cols is None: print(typ,d.schema.names)
    f=(pc.field('bbox','xmin')<b[2])&(pc.field('bbox','xmax')>b[0])&(pc.field('bbox','ymin')<b[3])&(pc.field('bbox','ymax')>b[1])
    if extra is not None:f=f&extra
    T=d.to_table(columns=cols,filter=f);pq.write_table(T,out+'.parquet');print(out,T.num_rows,round(time.time()-t),'s',flush=True)
PA=(-80.55,39.7,-76.2,42.2); AL=(-80.75,40.0,-79.4,40.85)
j=sys.argv[1]
if j=='addr': q('addresses','address',['number','street','postcode','bbox'],PA,(pc.field('country')=='US'),'addr')
if j=='div': q('divisions','division_area',['names','subtype','class','region','country','geometry','bbox'],(-81.5,39.2,-76,42.4),pc.field('subtype').isin(['county','region']),'county')
if j=='loc': q('divisions','division',['names','subtype','class','region','population','geometry','bbox'],(-81.2,39.5,-76,42.3),None,'loc')
if j=='water': q('base','water',['subtype','class','names','geometry','bbox'],AL,pc.field('subtype').isin(['river','lake','reservoir']),'water')
if j=='road': q('transportation','segment',['class','names','geometry','bbox'],AL,pc.field('class').isin(['motorway','trunk','primary','secondary']),'road')
if j=='roadpa': q('transportation','segment',['class','names','geometry','bbox'],(-81.2,39.5,-76,42.3),pc.field('class').isin(['motorway','trunk']),'roadpa')
if j=='pl': q('places','place',['names','addresses','bbox'],(-80.9,39.6,-76,42.3),None,'pl')
if j=='streets': q('transportation','segment',['class','names','geometry','bbox'],(-80.40,40.17,-79.66,40.70),pc.field('subtype')=='road','streets')
