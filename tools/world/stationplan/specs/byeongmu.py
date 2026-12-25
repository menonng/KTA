# 서울지방병무청 (신림선): no free station map; laid out from OpenStreetMap, a table, text and photographs
{
"name":"서울지방병무청","lines":[0],"map":"-","img":"none.png","photos":18,
"also":"no map: OpenStreetMap (tracks, stops, exits, streets, buildings); data.go.kr 15176838 (12 lifts and escalators); Korean Wikipedia (two side platforms) and other text (two floors under the ground; platforms 30 m long for three cars; one exit on each side of the road); photographs. OA-21213 is of 2020 and has no station of this line",
"frames":{
 # middle between OSM's two tracks, heading south (towards 보라매), t > 0 = west; s 0 = OSM's stops
 "L0":{"px":[(200,500),(600,500)],"cross":(1,0.6),"world":[(-226.85,5619.36),(-244.85,5676.6),(-262.85,5733.84)],"s0":-60.0,"S":[(200,-200),(600,200)],"T":[(-100,-100),(100,100)]},
},
"floors":[
 {"id":"0-H","frame":"L0","line":0,"role":"hall","y":-9.0,"clear":3.0,
  "outline":[("m",-29,11.5),("m",-29,-14.9),("m",-23.5,-14.9),("m",-23.5,-9.8),("m",-17.3,-9.8),("m",-17.3,-16.6),("m",6,-16.6),("m",6,-12),("m",-14.9,-12),("m",-14.9,-11.5),("m",-2.4,-11.5),("m",-2.4,-6.5),("m",-7.4,-6.5),
             ("m",-7.4,6.5),("m",-2.4,6.5),("m",-2.4,11.5),("m",-14.9,11.5),("m",-14.9,13.4),("m",18.6,13.4),("m",18.6,18.6),("m",-18,18.6),("m",-18,11.5)],
  "paid":[[("m",-14.3,-11.5),("m",-2.4,-11.5),("m",-2.4,11.5),("m",-14.3,11.5)]]},
 {"id":"0-E","frame":"L0","line":0,"role":"platform","y":-17.5,"clear":3.2,"outline":[("m",-17.6,-3.5),("m",-17.6,-11.5),("m",17.6,-11.5),("m",17.6,-3.5)],"paid":[[("m",-17.6,-3.5),("m",-17.6,-11.5),("m",17.6,-11.5),("m",17.6,-3.5)]]},
 {"id":"0-W","frame":"L0","line":0,"role":"platform","y":-17.5,"clear":3.2,"outline":[("m",-17.6,3.5),("m",17.6,3.5),("m",17.6,11.5),("m",-17.6,11.5)],"paid":[[("m",-17.6,3.5),("m",17.6,3.5),("m",17.6,11.5),("m",-17.6,11.5)]]},
],
"platforms":[
 {"line":0,"form":"side","floors":["0-E","0-W"],"axis":[("m",-17.6,0),("m",0,0),("m",17.6,0)],"edge":3.5},
],
"stairs":[
 {"from":"0-E","to":"0-H","a":("m",7.4,-8.9),"b":("m",-7.5,-8.9),"w":4.6,"form":"up+stair+down","land":0},
 {"from":"0-W","to":"0-H","a":("m",7.4,8.9),"b":("m",-7.5,8.9),"w":4.6,"form":"up+stair+down","land":0},
],
"exits":[
 {"no":"1","osm":9787649497,"floor":"0-H","foot":("m",-23.5,-12.4),"top":(-231.04,5674.02),"w":4.6,"form":"up+stair+down","land":1},
 {"no":"2","osm":9787649496,"floor":"0-H","foot":("m",18.6,16),"top":(-270.77,5705.68),"moved":"off the carriageway, behind a strip of pavement as in the photograph","w":4.6,"form":"up+stair+down","land":1},
],
"gates":[
 {"floor":"0-H","line":0,"a":("m",-14.3,-6),"b":("m",-14.3,-2.2),"lanes":4,"into":("m",-12,-4)},
 {"floor":"0-H","line":0,"a":("m",-14.3,2.2),"b":("m",-14.3,6),"lanes":4,"into":("m",-12,4)},
],
"lifts":[
 {"at":("m",-11.9,-9.9),"on":"0-E","floors":["0-E","0-H"],"turn":-1.5708},
 {"at":("m",-11.9,9.9),"on":"0-W","floors":["0-W","0-H"],"turn":1.5708},
 {"at":("m",2.4,-13.2),"on":"0-H","floors":["0-H","street"]},
 {"at":("m",12,17.3),"on":"0-H","floors":["0-H","street"],"turn":3.1416},
],
"rooms":[
 {"floor":"0-H","kind":"office","poly":[("m",-28.5,11.5),("m",-18.6,11.5),("m",-18.6,17),("m",-28.5,17)],"door":("m",-23,11.5)},
 {"floor":"0-H","kind":"machine","poly":[("m",-7.4,-6.2),("m",9,-6.2),("m",9,6.2),("m",-7.4,6.2)],"door":("m",-7.4,1)},
 {"floor":"0-E","kind":"machine","poly":[("m",-17.6,-5.6),("m",-17.6,-11.5),("m",-13.7,-11.5),("m",-13.7,-5.6)],"door":("m",-13.7,-7)},
 {"floor":"0-W","kind":"machine","poly":[("m",-17.6,5.6),("m",-13.7,5.6),("m",-13.7,11.5),("m",-17.6,11.5)],"door":("m",-13.7,7)},
],
"columns":[{"floor":"0-H","t":[-6.5,0,6.5],"s":[-22.3,-22],"step":8,"form":"round","size":1.3},{"floor":"0-H","t":[0],"s":[-14.3,-14],"step":8,"form":"round","size":1.2}],
"guess":[
 "no free map of this station exists: what no source shows is laid out by rule, as listed here",
 "from sources: the line of the tracks, the middle of the platforms and the exits (OSM); two side platforms (Wikipedia), two floors, platforms 30 m long without spare length, one exit on each side of the road (text)",
 "from photographs: exit 1 opens to the south and goes down northwards, its street lift stands south of it; exit 2 opens to the south too, its lift is 25 m to the north (its sign); two gate lines of four with a round column between them, the platforms' side south of them, a wall with closed doors behind, the lift to the 보라매 platform just inside at the west, the flight behind it; a glazed office at the west wall and a passage beside it with a lift in it; on the 대방 platform a glass lift by the north end wall and the way out to the south",
 "which way a photograph looks is worked out from the direction signs and the side the trains stand on",
 "lifts and escalators: the register has twelve and does not tell which; read as four lifts (numbers 0151639 to 0151642) and eight escalators, two for each of the four flights",
 "heights: none published; the hall 9 m and the platforms 17.5 m down are by rule for two floors. The ground here is 13 m higher than at 대방 and 보라매, so the platforms may be deeper",
 "the ground falls 1 m from the hall to exit 2; floors are kept level",
 "lengths and widths of the hall, the passages, the flights and the rooms, and all places not named above are by rule; the passage to exit 1's lift, under the upper part of that exit's stair, is a guess",
 "platforms: 35 m, the least the format takes, for the 30 m of the text and the ends by the lift; 8 m wide with the flights, by rule; tracks 3.3 m apart by rule (OSM draws 12 m)",
 "exit 2: top moved 7.5 m from OSM's point, which lies on the carriageway; exit 1: 1.7 m",
 "toilets: no source tells of one, none is drawn; a snack machine is told of, but not where: left out",
],
}
