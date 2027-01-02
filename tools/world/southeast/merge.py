import os
REPO=os.environ.get('REPO','.')  # (run from the work folder: README.md)
import json,subprocess,collections
D=REPO+'/web/public/data/seoul.'; git=lambda f: json.loads(subprocess.check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/seoul.'+f]))
def put(f,d): json.dump(d,open(D+f,'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
a,b=git('complexes.json'),json.load(open('geo/complexes.json')); a['flat']+=b['flat']; a['count']+=b['count']; put('complexes.json',a)
a,b=git('uses.json'),json.load(open('geo/uses.json'))
# (the numbers of the markets go on)
i=m=0
while i<len(a['arcades']): m=max(m,a['arcades'][i+2]%100); i+=3+2*int(a['arcades'][i])
i=0
while i<len(b['arcades']): b['arcades'][i+2]+=m+1; i+=3+2*int(b['arcades'][i])
for k in('fuel','restyle','sites','arcades'): a[k]+=b[k]
t=',\n'.join(json.dumps(k)+':'+json.dumps(v,separators=(',',':')) for k,v in a.items()); open(D+'uses.json','w').write('{'+t+'}\n'); json.load(open(D+'uses.json'))
t=subprocess.check_output(['git','-C',REPO,'show','1d96b3ca:web/public/data/seoul.parks.json']).decode(); a,b=json.loads(t),json.load(open('geo/parks.json')); h={tuple(x['b']) for x in a['blocks']}; n=[x for x in b['blocks'] if tuple(x['b']) not in h]; print('park blocks',len(n),'of',len(b['blocks']))
k=t.rindex(']}'); k=len(t[:k].rstrip()); open(D+'parks.json','w',encoding='utf8').write(t[:k]+''.join(',\n'+json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in n)+t[k:])
json.load(open(D+'parks.json'))
