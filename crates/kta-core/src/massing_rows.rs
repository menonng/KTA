// The table of crate::massing::rows (one entry a building; the photographs are named in docs (124)).
// A stretch: [way it faces, from, to (shares from the left as seen from outside), kind + 16 x tint, rise];
// a step: [way it faces, depth, height].
#[rustfmt::skip]
pub const ROWS: &[([f32; 2], f32, &[f32])] = &[
    // 어울마당로, the nine-storey block of pale panels over the car park road: blank panels, the
    // stair's green glass going on up over the roof, small windows in stone, a corner bay of green
    // glass a little lower, the steel frame of the signs, dark blades on the street side, plant
    // rooms set back on the roof.
    ([-358.0, 515.0], 29.6, &[
        9.0,
        180.0, 0.0, 0.335, 1.0, 0.0,
        180.0, 0.335, 0.47, 66.0, 5.2,
        180.0, 0.47, 0.68, 3.0, 0.0,
        180.0, 0.68, 0.93, 68.0, 0.0,
        180.0, 0.93, 1.0, 71.0, 0.0,
        90.0, 0.0, 1.0, 198.0, 0.0,
        270.0, 0.0, 0.55, 1.0, 0.0,
        270.0, 0.55, 1.0, 3.0, 0.0,
        0.0, 0.0, 1.0, 3.0, 0.0,
        1.0,
        90.0, 6.2, 28.0,
        2.0,
        180.0, 0.47, 0.62, 0.0, 3.4, 4.4, 1.0,
        180.0, 0.5, 0.66, 3.4, 13.0, 3.4, 3.0,
    ]),
    // 양화로 141, the twenty-storey hotel at the crossing: three shop floors behind clear glass, wider than
    // the shaft; room by room a box of silver panels round the window, leaning left or right; the
    // sides a third blank and dark; two storeys of tall glass between fins at the top.
    ([-340.0, 180.0], 80.0, &[
        18.0,
        135.0, 0.0, 1.0, 363.0, 0.0,
        45.0, 0.0, 1.0, 363.0, 0.0,
        225.0, 0.0, 1.0, 363.0, 0.0,
        315.0, 0.0, 1.0, 259.0, 0.0,
        135.0, 0.0, 1.0, 520.0, 0.0,
        225.0, 0.0, 0.05, 532.0, 0.0,
        225.0, 0.05, 0.36, 513.0, 0.0,
        225.0, 0.36, 1.0, 520.0, 0.0,
        45.0, 0.0, 0.64, 520.0, 0.0,
        45.0, 0.64, 0.95, 513.0, 0.0,
        45.0, 0.95, 1.0, 532.0, 0.0,
        315.0, 0.0, 1.0, 520.0, 0.0,
        135.0, 0.0, 1.0, 873.0, 0.0,
        225.0, 0.0, 0.36, 778.0, 0.0,
        225.0, 0.36, 1.0, 873.0, 0.0,
        45.0, 0.0, 0.64, 873.0, 0.0,
        45.0, 0.64, 1.0, 778.0, 0.0,
        315.0, 0.0, 1.0, 778.0, 0.0,
        4.0,
        135.0, 1.6, 13.4,
        45.0, 1.6, 13.4,
        225.0, 2.6, 13.4,
        -1.0, 0.0, 70.4,
        1.0,
        135.0, 0.3, 0.7, 7.0, 17.0, 3.2, 10.0,
    ]),
    // 양화로 130, the dark hotel: a mirror of glass to the avenue with an open steel frame along its top,
    // glass round the corner; to the back streets black stone with a window of small panes in every
    // bay; the wing towards the back lower.
    ([-382.0, 325.0], 80.0, &[
        8.0,
        315.0, 0.0, 1.0, 363.0, 0.0,
        135.0, 0.0, 1.0, 340.0, 0.0,
        45.0, 0.0, 1.0, 340.0, 0.0,
        225.0, 0.0, 1.0, 340.0, 0.0,
        315.0, 0.0, 1.0, 596.0, 0.0,
        45.0, 0.0, 1.0, 596.0, 0.0,
        315.0, 0.0, 1.0, 775.0, 0.0,
        45.0, 0.0, 1.0, 852.0, 0.0,
        3.0,
        225.0, 0.1, 25.5,
        135.0, 6.0, 25.5,
        -1.0, 0.0, 76.5,
        1.0,
        45.0, 0.25, 0.7, 5.0, 15.0, 3.0, 1.0,
    ]),
    // 양화로 144, the white hotel: piers that swell and thin from floor to floor over strips of dark
    // glass, on a glazed base of three shop floors.
    ([-273.0, 222.0], 74.0, &[
        8.0,
        315.0, 0.0, 1.0, 363.0, 0.0,
        225.0, 0.0, 1.0, 363.0, 0.0,
        45.0, 0.0, 1.0, 257.0, 0.0,
        135.0, 0.0, 1.0, 259.0, 0.0,
        315.0, 0.0, 1.0, 648.0, 0.0,
        225.0, 0.0, 1.0, 648.0, 0.0,
        45.0, 0.0, 1.0, 648.0, 0.0,
        135.0, 0.0, 1.0, 515.0, 0.0,
        1.0,
        -1.0, 0.0, 14.0,
        1.0,
        225.0, 0.3, 0.7, 6.0, 18.0, 3.6, 10.0,
    ]),
    // 어울마당로 65, the arts centre at the crossing with 잔다리로: black glass to the street (the
    // web of white ribs before it is render/redroad.ts), fair-faced concrete round the rest with a
    // few small windows, its top coming down to the north in four terraces.
    ([-391.0, 700.0], 28.1, &[
        4.0,
        90.0, 0.0, 1.0, 20.0, 0.0,
        0.0, 0.0, 1.0, 3.0, 0.0,
        180.0, 0.0, 1.0, 3.0, 0.0,
        270.0, 0.0, 1.0, 3.0, 0.0,
        3.0,
        0.0, 4.5, 15.5,
        0.0, 9.0, 19.5,
        0.0, 13.5, 24.0,
        0.0,
    ]),
    // Across the street: three shop floors of clear glass, a grid of deep tan frames over them, and the
    // two top storeys left open behind the grid.
    ([-355.0, 679.0], 27.8, &[
        8.0,
        270.0, 0.0, 1.0, 267.0, 0.0,
        0.0, 0.0, 1.0, 267.0, 0.0,
        180.0, 0.0, 1.0, 267.0, 0.0,
        90.0, 0.0, 1.0, 3.0, 0.0,
        225.0, 0.0, 1.0, 267.0, 0.0,
        270.0, 0.0, 1.0, 775.0, 0.0,
        0.0, 0.0, 1.0, 775.0, 0.0,
        180.0, 0.0, 1.0, 775.0, 0.0,
        2.0,
        -1.0, 0.0, 12.4,
        -1.0, 0.0, 21.0,
        0.0,
    ]),
    // 신촌, the young people's department store at the foot of 연세로: shop glass at the pavement, a
    // lower block behind close upright fins, the taller one set back over it in blue glass, white
    // panels to the west.
    ([978.0, 61.0], 59.7, &[
        12.0,
        90.0, 0.0, 1.0, 267.0, 0.0,
        180.0, 0.0, 1.0, 267.0, 0.0,
        0.0, 0.0, 1.0, 267.0, 0.0,
        270.0, 0.0, 1.0, 267.0, 0.0,
        90.0, 0.0, 1.0, 601.0, 0.0,
        180.0, 0.0, 1.0, 601.0, 0.0,
        0.0, 0.0, 1.0, 596.0, 0.0,
        270.0, 0.0, 1.0, 596.0, 0.0,
        90.0, 0.0, 1.0, 852.0, 0.0,
        180.0, 0.0, 1.0, 852.0, 0.0,
        0.0, 0.0, 1.0, 852.0, 0.0,
        270.0, 0.0, 1.0, 769.0, 0.0,
        2.0,
        -1.0, 0.0, 6.6,
        90.0, 9.5, 38.4,
        0.0,
    ]),
    // 여의도, the two towers with red corners (the columns themselves are render/cityface.ts): glass
    // in silver frames from end to end, a plant room of louvres on the taller one.
    ([154.0, 3387.0], 250.0, &[
        4.0,
        52.0, 0.0, 1.0, 36.0, 0.0,
        142.0, 0.0, 1.0, 36.0, 0.0,
        232.0, 0.0, 1.0, 36.0, 0.0,
        322.0, 0.0, 1.0, 36.0, 0.0,
        0.0,
        1.0,
        142.0, 0.22, 0.78, 12.0, 32.0, 7.0, 10.0,
    ]),
    ([214.0, 3350.0], 250.0, &[
        4.0,
        52.0, 0.0, 1.0, 36.0, 0.0,
        142.0, 0.0, 1.0, 36.0, 0.0,
        232.0, 0.0, 1.0, 36.0, 0.0,
        322.0, 0.0, 1.0, 36.0, 0.0,
        0.0,
    ]),
    // The finance centre's four: blue-green glass from the ground up, screens of louvres at the top.
    ([35.0, 3570.0], 250.0, &[
        4.0,
        52.0, 0.0, 1.0, 4.0, 0.0,
        142.0, 0.0, 1.0, 4.0, 0.0,
        232.0, 0.0, 1.0, 4.0, 0.0,
        322.0, 0.0, 1.0, 4.0, 0.0,
        0.0,
        1.0,
        142.0, 0.2, 0.8, 12.0, 40.0, 5.0, 10.0,
    ]),
    ([54.0, 3462.0], 185.0, &[
        4.0,
        52.0, 0.0, 1.0, 4.0, 0.0,
        142.0, 0.0, 1.0, 4.0, 0.0,
        232.0, 0.0, 1.0, 4.0, 0.0,
        322.0, 0.0, 1.0, 4.0, 4.5,
        0.0,
    ]),
    ([-57.0, 3552.0], 176.0, &[
        4.0,
        52.0, 0.0, 1.0, 4.0, 4.0,
        142.0, 0.0, 1.0, 4.0, 0.0,
        232.0, 0.0, 1.0, 4.0, 0.0,
        322.0, 0.0, 1.0, 4.0, 0.0,
        0.0,
    ]),
    ([105.0, 3538.0], 199.4, &[
        4.0,
        52.0, 0.0, 1.0, 9.0, 4.0,
        142.0, 0.0, 1.0, 4.0, 0.0,
        232.0, 0.0, 1.0, 9.0, 4.0,
        322.0, 0.0, 1.0, 4.0, 0.0,
        0.0,
    ]),
    // The twin towers by the river: stone grids, their outer sides stepping back under the top.
    ([265.0, 3279.0], 135.6, &[
        0.0,
        4.0,
        232.0, 4.0, 122.0,
        232.0, 8.0, 113.0,
        322.0, 3.5, 127.0,
        322.0, 7.0, 118.0,
    ]),
    ([392.0, 3206.0], 136.0, &[
        0.0,
        4.0,
        52.0, 4.0, 122.0,
        52.0, 8.0, 113.0,
        322.0, 3.5, 127.0,
        322.0, 7.0, 118.0,
    ]),
];

