import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import json,os,shutil,glob
D=REPO+'/web/public/data/'; m=D+'seoul.tiles.json'
t=open(m).read(); raw=t; j=json.loads(t)
old=[e for e in j['tiles'] if '/seoul_se_' not in e['file']]
for f in glob.glob(D+'tiles/seoul_se_*.bin'): os.remove(f)
new=json.load(open('final/seoul.tiles.json'))['tiles']
for e in new: shutil.copy('final/'+e['file'],D+e['file']); assert os.path.getsize(D+e['file'])==e['bytes']
f=lambda e:'{"ix":%d,"iz":%d,"file":"%s","bytes":%d}'%(e['ix'],e['iz'],e['file'],e['bytes'])
head=raw[:raw.index('[{')+1]; open(m,'w').write(head+','.join(map(f,old+new))+']}'+('\n' if raw.endswith('\n') else ''))
print(len(old),len(new),sum(e['bytes'] for e in new)/1e6)
