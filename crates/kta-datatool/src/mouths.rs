//! `kta-datatool --patch-mouths <tiles_dir> <region> [--plans <dir>] [--dry]`: every subway exit can be walked out of
//! (`World::exit_opens` and `exit_lands`, examples/exitwalk).
//!
//! 1. The register and OSM have the canopies over subway stairs as buildings of their own. The game
//!    builds each entrance itself, so an outline that is no more than the roof of one is taken out.
//! 2. A building across a stair's mouth is cut back along the shortest way out of it: straight on
//!    or to either side, as wide as the entrance.
//! 3. A tower is not notched from the pavement to its roof for a stair at its foot: the exit moves
//!    before its wall where there is room a few steps off. So does an exit in a building too big to
//!    cut (it opens inside a mall in reality), however far that is.
//! 4. A stair over its own hall that would end on the fare gates (`World::exit_lands`) moves to the
//!    nearest clear place it comes down free of them.
//!
//! `--plans web/public/data/stations`: the same for the exits of the stations built from plans (those
//! marked `ready` in its index). These stand where the official map has them, so nothing is moved:
//! only canopies are taken out and low buildings cut (over the whole flight of one that climbs);
//! exits under a tower are listed (`still shut`). examples/exitsites finds better places first.
//! `--all`: of every plan, ready or not.
//!
//! Run it after the passes that add or cut buildings (`--patch-buildings`, `--patch-roadclear`,
//! `--patch-passages`). Running it again changes nothing.

use crate::roadclear_carve;
use crate::roads::{read_tiles, write_tiles, Tiles};
use geo::{Area, BooleanOps, Coord, LineString, Polygon};
use kta_core::data::{self, Building};
use kta_core::geom::{dist2, point_in_polygon, signed_area, P2};
use kta_core::roadclear::Bands;
use kta_core::subway::{entrance_rect, rects_overlap, ENT_HALF_W, ENT_OPEN_LEN, ENT_WALL};
use kta_core::World;

/// A canopy: at most this big (m²) and high (m), and at least this share of it is over the stair
/// or in line with it.
const CANOPY: f32 = 80.0;
/// The same over the wide stairs of a planned exit (국회의사당's roofs are 99 to 109 m²).
const CANOPY_PLANNED: f32 = 115.0;
const CANOPY_H: f32 = 7.3;
const CANOPY_ON: f32 = 0.6;
/// How far before the mouth and past it a canopy reaches (m), and how much wider than the stair it is.
const CANOPY_OUT: f32 = 9.0;
const CANOPY_IN: f32 = 16.0;
const CANOPY_SIDE: f32 = 1.2;
/// The register's outline of an entrance roof that stands beside the game's stair, not over it: a
/// strip along the flight, this long and this wide (m), its middle no further off than this.
const BESIDE_L: (f32, f32) = (8.0, 16.0);
const BESIDE_W: f32 = 4.5;
const BESIDE: f32 = 10.0;
/// The furthest cut out of a building (m), and the biggest building cut (m²).
const CUT: f32 = 16.0;
const HUGE: f32 = 5000.0;
/// A building over this high (m) is cut only when the exit cannot move this far (m) out of it.
const TOWER: f32 = 20.0;
const STEPS: f32 = 12.0;
/// Places tried for a stair that ends on its hall's gates, 3 m apart.
const TRIES: usize = 40;
/// The furthest an exit in a huge building moves (m).
const FAR: f32 = 160.0;

/// An exit's open end and the way in at it.
struct Mouth {
    o: P2,
    d: P2,
    raised: bool,
    /// How far in the way goes on straight (m): the whole flight of one that climbs.
    run: f32,
    /// Half the opening's width.
    half: f32,
    /// Whether a station's plan has it.
    planned: bool,
    /// A planned one's flights as far as a building over them is in the way, and half their width.
    flights: Vec<(P2, P2)>,
    wide: f32,
}

impl Mouth {
    /// `t` m in from the open end, `u` m across.
    fn at(&self, t: f32, u: f32) -> P2 {
        [self.o[0] + self.d[0] * t + self.d[1] * u, self.o[1] + self.d[1] * t - self.d[0] * u]
    }
}

