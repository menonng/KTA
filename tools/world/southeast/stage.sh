set -e; : "${REPO:?}"; cd "${WORK:?}"; W=$REPO; B=bin1  # (the built kta-datatool and examples)
rm -rf out2 stage; $B/mapjoin $W/web/public/data/tiles seoul out1 out2 se labels.txt
cp -r out2 stage; cp river/seoul.river.json stage/
D="$B/kta-datatool"; for i in 1 2 3; do
$D --patch-roads stage/tiles seoul ways 2>&1 | tail -4
$D --patch-roadgaps stage/tiles seoul data-src/osm/se.osm 2>&1 | tail -4; done
$D --patch-roadclear stage/tiles seoul 2>&1 | tail -3
$D --patch-passages stage/tiles seoul se_buildings.tsv se_passages.json 2>&1 | tail -4
$D --patch-mouths stage/tiles seoul 2>&1 | tail -4
rm -rf final; export EXITS="9602.8,5524.4>9602.8,5526.4,0.32 8789.8,5804.6>8786.2,5806.0,5.08"; $B/mapjoin $W/web/public/data/tiles seoul stage final se
