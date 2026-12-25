//! The bridges across the Han (kta_core::riverdeck) over the land: per way how high the deck stands,
//! its steepest grade over the sea and where, how far the screen tilts it across (the land's fall
//! from one edge to the other), whether pieces meet at one height, and the roads it passes over
//! with too little headroom.
//! Usage: riverdecks <tiles_dir> <region>   (LAND=<terrain.bin>: another land)
use kta_core::data::{self, road, vkey, ONEWAY};
use kta_core::geom::{closest_on_segment, dist2};
use kta_core::{riverdeck, roadlevel::Levels, terrain::Terrain};
use std::collections::HashMap;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let mut m = data::MapData::default();
    for p in &names {
        m.merge(data::parse(&std::fs::read(p).unwrap()).unwrap());
    }
    for (i, e) in riverdeck::untagged(&m) {
        m.road_ext[i] = e;
    }
    let land = std::sync::Arc::new(Terrain::for_check(&a[1], &a[2]).expect("land"));
    m.land = Some(land.clone());
    let lv = Levels::new(&m);
    let t = |p: [f32; 2]| land.at(p[0], p[1]);
    let mut ends: HashMap<(i32, i32), (f32, f32)> = HashMap::new();
    let (mut n, mut up, mut steep, mut tilted) = (0, 0.0f32, 0, 0.0f32);
    for (i, r) in m.roads.iter().enumerate() {
        let car = !matches!(r.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN | road::BUS);
        if car {
            for p in &r.pts {
                let y = lv.height_on(i, *p);
                let e = ends.entry(vkey(*p)).or_insert((y, y));
                *e = (e.0.min(y), e.1.max(y));
            }
        }
        if !lv.deck[i] {
            continue;
        }
        let (p, y) = lv.profile(i).unwrap();
        let mut s = vec![0.0f32];
        for w in p.windows(2) {
            s.push(s[s.len() - 1] + dist2(w[0], w[1]).sqrt());
        }
        let top = y.iter().cloned().fold(0.0f32, f32::max);
        n += 1;
        up += p.windows(2).zip(y).filter(|(_, &y)| y > 1.0).map(|(w, _)| dist2(w[0], w[1]).sqrt()).sum::<f32>();
        // grade over 20 m
        let (mut g, mut at, mut lo) = (0.0f32, p[0], 0);
        let (mut tilt, mut tat) = (0.0f32, p[0]);
        for k in 1..p.len() {
            while s[k] - s[lo + 1] >= 20.0 {
                lo += 1;
            }
            if s[k] - s[lo] >= 16.0 || s[s.len() - 1] < 20.0 {
                let v = ((t(p[k]) + y[k]) - (t(p[lo]) + y[lo])).abs() / (s[k] - s[lo]).max(1.0);
                if v > g {
                    (g, at) = (v, p[k]);
                }
            }
            let l = dist2(p[k - 1], p[k]).sqrt().max(1e-3);
            let nv = [(p[k][1] - p[k - 1][1]) / l, -(p[k][0] - p[k - 1][0]) / l];
            let h = r.width * 0.5;
            let el = |q: [f32; 2]| t(q) + lv.height_on(i, q);
            let c = (el([p[k][0] + nv[0] * h, p[k][1] + nv[1] * h]) - el([p[k][0] - nv[0] * h, p[k][1] - nv[1] * h])).abs() / (2.0 * h);
            if y[k] > 0.3 && c > 0.06 {
                tilted += l;
            }
            if y[k] > 0.3 && c > tilt {
                (tilt, tat) = (c, p[k]);
            }
        }
        if car {
            steep += (g > 0.07) as i32;
            println!("way {i} kind {} w {} \"{}\" {:.0} m, EL {:.1}..{:.1}, over the land up to {top:.1}, grade {:.1} % at ({:.0}, {:.0}), tilt {:.1} % at ({:.0}, {:.0})", r.kind & !ONEWAY, r.width, m.name(r.name), s[s.len() - 1], p.iter().zip(y).map(|(p, y)| t(*p) + y).fold(f32::MAX, f32::min) + 9.6, p.iter().zip(y).map(|(p, y)| t(*p) + y).fold(0.0, f32::max) + 9.6, g * 100.0, at[0], at[1], tilt * 100.0, tat[0], tat[1]);
        } else {
            println!("  path {i} kind {} {:.0} m, up to {top:.1}, from {:.1} to {:.1}, ({:.0}, {:.0}) to ({:.0}, {:.0})", r.kind & !ONEWAY, s[s.len() - 1], y[0], y[y.len() - 1], p[0][0], p[0][1], p[p.len() - 1][0], p[p.len() - 1][1]);
        }
        // what passes under it
        if car {
            for (j, o) in m.roads.iter().enumerate() {
                if j == i || lv.deck[j] || matches!(o.kind & !ONEWAY, road::FOOTWAY | road::PEDESTRIAN) {
                    continue;
                }
                for w in o.pts.windows(2) {
                    for k in 1..p.len() {
                        if w[0][0].min(w[1][0]) > p[k][0] + 30.0 || w[0][0].max(w[1][0]) < p[k][0] - 30.0 || w[0][1].min(w[1][1]) > p[k][1] + 30.0 || w[0][1].max(w[1][1]) < p[k][1] - 30.0 {
                            continue;
                        }
                        let (q, _) = closest_on_segment(p[k], w[0], w[1]);
                        let yo = lv.height_on(j, q);
                        if dist2(q, p[k]) < 9.0 && y[k] - yo > 0.3 && y[k] - yo < 4.0 && !p.iter().any(|v| o.pts.iter().any(|u| vkey(*u) == vkey(*v) && dist2(*u, p[k]) < 3600.0)) {
                            println!("    LOW {:.1} m over way {j} kind {} \"{}\" y {yo:.1} at ({:.0}, {:.0})", y[k] - yo, o.kind & !ONEWAY, m.name(o.name), q[0], q[1]);
                            break;
                        }
                    }
                }
            }
        }
    }
    let mut apart = 0;
    for (k, e) in &ends {
        if e.1 - e.0 > 0.15 {
            let p = [k.0 as f32 * 0.05, k.1 as f32 * 0.05];
            if lv.deck_at(p).is_some() {
                apart += 1;
                println!("  APART {:.2} m ({:.2}..{:.2}) at ({:.0}, {:.0})", e.1 - e.0, e.0, e.1, p[0], p[1]);
            }
        }
    }
    println!("{n} ways up, {up:.0} m more than 1 m over the land; {steep} carriageways steeper than 7 %; {tilted:.0} m tilted across over 6 %; {apart} joints apart");
}
