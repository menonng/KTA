import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The metal-clad building on 양화로 (as it was in January 2024): plan and heights at once, held loosely to the
# map's plot (24 m along the avenue, 15 m deep). u along 양화로 from the plot's near corner, d towards the road.
from solve import *
W,H=1920,1095
o=[(508,410,'uL','Hm','dL'),(485,772,'uL','B','dL'),(1030,305,'uP','Hm','dP'),(1022,738,'uP','B','dP'),(1157,125,'uT','Ht','dT'),(1157,722,'uT','B','dT'),
(874,265,'uK','Ht','dK'),(1230,175,'uQ','Ht','dQ'),(1230,735,'uQ','B','dQ'),(1385,270,'uR','Ht','dR'),(1392,765,'uR','B','dR'),(805,1072,'pu',0,'pd'),(805,1014,'pu',1.65,'pd'),
(740,350,'uM','Hm','dM'),(740,757,'uM','B','dM'),(1010,200,'uJ','Ht','dJ')]
pr={'uL':(-1,2),'dL':(7,1),'dP':(7,1),'uT':(24.5,1),'uQ':(24.5,1),'uR':(23.4,.7),'dR':(-8,1.5),'Ht':(26,5),'dM':(6.5,1),'uM':(9,4),'uJ':(18,3)}
best=None
for u in (35,50,65):
 for d in (35,50):
  for y in (.3,-.3,-.7):
    s=solve(o,W,H,[u,3,d,y,.2,0,1450],{'uL':0,'dL':7,'uP':19,'dP':7,'uT':24,'dT':8,'uK':14,'dK':3,'uQ':24,'dQ':5,'uR':23,'dR':-8,'Hm':22,'Ht':26,'B':9,'pu':10,'pd':12,'uM':9,'dM':6.5,'uJ':18,'dJ':4},prior=pr,fix={1:(3,.6),5:(0,.03),6:(1450,250)})
    e=abs(s[2]).mean()
    if best is None or e<best[0]: best=(e,s)
e,(c,v,r)=best
print(round(e,2),round(abs(r).max(),1),np.round(c,3)); print({k:round(float(x),2) for k,x in v.items()})
def R(n,pts,**k): print(n,'  '.join('%.2f,%.2f'%tuple(ray(c,p,W,H,**k)[:2]) for p in pts))
dm=v['dM']
R('window',[(632,432),(916,376),(909,670),(618,703),(652,428),(690,420),(727,408),(763,400),(799,394),(836,388),(877,380),(625,560),(912,548)],d=dm)
R('signs',[(620,725),(720,718),(730,715),(820,712),(830,708),(1000,700),(515,430),(610,415)],d=dm)
R('panels',[(1025,345),(1025,385),(1024,425),(1024,465),(1024,505),(1023,545)],d=v['dP'])
R('low',[(505,840),(505,935),(505,985),(640,940),(680,860),(750,850),(680,935),(765,960),(790,935),(870,850),(945,850)],d=v['dP']-1)
R('stair',[(975,780),(1100,890),(1130,890),(945,820),(1045,835),(1045,900),(950,930),(1040,975),(1120,985),(800,845)],d=v['dP']+1.5)
from view import view; import json
print('VIEW',json.dumps({"name":"metal",**view(c,[-335.65,263.45],[-335.65-.775*20,263.45+.632*20],H,1,0,0)}))