fn mouths(w: &World) -> Vec<Mouth> {
    w.under
        .exit_paths
        .iter()
        .zip(&w.under.exit_runs)
        .map(|(p, r)| {
            let l = dist2(p[0], p[1]).sqrt().max(1e-3);
            let d = [(p[1][0] - p[0][0]) / l, (p[1][1] - p[0][1]) / l];
            let mid = [p[0][0] + d[0] * ENT_OPEN_LEN * 0.5, p[0][1] + d[1] * ENT_OPEN_LEN * 0.5];
            let e = (0..w.map.entrances.len()).map(|i| (i, dist2([w.map.entrances[i].x, w.map.entrances[i].z], mid))).min_by(|a, b| a.1.total_cmp(&b.1));
            let e = e.filter(|e| e.1 < 4.0).map(|e| e.0);
            let x = w.map.plans.as_ref().and_then(|q| q.exits.iter().map(|&(_, p, k)| &q.list[p].exits[k]).find(|x| x.path.last().is_some_and(|t| dist2([t[0], t[1]], p[0]) < 0.25)));
            let mut flights = Vec::new();
            if let Some(x) = x {
                for s in x.path.windows(2).rev() {
                    let (top, foot) = (s[1], s[0]);
                    // (down to a man's height under the street: World::exit_built_over)
                    let k = if foot[2] < -2.2 && top[2] > -2.2 { (top[2] + 2.2) / (top[2] - foot[2]) } else { 1.0 };
                    if top[2] > -2.2 {
                        flights.push(([top[0], top[1]], [top[0] + (foot[0] - top[0]) * k, top[1] + (foot[1] - top[1]) * k]));
                    }
                }
            }
            Mouth { flights, wide: x.map_or(0.0, |x| x.w * 0.5), o: p[0], d, raised: r[4] > 0.0, run: l, half: e.map_or(ENT_HALF_W, |e| w.map.exit_half(e)), planned: e.is_some_and(|e| w.map.plans.as_ref().is_some_and(|p| p.exits.iter().any(|x| x.0 == e))) }
        })
        .collect()
}

/// The world the game makes of the tiles (and of the plans of its stations, a JSON list).
fn world(tiles: &Tiles, t: f32, plans: &str) -> World {
    let mut order: Vec<usize> = (0..tiles.len()).collect();
    order.sort_by(|&a, &b| tiles[a].1.cmp(&tiles[b].1));
    let parts: Vec<Vec<u8>> = order.iter().map(|&i| { let ((x, z), _, m) = &tiles[i]; data::write_tile(m, [(*x as f32 + 0.5) * t, (*z as f32 + 0.5) * t]) }).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    parts.iter().for_each(|p| out.extend((p.len() as u32).to_le_bytes()));
    parts.iter().for_each(|p| out.extend(p));
    let mut b = kta_core::WorldBoot::new(&out, 20261127, 0).unwrap();
    if !plans.is_empty() {
        for e in b.set_stations(plans) {
            eprintln!("  left out: {e}");
        }
    }
    while !b.step() {}
    b.finish()
}

fn poly(p: &[P2]) -> Polygon<f64> {
    Polygon::new(LineString::from(p.iter().map(|q| Coord { x: q[0] as f64, y: q[1] as f64 }).collect::<Vec<_>>()), vec![])
}

/// Take building `bi` of tile `ti` out, or put `pieces` in its place; its signs go or move with it.
fn replace(tiles: &mut Tiles, ti: usize, bi: usize, pieces: Vec<Building>) {
    let m = &mut tiles[ti].2;
    let old = m.buildings.remove(bi).pts;
    let mut it = pieces.into_iter();
    if let Some(first) = it.next() {
        m.buildings.insert(bi, first);
        m.buildings.extend(it);
    }
    let near = |p: P2| old.iter().any(|q| dist2(p, *q) < 150.0 * 150.0);
    let kept: Vec<Vec<P2>> = tiles.iter().flat_map(|t| &t.2.buildings).filter(|b| b.pts.iter().any(|&p| near(p))).map(|b| b.pts.clone()).collect();
    let refs: Vec<&[P2]> = kept.iter().map(|k| k.as_slice()).collect();
    for t in tiles.iter_mut() {
        kta_core::setback::drop_signs(&mut t.2.signs, &[old.clone()], &refs);
    }
}

