import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# The two neighbours of 양화로 151 in the same picture (ukdo.py solves its camera): the panelled upper half of 양화로 147 and the
# striped tower at 양화로 153. Marks on the picture -> metres along a wall of the map's outline and up from the pavement.
import numpy as np
U=np.load('/tmp/ukdo.npy'); p,q=np.array([-273.8,127.15]),np.array([-262.0,116.4]); t=(q-p)/np.hypot(*(q-p)); n=np.array([-t[1],t[0]]); o=p-t*(U[7]-np.hypot(*(q-p)))/2
E=o+t*U[0]+n*U[2]
def ray(x,y):
    yaw,pit,rol,f=U[3:7]; a,b=(x-531)/f,-(y-565)/f; sr,cr=np.sin(rol),np.cos(rol); r=a*cr-b*sr; v=a*sr+b*cr; sp,cp=np.sin(pit),np.cos(pit); w=cp-v*sp; h=sp+v*cp
    s,co=np.sin(yaw),np.cos(yaw); X=r*co+w*s; Z=-r*s+w*co; g=t*X-n*Z; return np.array([g[0],h,g[1]])
def on(x,y,a,b):
    a,b=np.array(a,float),np.array(b,float); u=(b-a)/np.hypot(*(b-a)); r=ray(x,y); T,s=np.linalg.solve(np.array([[r[0],-u[0]],[r[2],-u[1]]]),a-E); return round(float(s),1),round(float(U[1]+r[1]*T),1)
def at(x,y,c):
    r=ray(x,y); return round(float(U[1]+r[1]*np.hypot(*(np.array(c)-E))/np.hypot(r[0],r[2])),1)
i1=lambda x,y:(x*.28,y*.28); i2=lambda x,y:(x*.26,540+y*.26); i3=lambda x,y:(810+x*.5304,y*.5304)
if __name__=='__main__':
    C,S,F=(-279.9,138.4),(-292.65,120.7),(-298.35,152.15)
    print('eye',E.round(1),U[1])
    for n_,q_ in dict(top=i1(1062,25),pan=i1(765,1400),b2=i2(465,820),foot=i2(205,1935)).items(): print('corner',n_,at(*q_,C),on(*q_,C,S),on(*q_,F,C))
    f=lambda *a:on(*i1(*a),C,F); s=lambda *a:on(*i1(*a),C,S)
    print('front, u from the corner:'); 
    for n_,l in dict(roof=[(1062,25),(20,290)],panelfoot=[(765,1400),(20,1510)],rows=[(740,1500),(715,1615),(690,1700),(645,1790),(625,1880)],A=[(290,240),(370,240),(640,630),(690,710),(745,795),(845,940)],A2=[(410,430),(565,655),(585,700),(680,830)],V=[(250,1470),(325,1450),(290,1040),(365,980)],l1=[(960,280),(645,635)],l2=[(895,685),(660,665),(210,625),(50,610)],l3=[(880,730),(745,795)],l4=[(590,700),(330,975),(290,1000),(20,1135)],l5=[(680,830),(380,975)],l6=[(410,430),(170,615)],l7=[(320,275),(100,440)],l8=[(715,175),(470,380)],l9=[(900,155),(1000,245)],l10=[(20,765),(125,655)],win=[(135,345),(250,320),(125,390),(410,265),(640,215),(565,285),(430,305),(825,170),(695,245),(865,200),(930,130)],sign=[(620,205),(960,100)]).items(): print(n_,[f(*p) for p in l])
    print('side, u from the corner:')
    for n_,l in dict(roof=[(1062,25),(1480,950)],a=[(1010,310),(1110,890),(1200,1350),(1290,1600)],a2=[(1200,1350),(1260,1790)],b=[(930,725),(1310,1090),(1395,1185)],c=[(970,820),(1175,1290)],d=[(1440,850),(1320,1100),(1200,1400),(990,1960)],v=[(1320,620),(1335,1470)],e=[(860,1030),(925,1500),(985,1860)],glass=[(765,1400),(925,1600)],win=[(1075,270),(1310,745),(1110,270),(1335,755),(1385,890)],sign=[(1090,160),(1250,530)]).items(): print(n_,[s(*p) for p in l])
    g=lambda *a:on(*i2(*a),C,S)
    print('side low',[g(*p) for p in ((985,-40),(1085,60),(1185,770),(1130,400),(1310,240),(1190,1240),(1250,830),(650,20),(560,420),(470,820),(380,1360))])
    g=lambda *a:on(*i2(*a),C,F)
    print('front low',[g(*p) for p in ((650,20),(620,125),(605,190),(575,390),(545,500),(500,635),(465,815),(430,940),(360,1345),(320,1485),(205,1935))])
    # the striped tower: outline corner to the lane and avenue
    K,L_,M=(-253.3,107.7),(-271.0,87.5),(-235.0,91.4); g=lambda *a:at(*i3(*a),K)
    print('stripes corner',[ (g(*p),on(*i3(*p),K,L_),on(*i3(*p),K,M)) for p in ((78,75),(85,100),(88,125),(100,160),(108,185),(110,215),(200,500),(215,625),(270,860),(290,985),(310,1035),(355,1215),(400,1450),(455,1690),(455,1710))])
    print('lane side',[on(*i3(*p),K,L_) for p in ((78,75),(28,650),(145,1340),(320,1030),(185,1450),(60,820),(215,1840))],'front',[on(*i3(*p),K,M) for p in ((465,5),(465,1010),(465,1220),(465,1440))])
