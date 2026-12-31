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
    ([4379.0, -216.0], 14.0, 3.4, 1),
    ([154.0, 3387.0], 250.0, 318.0, 69),
    ([35.0, 3570.0], 250.0, 279.0, 55),
    ([18.0, 3500.0], 175.5, 14.0, 3),
    ([-1.0, 3612.0], 250.0, 14.0, 3),
    // built by hand (web/src/render/heroes): storeys counted on the photographs
    ([-200.0, 591.0], 10.5, 30.7, 7),
    ([-341.0, 273.0], 64.0, 43.0, 10),
    ([-93.0, 74.0], 15.1, 19.5, 4),
];

/// Outlines put right after photographs: a point inside, the height the map gives, the corners.
pub const SHAPES: &[([f32; 2], f32, &[[f32; 2]])] = &[
    // the gate building's far pier (홍익로 end): the opening is over thirty metres wide
    ([-91.0, 560.0], 64.8, &[[-73.55, 561.95], [-76.9, 570.45], [-79.05, 569.3], [-80.4, 571.75], [-83.15, 570.25], [-83.75, 571.35], [-99.4, 562.8], [-96.35, 559.25], [-97.9, 557.9], [-89.3, 548.15]]),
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
