import duckdb,time
c=duckdb.connect(config={'custom_user_agent':'station-reference-fetch/1.0'}); c.execute("install httpfs;load httpfs;install spatial;load spatial")
t=time.time()
k=['https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'+l.strip() for l in open('ov_keys.txt')]
c.execute("set variable u="+repr(k))
c.execute("""copy (select id, names.primary as name, height, num_floors, min_height, class, subtype, is_underground, has_parts, sources, ST_AsText(geometry) as wkt
 from read_parquet(getvariable('u'))
 where bbox.xmin>126.985 and bbox.xmax<127.118 and bbox.ymin>37.484 and bbox.ymax<37.547) to 'ov_b.parquet' (format parquet)""")
print(time.time()-t)
print(c.execute("select count(*), count(height), count(num_floors) from 'ov_b.parquet'").fetchall())
print(c.execute("select sources[1].dataset d, count(*), count(height), count(num_floors) from 'ov_b.parquet' group by d").fetchall())
