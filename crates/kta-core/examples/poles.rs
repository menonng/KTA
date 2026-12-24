//! Utility poles and wires on the grounds that have none: public bodies, campuses, palaces, parks,
//! squares and station forecourts (`grounds` of <region>.realuse.json, docs (115)).
//! Usage: poles <tiles_dir> <region> [x0 z0 x1 z1]   exit 1 when a pole or a span is on them.
//! The box also gets a count of the poles in it. REAL=off: the map without the rule.
use kta_core::props::{K_POLE, K_SPAN};
use kta_core::realuse::{grounds_for_check, outlines, Areas};

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut names: Vec<_> = std::fs::read_dir(&a[1]).unwrap().map(|e| e.unwrap().path()).filter(|p| p.file_name().unwrap().to_string_lossy().starts_with(&format!("{}_", a[2]))).collect();
    names.sort();
    let parts: Vec<Vec<u8>> = names.iter().map(|p| std::fs::read(p).unwrap()).collect();
    let mut out = b"KTAM".to_vec();
    out.extend((parts.len() as u32).to_le_bytes());
    for p in &parts {
        out.extend((p.len() as u32).to_le_bytes());
    }
    for p in &parts {
        out.extend(p);
    }
    let mut w = kta_core::World::for_check(&out, 20261127, 0, &a[1], &a[2]).unwrap();
    let on = Areas::new(&outlines(&grounds_for_check(&a[1], &a[2])));
    let bx: Vec<f32> = a[3..].iter().filter_map(|v| v.parse().ok()).collect();
    let (mut poles, mut bad, mut spans, mut over, mut inbox) = (0, 0, 0, 0, 0);
    let mut at = Vec::new();
    for c in w.props.cell_list().chunks_exact(3) {
        for i in w.prop_cell_instances(c[0], c[1]).chunks_exact(8) {
            if i[0] == K_POLE as f32 {
                poles += 1;
                let p = [i[1], i[3]];
                if on.holds(p) {
                    bad += 1;
                    at.push(p);
                }
                if bx.len() == 4 && p[0] > bx[0] && p[0] < bx[2] && p[1] > bx[1] && p[1] < bx[3] {
                    inbox += 1;
                }
            } else if i[0] == K_SPAN as f32 {
                spans += 1;
                // (the middle of the span: its ends may stand on the edge)
                if on.holds([(i[1] + i[4]) * 0.5, (i[3] + i[6]) * 0.5]) {
                    over += 1;
                }
            }
        }
    }
    for p in at.iter().take(10) {
        println!("  pole at ({:.0}, {:.0})", p[0], p[1]);
    }
    if bx.len() == 4 {
        println!("poles in the box {inbox}");
    }
    println!("poles {poles}, on grounds without them {bad}; wire spans {spans}, over them {over}");
    if bad + over > 0 {
        std::process::exit(1);
    }
}
