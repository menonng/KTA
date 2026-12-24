# 샛강 (line 9 and 신림선): no free station map; laid out from OpenStreetMap, the walkway network of OA-21213, tables and photographs
{
"name":"샛강","lines":[9,0],"map":"-","img":"none.png","photos":15,
"also":"no map: OpenStreetMap (tracks and their layers, exits, stops); Seoul open data OA-21213 (walkways under the ground, 2020, before the 신림선); data.go.kr 15041160 (floors), 15041262 (toilets), 15041522 (six cars), 15176838 (number of lifts and escalators of both lines); Korean Wikipedia (side platforms on both lines, two passing tracks on line 9); photographs",
"frames":{
 # line 9: middle between OSM's two tracks, heading south-east (towards 노량진), t > 0 = south-west; s 0 = OSM's stops
 "L9":{"px":[(0,300),(400,300)],"cross":(1,0.6),"world":[(187.0,4326.3),(211.4,4358.2),(235.2,4390.4),(258.8,4422.7),(283.0,4454.4),(307.2,4486.2),(331.2,4518.2)],"s0":-120.1,"S":[(0,-200),(400,200)],"T":[(-100,-100),(100,100)]},
 # 신림선: middle between OSM's two tracks, heading north-east (to the end of the line), t > 0 = south-east; s 0 = OSM's stops
 "L0":{"px":[(500,300),(900,300)],"cross":(1,0.6),"world":[(287.1,4504.3),(301.4,4483.8),(315.7,4463.4),(330.0,4442.9),(344.3,4422.4),(375.2,4384.4),(405.8,4346.0)],"s0":-99.9,"S":[(500,-200),(900,200)],"T":[(-100,-100),(100,100)]},
},
"floors":[
 {"id":"9-H","frame":"L9","line":9,"role":"hall","y":-12.0,"clear":3.2,
  "outline":[("m",-58,-14.8),("m",-21.4,-14.8),("m",-21.4,-23.7),("m",-14,-23.7),("m",-14,-14.8),("m",-0.4,-14.8),("m",-0.4,-52.5),("m",6.2,-52.5),("m",6.2,-14.8),("m",30.4,-14.8),("m",30.4,-42.3),("m",36.8,-42.3),("m",36.8,-46),("m",40.8,-46),("m",40.8,-39),("m",36.8,-39),("m",36.8,-14.8),
             ("m",39.5,-14.8),("m",39.5,-27),("m",46,-27),("m",46,-14.8),("m",66,-14.8),("m",66,14.8),("m",-14,14.8),("m",-14,23.4),("m",-21.4,23.4),("m",-21.4,14.8),("m",-58,14.8)],
  "paid":[[("m",-58,-14.8),("m",-22.5,-14.8),("m",-22.5,14.8),("m",-58,14.8)],[("m",37.5,-14.8),("m",39.5,-14.8),("m",39.5,-27),("m",46,-27),("m",46,-14.8),("m",66,-14.8),("m",66,14.8),("m",37.5,14.8)]]},
 {"id":"9-S","frame":"L9","line":9,"role":"platform","y":-18.0,"clear":3.2,
  "outline":[("m",-82.5,7.7),("m",82.5,7.7),("m",82.5,12.4),("m",64,12.4),("m",64,14.8),("m",47,14.8),("m",47,12.4),("m",-23,12.4),("m",-23,14.8),("m",-48,14.8),("m",-48,12.4),("m",-82.5,12.4)],
  "paid":[[("m",-82.5,7.7),("m",82.5,7.7),("m",82.5,14.8),("m",-82.5,14.8)]]},
 {"id":"9-N","frame":"L9","line":9,"role":"platform","y":-18.0,"clear":3.2,
  "outline":[("m",-82.5,-7.7),("m",-82.5,-12.4),("m",-48,-12.4),("m",-48,-14.8),("m",-23,-14.8),("m",-23,-12.4),("m",47,-12.4),("m",47,-14.8),("m",64,-14.8),("m",64,-12.4),("m",82.5,-12.4),("m",82.5,-7.7)],
  "paid":[[("m",-82.5,-7.7),("m",-82.5,-14.8),("m",82.5,-14.8),("m",82.5,-7.7)]]},
 {"id":"0-H","frame":"L0","line":0,"role":"hall","y":-12.0,"clear":3.2,"clip":False,
  "outline":[("L9",39.5,-27),("L9",46,-27),("m",-30,-7),("m",-30,11.5),("m",5,11.5),("m",5,-11.5),("m",-26,-11.5)],
  "paid":[[("L9",39.5,-27),("L9",46,-27),("m",-30,-7),("m",-30,11.5),("m",5,11.5),("m",5,-11.5),("m",-26,-11.5)]]},
 {"id":"0-E","frame":"L0","line":0,"role":"platform","y":-26.5,"clear":3.2,"outline":[("m",-24,3.5),("m",24,3.5),("m",24,11.5),("m",-24,11.5)],"paid":[[("m",-24,3.5),("m",24,3.5),("m",24,11.5),("m",-24,11.5)]]},
 {"id":"0-W","frame":"L0","line":0,"role":"platform","y":-26.5,"clear":3.2,"outline":[("m",-24,-3.5),("m",-24,-11.5),("m",24,-11.5),("m",24,-3.5)],"paid":[[("m",-24,-3.5),("m",-24,-11.5),("m",24,-11.5),("m",24,-3.5)]]},
],
"platforms":[
 {"line":9,"form":"side","floors":["9-S","9-N"],"axis":[("m",-78,0),("m",-52,0),("m",-26,0),("m",0,0),("m",26,0),("m",52,0),("m",78,0)],"edge":7.7},
 {"line":0,"form":"side","floors":["0-E","0-W"],"axis":[("m",-20,0),("m",0,0),("m",20,0)],"edge":3.5},
],
"stairs":[
 {"from":"9-S","to":"9-H","a":("m",-27.4,13.1),"b":("m",-38,13.1),"w":3.2,"form":"stair+up","land":0},
 {"from":"9-N","to":"9-H","a":("m",-27.4,-13.1),"b":("m",-38,-13.1),"w":3.2,"form":"up+stair","land":0},
 {"from":"9-S","to":"9-H","a":("m",59.6,13.1),"b":("m",49,13.1),"w":3.2,"form":"up+stair","land":0},
 {"from":"9-N","to":"9-H","a":("m",59.6,-13.1),"b":("m",49,-13.1),"w":3.2,"form":"stair+up","land":0},
 {"from":"0-E","to":"0-H","a":("m",13.8,9.1),"b":("m",-11.5,9.1),"w":4.6,"form":"up+stair+down","land":0},
 {"from":"0-W","to":"0-H","a":("m",13.8,-9.1),"b":("m",-11.5,-9.1),"w":4.6,"form":"up+stair+down","land":0},
],
"exits":[
 {"no":"1","osm":3396415986,"floor":"9-H","foot":("m",-21.4,-20.6),"top":(248.4,4373.7),"w":5,"form":"up+stair+down","land":1},
 {"no":"2","osm":3396415988,"floor":"9-H","foot":("m",2.9,-52.5),"top":(321.8,4379.1),"moved":"3 m off the carriageway, on the line of the walkway","w":5,"form":"up+stair+down","land":1},
 {"no":"3","osm":3396415987,"floor":"9-H","foot":("m",33.7,-42.3),"top":(332.0,4409.3),"moved":"6 m off the carriageway, to the end of the walkway of OA-21213","w":5,"form":"up+stair+down","land":1},
 {"no":"4","osm":3396415985,"floor":"9-H","foot":("m",-21.4,20.4),"top":(215.5,4398.1),"w":5,"form":"up+stair+down","land":1},
],
"gates":[
 {"floor":"9-H","line":9,"a":("m",-22.5,-6),"b":("m",-22.5,6),"lanes":11,"into":("m",-25,0)},
 {"floor":"9-H","line":9,"a":("m",37.5,-6),"b":("m",37.5,6),"lanes":11,"into":("m",40,0)},
],
"lifts":[
 {"at":("m",-43,13),"on":"9-S","floors":["9-S","9-H"]},
 {"at":("m",-43,-13),"on":"9-N","floors":["9-N","9-H"]},
 {"at":("m",38.8,-43.6),"on":"9-H","floors":["9-H","street"]},
 {"at":("m",-19,9.6),"on":"0-E","floors":["0-E","0-H"]},
 {"at":("m",-19,-9.6),"on":"0-W","floors":["0-W","0-H"]},
],
"rooms":[{"floor":"9-H","kind":"toilet","poly":[("m",11.5,-14.8),("m",22.5,-14.8),("m",22.5,-20.8),("m",11.5,-20.8)],"door":("m",17,-14.8)}],
"columns":[{"floor":"9-S","t":[11.2],"s":[-76,78],"step":8.6,"form":"square","size":1.0},{"floor":"9-N","t":[-11.2],"s":[-76,78],"step":8.6,"form":"square","size":1.0},{"floor":"9-H","t":[-8,8],"s":[-54,64],"step":8.6,"form":"round","size":1.2},{"floor":"0-H","t":[-4,4],"s":[-24,3],"step":9,"form":"round","size":0.9}],
"guess":[
 "no free map of this station exists: what no source shows is laid out by rule, as listed here",
 "from sources: the public part of line 9's hall between s -20 and 36 and the ways to exits 1-4 (OA-21213), exits, wheelchair way at exit 3 and tracks (OSM), hall on B2 with the toilet outside the gates towards exit 3, platforms on B3 (15041160, 15041262), side platforms on both lines and two passing tracks on line 9 (Wikipedia), the change inside the gates along a level passage, round columns at the gates, a stair with escalators inside the 신림선 platforms (photographs)",
 "heights: none published; 12 m and 18 m are the estimates of the game's depth table for line 9; the 신림선 is drawn at 26.5 m because OSM puts it one layer under line 9, whose tunnel it crosses just south of the station",
 "both ends of line 9's hall inside the gates, its four flights to the platforms, the number of gate lanes, the way of the change passage and the whole hall of the 신림선 are by rule; the change passage leaves the end of the hall nearest the 신림선's tracks",
 "escalators: the register has twelve on line 9 (two at each exit, one in each platform flight) and four on the 신림선 (two at each platform); their division is by rule",
 "exits: tops from OSM, 1, 2 and 3 moved 3, 3 and 6 m out of the carriageway onto the line of the walkway; the stairs run as the walkway of OA-21213 points, length by rule",
 "lifts: the register has five on line 9 and two on the 신림선; the places at the platforms are by rule, the one to the street is by exit 3; two of line 9's are not known and left out",
 "platforms: line 9 165 m by rule for eight cars (six run), outer tracks 12 m apart as at 선유도 (OSM draws 5 to 8 m); 신림선 48 m for three cars and tracks 4 m apart by rule (OSM draws 11 m)",
],
}
