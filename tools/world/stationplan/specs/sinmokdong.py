# 신목동 (line 9): no free station map; laid out from OpenStreetMap, the walkway network of OA-21213, tables and photographs
{
"name":"신목동","lines":[9],"map":"-","img":"none.png","photos":2,
"also":"no map: OpenStreetMap (tracks, exits, stops); Seoul open data OA-21213 (walkways under the ground, 2020); data.go.kr 15041160 (floors), 15041262 (toilets), 15041522 (six cars), 15176838 (number of lifts and escalators); Korean Wikipedia (two side platforms, two tracks); photographs",
"frames":{
 # middle between OSM's two tracks, heading south (towards 선유도), t > 0 = west; s 0 = OSM's stops
 "L9":{"px":[(0,300),(400,300)],"cross":(1,0.6),"world":[(-3784.1,1336.0),(-3769.3,1362.8),(-3755.0,1389.0),(-3742.8,1416.3),(-3730.5,1443.7),(-3717.8,1470.9),(-3705.0,1498.0),(-3692.3,1525.0),(-3678.7,1551.7)],"s0":-120.4,"S":[(0,-200),(400,200)],"T":[(-100,-100),(100,100)]},
},
"floors":[
 {"id":"9-H","frame":"L9","line":9,"role":"hall","y":-12.0,"clear":3.2,
  "outline":[("m",-62,-12.5),("m",26.3,-12.5),("m",26.3,12.5),("m",16.8,12.5),("m",16.8,25.9),("m",10,25.9),("m",10,12.5),("m",-15,12.5),("m",-15,43),("m",-21,43),("m",-21,38.7),("m",-37.8,38.7),("m",-37.8,32),("m",-21,32),("m",-21,12.5),("m",-62,12.5)],
  "paid":[[("m",-62,-12.5),("m",-23.5,-12.5),("m",-23.5,12.5),("m",-62,12.5)]]},
 {"id":"9-W","frame":"L9","line":9,"role":"platform","y":-18.0,"clear":3.2,
  "outline":[("m",-82.5,3.8),("m",82.5,3.8),("m",82.5,8.8),("m",-22,8.8),("m",-22,12.5),("m",-62,12.5),("m",-62,8.8),("m",-82.5,8.8)],
  "paid":[[("m",-82.5,3.8),("m",82.5,3.8),("m",82.5,12.5),("m",-82.5,12.5)]]},
 {"id":"9-E","frame":"L9","line":9,"role":"platform","y":-18.0,"clear":3.2,
  "outline":[("m",-82.5,-3.8),("m",-82.5,-8.8),("m",-62,-8.8),("m",-62,-12.5),("m",-22,-12.5),("m",-22,-8.8),("m",82.5,-8.8),("m",82.5,-3.8)],
  "paid":[[("m",-82.5,-3.8),("m",-82.5,-12.5),("m",82.5,-12.5),("m",82.5,-3.8)]]},
],
"platforms":[{"line":9,"form":"side","floors":["9-W","9-E"],"axis":[("m",-78,0),("m",-65,0),("m",-52,0),("m",-39,0),("m",-26,0),("m",-13,0),("m",0,0),("m",13,0),("m",26,0),("m",39,0),("m",52,0),("m",65,0),("m",78,0)],"edge":3.8}],
"stairs":[
 {"from":"9-W","to":"9-H","a":("m",-56.6,10.6),"b":("m",-46,10.6),"w":3.6,"form":"up+stair","land":0},
 {"from":"9-W","to":"9-H","a":("m",-27.4,10.6),"b":("m",-38,10.6),"w":3.6,"form":"stair+up","land":0},
 {"from":"9-E","to":"9-H","a":("m",-56.6,-10.6),"b":("m",-46,-10.6),"w":3.6,"form":"stair+up","land":0},
 {"from":"9-E","to":"9-H","a":("m",-27.4,-10.6),"b":("m",-38,-10.6),"w":3.6,"form":"up+stair","land":0},
],
"exits":[
 {"no":"1","osm":3396415955,"floor":"9-H","foot":("m",-37.8,35.4),"top":(-3786.9,1404.4),"w":5,"form":"up+stair+down","land":1},
 {"no":"2","osm":3396415956,"floor":"9-H","foot":("m",13.4,25.9),"top":(-3770.0,1477.0),"w":5,"form":"up+stair+down","land":1},
 {"no":"3","osm":3396415954,"floor":"9-H","foot":("m",26.3,-8.3),"top":(-3701.6,1485.8),"w":5,"form":"up+stair+down","land":1},
],
"gates":[{"floor":"9-H","line":9,"a":("m",-23.5,-7),"b":("m",-23.5,7),"lanes":13,"into":("m",-26,0)}],
"lifts":[
 {"at":("m",-42,10.6),"on":"9-W","floors":["9-W","9-H"]},
 {"at":("m",-42,-10.6),"on":"9-E","floors":["9-E","9-H"]},
 {"at":("m",-18,40.6),"on":"9-H","floors":["9-H","street"]},
],
"rooms":[{"floor":"9-H","kind":"toilet","poly":[("m",16.8,12.5),("m",26.3,12.5),("m",26.3,18.5),("m",16.8,18.5)],"door":("m",21.5,12.5)}],
"columns":[{"floor":"9-W","t":[7.6],"s":[-76,78],"step":8.6,"form":"round","size":1.1},{"floor":"9-E","t":[-7.6],"s":[-76,78],"step":8.6,"form":"round","size":1.1},{"floor":"9-H","t":[-4.5,4.5],"s":[-56,24],"step":8.6,"form":"round","size":0.9}],
"guess":[
 "no free map of this station exists: what no source shows is laid out by rule, as listed here",
 "from sources: the public part of the hall between s -20 and 26 and the ways to exits 1-3 (OA-21213; the way to exit 2 only as two points), exits and tracks (OSM), hall on B2 with the toilet outside the gates beside exit 2, platforms on B3 (15041160, 15041262), two side platforms with two tracks between (Wikipedia), columns along the wall and the stair in a recess (photographs)",
 "heights: none published; 12 m and 18 m are the estimates of the game's depth table for this line's three-storey stations",
 "the part inside the gates, the four flights to the platforms and the number of gate lanes are by rule: exit 3 climbs along the south end of the hall, so all flights lie north of the public part",
 "escalators: the register has ten; two at each exit and one in each flight to the platforms, by rule",
 "exits: tops from OSM; the stairs run as the walkway of OA-21213 points, length by rule",
 "lifts: the register has four; two to the platforms and one to the street by exit 1 are set, all three places by rule; the fourth is left out",
 "platforms 165 m by rule for eight cars (six run); tracks 4.2 m apart by rule (OSM draws 3 to 9 m)",
],
}
