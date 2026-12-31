//! Walks that stand off the ground as decks of their own: 서울로 7017 over the 서울역 junction and
//! the railway. The road solver (crate::roadlevel) leaves footways on the ground, so these
//! get their height here: the deck's own height above the map's datum at points along it, less
//! the land under them. Where the deck runs is OpenStreetMap's (ways 550625236, 183272683,
//! 495003434 and the short links); its heights are estimates off street photographs and the
//! published greatest height above the ground (17 m), not survey values. Its ends at 만리동,
//! 청파동 and 남대문 come down to the street; the 중림동 end stays up (stairs: render/placeseoullo.ts).

use crate::data::{road, MapData, ONEWAY};
use crate::geom::{closest_on_segment, dist2, P2};
use crate::terrain::Terrain;

/// Piece of deck: width (m), then x, z, height of its top above the datum (m).
struct Deck {
    width: f32,
    pts: &'static [[f32; 3]],
}

const DECKS: &[Deck] = &[
    Deck {
        width: 10.3,
        pts: &[
            [4420.0, 18.2, 31.4], [4388.0, 32.9, 33.3], [4359.4, 46.6, 34.2], [4317.2, 65.4, 34.3], [4286.4, 79.8, 34.0], [4257.0, 84.7, 33.7], [4224.7, 86.9, 33.3], [4199.4, 83.0, 33.0],
            [4109.1, 69.3, 32.6], [4074.9, 68.3, 32.0], [4031.1, 66.1, 31.2], [3960.4, 65.2, 30.0], [3917.6, 64.0, 29.0], [3872.1, 65.9, 28.0], [3850.9, 73.2, 27.4], [3821.0, 102.7, 26.2],
            [3782.6, 163.2, 24.0], [3742.5, 223.1, 21.7], [3731.9, 238.4, 21.2],
        ],
    },
    Deck { width: 6.5, pts: &[[3917.6, 64.0, 29.0], [3872.0, 51.1, 28.2], [3858.2, 39.3, 27.6], [3830.1, 8.9, 26.6], [3826.2, 3.9, 26.5]] },
    Deck {
        width: 6.5,
        pts: &[[3917.6, 64.0, 29.0], [3880.3, 78.6, 28.2], [3855.1, 92.7, 27.0], [3843.1, 110.5, 25.4], [3840.6, 121.6, 24.0], [3839.9, 139.4, 21.6], [3841.1, 152.4, 19.7], [3843.5, 164.8, 18.1]],
    },
    // the links to the buildings beside it and to its lifts
    Deck { width: 3.4, pts: &[[4317.2, 65.4, 34.3], [4323.5, 77.9, 34.3], [4326.7, 84.9, 34.3], [4339.7, 112.4, 34.3]] },
    Deck { width: 3.4, pts: &[[4354.3, 49.2, 34.2], [4366.8, 77.7, 34.2]] },
    Deck { width: 3.4, pts: &[[4359.4, 46.6, 34.2], [4351.5, 31.6, 34.2], [4351.4, 28.5, 34.2]] },
    Deck { width: 3.4, pts: &[[4257.0, 84.7, 33.7], [4257.9, 92.1, 33.7]] },
    Deck { width: 3.4, pts: &[[4224.7, 86.9, 33.3], [4224.4, 92.7, 33.3]] },
    Deck { width: 3.4, pts: &[[4074.9, 68.3, 32.0], [4075.1, 62.6, 32.0], [4075.2, 58.4, 32.0]] },
    Deck { width: 3.4, pts: &[[3880.3, 78.6, 28.2], [3881.0, 107.1, 28.2]] },
    Deck { width: 3.4, pts: &[[3858.2, 39.3, 27.6], [3855.4, 33.9, 27.6], [3848.4, 23.5, 27.6], [3848.1, 20.9, 27.6], [3850.1, 10.6, 27.6]] },
    Deck { width: 3.4, pts: &[[3814.4, 112.4, 25.9], [3808.8, 108.8, 25.9]] },
];

/// How far off its line in the table a point of the map may be (m; tiles made again shift a little).
const NEAR: f32 = 2.4;

fn on(d: &Deck, p: P2) -> Option<(f32, f32)> {
    d.pts
        .windows(2)
        .map(|s| {
            let (c, t) = closest_on_segment(p, [s[0][0], s[0][1]], [s[1][0], s[1][1]]);
            (dist2(c, p).sqrt(), s[0][2] + (s[1][2] - s[0][2]) * t)
        })
        .min_by(|a, b| a.0.total_cmp(&b.0))
}

fn deck_of(m: &MapData, i: usize) -> Option<&'static Deck> {
    let r = m.roads.get(i)?;
    if !matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN) || r.pts.len() < 2 {
        return None;
    }
    let p = r.pts[0];
    if !(3700.0..4430.0).contains(&p[0]) || !(-10.0..250.0).contains(&p[1]) {
        return None;
    }
    DECKS.iter().find(|d| r.pts.iter().all(|&p| on(d, p).is_some_and(|q| q.0 < NEAR)))
}

/// Is road `i` a piece of such a walk?
pub fn is_sky(m: &MapData, i: usize) -> bool {
    deck_of(m, i).is_some()
}

/// Gives the pieces their real widths. Before anything reads them.
pub fn widen(m: &mut MapData) {
    for i in 0..m.roads.len() {
        if let Some(d) = deck_of(m, i) {
            m.roads[i].width = d.width;
        }
    }
}

/// Road `i` as a deck: its line, a point every few metres, and the height of each over the street.
pub fn profile(m: &MapData, i: usize, land: &Terrain) -> Option<(Vec<P2>, Vec<f32>)> {
    let d = deck_of(m, i)?;
    let src = &m.roads[i].pts;
    let mut pts: Vec<P2> = vec![src[0]];
    for s in src.windows(2) {
        let n = (dist2(s[0], s[1]).sqrt() / 8.0).ceil().max(1.0) as usize;
        for k in 1..=n {
            let t = k as f32 / n as f32;
            pts.push([s[0][0] + (s[1][0] - s[0][0]) * t, s[0][1] + (s[1][1] - s[0][1]) * t]);
        }
    }
    let hs = pts.iter().map(|&p| on(d, p).map_or(0.0, |q| q.1) - land.at(p[0], p[1])).map(|h| if h < 0.12 { 0.0 } else { h }).collect();
    Some((pts, hs))
}