/// Heights the building register or the map have wrong: a point inside, the height given, the height
/// and storeys to build. (The data tool stops at 250 m; two glass pavilions of the finance centre
/// carry the height of the towers beside them: the centre has four towers, in the press photograph
/// of 2024-09 and in its owner's figures.)
#[rustfmt::skip]
pub const HEIGHTS: &[([f32; 2], f32, f32, u8)] = &[
    ([8771.4, 6623.6], 106.1, 22.5, 6), ([8766.4, 6599.6], 90.5, 22.5, 6), ([8715.9, 6610.4], 106.1, 22.5, 6), ([8709.6, 6618.1], 17.3, 22.5, 6), ([8724.6, 6632.5], 90.5, 22.5, 6), ([8749.6, 6631.9], 78.8, 22.5, 6), // 강남역 (2027-01-02): 구멍 난 탑에 붙은 가게 층
    ([11659.1, 4663.0], 7.4, 13.2, 4), ([11633.0, 4614.8], 7.4, 11.4, 3), ([11582.7, 4656.1], 7.4, 7.7, 2), ([11859.2, 4903.6], 176.0, 174.3, 48), ([11971.0, 4816.9], 94.0, 65.0, 18), ([11571.2, 5691.3], 136.0, 135.6, 38), ([11511.9, 5714.9], 98.0, 95.0, 26), ([11884.6, 5222.7], 17.3, 38.0, 11), ([11813.7, 5062.7], 10.7, 24.0, 7), // 삼성역·테헤란로 (2027-01-02): 손으로 지은 건물의 높이, 호텔 남쪽의 없는 탑
    ([-3231.6, 3630.4], 4.0, 49.0, 14), // 문래·양평·구로디지털단지 (2027-01-02): 손으로 지은 건물 밑의 옛 윤곽, 높이
    ([-747.7, 5794.1], 35.8, 32.1, 9), ([-801.1, 5785.4], 15.1, 11.5, 3), ([-883.9, 5940.9], 11.9, 14.6, 4), ([165.0, 4957.5], 10.5, 28.2, 8), // 보라매·대방동 (2027-01-02): 스페이스살림 자리의 옛 건물, 손으로 지은 건물의 높이
    ([-2616.6, 4318.8], 27.7, 29.0, 8), ([-2994.5, 3453.3], 50.1, 47.0, 13), ([1778.4, 829.3], 27.2, 23.2, 6), // 합정·마포·당산: boxes round 절두산 that are no houses, a scrap in the arts centre's yard; heights after photographs
    ([4024.1, -457.2], 107.0, 9.0, 2), ([4951.5, -470.4], 7.2, 3.0, 1), ([4969.2, -439.7], 7.2, 3.0, 1), ([5171.7, -1077.0], 13.8, 9.2, 3), // 종각·신문로·회현: ways down to the arcade, a slip 79 m high, the palace gate one walks through, an awning
    ([3001.3, 2707.9], 50.9, 21.5, 6), ([4139.9, 3531.8], 43.5, 12.0, 3), ([6757.6, 2022.1], 13.8, 16.0, 4), ([6665.1, 2240.0], 10.5, 22.4, 6), // 용산·한남동: houses pulled down south of the station, plant on a tea house's roof, heights after photographs
    ([4379.0, -216.0], 14.0, 3.4, 1),
    ([154.0, 3387.0], 250.0, 318.0, 69),
    ([35.0, 3570.0], 250.0, 279.0, 55),
    ([18.0, 3500.0], 175.5, 14.0, 3),
    ([-1.0, 3612.0], 250.0, 14.0, 3),
    // built by hand (web/src/render/heroes): storeys counted on the photographs
    ([-200.0, 591.0], 10.5, 30.7, 7),
    ([-341.0, 273.0], 64.0, 43.0, 10),
    ([-93.0, 74.0], 15.1, 19.5, 4),
    // the districts' (node tools/heroes/roofs.mjs: as high as what is built there; docs/districts, their section 4)
    ([-1080.0, 660.0], 164.0, 9.2, 2),
    ([-1050.0, 785.0], 9.9, 20.8, 5),
    ([1550.0, -284.0], 7.2, 17.7, 4),
    ([3567.0, -780.0], 9.9, 4.4, 1),
    ([2214.0, 1617.0], 63.3, 75.0, 19),
    ([2662.0, 843.0], 33.6, 47.5, 10),
    ([2648.7, 902.2], 52.7, 47.5, 10),
    ([4383.0, -1950.0], 9.9, 84.5, 20),
    ([4717.0, -1490.0], 16.0, 105.0, 25),
    ([5536.0, -1229.0], 9.9, 66.0, 15),
    ([5534.6, -1576.8], 6.6, 14.8, 1),
    ([5135.0, -1381.0], 7.2, 12.8, 2),
    ([5320.0, -1980.0], 20.0, 10.5, 2),
    ([5504.0, -1645.0], 56.7, 24.5, 5),
    ([5276.0, -1455.0], 13.8, 27.1, 7),
    ([4290.0, 328.0], 108.7, 91.0, 22),
    ([3434.0, 3275.0], 143.0, 7.0, 2),
    ([3431.6, 3274.0], 143.0, 4.2, 1),
    ([3437.0, 3182.5], 63.1, 7.0, 2),
    ([3420.0, 3177.5], 63.1, 7.0, 2),
    ([3260.0, 2805.0], 20.0, 39.6, 12),
    ([4557.0, 2250.0], 44.8, 18.0, 4),
    ([6511.5, 2356.5], 12.5, 17.5, 5),
    ([7460.7, 2887.0], 7.5, 15.5, 4),
    ([6473.0, 2076.0], 10.5, 15.2, 2),
    ([6637.4, 2283.0], 19.7, 11.0, 2),
    ([6649.0, 2264.0], 17.5, 7.5, 2),
    ([1258.0, 4180.0], 249.6, 16.7, 3),
    ([1213.2, 4107.0], 46.8, 7.8, 1),
    ([233.4, 3432.5], 27.0, 47.0, 8), // the store beside the red towers (one block: SHAPES, GONE)
    ([317.6, 3547.2], 111.0, 101.0, 30),
    ([-312.1, -6863.6], 3.9, 5.2, 1), ([836.6, -5602.7], 26.3, 27.2, 8), ([818.8, -5700.7], 28.7, 15.2, 4), ([847.5, -5680.4], 9.3, 19.4, 5), ([734.1, -5667.9], 17.1, 26.6, 7), ([825.5, -5531.9], 17.1, 24.6, 7), ([793.2, -5632.4], 17.1, 12.0, 3), // 은평: the old research park and the stores
    ([1359.8, -558.0], 104.0, 79.8, 20), ([1344.0, -479.7], 66.6, 25.5, 6), // the university hospital's ward (over the top of its slope, 9.4 m up from its front), a lift wall behind the children's
    ([227.0, 3793.0], 103.8, 24.0, 5), ([71.0, 3857.0], 156.8, 172.0, 33), // the exchange's low hall (its towers are hand-built), the post office's tower
    ([-280.0, 2851.8], 6.6, 35.0, 1),
    ([-274.6, 2854.3], 6.6, 35.0, 1),
    ([-1788.0, 4380.0], 94.8, 23.0, 5),
    ([-1590.0, 4545.0], 24.0, 45.0, 8),
    ([-1495.0, 4557.0], 60.1, 41.3, 9),
    ([-1745.0, 4393.0], 17.1, 22.5, 5),
    ([-1861.9, 4469.0], 13.8, 5.0, 1),
    ([-1853.4, 4472.9], 13.8, 4.2, 1),
    ([-1866.9, 4478.4], 13.8, 4.0, 1),
    ([-2574.0, 4799.5], 10.5, 3.8, 1),
    ([-672.0, -8850.0], 48.8, 31.0, 5),
    ([-40.0, 520.0], 64.8, 38.0, 9),
    ([-88.0, 557.0], 64.8, 38.0, 9),
    ([-2124.0, 4550.0], 3.9, 22.0, 6),
    ([5735.0, 2739.0], 41.4, 31.5, 10), // the 용산 ward office, over the land it stands on (6 m over its street)
    ([4365.0, -1832.8], 9.9, 21.0, 5), // north of the 외교부: its annexe; the office house over the street
    ([4299.5, -1810.2], 43.0, 45.2, 12),
    ([3297.8, 3062.5], 40.7, 5.0, 1), // the cars' ramps behind 용산역
    ([3312.0, 3056.7], 40.7, 5.0, 1),
    ([4788.4, -859.4], 3.9, 18.1, 3), // 황궁우; the low block beside the big hotel on 서울광장
    ([4733.5, -789.9], 10.5, 3.0, 1),
    ([4779.0, -574.0], 53.4, 66.2, 16), ([4855.0, -415.0], 29.1, 26.5, 5), ([4875.0, -850.0], 17.1, 4.0, 1), // the central bank's tower; the bank of 1935; the hotel's garden sheds
    ([5799.0, 2881.0], 33.6, 16.3, 5), // slips along the block beside the pulled-down hotel, given the hotel's height
    ([5808.0, 2893.6], 33.6, 16.3, 5),
];