/// Whether outline `b` is the roof over exit `m`, a few metres off its place (홍대입구 1번 출구).
fn beside(b: &Building, m: &Mouth) -> bool {
    let n = b.pts.len();
    let c = b.pts.iter().fold([0.0f32; 2], |s, p| [s[0] + p[0] / n as f32, s[1] + p[1] / n as f32]);
    let v = [c[0] - m.o[0], c[1] - m.o[1]];
    let (t, u) = (v[0] * m.d[0] + v[1] * m.d[1], v[0] * m.d[1] - v[1] * m.d[0]);
    let across = |p: &P2| (p[0] - c[0]) * m.d[1] - (p[1] - c[1]) * m.d[0];
    let along = |p: &P2| (p[0] - c[0]) * m.d[0] + (p[1] - c[1]) * m.d[1];
    let span = |f: &dyn Fn(&P2) -> f32| b.pts.iter().map(f).fold(f32::MIN, f32::max) - b.pts.iter().map(f).fold(f32::MAX, f32::min);
    let (l, w) = (span(&along), span(&across));
    (-BESIDE * 0.5..CANOPY_IN).contains(&t) && u.abs() < BESIDE && l > BESIDE_L.0 && l < BESIDE_L.1 && w < BESIDE_W && signed_area(&b.pts).abs() > l * w * 0.8
}

/// A planned exit not free over its width, or with no lane straight out past the buildings (its walls and rails are its own).
fn walled(tiles: &Tiles, m: &Mouth) -> bool {
    use kta_core::geom::closest_on_segment;
    const R: f32 = 0.3;
    let near: Vec<&[P2]> = tiles.iter().flat_map(|t| &t.2.buildings).filter(|b| dist2(b.pts[0], m.o) < 400.0 * 400.0).map(|b| b.pts.as_slice()).collect();
    let hit = |p: P2| near.iter().any(|b| point_in_polygon(p, b) || (0..b.len()).any(|i| dist2(closest_on_segment(p, b[i], b[(i + 1) % b.len()]).0, p) < R * R));
    let n = ((m.half - R - 0.1) / 0.3) as i32;
    let lane = |u: i32, from: i32| (from..=10).any(|t| hit(m.at(t as f32 * 0.2, u as f32 * 0.3)));
    // (its whole width free at the mouth, and one lane on straight out)
    m.planned && !m.raised && ((-n..=n).any(|u| lane(u, -4)) || (-n..=n).all(|u| lane(u, -18)))
}

