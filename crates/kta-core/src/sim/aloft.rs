//! Walks the map does not have: up onto what a hand-built place has above the street
//! (web/src/render/heroes/districts/<id>/walk.ts draws and lets the player onto the same). Only the crowd knows
//! of them: a path whose points have heights, joined like any other to the footways that end at its foot.
use super::*;

/// On the pavement, whatever its height.
const G: f32 = -99.0;

pub struct Walk {
    /// x, z, height over the pavement at `BASE`; how far to each side of it they walk (m).
    pts: &'static [[f32; 3]],
    half: f32,
}
/// A hand-built place with walks of its own.
pub struct Place {
    /// Where the pavement is that the heights count from (web: the place's `on`, HeroWalk.base).
    base: P2,
    /// A point of the map's roads there (within half a metre): without it this is another map.
    probe: P2,
    /// The map's footways drawn on the ground under its decks (x0, z0, x1, z1): not walked.
    gone: Option<[f32; 4]>,
    walks: &'static [Walk],
}
const PLACES: &[Place] = &[
    // 서울역: its square (web: seoulstn/pavements.ts KTX_ON), its deck and the hall's floor
    Place { base: [4099.0, 262.0], probe: [4097.85, 275.95], gone: Some([3926.0, 215.0, 4080.0, 300.0]), walks: SEOULSTN },
    // 용산역: the pavement before its steps (web: yongsan/land.ts STN_ON), the mall over it
    Place { base: [3478.0, 3160.0], probe: [3552.0, 3130.1], gone: None, walks: YONGSAN },
];
const D: f32 = 4.75;
const F: f32 = 5.35;
const SEOULSTN: &[Walk] = &[
    // the great stairs from the square, the southern ones, the northern ones
    Walk { pts: &[[4097.8, 275.9, G], [4096.2, 274.0, 0.35], [4090.3, 274.0, 2.55], [4088.3, 274.0, 2.7], [4082.8, 274.0, D], [4077.0, 288.0, D]], half: 4.3 },
    Walk { pts: &[[4105.2, 305.3, G], [4104.5, 306.6, 0.3], [4099.6, 308.8, 2.5], [4097.9, 309.6, 2.65], [4093.4, 311.6, D], [4080.0, 314.0, D]], half: 3.0 },
    Walk { pts: &[[4100.5, 232.1, G], [4081.0, 228.0, G], [4079.2, 227.5, 0.4], [4073.3, 227.5, 2.55], [4071.3, 227.5, 2.7], [4065.6, 227.5, D], [4060.5, 236.0, D], [4059.8, 262.0, D]], half: 2.6 },
    // along the shops, over the deck, to the hall's two eastern doors
    Walk { pts: &[[4059.8, 262.0, D], [4060.4, 272.0, D], [4059.5, 284.0, D], [4062.5, 300.0, D], [4077.0, 312.0, D]], half: 1.6 },
    Walk { pts: &[[4077.0, 288.0, D], [4078.5, 300.0, D], [4080.0, 314.0, D], [4078.0, 325.0, D]], half: 3.2 },
    Walk { pts: &[[4078.0, 325.0, D], [4074.4, 322.6, D], [4072.9, 323.5, F], [4067.4, 326.8, F], [4063.8, 332.0, F], [4053.6, 343.6, F]], half: 2.2 },
    Walk { pts: &[[4078.0, 325.0, D], [4078.5, 329.4, D], [4077.1, 330.3, F], [4071.6, 333.6, F], [4066.6, 336.4, F], [4053.6, 343.6, F]], half: 2.2 },
    // through the hall, out at its western doors, down to 청파로
    Walk { pts: &[[4053.6, 343.6, F], [4034.9, 352.2, F], [4015.2, 357.9, F], [3994.8, 360.4, F], [3974.2, 359.7, F], [3954.0, 355.7, F], [3934.7, 348.7, F], [3922.0, 347.6, F]], half: 4.4 },
    Walk { pts: &[[3922.0, 347.6, F], [3913.5, 346.1, F], [3907.9, 344.6, F], [3897.3, 357.0, F]], half: 2.6 },
    Walk { pts: &[[3897.3, 357.0, F], [3895.6, 358.6, F], [3890.8, 363.2, 2.6], [3889.7, 364.2, 2.6], [3884.6, 369.2, -0.45], [3883.5, 370.2, -0.45], [3878.4, 375.1, -3.35], [3876.1, 377.3, G], [3866.0, 379.6, G], [3860.5, 379.2, G]], half: 3.4 },
];

