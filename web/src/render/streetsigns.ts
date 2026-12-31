// Signs over the avenues that the map had none of (docs/implementation-plan.md (143)): the blue
// street-name plate hung from the signal mast, the round speed limit under it, the green
// direction board on its own arm before a junction of main roads, and the rail of black posts
// and two bars along the centre line of 을지로. Shapes, sizes and wording after street
// photographs of 을지로 (looked at only); what the signs say comes from the map
// (kta_core::streetsigns). The plates carry no building numbers: the map does not know them.
//
// Built in 256 m cells near the player: one canvas with the cell's faces, one mesh of faces and
// one of poles, let go again farther out.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm';
import { romanStreet } from '../sim/roman';
import { stationDef } from '../sim/stations';
import { Kit, signalMaterial } from './signals';
import { dropAfterUpload } from './lean';
import { markSurface } from './viewcull';

const CELL = 256;
const NEAR = 330;
const FAR = 520;
const FONT = 'Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif';
const GREEN = '#0a6b52';
const BLUE = '#1d3f92';
const WHITE = '#e9ebe6';
const STEEL = 0x7f8488;

/** Streets named after a real university go by the fictional one (docs/brand-bible.md 3.10). */
const RENAME: Record<string, string> = { 홍익로: '홍예로', 경기대로: '조양대로' };

interface Plate { x: number; z: number; y: number; yaw: number; reach: number; name: string; limit: number }
interface Board { x: number; z: number; yaw: number; reach: number; far: number; ahead: string[]; left: string[]; right: string[]; arms: [boolean, boolean, boolean] }
interface Cell { group: THREE.Group; tex: THREE.Texture }

const cellOf = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

/** Text no wider than `w`. */
function fit(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, w: number, weight = 700) {
  g.font = `${weight} ${px}px ${FONT}`;
  const m = g.measureText(s).width;
  g.save();
  g.translate(x, y);
  if (m > w) g.scale(w / m, 1);
  g.fillText(s, 0, 0);
  g.restore();
}

function drawPlate(g: CanvasRenderingContext2D, name: string, W: number, H: number) {
  const p = (o: number) => {
    const t = H * 0.3;
    g.beginPath();
    g.moveTo(o, H / 2);
    g.lineTo(t + o * 0.4, o);
    g.lineTo(W - t - o * 0.4, o);
    g.lineTo(W - o, H / 2);
    g.lineTo(W - t - o * 0.4, H - o);
    g.lineTo(t + o * 0.4, H - o);
    g.closePath();
    g.fill();
  };
  g.fillStyle = WHITE;
  p(0);
  g.fillStyle = BLUE;
  p(H * 0.05);
  g.fillStyle = WHITE;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, name, W / 2, H * 0.38, H * 0.46, W * 0.74);
  fit(g, romanStreet(name), W / 2, H * 0.76, H * 0.23, W * 0.7, 500);
}

