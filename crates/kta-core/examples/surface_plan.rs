//! A ground-level station's row (crate::surface_station) as a file of the stations' shared plan
//! format (one JSON a station complex: floors, stairs, exits, gates, lifts, columns in map
//! metres), so that the plan can be checked or joined with the underground ones:
//! `cargo run --release -p kta-core --example surface_plan -- 용산 > yongsan.json`
use kta_core::{subway, surface_station as ss};

fn list(v: impl IntoIterator<Item = String>) -> String {
    format!("[{}]", v.into_iter().collect::<Vec<_>>().join(","))
}

fn main() {
    let name = std::env::args().nth(1).unwrap_or_else(|| "용산".into());
    let s = ss::SURFACE.iter().find(|s| s.name == name).expect("no such row");
    let p2 = |u: f32, v: f32| { let p = s.world(u, v); format!("[{:.2},{:.2}]", p[0], p[1]) };
    let p3 = |u: f32, v: f32, y: f32| { let p = s.world(u, v); format!("[{:.2},{:.2},{y:.2}]", p[0], p[1]) };
    let rect = |r: [f32; 4]| list([(r[0], r[2]), (r[1], r[2]), (r[1], r[3]), (r[0], r[3])].map(|(u, v)| p2(u, v)));
    let line_at = |v: f32| s.pairs.iter().min_by(|a, b| (a.v - v).abs().total_cmp(&(b.v - v).abs())).map_or(0, |p| p.line);
    // platforms: the outlines, and the rectangles (decks and the trains' boxes' sides) put together
    let mut plats: Vec<([f32; 4], f32, Option<String>)> = Vec::new();
    let boxes = s.pairs.iter().flat_map(|p| {
        let l = ss::platform_half(p.line);
        [[p.v - subway::SIDE_HALF_W, p.v - subway::SIDE_EDGE, p.u - l, p.u + l, ss::HIGH], [p.v + subway::SIDE_EDGE, p.v + subway::SIDE_HALF_W, p.u - l, p.u + l, ss::HIGH]]
    });
    let mut rects: Vec<ss::Deck> = boxes.chain(s.decks.iter().copied()).collect();
    rects.sort_by(|a, b| a[0].total_cmp(&b[0]));
    for d in rects {
        match plats.last_mut() {
            Some((q, y, _)) if d[0] < q[3] + 0.05 && d[4] == *y => *q = [q[0].min(d[2]), q[1].max(d[3]), q[2].min(d[0]), q[3].max(d[1])],
            _ => plats.push(([d[2], d[3], d[0], d[1]], d[4], None)),
        }
    }
    for (o, y) in s.outlines {
        let b = o.iter().fold([f32::MAX, f32::MIN, f32::MAX, f32::MIN], |a, p| [a[0].min(p[0]), a[1].max(p[0]), a[2].min(p[1]), a[3].max(p[1])]);
        plats.push((b, *y, Some(list(o.iter().map(|p| p2(p[0], p[1]))))));
    }
    plats.sort_by(|a, b| a.0[2].total_cmp(&b.0[2]));
    let plat_at = |v: f32| plats.iter().position(|p| v > p.0[2] && v < p.0[3]).unwrap_or(0);
    let mut floors: Vec<String> = s.rooms.iter().enumerate().map(|(i, r)| {
        let paid = if r.paid { list([rect(r.at)]) } else { "[]".into() };
        format!("{{\"id\":\"H{i}\",\"line\":{},\"role\":\"{}\",\"y\":{},\"clear\":{},\"paid\":{paid},\"outline\":{},\"holes\":[]}}", s.pairs[0].line, if r.hall { "hall" } else { "passage" }, s.yc, r.clear, rect(r.at))
    }).collect();
    floors.extend(plats.iter().enumerate().map(|(i, (r, y, o))| format!("{{\"id\":\"P{i}\",\"line\":{},\"role\":\"platform\",\"y\":{y},\"clear\":5.6,\"paid\":[],\"outline\":{},\"holes\":[]}}", line_at((r[2] + r[3]) * 0.5), o.clone().unwrap_or_else(|| rect(*r)))));
    let room_at = |u: f32, v: f32| s.rooms.iter().position(|r| u > r.at[0] - 0.1 && u < r.at[1] + 0.1 && v > r.at[2] && v < r.at[3]).unwrap_or(0);
    let stairs = s.flights.iter().map(|w| {
        let e = w.u + w.side * subway::flight_run(s.yc - w.y);
        format!("{{\"from\":\"P{}\",\"to\":\"H{}\",\"path\":[{},{}],\"w\":{},\"form\":\"{}\"}}", plat_at(w.v), room_at(w.u, w.v), p3(e, w.v, w.y), p3(w.u, w.v, s.yc), if w.esc { w.hw * 2.0 + 2.5 } else { w.hw * 2.0 }, if w.esc { "stair+up" } else { "stair" })
    });
    let exits = s.exits.iter().map(|x| {
        let (mut q, mut y) = (x.foot, 0.0);
        let mut path = vec![p3(q[0], q[1], y)];
        let mut go = |l: f32, r: f32| {
            q = [q[0] + x.dir[0] * l, q[1] + x.dir[1] * l];
            y += r;
            path.push(p3(q[0], q[1], y));
        };
        for k in 0..x.flights {
            if k > 0 {
                go(x.landing, 0.0);
            }
            go(x.run, s.yc / x.flights as f32);
        }
        path.extend(x.way.iter().map(|w| p3(w[0], w[1], s.yc)));
        format!("{{\"no\":\"{}\",\"osm\":0,\"floor\":\"H{}\",\"path\":{},\"w\":{},\"form\":\"stair\"}}", x.no, x.way.last().map_or(1, |w| room_at(w[0], w[1])), list(path), x.hw * 2.0)
    });
    let gates = s.gates.iter().map(|g| {
        let (a, d, h) = (g.at, g.into, g.w * 0.5);
        format!("{{\"floor\":\"H{}\",\"line\":{},\"a\":{},\"b\":{},\"lanes\":{},\"into\":{}}}", room_at(a[0], a[1]), s.pairs[0].line, p2(a[0] - d[1] * h, a[1] + d[0] * h), p2(a[0] + d[1] * h, a[1] - d[0] * h), subway::gate_pieces(g.w).iter().filter(|p| p.2 == subway::GP_LANE || p.2 == subway::GP_WIDE).count(), p2(a[0] + d[0] * 3.0, a[1] + d[1] * 3.0))
    });
    let lifts = s.lifts.iter().map(|(p, _)| format!("{{\"at\":{},\"yaw\":{},\"floors\":[\"P{}\",\"H{}\"]}}", p2(p[0], p[1]), s.yaw, plat_at(p[1]), room_at(p[0], p[1])));
    let columns = s.columns.iter().map(|c| format!("{{\"floor\":\"H0\",\"at\":{},\"form\":\"round\",\"size\":1.4}}", p2(c[0], c[1])));
    let platforms = s.pairs.iter().map(|p| {
        let l = ss::platform_half(p.line);
        format!("{{\"line\":{},\"form\":\"side\",\"floors\":[\"P{}\",\"P{}\"],\"axis\":[{},{}],\"edge\":{}}}", p.line, plat_at(p.v - 5.0), plat_at(p.v + 5.0), p2(p.u - l, p.v), p2(p.u + l, p.v), subway::SIDE_EDGE)
    });
    println!(
        "{{\"name\":\"{}\",\"lines\":{},\"source\":{{\"map\":\"station.kric.go.kr guide map, OSM\"}},\n\"floors\":{},\n\"platforms\":{},\n\"stairs\":{},\n\"exits\":{},\n\"gates\":{},\n\"lifts\":{},\n\"columns\":{},\n\"rooms\":[],\"ceil\":[{{\"floor\":\"H0\",\"form\":\"vault\",\"rise\":4.6}}],\n\"guess\":[\"floor and clear heights\",\"stair widths and which stairs have escalators\",\"stair places along the platforms (to 2-3 m, from the guide map's drawing)\",\"extent of the glass roof\"]}}",
        s.name, list(s.pairs.iter().map(|p| p.line.to_string())), list(floors), list(platforms), list(stairs), list(exits), list(gates), list(lifts), list(columns)
    );
}
