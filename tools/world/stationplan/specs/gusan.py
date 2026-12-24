# 구산, line 6 (the operator's map, dl/maps/m210.jpg; the newer drawing with the lift is 2616)
{
"name": "구산", "lines": [6], "map": "OA-11984 6호선/6.-구산.jpg", "img": "m210.jpg", "also": "data.go.kr 15004974 6.-6호선-구산역.jpg of 2026-08: the street lift, the lift B1 to B4, exit 3's two escalators", "photos": 15,
"frames": {
 # s to the north along the single track, 0 at the platform's middle; t to the east, 0 on the track. px runs along the platform's back wall
 "M": {"px": [(492,2085),(1000,2083),(1500,2068),(2000,2045),(2500,1991),(3020,1902)], "cross": (1,.5), "world": [(-820.5,-5753.8),(-758.3,-5873.9),(-740.4,-5943.0),(-732.1,-5978.6),(-713,-6090),(-700,-6166)], "s0": -228.2,
       "S": [(492,-82),(3020,82)], "T": [(0,-7.2),(216,-1.7)]},
 # the halls lie askew under the crossing road: s along them to the north-west, 0 in line with exits 1 and 2; t to the north-east, 0 on the hall's middle
 "H": {"px": [(1600,1664.9),(2600,658.5)], "cross": (1,.3), "world": [(-678.5,-5941.6),(-847.5,-6048.5)], "s0": -40,
       "S": [(1738,0),(2513,100)], "T": [(0,0),(125,10)]},
 "H4": {"px": [(1638,2405.9),(2638,1399.5)], "cross": (1,.3), "world": [(-678.5,-5941.6),(-847.5,-6048.5)], "s0": -40,
       "S": [(1776,0),(2551,100)], "T": [(0,0),(125,10)]},
},
"floors": [
 {"id":"6-B4","frame":"M","line":6,"role":"platform","y":-25.42,"clear":3.4,
  "outline":[(492,2085,-82,-7.2),("m",21.6,-7.2),("m",30,-7.2),(3020,1902,82,-7.2),(3177,1980,82,-1.7),(640,2193,-82,-1.7)],
  "paid":[[("m",-82,-7.2),("m",21.6,-7.2),("m",30,-7.2),("m",82,-7.2),("m",82,-1.7),("m",-82,-1.7)]]},
 {"id":"6-W","frame":"H4","line":6,"role":"passage","y":-25.42,"clear":3.4,
  "outline":[("M",21.6,-7.2),(2095,1975,36.5,1.4),(2130,1915,42.5,.1),(2168,1877,50.2,-.2),(2048,1840,50.2,-9.4),(2150,1740,63,-9.4),(2382,1812,63,9.8),(2280,1915,50,9.8),(2240,1970,44.5,10.6),("M",30,-7.2)],
  "paid":[[("M",21.6,-7.2),("m",36.5,1.4),("m",42.5,.1),("m",50.2,-.2),("m",50.2,-9.4),("m",63,-9.4),("m",63,9.8),("m",50,9.8),("m",44.5,10.6),("M",30,-7.2)]]},
 {"id":"6-B1","frame":"H","line":6,"role":"hall","y":-9.85,"clear":2.9,
  "outline":[(1522,1535,-8.6,-15.6),(1918,1548,1.6,11),("m",6.6,11),(1822,1520,4.4,5.3),(2078,1262,36.2,5.3),(2400,1241,41.7,19.6),(2400,1217,46.7,19.6),(2215,1205,43.1,10),("m",45.5,10),("m",45.5,13.2),(2285,1190,49.6,13.2),("m",49.6,10),(2422,1003,72,10),(2332,968,72.7,2.4),(2415,888,83.5,2.4),(2510,912,83.5,10),(2570,845,92,10),(2355,780,93,-8.4),(2240,893,77.4,-8.6),(2185,880,77.4,-12.2),(2107,965,67.5,-12.2),(2152,980,67.5,-9.1),(2113,1008,63,-9.3),(2113,1050,59,-6.6),(2048,1117,49.6,-5.8),("m",35.6,-5.4),(1720,1255,31.9,-15.1),(1720,1280,26.9,-15.1),(1872,1286,30.6,-5.4),(1655,1514,.3,-5.4),(1522,1511,-3.6,-15.6)],
  "paid":[[("m",65,-9.2),("m",65,7.4),("m",50.2,7.4),("m",50.2,10),("m",72,10),("m",72.7,2.4),("m",83.5,2.4),("m",83.5,10),("m",92,10),("m",93,-8.4),("m",77.4,-8.6),("m",77.4,-12.2),("m",67.5,-12.2),("m",67.5,-9.1)]]},
],
"platforms": [{"line":6,"form":"side","floors":["6-B4"],"axis":[("m",-82,2.15),("m",-60,2.15),("m",-20,2.15),("m",0,2.15),("m",20,2.15),("m",50,2.15),("m",82,2.15)],"edge":3.85}],
"stairs": [
 {"from":"6-W","to":"6-B1","a":(2275,1855,55.2,6.2),"b":("H",83.7,6.2),"w":6.2,"form":"up+stair+down","land":1},
],
"exits": [
 {"no":"1","osm":3401440836,"floor":"6-B1","foot":("m",4.1,11),"top":(-706.9,-5992.2),"w":3.4,"form":"stair","land":1},
 {"no":"2","osm":3401440839,"floor":"6-B1","foot":("m",-6.1,-15.6),"top":(-718.6,-5928.8),"w":3.4,"form":"stair","land":1},
 {"no":"3","osm":3401440838,"floor":"6-B1","foot":("m",29.4,-15.1),"top":(-748.6,-5946.2),"w":3.2,"form":"up+down","land":0},
 {"no":"4","osm":4574268928,"floor":"6-B1","foot":("m",44.2,19.6),"top":(-736.1,-6020.9),"w":3.4,"form":"stair","land":1},
],
"gates": [{"floor":"6-B1","line":6,"a":(2190,1000,65,-4.2),"b":(2310,1045,65,4.8),"lanes":7,"into":("m",70,0)}],
"lifts": [
 {"at":("H",51.5,8.7),"on":"6-B1","floors":["6-W","6-B1"]},
 {"at":(2253,1185,47.6,11.8),"on":"6-B1","floors":["6-B1","street"]},
],
"rooms": [
 {"floor":"6-B1","kind":"office","poly":[(1970,1095,49.5,-12.1),(2048,1117,49.7,-6),("m",59,-6.8),("m",62.8,-9.4),("m",66.5,-9.3),(2107,965,66.5,-12.1)],"door":("m",55,-6.4)},
 {"floor":"6-B1","kind":"office","poly":[(2240,893,77.6,-8.8),("m",93.2,-8.6),(2570,845,92.2,10),(2640,779,100.5,9.8),(2378,699,100.6,-12.2),(2185,880,77.6,-12.2)],"door":("m",92.8,-3)},
 {"floor":"6-B1","kind":"toilet","poly":[(1840,1225,36.5,-12.1),(1897,1242,36.5,-5.7),(2020,1147,46.5,-5.9),(1940,1120,46.5,-12.4)],"door":("m",44.5,-5.9)},
 {"floor":"6-W","kind":"machine","poly":[(2010,1828,50.3,-12.5),(2048,1840,50.3,-9.6),(2150,1740,63.2,-9.6),(2382,1812,63.2,9.8),(2588,1605,89.5,9.8),(2290,1550,89.5,-12.5)],"door":("m",55,-9.5)},
],
"columns": [{"floor":"6-B1","t":[-6.2],"s":[66.5,86],"step":9,"form":"round","size":1.0}],
"ceil": [{"floor":"6-B4","form":"vault","rise":1.4},{"floor":"6-W","form":"vault","rise":0.6}],
"guess": [
 "the platform's middle: where the drawn passage from it meets the hall below the exits, 21 m north of OSM's stop; the platform 164 m long",
 "the platform 5.5 m wide (photographs: a single-track tube with one wall platform); the drawing gives no width that can be measured",
 "the curve of the platform is OSM's track; the map draws a stronger one",
 "the halls lie along the crossing road, 22 degrees off square to the track; their direction and place from the four exits' tops and stairs of true pitch",
 "the paid lift from B4 stands in the strip beside the hall's north-eastern wall, on the paid side of the gates; the newer map draws it behind the gates in a small walled space",
 "the lower level -25.42 and B1 -9.85 from the game's table (the operator's rise 15.57 agrees)",
 "clear heights, room uses, columns beside the gates (one is seen in a photograph), 7 lanes",
],
}
