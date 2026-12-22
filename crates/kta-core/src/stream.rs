//! Streaming cells: the ground-level layers (carriageways and pavements, wall contact shadows,
//! night light spill) and the walking-surface heights are built per square cell on demand
//! instead of once for the whole map, so what is in memory follows the player and not the map's
//! extent (docs/implementation-plan.md 3.4.4).
//!
//! A cell is built from the map data inside it plus a margin (anything that can reach into it:
//! a pavement is at most a road's half width plus its pavement width from the centreline, and a
//! junction cut comes from another road just as wide). Triangles are kept by centroid, so two
//! neighbouring cells never draw the same triangle, and every road keeps its map index for its
//! height offset, so the surfaces of neighbouring cells meet exactly.

use crate::data::MapData;
use crate::geom::{FastMap, P2};
use crate::kerb::{Bin8, Ground};
use crate::mesh::RoadBuf;
use std::cell::{Cell, RefCell};
use std::collections::HashMap;

/// Cell size (m): four 128 m prop cells a side.
pub const CELL: f32 = 512.0;
/// Data within this distance of a cell is part of its build.
pub const MARGIN: f32 = 64.0;

pub type Key = (i32, i32);

pub fn cell_of(p: P2) -> Key {
    ((p[0] / CELL).floor() as i32, (p[1] / CELL).floor() as i32)
}

fn cells_in(lo: P2, hi: P2) -> impl Iterator<Item = Key> {
    let (x0, z0) = cell_of(lo);
    let (x1, z1) = cell_of(hi);
    (z0..=z1).flat_map(move |z| (x0..=x1).map(move |x| (x, z)))
}

/// Which roads and buildings each cell's build needs.
#[derive(Default)]
pub struct CellIndex {
    /// Roads with a segment within MARGIN (plus the road's half width) of the cell.
    pub roads: HashMap<Key, Vec<u32>>,
    /// Buildings by the cell of their first corner (each in exactly one cell).
    pub buildings: HashMap<Key, Vec<u32>>,
}

impl CellIndex {
    pub fn new(m: &MapData) -> CellIndex {
        let mut ix = CellIndex::default();
        for (i, r) in m.roads.iter().enumerate() {
            let pad = r.width * 0.5 + MARGIN;
            let mut last: Option<Key> = None;
            for s in r.pts.windows(2) {
                let lo = [s[0][0].min(s[1][0]) - pad, s[0][1].min(s[1][1]) - pad];
                let hi = [s[0][0].max(s[1][0]) + pad, s[0][1].max(s[1][1]) + pad];
                for k in cells_in(lo, hi) {
                    let v = ix.roads.entry(k).or_default();
                    if last != Some(k) && v.last() != Some(&(i as u32)) {
                        v.push(i as u32);
                    }
                    last = Some(k);
                }
            }
        }
        for (i, b) in m.buildings.iter().enumerate() {
            if let Some(p) = b.pts.first() {
                ix.buildings.entry(cell_of(*p)).or_default().push(i as u32);
            }
        }
        ix
    }

    /// Cells with something to draw on the ground (sorted).
    pub fn list(&self) -> Vec<Key> {
        let mut v: Vec<Key> = self.roads.keys().chain(self.buildings.keys()).copied().collect();
        v.sort();
        v.dedup();
        v
    }
}

fn bounds(k: Key) -> (P2, P2) {
    let lo = [k.0 as f32 * CELL, k.1 as f32 * CELL];
    (lo, [lo[0] + CELL, lo[1] + CELL])
}

fn near(p: P2, lo: P2, hi: P2, m: f32) -> bool {
    p[0] >= lo[0] - m && p[0] <= hi[0] + m && p[1] >= lo[1] - m && p[1] <= hi[1] + m
}