/// Boxes (x0, z0, x1, z1) whose trees leave the map: what stands there now was built by hand, with its own.
pub const TREELESS: &[[f32; 4]] = &[
    [4811.0, -1353.0, 4867.0, -1331.0], [4004.0, -1492.0, 4041.0, -1407.0], [4062.0, -1412.0, 4134.0, -1374.0], [4172.0, -1415.0, 4248.0, -1394.0], // 종각's and 신문로's squares and the history museum's court
    [4062.0, 118.0, 4190.0, 405.0], // 서울역's square and the bus islands before it (the map's stood in the bus lanes)
    [4700.0, -880.0, 4822.0, -822.0], // 환구단's court
    [4725.0, -583.0, 4753.0, -525.0], [4950.0, -930.0, 5004.0, -909.0], // the central bank's annexe, the big store's corner
    [4391.0, -1852.0, 4412.0, -1772.0], [4362.0, -1747.0, 4405.0, -1735.0], [4481.0, -1950.0, 4485.0, -1887.0], // the 외교부's court and drive, the substation, the wall of the government's main house
];

/// Outlines of the map where nothing stands (pavement, a yard, a flight of steps in the photographs, or old
/// plots under a new building that has walls of its own): a point inside. They leave the map.
#[rustfmt::skip]
pub const GONE: &[[f32; 2]] = &[
    [11932.5, 5378.2], // 삼성역·테헤란로 (2027-01-02): 손으로 지은 건물의 높이, 호텔 남쪽의 없는 탑
    [-3470.8, 3982.7], [-3466.2, 3966.6], [-3197.4, 3633.8], [-3498.6, 3996.9], [-3474.1, 4001.5], // 문래·양평·구로디지털단지 (2027-01-02): 손으로 지은 건물 밑의 옛 윤곽, 높이
    [134.5, 4926.9], [134.4, 4975.3], [150.8, 4935.7], [140.6, 4964.8], [95.5, 4987.8], [104.2, 4945.4], // 보라매·대방동 (2027-01-02): 스페이스살림 자리의 옛 건물, 손으로 지은 건물의 높이
    [-1221.0, 1435.7], [-1178.6, 1474.4], [-1174.1, 1430.2], [1755.9, 777.2], // 합정·마포·당산: boxes round 절두산 that are no houses, a scrap in the arts centre's yard; heights after photographs
    [3817.4, -613.1], [3897.6, -1354.8], [5002.1, -1009.1], // 종각·신문로·회현: ways down to the arcade, a slip 79 m high, the palace gate one walks through, an awning
    [3568.5, 3517.3], [3543.0, 3508.9], [3543.8, 3498.9], [3572.9, 3530.9], [3523.7, 3531.4], [3558.9, 3521.6], [3525.1, 3513.2], [3520.3, 3505.3], [3540.9, 3496.4], [3540.0, 3492.5], [3526.7, 3492.4], [3530.6, 3564.6], [3535.0, 3558.5], [3538.1, 3554.0], [3576.2, 3521.4], [3595.4, 3520.4], [3578.7, 3536.9], [3583.3, 3531.6], [3526.8, 3528.1], [3549.3, 3515.2], [3567.7, 3580.3], [3546.7, 3579.1], [3522.4, 3586.1], [3512.9, 3512.4], [4848.4, 3789.6], [4844.6, 3783.0], [4832.8, 3792.7], [6668.1, 2229.4], [6675.8, 2232.4], // 용산·한남동: houses pulled down south of the station, plant on a tea house's roof, heights after photographs
    // 여의도, round the store: its second half (SHAPES makes it one), the cars' way down, and beds and hedges given as houses
    [278.6, 3494.2], [344.5, 3464.4],
    [-734.0, 3505.0], [-788.0, 3560.0], [-787.0, 3548.0], [-469.0, 3389.0], [-484.0, 3370.0], // the broadcaster's yard: a roof cars pass under, links over its lanes, trees and beds
    [227.5, 3513.2], [174.6, 3473.2], [168.8, 3463.7], [214.2, 3525.4], [204.7, 3513.5], [228.1, 3545.1], [220.0, 3534.7], [156.5, 3455.5], [161.2, 3461.6], [160.3, 3452.8], [141.7, 3437.3], [131.0, 3423.4], [120.2, 3409.7], [164.9, 3458.8], [164.8, 3466.4], [294.4, 3603.7], [277.0, 3605.1], [265.3, 3595.3], [288.6, 3606.3],
    [1149.0, -408.0], [1203.5, -426.7], [1120.0, -390.0], [1294.8, -519.8], [1376.5, -444.7], [3726.0, -680.0], // the hospital: lift towers inside its cancer centre, a roof cars stop under, a bed, a house no photograph shows; the police's porch
    [747.9, -5755.2], [752.1, -5670.2], [722.5, -5557.1], [785.6, -5557.4], [726.8, -5706.8], [818.0, -5578.3], [817.0, -5521.2], [788.3, -5613.8], [721.2, -5606.9], [815.5, -5532.5], [821.3, -5629.9], [702.2, -5743.9], [791.2, -5592.4], [775.9, -5577.6], [772.8, -5601.9], [851.3, -5737.6], [777.0, -5748.3], [869.7, -5732.2], [734.3, -5541.8], [841.5, -5730.8], [1270.8, -9431.6], [1749.8, -9032.6], [1243.9, -9418.6], // 은평: research park buildings pulled down or inside the new ones, empty plots of the hanok village, the temple's gate one walks through
    [3458.1, 1326.8], [3426.9, 1324.1], // 청파동: beds and a wall beside the university's gate
    [4123.9, 326.5], [4077.0, 249.5], // 서울역: a black block of shops no photograph shows before it; the square's round glass roof one walks under
    [4318.8, -1759.6], [4324.5, -1735.4], [4326.4, -1717.1], [4325.1, -1753.7], [4324.0, -1703.6], // houses pulled down for the glass tower south-west of the 외교부
    [4454.4, -1807.0], [4452.9, -1766.6], [4407.1, -1950.6], // none in the photographs: on the park, before the main house
    [3189.9, 3401.4], [3285.9, 2874.2], [3272.2, 3074.9], // 용산: sheds of the old depot, cleared ground now; a slab
    [4805.0, -647.0], [4758.0, -656.0], // 소공로: a slab no photograph shows, a cleared plot behind its hoarding
    [4814.0, -778.0], [4739.2, -839.3], [4782.8, -886.6], [4769.7, -822.2], [4734.0, -800.6], [4724.5, -861.4], // 환구단: the hotel's garden, sheds no photograph shows, the gate (hand-built, one walks through)
    [5464.6, -1075.6], // six square metres of 'building' before the door of 을지로's employment office: a shelter or a vent
    [2133.0, 1613.5], // the 90 m slab on the pavement before 마포대로's hotel
    [4384.0, -1466.0], [4383.0, -1456.5], [4391.0, -1457.0], // slices of the hotel at 세종대로's back
    [4305.4, -35.1], [4299.1, -40.0], [4292.4, -92.0], // houses pulled down for 서울역's twin offices
    [3476.0, 3162.0], // 용산역's square
    [6228.0, 2735.0], [6250.0, 2765.0], // the mosque's yard
    [-1536.9, -3792.1], // a slip of seven storeys inside the library at 비단산
    [-1922.8, 4377.0], [-1913.0, 4378.5], [-1917.3, 4377.9], [-1909.0, 4378.9], [-1911.3, 4368.2], [-1882.0, 4371.0],
    [-2025.6, 4367.3], [-2025.9, 4370.8], [-2024.5, 4362.3], [-2025.3, 4357.5], // stalls before 영등포's mall
    // the hotel south of the 용산 ward office, pulled down: a hoarding and a digger in 2025
    [5764.0, 2863.0],
    [5749.0, 2858.4],
    [5725.85, 2844.1],
    [-1049.2, 743.5], // two storeys standing in the sunken court of 합정's mall
    [5733.0, 2824.0],
    [5764.3, 2880.7],
    [5780.0, 2881.5],
];

