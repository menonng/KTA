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
    /// How many of `ids` belong to no block any more (`append`).
    dead: usize,
    w: usize,
    h: usize,
}

impl CellGrid {
    /// A w x h grid. `each` lists the inclusive cell ranges [x0, x1, z0, z1] of every id (in id
    /// order); it is called twice (count, then fill), so it must list the same both times.
    pub fn build(w: usize, h: usize, each: &dyn Fn(&mut dyn FnMut([usize; 4], u32))) -> CellGrid {
        let bw = w.div_ceil(BLOCK).max(1);
        let bh = h.div_ceil(BLOCK).max(1);
        let mut g = CellGrid { table: vec![NONE; bw * bh], bw, offs: Vec::new(), ids: Vec::new(), dead: 0, w, h };
        // Count ids per cell (offs[base + l + 1]).
        each(&mut |r, _| {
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
        });
        // Prefix sums across the blocks in their order.
        let mut run = 0u32;
        for b in g.offs.chunks_mut(BB + 1) {
            b[0] = run;
            for j in 1..=BB {
                run += b[j];
                b[j] = run;
            }
        }
        g.ids = vec![0; run as usize];
        let mut cur: Vec<u32> = g.offs.clone();
        each(&mut |r, id| {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    let slot = (z / BLOCK) * bw + x / BLOCK;
                    let base = g.table[slot] as usize * (BB + 1);
                    let c = &mut cur[base + (z % BLOCK) * BLOCK + x % BLOCK];
                    g.ids[*c as usize] = id;
                    *c += 1;
                }
            }
        });
        g
    }

    /// `build` a part at a time: count every id's cells (`CellGridBuild::count`, in id order),
    /// then fill them (`start_fill`, `fill` in the same order), then `finish`. The same grid.
    pub fn build_parts(w: usize, h: usize) -> CellGridBuild {
        let bw = w.div_ceil(BLOCK).max(1);
        let bh = h.div_ceil(BLOCK).max(1);
        CellGridBuild { g: CellGrid { table: vec![NONE; bw * bh], bw, offs: Vec::new(), ids: Vec::new(), dead: 0, w, h }, cur: Vec::new() }
    }

    /// More ids into the grid, each after the ids its cells already hold: the same lists as from
    /// one built from both in one go (ids must be greater than those already in). `each` as in
    /// `build`: called twice. Only the blocks touched are laid out again, at the end of `ids` (a
    /// block's offsets are its own); the holes they leave are closed when they are half of it.
    pub fn append(&mut self, each: &dyn Fn(&mut dyn FnMut([usize; 4], u32))) {
        let (w, h, bw) = (self.w, self.h, self.bw);
        // Additions per cell of the blocks touched (`slot` of a block: its place in `add`).
        let mut touched: std::collections::BTreeMap<usize, Vec<u32>> = Default::default();
        each(&mut |r, _| {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    let add = touched.entry((z / BLOCK) * bw + x / BLOCK).or_insert_with(|| vec![0; BB]);
                    add[(z % BLOCK) * BLOCK + x % BLOCK] += 1;
                }
            }
        });
        for (&slot, add) in touched.iter_mut() {
            if self.table[slot] == NONE {
                self.table[slot] = (self.offs.len() / (BB + 1)) as u32;
                self.offs.resize(self.offs.len() + BB + 1, 0);
            }
            let base = self.table[slot] as usize * (BB + 1);
            self.dead += (self.offs[base + BB] - self.offs[base]) as usize;
            let mut start = self.offs[base] as usize;
            self.offs[base] = self.ids.len() as u32;
            for j in 0..BB {
                let end = self.offs[base + j + 1] as usize;
                self.ids.extend_from_within(start..end);
                start = end;
                // (from here `add` holds where the cell's additions go)
                let n = std::mem::replace(&mut add[j], self.ids.len() as u32);
                self.ids.resize(self.ids.len() + n as usize, 0);
                self.offs[base + j + 1] = self.ids.len() as u32;
            }
        }
        let ids = &mut self.ids;
        each(&mut |r, id| {
            for z in r[2]..=r[3].min(h - 1) {
                for x in r[0]..=r[1].min(w - 1) {
                    let c = &mut touched.get_mut(&((z / BLOCK) * bw + x / BLOCK)).unwrap()[(z % BLOCK) * BLOCK + x % BLOCK];
                    ids[*c as usize] = id;
                    *c += 1;
                }
            }
        });
        if self.dead * 2 > self.ids.len() {
            let old = std::mem::take(&mut self.ids);
            self.ids.reserve_exact(old.len() - self.dead);
            for b in self.offs.chunks_mut(BB + 1) {
                let at = self.ids.len() as u32;
                self.ids.extend_from_slice(&old[b[0] as usize..b[BB] as usize]);
                let from = b[0];
                for o in b.iter_mut() {
                    *o = *o - from + at;
                }
            }
            self.dead = 0;
        }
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
        for (a, b) in [(300usize, 330usize), (330, 331), (331, 520), (520, 520), (520, 700)] {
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
