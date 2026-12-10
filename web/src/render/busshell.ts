// The one city bus the player can walk into (sim/busride.ts), drawn on its own instead of in the
// instanced traffic: the same parts and materials as the instanced bus (so no new shader
// program), with three changes.
//   - The two doors are cut out of the body and its glass and drawn as four separate leaves that
//     open: outward-swinging plug doors (the leaves push out and slide along the body to either
//     side of the opening, as on Seoul's low-floor city buses).
//   - Every outer face above the floor gets an inward-facing copy, so from inside the window
//     pillars, door frames, door leaves and the glass are there (the model is a single-sided shell:
//     seen from inside the window frames used to vanish). Painted parts of the copy are grey trim.
//   - The card readers' screens light up for a moment when the hero taps (a small overlay).
// Model frame (render/businterior.ts): +z forward, +x the driver's side, doors on -x, y up.
import * as THREE from 'three';
import { carParts } from './cars';
import { damageAttributes } from './damage';
import { BUS_READERS } from './businterior';
import { CAR_HALF, sizeOf, type CarInst } from './traffic';

/** Door openings in the model's skin (z0, z1, split between the two leaves) and their height. */
const CUT: { z0: number; z1: number; mid: number }[] = [
  { z0: 3.4, z1: 4.62, mid: 4.01 },
  { z0: -2.4, z1: -1.18, mid: -1.79 },
];
const CUT_Y0 = 0.46, CUT_Y1 = 2.7, CUT_X = -1.1;
/** Grey of the painted panels seen from inside (door and pillar trim). */
const TRIM = new THREE.Color(0xb4b6b1);

type Vtx = number[];

interface Layout {
  names: string[];
  sizes: number[];
  /** Offset of position / normal in a vertex record. */
  pos: number;
  nrm: number;
  stride: number;
}

