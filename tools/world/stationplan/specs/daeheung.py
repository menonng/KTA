# 대흥, line 6 (map 2626 of the operator's site, 3770 px; the same drawing is dl/maps/m182.jpg)
{
"name": "대흥", "lines": [6], "map": "data.go.kr 15004974 16.-6호선-대흥역.jpg", "img": "2626.jpg", "photos": 9,
"frames": {
 # s along the tracks to the south-east, 0 at the platform's middle; t to the south-west (towards the reader). B2's plane
 "M": {"px": [(737.5,1808.5),(3077.5,2098.7)], "cross": (-1,.585), "world": [(1336.3,978.2),(1486.85,1060.1),(1620,1132.5)], "s0": -199.4,
       "S": [(735,-82),(3100,82)], "T": [(-132,-9.2),(0,0),(132,9.2)]},
},
"floors": [
 {"id":"6-B3","frame":"M","dv":312,"line":6,"role":"platform","y":-19.77,"clear":3.0,"outline":[(830,2065,-82,-5),(3205,2345,82,-5),(3000,2455,82,5),(650,2195,-82,5)],"paid":[[("m",-82,-5),("m",82,-5),("m",82,5),("m",-82,5)]]},
 {"id":"6-B2","frame":"M","line":6,"role":"hall","y":-14.03,"clear":3.2,
  "outline":[(1225,1772,-57.5,-9.2),(2178,1882,7.6,-9.2),(2078,1938,7.6,-3.4),(2197,1960,16.5,-3.4),(2085,2000,16.5,2.2),(2010,1985,8.2,2.2),(1915,2045,8.2,9.2),(1895,2045,7.9,9.2),(1832,2100,7.9,15.4),(1693,2085,-1,15.4),(1745,2045,-1,9.2),(965,1925,-57.5,9.2)],
  "paid":[[(1722,1828,-23.5,-9.2),("m",7.6,-9.2),("m",7.6,-3.4),("m",16.5,-3.4),("m",16.5,2.2),("m",8.2,2.2),("m",8.2,4.4),(1600,1960,-17.7,4.4),(1560,1925,-23.5,1.4)]]},
 {"id":"6-B1","frame":"M","dv":-312,"line":6,"role":"hall","y":-8.03,"clear":3.0,
  "outline":[(960,1425,-76,-9.2),("m",-76,-10),("m",-88.5,-10),("m",-88.5,-13.4),(1000,1402,-76,-13.4),("m",-53.5,-13.4),("m",-53.5,-9.2),(1415,1480,-44.6,-9.2),(1145,1640,-44.6,9.2),(850,1610,-65.5,9.2),(850,1630,-62.5,11.2),("m",-56,11.2),("m",-56,14.4),(700,1635,-79,14.4),("m",-84,9.9),("m",-105,9.9),("m",-105,6.3),("m",-81.1,6.3),(645,1582,-79.2,9.2),(915,1420,-79.2,-9.2)]},
],
"platforms": [{"line":6,"form":"island","floors":["6-B3"],"axis":[("m",-80,0),("m",80,0)],"edge":5}],
"stairs": [
 {"from":"6-B3","to":"6-B2","a":(1617,2222,-19,-.4),"b":(1846,1946,-7.7,-.4),"w":3.8,"form":"stair","land":1},
 {"from":"6-B3","to":"6-B2","a":(2310,2303,22.5,-.5),"b":(2045,1965,10.5,-.5),"w":4.2,"form":"stair","land":1},
 {"from":"6-B2","to":"6-B1","a":(1350,1828,-48,-5.6),"b":(1100,1482,-59.8,-5.6),"w":6.2,"form":"up+down+stair","land":1},
],
"exits": [
 {"no":"1","osm":3401440060,"floor":"6-B1","foot":("m",-88.5,-11.7),"top":(1426.1,1013.7),"w":3.4,"form":"up+down","land":0},
 {"no":"2","osm":3401440061,"floor":"6-B1","foot":("m",-53.5,-11.3),"top":(1483.2,1046.8),"w":3.4,"form":"up+stair","land":1},
 {"no":"3","osm":3401440062,"floor":"6-B1","foot":("m",-56,12.8),"top":(1469.8,1065.4),"w":3.0,"form":"stair","land":1},
 {"no":"4","osm":3081306733,"floor":"6-B1","foot":("m",-105,8.1),"top":(1400.5,1022.3),"w":3.4,"form":"up+stair","land":1},
],
"gates": [{"floor":"6-B2","line":6,"a":(1700,1845,-23.5,-7.6),"b":(1590,1915,-23.5,.2),"lanes":7,"into":("m",-12,-6)},
 {"floor":"6-B2","line":6,"a":(1840,1990,-1,4.4),"b":(1940,2000,5.6,4.4),"lanes":5,"into":("m",5,2.6)}],
"lifts": [
 {"at":(1955,1962,2.9,0),"on":"6-B2","floors":["6-B3","6-B2"]},
 {"at":(1085,1865,-53.5,5),"on":"6-B2","floors":["6-B2","6-B1"]},
 {"at":(1760,2070,2.4,13.3),"on":"6-B2","floors":["6-B2","street"]},
],
"rooms": [
 {"floor":"6-B2","kind":"machine","poly":[(870,1732,-81.8,-9.2),(1225,1772,-57.6,-9.2),(965,1925,-57.6,9.2),(605,1885,-81.8,9.2)],"door":("m",-57.6,-3)},
 {"floor":"6-B2","kind":"office","poly":[(1915,2045,8.3,9.2),(2010,1985,8.3,2.3),(2085,2000,16.6,2.3),(2197,1960,16.6,-3.5),(2078,1938,7.7,-3.5),(2178,1882,7.7,-9.2),(3210,2023,80.5,-9.2),(2945,2175,80.5,9.2)],"door":("m",8.3,6)},
 {"floor":"6-B1","kind":"machine","poly":[("m",-81.8,-9.2),("m",-79.3,-9.2),("m",-79.3,9.1),("m",-81,6.2),("m",-81.8,6.2)],"door":("m",-79.3,0)},
 {"floor":"6-B1","kind":"machine","poly":[(1415,1480,-44.5,-9.2),(3210,1702,80,-9.2),(2930,1855,80,9.2),(1145,1640,-44.5,9.2)],"door":("m",-44.5,3)},
 {"floor":"6-B1","kind":"toilet","poly":[(580,1643,-78.9,14.5),(750,1663,-65,14.5),(700,1692,-65,19.6),(530,1672,-78.9,19.6)],"door":("m",-73,14.5)},
],
"columns": [
 {"floor":"6-B3","t":[0],"s":[-72,72],"step":8,"form":"round","size":1.3},
 {"floor":"6-B2","t":[-6,7],"s":[-54,-28],"step":8,"form":"round","size":1.0},
 {"floor":"6-B1","t":[2],"s":[-76,-48],"step":8,"form":"round","size":1.0},
],
"guess": [
 "place along the track: the platform's middle is put 28 m south-east of OSM's stop. The operator's distances ask for 50 to 75 m, the exits' stairs for about 20 to 30 (then the hall lies under the crossing and the lift to the street on the pavement)",
 "scale 14.4 px/m along (8 cars, 164 m), 14 px/m across",
 "depths of B1, B2 and B3 from the game's depth table",
 "exit 1's escalators rise 11.1 m on record: the street climbs towards that corner, the game's street is level, so they rise 8.0 m and are shorter",
 "the arms to exits 1 (9 m) and 4 (25 m) go west beyond the box: the map draws the feet right beside the hall, but both mouths lie 20 to 40 m further west than stairs from there would reach",
 "the exits' mouths lie nearer the middle of the road than drawn; exit 2's mouth is 1.6 m north of OSM's point",
 "lift between the halls: the map has it at the front edge on B1 and in the middle on B2; put between",
 "photographs (9: 4 of the platform, 3 of exits, 2 signs): one row of round columns 1.3 m, white tiles, flat ceiling; columns of the halls, spacings, gate lanes, clear heights and uses of the closed rooms are assumed",
],
}
