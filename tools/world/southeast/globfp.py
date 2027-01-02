import duckdb,glob
c=duckdb.connect();c.execute('install spatial;load spatial')
fs=[f for d in 'ab' for f in glob.glob(f'glo/{d}/**/*.shp',recursive=True)]
q=' union all by name '.join(f"select * from st_read('{f}') where st_intersects(geom, st_makeenvelope(126.985,37.484,127.118,37.548))" for f in fs)
c.execute(f"copy (select * exclude geom, st_astext(geom) wkt from ({q})) to 'glo.parquet' (format parquet)")
print(c.execute("describe select * from 'glo.parquet'").fetchall()); print(c.execute("select count(*) from 'glo.parquet'").fetchall()); print(c.execute("select * from 'glo.parquet' limit 3").fetchall())
