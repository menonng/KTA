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
];