/** Non-instanced attributes of a geometry as one record per vertex (non-indexed). */
function records(src: THREE.BufferGeometry): { lay: Layout; tris: Vtx[][] } {
  const g = src.index ? src.toNonIndexed() : src;
  const names: string[] = [], sizes: number[] = [];
  for (const [n, a] of Object.entries(g.attributes)) {
    if ((a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute) continue;
    names.push(n);
    sizes.push(a.itemSize);
  }
  let off = 0;
  const offs = sizes.map((s) => ((off += s), off - s));
  const lay: Layout = { names, sizes, pos: offs[names.indexOf('position')], nrm: names.includes('normal') ? offs[names.indexOf('normal')] : -1, stride: off };
  const n = g.getAttribute('position').count;
  const tris: Vtx[][] = [];
  for (let t = 0; t + 2 < n; t += 3) {
    const tri: Vtx[] = [];
    for (let k = 0; k < 3; k++) {
      const v: Vtx = [];
      names.forEach((nm) => {
        const a = g.getAttribute(nm);
        for (let c = 0; c < a.itemSize; c++) v.push(a.getComponent(t + k, c));
      });
      tri.push(v);
    }
    tris.push(tri);
  }
  return { lay, tris };
}

function build(lay: Layout, tris: Vtx[][]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const n = tris.length * 3;
  let off = 0;
  lay.names.forEach((nm, i) => {
    const sz = lay.sizes[i];
    const f = new Float32Array(n * sz);
    let w = 0;
    for (const t of tris) for (const v of t) for (let c = 0; c < sz; c++) f[w++] = v[off + c];
    g.setAttribute(nm, new THREE.BufferAttribute(f, sz));
    off += sz;
  });
  g.computeBoundingSphere();
  return g;
}

/** Sutherland–Hodgman: the part of a convex polygon with component `k` <= v, and the part above. */
function split(poly: Vtx[], k: number, v: number): [Vtx[], Vtx[]] {
  const lo: Vtx[] = [], hi: Vtx[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = a[k] - v, db = b[k] - v;
    (da <= 0 ? lo : hi).push(a);
    if (da <= 0 !== db <= 0) {
      const t = da / (da - db);
      const m = a.map((x, j) => x + (b[j] - x) * t);
      lo.push(m);
      hi.push(m.slice());
    }
  }
  return [lo, hi];
}

function fan(poly: Vtx[], out: Vtx[][], lay: Layout) {
  if (poly.length < 3) return;
  if (lay.nrm >= 0)
    for (const v of poly) {
      const l = Math.hypot(v[lay.nrm], v[lay.nrm + 1], v[lay.nrm + 2]) || 1;
      for (let c = 0; c < 3; c++) v[lay.nrm + c] /= l;
    }
  for (let i = 1; i + 1 < poly.length; i++) out.push([poly[0], poly[i], poly[i + 1]]);
}

/**
 * Cut the door openings out of a skin: what stays, and the four leaves (door 0 leaf 0 / 1, door 1
 * leaf 0 / 1; leaf 0 is the rear half).
 */
function cutDoors(lay: Layout, tris: Vtx[][]): { keep: Vtx[][]; leaves: Vtx[][][] } {
  const keep: Vtx[][] = [];
  const leaves: Vtx[][][] = [[], [], [], []];
  const X = lay.pos, Y = lay.pos + 1, Z = lay.pos + 2;
  for (const t of tris) {
    if (!t.every((v) => v[X] < CUT_X)) {
      keep.push(t);
      continue;
    }
    let rest: Vtx[] = t;
    for (let d = 0; d < CUT.length && rest.length >= 3; d++) {
      const c = CUT[d];
      if (rest.every((v) => v[Z] <= c.z0) || rest.every((v) => v[Z] >= c.z1)) continue;
      const [below, a] = split(rest, Z, c.z0);
      fan(below, keep, lay);
      const [mid, above] = split(a, Z, c.z1);
      fan(above, keep, lay);
      const [low, b] = split(mid, Y, CUT_Y0);
      fan(low, keep, lay);
      const [door, top] = split(b, Y, CUT_Y1);
      fan(top, keep, lay);
      const [l0, l1] = split(door, Z, c.mid);
      fan(l0, leaves[d * 2], lay);
      fan(l1, leaves[d * 2 + 1], lay);
      rest = [];
    }
    if (rest.length >= 3) keep.push(rest as Vtx[]);
  }
  return { keep, leaves };
}

/**
 * Inward-facing copies of outer faces (winding and normal flipped, 12 mm in): of the faces above
 * the floor that look away from the bus's middle (the floor's underside and the like stay out).
 */
function inner(lay: Layout, tris: Vtx[][], all = false): Vtx[][] {
  const out: Vtx[][] = [];
  const P = lay.pos, N = lay.nrm;
  if (N < 0) return out;
  for (const t of tris) {
    const cx = (t[0][P] + t[1][P] + t[2][P]) / 3, cy = (t[0][P + 1] + t[1][P + 1] + t[2][P + 1]) / 3, cz = (t[0][P + 2] + t[1][P + 2] + t[2][P + 2]) / 3;
    const nx = t[0][N] + t[1][N] + t[2][N], ny = t[0][N + 1] + t[1][N + 1] + t[2][N + 1], nz = t[0][N + 2] + t[1][N + 2] + t[2][N + 2];
    if (!all && (cy < 0.9 || cy > 3.0)) continue;
    // outward: along the way from the bus's axis (scaled to its box) to the face
    if (nx * (cx / 1.25) + ny * ((cy - 1.6) / 1.5) * 0.5 + nz * (cz / 5.5) <= 0.15 * Math.hypot(nx, ny, nz)) continue;
    const f = [t[0], t[2], t[1]].map((v) => {
      const w = v.slice();
      for (let c = 0; c < 3; c++) {
        w[N + c] = -v[N + c];
        w[P + c] = v[P + c] - v[N + c] * 0.012;
      }
      return w;
    });
    out.push(f);
  }
  return out;
}

interface Piece {
  mesh: THREE.InstancedMesh;
  /** -1: static; 0..3: a door leaf (door * 2 + leaf). */
  leaf: number;
  /** Inside copy: grey trim instead of the livery. */
  trim: boolean;
  spin?: THREE.InstancedBufferAttribute;
  route?: THREE.InstancedBufferAttribute;
  dmg?: ReturnType<typeof damageAttributes>;
}

/** The screens of the four readers (lit for a moment after a tap). */
const READER_ROWS = ['in', 'out', 'no'] as const;
export type ReaderShow = (typeof READER_ROWS)[number];

export class BusShell {
  readonly group = new THREE.Group();
  private pieces: Piece[] = [];
  private built = false;
  private m = new THREE.Matrix4();
  private m2 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  private col = new THREE.Color();
  /** Model to world of the bus as last drawn. */
  readonly pose = new THREE.Matrix4();
  private screen: THREE.Mesh | null = null;
  private screenMat: THREE.MeshBasicMaterial | null = null;
  private screenTex: THREE.CanvasTexture | null = null;
  private show: { r: number; kind: ReaderShow; t: number; note: string } | null = null;

  constructor(private night: { value: number }) {
    this.group.matrixAutoUpdate = false;
    this.group.visible = false;
  }

  private build() {
    this.built = true;
    const parts = carParts(this.night).get('bus')?.near ?? [];
    const add = (geo: THREE.BufferGeometry, p: { mat: THREE.Material; tint: boolean; shadow: boolean; spin?: boolean; route?: boolean }, leaf: number, trim: boolean) => {
      if (!geo.getAttribute('position').count) return;
      const piece: Piece = { mesh: null as unknown as THREE.InstancedMesh, leaf, trim };
      const mk = (n: number) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(n), n);
        a.setUsage(THREE.DynamicDrawUsage);
        return a;
      };
      if (p.spin) geo.setAttribute('aSpin', (piece.spin = mk(1)));
      if (p.route) geo.setAttribute('aRoute', (piece.route = mk(1)));
      // (as CarLayer: every part but the wheels reads the crush attributes)
      if (!p.spin) piece.dmg = damageAttributes(geo, 1);
      const mesh = new THREE.InstancedMesh(geo, p.mat, 1);
      mesh.frustumCulled = false;
      mesh.castShadow = p.shadow && !trim;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (p.tint) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
      piece.mesh = mesh;
      this.group.add(mesh);
      this.pieces.push(piece);
    };
    for (const p of parts) {
      const body = !!(p.mat as THREE.Material & { defines?: Record<string, string> }).defines?.KTA_BUS;
      const glass = !!p.geo.getAttribute('aLit');
      if (!body && !glass) {
        const { lay, tris } = records(p.geo);
        add(build(lay, tris), p, -1, false);
        continue;
      }
      const { lay, tris } = records(p.geo);
      const { keep, leaves } = cutDoors(lay, tris);
      add(build(lay, keep), p, -1, false);
      add(build(lay, inner(lay, keep)), p, -1, body);
      leaves.forEach((l, i) => {
        add(build(lay, l), p, i, false);
        add(build(lay, inner(lay, l, true)), p, i, body);
      });
    }
  }

  /** Light reader r's screen: boarding / alighting accepted, or refused. */
  tap(r: number, kind: ReaderShow, note = '') {
    this.show = { r, kind, t: 0, note };
    if (!this.screen) {
      const cv = document.createElement('canvas');
      cv.width = 128;
      cv.height = 160;
      this.screenTex = new THREE.CanvasTexture(cv);
      this.screenTex.colorSpace = THREE.SRGBColorSpace;
      this.screenMat = new THREE.MeshBasicMaterial({ map: this.screenTex, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      this.screen = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.screenMat);
      this.screen.matrixAutoUpdate = false;
      this.screen.frustumCulled = false;
      this.group.add(this.screen);
    }
    // The reader's face as Korean bus readers show a tap (reference photos): a dark LED window with
    // red seven-segment-style lines (what was done, then the amount or balance the card gave), the
    // card target under it with its lamp lit green; refused: the red card with an X and English.
    // a fresh canvas texture per tap (taps are rare; an in-place canvas update did not always reach
    // the GPU in the software renderer)
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 160;
    const g = cv.getContext('2d')!;
    const ok = kind !== 'no';
    g.fillStyle = '#25282c';
    g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#0b0b0c';
    g.fillRect(8, 8, 112, 70);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (ok) {
      g.fillStyle = '#ff3b22';
      g.shadowColor = '#ff2a10';
      g.shadowBlur = 6;
      g.font = 'bold 22px monospace';
      g.fillText(kind === 'in' ? '승차' : '하차', 64, 30);
      g.font = 'bold 15px monospace';
      g.fillText((note.match(/[\d,]+원?/)?.[0] ?? '').slice(0, 10) || 'OK', 64, 58);
      g.shadowBlur = 0;
    } else {
      // red card, white X
      g.fillStyle = '#d4291c';
      g.fillRect(34, 14, 60, 40);
      g.strokeStyle = '#ffffff';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(50, 20);
      g.lineTo(78, 48);
      g.moveTo(78, 20);
      g.lineTo(50, 48);
      g.stroke();
      g.fillStyle = '#ffd6cf';
      g.font = 'bold 11px sans-serif';
      g.fillText('CARD ERROR', 64, 68);
    }
    // the card target plate and its lamp
    g.fillStyle = '#34383d';
    g.fillRect(14, 88, 100, 64);
    g.strokeStyle = '#e1bd3c';
    g.lineWidth = 3;
    g.strokeRect(30, 100, 68, 42);
    g.fillStyle = '#e1bd3c';
    g.font = 'bold 13px sans-serif';
    g.fillText('티마니', 64, 121);
    g.fillStyle = ok ? '#5dff9e' : '#ff5a4a';
    g.beginPath();
    g.arc(108, 96, 5, 0, Math.PI * 2);
    g.fill();
    const old = this.screenTex!;
    this.screenTex = new THREE.CanvasTexture(cv);
    this.screenTex.colorSpace = THREE.SRGBColorSpace;
    this.screenMat!.map = this.screenTex;
    old.dispose();
  }

  /**
   * Draw the bus `c` at (x, z, yaw) with its doors open by `open` (front, middle: 0..1), or hide
   * the shell (c null).
   */
  draw(c: CarInst | null, x: number, z: number, yaw: number, open: [number, number], dt: number) {
    if (!c) {
      this.group.visible = false;
      return;
    }
    if (!this.built) this.build();
    this.group.visible = true;
    const sc = sizeOf(c);
    this.q.setFromAxisAngle(this.up, yaw);
    this.pose.compose(this.v.set(x, c.y ?? 0, z), this.q, this.s.setScalar(sc));
    const d = c.dmg;
    for (const p of this.pieces) {
      if (p.leaf < 0) p.mesh.setMatrixAt(0, this.pose);
      else {
        // plug door: out first, then along the body to the side of the opening
        const k = open[p.leaf >> 1];
        const out = Math.min(1, k * 2.5), slide = Math.max(0, (k - 0.25) / 0.75);
        const e = slide * slide * (3 - 2 * slide);
        const c0 = CUT[p.leaf >> 1];
        const w = (c0.z1 - c0.z0) / 2;
        const dir = p.leaf & 1 ? 1 : -1;
        this.m2.makeTranslation(-0.1 * out, 0, dir * e * (w - 0.05));
        p.mesh.setMatrixAt(0, this.m.multiplyMatrices(this.pose, this.m2));
      }
      p.mesh.instanceMatrix.needsUpdate = true;
      if (p.mesh.instanceColor) {
        p.mesh.setColorAt(0, p.trim ? TRIM : this.col.setHex(c.color));
        p.mesh.instanceColor.needsUpdate = true;
      }
      if (p.spin) {
        p.spin.setX(0, (c.roll ?? 0) / (0.5 * sc));
        p.spin.needsUpdate = true;
      }
      if (p.route) {
        p.route.setX(0, c.route ?? 0);
        p.route.needsUpdate = true;
      }
      if (p.dmg) {
        if (d) {
          p.dmg.dmg.setXYZW(0, d[0], d[1], d[2], d[3]);
          p.dmg.pos.setXYZW(0, d[4], d[5], d[6], d[7]);
        } else p.dmg.dmg.setXYZW(0, 0, 0, 0, 0);
        p.dmg.box.setXYZW(0, CAR_HALF[c.t][0], CAR_HALF[c.t][1], c.glassBits ?? 0, c.glassWeb ?? 0);
        p.dmg.dmg.needsUpdate = p.dmg.pos.needsUpdate = p.dmg.box.needsUpdate = true;
      }
    }
    if (this.screen) {
      const sh = this.show;
      if (sh) sh.t += dt;
      const on = !!sh && sh.t < 1.6;
      this.screen.visible = on;
      if (on) {
        const r = BUS_READERS[sh.r];
        // plane facing the reader's normal, 4 mm off its face
        const n = this.v.set(r.nx, r.ny, r.nz);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
        if (r.ny > 0.5) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2));
        this.m2.compose(new THREE.Vector3(r.x + r.nx * 0.004, r.y + r.ny * 0.004, r.z + r.nz * 0.004), q, new THREE.Vector3(r.w * 0.92, r.h * 0.92, 1));
        this.screen.matrix.multiplyMatrices(this.pose, this.m2);
        this.screen.matrixWorldNeedsUpdate = true;
      } else if (sh) this.show = null;
    }
  }

  /** The shell's mesh count (debug). */
  get parts() {
    return this.pieces.length;
  }
}