function drawLimit(g: CanvasRenderingContext2D, n: number, S: number) {
  const disc = (r: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(S / 2, S / 2, S * r, 0, Math.PI * 2);
    g.fill();
  };
  disc(0.5, WHITE);
  disc(0.48, '#b3202c');
  disc(0.36, WHITE);
  g.fillStyle = '#17191c';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${S * 0.42}px ${FONT}`;
  g.fillText(String(n), S / 2, S * 0.53);
}

function drawBoard(g: CanvasRenderingContext2D, b: Board, W: number, H: number) {
  g.fillStyle = WHITE;
  g.fillRect(0, 0, W, H);
  g.fillStyle = GREEN;
  g.fillRect(W * 0.012, W * 0.012, W * 0.976, H - W * 0.024);
  g.fillStyle = WHITE;
  g.strokeStyle = WHITE;
  const [up, lf, rt] = b.arms;
  const cx = W / 2, cy = H * 0.66, w = H * 0.07;
  const head = (x: number, y: number, dx: number, dy: number) => {
    const s = H * 0.085;
    g.beginPath();
    g.moveTo(x + dx * s * 1.5, y + dy * s * 1.5);
    g.lineTo(x - dy * s, y + dx * s);
    g.lineTo(x + dy * s, y - dx * s);
    g.closePath();
    g.fill();
  };
  g.fillRect(cx - w / 2, cy, w, H * 0.17);
  if (up) {
    g.fillRect(cx - w / 2, H * 0.49, w, cy - H * 0.49);
    head(cx, H * 0.5, 0, -1);
  }
  const arm = W * 0.075;
  if (lf) {
    g.fillRect(cx - arm, cy - w / 2, arm + w / 2, w);
    head(cx - arm, cy, -1, 0);
  }
  if (rt) {
    g.fillRect(cx - w / 2, cy - w / 2, arm + w / 2, w);
    head(cx + arm, cy, 1, 0);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const words = (t: string[], x: number, y: number, max: number) => {
    if (!t.length) return;
    fit(g, t[0], x, y, H * 0.165, max);
    fit(g, t[1], x, y + H * 0.13, H * 0.075, max, 500);
  };
  if (up) words(b.ahead, cx, H * 0.18, W * 0.86);
  if (lf) words(b.left, W * 0.195, H * 0.62, W * 0.31);
  if (rt) words(b.right, W * 0.805, H * 0.62, W * 0.31);
  g.font = `600 ${H * 0.085}px ${FONT}`;
  g.fillText(`${Math.round(b.far / 10) * 10}m`, cx, H * 0.91);
}

const BW = 3.7, BH = 1.95; // the board, m
const PW = 1.5, PH = 0.4; // the plate
const LD = 0.6; // the limit

export class StreetSigns {
  readonly group = new THREE.Group();
  stats = { plates: 0, boards: 0, limits: 0, rails: 0, cells: 0, buildMs: 0 };
  private plates = new Map<string, Plate[]>();
  private boards = new Map<string, Board[]>();
  private cells = new Map<string, Cell | null>();
  private last = [1e9, 1e9];

  constructor(private game: Game, heads: Float32Array, headY: Float32Array, private rails: (cx: number, cz: number) => Float32Array, private railCell: number) {
    markSurface(this.group, 'streetsigns');
    const put = <T extends { x: number; z: number }>(m: Map<string, T[]>, v: T) => {
      const k = cellOf(v.x, v.z);
      const l = m.get(k);
      if (l) l.push(v);
      else m.set(k, [v]);
    };
    const street = (i: number) => {
      const n = i ? game.map_name(i) : '';
      return RENAME[n] ?? n;
    };
    const p = game.street_plates();
    for (let i = 0; i < p.length; i += 3) {
      const o = p[i] * 7;
      const name = street(p[i + 1]);
      if (!name && !p[i + 2]) continue;
      put(this.plates, { x: heads[o + 1], z: heads[o + 2], y: headY[p[i]], yaw: heads[o + 3], reach: heads[o + 6], name, limit: p[i + 2] });
      if (name) this.stats.plates++;
      if (p[i + 2]) this.stats.limits++;
    }
    const b = game.direction_boards();
    const solid: number[] = [];
    for (let i = 0; i < b.length; i += 10) {
      const place = (s: number, r: number): string[] => {
        if (b[i + s]) {
          const n = game.map_name(b[i + s]).replace(/역$/, '');
          return [`${n}역`, `${stationDef(n).en || romanStreet(n)} Stn.`.replace('Station Stn.', 'Station')];
        }
        const n = r ? street(b[i + r]) : '';
        return n ? [n, romanStreet(n)] : [];
      };
      const [ahead, left, right] = [place(5, 0), place(6, 8), place(7, 9)];
      const q: Board = { x: b[i], z: b[i + 1], yaw: b[i + 2], reach: b[i + 3], far: b[i + 4], ahead, left, right, arms: [ahead.length > 0, left.length > 0, right.length > 0] };
      if (q.arms.filter(Boolean).length < 2) continue;
      put(this.boards, q);
      solid.push(q.x, q.z, 0, 0.16, 0.16, 6);
      this.stats.boards++;
    }
    if (solid.length) game.add_obstacles(new Float32Array(solid));
  }

  update(x: number, z: number) {
    if (Math.hypot(x - this.last[0], z - this.last[1]) < 12) return;
    let more = false;
    const away = (k: string) => {
      const [cx, cz] = k.split(',').map(Number);
      return Math.hypot(Math.max(cx * CELL - x, 0, x - (cx + 1) * CELL), Math.max(cz * CELL - z, 0, z - (cz + 1) * CELL));
    };
    for (const [k, c] of this.cells)
      if (away(k) > FAR) {
        if (c) this.drop(c);
        this.cells.delete(k);
      }
    const R = Math.ceil(NEAR / CELL);
    const [px, pz] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const k = `${px + i},${pz + j}`;
        if (this.cells.has(k) || away(k) > NEAR) continue;
        if (more) return; // one a frame
        const t0 = performance.now();
        this.cells.set(k, this.build(k, px + i, pz + j));
        this.stats.buildMs = Math.max(this.stats.buildMs, performance.now() - t0);
        this.stats.cells = this.cells.size;
        more = true;
      }
    if (!more) this.last = [x, z];
  }

  private drop(c: Cell) {
    this.group.remove(c.group);
    c.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      if (m.userData.own) (m.material as THREE.Material).dispose();
    });
    c.tex.dispose();
  }

  private build(k: string, cx: number, cz: number): Cell | null {
    const plates = this.plates.get(k) ?? [];
    const boards = this.boards.get(k) ?? [];
    const kit = new Kit();
    this.rail(kit, cx, cz);
    if (!plates.length && !boards.length && !kit.parts.length) return null;
    // the cell's faces: boards two a row, plates three, the limits in a strip at the foot
    const S = 1152;
    const [bw, bh] = [S / 2, Math.round((S / 2) * (BH / BW))];
    const [pw, ph] = [S / 3, Math.round((S / 3) * (PH / PW))];
    const names = [...new Set(plates.map((p) => p.name).filter(Boolean))];
    const y1 = Math.ceil(boards.length / 2) * bh;
    const y2 = y1 + Math.ceil(names.length / 3) * ph;
    const H = y2 + 128;
    const cv = document.createElement('canvas');
    cv.width = S;
    cv.height = H;
    const g = cv.getContext('2d')!;
    const at = (x: number, y: number, f: () => void) => {
      g.save();
      g.translate(x, y);
      f();
      g.restore();
    };
    boards.forEach((b, i) => at((i % 2) * bw, Math.floor(i / 2) * bh, () => drawBoard(g, b, bw, bh)));
    names.forEach((n, i) => at((i % 3) * pw, y1 + Math.floor(i / 3) * ph, () => drawPlate(g, n, pw, ph)));
    at(0, y2, () => drawLimit(g, 30, 128));
    at(128, y2, () => drawLimit(g, 50, 128));

    const faces: THREE.BufferGeometry[] = [];
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const face = (w: number, h: number, c: THREE.Vector3, yaw: number, u: number, t: number, uw: number, th: number) => {
      const q = new THREE.PlaneGeometry(w, h);
      const uv = q.getAttribute('uv') as THREE.BufferAttribute;
      const e = 1.5;
      for (let i = 0; i < 4; i++) uv.setXY(i, (u + e + uv.getX(i) * (uw - 2 * e)) / S, 1 - (t + e + (1 - uv.getY(i)) * (th - 2 * e)) / H);
      q.rotateY(yaw).translate(c.x, c.y, c.z);
      faces.push(q);
    };
    for (const p of plates) {
      const [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)];
      // along the arm, from the pole on the driver's right over the lanes
      const [ax, az] = [-fz, fx];
      const bar = Math.atan2(ax, az) + Math.PI / 2;
      if (p.name) {
        const m = 0.2 + PW / 2;
        kit.box(PW + 0.15, 0.05, 0.05, v(p.x + ax * (m - 0.05), p.y + 5.06, p.z + az * (m - 0.05)), bar, STEEL);
        const c = v(p.x + ax * m + fx * 0.03, p.y + 4.8, p.z + az * m + fz * 0.03);
        kit.box(PW - 0.26, PH - 0.06, 0.02, v(c.x - fx * 0.015, c.y, c.z - fz * 0.015), p.yaw, STEEL);
        const i = names.indexOf(p.name);
        face(PW, PH, c, p.yaw, (i % 3) * pw, y1 + Math.floor(i / 3) * ph, pw, ph);
      }
      if (p.limit) {
        const c = v(p.x + fx * 0.19, p.y + 3.9, p.z + fz * 0.19);
        kit.box(LD * 0.66, LD * 0.66, 0.02, v(c.x - fx * 0.02, c.y, c.z - fz * 0.02), p.yaw, STEEL);
        face(LD, LD, c, p.yaw, p.limit === 30 ? 0 : 128, y2, 128, 128);
      }
    }
    boards.forEach((b, i) => {
      const [fx, fz] = [Math.sin(b.yaw), Math.cos(b.yaw)];
      const [ax, az] = [-fz, fx];
      const bar = Math.atan2(ax, az) + Math.PI / 2;
      const y = this.game.ground_y(b.x, b.z);
      kit.cyl(0.17, 7.3, v(b.x, y, b.z), STEEL, 12);
      kit.box(0.5, 0.06, 0.5, v(b.x, y + 0.03, b.z), b.yaw, STEEL);
      const l = b.reach + BW * 0.3;
      for (const h of [5.75, 6.75]) kit.box(l, 0.13, 0.13, v(b.x + (ax * l) / 2, y + h, b.z + (az * l) / 2), bar, STEEL);
      const c = v(b.x + ax * b.reach + fx * 0.13, y + 6.25, b.z + az * b.reach + fz * 0.13);
      kit.box(BW, BH, 0.04, v(c.x - fx * 0.03, c.y, c.z - fz * 0.03), b.yaw, STEEL);
      for (const u of [-0.32, 0, 0.32]) kit.box(0.06, BH, 0.05, v(c.x + ax * BW * u - fx * 0.075, c.y, c.z + az * BW * u - fz * 0.075), b.yaw, STEEL);
      face(BW, BH, c, b.yaw, (i % 2) * bw, Math.floor(i / 2) * bh, bw, bh);
    });

    const group = new THREE.Group();
    group.matrixAutoUpdate = false;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, own: boolean) => {
      dropAfterUpload(geo);
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      m.userData.own = own;
      group.add(m);
    };
    if (kit.parts.length) add(mergeGeometries(kit.parts)!, signalMaterial(), false);
    if (faces.length) add(mergeGeometries(faces)!, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.5, metalness: 0 }), true);
    this.group.add(group);
    return { group, tex };
  }

  /** The median rail: a post every two metres with two yellow bands, two bars through them. */
  private rail(kit: Kit, cx: number, cz: number) {
    const R = this.railCell;
    const L = this.rails(Math.floor(((cx + 0.5) * CELL) / R), Math.floor(((cz + 0.5) * CELL) / R));
    const [x0, z0] = [cx * CELL, cz * CELL];
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    for (let i = 0; i < L.length; i += 8) {
      const [x, y, z, yaw, , len] = L.subarray(i, i + 8);
      if (x < x0 || x >= x0 + CELL || z < z0 || z >= z0 + CELL) continue;
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      for (const h of [0.52, 0.86]) kit.box(0.045, 0.07, len + 0.03, v(x, y + h, z), yaw, 0x9a7a35);
      const n = Math.max(1, Math.round(len / 2));
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) / n - 0.5) * len;
        const [px, pz] = [x + dx * u, z + dz * u];
        kit.cyl(0.05, 1.0, v(px, y, pz), 0x26282a, 8);
        kit.cyl(0.1, 0.05, v(px, y, pz), 0x26282a, 8);
        for (const h of [0.66, 0.93]) kit.cyl(0.056, 0.05, v(px, y + h, pz), 0xc3a13c, 8);
      }
      this.stats.rails++;
    }
  }
}