/// Carriageways and pavements of cell `k` (triangles whose centroid lies in the cell) and the
/// walking surface over the cell and its margin.
pub fn road_cell(m: &MapData, ix: &CellIndex, crosswalks: &[f32], platforms: &[([P2; 4], f32)], k: Key, mesh: bool) -> (RoadBuf, Ground) {
    let (lo, hi) = bounds(k);
    let empty = Vec::new();
    let ids = ix.roads.get(&k).unwrap_or(&empty);
    let mut rb = RoadBuf::default();
    if mesh {
        for &i in ids {
            crate::mesh::road_ribbon(&mut rb, m, i as usize, Some(ids));
        }
    }
    let cw: Vec<f32> = crosswalks.chunks(5).filter(|c| near([c[0], c[1]], lo, hi, MARGIN)).flatten().copied().collect();
    let mut g = crate::kerb::build_some(m, ids, &cw, if mesh { Some(&mut rb) } else { None }, Some((lo, hi)), None);
    surface(&mut g, platforms, lo, hi);
    if mesh {
        keep_in(&mut rb, lo, hi);
    } else {
        rb = RoadBuf::default();
    }
    (rb, g)
}

/// The platforms of cell [lo, hi] onto its pavements, and the surface done.
fn surface(g: &mut Ground, platforms: &[([P2; 4], f32)], lo: P2, hi: P2) {
    let pl: Vec<([P2; 4], f32)> = platforms.iter().filter(|(q, _)| q.iter().any(|p| near(*p, lo, hi, MARGIN))).cloned().collect();
    g.add_platforms(&pl);
    // Only heights inside the cell are asked of it (GroundCache): keep what lies there.
    g.freeze(lo, hi);
}

/// Walking-surface heights at spots known beforehand, in a sweep over the map in cell order: the
/// props ask a few thousand heights at the crossings of the whole map, a few bins of each cell,
/// and building every cell's whole surface for them was a quarter of the boot. Each cell is built
/// here in the bins of its spots alone (the same heights there as `road_cell` gives), and kept
/// until the sweep is two columns on (what stands at a crossing by a cell's edge asks next door).
#[derive(Default)]
pub struct SpotHeights {
    want: FastMap<Key, Bin8>,
    held: RefCell<FastMap<Key, Ground>>,
}

impl SpotHeights {
    /// Heights may be asked in the box [lo, hi].
    pub fn add(&mut self, lo: P2, hi: P2) {
        for k in cells_in(lo, hi) {
            self.want
                .entry(k)
                .or_insert_with(|| {
                    let (a, b) = bounds(k);
                    Bin8::none(a, b)
                })
                .add(lo, hi);
        }
    }

    /// Height at p; None where p is no spot asked for beforehand.
    pub fn height(&self, p: P2, m: &MapData, ix: &CellIndex, crosswalks: &[f32], platforms: &[([P2; 4], f32)]) -> Option<f32> {
        let k = cell_of(p);
        let want = self.want.get(&k)?;
        if !want.has(p) {
            return None;
        }
        let mut held = self.held.borrow_mut();
        if !held.contains_key(&k) {
            let (lo, hi) = bounds(k);
            let ids = ix.roads.get(&k).map_or(&[][..], |v| v);
            let cw: Vec<f32> = crosswalks.chunks(5).filter(|c| near([c[0], c[1]], lo, hi, MARGIN)).flatten().copied().collect();
            let mut g = crate::kerb::build_some(m, ids, &cw, None, Some((lo, hi)), Some(want));
            surface(&mut g, platforms, lo, hi);
            held.retain(|h, _| h.0 + 1 >= k.0);
            held.insert(k, g);
        }
        held.get(&k).map(|g| g.height(p))
    }
}

