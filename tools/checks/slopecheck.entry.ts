// The checks of slopecheck.mjs (bundled and run in Node; see there).
import { MeshBasicMaterial, Scene, Vector3, type InstancedMesh, type Object3D } from '../../web/node_modules/three/src/Three.js';
import { Game, GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { loadTerrain, setTerrain, terrainForCore, setCorePad, setCoreWallPad, terrainT, terrainW, wallLift } from '../../web/src/render/terrain';
import { FacadeKit, walls, type Bld } from '../../web/src/render/kit/facade';
import { STRIDE } from '../../web/src/render/kit/layer';
import { T as KT } from '../../web/src/render/kit/parts';

interface Env { web: string; ix: number; iz: number; r: number; kinds: string[] | null; readFile(f: string): Uint8Array }

/** Offsets (m) of one kind, and where the worst is. */
class Tally {
  private e: { d: number; x: number; z: number; note: string }[] = [];
  constructor(readonly name: string, readonly what: string) {}
  add(d: number, x: number, z: number, note = '') {
    this.e.push({ d: Math.abs(d), x, z, note });
  }
  print() {
    const e = this.e.sort((a, b) => b.d - a.d), n = e.length;
    const over = (m: number) => `${((100 * e.filter((q) => q.d > m).length) / Math.max(1, n)).toFixed(1)}%`;
    const w = e[0];
    console.log(`${this.name.padEnd(12)} n ${String(n).padStart(6)}  >0.1 ${over(0.1).padStart(6)}  >0.3 ${over(0.3).padStart(6)}  >1 ${over(1).padStart(6)}  p95 ${(e[Math.floor(n * 0.05)]?.d ?? 0).toFixed(2)}  worst ${w ? `${w.d.toFixed(2)} at (${w.x.toFixed(0)}, ${w.z.toFixed(0)}) ${w.note}` : '-'}   ${this.what}`);
  }
}

interface House { pts: Float32Array; n: number; pad: number; x0: number; z0: number; x1: number; z1: number }

export async function run(env: Env) {
  const want = (k: string) => !env.kinds || env.kinds.includes(k);
  initSync({ module: env.readFile('src/wasm/kta_wasm_bg.wasm') });
  // ---- the map, as main.ts loadRegion packs it
  const man = JSON.parse(new TextDecoder().decode(env.readFile('public/data/seoul.tiles.json'))) as { tiles: { file: string; ix: number; iz: number }[] };
  const parts = man.tiles.filter((t) => Math.max(Math.abs(t.ix - env.ix), Math.abs(t.iz - env.iz)) <= env.r).map((t) => env.readFile(`public/data/${t.file}`));
  const bin = new Uint8Array(8 + 4 * parts.length + parts.reduce((a, b) => a + b.length, 0));
  const dv = new DataView(bin.buffer);
  bin.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = 8 + 4 * parts.length;
  parts.forEach((b, i) => {
    dv.setUint32(8 + 4 * i, b.length, true);
    bin.set(b, o);
    o += b.length;
  });
  const gb = new GameBoot(bin, 20261127, 0);
  const td = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(td));
  while (!gb.step());
  const game: Game = gb.finish();
  setTerrain(td);
  game.set_terrain(...terrainForCore(td));
  setCorePad((x, z) => game.pad_of(x, z));
  setCoreWallPad((x, z) => game.pad_at(x, z));

  // ---- the buildings, by 32 m squares
  const houses: House[] = [];
  const grid = new Map<string, House[]>();
  {
    const a = game.minimap_buildings();
    for (let i = 0, k = 0; i < a.length; k++) {
      const n = a[i], pts = a.slice(i + 1, i + 1 + n * 2);
      i += 1 + n * 2;
      const h: House = { pts, n, pad: game.building_pad(k), x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
      for (let j = 0; j < n; j++) {
        h.x0 = Math.min(h.x0, pts[j * 2]);
        h.x1 = Math.max(h.x1, pts[j * 2]);
        h.z0 = Math.min(h.z0, pts[j * 2 + 1]);
        h.z1 = Math.max(h.z1, pts[j * 2 + 1]);
      }
      houses.push(h);
      for (let cx = Math.floor((h.x0 - 3) / 32); cx <= Math.floor((h.x1 + 3) / 32); cx++)
        for (let cz = Math.floor((h.z0 - 3) / 32); cz <= Math.floor((h.z1 + 3) / 32); cz++) {
          const key = `${cx},${cz}`;
          (grid.get(key) ?? grid.set(key, []).get(key)!).push(h);
        }
    }
  }
  /** The wall nearest (x, z), of those facing (nx, nz) when given. */
  const wallNear = (x: number, z: number, reach: number, nx = 0, nz = 0) => {
    let best: { h: House; d: number; x: number; z: number; tx: number; tz: number } | null = null;
    for (const h of grid.get(`${Math.floor(x / 32)},${Math.floor(z / 32)}`) ?? []) {
      if (x < h.x0 - reach || x > h.x1 + reach || z < h.z0 - reach || z > h.z1 + reach) continue;
      for (let i = 0, j = h.n - 1; i < h.n; j = i++) {
        const ax = h.pts[j * 2], az = h.pts[j * 2 + 1], ex = h.pts[i * 2] - ax, ez = h.pts[i * 2 + 1] - az, l = Math.hypot(ex, ez);
        if (l < 0.3 || ((nx || nz) && Math.abs(nx * ez - nz * ex) / l < 0.8)) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (l * l)));
        const px = ax + ex * t, pz = az + ez * t, d = Math.hypot(px - x, pz - z);
        if (d < reach && (!best || d < best.d)) best = { h, d, x: px, z: pz, tx: ex / l, tz: ez / l };
      }
    }
    return best;
  };
  console.log(`tiles ${parts.length} round ${env.ix},${env.iz}; buildings ${houses.length}`);

  const out: Tally[] = [];
  const tally = (n: string, w: string) => (out.push(new Tally(n, w)), out[out.length - 1]);

  // ---- signs on walls: hung by the pad (or by the pavement over lower storeys), and level
  const S = game.signs();
  const signs = Array.from({ length: S.length >> 3 }, (_, i) => ({ x: S[i * 8], y: S[i * 8 + 1], z: S[i * 8 + 2], yaw: S[i * 8 + 3], w: S[i * 8 + 4], h: S[i * 8 + 5], label: S[i * 8 + 6], vertical: (S[i * 8 + 7] & 1) !== 0, mount: S[i * 8 + 7] >> 1 }));
  if (want('sign')) {
    const hang = tally('sign', 'its height against the wall behind it'), tilt = tally('sign tilt', 'an end of the sign against its middle');
    for (const s of signs) {
      if (s.mount === 3 || s.mount === 6) continue;
      const across = s.vertical || s.mount === 4;
      const bx = across ? Math.cos(s.yaw) : Math.sin(s.yaw), bz = across ? -Math.sin(s.yaw) : Math.cos(s.yaw);
      const w = wallNear(s.x, s.z, 2.6, bx, bz);
      if (!w) continue;
      const back = s.mount === 5 ? 0 : across ? s.w * 0.5 + 1.3 : 0.9;
      const lift = wallLift(s.x - bx * back, s.z - bz * back, s.y);
      const d = w.h.pad - terrainT(w.x, w.z);
      hang.add(lift - (d > 2.8 && s.y < 4.6 ? 0 : d), s.x, s.z, `label ${s.label} mount ${s.mount} y ${s.y.toFixed(1)}`);
      if (!across && Math.abs(d) < 2.8) {
        const e = [-1, 1].map((q) => terrainT(s.x + (q * bz * s.w) / 2, s.z - (q * bx * s.w) / 2) - terrainT(s.x, s.z));
        tilt.add(Math.max(Math.abs(e[0]), Math.abs(e[1])), s.x, s.z, `width ${s.w.toFixed(1)}`);
      }
    }
  }
  // ---- roller shutters of shut shops (main.ts): under the fascia sign
  if (want('shutter')) {
    const t = tally('shutter', 'a shut shop\'s roller shutter against its wall');
    for (const s of signs) {
      if (s.mount !== 0 || s.vertical || s.y >= 5.5 || s.y - s.h / 2 <= 2 || s.w < 1.5) continue;
      const w = wallNear(s.x, s.z, 2.6, Math.sin(s.yaw), Math.cos(s.yaw));
      if (!w) continue;
      const d = w.h.pad - terrainT(w.x, w.z);
      t.add(d > 2.8 ? 0 : d, s.x, s.z);
    }
  }

  // ---- the façade kit: the game's own planner over places on slopes
  if (want('kit')) {
    const names = Object.fromEntries(Object.entries(KT).map(([k, v]) => [v, k]));
    const by = new Map<number, Tally>();
    const data = new Map<number, Float32Array>();
    const layer = { set: (t: number, a: Float32Array) => data.set(t, a) };
    const kit = new FacadeKit(game, layer as never, 90, 198);
    // the plan before it is lifted, from the kit's own `finish`
    const k = kit as unknown as { finish(b: Bld, p: Map<number, ArrayLike<number>>): Map<number, Float32Array>; plan(b: Bld, l: number): unknown; loadCell(x: number, z: number): void; cells: Map<string, Bld[]>; cellSize: number };
    const fin = k.finish.bind(kit);
    k.finish = (b, p) => {
      const y0 = new Map([...p].map(([t, a]) => [t, Array.from({ length: a.length / STRIDE }, (_, i) => a[i * STRIDE + 1])]));
      const q = fin(b, p);
      const pad = game.pad_of(b.cx, b.cz);
      if (pad !== pad) return q;
      for (const [t, a] of q) {
        const T = by.get(t) ?? by.set(t, new Tally(`kit ${names[t]}`, 'both ends of the part against the wall it is on')).get(t)!;
        const ys = y0.get(t)!;
        const rigid = (KIT_LEVEL as Set<number> | undefined)?.has(t);
        for (let i = 0; i < ys.length; i++) {
          const o = i * STRIDE, x = a[o], z = a[o + 2], hw = a[o + 6] / 2, tx = Math.cos(a[o + 3]), tz = -Math.sin(a[o + 3]);
          let e = 0;
          for (const s of [-1, 0, 1]) {
            const lift = terrainT(rigid ? x : x + tx * hw * s, rigid ? z : z + tz * hw * s);
            const d = a[o + 1] + lift - (ys[i] + pad);
            if (Math.abs(d) > Math.abs(e)) e = d;
          }
          T.add(e, x, z);
        }
      }
      return q;
    };
    const cs = k.cellSize;
    let done = 0;
    for (let cx = Math.floor((env.ix * 1000) / cs); cx <= Math.floor((env.ix * 1000 + 999) / cs); cx++)
      for (let cz = Math.floor((env.iz * 1000) / cs); cz <= Math.floor((env.iz * 1000 + 999) / cs); cz++) {
        k.loadCell(cx, cz);
        for (const b of k.cells.get(`${cx},${cz}`) ?? []) if (done++ % 5 === 0) k.plan(b, 2);
      }
    out.push(...[...by].sort((a, b) => a[0] - b[0]).map((q) => q[1]));
  }
  for (const t of out) t.print();
  void MeshBasicMaterial; void Scene; void Vector3; void terrainW; void walls;
}
const KIT_LEVEL: unknown = undefined;
type _ = InstancedMesh | Object3D;
