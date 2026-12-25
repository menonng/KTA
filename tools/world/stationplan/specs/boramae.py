# 보라매, line 7 (map m742 of 서울교통공사). The floors of the Sillim line, with exits 6, 7 and 8, are not in this plan
{
"name": "보라매", "lines": [7], "map": "data.go.kr 15004974 73.-7호선-보라매역.jpg", "img": "m742.jpg", "photos": 15,
"frames": {
 # line 7: s to the east between its two tracks, 0 at the platform's middle; t to the south. The map is drawn in strong perspective, so s is laid on the known places piece by piece
 "M": {"px": [(462,2505),(1420,2190),(2332,1882)], "cross": (-.2,-1), "world": [(-727,6339.0),(-573,6341.7),(-505,6342.8),(-455,6344.0),(-413.7,6345.3)], "s0": -154,
       "S": [(462,-82),(1090,-19),(1660,18.8),(2332,82)], "T": [(0,5.1),(27,-5.1)]},
 "H": {"px": [(815,2005),(1800,1750),(2270,1625)], "cross": (-.45,-1), "world": [(-727,6339.0),(-573,6341.7),(-505,6342.8),(-455,6344.0),(-413.7,6345.3)], "s0": -154,
       "S": [(815,-48),(1160,-19),(1300,-8.8),(1490,8.8),(1640,18.8),(1800,46),(2270,107)], "T": [(0,6.3),(60,-6.3)]},
},
"floors": [
 {"id":"7-B2","frame":"M","line":7,"role":"platform","y":-14.64,"clear":3.4,
  "outline":[(462,2505,-82,5.1),(2332,1882,82,5.1),(2270,1835,82,-5.1),(450,2360,-82,-5.1)],
  "paid":[[("m",-82,5.1),("m",82,5.1),("m",82,-5.1),("m",-82,-5.1)]]},
 {"id":"7-B1","frame":"H","line":7,"role":"hall","y":-10.02,"clear":3.3,
  "outline":[(815,2005,-48,6.3),("m",47.5,6.3),("m",47.5,10.3),(1820,1785,55,10.3),(1870,1750,57,8.6),("m",57,6.3),("m",118,6.3),("m",118,24),("m",143,24),("m",143,-6.3),("m",64,-6.3),("m",62,-10),(1700,1600,50,-10),("m",46,-6.3),(760,1860,-48,-6.3)],
  "paid":[[("m",-48,6.3),("m",33,6.3),("m",33,-6.3),("m",-48,-6.3)],[("m",65,-6.3),("m",81.5,-6.3),("m",81.5,.8),("m",65,.8)]]},
 {"id":"7-E","frame":"H","line":7,"role":"passage","y":-5.0,"clear":2.8,
  "outline":[("w",-449.6,6356.6),("w",-436,6356.6),("w",-436,6363.6),("w",-449.6,6363.6)]},
 {"id":"7-W","frame":"H","line":7,"role":"passage","y":-5.0,"clear":2.8,
  "outline":[("w",-470,6352),("w",-462,6352),("w",-462,6363.6),("w",-470,6363.6)]},
],
"platforms": [
 {"line":7,"form":"island","floors":["7-B2"],"axis":[("m",-82,0),("m",0,0),("m",68,0),("m",82,0)],"edge":5.1}],
"stairs": [
 {"from":"7-B2","to":"7-B1","a":(1060,2230,-19,0),"b":(1230,1820,-9.2,0),"w":4.4,"form":"stair","land":1},
 {"from":"7-B2","to":"7-B1","a":(1640,2050,18.8,0),"b":(1410,1770,9,0),"w":4.4,"form":"stair","land":1},
 {"from":"7-B2","to":"7-B1","a":(2170,1850,62.5,-2),"b":("m",72.3,-2.7),"w":3.4,"form":"stair","land":1},
 {"from":"7-B1","to":"7-E","a":("w",-441,6346.8),"b":("w",-441,6358),"w":4.2,"form":"stair+up","land":1},
 {"from":"7-B1","to":"7-W","a":("w",-452.6,6354.6),"b":("w",-462.6,6354.6),"w":3.2,"form":"stair","land":1},
],
"exits": [
 {"no":"1","osm":3401289399,"floor":"7-E","foot":("w",-437.6,6359.6),"top":(-425.8,6353.8),"w":3.2,"form":"stair","land":1},
 {"no":"2","osm":3401289400,"floor":"7-E","foot":("w",-447.2,6362.7),"top":(-447.1,6373.3),"w":3.2,"form":"stair","land":1},
 {"no":"3","osm":3401289401,"floor":"7-W","foot":("w",-466.4,6362.5),"top":(-466.6,6373.1),"w":3.2,"form":"stair","land":1},
 {"no":"4","osm":3401289403,"floor":"7-B1","foot":(1820,1780,50.7,8.4),"top":(-542.9,6351.8),"w":3.2,"form":"stair","land":2},
 {"no":"5","osm":3401289402,"floor":"7-B1","foot":(1655,1640,53.8,-8.1),"top":(-539.7,6333.8),"w":3.2,"form":"stair","land":2},
],
"gates": [
 {"floor":"7-B1","line":7,"a":(1590,1680,33,-4.8),"b":(1672,1745,33,4),"lanes":7,"into":("m",26,0)},
 {"floor":"7-B1","line":7,"a":("m",81.5,-5.4),"b":("m",81.5,-.4),"lanes":4,"into":("m",80,-5)},
],
"lifts": [
 {"at":("m",0,0),"on":"7-B2","floors":["7-B2","7-B1"]},
 {"at":("m",78,-2.7),"on":"7-B2","floors":["7-B2","7-B1"]},
],
"rooms": [
 {"floor":"7-B1","kind":"office","poly":[(815,2005,-48,6.3),(1110,1928,-20.4,6.3),(1050,1790,-20.4,-6.3),(760,1860,-48,-6.3)],"door":("m",-20.3,4.6)},
 {"floor":"7-B1","kind":"toilet","poly":[("m",119,14),("m",143,14),("m",143,24),("m",119,24)],"door":("m",124,13.9)},
],
"columns": [
 {"floor":"7-B2","t":[0],"s":[-78,58],"step":8,"form":"round","size":1.1},
 {"floor":"7-B1","t":[-4.4,4.4],"s":[-15,110],"step":9,"form":"round","size":1.1},
],
"guess": [
 "the change to the Sillim line is closed: the hall ends at a wall where it goes on",
 "line 7's platform and its two older stairs lie where the operator's survey drawing has them (the game's station_plan table); OSM's stop stands 70 m further east",
 "the third stair and the second lift (built for the Sillim line) at the eastern end of the platform; the map shows them right beside exit 6, but the surveyed platform ends 30 m before it: the hall between them made that much longer",
 "the map is in strong perspective: along the line only the order and the proportions are read, the places come from the survey table and OSM's eight entrances",
 "the hall 12.6 m wide, 20 m at the two bulges of exits 4 and 5 (the table gives 20 m overall)",
 "exits 1, 2 and 3 rise by a landing at -5.00 (the operator's escalators B1-BM1 of 4.9 and 5.1 m); the shape and place of the two landings",
 "the paid pocket around the third stair closed on its southern side, where the drawing leaves it open",
 "the survey table's hall reaches 120 m further west (rooms for machines); left out",
 "which way each escalator runs, clear heights, column spacing",
],
}
