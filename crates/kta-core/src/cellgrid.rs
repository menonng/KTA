//! A uniform grid of id lists over a map's bounding box, stored sparsely: the box is cut into
//! blocks of BLOCK x BLOCK cells and only blocks that hold something keep their cells (one offset
//! per cell into one shared id array). A dense grid of `Vec`s over a 100 km² map spent most of its
//! memory on the empty cells and on the per-cell vector headers (docs/implementation-plan.md
//! 3.4.4 ⑤-2); this keeps 4 bytes per id plus about 1 KB per occupied block.
//!
//! Cell coordinates are the same as a dense grid's (from `min`, clamped to w x h), and a cell's ids
//! keep the order they were added in, so queries visit candidates in exactly the dense order.

/// Cells per block side.
pub const BLOCK: usize = 16;
const BB: usize = BLOCK * BLOCK;
const NONE: u32 = u32::MAX;

#[derive(Default, Clone)]
pub struct CellGrid {
    /// Block of each block slot (index into the block list), NONE where empty.
    table: Vec<u32>,
    bw: usize,
    /// Per occupied block, BB + 1 offsets into `ids`.
    offs: Vec<u32>,
    ids: Vec<u32>,
    w: usize,
    h: usize,
}

impl CellGrid {
    /// A w x h grid. `each` lists the inclusive cell ranges [x0, x1, z0, z1] of every id (in id
    /// order). It is called once and the ranges noted for the second pass (count, then fill):
    /// working them out from the shapes costs more than the filing.
    pub fn build(w: usize, h: usize, each: &dyn Fn(&mut dyn FnMut([usize; 4], u32))) -> CellGrid {
        if w > 1 << 12 || h > 1 << 12 {
            let mut b = CellGrid::build_parts(w, h);
            each(&mut |r, _| b.count(r));
            b.start_fill();
            each(&mut |r, id| b.fill(r, id));
            return b.finish();
        }
        let bw = w.div_ceil(BLOCK).max(1);
        let bh = h.div_ceil(BLOCK).max(1);
        let mut g = CellGrid { table: vec![NONE; bw * bh], bw, offs: Vec::new(), ids: Vec::new(), w, h };
        // The ranges as filed (clipped to the grid), four bytes each: x0 and z0 in 12 bits, how far
        // they go on in 4 each, for the id after the one before. The few that do not fit that are
        // LONG, their range and id in `long`. In chunks, so a long list is never doubled.
        const CHUNK: usize = 1 << 15;
        const LONG: u32 = u32::MAX;
        let mut runs: Vec<Vec<u32>> = Vec::new();
        let mut long: Vec<([usize; 4], u32)> = Vec::new();
        let mut next = 0u32;
        // Count ids per cell (offs[base + l + 1]).
        each(&mut |r, id| {
            let r = [r[0], r[1].min(w - 1), r[2], r[3].min(h - 1)];
            if r[0] > r[1] || r[2] > r[3] {
                return;
            }
            if runs.last().map_or(true, |v| v.len() == CHUNK) {
                // (small grids are built by the hundred: their list grows from nothing)
                runs.push(Vec::with_capacity(if runs.is_empty() { 0 } else { CHUNK }));
            }
            let (dx, dz) = (r[1] - r[0], r[3] - r[2]);
            let fits = id == next && dx < 15 && dz < 16;
            if !fits {
                long.push((r, id));
            }
            runs.last_mut().unwrap().push(if fits { (r[0] | r[2] << 12 | dx << 24 | dz << 28) as u32 } else { LONG });
            next = id.wrapping_add(1);
            for z in r[2]..=r[3] {
                for x in r[0]..=r[1] {
                    let slot = (z / BLOCK) * bw + x / BLOCK;
                    if g.table[slot] == NONE {
                        g.table[slot] = (g.offs.len() / (BB + 1)) as u32;
                        g.offs.resize(g.offs.len() + BB + 1, 0);
                    }
                    let base = g.table[slot] as usize * (BB + 1);
                    g.offs[base + (z % BLOCK) * BLOCK + x % BLOCK + 1] += 1;
                }
            }
        });
        g.offs.shrink_to_fit();
        // Where each cell starts, one place up: filling moves offs[j + 1] from the start of cell j
        // to its end, which is what it is to hold.
        let mut run = 0u32;
        for b in g.offs.chunks_mut(BB + 1) {
            b[0] = run;
            for o in &mut b[1..] {
                let n = std::mem::replace(o, run);
                run += n;
            }
        }
        g.ids = vec![0; run as usize];
        let mut long = long.into_iter();
        let mut next = 0u32;
        for v in runs {
            for q in v {
                let (r, id) = if q == LONG {
                    long.next().unwrap()
                } else {
                    let q = q as usize;
                    let (x0, z0) = (q & 0xfff, q >> 12 & 0xfff);
                    ([x0, x0 + (q >> 24 & 15), z0, z0 + (q >> 28 & 15)], next)
                };
                next = id.wrapping_add(1);
                for z in r[2]..=r[3] {
                    for x in r[0]..=r[1] {
                        let slot = (z / BLOCK) * bw + x / BLOCK;
                        let base = g.table[slot] as usize * (BB + 1);
                        let c = &mut g.offs[base + (z % BLOCK) * BLOCK + x % BLOCK + 1];
                        g.ids[*c as usize] = id;
                        *c += 1;
                    }
                }
            }
        }
        g
    }

