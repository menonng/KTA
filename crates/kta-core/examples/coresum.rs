//! Checksums of everything the core works out for a region, a line per part: run it before and
//! after a change that must not alter results (`diff` the two outputs). Covers what `steptime` and
//! `bootprof` do not: the map as settled at boot, road levels, lane plan, stations, building pads,
//! the wall grid's answers, every streamed cell and chunk, and a walk with the crowd.
//! Usage: coresum <tiles_dir> <region> [terrain.bin]
use kta_core::*;
use std::fmt::Write;

struct Sum(u64);

impl Sum {
    fn new() -> Sum {
        Sum(0xcbf29ce484222325)
    }
    fn u(&mut self, x: u64) {
        self.0 = (self.0 ^ x).wrapping_mul(0x100000001b3);
    }
    fn f(&mut self, x: f32) {
        self.u(x.to_bits() as u64);
    }
    fn fs(&mut self, v: &[f32]) {
        self.u(v.len() as u64);
        v.iter().for_each(|x| self.f(*x));
    }
    fn ps(&mut self, v: &[[f32; 2]]) {
        self.u(v.len() as u64);
        v.iter().for_each(|p| {
            self.f(p[0]);
            self.f(p[1]);
        });
    }
    fn us(&mut self, v: &[u32]) {
        self.u(v.len() as u64);
        v.iter().for_each(|x| self.u(*x as u64));
    }
    fn bs(&mut self, v: &[u8]) {
        self.u(v.len() as u64);
        v.iter().for_each(|x| self.u(*x as u64));
    }
    fn quads(&mut self, v: &[([[f32; 2]; 4], f32)]) {
        self.u(v.len() as u64);
        for (q, h) in v {
            self.ps(q);
            self.f(*h);
        }
    }
    /// Anything with a Debug form (f32 prints exactly enough digits to tell any two apart).
    fn dbg(&mut self, x: &dyn std::fmt::Debug) {
        struct W<'a>(&'a mut Sum);
        impl Write for W<'_> {
            fn write_str(&mut self, s: &str) -> std::fmt::Result {
                s.bytes().for_each(|b| self.0.u(b as u64));
                Ok(())
            }
        }
        write!(W(self), "{x:?}").unwrap();
    }
    fn show(self, name: &str) {
        println!("{name:24} {:016x}", self.0);
    }
}

