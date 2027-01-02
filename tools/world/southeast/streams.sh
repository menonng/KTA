: "${REPO:?}"; cd "${WORK:?}"; W=$REPO
(cd $W; $WORK/bin1/stream_dump web/public/data/tiles seoul $WORK/stream_pts.txt > $WORK/stream_dump.json)
venv/bin/python -I $W/tools/world/streams_geo.py --southeast streams_old.json streams_water.osm survey0.json stream_dump.json steps.json $W/web/public/data/seoul.streams.json > streams.log 2>&1; tail -1 streams.log
(cd $W; $WORK/bin1/streamcheck web/public/data/tiles seoul web/public/data/seoul.streams.json 2>&1 | grep 'stuck\|corner in')
