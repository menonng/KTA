import os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The dotted glass box at the crossing: bays all one width (the map's 38.55 m shared by eleven: with eight the people would be 2.4 m tall).
from solve import *
W,H=609,813; L=38.55
G=[[(892,193),(907,264),(922,338),(940,426),(965,541)],[(840,182),(850,248),(864,327),(879,418),(900,529)],[(785,168),(793,237),(805,317),None,(826,526)],[(725,151),(729,222),(733,308),None,(748,524)],[(658,132),(658,207),(658,292),(658,393),(656,522)],[(586,110),(580,187),(574,276),(566,379),(552,518)],[(507,87),(496,163),(482,258),(462,367),(432,514)]]
def run(P):
  o=[(x-416,y,L-P*i,f'y{j}',0) for i,g in enumerate(G) for j,q in enumerate(g) if q for x,y in [q]]
  o+=[(656-416,708,L-4*P,'g',0),(540-416,700,L-5*P,'g',0),(832-416,692,L-2*P,'g',0),(988-416,685,L,'g',0)]
  best=None
  for yaw in (.1,.4,.7):
   for u in (18,28):
    for f in (600,800):
     s=solve(o,W,H,[u,1.6,18,yaw,.3,0,f],{"y0":24,"y1":20,'y2':15,'y3':11,'y4':6,'g':0},prior={'g':(.15,.1)},fix={1:(1.6,.08),5:(0,.06)})
     e=abs(s[2]).mean()
     if best is None or e<best[0]: best=(e,s)
  return best
for P in (L/11,):
  e,(c,v,r)=run(P); print(P,round(e,2),round(abs(r).max(),1),np.round(c,3)); print({k:round(float(x),2) for k,x in v.items()})
def R(n,pts,**k): print(n,'  '.join('%.2f,%.2f'%tuple(ray(c,(x-416,y),W,H,**k)[:2]) for x,y in pts))
R('ad',[(717,380),(805,352),(865,455),(790,513),(748,322),(775,295),(809,320),(795,355),(720,283),(760,295),(722,430)],d=.1)
R('sign',[(770,180),(862,205),(862,216),(770,197)],d=.4)
R('galaxy',[(709,240),(873,280),(709,258)],d=.1)
R('portal',[(832,533),(968,537),(968,545),(830,540),(930,546),(958,545),(945,690),(990,685),(925,545)],d=.1)
R('clear',[(800,325),(860,335)],d=0)
R('person',[(960,690),(960,637),(866,692),(866,642)],d=-.5)
from view import view; import json
print('VIEW',json.dumps({"name":"dotted",**view(c,[-132.35,-4.9],[-103.75,-30.75],H,1,0,0)}))
