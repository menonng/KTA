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
        let a = self.agents.get(i).filter(|a| self.up(a.path))?;
        let y = &self.heights[a.path - self.high_from];
        let t = a.t.clamp(0.0, 1.0);
        Some(y[a.seg] + (y[a.seg + 1] - y[a.seg]) * t)
    }
}