    /// `build` a part at a time: count every id's cells (`CellGridBuild::count`, in id order),
    /// then fill them (`start_fill`, `fill` in the same order), then `finish`. The same grid.
    pub fn build_parts(w: usize, h: usize) -> CellGridBuild {
        let bw = w.div_ceil(BLOCK).max(1);
        let bh = h.div_ceil(BLOCK).max(1);
        CellGridBuild { g: CellGrid { table: vec![NONE; bw * bh], bw, offs: Vec::new(), ids: Vec::new(), w, h }, cur: Vec::new() }
    }

    /// More ids into the grid, each after the ids its cells already hold: the same grid as one
    /// built from both lists in one go (ids must be greater than those already in). `each` as in
    /// `build`: called twice. One pass over the id list instead of counting every id again (the
    /// whole map's walls for a few added boxes).
    pub fn append(&mut self, each: &dyn Fn(&mut dyn FnMut([usize; 4], u32))) {
        let (w, h, bw) = (self.w, self.h, self.bw);
        let old_blocks = self.offs.len() / (BB + 1);
        // Additions per cell, in the shape of `offs` (cell j of a block at base + j + 1).
        let mut add: Vec<u32> = vec![0; self.offs.len()];
        let table = &mut self.table;
        each(&mut |r, _| {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    let slot = (z / BLOCK) * bw + x / BLOCK;
                    if table[slot] == NONE {
                        table[slot] = (add.len() / (BB + 1)) as u32;
                        add.resize(add.len() + BB + 1, 0);
                    }
                    let base = table[slot] as usize * (BB + 1);
                    add[base + (z % BLOCK) * BLOCK + x % BLOCK + 1] += 1;
                }
            }
        });
        let added: usize = add.iter().map(|&c| c as usize).sum();
        if added == 0 {
            return;
        }
        let old_offs = std::mem::take(&mut self.offs);
        let old_ids = std::mem::take(&mut self.ids);
        let mut offs = vec![0u32; add.len()];
        let mut ids = vec![0u32; old_ids.len() + added];
        // Where each cell's additions go (after its old ids).
        let mut cur = vec![0u32; add.len()];
        let mut run = 0u32;
        for b in 0..add.len() / (BB + 1) {
            let base = b * (BB + 1);
            offs[base] = run;
            for j in 0..BB {
                if b < old_blocks {
                    let (o0, o1) = (old_offs[base + j] as usize, old_offs[base + j + 1] as usize);
                    if o1 > o0 {
                        ids[run as usize..run as usize + (o1 - o0)].copy_from_slice(&old_ids[o0..o1]);
                        run += (o1 - o0) as u32;
                    }
                }
                cur[base + j] = run;
                run += add[base + j + 1];
                offs[base + j + 1] = run;
            }
        }
        let table = &self.table;
        each(&mut |r, id| {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    let base = table[(z / BLOCK) * bw + x / BLOCK] as usize * (BB + 1);
                    let c = &mut cur[base + (z % BLOCK) * BLOCK + x % BLOCK];
                    ids[*c as usize] = id;
                    *c += 1;
                }
            }
        });
        self.offs = offs;
        self.ids = ids;
    }

    /// Ids in cell (x, z), in the order they were added (empty outside the grid).
    #[inline]
    pub fn get(&self, x: i64, z: i64) -> &[u32] {
        if x < 0 || z < 0 || x >= self.w as i64 || z >= self.h as i64 {
            return &[];
        }
        let (x, z) = (x as usize, z as usize);
        let b = self.table[(z / BLOCK) * self.bw + x / BLOCK];
        if b == NONE {
            return &[];
        }
        let o = b as usize * (BB + 1) + (z % BLOCK) * BLOCK + x % BLOCK;
        &self.ids[self.offs[o] as usize..self.offs[o + 1] as usize]
    }

    /// Approximate bytes held.
    pub fn bytes(&self) -> usize {
        (self.table.len() + self.offs.len() + self.ids.len()) * 4
    }

    /// Occupied blocks.
    pub fn blocks(&self) -> usize {
        self.offs.len() / (BB + 1)
    }
}

