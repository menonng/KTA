# 역촌, line 6 (map 2612 of the operator's site)
{
"name": "역촌", "lines": [6], "map": "data.go.kr 15004974 2.-6호선-역촌역.jpg", "img": "2612.jpg", "photos": 14,
"frames": {
 # the single track of the Eungam loop: s to the south-west (응암), 0 at the platform's middle on OSM's stop; t to the north-west (towards the reader), 0 on the track
 "P": {"px": [(410,2443),(2930,2443)], "cross": (1,-.79), "world": [(-159.1,-5532.3),(-185.1,-5506),(-237.3,-5391.7),(-302,-5234)], "s0": -162.6, "S": [(410,-81),(2930,81)], "T": [(0,0),(29,-1.7),(159,-7.5)]},
 # the hall under the road that crosses it: s to the south-east along that road, 0 on the track; t to the south-west
 "A": {"px": [(1094,1901),(2050,1321)], "cross": (1,.227), "world": [(-242.3,-5443.5),(-155.8,-5320.9)], "s0": -30, "S": [(1094,-19),(1180,-8.5),(1436,23),(1614,38),(1874,67),(2100,95)], "T": [(-183,-13),(0,0),(409,29)]},
 "B": {"px": [(1094,1901),(2050,1321)], "cross": (1,.227), "world": [(-242.3,-5443.5),(-155.8,-5320.9)], "s0": -30, "S": [(1375,12),(1614,37),(1720,52)], "T": [(-183,-13),(0,0),(409,29)]},
},
"floors": [
 {"id":"6-B4","frame":"B","dv":610,"line":6,"role":"platform","y":-27.04,"clear":3.4,
  "outline":[("P",-81,-7.5),("P",-23,-7.5),(1540,2220,27,-4.5),(1588,2190,40,-3.5),(1465,2130,40,-13.3),(1568,2050,52,-13.3),(1810,2165,52,10),(1660,2280,20,10),("P",-12,-7.5),("P",81,-7.5),("P",81,-1.7),("P",-81,-1.7)],
  "paid":[[("P",-81,-7.5),("P",-23,-7.5),("m",27,-4.5),("m",40,-3.5),("m",40,-13.3),("m",52,-13.3),("m",52,10),("m",20,10),("P",-12,-7.5),("P",81,-7.5),("P",81,-1.7),("P",-81,-1.7)]]},
 {"id":"6-B1","frame":"A","line":6,"role":"hall","y":-11.64,"clear":3.2,
  "outline":[(890,1855,-22,-11),("m",-17,-11),(1080,1845,-17,-5.5),("m",16.4,-5.5),(1190,1650,16.4,-22.2),(1200,1628,21.4,-22.2),(1365,1660,21.4,-5.5),(1515,1565,46,-5.5),(1450,1535,46,-12.8),("m",70,-12.8),(1730,1390,70,-10),(1900,1295,95,-10),(2100,1395,95,8.9),(1965,1480,69,8.9),(1880,1440,69,.2),(1800,1490,60,.2),("m",60,3.5),(1685,1610,41,3.5),
   (1765,1675,41,15.4),(1740,1690,36,15.4),(1685,1655,36,9),(1650,1680,27.5,9),("m",27.5,12),("m",30.3,20.5),(1770,1760,27.7,23.5),(1620,1700,22,12),(1525,1693,22,5),(1250,1865,-6.5,5),("m",-6.5,20),("m",-5.4,26.5),(1405,1910,-8.6,28.4),("m",-12,20),("m",-12,5),(1210,1925,-22,5)],
  "paid":[[("m",46,-12.8),("m",51.5,-12.8),("m",51.5,-9.4),("m",46,-9.4)],[("m",66,-12.8),("m",70,-12.8),("m",70,-10),("m",95,-10),("m",95,8.9),("m",69,8.9),("m",69,.2),("m",66,.2)]]},
],
"platforms": [{"line":6,"form":"side","floors":["6-B4"],"axis":[("P",-80,2.15),("P",0,2.15),("P",80,2.15)],"edge":3.85}],
"stairs": [
 {"from":"6-B4","to":"6-B1","a":(1690,2215,37,4.4),"b":("A",69.2,4.4),"w":7.4,"form":"up+stair+down","land":0},
],
"exits": [
 {"no":"1","osm":3401440815,"floor":"6-B1","foot":(1408,1905,-7,27.5),"top":(-260.9,-5388.4),"w":3.2,"form":"stair","land":2},
 {"no":"2","osm":3401440818,"floor":"6-B1","foot":(890,1845,-22,-9),"top":(-245.6,-5462.0),"w":3.4,"form":"up+down","land":0},
 {"no":"3","osm":3401440817,"floor":"6-B1","foot":(1190,1642,16.4,-20.4),"top":(-211.8,-5435.9),"w":3.2,"form":"stair","land":2},
 {"no":"4","osm":3401440816,"floor":"6-B1","foot":(1782,1745,29,22),"top":(-228.7,-5355.4),"w":3.4,"form":"up+down","land":0},
],
"gates": [
 {"floor":"6-B1","line":6,"a":(1690,1385,66,-12),"b":(1810,1450,66,-.6),"lanes":8,"into":("m",72,-3)},
 {"floor":"6-B1","line":6,"a":("m",46.3,-9.4),"b":("m",47.9,-9.4),"lanes":1,"into":("m",47.1,-11)},
],
"lifts": [
 {"at":("m",49.5,-11.4),"on":"6-B1","floors":["6-B4","6-B1"]},
 {"at":(1740,1670,38.5,14.2),"on":"6-B1","floors":["6-B1","street"]},
],
"rooms": [
 {"floor":"6-B4","kind":"machine","poly":[(1568,2050,52.1,-13.3),(1900,1855,94,-13),(2145,1970,94,10),(1810,2165,52.1,10)],"door":("m",52,-6)},
 {"floor":"6-B1","kind":"toilet","poly":[(1310,1620,23,-15),(1410,1555,37,-15),("m",37,-5.6),(1360,1655,23,-5.6)],"door":("m",35,-5.5)},
 {"floor":"6-B1","kind":"office","poly":[("m",41.1,3.6),("m",60,3.6),(1880,1540,60,10.4),(1725,1640,41.1,10.4)],"door":("m",50,3.5)},
 {"floor":"6-B1","kind":"office","poly":[(1960,1225,104,-12.8),(2190,1340,104,8.9),("m",95.1,8.9),("m",95.1,-12.8)],"door":("m",95,0)},
],
"columns": [
 {"floor":"6-B1","t":[-1],"s":[24,62],"step":8,"form":"round","size":0.9},
],
"ceil": [{"floor":"6-B4","form":"vault","rise":1.2}],
"guess": [
 "the platform's middle on OSM's stop: the corridor drawn 18 m north-east of the middle then falls where the road over the hall crosses the track",
 "the hall's axis along that road, its scales from the four exits, the flights' true runs (escalators of 15.4 m) and the street lift's corner; the drawing's scale along the hall is stretched by a tenth between exit 4 and the gates",
 "which way exits 1 and 4 climb (down the streets to the south-west); drawn level with the passages",
 "a few steps between the hall's end and the passage to exits 1 and 2 left out",
 "the platform 5.8 m wide, a single-track tube with one curved wall (photographs); trains one way to 불광",
 "the lift pocket's own gate on B1, clear heights, columns, 8 lanes, room uses; the fourteen photographs show the platform and the entrances, none the hall",
],
}
