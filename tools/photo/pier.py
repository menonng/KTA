import os,sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
# 양화로 165, the tower of stone piers round a sheet of mirror glass: read off the avenue photograph whose camera hood.py solved.
# u runs along its front from the south-west corner, y up from the pavement; the marks are points on the photograph.
import numpy as np, hood as H
c=np.load('/tmp/hood.npy')[7:14]; CC=H.CC[1]
P0,P1=(-165.7,26.9),(-146.3,8.7)
def ray(px):
    x,y,z,yaw,pit,rol,f=c; a,b=(px[0]-CC[0])/f,-(px[1]-CC[1])/f; sr,cr=np.sin(rol),np.cos(rol); r=a*cr-b*sr; yy=a*sr+b*cr
    sp,cp=np.sin(pit),np.cos(pit); w=cp-yy*sp; q=sp+yy*cp; s,co=np.sin(yaw),np.cos(yaw); return np.array([r*co+w*s,q,r*s-w*co])
def on(px,d=0):
    p,q=np.array(P0),np.array(P1); u=(q-p)/np.hypot(*(q-p)); n=np.array([-u[1],u[0]]); r=ray(px); M=np.array([[r[0],-u[0]],[r[2],-u[1]]]); t,s=np.linalg.solve(M,p+n*d-[c[0],c[2]]); return round(float(s),2),round(float(c[1]+r[1]*t),2)
a=lambda x,y,d=0:on((80+x/5,40+y/5),d)
b=lambda x,y,d=0:on((80+x/5,380+y/5),d)
if __name__=='__main__':
    print('corner',a(1745,300),a(1710,1600),b(1700,700),b(1690,1000),'left',b(90,600),b(75,1700))
    for i,q in enumerate([((183,275),(513,440),(500,790)),((170,815),(505,958),(498,1310)),((148,1365),(498,1482),(490,1800))]): print('left win',i,[a(*p) for p in q])
    print('left win b',[b(*p) for p in ((143,222),(482,300),(480,632),(130,570))])
    for q in (((1492,92),(1703,238),(1703,508),(1490,380)),((1490,520),(1703,648),(1700,918),(1488,802)),((1487,945),(1703,1058),(1700,1332),(1487,1235)),((1485,1380),(1702,1468),(1702,1752),(1485,1665))): print('right win',[a(*p) for p in q])
    print('right low',[b(*p) for p in ((1483,115),(1703,190),(1703,475),(1483,395),(1540,568),(1703,605),(1700,885),(1538,855))])
    print('glass edge L/R',a(700,290),a(700,800),a(690,1300),a(1418,250),a(1415,685),a(1412,1128),a(1410,1575),b(1410,330),b(685,110),a(585,300),a(570,800))
    print('glass proud',a(700,290,1.0),a(1418,250,1.0),a(700,290,.5),a(1418,250,.5))
    print('piers',a(520,300),a(585,300),a(1440,300),a(1490,300),b(545,300),b(485,300))
    print('loggia',[b(*p) for p in ((625,315),(738,340),(733,695),(620,672),(800,362),(903,388),(900,725),(797,702),(960,402),(1060,425),(1057,755),(957,735),(1122,447),(1215,468),(1213,790),(1120,772),(1267,482),(1353,502),(1352,815),(1265,800),(1402,518),(1485,535),(1483,838),(1402,828))])
    print('beam',[b(*p) for p in ((545,140),(1540,400),(550,660),(1535,860),(550,870),(1500,1030),(1540,1040),(480,280),(490,650))])
    print('ground',[b(*p) for p in ((180,828),(1200,985),(1483,1030),(1483,1650),(1110,1050),(1060,1050),(1600,1055),(160,1590),(160,1720))])
