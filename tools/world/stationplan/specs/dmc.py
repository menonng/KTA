# 디지털미디어시티, line 6 (map m213 of 서울교통공사). The floors of the airport railroad, with exits 7, 8 and 9, are not in this plan
{
"name": "디지털미디어시티", "lines": [6], "map": "OA-11984 6호선/9.-디지털미디어시티.jpg", "img": "m213.jpg", "photos": 17, "also": "data.go.kr 15004974 9.-6호선-디지털미디어시티역.jpg of 2026-08: the escalators to the bridge, exit 1 a plain stair, the western lift's upper stop",
"frames": {
 # line 6, heading north-east, t > 0 = south-east: OSM's track; s 0 = OSM's station point. Along it: the bridge to 경의중앙 at the ends of OSM's platforms (s 31..62)
 "L6": {"px": [(1592,2112),(2735,1714)], "cross": (4.17,3.0), "world": [(-2225.2,-1968.1),(-1984.0,-2248.6)], "s0": -160, "S": [(1592,-64),(2735,101)], "T": [(-41.7,-10),(41.7,10)]},
},
"floors": [
 {"id":"6-W","frame":"L6","line":6,"role":"platform","y":-11.57,"clear":4.2,
  "outline":[(1583,2075,-71,-11),(2142,1833,34.8,-11),("m",34.8,-19),("m",67,-19),("m",67,-11),(2627,1645,101,-11),("m",101,-3.9),("m",-71,-3.9)],
  "paid":[[("m",-71,-11),("m",34.8,-11),("m",34.8,-19),("m",67,-19),("m",67,-11),("m",101,-11),("m",101,-3.9),("m",-71,-3.9)]]},
 {"id":"6-E","frame":"L6","line":6,"role":"platform","y":-11.57,"clear":4.2,
  "outline":[("m",-71,3.9),("m",101,3.9),(2723,1752,101,11),("m",51,11),(2433,1883,51,17.5),(2325,1892,34.8,17.5),("m",34.8,16),("m",22,16),("m",22,11),(1667,2162,-71,11)],
  "paid":[[("m",-71,3.9),("m",101,3.9),("m",101,11),("m",51,11),("m",51,17.5),("m",34.8,17.5),("m",34.8,16),("m",22,16),("m",22,11),("m",-71,11)]]},
 # the bridge over the tracks to 경의중앙's platforms
 {"id":"BR","frame":"L6","dv":-85,"line":6,"role":"passage","lines":[6,30],"y":-6.97,"clear":3.0,"spine":[("L6",29.3,16),("L6",29.3,-48),("L6",66,-48)],
  "outline":[(2033,1625,24,-58.7),(2292,1546,69,-58.7),(2358,1608,69,-38),("m",69,-14.8),("m",60.5,-14.8),("m",60.5,-38),(2158,1675,34.5,-38),(2325,1833,34.5,17),(2267,1871,24,17)],
  "paid":[[("m",24,-58.7),("m",69,-58.7),("m",69,-14.8),("m",60.5,-14.8),("m",60.5,-38),("m",34.5,-38),("m",34.5,17),("m",24,17)]]},
 {"id":"6-SB1","frame":"L6","dv":-186,"line":6,"role":"hall","y":-6.97,"clear":3.0,
  "outline":[("m",-139,-12),("m",-129,-12),("m",-129,-20.5),("m",-119,-20.5),("m",-119,-12),(1400,1968,-79.5,-12),("m",-79.5,-5),(1448,1970,-75,-5),(1496,2006,-75,5),("m",-79.5,5),("m",-79.5,13),(1312,2112,-120.5,13),(1240,2080,-120.5,3),("m",-139,3)],
  "paid":[[(1276,2032,-109.5,-12),("m",-79.5,-12),("m",-79.5,-5),("m",-75,-5),("m",-75,5),("m",-79.5,5),("m",-79.5,13),(1424,2068,-99,13),(1372,2026,-99,6),(1302,2056,-109.5,6)]]},
 # the way to the airport railroad, closed at its end, and its unpaid branch to exits 2 and 3 with gates
 {"id":"TR2","frame":"L6","dv":-186,"line":6,"role":"passage","lines":[6],"y":-6.97,"clear":2.8,"spine":[("L6",-81,-54),("L6",-84,-42),("L6",-95,-12)],
  "outline":[("m",-84.4,-62),("m",-77,-62),(1216,1900,-77,-39),(1328,1996,-91,-11.98),(1288,1980,-99,-11.98),(1218,1920,-88,-39),("m",-129.01,-39),("m",-129.01,-46),("m",-84.4,-46)],
  "paid":[[("m",-84.4,-62),("m",-77,-62),("m",-77,-39),("m",-91,-11.98),("m",-99,-11.98),("m",-88,-39),("m",-108,-39),("m",-108,-46),("m",-84.4,-46)]]},
 {"id":"6-X","frame":"L6","dv":-186,"line":6,"role":"passage","y":-6.97,"clear":2.8,"outline":[("m",-139,-46),("m",-129,-46),("m",-129,-12.01),("m",-139,-12.01)]},
 {"id":"6-NB1","frame":"L6","dv":-196,"line":6,"role":"hall","y":-6.97,"clear":3.0,
  "outline":[("m",82,-12),(2671,1437,104,-12),("m",121,-12),("m",121,-24),("m",131,-24),("m",131,-45),("m",139.8,-45),("m",139.8,-24),(2919,1361,147,-24),(2957,1399,147,4),("m",162,4),("m",162,-50),("m",192,-82),("m",201,-82),("m",172,-48),(3100,1392,172,13),("m",82,13)],
  "paid":[[("m",82,-12),("m",104,-12),(2781,1397,121,-12),(2838,1442,121,13),("m",82,13)]]},
],
"platforms": [
 {"line":6,"form":"side","floors":["6-W","6-E"],"axis":[("m",-64,0),("m",96,0)],"edge":3.9},
],
"stairs": [
 # line 6, south hall
 {"from":"6-W","to":"6-SB1","a":(1575,2079,-70.4,-8.6),"b":(1400,1968,-79.7,-8.6),"w":3.6,"form":"stair+up","land":1},
 {"from":"6-E","to":"6-SB1","a":(1654,2150,-70.4,8.6),"b":(1492,2028,-79.7,8.6),"w":3.6,"form":"stair+up","land":1},
 # to the bridge
 {"from":"6-W","to":"BR","a":(2275,1754,43.6,-15),"b":(2175,1692,34.3,-15),"w":3.6,"form":"stair+up","land":1},
 {"from":"6-E","to":"BR","a":(2417,1883,43.6,14),"b":(2317,1821,34.3,14),"w":3.6,"form":"stair+up","land":1},
 # north hall
 {"from":"6-W","to":"6-NB1","a":(2631,1660,97,-8.4),"b":(2710,1418,106.3,-8.4),"w":3.4,"form":"stair+up","land":1},
 {"from":"6-E","to":"6-NB1","a":(2719,1745,97,8.4),"b":(2776,1490,106.3,8.4),"w":3.4,"form":"stair+up","land":1},
],
"exits": [
 {"no":"1","osm":3401440797,"floor":"6-NB1","foot":("L6",171.8,-45.6),"top":(-2034.4,-2259.9),"w":3.4,"form":"stair","land":1},
 {"no":"2","osm":3401440795,"floor":"6-X","foot":("L6",-138.8,-40.5),"top":(-2250.8,-1999.1),"w":3.4,"form":"stair+up+down","land":1},
 {"no":"3","osm":3401440794,"floor":"6-SB1","foot":("L6",-123.8,-20.3),"top":(-2227.7,-2018.0),"w":4,"form":"stair","land":1},
 {"no":"4","osm":3401440796,"floor":"6-NB1","foot":("L6",139.6,-41.3),"top":(-2052.1,-2232.7),"w":3,"form":"stair+up","land":1},
 {"no":"5","osm":3401440798,"floor":"6-NB1","foot":("L6",196.8,-81.8),"top":(-2065.0,-2301.2),"w":3.4,"form":"stair","land":1},
],
"gates": [
 {"floor":"6-SB1","line":6,"a":(1288,2042,-109.5,0),"b":(1302,2056,-109.5,5),"lanes":4,"into":("m",-107,2)},
 {"floor":"6-SB1","line":6,"a":(1388,2038,-99,7),"b":(1406,2052,-99,11.5),"lanes":4,"into":("m",-97,9)},
 {"floor":"TR2","line":6,"a":(1196,1978,-108,-45),"b":(1213,1974,-108,-40),"lanes":4,"into":("m",-106,-42)},
 {"floor":"6-NB1","line":6,"a":(2805,1413,121,-6),"b":(2836,1442,121,2),"lanes":7,"into":("m",119,-2)},
],
"lifts": [
 {"at":(2288,1925,25,14),"on":"6-E","floors":["6-E","BR"]},
 {"at":(2333,1696,64,-16.8),"on":"6-W","floors":["6-W","BR"]},
 {"at":(2533,1668,87,-9),"on":"6-W","floors":["6-W","6-NB1"]},
 {"at":(2664,1778,85,9),"on":"6-E","floors":["6-E","6-NB1"]},
 {"at":(2743,1363,124,-21),"on":"6-NB1","floors":["6-NB1","street"]},
],
"rooms": [
 {"floor":"6-SB1","kind":"machine","poly":[("m",-139,3.2),("m",-120.7,3.2),("m",-120.7,20),("m",-139,20)],"door":("m",-130,3.1)},
 {"floor":"6-SB1","kind":"toilet","poly":[(1224,2004,-117,-19),("m",-110,-19),("m",-110,-12.2),("m",-117,-12.2)],"door":("m",-113,-12.1)},
 {"floor":"6-SB1","kind":"machine","poly":[("m",-74.8,-6),("m",-60,-6),("m",-60,6),("m",-74.8,6)],"door":("m",-74.9,2)},
 {"floor":"6-NB1","kind":"machine","poly":[(2340,1473,58,-24),("m",81.8,-24),("m",81.8,13),(2471,1592,58,13)],"door":("m",81.9,2)},
 {"floor":"6-NB1","kind":"office","poly":[("m",82,-24),("m",120.8,-24),("m",120.8,-12.2),("m",82,-12.2)],"door":("m",98,-12.1)},
 {"floor":"6-NB1","kind":"toilet","poly":[("m",147.2,-24),("m",155,-24),("m",155,-5),("m",147.2,-5)],"door":("m",147.1,-10)},
],
"columns": [
 {"floor":"6-SB1","t":[-2],"s":[-106,-84],"step":8,"form":"square","size":0.9},
 {"floor":"6-NB1","t":[0],"s":[88,144],"step":8,"form":"square","size":0.9},
 {"floor":"BR","t":[-48],"s":[40,64],"step":8,"form":"square","size":0.8},
],
"guess": [
 "the change to the airport railroad is closed: the passage ends at a wall where the flight down to the long passage begins",
 "경의중앙 (line 30) stands in the open: not in this plan. Three flights (each a stair and two escalators) climb from the bridge BR to the south-east ends of its platforms, exit 6 is its own",
 "line 6's platform along its track: laid so that the bridge meets the ends of 경의중앙's platforms in OSM; OSM's station point is 15 m off its middle",
 "exits 1, 2, 3 and 5: passages before them stretched to reach OSM's points; the road underpass between them is not checked",
 "exit 4: its stair ends in a ground hall in truth (floor 1F of the map), here in the street",
 "the landing between the bridge's wing and the lift from the west platform: the maps draw it at the wing's corner, its length here follows from the widths given to the platforms",
 "line 6's platform widths", "gate lanes counted on the map", "columns: spacing", "what the grey rooms are used for",
],
}
