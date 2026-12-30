//! University campuses the client dresses (web/src/render/campus.ts, data/<region>.campus.json,
//! written by tools/world/campus_osm.py): the buildings inside a campus outline take that
//! campus's facade look, and the generated buildings a hand-built landmark replaces are hidden:
//! not meshed, no props or facade kit on them. Their walls still collide (the landmark stands on
//! the same footprint), so nothing changes for the lanes or the walkers.
//!
//! The tiles mark campus buildings only for the campuses OpenStreetMap draws as a closed way
//! (`data::grounds::CAMPUS`); 연세대 and 이화여대 are multipolygon relations there, so their
//! buildings were drawn as plain offices. The looks follow the reference photographs of each site
//! (docs/implementation-plan.md (58)): rubble and dressed stone at 연희, grey granite at 이화,
//! red brick at 서강, plain tile and render at 조양.

use crate::data::{kind, Building, MapData};
use crate::facade::{fen, mat, pick, rnd, tint, ty};
use crate::geom::{point_in_polygon, P2};

/// Facade looks of a campus outline (the first value of each outline in the flat list).
pub mod look {
    /// Stone collegiate halls and granite-ribbed newer blocks (연희캠).
    pub const YEONHUI: u8 = 0;
    /// Grey granite (이화캠).
    pub const IHWA: u8 = 1;
    /// Red brick with concrete bands (서강캠).
    pub const SEOGANG: u8 = 2;
    /// Plain tile and painted render (조양캠, the small hillside campus).
    pub const JOYANG: u8 = 3;
    /// Any other college: the generic campus rule (`facade::style_of` with the campus zone).
    pub const PLAIN: u8 = 4;
}

pub struct Spec {
    /// Campus outlines: look, outline.
    pub outlines: Vec<(u8, Vec<P2>)>,
    /// Points inside the generated buildings a landmark replaces.
    pub hide: Vec<P2>,
}

/// Parse `[n, (look, m, x z * m) * n, k, (x z) * k]`.
pub fn parse_flat(f: &[f32]) -> Option<Spec> {
    let mut i = 0;
    let mut take = |k: usize| -> Option<&[f32]> {
        let s = f.get(i..i + k)?;
        i += k;
        Some(s)
    };
    let n = take(1)?[0] as usize;
    let mut outlines = Vec::with_capacity(n);
    for _ in 0..n {
        let h = take(2)?;
        let (lk, m) = (h[0] as u8, h[1] as usize);
        let p = take(m * 2)?;
        outlines.push((lk, p.chunks(2).map(|c| [c[0], c[1]]).collect()));
    }
    let k = take(1)?[0] as usize;
    let hide = take(k * 2)?.chunks(2).map(|c| [c[0], c[1]]).collect();
    Some(Spec { outlines, hide })
}

/// The facade type of a campus building with look `lk` (None: leave its own).
pub fn style_for(lk: u8, b: &Building) -> Option<u8> {
    use fen::*;
    use mat::*;
    let r = rnd(b, 41);
    let tall = b.height > 34.0;
    let glass = |t: u8| ty(t, CURTAIN);
    Some(match lk {
        look::YEONHUI => {
            if tall && rnd(b, 42) < 0.35 {
                return Some(glass(tint::GREY));
            }
            pick(r, &[(ty(GRANITE, PUNCH), 4.0), (ty(GRANITE, FINS), 2.2), (ty(GRANITE, RIBBON), 1.0), (ty(DARK_BRICK, PUNCH), 0.9), (ty(RED_BRICK, PUNCH), 0.5), (ty(CONCRETE, RIBBON), 0.4)])
        }
        look::IHWA => {
            if tall && rnd(b, 42) < 0.3 {
                return Some(glass(tint::SILVER));
            }
            pick(r, &[(ty(GRANITE, PUNCH), 5.0), (ty(GRANITE, RIBBON), 1.2), (ty(GRANITE, FINS), 0.8), (ty(CONCRETE, PUNCH), 0.5), (ty(TILE, PUNCH), 0.4)])
        }
        look::SEOGANG => {
            if tall && rnd(b, 42) < 0.4 {
                return Some(glass(tint::BLUE_GREEN));
            }
            pick(r, &[(ty(RED_BRICK, PUNCH), 5.0), (ty(RED_BRICK, RIBBON), 1.2), (ty(DARK_BRICK, PUNCH), 0.8), (ty(CONCRETE, RIBBON), 0.8), (ty(CONCRETE, PUNCH), 0.4)])
        }
        look::JOYANG => pick(r, &[(ty(TILE, PUNCH), 3.0), (ty(RENDER, RIBBON), 2.0), (ty(TILE, RIBBON), 1.5), (ty(GRANITE, PUNCH), 1.0), (ty(RENDER, PUNCH), 0.8)]),
        _ => return None,
    })
}

