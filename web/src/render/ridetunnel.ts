// The tunnel outside the car while riding: the real line's double-track tube along the path the
// train runs (sim/metroroute.ts), built in pieces a few hundred metres round the car as it goes
// and dropped behind it. Cut-and-cover box section as Seoul's 1980s lines have it: a concrete
// invert with the two tracks on concrete sleeper blocks, flat walls with cable trays and a
// fluorescent fitting every 10 m, the rigid overhead conductor bar over each track, a raised
// evacuation walkway along the outer wall, and a row of columns between the tracks where they
// run 4 m apart. Beside a platform the tube stays open on that side (the car shows the platform).
//
// Geometry is in world coordinates, drawn where it is (the ride draws the car and the camera at
// the car's real place on the line; the matrix passed to update is the identity). Every surface has its own painted texture, made the first time a train is ridden.
import * as THREE from 'three';
import { BODY_H, BODY_L, BODY_W, cabTex, canvasTex, rng, roofTex, sideTex, underTex } from './subwaytrain';
import type { Path } from '../sim/metroroute';

/** Heights above the car floor (platform level): invert, rail top, ceiling. */
const H_BED = -1.3, H_RAIL = -1.12, H_CEIL = 4.45;
/** Wall distance from the outer track's centre. */
const WALL = 2.3;
/** Samples per piece, and how far ahead / behind the car pieces are kept (m). */
const CH = 40;
const AHEAD = 360, BEHIND = 260;

type Mats = { wall: THREE.Material; bed: THREE.Material; band: THREE.Material; rail: THREE.Material; ceil: THREE.Material; col: THREE.Material };

const wallY = (h: number, H: number) => (1 - (h - H_BED) / (H_CEIL - H_BED)) * H;