/// A `CellGrid` being built a part at a time (`CellGrid::build_parts`).
pub struct CellGridBuild {
    g: CellGrid,
    /// Fill position per cell (after `start_fill`).
    cur: Vec<u32>,
}

impl CellGridBuild {
    /// Count one id over cells r = [x0, x1, z0, z1] (as `build`'s first pass).
    pub fn count(&mut self, r: [usize; 4]) {
        let g = &mut self.g;
        let (w, h, bw) = (g.w, g.h, g.bw);
        for z in r[2]..=r[3].min(h - 1) {
            for x in r[0]..=r[1].min(w - 1) {
                let slot = (z / BLOCK) * bw + x / BLOCK;
                if g.table[slot] == NONE {
                    g.table[slot] = (g.offs.len() / (BB + 1)) as u32;
                    g.offs.resize(g.offs.len() + BB + 1, 0);
                }
                let base = g.table[slot] as usize * (BB + 1);
                g.offs[base + (z % BLOCK) * BLOCK + x % BLOCK + 1] += 1;
            }
        }
    }

    /// Every id counted: make room for them.
    pub fn start_fill(&mut self) {
        let g = &mut self.g;
        let mut run = 0u32;
        for b in g.offs.chunks_mut(BB + 1) {
            b[0] = run;
            for j in 1..=BB {
                run += b[j];
                b[j] = run;
            }
        }
        g.ids = vec![0; run as usize];
        self.cur = g.offs.clone();
    }

    /// Put id over cells r (as `build`'s second pass, in the order counted).
    pub fn fill(&mut self, r: [usize; 4], id: u32) {
        let g = &mut self.g;
        let (w, h, bw) = (g.w, g.h, g.bw);
        for z in r[2]..=r[3].min(h - 1) {
            for x in r[0]..=r[1].min(w - 1) {
                let slot = (z / BLOCK) * bw + x / BLOCK;
                let base = g.table[slot] as usize * (BB + 1);
                let c = &mut self.cur[base + (z % BLOCK) * BLOCK + x % BLOCK];
                g.ids[*c as usize] = id;
                *c += 1;
            }
        }
    }

    pub fn finish(self) -> CellGrid {
        self.g
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn same_lists_as_a_dense_grid() {
        let (w, h) = (53usize, 37usize);
        // Boxes scattered over part of the grid (a third of it stays empty).
        let boxes: Vec<[usize; 4]> = (0..400u32)
            .map(|i| {
                let x = (i * 7919 % 31) as usize;
                let z = (i * 104729 % 37) as usize;
                [x, x + (i % 3) as usize, z, z + (i % 4) as usize]
            })
            .collect();
        let mut dense = vec![Vec::new(); w * h];
        for (i, r) in boxes.iter().enumerate() {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    dense[z * w + x].push(i as u32);
                }
            }
        }
        let g = CellGrid::build(w, h, &|f| {
            for (i, r) in boxes.iter().enumerate() {
                f(*r, i as u32);
            }
        });
        for z in -2..h as i64 + 2 {
            for x in -2..w as i64 + 2 {
                let want: &[u32] = if x < 0 || z < 0 || x >= w as i64 || z >= h as i64 { &[] } else { &dense[z as usize * w + x as usize] };
                assert_eq!(g.get(x, z), want, "cell {x} {z}");
            }
        }
        assert!(g.blocks() < g.table.len());
    }

    #[test]
    fn appended_ids_give_the_grid_built_in_one_go() {
        let (w, h) = (90usize, 70usize);
        let boxes: Vec<[usize; 4]> = (0..700u32)
            .map(|i| {
                // the first lot stays in one corner, so the rest opens new blocks
                let (sx, sz) = if i < 300 { (29, 23) } else { (89, 69) };
                let x = (i * 7919 % sx) as usize;
                let z = (i * 104729 % sz) as usize;
                [x, x + (i % 3) as usize, z, z + (i % 5) as usize]
            })
            .collect();
        let whole = CellGrid::build(w, h, &|f| {
            for (i, r) in boxes.iter().enumerate() {
                f(*r, i as u32);
            }
        });
        let mut g = CellGrid::build(w, h, &|f| {
            for (i, r) in boxes[..300].iter().enumerate() {
                f(*r, i as u32);
            }
        });
        // in two lots, and one empty
        for (a, b) in [(300usize, 520usize), (520, 520), (520, 700)] {
            g.append(&|f| {
                for (i, r) in boxes[a..b].iter().enumerate() {
                    f(*r, (a + i) as u32);
                }
            });
        }
        for z in -1..h as i64 + 1 {
            for x in -1..w as i64 + 1 {
                assert_eq!(g.get(x, z), whole.get(x, z), "cell {x} {z}");
            }
        }
        assert_eq!(g.blocks(), whole.blocks());
    }
}
