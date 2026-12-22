import re,sys
p='docs/implementation-plan.md'
s=open(p).read()
while '<<<<<<< ' in s:
  a=s.index('<<<<<<< '); a2=s.index('\n',a)+1; m=s.index('=======\n',a); e=s.index('>>>>>>> ',m); eol=s.index('\n',e)+1
  head=s[a2:m]; theirs=s[m+8:e]
  def secs(t): return [x for x in re.split(r'(?m)^(?=### )', t) if x.strip()]
  allp=secs(head)+secs(theirs)
  def num(x):
    mm=re.match(r'### \S+ \((\d+)\)',x); return int(mm.group(1)) if mm else 999
  allp.sort(key=num)
  s=s[:a]+''.join(x.rstrip('\n')+'\n\n' for x in allp).rstrip('\n')+'\n'+s[eol:]
open(p,'w').write(s)