/// Drop the triangles whose centroid is outside [lo, hi) and the vertices left unused.
fn keep_in(rb: &mut RoadBuf, lo: P2, hi: P2) {
    let nv = rb.pos.len() / 3;
    let mut remap = vec![u32::MAX; nv];
    let mut idx = Vec::with_capacity(rb.idx.len());
    let (mut pos, mut attr, mut nrm) = (Vec::with_capacity(rb.pos.len()), Vec::with_capacity(rb.attr.len()), Vec::with_capacity(rb.nrm.len()));
    for t in rb.idx.chunks_exact(3) {
        let c = [
            (rb.pos[t[0] as usize * 3] + rb.pos[t[1] as usize * 3] + rb.pos[t[2] as usize * 3]) / 3.0,
            (rb.pos[t[0] as usize * 3 + 2] + rb.pos[t[1] as usize * 3 + 2] + rb.pos[t[2] as usize * 3 + 2]) / 3.0,
        ];
        if c[0] < lo[0] || c[0] >= hi[0] || c[1] < lo[1] || c[1] >= hi[1] {
            continue;
        }
        for &v in t {
            let v = v as usize;
            if remap[v] == u32::MAX {
                remap[v] = (pos.len() / 3) as u32;
                pos.extend_from_slice(&rb.pos[v * 3..v * 3 + 3]);
                attr.extend_from_slice(&rb.attr[v * 4..v * 4 + 4]);
                nrm.extend_from_slice(&rb.nrm[v * 3..v * 3 + 3]);
            }
            idx.push(remap[v]);
        }
    }
    *rb = RoadBuf { pos, attr, nrm, idx };
}

/// Contact-shadow strips (`spill` false) or night light spill (`spill` true) of the buildings
/// that belong to cell `k`: positions, alpha, indices (see props::ao_skirts / light_spill).
pub fn strip_cell(m: &MapData, ix: &CellIndex, k: Key, spill: bool) -> (Vec<f32>, Vec<u8>, Vec<u32>) {
    let mut sub = MapData::default();
    if let Some(ids) = ix.buildings.get(&k) {
        sub.buildings = ids.iter().map(|&i| m.buildings[i as usize].clone()).collect();
    }
    if spill {
        crate::props::light_spill(&sub)
    } else {
        crate::props::ao_skirts(&sub)
    }
}

/// Walking-surface heights, built a cell at a time when first asked and dropped again when the
/// player is far away. While `boot` is set the game asks for heights all over the map (it sets
/// up props, facilities and landmarks in a sweep over the map): no player to keep cells around
/// then, so the least recently used cells go once the cells held pass `boot_bytes`.
pub struct GroundCache {
    /// Per cell: the surface, when it was last used, its bytes.
    cells: RefCell<HashMap<Key, (Ground, u32, usize)>>,
    tick: Cell<u32>,
    held: Cell<usize>,
    pub boot: Cell<bool>,
    /// Bytes of cells held at most while booting (BOOT_BYTES).
    pub boot_bytes: Cell<usize>,
    /// Cells built so far (statistics).
    pub builds: Cell<u32>,
}

impl Default for GroundCache {
    fn default() -> Self {
        GroundCache {
            cells: RefCell::new(HashMap::new()),
            tick: Cell::new(0),
            held: Cell::new(0),
            boot: Cell::new(true),
            boot_bytes: Cell::new(BOOT_BYTES),
            builds: Cell::new(0),
        }
    }
}

/// Cells held at most while booting, in bytes (a cell is about 0.3 MB on the Seoul maps: about
/// 80 cells, all of the 20 km² map): the WASM memory grows to the boot peak and never shrinks, so
/// the peak is what counts.
pub const BOOT_BYTES: usize = 24 << 20;

impl GroundCache {
    /// While booting, drop the least recently used cells until `more` bytes fit the budget.
    fn make_room(&self, more: usize) {
        if !self.boot.get() {
            return;
        }
        let mut c = self.cells.borrow_mut();
        while !c.is_empty() && self.held.get() + more > self.boot_bytes.get() {
            let Some(k) = c.iter().min_by_key(|(_, v)| v.1).map(|(k, _)| *k) else { break };
            let (_, _, b) = c.remove(&k).unwrap();
            self.held.set(self.held.get() - b);
        }
    }