fn under(name: &str, u: &subway::Underground) {
    let mut s = Sum::new();
    s.dbg(&u.spaces);
    s.fs(&u.walls);
    s.fs(&u.features);
    s.dbg(&u.exit_runs);
    s.dbg(&u.exit_paths);
    s.dbg(&u.gates);
    s.quads(&u.street);
    s.show(&format!("{name} layout"));
    let mut s = Sum::new();
    s.dbg(&u.grid_dump());
    s.show(&format!("{name} grids"));
    // the walking rules over every space: floors, ceilings, stair mouths, walls
    let mut s = Sum::new();
    for q in &u.spaces {
        for i in -4..=4 {
            for j in -4..=4 {
                let p = q.world([q.hx * i as f32 * 0.26, q.hz * j as f32 * 0.26]);
                for y in [q.y0, q.y1, q.y0 + 1.0] {
                    s.f(u.floor(p, y).unwrap_or(f32::NAN));
                    s.f(u.ceiling(p, y));
                    let mut r = p;
                    u.grid(y).resolve(&mut r, 0.27);
                    s.ps(&[r]);
                }
                s.f(u.stair_entry(p).unwrap_or(f32::NAN));
            }
        }
    }
    s.show(&format!("{name} rules"));
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let tiles: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let bytes = data::write_multi(&tiles);
    let land = a.get(3).map(|p| terrain::Terrain::from_bin(&std::fs::read(p).unwrap()).unwrap());
    let mut b = WorldBoot::new(&bytes, 20261127, 228).unwrap();
    if let Some(t) = &land {
        b.set_land(t.clone());
    }
    while !b.step() {}
    let mut w = b.finish();

    let mut s = Sum::new();
    for b in &w.map.buildings {
        s.ps(&b.pts);
        s.f(b.height);
        [b.levels, b.kind, b.shop as u8, b.grounds].iter().for_each(|x| s.u(*x as u64));
        s.u(b.seed as u64);
        b.street.iter().for_each(|x| s.u(*x as u64));
    }
    s.show("map buildings");
    let mut s = Sum::new();
    for r in w.map.roads.iter().chain(&w.map.rails) {
        s.ps(&r.pts);
        s.f(r.width);
        s.u(r.kind as u64 | (r.name as u64) << 8);
    }
    s.dbg(&w.map.road_ext);
    s.dbg(&w.map.tunnels);
    s.dbg(&w.map.tracks);
    s.show("map ways");
    let mut s = Sum::new();
    s.dbg(&(&w.map.entrances, &w.map.stops, &w.map.nodes, &w.map.stations, &w.map.up_exits));
    s.dbg(&(&w.map.signs, &w.map.trees, &w.map.names));
    s.show("map points");
    let mut s = Sum::new();
    for c in &w.chunk_plan {
        s.us(&c.ids);
        s.fs(&c.bounds);
    }
    s.bs(&w.zones);
    s.bs(&w.styles);
    s.bs(&w.lows);
    s.show("chunks zones styles");
    let mut s = Sum::new();
    s.dbg(&w.levels.walls);
    s.dbg(&w.levels.piers);
    s.fs(&w.map.levels.as_ref().unwrap().flatten());
    s.show("road levels");
    let mut s = Sum::new();
    for i in 0..w.map.roads.len() {
        let p = lanes::plan(&w.map, i);
        [p.fwd, p.back].iter().for_each(|x| s.u(*x as u64));
        s.fs(&[p.lane_w, p.gap, p.margin]);
    }
    s.show("lane plan");
    let mut s = Sum::new();
    s.fs(&roadside::flatten(&w.barriers));
    let r = w.levels.rail.as_ref().unwrap();
    s.fs(&r.flatten_tracks(&w.map));
    s.fs(&r.flatten_fences());
    s.fs(&r.flatten_piers());
    s.fs(&railway::crossings(&w.map));
    s.show("barriers railway");
    let mut s = Sum::new();
    s.quads(&w.props.obstacles);
    s.quads(&w.props.platforms);
    s.dbg(&w.props.kit_obstacles);
    s.bs(&w.obs_tag);
    {
        let p = &w.props;
        for v in [&p.wire_spans, &p.parked, &p.crosswalks, &p.lamps, &p.tactile, &p.signal_sites, &p.signal_points, &p.signal_heads, &p.stop_lines, &p.signal_y] {
            s.fs(v);
        }
        s.fs(&p.downtown().raster());
        s.dbg(&p.cell_list());
    }
    s.show("props lists");
    under("stations", &w.under);

    if let Some(t) = &land {
        w.set_terrain(t.clone());
        let mut s = Sum::new();
        s.fs(&w.pads);
        s.fs(&w.plinths());
        s.show("pads plinths");
        // The pad each building is found to have by the mean of its corners (on it and up to the
        // reach off it), and the pads over points round its corners and in its middle.
        let mut s = Sum::new();
        for (i, b) in w.map.buildings.iter().enumerate() {
            let n = b.pts.len() as f32;
            let c = b.pts.iter().fold([0.0f32; 2], |a, p| [a[0] + p[0] / n, a[1] + p[1] / n]);
            let o = (i % 5) as f32 * 0.08;
            let (p, q) = (b.pts[0], b.pts[b.pts.len() / 2]);
            s.fs(&[w.pad_of(c[0], c[1]), w.pad_of(c[0] + o, c[1] - o * 0.5), w.pad_at(c[0], c[1])]);
            for t in [-0.02, 0.0, 0.05, 0.6] {
                s.f(w.pad_at(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t));
            }
        }
        s.show("pads found");
    }

    // The wall grid: every seventh building corner nudged off its wall, and rays between them.
    let probe = |w: &World| {
        let mut s = Sum::new();
        s.u(w.grid.segs.len() as u64);
        let mut last = [0.0f32; 2];
        for (i, b) in w.map.buildings.iter().enumerate().step_by(7) {
            let p = [b.pts[0][0] + 0.1, b.pts[0][1] - 0.15];
            s.fs(&w.resolve_circle(p[0], p[1], 0.9));
            s.fs(&w.contact_at(p[0], p[1], 1.4));
            s.fs(&[w.pad_at(p[0], p[1]), w.pad_of(p[0], p[1])]);
            if geom::dist2(p, last) < 400.0 * 400.0 {
                s.f(w.camera_clear([p[0], 1.5, p[1]], [last[0], 4.0 + (i % 9) as f32, last[1]]));
            }
            last = p;
        }
        for o in w.props.obstacles.iter().step_by(5) {
            let q = [o.0[0][0] + 0.05, o.0[0][1] + 0.05];
            s.fs(&w.contact_at(q[0], q[1], 0.6));
        }
        s
    };
    probe(&w).show("wall grid");
    w.set_kit_density(0.6);
    probe(&w).show("wall grid + clutter");

    // Every streamed cell.
    let (mut roads, mut marks, mut lane, mut strips, mut fac, mut gh) = (Sum::new(), Sum::new(), Sum::new(), Sum::new(), Sum::new(), Sum::new());
    for (cx, cz) in w.cells.list() {
        w.build_road_cell(cx, cz);
        roads.fs(&w.roads.pos);
        roads.fs(&w.roads.attr);
        roads.us(&w.roads.idx);
        w.roads.nrm.iter().for_each(|x| roads.u(*x as u8 as u64));
        for i in 0..90 {
            for j in 0..90 {
                gh.f(w.ground_height([cx as f32 * 512.0 + i as f32 * 5.68 + 0.21, cz as f32 * 512.0 + j as f32 * 5.68 + 0.47]));
            }
        }
        marks.fs(&w.marks_cell(cx, cz));
        lane.fs(&w.lane_marks_cell(cx, cz));
        for spill in [false, true] {
            w.build_strip_cell(cx, cz, spill);
            let k = if spill { &w.spill } else { &w.skirt };
            strips.fs(&k.0);
            strips.bs(&k.1);
            strips.us(&k.2);
        }
        fac.fs(&w.facade_cell(cx, cz));
        fac.bs(&w.wall_roads(cx, cz));
    }
    roads.show("road cells");
    gh.show("ground heights");
    marks.show("road marks");
    lane.show("lane marks");
    strips.show("shadow and light strips");
    fac.show("facade cells");
    let mut s = Sum::new();
    for i in 0..w.chunk_plan.len() {
        for far in [false, true] {
            w.build_chunk(i, far);
            let c = &w.chunk_buf;
            s.fs(&c.pos);
            c.nrm.iter().for_each(|x| s.u(*x as u8 as u64));
            c.attr.iter().for_each(|x| s.u(*x as u64));
            c.idx.iter().for_each(|x| s.u(*x as u64));
            s.fs(&c.bounds);
            s.fs(&c.pad);
        }
    }
    s.show("building chunks");
    let mut s = Sum::new();
    for (i, c) in w.props.cell_list().chunks(3).enumerate() {
        s.fs(&w.prop_cell_instances(c[0], c[1]));
        w.prop_cell.as_ref().unwrap().prims.iter().for_each(|p| s.dbg(p));
        if i % 8 == 0 {
            w.build_prop_cell(c[0], c[1]);
            let m = &w.props.scratch;
            s.fs(&m.pos);
            s.bs(&m.col);
            s.us(&m.idx);
        }
    }
    s.show("prop cells");

    // A walk: the player glides, stands and runs into things, the crowd round him.
    let e = w.map.entrances.iter().find(|e| e.exit_no == 9).or(w.map.entrances.first()).cloned().unwrap();
    w.spawn(e.x + e.yaw.cos() * 4.0, e.z - e.yaw.sin() * 4.0);
    w.release_boot();
    let mut s = Sum::new();
    for f in 0..3600u32 {
        if f > 1200 && f < 2400 {
            let p = w.player.state;
            w.spawn(p[0], p[2] + 0.25);
        }
        let a = (f / 120) as f32 * 0.9;
        w.step(1.0 / 60.0, if f % 240 < 180 { sim::input::FWD | sim::input::RUN } else { 0 }, [a.sin(), a.cos()]);
        s.fs(&w.player.state);
        if f % 10 == 0 {
            s.fs(&w.crowd.out);
            s.fs(&w.ped_y);
            s.bs(&w.crowd.info);
            s.fs(&w.crowd.events);
        }
    }
    s.show("walk");
}