pub fn patch_mouths(args: &[String]) {
    let dir = std::path::Path::new(&args[2]);
    let (man_path, man_txt, t, mut tiles) = read_tiles(dir, &args[3]);

    let plans = args.iter().position(|a| a == "--plans").map_or(String::new(), |i| {
        let d = std::path::Path::new(&args[i + 1]);
        let index: serde_json::Value = serde_json::from_str(&std::fs::read_to_string(d.join("index.json")).unwrap()).unwrap();
        let ready = index.as_array().unwrap().iter().filter(|q| q["ready"] == true || args.iter().any(|a| a == "--all"));
        let list: Vec<String> = ready.map(|q| std::fs::read_to_string(d.join(format!("{}.json", q["key"].as_str().unwrap()))).unwrap()).collect();
        eprintln!("{} planned stations", list.len());
        format!("[{}]", list.join(","))
    });

    // 1. Canopies.
    let w = world(&tiles, t, &plans);
    let mut gone = 0;
    for m in mouths(&w).iter().filter(|m| !m.raised && (plans.is_empty() || m.planned)) {
        let half = m.half + ENT_WALL + CANOPY_SIDE;
        let over = poly(&[m.at(-CANOPY_OUT, -half), m.at(-CANOPY_OUT, half), m.at(CANOPY_IN, half), m.at(CANOPY_IN, -half)]);
        for ti in 0..tiles.len() {
            for bi in (0..tiles[ti].2.buildings.len()).rev() {
                let b = &tiles[ti].2.buildings[bi];
                if b.height > CANOPY_H || dist2(b.pts[0], m.o) > 40.0 * 40.0 {
                    continue;
                }
                let area = signed_area(&b.pts).abs();
                let holds = [-1.0f32, 0.5, 2.5, 5.0].iter().any(|&t| point_in_polygon(m.at(t, 0.0), &b.pts));
                if !beside(b, m) && (area > if m.planned && m.half > 2.4 { CANOPY_PLANNED } else { CANOPY } || !holds || poly(&b.pts).intersection(&over).unsigned_area() < (area * CANOPY_ON) as f64) {
                    continue;
                }
                eprintln!("  canopy at ({:.0}, {:.0}) taken out: {area:.0} m2, {:.1} m high", m.o[0], m.o[1], b.height);
                gone += 1;
                replace(&mut tiles, ti, bi, Vec::new());
            }
        }
    }

    // (`--canopies`: no more than that, for places to be looked for: examples/exitsites)
    if args.iter().any(|a| a == "--canopies") {
        eprintln!("{gone} canopies taken out");
        if !args.iter().any(|a| a == "--dry") {
            write_tiles(dir, &man_path, &man_txt, &tiles, t);
        }
        return;
    }

    // 2. and 3. What still stands in the way (again: a cut can bare the next wall).
    let (mut cut, mut moved) = (0, 0);
    for round in 0..4 {
        let w = world(&tiles, t, &plans);
        let ms = mouths(&w);
        let shut: Vec<usize> = (0..ms.len()).filter(|&i| {
            let m = &ms[i];
            if plans.is_empty() {
                return !w.exit_opens(i);
            }
            // (one shut in by the railway alone is not opened by a cut)
            let before = || [-1.0f32, 0.0, 1.0].iter().any(|u| (0..8).any(|t| { let p = m.at(-0.4 * t as f32, u * m.half); w.map.buildings.iter().any(|b| dist2(b.pts[0], p) < 400.0 * 400.0 && point_in_polygon(p, &b.pts)) }));
            m.planned && (w.exit_built_over(i) || if m.raised { before() && !w.exit_opens(i) } else { walled(&tiles, m) })
        }).collect();
        if shut.is_empty() {
            break;
        }
        for i in shut {
            let m = &ms[i];
            let tower = tiles.iter().flat_map(|t| &t.2.buildings).any(|b| b.height > TOWER && dist2(b.pts[0], m.o) < 400.0 * 400.0 && [-1.0f32, 0.5, 2.5].iter().any(|&t| point_in_polygon(m.at(t, 0.0), &b.pts)));
            if tower && !plans.is_empty() {
                continue;
            }
            if tower && move_out(&mut tiles, m, STEPS, 0) {
                moved += 1;
                continue;
            }
            let inside = |p: P2| tiles.iter().flat_map(|t| &t.2.buildings).any(|b| dist2(b.pts[0], p) < 400.0 * 400.0 && point_in_polygon(p, &b.pts));
            let half = m.half + ENT_WALL + 0.3;
            // out past the wall by a stride, for the whole width
            let out = |from: P2, dir: P2| {
                let side = [dir[1], -dir[0]];
                (0..(CUT * 5.0) as i32).map(|k| k as f32 * 0.2).find(|&s| {
                    [-half, 0.0, half].iter().all(|u| [0.0f32, 0.6].iter().all(|e| !inside([from[0] + dir[0] * (s + e) + side[0] * u, from[1] + dir[1] * (s + e) + side[1] * u])))
                })
            };
            let from = m.at(-half, 0.0);
            let ways = [([-m.d[0], -m.d[1]], 0.0f32), ([m.d[1], -m.d[0]], 0.5), ([-m.d[1], m.d[0]], 0.5)];
            let way = ways.iter().filter_map(|&(dir, turn)| out(from, dir).map(|s| (s + turn, s, dir))).min_by(|a, b| a.0.total_cmp(&b.0));
            let mut bands = Bands::new(std::iter::empty());
            // (the opening itself too, where it lies in the building)
            let deep = if m.planned && m.raised { m.run } else { ENT_OPEN_LEN };
            bands.add(m.at(if inside(m.at(deep * 0.5, 0.0)) || (m.planned && (0..=8).any(|k| inside(m.at(deep * k as f32 / 8.0, half)) || inside(m.at(deep * k as f32 / 8.0, -half)))) { deep } else { 0.0 }, 0.0), from, half);
            if let Some((_, s, dir)) = way {
                bands.add(from, [from[0] + dir[0] * (s + 0.6), from[1] + dir[1] * (s + 0.6)], half);
            }
            // (and over each of its flights, round the bends, with their walls)
            for &(a, b) in &m.flights {
                bands.add(a, b, m.wide + ENT_WALL + 0.1);
            }
            let mut did = false;
            for ti in 0..tiles.len() {
                for bi in (0..tiles[ti].2.buildings.len()).rev() {
                    let b = &tiles[ti].2.buildings[bi];
                    let area = signed_area(&b.pts).abs();
                    if way.is_none() || area > HUGE && !m.planned || dist2(b.pts[0], m.o) > 150.0 * 150.0 {
                        continue;
                    }
                    if let Some(Ok(pieces)) = roadclear_carve(b, &bands) {
                        // (of a huge one no more than a corner)
                        if area > HUGE && pieces.iter().map(|p| signed_area(&p.pts).abs()).sum::<f32>() < area * 0.98 {
                            continue;
                        }
                        let left: Vec<String> = pieces.iter().map(|p| format!("{:.0}", signed_area(&p.pts).abs())).collect();
                        eprintln!("  exit at ({:.0}, {:.0}): building of {area:.0} m2, {:.1} m high cut to {}", m.o[0], m.o[1], b.height, if left.is_empty() { "nothing".into() } else { left.join(" + ") });
                        cut += 1;
                        did = true;
                        replace(&mut tiles, ti, bi, pieces);
                    }
                }
            }
            if !did && plans.is_empty() {
                moved += move_out(&mut tiles, m, FAR, 0) as usize;
            }
        }
        eprintln!("round {}: {cut} cut, {moved} moved", round + 1);
    }
    // 4. Stairs that end on their hall's gates.
    let w = world(&tiles, t, &plans);
    for (_, m) in mouths(&w).into_iter().enumerate().filter(|(i, _)| plans.is_empty() && !w.exit_lands(*i)) {
        let was = tiles.clone();
        for skip in 1..TRIES {
            tiles = was.clone();
            if !move_out(&mut tiles, &m, STEPS * 2.0, skip) {
                break;
            }
            let v = world(&tiles, t, &plans);
            let bad = |w: &World| (0..w.under.exit_paths.len()).filter(|&i| !w.exit_lands(i) || !w.exit_opens(i)).count();
            if v.under.exit_paths.len() == w.under.exit_paths.len() && bad(&v) < bad(&w) {
                moved += 1;
                break;
            }
            tiles = was.clone();
        }
    }
    let w = world(&tiles, t, &plans);
    let left: Vec<String> = mouths(&w).iter().enumerate().filter(|(i, m)| if plans.is_empty() { !w.exit_opens(*i) || !w.exit_lands(*i) } else { walled(&tiles, m) || m.planned && !w.exit_opens(*i) }).map(|(_, m)| format!("({:.0}, {:.0})", m.o[0], m.o[1])).collect();
    eprintln!("{gone} canopies taken out, {cut} buildings cut, {moved} exits moved; still shut: {} {}", left.len(), left.join(" "));
    if !args.iter().any(|a| a == "--dry") {
        write_tiles(dir, &man_path, &man_txt, &tiles, t);
    }
}

