//! Heap and time of World::new for a map (native allocation count; plan 3.4.4):
//!   cargo run --release -p kta-core --example memprof -- web/public/data/tiles seoul
//!   cargo run --release -p kta-core --example memprof -- map.bin
//! A tile directory is packed in the order of `<dir>/../<region>.tiles.json` (the order the client
//! fetches them in), else in file-name order.
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::time::Instant;
struct Count;
static CUR: AtomicUsize = AtomicUsize::new(0);
static PEAK: AtomicUsize = AtomicUsize::new(0);
unsafe impl GlobalAlloc for Count {
    unsafe fn alloc(&self, l: Layout) -> *mut u8 {
        let c = CUR.fetch_add(l.size(), Ordering::Relaxed) + l.size();
        PEAK.fetch_max(c, Ordering::Relaxed);
        System.alloc(l)
    }
    unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
        CUR.fetch_sub(l.size(), Ordering::Relaxed);
        System.dealloc(p, l)
    }
    unsafe fn realloc(&self, p: *mut u8, l: Layout, n: usize) -> *mut u8 {
        if n >= l.size() {
            let c = CUR.fetch_add(n - l.size(), Ordering::Relaxed) + n - l.size();
            PEAK.fetch_max(c, Ordering::Relaxed);
        } else {
            CUR.fetch_sub(l.size() - n, Ordering::Relaxed);
        }
        System.realloc(p, l, n)
    }
}
#[global_allocator]
static A: Count = Count;
fn cur() -> f64 {
    CUR.load(Ordering::Relaxed) as f64 / 1e6
}
fn peak() -> f64 {
    PEAK.load(Ordering::Relaxed) as f64 / 1e6
}
fn reset_peak() {
    PEAK.store(CUR.load(Ordering::Relaxed), Ordering::Relaxed);
}

fn load(a: &[String]) -> Vec<u8> {
    if a.len() < 3 {
        return std::fs::read(&a[1]).unwrap();
    }
    let dir = std::path::Path::new(&a[1]);
    let man = dir.parent().unwrap().join(format!("{}.tiles.json", a[2]));
    let mut files: Vec<std::path::PathBuf> = Vec::new();
    if let Ok(s) = std::fs::read_to_string(&man) {
        for part in s.split("\"file\":\"").skip(1) {
            let f = part.split('"').next().unwrap();
            files.push(dir.parent().unwrap().join(f));
        }
    }
    if files.is_empty() {
        for e in std::fs::read_dir(dir).unwrap() {
            let p = e.unwrap().path();
            if p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2])) {
                files.push(p);
            }
        }
        files.sort();
    }
    let tiles: Vec<Vec<u8>> = files.iter().map(|p| std::fs::read(p).unwrap()).collect();
    kta_core::data::write_multi(&tiles)
}

fn main() {
    use kta_core::*;
    let a: Vec<String> = std::env::args().collect();
    let bytes = load(&a);
    println!("map file {:.1} MB", bytes.len() as f64 / 1e6);
    let base = cur();
    reset_peak();
    let t = Instant::now();
    let mut w = World::new(&bytes, 1, 160).unwrap();
    let secs = t.elapsed().as_secs_f64();
    println!("World::new  peak {:.1} MB  held {:.1} MB  {:.2} s", peak() - base, cur() - base, secs);
    println!("  ground cells built {} (held {}, {:.1} MB)", w.ground.builds.get(), w.ground.len(), w.ground.bytes() as f64 / 1e6);
    println!("  props {:.1} MB, seg grid {:.1} MB", w.props.bytes() as f64 / 1e6, w.grid.bytes() as f64 / 1e6);
    // The client takes the wire spans once at start (render/props.ts).
    let spans = w.props.take_wire_spans();
    println!("wire spans taken ({:.1} MB)  held {:.1} MB", spans.len() as f64 * 4e-6, cur() - base);
    drop(spans);
    w.release_boot();
    println!("release_boot  held {:.1} MB (ground {} cells, {:.1} MB)", cur() - base, w.ground.len(), w.ground.bytes() as f64 / 1e6);
    // The prop cells the renderer streams in around the player (230 m), one after another.
    let (mut n, mut worst, mut prims, mut insts) = (0, 0.0f64, 0, 0);
    let t = Instant::now();
    let list = w.props.cell_list();
    for c in list.chunks(3) {
        let d = (((c[0] as f32 + 0.5) * 128.0).powi(2) + ((c[1] as f32 + 0.5) * 128.0).powi(2)).sqrt() - 128.0 * 0.7;
        if d > 230.0 {
            continue;
        }
        let t1 = Instant::now();
        insts += w.prop_cell_instances(c[0], c[1]).len() / 8;
        w.build_prop_cell(c[0], c[1]);
        prims += w.prop_cell.as_ref().unwrap().prims.len();
        worst = worst.max(t1.elapsed().as_secs_f64());
        n += 1;
    }
    let secs = t.elapsed().as_secs_f64();
    println!(
        "prop cells near the start: {n} of {} built, {:.1} ms each (worst {:.1} ms), {prims} prims, {insts} instances  held {:.1} MB",
        list.len() / 3,
        secs * 1e3 / n.max(1) as f64,
        worst * 1e3,
        cur() - base
    );
    drop(w);

    // Parts, one at a time (held = what the part keeps; peak = its build peak above that start).
    let step = |name: &str, f: &mut dyn FnMut()| {
        let c0 = cur();
        reset_peak();
        let t = Instant::now();
        f();
        println!("  {name:<14} +{:7.1} MB held  peak +{:7.1} MB  {:.2} s", cur() - c0, peak() - c0, t.elapsed().as_secs_f64());
    };
    let mut map = None;
    step("parse", &mut || map = Some(data::parse(&bytes).unwrap()));
    let mut map = map.unwrap();
    subway::settle_entrances(&mut map.entrances);
    subway::Underground::settle_against_halls(&mut map);
    let mut props = None;
    step("props", &mut || props = Some(props::Props::new(&map)));
    let props = props.unwrap();
    let mut whole = None;
    step("props (whole)", &mut || whole = Some(props::Props::whole(&map)));
    drop(whole);
    let mut grid = None;
    step("seg grid", &mut || grid = Some(sim::SegGrid::with_obstacles(&map, 12.0, &props.obstacles)));
    let mut under = None;
    step("underground", &mut || under = Some(subway::Underground::new(&map)));
    std::hint::black_box((map, props, grid, under));
}