/** Tunnel wall, 10 m of it: board-marked concrete, soot, damp, cable trays, one fitting. */
function wallTex(emissive: boolean) {
  const W = 1024, H = 512;
  return canvasTex(W, H, (g) => {
    const lampY = wallY(2.95, H);
    if (emissive) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      // the fitting's tube and the pool it throws on the concrete round it
      const grd = g.createRadialGradient(512, lampY + 6, 4, 512, lampY + 40, 210);
      grd.addColorStop(0, 'rgba(255,236,200,0.55)');
      grd.addColorStop(0.35, 'rgba(160,140,110,0.18)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(250, 0, 524, H);
      g.fillStyle = '#fff6e2';
      g.fillRect(450, lampY - 3, 124, 9);
      return;
    }
    const r = rng(731);
    g.fillStyle = '#78756d';
    g.fillRect(0, 0, W, H);
    // aggregate speckle
    for (let i = 0; i < 16000; i++) {
      const v = 80 + r() * 70;
      g.fillStyle = `rgba(${v},${v - 1},${v - 5},${0.18 + r() * 0.3})`;
      g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
    }
    // formwork board marks and the panel joints (a ring joint each 10 m, a lighter one between)
    for (let y = 8; y < H; y += 34 + r() * 8) {
      g.fillStyle = `rgba(30,30,28,${0.08 + r() * 0.08})`;
      g.fillRect(0, y, W, 1.5);
    }
    g.fillStyle = 'rgba(18,18,16,0.85)';
    g.fillRect(0, 0, 5, H);
    g.fillStyle = 'rgba(30,30,28,0.45)';
    g.fillRect(512, 0, 2, H);
    // soot and brake dust low down, a sooty band at the top
    let grd = g.createLinearGradient(0, H, 0, wallY(0.9, H));
    grd.addColorStop(0, 'rgba(22,20,17,0.85)');
    grd.addColorStop(1, 'rgba(22,20,17,0)');
    g.fillStyle = grd;
    g.fillRect(0, wallY(0.9, H), W, H);
    grd = g.createLinearGradient(0, 0, 0, wallY(3.7, H));
    grd.addColorStop(0, 'rgba(15,14,12,0.6)');
    grd.addColorStop(1, 'rgba(15,14,12,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, W, wallY(3.7, H));
    // damp streaks down from the roof joints, white lime bleeding out of a few
    for (let i = 0; i < 22; i++) {
      const x = r() * W, w = 3 + r() * 14, l = 60 + r() * 260;
      g.fillStyle = r() < 0.3 ? `rgba(215,212,196,${0.12 + r() * 0.12})` : `rgba(26,24,20,${0.12 + r() * 0.2})`;
      g.fillRect(x, 0, w, l);
      g.fillRect(x + w * 0.3, l, w * 0.4, 20 + r() * 40);
    }
    // cable trays on brackets at window height: power, signalling, telecom
    g.fillStyle = '#2a2a28';
    for (let x = 40; x < W; x += 128) g.fillRect(x, wallY(1.75, H), 7, wallY(0.85, H) - wallY(1.75, H));
    for (const [h, c] of [[1.65, '#121212'], [1.38, '#181614'], [1.1, '#101418']] as [number, string][]) {
      const y = wallY(h, H);
      g.fillStyle = c;
      g.fillRect(0, y, W, 13);
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.fillRect(0, y + 1, W, 2);
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(0, y + 12, W, 2);
    }
    // the fitting: a long box with a diffuser
    g.fillStyle = '#4b4c4a';
    g.fillRect(440, lampY - 10, 144, 22);
    g.fillStyle = '#e8e2d2';
    g.fillRect(450, lampY - 3, 124, 9);
    // a refuge-direction plate and the chainage plate
    g.fillStyle = '#1f7a45';
    g.fillRect(780, wallY(2.25, H), 74, 28);
    g.fillStyle = '#f2f2ea';
    g.font = 'bold 18px Pretendard, sans-serif';
    g.fillText('대피 →', 786, wallY(2.25, H) + 21);
    g.fillStyle = '#e4e0d4';
    g.fillRect(180, wallY(2.2, H), 50, 30);
    g.fillStyle = '#202020';
    g.font = 'bold 15px sans-serif';
    g.fillText('K' + (3 + Math.floor(r() * 6)), 186, wallY(2.2, H) + 21);
  }, true);
}

/** Concrete invert: rough, dark, wet along the middle drain. */
function bedTex() {
  return canvasTex(256, 256, (g) => {
    const r = rng(912);
    g.fillStyle = '#3b3935';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const v = 40 + r() * 50;
      g.fillStyle = `rgba(${v},${v - 2},${v - 6},0.5)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    for (let i = 0; i < 20; i++) {
      g.fillStyle = `rgba(10,10,9,${0.1 + r() * 0.2})`;
      g.beginPath();
      g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 4 + r() * 10, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }, true);
}

/** The track bed under one track: concrete sleeper blocks every 0.6 m in a shallow trough. */
function bandTex() {
  return canvasTex(256, 256, (g) => {
    const r = rng(377);
    g.fillStyle = '#2e2c29';
    g.fillRect(0, 0, 256, 256);
    // 4 blocks along the tile (2.4 m), a pair per sleeper under each rail
    for (let k = 0; k < 4; k++) {
      const y = k * 64 + 12;
      for (const x of [30, 160]) {
        g.fillStyle = '#77736a';
        g.fillRect(x, y, 66, 40);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(x, y + 36, 66, 4);
        g.fillStyle = 'rgba(255,255,255,0.08)';
        g.fillRect(x, y, 66, 3);
      }
    }
    for (let i = 0; i < 2500; i++) {
      const v = 30 + r() * 60;
      g.fillStyle = `rgba(${v},${v - 3},${v - 8},0.4)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    // the drain down the middle
    g.fillStyle = 'rgba(8,10,10,0.7)';
    g.fillRect(122, 0, 12, 256);
  }, true);
}

/** Rail steel: a bright worn running band over brown, rusty sides. */
function railTex() {
  return canvasTex(64, 64, (g) => {
    const grd = g.createLinearGradient(0, 0, 64, 0);
    grd.addColorStop(0, '#4a3628');
    grd.addColorStop(0.35, '#6a6c6e');
    grd.addColorStop(0.5, '#c9ccd0');
    grd.addColorStop(0.65, '#6a6c6e');
    grd.addColorStop(1, '#4a3628');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
  }, true);
}

/** Roof slab: dark, sooty, the formwork panels still showing. */
function ceilTex() {
  return canvasTex(256, 256, (g) => {
    const r = rng(55);
    g.fillStyle = '#34322e';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      const v = 35 + r() * 40;
      g.fillStyle = `rgba(${v},${v},${v - 4},0.4)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    g.fillStyle = 'rgba(10,10,9,0.6)';
    g.fillRect(0, 0, 256, 2);
    g.fillRect(0, 0, 2, 256);
  }, true);
}

/** Centre column: concrete with a painted reflective band and its number. */
function colTex() {
  return canvasTex(128, 256, (g) => {
    const r = rng(19);
    g.fillStyle = '#625f58';
    g.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 1500; i++) {
      const v = 70 + r() * 50;
      g.fillStyle = `rgba(${v},${v},${v - 5},0.35)`;
      g.fillRect(r() * 128, r() * 256, 1.5, 1.5);
    }
    g.fillStyle = 'rgba(20,18,15,0.7)';
    g.fillRect(0, 210, 128, 46);
    g.fillStyle = '#d9d2b0';
    g.fillRect(0, 150, 128, 14);
    g.fillStyle = '#d24f1c';
    for (let x = 0; x < 128; x += 32) g.fillRect(x, 150, 16, 14);
  }, true);
}

/** Lazily built triangle lists of one piece, by material. */
class Builder {
  pos: number[] = [];
  uv: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[]) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    this.uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  }
  mesh(m: THREE.Material) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return new THREE.Mesh(g, m);
  }
}

export class RideTunnel {
  readonly group = new THREE.Group();
  /** The real stations are drawn round the car: leave the tube out beside their platforms. */
  skipPlatforms = false;
  private path: Path | null = null;
  private pieces = new Map<number, THREE.Group>();
  private mats: Mats | null = null;
  private colGeo: THREE.BoxGeometry | null = null;
  private m = new THREE.Matrix4();
  /** A train the other way on the other track: its front's s, speed (m/s, towards -s), cars. */
  private passer: { s: number; v: number; ncar: number; body: THREE.InstancedMesh; cab: THREE.Mesh; color: string } | null = null;

  constructor() {
    this.group.name = 'ride tunnel';
    this.group.matrixAutoUpdate = false;
    this.group.visible = false;
  }

  private materials(): Mats {
    if (this.mats) return this.mats;
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide, ...o });
    this.mats = {
      wall: std({ map: wallTex(false), emissiveMap: wallTex(true), emissive: new THREE.Color(1.5, 1.4, 1.2) }),
      bed: std({ map: bedTex() }),
      band: std({ map: bandTex() }),
      rail: std({ map: railTex(), roughness: 0.35, metalness: 0.7 }),
      ceil: std({ map: ceilTex() }),
      col: std({ map: colTex() }),
    };
    this.colGeo = new THREE.BoxGeometry(0.5, H_CEIL - H_BED, 0.7);
    this.colGeo.translate(0, (H_CEIL + H_BED) / 2, 0);
    return this.mats;
  }

  /** The path to draw (null: none). Pieces of another path are dropped. */
  setPath(p: Path | null) {
    if (p === this.path) return;
    this.path = p;
    this.endPasser();
    for (const k of [...this.pieces.keys()]) this.drop(k);
  }

  /**
   * Keep the pieces round s (m along the path) and carry the tunnel into the room: `room` takes
   * world coordinates to the car's room. `all`: build every piece wanted now (else a few a frame).
   */
  update(s: number, room: THREE.Matrix4, all = false) {
    const p = this.path;
    this.group.visible = !!p;
    if (!p) return;
    this.group.matrix.copy(room);
    this.group.matrixWorldNeedsUpdate = true;
    const last = Math.floor((p.n - 2) / CH);
    const k0 = Math.max(0, Math.floor((s - BEHIND) / p.step / CH)), k1 = Math.min(last, Math.floor((s + AHEAD) / p.step / CH));
    for (const k of [...this.pieces.keys()]) if (k < k0 - 1 || k > k1 + 1) this.drop(k);
    // nearest pieces first
    const want: number[] = [];
    for (let k = k0; k <= k1; k++) if (!this.pieces.has(k)) want.push(k);
    const kc = s / p.step / CH;
    want.sort((a, b) => Math.abs(a + 0.5 - kc) - Math.abs(b + 0.5 - kc));
    for (const k of want.slice(0, all ? want.length : 2)) this.build(k);
  }

  private drop(k: number) {
    const g = this.pieces.get(k);
    if (!g) return;
    this.group.remove(g);
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.geometry !== this.colGeo) m.geometry.dispose();
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
    });
    this.pieces.delete(k);
  }

  private build(k: number) {
    const p = this.path!;
    const M = this.materials();
    const i0 = k * CH, i1 = Math.min(p.n - 1, i0 + CH);
    const wall = new Builder(), bed = new Builder(), band = new Builder(), rail = new Builder(), ceil = new Builder();
    // point at lateral u (car frame x, + left), height h, at sample i
    const at = (i: number, u: number, h: number) => {
      const c = Math.cos(p.yaw[i]), n = Math.sin(p.yaw[i]);
      return [p.x[i] + u * c, p.y[i] + h, p.z[i] - u * n];
    };
    const cols: [number, number, number, number][] = [];
    for (let i = i0; i < i1; i++) {
      // Beside a platform the real station is drawn (its track bed, walls and the tunnel 30 m on
      // past each end): nothing of the tube there.
      if (this.skipPlatforms && (p.cut[i] || p.cut[i + 1])) continue;
      // Out over the street (leaving an elevated station, kta-core subway.rs F_ABOVE) the train is
      // in the open: no tube.
      if (p.y[i] > -2.5 && p.y[i + 1] > -2.5) continue;
      const j = i + 1, s0 = i * p.step, s1 = j * p.step;
      const ui = p.ut[i], uj = p.ut[j];
      // open on a platform's side only where both ends are beside it
      const cut = p.cut[i] === p.cut[j] ? p.cut[i] : 0;
      const pos = (u: number) => Math.max(0, u) + WALL, neg = (u: number) => Math.min(0, u) - WALL;
      // the edge of what is drawn on each side: the wall, or the platform edge where open
      const edgeP = (u: number) => (cut > 0 ? 1.62 : pos(u)), edgeN = (u: number) => (cut < 0 ? -1.62 : neg(u));
      // invert
      bed.quad(at(i, edgeN(ui), H_BED), at(i, edgeP(ui), H_BED), at(j, edgeP(uj), H_BED), at(j, edgeN(uj), H_BED),
        [edgeN(ui) / 3, s0 / 3], [edgeP(ui) / 3, s0 / 3], [edgeP(uj) / 3, s1 / 3], [edgeN(uj) / 3, s1 / 3]);
      // roof, and a soffit down to the platform's ceiling where open
      const cP = (u: number) => (cut > 0 ? 1.85 : pos(u)), cN = (u: number) => (cut < 0 ? -1.85 : neg(u));
      ceil.quad(at(i, cN(ui), H_CEIL), at(i, cP(ui), H_CEIL), at(j, cP(uj), H_CEIL), at(j, cN(uj), H_CEIL),
        [cN(ui) / 4, s0 / 4], [cP(ui) / 4, s0 / 4], [cP(uj) / 4, s1 / 4], [cN(uj) / 4, s1 / 4]);
      if (cut) ceil.quad(at(i, cut * 1.85, H_CEIL), at(i, cut * 1.85, 3.45), at(j, cut * 1.85, 3.45), at(j, cut * 1.85, H_CEIL), [0, s0 / 4], [0.25, s0 / 4], [0.25, s1 / 4], [0, s1 / 4]);
      // walls
      const wv = (h: number) => (h - H_BED) / (H_CEIL - H_BED);
      if (cut <= 0) wall.quad(at(i, pos(ui), H_BED), at(j, pos(uj), H_BED), at(j, pos(uj), H_CEIL), at(i, pos(ui), H_CEIL), [s0 / 10, 0], [s1 / 10, 0], [s1 / 10, 1], [s0 / 10, 1]);
      if (cut >= 0) wall.quad(at(i, neg(ui), H_BED), at(j, neg(uj), H_BED), at(j, neg(uj), H_CEIL), at(i, neg(ui), H_CEIL), [-s0 / 10, 0], [-s1 / 10, 0], [-s1 / 10, 1], [-s0 / 10, 1]);
      // evacuation walkway along the outer wall (away from the other track), where it is closed
      const side = Math.sign(ui) || 1;
      const ow = -side;
      if (cut !== ow) {
        const wI = ow > 0 ? pos(ui) : neg(ui), wJ = ow > 0 ? pos(uj) : neg(uj);
        const eI = wI - ow * 0.75, eJ = wJ - ow * 0.75, hw = -0.3;
        bed.quad(at(i, wI, hw), at(i, eI, hw), at(j, eJ, hw), at(j, wJ, hw), [0, s0 / 3], [0.25, s0 / 3], [0.25, s1 / 3], [0, s1 / 3]);
        wall.quad(at(i, eI, hw), at(i, eI, H_BED), at(j, eJ, H_BED), at(j, eJ, hw), [s0 / 10, wv(hw)], [s0 / 10, 0], [s1 / 10, 0], [s1 / 10, wv(hw)]);
      }
      // the two tracks: sleeper band, rails, the conductor bar overhead (the other one is
      // beyond the island where a platform stands on its side)
      const tracks: [number, number][] = [[0, 0]];
      if (!(cut && Math.sign(ui) === cut)) tracks.push([ui, uj]);
      for (const [ci, cj] of tracks) {
        band.quad(at(i, ci - 1.25, H_BED + 0.04), at(i, ci + 1.25, H_BED + 0.04), at(j, cj + 1.25, H_BED + 0.04), at(j, cj - 1.25, H_BED + 0.04), [0, s0 / 2.4], [1, s0 / 2.4], [1, s1 / 2.4], [0, s1 / 2.4]);
        for (const g of [-0.7175, 0.7175]) {
          const a = ci + g, b = cj + g;
          rail.quad(at(i, a - 0.036, H_RAIL), at(i, a + 0.036, H_RAIL), at(j, b + 0.036, H_RAIL), at(j, b - 0.036, H_RAIL), [0.4, 0], [0.6, 0], [0.6, 1], [0.4, 1]);
          for (const e of [-0.036, 0.036]) rail.quad(at(i, a + e, H_RAIL), at(i, a + e, H_BED + 0.1), at(j, b + e, H_BED + 0.1), at(j, b + e, H_RAIL), [0.1, 0], [0, 0], [0, 1], [0.1, 1]);
        }
        rail.quad(at(i, ci, 4.1), at(i, ci, 4.3), at(j, cj, 4.3), at(j, cj, 4.1), [0.2, 0], [0.3, 0], [0.3, 1], [0.2, 1]);
        rail.quad(at(i, ci - 0.04, 4.1), at(i, ci + 0.04, 4.1), at(j, cj + 0.04, 4.1), at(j, cj - 0.04, 4.1), [0.5, 0], [0.55, 0], [0.55, 1], [0.5, 1]);
      }
      // columns between the tracks every 5 m where they run close in the tube
      if (!cut && Math.abs(ui) > 3.4 && Math.abs(ui) < 6 && Math.floor(s1 / 5) > Math.floor(s0 / 5)) {
        const q = at(i, ui / 2, 0);
        cols.push([q[0], p.y[i], q[2], p.yaw[i]]);
      }
    }
    const g = new THREE.Group();
    for (const [b, m] of [[wall, M.wall], [bed, M.bed], [band, M.band], [rail, M.rail], [ceil, M.ceil]] as [Builder, THREE.Material][]) {
      const mesh = b.mesh(m);
      if (mesh) g.add(mesh);
    }
    if (cols.length) {
      const im = new THREE.InstancedMesh(this.colGeo!, M.col, cols.length);
      const q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
      cols.forEach(([x, y, z, yaw], n) => {
        v.set(x, y, z);
        q.setFromAxisAngle(up, yaw);
        im.setMatrixAt(n, this.m.compose(v, q, sc));
      });
      im.computeBoundingSphere();
      g.add(im);
    }
    this.pieces.set(k, g);
    this.group.add(g);
  }

  /**
   * A train of `ncar` cars in the line's colours coming the other way on the other track, its
   * front at s (m along the path), running towards the path's start at v m/s.
   */
  startPasser(s: number, v: number, ncar: number, color: string, badge: string) {
    if (this.passer && this.passer.color !== color) this.endPasser();
    if (!this.passer) {
      const { body, cab: front } = this.train(color, badge);
      this.passer = { s, v, ncar: Math.min(12, ncar), body, cab: front, color };
    }
    Object.assign(this.passer, { s, v, ncar: Math.min(12, ncar) });
    this.passer.body.visible = this.passer.cab.visible = true;
  }

  /** A train's cars and its cab end as seen from outside, in a line's colours. */
  private train(color: string, badge: string) {
    const side = new THREE.MeshStandardMaterial({ map: sideTex(false, color), emissiveMap: sideTex(true, color), emissive: new THREE.Color(0.85, 0.83, 0.76), roughness: 0.32, metalness: 0.55 });
    const roof = new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.7 });
    const under = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.8 });
    const gang = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.9, color: 0x777777 });
    const cab = new THREE.MeshStandardMaterial({ map: cabTex(false, color, badge), emissiveMap: cabTex(true, color, badge), emissive: new THREE.Color(1, 1, 1), roughness: 0.35, metalness: 0.4 });
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(BODY_W, BODY_H, BODY_L), [side, side, roof, under, gang, gang], 12);
    body.frustumCulled = false;
    const front = new THREE.Mesh(new THREE.BoxGeometry(BODY_W - 0.06, BODY_H - 0.1, 0.4), [side, side, roof, under, cab, gang]);
    front.frustumCulled = false;
    front.matrixAutoUpdate = false;
    this.group.add(body, front);
    return { body, cab: front };
  }

  /** The player's own train from outside: the cars but for those drawn with their inside, and its two ends. */
  private own: { color: string; body: THREE.InstancedMesh; cab: THREE.Mesh; tail: THREE.Mesh } | null = null;

  /** Show it (null: not) with its first car's middle at s, `skip` the cars left out. */
  showOwn(o: { s: number; ncar: number; skip: number[]; color: string; badge: string } | null) {
    const p = this.path;
    if (!o || !p) {
      if (this.own) this.own.body.visible = this.own.cab.visible = this.own.tail.visible = false;
      return;
    }
    if (this.own?.color !== o.color) {
      if (this.own) this.group.remove(this.own.body, this.own.cab, this.own.tail);
      const { body, cab } = this.train(o.color, o.badge), ends = cab.material as THREE.MeshStandardMaterial[], back = ends[4].clone(), tail = new THREE.Mesh(cab.geometry, ends.map((m, i) => (i === 4 ? back : m)));
      back.emissive.setRGB(0.9, 0.05, 0.03); // (its lamps red)
      tail.frustumCulled = tail.matrixAutoUpdate = false;
      this.group.add(tail);
      this.own = { color: o.color, body, cab, tail };
    }
    const W = this.own!, q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const put = (s: number, turn: number, out: THREE.Matrix4) => {
      const f = Math.max(0, Math.min(p.n - 1.001, s / p.step)), i = Math.floor(f), t = f - i;
      const yaw = p.yaw[i] + Math.atan2(Math.sin(p.yaw[i + 1] - p.yaw[i]), Math.cos(p.yaw[i + 1] - p.yaw[i])) * t;
      v.set(p.x[i] + (p.x[i + 1] - p.x[i]) * t, p.y[i] + (p.y[i + 1] - p.y[i]) * t + BODY_H / 2 - 0.3, p.z[i] + (p.z[i + 1] - p.z[i]) * t);
      q.setFromAxisAngle(up, yaw + turn);
      out.compose(v, q, one);
    };
    let n = 0;
    for (let c = 0; c < Math.min(12, o.ncar); c++) {
      if (o.skip.includes(c)) continue;
      put(o.s - c * 20, 0, this.m);
      W.body.setMatrixAt(n++, this.m);
    }
    W.body.count = n;
    W.body.instanceMatrix.needsUpdate = true;
    put(o.s + BODY_L / 2 + 0.1, 0, W.cab.matrix);
    put(o.s - (o.ncar - 1) * 20 - BODY_L / 2 - 0.1, Math.PI, W.tail.matrix);
    W.cab.matrixWorldNeedsUpdate = W.tail.matrixWorldNeedsUpdate = true;
    W.body.visible = W.cab.visible = W.tail.visible = true;
  }

  /** The passing train's front (s), or null when there is none. */
  get passerAt() {
    return this.passer && this.passer.body.visible ? this.passer.s : null;
  }

  endPasser() {
    if (!this.passer) return;
    this.passer.body.visible = this.passer.cab.visible = false;
  }

  /** Move the passing train on by dt, and draw it where it is on the other track. */
  stepPasser(dt: number, sCar: number) {
    const P = this.passer, p = this.path;
    if (!P || !P.body.visible || !p) return;
    P.s -= P.v * dt;
    // gone well behind the car, or off the path: done
    if (P.s + P.ncar * 20 < sCar - 400 || P.s + P.ncar * 20 < 0) {
      this.endPasser();
      return;
    }
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const place = (s: number, out: THREE.Matrix4, dy: number) => {
      const f = Math.max(0, Math.min(p.n - 1.001, s / p.step)), i = Math.floor(f), t = f - i;
      const yaw = p.yaw[i] + Math.atan2(Math.sin(p.yaw[i + 1] - p.yaw[i]), Math.cos(p.yaw[i + 1] - p.yaw[i])) * t;
      const ut = p.ut[i] + (p.ut[i + 1] - p.ut[i]) * t;
      const x = p.x[i] + (p.x[i + 1] - p.x[i]) * t, z = p.z[i] + (p.z[i + 1] - p.z[i]) * t, y = p.y[i] + (p.y[i + 1] - p.y[i]) * t;
      v.set(x + ut * Math.cos(yaw), y + BODY_H / 2 - 0.3 + dy, z - ut * Math.sin(yaw));
      q.setFromAxisAngle(up, yaw + Math.PI);
      out.compose(v, q, sc);
    };
    for (let c = 0; c < P.ncar; c++) {
      place(P.s + c * 20 + BODY_L / 2, this.m, 0);
      P.body.setMatrixAt(c, this.m);
    }
    P.body.count = P.ncar;
    P.body.instanceMatrix.needsUpdate = true;
    place(P.s + 0.1, P.cab.matrix, 0);
    P.cab.matrixWorldNeedsUpdate = true;
  }

  /** Drop everything (the ride is over). */
  clear() {
    this.showOwn(null);
    this.setPath(null);
    this.endPasser();
    this.group.visible = false;
  }
}
