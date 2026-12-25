# 응암, line 6 (map 2611 of the operator's site; the same drawing is dl/maps/m175.jpg)
{
"name": "응암", "lines": [6], "map": "data.go.kr 15004974 1.-6호선-응암역.jpg", "img": "2611.jpg", "photos": 14,
"frames": {
 # s to the north along the western track, 0 at the platform's middle; t to the east (towards the reader), 0 on OSM's western track. B2's plane
 "M": {"px": [(670,2340),(2540,2117)], "cross": (1.43,1), "world": [(-909,-4407),(-905,-4426),(-896,-4490),(-891,-4512),(-884,-4550),(-824,-4805)], "s0": -167,
       "S": [(670,-82),(2540,82)], "T": [(0,-.8),(100,9.7)]},
 # the exits' landing: the same, drawn 7.7 m too far south and narrower than OSM's exits (see guess)
 "MM": {"px": [(670,2340),(2540,2117)], "cross": (1.43,1), "world": [(-909,-4407),(-905,-4426),(-896,-4490),(-891,-4512),(-884,-4550),(-824,-4805)], "s0": -167,
       "S": [(670,-74.3),(2540,89.7)], "T": [(0,-7.9),(100,5.8)]},
},
"floors": [
 {"id":"6-B2","frame":"M","line":6,"role":"platform","y":-17.91,"clear":3.4,
  "outline":[(670,2340,-82,-.8),(1150,2277,-39,-.8),(2540,2117,82,-.8),(2580,2157,82,3.2),(1907,2237,21.4,3.2),(2000,2308,21.4,10.6),(2115,2305,30,11.5),(2250,2305,40,13),(2730,2318,75,19.3),("m",75,26.6),("m",67.7,25.1),(2230,2363,32.4,17.9),(2050,2362,19,15.9),(1700,2367,-7.7,12.6),(1400,2380,-31.6,10.6),(1000,2408,-64.6,8.9),(790,2432,-82,8.7)],
  "paid":[[("m",-82,-.8),("m",-39,-.8),("m",82,-.8),("m",82,3.2),("m",21.4,3.2),("m",21.4,10.6),("m",30,11.5),("m",40,13),("m",75,19.3),("m",75,26.6),("m",67.7,25.1),("m",32.4,17.9),("m",19,15.9),("m",-7.7,12.6),("m",-31.6,10.6),("m",-64.6,8.9),("m",-82,8.7)]]},
 {"id":"6-B1","frame":"M","dv":-385,"line":6,"role":"hall","y":-11.91,"clear":3.4,
  "outline":[(1262,1890,-30.7,-.2),("m",0,0),(2522,1747,79,.3),(2657,1840,79.2,10.1),("m",42.3,9.8),("m",42.3,25.4),("m",38.7,25.4),("m",38.7,9.7),(2093,1900,30.4,9.6),(1853,1922,10.2,8.9),(1858,1930,9.7,9.7),(1500,1943,-18.5,7),(1350,1950,-30.5,6)],
  "paid":[[("m",-30.7,-.2),("m",0,0),("m",18.2,.05),(1817,1822,18,.5),(1890,1892,16.2,6.6),(1898,1905,15.3,9),("m",10.2,8.9),("m",9.7,9.7),("m",-18.5,7),("m",-30.5,6)]]},
 {"id":"6-M","frame":"MM","dv":-700,"line":6,"role":"passage","y":-4.5,"clear":2.7,
  "outline":[(2027,1527,39.4,-2.2),(2165,1515,51.1,-1.7),(2140,1493,51.6,-4.6),("m",27.5,-4.6),("m",27.5,-7.4),(2210,1462,60.2,-7.3),("m",65,-7.4),("m",65,-4.5),(2220,1488,58.1,-4.1),(2300,1540,58.5,3.1),(2430,1637,57.9,16.3),("m",70,16.4),("m",70,19.4),(2300,1675,44.1,19.4),("m",39.5,19.4),("m",39.5,16.2),(2355,1645,51.4,16.2),(2300,1610,51,11.3),(2205,1620,44.2,11.2),("m",44.2,4.4),(2092,1575,39.3,4.4)]},
],
"platforms": [{"line":6,"form":"side","floors":["6-B2"],"axis":[("m",-80,-4.65),("m",-39,-4.65),("m",0,-4.65),("m",80,-4.65)],"edge":3.85},
 {"line":6,"form":"side","floors":["6-B2"],"axis":[("m",-80,12.55),("m",-64.7,12.75),("m",-31.9,14.45),("m",-8.1,16.4),("m",18.5,19.7),("m",31.7,21.7),("m",66.9,28.9),("m",74.3,30.4)],"edge":3.85}],
"stairs": [
 {"from":"6-B2","to":"6-B1","a":(1350,2303,-28.5,3.8),"b":(1495,1927,-17,3.8),"w":3.2,"form":"stair","land":1},
 {"from":"6-B2","to":"6-B1","a":(1855,2297,11.5,7),"b":(1690,1920,-2,7),"w":3.0,"form":"stair","land":1},
 {"from":"6-B1","to":"6-M","a":(2045,1877,29,6.9),"b":(2178,1587,44.2,7),"w":5.2,"form":"up+stair+down","land":0},
],
"exits": [
 {"no":"1","osm":3401440811,"floor":"6-M","foot":("m",27.5,-6),"top":(-881.5,-4587.4),"w":2.6,"form":"stair","land":1},
 {"no":"2","osm":3401440812,"floor":"6-M","foot":("m",65,-6),"top":(-875.5,-4650.2),"w":2.8,"form":"up+down","land":0},
 {"no":"3","osm":3401440813,"floor":"6-M","foot":("m",70,17.9),"top":(-843.4,-4647.1),"w":2.8,"form":"stair","land":1},
 {"no":"4","osm":3401440814,"floor":"6-M","foot":("m",39.5,17.8),"top":(-853.6,-4593.7),"w":2.8,"form":"stair","land":1},
],
"gates": [{"floor":"6-B1","line":6,"a":(1830,1838,17.7,1.5),"b":(1890,1892,16.2,6.6),"lanes":5,"into":("m",12,4)}],
"lifts": [
 {"at":(1593,1930,-9.6,5.9),"on":"6-B1","floors":["6-B2","6-B1"]},
 {"at":(-846.6,-4605.2),"on":"6-B1","floors":["6-B1","street"]},
],
"rooms": [
 {"floor":"6-B2","kind":"machine","poly":[("m",21.5,3.3),(2580,2157,82,3.3),(2660,2212,81,9),(2100,2285,31,9.6),("m",30,11.4),("m",21.5,10.5)],"door":("m",21.5,7)},
 {"floor":"6-B1","kind":"office","poly":[(692,1960,-81,-.2),("m",-30.8,-.2),("m",-30.6,6.1),("m",-18.5,7.1),("m",9.7,9.8),("m",10.2,9),("m",30.3,9.7),(2122,1930,29.5,12.5),(2175,1930,33.4,13.1),(2165,1990,26.3,18.3),(2000,1992,13.7,16.7),(1700,1995,-9,13.8),(1400,2005,-33,11.5),(1200,2020,-49,10.7),(1050,2030,-61.6,10),(825,2053,-81,9.7)],"door":("m",-30.7,3)},
 {"floor":"6-B1","kind":"toilet","poly":[(1924,1766,32,-4.4),(2150,1735,53,-4.4),(2200,1765,53,0),(1963,1794,32,0)],"door":("m",42,0)},
 {"floor":"6-M","kind":"machine","poly":[(1941,1542,31.4,-1.6),("m",39.3,-2.2),("m",39.2,4.6),(2055,1583,35.6,4.8),(2117,1630,35.2,11.1),(2075,1635,31.5,11.1)],"door":("m",39.3,1)},
],
"columns": [
 {"floor":"6-B2","t":[4.2],"s":[-76,14],"step":8,"form":"round","size":1.4},
 {"floor":"6-B1","t":[3.5],"s":[-12,74],"step":9,"form":"round","size":1.2},
],
"guess": [
 "the platform is a wedge that forks: trains to 구산's side on its straight western edge, trains to 역촌 on its curved eastern edge. Written as two `platforms` entries of one side each on the same floor",
 "the platform's middle lies between OSM's two stops (145 and 186 m along its western track); its western edge 2.5 m west of what OSM's track asks for, so that the width drawn fits between OSM's tracks",
 "widths: 9.5 m at the south end to 26 m over both branches at the north end, from the drawing with 0.105 m to a pixel; photographs of the south part (one row of thick round columns, some 10 m) agree",
 "the exits' landing stands 7.7 m further north than drawn (the flight below it at its true pitch) and is as wide as OSM's exits; the passages to the four stairs are longer than drawn, exit 1's by 18 m",
 "the street lift: OSM has it 14 m east of the hall; the map draws it inside the hall. A short passage to it is assumed",
 "B1 -11.91 and B2 -17.91 from the game's table, the landing -4.50 from the operator's rise of 7.41 m",
 "clear heights, room uses, column spacing, gates 5 lanes (as drawn)",
],
}
