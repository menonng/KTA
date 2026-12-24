# 국회의사당 (line 9): no free station map; laid out from OpenStreetMap, the walkway network of OA-21213, tables and photographs
{
"name":"국회의사당","lines":[9],"map":"-","img":"none.png","photos":9,
"also":"no map: OpenStreetMap (tracks, exits, stops); Seoul open data OA-21213 (walkways under the ground, 2020); data.go.kr 15041160 (floors), 15041262 (toilets), 15041522 (six cars), 15176838 (number of lifts and escalators); Korean Wikipedia (island platform); photographs",
"frames":{
 # middle between OSM's two tracks, heading south-east (towards 여의도), t > 0 = south-west; s 0 = OSM's station node
 "L9":{"px":[(0,300),(400,300)],"cross":(1,0.6),"world":[(-763.1,3111.4),(-738.1,3142.5),(-713.1,3173.7),(-688.1,3205.2),(-663.5,3236.7),(-638.8,3268.2),(-614.1,3299.6),(-588.7,3330.4),(-563.6,3361.5)],"s0":-160.2,"S":[(0,-200),(400,200)],"T":[(-100,-100),(100,100)]},
},
"floors":[
 {"id":"9-H","frame":"L9","line":9,"role":"hall","y":-12.0,"clear":3.2,
  "outline":[("m",-125.4,-25.9),("m",-118.8,-25.9),("m",-118.8,-3),("m",-62,-3),("m",-62,-10.5),("m",-38.5,-10.5),("m",-38.5,-37.2),("m",-32,-37.2),("m",-32,-10.5),("m",18.5,-10.5),("m",18.5,-35.5),("m",25.7,-35.5),("m",25.7,-10.5),("m",34,-10.5),("m",34,10.5),("m",26.4,10.5),("m",26.4,42),("m",19.5,42),("m",19.5,10.5),("m",-32,10.5),("m",-32,37.7),("m",-39.2,37.7),("m",-39.2,10.5),("m",-62,10.5),("m",-62,5),("m",-118.8,5),("m",-118.8,76.8),("m",-144.9,76.8),("m",-144.9,70.2),("m",-125.4,70.2)],
  "paid":[[("m",-26,-10.5),("m",14,-10.5),("m",14,5.5),("m",-26,5.5)]]},
 {"id":"9-P","frame":"L9","line":9,"role":"platform","y":-18.0,"clear":3.2,
  "outline":[("m",-73.5,-6.1),("m",91.5,-6.1),("m",91.5,6.1),("m",-73.5,6.1)],"paid":[[("m",-73.5,-6.1),("m",91.5,-6.1),("m",91.5,6.1),("m",-73.5,6.1)]]},
],
"platforms":[{"line":9,"form":"island","floors":["9-P"],"axis":[("m",-69,0),("m",-51,0),("m",-33,0),("m",-15,0),("m",3,0),("m",21,0),("m",39,0),("m",57,0),("m",75,0),("m",87,0)],"edge":6.1}],
"stairs":[
 {"from":"9-P","to":"9-H","a":("m",-23.4,0),"b":("m",-12,0),"w":5.2,"form":"up+stair+down","land":0},
 {"from":"9-P","to":"9-H","a":("m",11.4,0),"b":("m",0,0),"w":5.2,"form":"up+stair+down","land":0},
],
"exits":[
 {"no":"1","osm":3396415978,"floor":"9-H","foot":("m",-122.1,-25.9),"top":(-700.3,3109.8),"w":5,"form":"up+stair+down","land":1},
 {"no":"2","osm":3380540293,"floor":"9-H","foot":("m",-38.5,-34.4),"top":(-675.1,3166.2),"w":5,"form":"up+stair+down","land":1},
 {"no":"3","osm":3380540193,"floor":"9-H","foot":("m",25.7,-32.7),"top":(-607.1,3255.7),"w":5,"form":"up+stair+down","land":1},
 {"no":"4","osm":3355353493,"floor":"9-H","foot":("m",26.4,33.9),"top":(-659.0,3297.4),"w":5,"form":"up+stair+down","land":1},
 {"no":"5","osm":3380540294,"floor":"9-H","foot":("m",-39.2,34.9),"top":(-729.8,3208.8),"w":5,"form":"up+stair+down","land":1},
 {"no":"6","osm":3355353694,"floor":"9-H","foot":("m",-144.9,73.5),"top":(-809.1,3149.7),"w":5,"form":"stair","turn":[(("m",-156.2,73.5),-5.7),(("m",-159.2,73.5),-5.7),(("m",-159.2,70.5),-5.7)]},
],
"gates":[
 {"floor":"9-H","line":9,"a":("m",-26,-8),"b":("m",-26,2.5),"lanes":9,"into":("m",-24,-3)},
 {"floor":"9-H","line":9,"a":("m",-24,5.5),"b":("m",-18,5.5),"lanes":5,"into":("m",-21,3.5)},
 {"floor":"9-H","line":9,"a":("m",14,-8),"b":("m",14,2.5),"lanes":9,"into":("m",12,-3)},
],
"lifts":[
 {"at":("m",-6,0),"on":"9-P","floors":["9-P","9-H"]},
 {"at":("m",22.9,39.6),"on":"9-H","floors":["9-H","street"]},
],
"rooms":[
 {"floor":"9-H","kind":"toilet","poly":[("m",-52,-10.5),("m",-41,-10.5),("m",-41,-16.5),("m",-52,-16.5)],"door":("m",-46.5,-10.5)},
 {"floor":"9-H","kind":"toilet","poly":[("m",-8,-10.5),("m",3,-10.5),("m",3,-16.5),("m",-8,-16.5)],"door":("m",-2.5,-10.5)},
],
"columns":[{"floor":"9-P","t":[0],"s":[-66,84],"step":8.6,"form":"round","size":1.4},{"floor":"9-H","t":[-6.8,6.8],"s":[-58,30],"step":8.6,"form":"round","size":0.9}],
"guess":[
 "no free map of this station exists: what no source shows is laid out by rule, as listed here",
 "from sources: the line of the hall and of each passage to exits 1-6 (OA-21213), exits and tracks (OSM), hall on B2 and island platform on B3 (15041160, Wikipedia), one toilet outside the gates towards exit 2 and one inside beside lift 1 (15041262), a gate line round two sides towards exit 2 and a second one (15041262 names both), round clad columns in the middle of the platform (photographs)",
 "heights: none published; 12 m and 18 m are the estimates of the game's depth table for this line's three-storey stations",
 "hall 96 x 21 m: length from the walkway's nodes, width = the tracks' box by rule; the paid part, the places of both gate lines and the number of lanes are by rule",
 "two flights to the platform, each a stair between two escalators: the register has 16 escalators, exits 1 and 5 show two each in photographs, so the platform is given 4; their places are by rule",
 "exits: tops from OSM; the stairs run along the pavement (exit 6 under its street with a turn, as the walkway of OA-21213 bends), direction and length by rule",
 "lifts: the register has four; one to the platform and one near exit 4 (OSM: wheelchair) are set, the places of the other two are not known and they are left out",
 "platform 165 m by rule for eight cars (six run), its width from the distance between OSM's tracks",
],
}
