import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from solve import *
W,H=1960,1468
o=[ # surround front plane d=0
(250,612,0,'yS',0),(175,1310,0,'g0',0),(1433,725,'uR','yS',0),(1475,1195,'uR','g1',0),
(343,690,'w0','wt',0),(297,1183,'w0','wb',0),(1388,780,'w1','wt',0),(1422,1118,'w1','wb',0),
(1353,790,'w1','wt','dg'),(1383,1115,'w1','wb','dg'),
# fascia front
(0,535,'a','fb','df'),(1080,655,'b','fb','df'),(1960,757,'c','fb','df'),
(0,283,'a2','ft','df'),(1780,597,'e','ft','df'),(1960,628,'c2','ft','df'),
# doors
(1560,805,'D0','Dt','dd'),(1590,1133,'D0','Db','dd'),(1738,822,'D1','Dt','dd'),(1778,1125,'D1','Db','dd'),
# bank box
(597,86,'k0','kt','dk'),(589,207,'k0','kb','dk'),(1783,488,'k1','kb','dk'),(1778,403,'k1','kt','dk'),
# hollys letters
(362,463,'l0','lt','dl'),(362,540,'l0','lb','dl'),(1085,568,'l1','lt','dl'),(1085,630,'l1','lb','dl'),
]
best=None
for yaw in (.1,.35,.6):
  for u in (0,3,6):
    r=solve(o,W,H,[u,1.6,6,yaw,.1,0,1500],{'uR':8,'yS':3.2,'w0':.8,'w1':7.4,'wt':2.9,'wb':.6,'dg':-.4,'a':-1,'b':5,'c':12,'a2':-1,'e':11,'c2':12,'fb':3.3,'ft':4.8,'df':.6,'D0':8.6,'D1':9.9,'Dt':2.5,'Db':.3,'dd':-.3,'k0':2,'k1':10.5,'kt':6.6,'kb':5.6,'dk':.6,'l0':1.5,'l1':6,'lt':4.5,'lb':3.8,'dl':.7,'g0':0,'g1':.0},
      prior={'g0':(0,.01),'dl':(.75,.15),'df':(.6,.3),'dk':(.9,.5),'dd':(-.2,.3),'dg':(-.4,.3),'g1':(0.1,.3)},fix={1:(1.6,.05),5:(0,.02)})
    e=abs(r[2]).mean()
    if best is None or e<best[0]: best=(e,r)
e,(c,v,r)=best
print('err',e,abs(r).max()); print('cam',np.round(c,3),'fov',2*np.degrees(np.arctan(H/2/c[6])))
for k in sorted(v,key=lambda k:k): print(k,round(v[k],2),end='  ')
print()
s=2.25/(v['Dt']-v['Db']); print('door height',v['Dt']-v['Db'],'scale for 2.25:',s)
S=.92
def R(name,px,**k):
    p=ray(c,px,W,H,**{q:w/S for q,w in k.items()})*S; print(f'{name:22s} u {p[0]:6.2f} y {p[1]:5.2f} d {p[2]:5.2f}')
print('--- scaled .92; cam',np.round(np.r_[c[:3]*S],2))
for k in sorted(v): print(k,round(v[k]*S,2),end='  ')
print()
R('pier inner foot',(118,1335),y=0); R('pier edge top',(200,585),y=4.1)
R('pier plinth top',(118,1130),d=.45);R('return/surround',(175,1310),d=0)
R('glass right end',(1868,1110),d=-.45); R('right pier foot',(1870,1060),d=0); R('right pier edge',(1830,775),d=0)
for x in (1535,1548,1700,1712,1830): R(f'door mullion {x}',(x,770),d=-.45)
R('step1 TL',(1590,1135),y=.36);R('step low L',(1565,1165),y=.18);R('step low front R',(1960,1190),y=.18); R('step low foot',(1680,1212),y=0)
for i,(x,y) in enumerate([(320,330),(645,392),(905,445),(1132,487),(1290,515),(1330,522),(1443,540),(1495,550),(1640,578),(1700,588),(1780,597)]): R('upper mullion',(x,y),d=-.2)
R('upper glass top',(340,95),d=-.2)
R('dr sign T',(1075,30),d=.6);R('dr sign B',(1400,155),d=.6)
R('yonsei L',(980,150),d=.6);R('yonsei R',(1445,270),d=.6);R('pilates L',(1565,300),d=.6);R('pilates R',(1945,400),d=.6)
R('hanui L',(1560,190),d=.6);R('hanui R',(1845,280),d=.6);R('5F L',(470,0),d=.6);R('5F R',(945,130),d=.6)
R('banner BL',(1290,0),d=.8);R('banner BR',(1910,240),d=.8)
R('win mull1',(712,740),d=-.45);R('win mull2',(1022,765),d=-.45);R('mull3',(1258,790),d=-.45)
R('lamp L',(288,715),d=.15);R('lamp R',(1885,805),d=.0)
R('crown L',(1662,630),d=.65);R('crown B',(1738,712),d=.65)
R('blind bottom',(520,978),d=-.7);R('blind2 bottom',(1140,1053),d=-.7)
R('pier joint',(250,190),d=.2);R('pier upper left edge',(345,60),d=.0)
for y in (283,300,318): R('course',(5,y),d=.55)
from view import view; import json
# used: scale .88, U = 6.3, frame's face 0.4 in from the map's line
print('VIEW',json.dumps({"name":"hollys",**view(c,[-165.65,26.85],[-146.25,8.65],H,.88,-.4,6.3)}))