/// The mall over 용산역 (web: yongsan/mallplan.ts): in from the square by two doors, up the moving stairs, storey by storey.
const YONGSAN: &[Walk] = &[
    // from the square in at the drum's door, up two moving stairs to the hall's level
    Walk { pts: &[[3552.0, 3130.1, G], [3537.6, 3122.0, G], [3525.5, 3115.4, G], [3523.1, 3112.7, 0.35], [3520.4, 3109.8, 0.95], [3521.1, 3101.9, 0.95], [3516.9, 3093.5, 0.95], [3510.6, 3087.4, 0.95], [3508.3, 3089.5, 0.95], [3502.7, 3094.6, 5.2], [3501.0, 3096.3, 5.2], [3503.8, 3099.4, 5.2], [3505.6, 3097.8, 5.2], [3511.2, 3092.6, 9.592], [3512.8, 3091.0, 9.592], [3508.2, 3085.7, 9.592]], half: 0.35 },
    // the long moving stair to the garden's storey
    Walk { pts: &[[3508.2, 3085.7, 9.592], [3516.4, 3078.0, 9.592], [3519.4, 3073.0, 9.592], [3517.1, 3070.4, 9.592], [3515.4, 3072.0, 9.592], [3496.5, 3089.3, 23.5], [3494.6, 3091.2, 23.5], [3496.8, 3094.5, 23.5]], half: 0.35 },
    // round the drum, on up to the cinema's lobby
    Walk { pts: &[[3496.8, 3094.5, 23.5], [3503.7, 3101.5, 23.5], [3514.6, 3092.4, 23.5], [3517.1, 3095.7, 23.5], [3515.1, 3097.6, 23.5], [3508.8, 3103.3, 28.4], [3506.9, 3105.3, 28.4], [3510.8, 3109.6, 28.4], [3512.8, 3107.8, 28.4], [3519.1, 3102.1, 33.4], [3521.1, 3100.0, 33.4], [3514.4, 3092.2, 33.4], [3511.4, 3085.6, 33.4], [3510.4, 3082.7, 33.4], [3512.3, 3079.5, 33.4], [3522.7, 3068.7, 33.4], [3524.0, 3062.1, 33.4], [3517.0, 3054.2, 33.4], [3510.6, 3041.1, 33.4], [3501.3, 3027.9, 33.4]], half: 0.35 },
    // through the long hall to the garden and the western block
    Walk { pts: &[[3496.8, 3094.5, 23.5], [3486.8, 3102.0, 23.5], [3473.8, 3111.4, 23.5], [3470.8, 3108.8, 23.5], [3462.4, 3116.7, 23.5], [3452.2, 3126.0, 23.5]], half: 1.1 },
    // from the square by the moving stairs beside the steps into the joyful station
    Walk { pts: &[[3526.8, 3170.6, G], [3509.1, 3156.1, G], [3495.1, 3144.5, G], [3491.9, 3141.0, 0.13], [3481.8, 3129.9, 9.592], [3479.2, 3126.6, 9.592], [3470.2, 3115.8, 9.592], [3467.2, 3114.0, 9.592], [3462.4, 3122.1, 9.592], [3466.4, 3124.7, 9.592], [3473.1, 3132.1, 9.592]], half: 0.4 },
    // among its shops
    Walk { pts: &[[3462.4, 3122.1, 9.592], [3463.4, 3124.7, 9.592], [3460.5, 3127.3, 9.592], [3452.9, 3133.9, 9.592], [3446.1, 3138.6, 9.592], [3438.3, 3145.2, 9.592], [3433.4, 3151.8, 9.592], [3441.5, 3160.6, 9.592], [3448.7, 3156.0, 9.592]], half: 0.5 },
    // the eastern block's clothes on the garden's storey
    Walk { pts: &[[3512.5, 3079.7, 23.5], [3523.7, 3068.9, 23.5], [3530.1, 3069.0, 23.5], [3544.6, 3055.5, 23.5], [3555.0, 3046.4, 23.5], [3561.3, 3053.0, 23.5], [3554.5, 3061.1, 23.5], [3544.5, 3070.5, 23.5]], half: 0.7 },
    // to it from the long hall
    Walk { pts: &[[3496.8, 3094.5, 23.5], [3504.1, 3088.3, 23.5], [3512.5, 3079.7, 23.5]], half: 0.8 },
];

/// Is this footway of the map drawn on the ground though it lies on one of these decks?
pub(super) fn instead(m: &MapData, ri: usize) -> bool {
    let r = &m.roads[ri];
    r.kind & !crate::data::ONEWAY == road::FOOTWAY && PLACES.iter().any(|q| q.gone.is_some_and(|g| r.pts.iter().all(|p| p[0] > g[0] && p[1] > g[1] && p[0] < g[2] && p[1] < g[3])) && q.here(m))
}
impl Place {
    /// Is this the map with the place in it?
    fn here(&self, m: &MapData) -> bool {
        m.land.is_some() && m.roads.iter().any(|r| r.pts.iter().any(|p| (p[0] - self.probe[0]).abs() < 0.5 && (p[1] - self.probe[1]).abs() < 0.5))
    }
}

/// The paths: points, half width, heights over the pavement right there.
pub(super) fn walks(m: &MapData) -> Vec<(Vec<P2>, f32, Vec<f32>)> {
    let Some(land) = m.land.as_deref() else { return Vec::new() };
    PLACES
        .iter()
        .filter(|q| q.here(m))
        .flat_map(|q| {
            let base = land.at(q.base[0], q.base[1]);
            q.walks.iter().map(move |w| (w.pts.iter().map(|p| [p[0], p[1]]).collect(), w.half, w.pts.iter().map(|p| if p[2] == G { 0.0 } else { (p[2] + base - land.at(p[0], p[1])).max(0.0) }).collect()))
        })
        .collect()
}

impl Crowd {
    /// Is `a`'s path one of these?
    pub(super) fn up(&self, path: usize) -> bool {
        path >= self.high_from
    }
    /// How high over the pavement agent `i` walks on one of these (None: on the street, or a stream's terrace).
    pub fn aloft(&self, i: usize) -> Option<f32> {
        self.height(self.agents.get(i)?)
    }
    pub(super) fn height(&self, a: &Agent) -> Option<f32> {
        if !self.up(a.path) {
            return None;
        }
        let y = &self.heights[a.path - self.high_from];
        let t = a.t.clamp(0.0, 1.0);
        Some(y[a.seg] + (y[a.seg + 1] - y[a.seg]) * t)
    }
    /// Is the player on the same floor as `a`: in the street with him, or up where he is?
    pub(super) fn with_player(&self, a: &Agent) -> bool {
        self.height(a).map_or(!self.player_off, |h| (h - self.player_y).abs() < 1.6)
    }
}
