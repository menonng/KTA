# 망원, line 6 (map 2622 of the operator's site, 3402 px; the same drawing is dl/maps/m178.jpg)
{
"name": "망원", "lines": [6], "map": "data.go.kr 15004974 12.-6호선-망원역.jpg", "img": "2622.jpg", "photos": 9,
"frames": {
 # s along the tracks to the north-west, 0 at the platforms' middle; t to the north-east (towards the reader). B1's plane
 "M": {"px": [(512,1950),(2843,1396)], "cross": (1,1.04), "world": [(-1217.65,338.15),(-1353.7,143.65),(-1427.5,40)], "s0": -223.9,
       "S": [(512,-82),(2843,82)], "T": [(-81.5,-8.3),(0,0),(81.5,8.3)]},
},
"floors": [
 {"id":"6-B2S","frame":"M","dv":430,"line":6,"role":"platform","y":-13.75,"clear":2.9,
  "outline":[(440,2305,-82,-8.3),("m",-8,-8.3),(1450,1972,-5.9,-10.8),(1495,1962,-2.7,-10.8),(1500,1980,-2.7,-12.1),("m",9,-12.1),("m",9,-8.3),(2768,1745,82,-8.3),("m",82,-3.85),("m",-82,-3.85)],
  "paid":[[("m",-82,-8.3),("m",-8,-8.3),("m",-5.9,-10.8),("m",-2.7,-10.8),("m",-2.7,-12.1),("m",9,-12.1),("m",9,-8.3),("m",82,-8.3),("m",82,-3.85),("m",-82,-3.85)]]},
 {"id":"6-B2N","frame":"M","dv":430,"line":6,"role":"platform","y":-13.75,"clear":2.9,
  "outline":[("m",-82,3.85),("m",82,3.85),(2925,1910,82,8.3),(1885,2165,8.5,8.3),(1920,2205,8.5,11.3),("m",-3,11.3),("m",-3,14.4),(1640,2290,-12.4,14.4),(1505,2250,-18,8.3),(595,2462,-82,8.3)],
  "paid":[[("m",-82,3.85),("m",82,3.85),("m",82,8.3),("m",8.5,8.3),("m",8.5,11.3),("m",-3,11.3),("m",-3,14.4),("m",-12.4,14.4),("m",-18,8.3),("m",-82,8.3)]]},
 {"id":"6-B1","frame":"M","line":6,"role":"hall","y":-8.83,"clear":3.0,
  "outline":[(1353,1683,-19.2,-5.3),(1533,1640,-6.4,-5.3),(1500,1603,-6.4,-8.3),("m",-2,-8.3),("m",-2,-12.8),("m",7.9,-12.8),("m",7.9,-19.6),("m",13.4,-19.6),(1800,1538,14.6,-8.3),(1880,1505,20.7,-8.3),(2043,1680,20.7,8.3),("m",8.3,8.3),("m",8.3,11.6),("m",4.9,11.6),("m",4.9,8.3),("m",-9.2,8.3),("m",-9.2,13.8),("m",-14,13.8),("m",-14,8.3),(1480,1820,-19.2,8.3)],
  "paid":[[("m",7.95,-19.6),("m",13.4,-19.6),("m",14.6,-8.3),("m",20.7,-8.3),("m",20.7,8.3),("m",8.3,8.3),("m",8.3,11.6),("m",4.9,11.6),("m",4.9,8.3),("m",0,8.3),(1680,1670,0,-.2),(1786,1643,7.95,-.2)]]},
 {"id":"6-PS","frame":"M","dv":100,"line":6,"role":"passage","y":-10.85,"clear":2.6,"outline":[("m",-6.2,-19.6),("m",4,-19.6),("m",4,-16.3),("m",-6.2,-16.3)],"paid":[[("m",-6.2,-19.6),("m",4,-19.6),("m",4,-16.3),("m",-6.2,-16.3)]]},
 {"id":"6-PN","frame":"M","dv":200,"line":6,"role":"passage","y":-11.1,"clear":2.6,"outline":[("m",3,11.5),("m",16.4,11.5),("m",16.4,13),("m",16.4,16.6),("m",3,16.6)],"paid":[[("m",3,11.5),("m",16.4,11.5),("m",16.4,16.6),("m",3,16.6)]]},
 {"id":"6-2","frame":"M","dv":-150,"line":6,"role":"passage","y":-3.53,"clear":2.6,"outline":[("m",1.5,-26.6),("m",11.6,-26.6),("m",11.6,-16.2),("m",8,-16.2),("m",8,-23.3),("m",1.5,-23.3)]},
 {"id":"6-1","frame":"M","dv":-30,"line":6,"role":"passage","y":-1.03,"clear":2.6,"outline":[("m",4.3,9.2),("m",7,9.2),("m",7,12.6),("m",4.3,12.6)]},
],
"platforms": [{"line":6,"form":"side","floors":["6-B2S","6-B2N"],"axis":[("m",-80,0),("m",80,0)],"edge":3.85}],
"stairs": [
 {"from":"6-B2S","to":"6-PS","a":("m",-4.3,-10.8),"b":("m",-4.3,-16.3),"w":3.0,"form":"stair","land":0},
 {"from":"6-PS","to":"6-B1","a":("m",4,-18),"b":("m",7.9,-18),"w":3.0,"form":"stair","land":0},
 {"from":"6-B2N","to":"6-PN","a":("m",-3,12.9),"b":("m",3,12.9),"w":2.8,"form":"stair","land":0},
 {"from":"6-PN","to":"6-B1","a":("m",14.2,13),"b":("m",14.2,8.4),"w":3.6,"form":"stair","land":0},
 {"from":"6-B1","to":"6-2","a":("m",3.7,-12.8),"b":("m",3.7,-23.3),"w":4.4,"form":"up+stair","land":1},
 {"from":"6-B1","to":"6-1","a":("m",-9.2,10.9),"b":("m",4.3,10.9),"w":3.2,"form":"up+stair","land":0},
],
"exits": [
 {"no":"1","osm":3071551733,"floor":"6-1","foot":("m",7,10.9),"top":(-1342.4,140.8),"w":3.2,"form":"stair","land":0},
 {"no":"2","osm":3071551633,"floor":"6-2","foot":("m",9.8,-16.2),"top":(-1359.1,151.95),"w":3.4,"form":"stair","land":0},
],
"gates": [{"floor":"6-B1","line":6,"a":(1680,1525,7.95,-11.6),"b":(1740,1590,7.95,-5.6),"lanes":6,"into":("m",12,-8)},
 {"floor":"6-B1","line":6,"a":(1690,1695,0,1),"b":(1755,1755,0,7),"lanes":6,"into":("m",4,4)}],
"lifts": [
 {"at":(1625,1520,5,-10.5),"on":"6-B1","floors":["6-B2S","6-B1","street"]},
 {"at":(1820,1795,6.6,10),"on":"6-B1","floors":["6-B2N","6-B1"]},
],
"rooms": [
 {"floor":"6-B1","kind":"machine","poly":[(429,1865,-82,-8.3),("m",-47,-8.3),("m",-47,8.3),(595,2035,-82,8.3)],"door":("m",-47,6)},
 {"floor":"6-B1","kind":"machine","poly":[("m",-46.9,-4.2),("m",-19.3,-4.2),("m",-19.3,8.3),("m",-46.9,8.3)],"door":("m",-19.3,3)},
 {"floor":"6-B1","kind":"office","poly":[("m",-46.9,-8.3),(1500,1603,-6.5,-8.3),("m",-6.5,-5.4),("m",-19.3,-5.4),("m",-19.3,-4.3),("m",-46.9,-4.3)],"door":("m",-12,-5.4)},
 {"floor":"6-B1","kind":"office","poly":[(1880,1505,20.8,-8.3),(2085,1455,36,-8.3),("m",36,8.3),(2043,1680,20.8,8.3)],"door":("m",20.8,3)},
 {"floor":"6-B1","kind":"machine","poly":[("m",36.1,-8.3),(2763,1312,82,-8.3),(2923,1480,82,8.3),("m",36.1,8.3)],"door":("m",36.1,0)},
 {"floor":"6-B1","kind":"toilet","poly":[(1650,1830,-17,13.9),(1710,1828,-10.6,13.9),(1865,1998,-10.6,27),(1757,2018,-17,27)],"door":("m",-12.5,13.9)},
],
"columns": [
 {"floor":"6-B1","t":[0],"s":[-15,-2],"step":7,"form":"round","size":1.0},
],
"guess": [
 "the south-west lift set 1.4 m back from the gate line, which it would otherwise block",
 "place along the track: the platforms' middle is put 13.5 m south-east of OSM's stops, so that the two exits come out where OSM has them; the operator's distances ask for about 40 m the same way",
 "side platforms 4.45 m wide, box 16.6 m (photographs: a walk of about 4 m between the wall and the screen doors, no columns; the map draws the south-west one a little wider)",
 "depths of B1 and B2 from the game's depth table; exit 1 by its escalator's rise of 7.8 m, exit 2 by 5.3 m (which of the two belongs where follows from the few steps drawn at exit 1's top)",
 "both platforms reach the paid half of the hall by two flights with a passage between (side as drawn): their heights (-10.85 and -11.1) and lengths are fitted, the south-west one passes under the stair to exit 2",
 "exit 2's upper landing lies 23 m out on the map, under the corner building; its last flight comes back to the pavement",
 "exits 1 and 2 stand in glazed halls of their own on the street (photographs); their mouths are 2.8 m from OSM's points, on the pavement",
 "photographs (9: 4 of the platforms, 4 of the exits, a sign): columns of the hall, gate lanes, clear heights and uses of the closed rooms are assumed",
],
}