/// Outlines put right after photographs: a point inside, the height the map gives, the corners.
pub const SHAPES: &[([f32; 2], f32, &[[f32; 2]])] = &[
    // the store beside the red towers of 여의도: 168 m by 101 m, one block
    ([233.4, 3432.5], 47.0, &[[170.2, 3432.3], [249.4, 3369.7], [353.6, 3501.5], [274.3, 3564.2]]),
    // the gate building's far pier (홍익로 end): the opening is over thirty metres wide
    ([-91.0, 560.0], 38.0, &[[-73.55, 561.95], [-76.9, 570.45], [-79.05, 569.3], [-80.4, 571.75], [-83.15, 570.25], [-83.75, 571.35], [-99.4, 562.8], [-96.35, 559.25], [-97.9, 557.9], [-89.3, 548.15]]),
    // the concrete net on 와우산로: the map's outline is five metres behind its front
    ([-200.0, 591.0], 30.7, &[[-188.95, 602.31], [-185.75, 590.53], [-187.24, 588.78], [-202.9, 585.8], [-206.0, 597.45]]),
    // the braced tower on 와우산로: its front is 2.5 m nearer the corner than the map's
    ([517.0, 62.0], 35.8, &[[519.9, 70.0], [523.05, 64.85], [520.45, 59.9], [519.5, 58.35], [516.45, 56.55], [510.8, 64.8]]),
];

/// Buildings of web/public/data/seoul.facades.json whose walls are all of the one make the table gives
/// (seen in photographs): the rules hang no curtain wall, fins, folded panels or glazed base of their own on them.
#[rustfmt::skip]
pub const OWN: &[[f32; 2]] = &[
    [4640.0, -815.0], [4755.0, -925.0], [4740.0, -888.0], [4718.0, -835.0], [4680.0, -765.0],
    [4598.0, -770.0], [4840.0, -905.0], [4980.0, -870.0], [4980.0, -1014.0], [4898.0, -1016.0],
    [4805.0, -1000.0], [4745.0, -715.0], [4789.0, -578.0], [4889.0, -342.0], [4857.0, -409.0],
    [4791.0, -351.0], [5071.0, -325.0], [5037.0, -411.0], [4814.0, -795.0], [4914.0, -407.0],
];

/// The same, and seen to be so on every side: no blank panels, stair strips or side walls either.
#[rustfmt::skip]
pub const WHOLE: &[[f32; 2]] = &[
    // 종로 1가
    [4863.0, -1471.0], [4908.0, -1389.0], [4937.0, -1384.0], [5003.0, -1370.0],
];
