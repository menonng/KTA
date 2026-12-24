# 서강대 (경의중앙선): no station map found; built from OSM (station box, exits, tracks), text and the depth table
{
"name":"서강대","lines":[30],"map":"-","img":"none.png","photos":0,
"also":"no map: OpenStreetMap (station outline, exit canopies, tracks), namu.moe text (two floors, two side platforms, exits)",
"frames":{
 # heading south-east (towards 공덕), t > 0 = south-west; s 0 = midway between OSM's stop points
 "L30":{"px":[(0,200),(900,200)],"cross":(1,0.6),"world":[(841,533),(915.6,599.6)],"s0":0,"S":[(0,-100),(900,100)],"T":[(-90,-20),(90,20)]},
},
"floors":[
 {"id":"30-S","frame":"L30","line":30,"role":"platform","y":-12.96,"clear":4.2,
  "outline":[("m",-90,4.4),("m",90,4.4),("m",90,10.2),("m",-90,10.2)],"paid":[[("m",-90,4.4),("m",90,4.4),("m",90,10.2),("m",-90,10.2)]]},
 {"id":"30-N","frame":"L30","line":30,"role":"platform","y":-12.96,"clear":4.2,
  "outline":[("m",-90,-10.2),("m",90,-10.2),("m",90,-4.4),("m",-90,-4.4)],"paid":[[("m",-90,-10.2),("m",90,-10.2),("m",90,-4.4),("m",-90,-4.4)]]},
 {"id":"30-H","frame":"L30","line":30,"role":"hall","y":-8.36,"clear":3.0,"outline":[("m",-37.20,13.60),("m",-31.00,13.60),("m",-31.00,13.20),("m",-8.00,13.20),("m",-8.00,14.60),("m",14.00,14.60),("m",14.00,30.00),("m",38.80,30.00),("m",38.80,22.00),("m",23.00,22.00),("m",23.00,-10.20),("m",-32.00,-10.20),("m",-32.00,6.00),("m",-37.20,6.00)],"holes":[[("m",-3.20,-5.50),("m",-3.20,-8.90),("m",6.00,-8.90),("m",6.00,-5.50)],[("m",6.00,8.90),("m",-3.20,8.90),("m",-3.20,5.50),("m",6.00,5.50)]],"paid":[[("m",23.00,-10.20),("m",-9.00,-10.20),("m",-9.00,10.40),("m",23.00,10.40)]]},
],
"platforms":[{"line":30,"form":"side","floors":["30-S","30-N"],"axis":[("m",-86,0),("m",86,0)],"edge":4.4}],
"stairs":[
 {"from":"30-S","to":"30-H","a":("m",31.2,7.2),"b":("m",22.9,7.2),"w":3.2,"form":"stair+up","land":0},
 {"from":"30-N","to":"30-H","a":("m",31.2,-7.2),"b":("m",22.9,-7.2),"w":3.2,"form":"stair+up","land":0},
 {"from":"30-S","to":"30-H","a":("m",-2.2,7.2),"b":("m",6.1,7.2),"w":3.2,"form":"stair","land":0},
 {"from":"30-N","to":"30-H","a":("m",-2.2,-7.2),"b":("m",6.1,-7.2),"w":3.2,"form":"stair","land":0},
],
"exits":[
 {"no":"1","osm":3406378781,"floor":"30-H","foot":("m",38.6,26),"top":(865.1,590.9),"w":5,"form":"stair+up","land":1},
 {"no":"2","osm":3406378780,"floor":"30-H","foot":("m",-37,9.8),"top":(794.6,505.2),"w":5,"form":"stair+up","land":1},
],
"gates":[{"floor":"30-H","line":30,"a":("m",-9,-4),"b":("m",-9,5),"lanes":7,"into":("m",-7,0)}],
"lifts":[
 {"at":("m",14,8.6),"on":"30-S","floors":["30-S","30-H"]},
 {"at":("m",14,-8.6),"on":"30-N","floors":["30-N","30-H"]},
 {"at":("m",-20,11.6),"on":"30-H","floors":["30-H","street"]},
],
"rooms":[{"floor":"30-H","kind":"toilet","poly":[("m",-28,-10.7),("m",-18,-10.7),("m",-18,-16),("m",-28,-16)],"door":("m",-23,-10)}],
"columns":[{"floor":"30-H","t":[0],"s":[-28,20],"step":8,"form":"round","size":0.9}],
"guess":[
 "no map of this station was found: everything inside the hall (gates, stairs to the platforms, lifts, toilets, columns) is laid out by rule, not read",
 "hall: OSM's station outline (55 x 23 m) is taken for the underground hall; it may be the staff building on the plaza",
 "exit passages: joined from OSM's exit canopies to the hall",
 "platforms: 180 m, middle between OSM's stop points; edges from OSM's two tracks",
 "heights 8.36 and 12.96 are the estimates of the game's depth table",
],
}