pub struct Applied {
    /// Buildings that take a campus look: index, facade type (None: the generic campus rule).
    pub restyled: Vec<(u32, Option<u8>)>,
    /// Buildings a landmark replaces.
    pub hidden: Vec<u32>,
}

fn bbox(p: &[P2]) -> [f32; 4] {
    p.iter().fold([f32::MAX, f32::MAX, f32::MIN, f32::MIN], |b, q| [b[0].min(q[0]), b[1].min(q[1]), b[2].max(q[0]), b[3].max(q[1])])
}

/// What the spec does to the map's buildings (apartment blocks keep their complex's looks).
pub fn apply(m: &MapData, s: &Spec) -> Applied {
    let boxes: Vec<[f32; 4]> = s.outlines.iter().map(|o| bbox(&o.1)).collect();
    let mut restyled = Vec::new();
    let mut hidden = Vec::new();
    for (bi, b) in m.buildings.iter().enumerate() {
        if b.pts.len() < 3 {
            continue;
        }
        let bb = bbox(&b.pts);
        for &p in &s.hide {
            if p[0] >= bb[0] && p[0] <= bb[2] && p[1] >= bb[1] && p[1] <= bb[3] && point_in_polygon(p, &b.pts) {
                hidden.push(bi as u32);
                break;
            }
        }
        if b.kind == kind::APARTMENT {
            continue;
        }
        let n = b.pts.len() as f32;
        let c = [b.pts.iter().map(|q| q[0]).sum::<f32>() / n, b.pts.iter().map(|q| q[1]).sum::<f32>() / n];
        for (k, (lk, o)) in s.outlines.iter().enumerate() {
            let ob = boxes[k];
            if c[0] >= ob[0] && c[0] <= ob[2] && c[1] >= ob[1] && c[1] <= ob[3] && point_in_polygon(c, o) {
                restyled.push((bi as u32, style_for(*lk, b)));
                break;
            }
        }
    }
    Applied { restyled, hidden }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::grounds;

    fn bld(x: f32, z: f32, w: f32, seed: u16, k: u8) -> Building {
        Building { pts: vec![[x, z], [x + w, z], [x + w, z + w], [x, z + w]], height: 14.0, levels: 4, kind: k, seed, shop: false, street: vec![false; 4], grounds: grounds::NONE, real: 0, row: 0 }
    }

    #[test]
    fn parse_and_apply() {
        let m = MapData { buildings: vec![bld(10.0, 10.0, 20.0, 7, kind::OFFICE), bld(60.0, 10.0, 10.0, 9, kind::OFFICE), bld(15.0, 50.0, 10.0, 3, kind::APARTMENT), bld(300.0, 300.0, 10.0, 5, kind::OFFICE)], ..Default::default() };
        // one red-brick outline round the first three, one point inside the second building
        let flat = [1.0, look::SEOGANG as f32, 4.0, 0.0, 0.0, 100.0, 0.0, 100.0, 100.0, 0.0, 100.0, 1.0, 65.0, 15.0];
        let s = parse_flat(&flat).unwrap();
        assert_eq!(s.outlines.len(), 1);
        assert_eq!(s.hide, vec![[65.0, 15.0]]);
        let a = apply(&m, &s);
        assert_eq!(a.hidden, vec![1]);
        // the apartment block and the far building are left alone
        let ids: Vec<u32> = a.restyled.iter().map(|r| r.0).collect();
        assert_eq!(ids, vec![0, 1]);
        for (_, st) in &a.restyled {
            let st = st.unwrap();
            assert!(st & 7 == mat::RED_BRICK || st & 7 == mat::DARK_BRICK || st & 7 == mat::CONCRETE || st >> 3 == fen::CURTAIN, "brick campus look: {st}");
        }
    }

    #[test]
    fn short_lists_fail() {
        assert!(parse_flat(&[]).is_none());
        assert!(parse_flat(&[1.0, 0.0, 3.0, 1.0, 2.0]).is_none());
        assert!(parse_flat(&[0.0, 0.0]).is_some());
    }
}