/// The entrance of `m` to the nearest place, turned as it is, where it stands clear of every
/// building, carriageway and other entrance with 3 m before its mouth
/// (`skip`: past so many such places, taken 3 m apart).
fn move_out(tiles: &mut Tiles, m: &Mouth, reach: f32, skip: usize) -> bool {
    let mid = m.at(ENT_OPEN_LEN * 0.5, 0.0);
    let Some((ti, ei)) = tiles.iter().enumerate().flat_map(|(ti, t)| t.2.entrances.iter().enumerate().map(move |(ei, e)| (ti, ei, dist2([e.x, e.z], mid)))).filter(|e| e.2 < 36.0).min_by(|a, b| a.2.total_cmp(&b.2)).map(|e| (e.0, e.1)) else {
        eprintln!("  exit at ({:.0}, {:.0}): no entrance of the tiles there", m.o[0], m.o[1]);
        return false;
    };
    let at = [tiles[ti].2.entrances[ei].x, tiles[ti].2.entrances[ei].z];
    let near = |p: P2| dist2(p, at) < 600.0 * 600.0;
    let walls: Vec<Vec<P2>> = tiles.iter().flat_map(|t| &t.2.buildings).filter(|b| near(b.pts[0])).map(|b| b.pts.clone()).collect();
    let mut lanes: Vec<(P2, P2, f32)> = Vec::new();
    // (railway land: the beds to a stride past their fences; nor between two tracks)
    let rails: Vec<(P2, P2, f32)> = tiles.iter().flat_map(|t| &t.2.tracks).flat_map(|t| t.pts.windows(2).map(move |s| (s[0], s[1], t.width * 0.5 + 2.0))).filter(|s| near(s.0)).collect();
    let on_rails = |p: P2| {
        let to: Vec<(P2, f32, f32)> = rails.iter().map(|s| { let c = kta_core::geom::closest_on_segment(p, s.0, s.1).0; ([c[0] - p[0], c[1] - p[1]], dist2(c, p).sqrt(), s.2) }).filter(|q| q.1 < 9.0).collect();
        to.iter().any(|q| q.1 < q.2) || to.iter().any(|a| to.iter().any(|b| a.0[0] * b.0[0] + a.0[1] * b.0[1] < -0.8 * a.1 * b.1))
    };
    let mut others = Vec::new();
    for (_, _, t) in tiles.iter() {
        for (ri, r) in t.roads.iter().enumerate() {
            let foot = matches!(r.kind & !data::ONEWAY, data::road::PEDESTRIAN | data::road::FOOTWAY);
            if !foot && t.ext(ri).layer == 0 {
                lanes.extend(r.pts.windows(2).filter(|s| near(s[0])).map(|s| (s[0], s[1], r.width * 0.5 + 0.35)));
            }
        }
        others.extend(t.entrances.iter().filter(|o| near([o.x, o.z]) && [o.x, o.z] != at).map(|o| data::Entrance { ..*o }));
    }
    let e = data::Entrance { ..tiles[ti].2.entrances[ei] };
    // (across the stair, and from 3 m before its mouth to its far end, wherever the mouth is in it)
    let clear = |x: f32, z: f32| {
        let rect = entrance_rect(&data::Entrance { x, z, ..e });
        let (dx, dz) = (x - at[0], z - at[1]);
        !on_rails([m.at(0.0, 0.0)[0] + dx, m.at(0.0, 0.0)[1] + dz]) && !on_rails([m.at(-3.0, 0.0)[0] + dx, m.at(-3.0, 0.0)[1] + dz])
            && !others.iter().any(|o| rects_overlap(&rect, &entrance_rect(o)))
            && (0..=14).all(|i| {
                [-1.0f32, -0.5, 0.0, 0.5, 1.0].iter().all(|u| {
                    let p = m.at(-3.0 + i as f32 * 0.75, u * (ENT_HALF_W + ENT_WALL + 0.4));
                    let p = [p[0] + dx, p[1] + dz];
                    lanes.iter().all(|s| dist2(kta_core::geom::closest_on_segment(p, s.0, s.1).0, p) >= s.2 * s.2) && !walls.iter().any(|b| point_in_polygon(p, b))
                })
            })
    };
    let n = reach as i32;
    let mut to: Vec<(f32, f32, f32)> = (-n..=n).flat_map(|i| (-n..=n).map(move |j| (i as f32, j as f32))).map(|(x, z)| (x.hypot(z), x, z)).filter(|c| c.0 <= reach).collect();
    to.sort_by(|a, b| a.0.total_cmp(&b.0));
    let grid = |c: &(f32, f32, f32)| skip == 0 || (c.1.rem_euclid(3.0) == 0.0 && c.2.rem_euclid(3.0) == 0.0 && c.0 > 0.0);
    match to.into_iter().filter(grid).filter(|&(_, x, z)| clear(at[0] + x, at[1] + z)).nth(skip) {
        Some((d, x, z)) => {
            eprintln!("  exit {} at ({:.1}, {:.1}) moved {d:.0} m to ({:.1}, {:.1})", e.exit_no, at[0], at[1], at[0] + x, at[1] + z);
            let o = &mut tiles[ti].2.entrances[ei];
            (o.x, o.z) = (at[0] + x, at[1] + z);
            true
        }
        None => {
            eprintln!("  exit {} at ({:.1}, {:.1}): no clear place within {reach} m", e.exit_no, at[0], at[1]);
            false
        }
    }
}
