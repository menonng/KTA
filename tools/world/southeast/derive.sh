set -e; : "${REPO:?}"; cd "${WORK:?}"; W=$REPO; D=$W/web/public/data; L=final/tiles
rm -rf plain/tiles; mkdir -p plain/tiles; cp $L/* plain/tiles/; cp final/seoul.tiles.json $D/seoul.riverbank.json $D/seoul.riversdf.png $D/seoul.river.json $D/seoul.terrain.bin plain/
LAND=$D/seoul.terrain.bin nice bin1/complex_geo $L seoul se_complex.txt geo/complexes.json 2>&1 | grep '^complexes'
nice bin1/uses_geo $L seoul se_uses.txt geo/uses.json 2>&1 | tail -1
OBS=geo/parkobs.txt nice bin1/park_geo plain/tiles seoul se_parks.txt geo/complexes.json geo/parks.json 2>&1 | tail -6 | head -1
python3 $REPO/tools/world/southeast/merge.py; python3 $REPO/tools/world/southeast/places.py
cp geo/complexes.json plain/seoul.complexes.json; cp geo/uses.json plain/seoul.uses.json
DUMP=ru.jsonl BEFORE=1 bin1/realuse plain seoul > /dev/null 2>&1; venv/bin/python -I $W/tools/world/realuse.py rosm ru.jsonl ru.json ru_names.tsv | tail -1
python3 - <<P
import json,subprocess
D='$REPO/web/public/data/seoul.realuse.json'; a=json.loads(subprocess.check_output(['git','-C','$REPO','show','1d96b3ca:web/public/data/seoul.realuse.json'])); b=json.load(open('ru.json')); a['flat']+=b['flat']; a['grounds']+=b['grounds']; json.dump(a,open(D,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
P
bin1/mapdump $D/tiles seoul > mapall.jsonl; venv/bin/python $REPO/tools/world/southeast/plains.py; venv/bin/python $W/tools/world/wildground.py mapall.jsonl $D/seoul | tail -1
bash $REPO/tools/world/southeast/streams.sh
