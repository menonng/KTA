set -e; : "${REPO:?}"; cd "${WORK:?}"
KTA_TILE=1000 KTA_EXTENT=se_extent.json KTA_BIZ=se_stores.tsv nice -n 8 bin1/kta-datatool in/seoul.osm out1 seoul gen se_buildings.tsv se_trees.tsv > dt1.log 2>&1; tail -1 dt1.log
(cd $REPO; python3 -I tools/world/signreuse.py data-src/gen/seoul.signreq.json web/public/data/seoul.signs.json $WORK/gen/seoul.signreq.json $WORK/labels.txt)
bash $REPO/tools/world/southeast/stage.sh 2>&1 | tail -3 | cut -c1-250; python3 $REPO/tools/world/southeast/install.py
