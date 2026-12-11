// Times adding the stations' solid furniture to the core: Underground::add_boxes in one call,
// and the staged push_boxes + rebuild_step the game uses a slice at a time; boxes are laid on
// every flat floor about as densely as the game's columns, benches and kits. Both must give the
// same wall grids:
// cargo run --release -p kta-core --example boxtime -- web/public/data/tiles seoul
use kta_core::{data, subway};
use std::time::Instant;

fn load(dir: &str, region: &str) -> data::MapData {
    let mut map: Option<data::MapData> = None;
    for e in std::fs::read_dir(dir).unwrap() {
        let p = e.unwrap().path();
        let n = p.file_name().unwrap().to_string_lossy().to_string();
        if !n.starts_with(&format!("{region}_")) {
            continue;
        }
        let m = data::parse(&std::fs::read(&p).unwrap()).unwrap();
        match &mut map {
            None => map = Some(m),
            Some(b) => b.merge(m),
        }
    }
    let mut m = map.unwrap();
    subway::settle_entrances(&mut m.entrances);
    subway::Underground::settle_against_halls(&mut m);
    m
}

fn fresh(m: &data::MapData) -> subway::Underground {
    let mut u = subway::Underground::new(m);
    u.add_bays(&[]);
    u
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let m = load(&a[1], &a[2]);
    let base = fresh(&m);
    // boxes: 0.6 m squares every 4 m on each flat floor, and some on the ramps (their own floor
    // found from the flat floors under them)
    let mut b: Vec<f32> = Vec::new();
    for s in base.spaces.iter() {
        let mut lx = -s.hx + 1.0;
        while lx < s.hx - 1.0 {
            let mut lz = -s.hz + 1.0;
            while lz < s.hz - 1.0 {
                let y = s.floor(s.world([lx, lz]));
                b.push(s.level as f32);
                b.push(y + 2.5);
                for (dx, dz) in [(-0.3, -0.3), (0.3, -0.3), (0.3, 0.3), (-0.3, 0.3)] {
                    let w = s.world([lx + dx, lz + dz]);
                    b.push(w[0]);
                    b.push(w[1]);
                }
                lz += 4.0;
            }
            lx += 4.0;
        }
    }
    println!("spaces {} boxes {}", base.spaces.len(), b.len() / 10);
    drop(base);

    let mut u0 = fresh(&m);
    let t = Instant::now();
    u0.add_boxes_reference(&b);
    println!("before (scan of every floor, every bin): {:.1} ms", t.elapsed().as_secs_f64() * 1e3);

    let mut u1 = fresh(&m);
    let t = Instant::now();
    u1.add_boxes(&b);
    println!("add_boxes (one call): {:.1} ms", t.elapsed().as_secs_f64() * 1e3);

    let mut u2 = fresh(&m);
    let (mut worst, mut all) = (0.0f64, 0.0f64);
    let mut calls = 0;
    let chunk: usize = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(4000);
    for c in b.chunks(10 * chunk) {
        let t = Instant::now();
        u2.push_boxes(c);
        let ms = t.elapsed().as_secs_f64() * 1e3;
        worst = worst.max(ms);
        all += ms;
        calls += 1;
    }
    println!("push_boxes by {chunk}: {calls} calls, {all:.1} ms in all, worst {worst:.2} ms");
    let t = Instant::now();
    u2.begin_rebuild_boxes();
    println!("begin_rebuild_boxes: {:.2} ms", t.elapsed().as_secs_f64() * 1e3);
    let work: usize = a.get(4).and_then(|s| s.parse().ok()).unwrap_or(200_000);
    let (mut worst, mut all) = (0.0f64, 0.0f64);
    let mut calls = 0;
    loop {
        let t = Instant::now();
        let done = u2.rebuild_step(work);
        let ms = t.elapsed().as_secs_f64() * 1e3;
        worst = worst.max(ms);
        all += ms;
        calls += 1;
        if done {
            break;
        }
    }
    println!("rebuild_step({work}): {calls} calls, {all:.1} ms in all, worst {worst:.2} ms");
    println!("grid stats before {:?} one call {:?} staged {:?}", u0.grid_stats(), u1.grid_stats(), u2.grid_stats());
    let (d0, d1, d2) = (u0.grid_dump(), u1.grid_dump(), u2.grid_dump());
    println!("grids equal: one call {} staged {}", d0 == d1, d0 == d2);
}
