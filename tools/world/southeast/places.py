import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import json,subprocess
F=REPO+'/web/public/data/seoul.places.json'; a=json.loads(subprocess.check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/seoul.places.json'])); o=json.load(open('out1/seoul.places.json'))
seen=set(); add=[]
for p in o['places']:
    if p['k']=='school' and not p['n'] and not p['poly']: continue
    k=(p['k'],p['n'])
    if p['n'] and k in seen and not p['poly']: continue
    seen.add(k); add.append(p)
a['places']+=add; a['portals']+=o['portals']; json.dump(a,open(F,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print(len(add))