    fn insert(&self, k: Key, g: Ground, t: u32) {
        let b = g.bytes();
        self.make_room(b);
        if let Some(old) = self.cells.borrow_mut().insert(k, (g, t, b)) {
            self.held.set(self.held.get() - old.2);
        }
        self.held.set(self.held.get() + b);
    }

    pub fn height(&self, p: P2, build: impl FnOnce(Key) -> Ground) -> f32 {
        let k = cell_of(p);
        let t = self.tick.get().wrapping_add(1);
        self.tick.set(t);
        if let Some((g, used, _)) = self.cells.borrow_mut().get_mut(&k) {
            *used = t;
            return g.height(p);
        }
        let g = build(k);
        self.builds.set(self.builds.get() + 1);
        let h = g.height(p);
        self.insert(k, g, t);
        h
    }

    /// Height at p if its cell is already held (nothing is built).
    pub fn peek(&self, p: P2) -> Option<f32> {
        let t = self.tick.get();
        let mut c = self.cells.borrow_mut();
        let (g, used, _) = c.get_mut(&cell_of(p))?;
        *used = t;
        Some(g.height(p))
    }

    /// A cell built elsewhere (with its road mesh) goes into the cache.
    pub fn offer(&self, k: Key, g: Ground) {
        if !self.contains(k) {
            self.insert(k, g, self.tick.get());
        }
    }

    pub fn contains(&self, k: Key) -> bool {
        self.cells.borrow().contains_key(&k)
    }

    /// Keep the cells within `r` of p (while booting the LRU bound applies instead).
    pub fn trim(&self, p: P2, r: f32) {
        if self.boot.get() {
            return;
        }
        let mut held = self.held.get();
        self.cells.borrow_mut().retain(|k, v| {
            let (lo, hi) = bounds(*k);
            let dx = (lo[0] - p[0]).max(p[0] - hi[0]).max(0.0);
            let dz = (lo[1] - p[1]).max(p[1] - hi[1]).max(0.0);
            let keep = dx * dx + dz * dz < r * r;
            if !keep {
                held -= v.2;
            }
            keep
        });
        self.held.set(held);
    }

    pub fn len(&self) -> usize {
        self.cells.borrow().len()
    }

    pub fn is_empty(&self) -> bool {
        self.len() == 0
    }

    /// Approximate bytes held.
    pub fn bytes(&self) -> usize {
        self.held.get()
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::{road, Road};

    fn grid_map() -> MapData {
        let mut roads = Vec::new();
        for i in -3..=3 {
            let c = i as f32 * 300.0 + 37.0;
            roads.push(Road { pts: vec![[-1200.0, c], [1200.0, c]], kind: road::PRIMARY, width: 16.0, name: 0 });
            roads.push(Road { pts: vec![[c, -1200.0], [c, 1200.0]], kind: road::SECONDARY, width: 12.0, name: 0 });
        }
        MapData { roads, names: vec![String::new()], ..Default::default() }
    }

    #[test]
    fn cells_match_the_whole_map_build() {
        let m = grid_map();
        let ix = CellIndex::new(&m);
        let mut whole = RoadBuf::default();
        for i in 0..m.roads.len() {
            crate::mesh::road_ribbon(&mut whole, &m, i, None);
        }
        let g = crate::kerb::build(&m, &[], &mut whole);
        let mut tris = 0;
        for k in ix.list() {
            let (rb, gc) = road_cell(&m, &ix, &[], &[], k, true);
            tris += rb.idx.len() / 3;
            // Heights inside the cell agree with the whole-map surface.
            let (lo, _) = bounds(k);
            for j in 0..40 {
                let p = [lo[0] + 13.0 + j as f32 * 12.1, lo[1] + 7.0 + j as f32 * 11.3];
                assert!((gc.height(p) - g.height(p)).abs() < 1e-4, "height differs at {:?}", p);
            }
        }
        assert_eq!(tris, whole.idx.len() / 3);
    }
}
