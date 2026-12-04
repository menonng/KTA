//! Heap used by each step of World::new for a map file (cargo run --release --example memprof -- map.bin).
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering};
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
}
#[global_allocator]
static A: Count = Count;
fn mb() -> String { format!("{:.1} MB (peak {:.1})", CUR.load(Ordering::Relaxed) as f64 / 1e6, PEAK.load(Ordering::Relaxed) as f64 / 1e6) }
fn main() {
    use kta_core::*;
    let bytes = std::fs::read(std::env::args().nth(1).unwrap()).unwrap();
    println!("file {}", mb());
    let map = data::parse(&bytes).unwrap();
    println!("parse {}", mb());
    let chunks = mesh::build_chunks(&map, 96.0);
    println!("chunks {} verts {}", mb(), chunks.iter().map(|c| c.pos.len() / 3).sum::<usize>());
    let crowd = sim::Crowd::new(&map, 160, 1);
    println!("crowd {}", mb());
    let props = props::Props::new(&map);
    println!("props {}", mb());
    let (roads, ground) = mesh::build_roads(&map, &props.crosswalks);
    println!("roads {} verts {} tris {}", mb(), roads.pos.len() / 3, roads.idx.len() / 3);
    let grid = sim::SegGrid::with_obstacles(&map, 12.0, &props.obstacles);
    println!("grid {}", mb());
    let skirt = props::ao_skirts(&map);
    let spill = props::light_spill(&map);
    println!("skirt+spill {}", mb());
    let under = subway::Underground::new(&map);
    println!("under {}", mb());
    std::hint::black_box((chunks, crowd, props, roads, ground, grid, skirt, spill, under));
}
