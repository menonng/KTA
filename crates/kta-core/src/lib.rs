//! KTA game core: platform-independent world state, procedural meshes and
//! simulation. Compiled to WASM for the web client and tested natively.

pub mod data;
pub mod geom;
pub mod kerb;
pub mod mesh;
pub mod props;
pub mod sim;
pub mod subway;

use data::MapData;
use mesh::{MeshBuf, RoadBuf};
use props::Props;
use sim::{Crowd, Player, SegGrid};

pub struct World {
    pub map: MapData,
    pub chunks: Vec<MeshBuf>,
    pub roads: RoadBuf,
    /// Walking-surface heights (raised pavements, kerb ramps).
    pub ground: kerb::Ground,
    /// Ground height under each pedestrian (same order as the crowd).
    pub ped_y: Vec<f32>,
    pub grid: SegGrid,
    pub player: Player,
    pub crowd: Crowd,
    pub props: Props,
    /// Ground contact-shadow strips: positions, alpha, indices.
    pub skirt: (Vec<f32>, Vec<u8>, Vec<u32>),
    /// Night light-spill strips in front of shop walls.
    pub spill: (Vec<f32>, Vec<u8>, Vec<u32>),
    /// Subway station spaces under the street.
    pub under: subway::Underground,
    /// The player is below street level (walks the station's spaces and walls).
    pub underground: bool,
    /// Street stairs lead down only once the station is drawn (renderer opts in).
    pub under_enabled: bool,
}

impl World {
    pub fn new(bytes: &[u8], seed: u32, crowd: usize) -> Result<World, data::ParseError> {
        let map = data::parse(bytes)?;
        let chunks = mesh::build_chunks(&map, 96.0);
        let crowd = Crowd::new(&map, crowd, seed);
        let mut props = Props::new(&map);
        let (roads, mut ground) = mesh::build_roads(&map, &props.crosswalks);
        ground.add_platforms(&props.platforms);
        props.finish(&map, &ground);
        let grid = SegGrid::with_obstacles(&map, 12.0, &props.obstacles);
        let skirt = props::ao_skirts(&map);
        let spill = props::light_spill(&map);
        let ped_y = vec![0.0; crowd.len()];
        let under = subway::Underground::new(&map);
        Ok(World { map, chunks, roads, ground, ped_y, grid, player: Player::default(), crowd, props, skirt, spill, under, underground: false, under_enabled: false })
    }

    /// Release generated mesh buffers once the renderer has uploaded them.
    pub fn free_meshes(&mut self) {
        self.chunks = Vec::new();
        self.roads = RoadBuf::default();
        self.skirt = (Vec::new(), Vec::new(), Vec::new());
        self.spill = (Vec::new(), Vec::new(), Vec::new());
    }

    pub fn spawn(&mut self, x: f32, z: f32) {
        self.underground = false;
        self.player.state[1] = self.ground.height([x, z]);
        self.player.state[0] = x;
        self.player.state[2] = z;
        let mut p = [x, z];
        self.grid.resolve(&mut p, 0.32);
        self.player.state[0] = p[0];
        self.player.state[2] = p[1];
    }

    /// Fraction of the way from the camera target to the desired camera
    /// position that is free of walls (1 = unobstructed).
    pub fn camera_clear(&self, target: [f32; 3], cam: [f32; 3]) -> f32 {
        if self.underground {
            self.under.grid(self.player.state[1]).raycast(target, cam)
        } else {
            self.grid.raycast(target, cam)
        }
    }

    pub fn step(&mut self, dt: f32, bits: u32, fwd: [f32; 2]) {
        // Fixed sub-steps keep collision stable at low frame rates.
        let mut left = dt.min(0.25);
        while left > 1e-5 {
            let h = left.min(1.0 / 30.0);
            if self.underground {
                let prev = [self.player.state[0], self.player.state[2]];
                let y = self.player.state[1];
                self.player.step(self.under.grid(y), h, bits, fwd);
                let p = [self.player.state[0], self.player.state[2]];
                match self.under.floor(p, y) {
                    Some(f) => self.player.state[1] = f,
                    None if y > -0.45 => {
                        // Out of the open end of a street stair: back on the street.
                        self.underground = false;
                        let mut q = p;
                        self.grid.resolve(&mut q, 0.32);
                        self.player.state[0] = q[0];
                        self.player.state[2] = q[1];
                    }
                    None => {
                        self.player.state[0] = prev[0];
                        self.player.state[2] = prev[1];
                    }
                }
            } else {
                self.player.step(&self.grid, h, bits, fwd);
                if let Some(f) = self.under.stair_entry([self.player.state[0], self.player.state[2]]).filter(|_| self.under_enabled) {
                    if f > -0.5 {
                        self.underground = true;
                    }
                }
            }
            left -= h;
        }
        self.crowd.step(dt.min(0.25), Some([self.player.state[0], self.player.state[2]]));
        // Feet follow kerbs and ramps; ease so a kerb step reads as a step, not a pop.
        let k = 1.0 - (-dt.min(0.25) * 18.0).exp();
        if !self.underground {
            let gy = self.ground.height([self.player.state[0], self.player.state[2]]);
            self.player.state[1] += (gy - self.player.state[1]) * k;
        }
        let st = &self.crowd.out;
        self.ped_y.resize(st.len() / 4, 0.0);
        for (i, y) in self.ped_y.iter_mut().enumerate() {
            let gy = self.ground.height([st[i * 4], st[i * 4 + 1]]);
            *y += (gy - *y) * k;
        }
    }
}
