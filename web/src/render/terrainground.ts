// The open ground under everything when the land is not flat (render/terrain.ts): the one big
// plane of 50 m cells would cut through the hills between its vertices, so the ground is laid in
// 1 km tiles that share three grids, 8 m near the camera, 16 m further and 64 m in the distance
// (one geometry each, placed by the tile's position). The bend lifts each vertex by T, so a tile follows the land.

import * as THREE from 'three';

const TILE = 1024;
/** Grid spacing (m) by the distance from the camera to the tile's edge (m). */
const LODS: [number, number][] = [
  [8, 250],
  [16, 900],
  [64, Infinity],
];

export class GroundTiles {
  readonly group = new THREE.Group();
  private readonly grids: THREE.BufferGeometry[];
  private readonly tiles: { m: THREE.Mesh; x: number; z: number; lod: number }[] = [];

  /** Tiles over [x0, x1] x [z0, z1] (rounded out to whole tiles), `y` the plane's height. */
  constructor(mat: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number) {
    const grid = (n: number) => {
      const g = new THREE.PlaneGeometry(TILE, TILE, n, n).rotateX(-Math.PI / 2);
      g.computeBoundingSphere();
      g.userData.noSplit = true;
      return g;
    };
    this.grids = LODS.map(([s]) => grid(TILE / s));
    const i0 = Math.floor(x0 / TILE), i1 = Math.ceil(x1 / TILE), j0 = Math.floor(z0 / TILE), j1 = Math.ceil(z1 / TILE);
    for (let j = j0; j < j1; j++)
      for (let i = i0; i < i1; i++) {
        const m = new THREE.Mesh(this.grids[LODS.length - 1], mat);
        m.position.set((i + 0.5) * TILE, y, (j + 0.5) * TILE);
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        m.userData.noSplit = true;
        this.group.add(m);
        this.tiles.push({ m, x: m.position.x, z: m.position.z, lod: LODS.length - 1 });
      }
    this.group.matrixAutoUpdate = false;
  }

  /** Fine grids round (x, z), coarser ones beyond (a little hysteresis). */
  update(x: number, z: number) {
    for (const t of this.tiles) {
      const d = Math.hypot(Math.max(Math.abs(t.x - x) - TILE / 2, 0), Math.max(Math.abs(t.z - z) - TILE / 2, 0));
      let want = LODS.findIndex(([, r]) => d < r);
      if (want > t.lod && d < LODS[t.lod][1] + 60) want = t.lod;
      if (want !== t.lod) {
        t.lod = want;
        t.m.geometry = this.grids[want];
      }
    }
  }

  get count() {
    return this.tiles.length;
  }
}
