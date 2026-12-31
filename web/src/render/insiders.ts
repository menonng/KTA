// People inside the ground-floor shops one looks into from the street (2026-12-25). The shops one can
// walk into have real people while they are built (play/walkin.ts, four at a time); every other
// glazed front near the player gets some here, at a card each: behind each pane stands somebody on
// a plane of their own depth, found by the view ray through the glass, so that they pass behind the
// piers as one walks by. No model, no light of the scene, one draw call.
//
// The figures are drawn once, in idle moments, from the crowd's own bodies and clips by a small
// rasterizer (skin, top and trousers in a channel each, dyed per person), so nothing is downloaded
// and no picture of anybody is used. How many stand in a shop is an estimate by trade and hour.
import * as THREE from 'three';
import type { HumanKind, People } from './humans';
import type { Front } from '../sim/companies';
import { hash, share } from '../sim/companies';
import { OPENINGS } from './openings';
import { terrainT, wallBase } from './terrain';

/** A front whose real inside stands behind it (play/walkin.ts, stores.ts, towers.ts): its people are real too. */
const built = (x: number, z: number) => OPENINGS.uOpenA.value.some((a, i) => i < OPENINGS.uOpenC.value.w && Math.hypot(a.x - x, a.y - z) < 2.5);
const openKey = () => OPENINGS.uOpenA.value.reduce((k, a, i) => (i < OPENINGS.uOpenC.value.w ? k + a.x * 3 + a.y : k), 0);

const CW = 96, CH = 192, COLS = 16;
/** The part of the figure a cell shows (m). */
const FW = 0.95, FH = 1.9;
const MOST = 420, REACH = 75;

export interface Pane {
  key: string;
  c: THREE.Vector3;
  t: THREE.Vector3;
  n: THREE.Vector3;
  hw: number;
  hh: number;
  shop: boolean;
}
export interface InsidersDeps {
  people: People;
  /** Shops open now. */
  shops(): readonly Front[];
  hour(): number;
  /** The façade's pane at a point of a wall (play/glass.ts). */
  paneAt(x: number, y: number, z: number): Pane | null;
  groundY(x: number, z: number): number;
  night: { value: number };
}

/** Customers at the busiest, and when (else: afternoon and early evening). */
const MEAL: [number, number][] = [[10, 0], [11.5, 0.5], [12.5, 1], [14, 0.4], [17, 0.4], [19, 1], [21, 0.6], [23, 0.2], [24, 0.1]];
const BAR: [number, number][] = [[0, 0.8], [2, 0.3], [4, 0], [16, 0], [18, 0.4], [21, 1], [24, 0.9]];
const DAY: [number, number][] = [[9, 0.1], [11, 0.3], [14, 0.7], [18, 1], [21, 0.7], [23, 0.2]];
const TRADE: Record<string, [n: number, h: [number, number][]]> = {};
for (const c of ['restaurant', 'korean', 'baekban', 'gukbap', 'food', 'chinese', 'mala', 'noodle', 'ramen', 'japanese', 'sushi', 'vietnamese', 'thai', 'western', 'italian', 'snack', 'tteokbokki', 'burger', 'brunch', 'mexican']) TRADE[c] = [4, MEAL];
for (const c of ['bbq', 'pocha', 'hof', 'bar', 'izakaya', 'chicken', 'pizza', 'club']) TRADE[c] = [5, BAR];
for (const c of ['cafe', 'bakery', 'dessert', 'tea', 'icecream', 'clothes', 'vintage', 'shoes', 'bag', 'cosmetics', 'gift', 'books', 'stationery', 'photobooth', 'mart', 'cvs', 'phone']) TRADE[c] = [4, DAY];

const TOPS = [0x1d1e22, 0x2b2d33, 0x4a4d52, 0xb9b4a8, 0xd6d2c6, 0x7a6a55, 0x35415a, 0x59604a, 0x6b3038, 0x8f959b];
const LEGS = [0x1b1c20, 0x24344e, 0x31456b, 0x3c3d42, 0x8c7c60, 0x55585d];
const SKINS = [0xc99b7c, 0xd8ab8b, 0xb98a6c, 0xc4977a];

/** Two figures per body, standing with something to do, a little turned: skin, top, trousers x shade. */
export function* figures(kinds: HumanKind[]): Generator<void, Uint8Array> {
  const W = CW * COLS, out = new Uint8Array(W * CH * 4), zb = new Float32Array(CW * CH);
  const acts = ['text', 'talk', 'carry', 'fold', 'bag', 'read', 'behind', 'pockets'];
  for (let cell = 0; cell < COLS; cell++) {
    const k = kinds[cell % kinds.length], g = k.lods[k.lods.length - 1];
    const pos = g.getAttribute('position'), nrm = g.getAttribute('normal'), bn = g.getAttribute('aBones'), wt = g.getAttribute('aWeights'), ix = g.getIndex()!;
    const an = k.anim.image.data as Float32Array, act = acts[(cell * 3 + (cell >> 3)) % acts.length];
    const row = (c: string, u: number) => (c in k.clipRow ? k.clipRow[c] + Math.floor(u * (k.clipFrames[c] - 1)) : k.clipRow.idle) * k.nb * 12;
    const lower = row('idle', 0.3), upper = row(act, 0.4), yaw = [0.5, -0.6, 2.4, 1.2, -1.3, 0.1, 3.0, -2.2][(cell * 5 + (cell >> 3)) % 8];
    const n = pos.count, P = new Float32Array(n * 3), S = new Float32Array(n), C = new Uint8Array(n), used = new Uint8Array(n);
    for (let i = 0; i < ix.count; i++) used[ix.getX(i)] = 1;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), hem = k.pivot(14).y - 0.02 - 0.05 * (cell % 3);
    for (let v = 0; v < n; v++) {
      if (!used[v]) continue;
      const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v), a = nrm.getX(v), b = nrm.getY(v), c = nrm.getZ(v);
      const p = [0, 0, 0], q = [0, 0, 0], sum = [0, 0, 0, 0];
      let arm = 0;
      for (let j = 0; j < 4; j++) {
        const w = wt.getComponent(v, j), B = bn.getComponent(v, j);
        if (w <= 0) continue;
        const m = (B >= 3 && B <= 13 ? upper : lower) + B * 12;
        for (let r = 0; r < 3; r++) {
          p[r] += w * (an[m + r * 4] * x + an[m + r * 4 + 1] * y + an[m + r * 4 + 2] * z + an[m + r * 4 + 3]);
          q[r] += w * (an[m + r * 4] * a + an[m + r * 4 + 1] * b + an[m + r * 4 + 2] * c);
        }
        if (B >= 6 && B <= 13) arm += w;
        sum[B === 5 ? 0 : B === 9 || B === 13 ? 1 : B >= 14 || B === 0 ? 2 : 3] += w;
      }
      P.set([p[0] * cy + p[2] * sy, p[1], p[2] * cy - p[0] * sy], v * 3);
      const nz = q[2] * cy - q[0] * sy;
      S[v] = 0.5 + 0.28 * Math.max(0, q[1]) + 0.22 * Math.max(0, nz);
      const e = k.eye.p, top = sum.indexOf(Math.max(...sum));
      C[v] = top === 0 ? (y > e.y + 0.045 || z < e.z - 0.085 ? 3 : 0) : top === 1 ? 0 : top === 2 ? 2 : sum[3] > 0.6 && arm > 0.5 ? 1 : 4;
    }
    zb.fill(-1e9);
    const px = (x: number) => (x / FW + 0.5) * CW, py = (y: number) => (y / FH) * CH;
    for (let i = 0; i < ix.count; i += 3) {
      const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
      const X = t.map((v) => px(P[v * 3])), Y = t.map((v) => py(P[v * 3 + 1])), Z = t.map((v) => P[v * 3 + 2]);
      const ar = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);
      if (Math.abs(ar) < 1e-6) continue;
      const kind = C[t[0]] === C[t[1]] ? C[t[0]] : C[t[2]], h = t.map((v) => pos.getY(v));
      for (let y = Math.max(0, Math.ceil(Math.min(...Y))); y <= Math.min(CH - 1, Math.max(...Y)); y++)
        for (let x = Math.max(1, Math.ceil(Math.min(...X))); x <= Math.min(CW - 2, Math.max(...X)); x++) {
          const b1 = ((x - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (y - Y[0])) / ar, b2 = ((X[1] - X[0]) * (y - Y[0]) - (x - X[0]) * (Y[1] - Y[0])) / ar, b0 = 1 - b1 - b2;
          if (b0 < 0 || b1 < 0 || b2 < 0) continue;
          const z = b0 * Z[0] + b1 * Z[1] + b2 * Z[2];
          if (z <= zb[y * CW + x]) continue;
          zb[y * CW + x] = z;
          const o = (y * W + cell * CW + x) * 4, body = kind === 4 || kind === 2, low = b0 * h[0] + b1 * h[1] + b2 * h[2] < hem, s = 255 * Math.min(1, b0 * S[t[0]] + b1 * S[t[1]] + b2 * S[t[2]]);
          out[o] = kind === 0 ? s : 0;
          out[o + 1] = kind === 1 || (body && !low) ? s : 0;
          out[o + 2] = body && low ? s : 0;
          out[o + 3] = 255;
        }
    }
    yield;
  }
  return out;
}

export class Insiders {
  readonly mesh: THREE.Mesh;
  private g = new THREE.InstancedBufferGeometry();
  private at = [1e9, 1e9, -1, 0];
  private work: Generator<void> | null = null;
  /** Panes of a shop front, found once. */
  private panes = new Map<string, Pane[]>();
  private A: THREE.InstancedBufferAttribute;
  private B: THREE.InstancedBufferAttribute;
  private C: THREE.InstancedBufferAttribute;
  private D: THREE.InstancedBufferAttribute;
  readonly stats = { shops: 0, people: 0, cards: 0 };

  private constructor(private d: InsidersDeps, tex: THREE.DataTexture) {
    const q = new THREE.PlaneGeometry(2, 2);
    this.g.setIndex(q.index);
    this.g.setAttribute('position', q.getAttribute('position'));
    const attr = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n).setUsage(THREE.DynamicDrawUsage);
    this.g.setAttribute('aAt', (this.A = attr(4))); // pane's middle, half width
    this.g.setAttribute('aDir', (this.B = attr(4))); // along the wall (x, z), half height, the feet under the middle
    this.g.setAttribute('aWho', (this.C = attr(4))); // along, depth, cell, height
    this.g.setAttribute('aDye', (this.D = attr(3))); // skin, top, trousers as packed colours
    this.g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      uniforms: { uTex: { value: tex }, uNight: d.night },
      vertexShader: /* glsl */ `
        #include <common>
        #include <kta_warp_vertex>
        attribute vec4 aAt, aDir, aWho; attribute vec3 aDye;
        varying vec2 vP; varying vec3 vRay; flat varying vec4 vWho; flat varying vec2 vPane; flat varying vec3 vS, vT, vL;
        vec3 un(float c) { vec3 k = floor(vec3(mod(c / 65536.0, 256.0), mod(c / 256.0, 256.0), mod(c, 256.0))) / 255.0; return k * k; }
        void main() {
          vec3 t = vec3(aDir.x, 0.0, aDir.y), n = vec3(-aDir.y, 0.0, aDir.x);
          vP = position.xy * vec2(aAt.w, aDir.z);
          vec3 p = aAt.xyz + t * vP.x + vec3(0.0, vP.y, 0.0);
          vec3 r = p - ktaCam;
          vRay = vec3(dot(r, t), r.y, dot(r, n));
          vWho = aWho; vPane = vec2(aDir.w, aDir.z);
          vS = un(aDye.x); vT = un(aDye.y); vL = un(aDye.z);
          gl_Position = projectionMatrix * viewMatrix * ktaBend(vec4(p, 1.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTex; uniform float uNight;
        varying vec2 vP; varying vec3 vRay; flat varying vec4 vWho; flat varying vec2 vPane; flat varying vec3 vS, vT, vL;
        void main() {
          // On through the glass to the plane the person stands on.
          vec2 q = vP + vRay.xy * (vWho.y / max(0.05, abs(vRay.z)));
          vec2 uv = vec2((q.x - vWho.x) / (${FW.toFixed(2)} * vWho.w) + 0.5, (q.y + vPane.x) / (${FH.toFixed(2)} * vWho.w));
          bool out_ = uv.x < 0.01 || uv.x > 0.99 || uv.y < 0.0 || uv.y > 1.0;
          vec4 s = textureLod(uTex, vec2((vWho.z + clamp(uv.x, 0.0, 1.0)) / ${COLS.toFixed(1)}, clamp(uv.y, 0.0, 1.0)), 0.0);
          if (out_ || s.a < 0.5) discard;
          vec3 c = vS * s.r + vT * s.g + vL * s.b + vec3(0.012);
          // The room's light: by day it is darker in there than out here, after dark it is lit.
          float deep = exp(-vWho.y * 0.22);
          c *= mix(0.34 + 0.4 * deep, 0.62, uNight) * vec3(1.0, 0.95, 0.88);
          // the glass before them: a veil of the street in it by day, more at a slant
          float slant = 1.0 - abs(vRay.z) / max(0.001, length(vRay));
          c = mix(c, vec3(0.2, 0.22, 0.24), (0.12 + 0.5 * slant * slant) * (1.0 - uNight));
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(this.g, m);
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.name = 'surface:insiders';
  }

  /** Draws the figures a cell at a time between frames, then the layer is there. */
  static async make(d: InsidersDeps): Promise<Insiders | null> {
    const kinds = d.people.crowdLayers.map((l) => l.kind).filter((k, i, a) => k.style !== 'child' && k.clipRow.text !== undefined && a.findIndex((q) => q.variant === k.variant) === i).slice(0, 12);
    if (!kinds.length) return null;
    const it = figures(kinds);
    let r = it.next();
    while (!r.done) {
      await new Promise((f) => setTimeout(f, 30));
      r = it.next();
    }
    const tex = new THREE.DataTexture(r.value, CW * COLS, CH);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return new Insiders(d, tex);
  }

  private glassOf(f: Front, key: string): Pane[] {
    let l = this.panes.get(key);
    if (l) return l;
    this.panes.set(key, (l = []));
    const tx = Math.cos(f.yaw), tz = -Math.sin(f.yaw), y = this.d.groundY(f.x + Math.sin(f.yaw) * 0.6, f.z + Math.cos(f.yaw) * 0.6);
    for (let u = -f.w / 2 + 0.2; u < f.w / 2; u += 0.45) {
      const p = this.d.paneAt(f.x + tx * u, y + 1.45, f.z + tz * u);
      if (p?.shop && p.hw > 0.25 && p.hh > 0.5 && !l.some((q) => q.key === p.key)) l.push(p);
    }
    return l;
  }

  private *fill(px: number, pz: number, hour: number): Generator<void> {
    let n = 0, shops = 0, who = 0;
    const list = this.d.shops().map((f) => ({ f, d: Math.hypot(f.x - px, f.z - pz) })).filter((q) => q.d < REACH).sort((a, b) => a.d - b.d);
    yield;
    const A = new Float32Array(MOST * 4), B = new Float32Array(MOST * 4), C = new Float32Array(MOST * 4), D = new Float32Array(MOST * 3);
    for (const { f } of list) {
      const s = (Math.round(f.x * 10) * 7919 + Math.round(f.z * 10) * 104729) | 0, [most, h] = TRADE[f.cat] ?? [2, DAY];
      if (built(f.x, f.z)) continue;
      const panes = this.glassOf(f, `${s}`);
      if (panes.length) {
        shops++;
        const room = Math.min(2.2, f.w / 4) * 1.0, m = Math.min(1 + Math.floor(room * 2), 1 + Math.floor(most * share(h, hour) * (0.5 + hash(s, 1)) + hash(s, 2) * 0.7));
        for (let k = 0; k < m; k++) {
          who++;
          const u = (hash(s, k * 7 + 3) - 0.5) * (f.w - 0.7), deep = k ? 0.7 + hash(s, k * 7 + 4) * 2.4 : 2.1;
          for (const p of panes) {
            const along = p.t.x * Math.cos(f.yaw) - p.t.z * Math.sin(f.yaw) > 0 ? 1 : -1;
            const cu = (p.c.x - f.x) * Math.cos(f.yaw) - (p.c.z - f.z) * Math.sin(f.yaw), rel = (u - cu) * along;
            if (Math.abs(rel) > p.hw + 0.5 + deep * 1.3 || n >= MOST) continue;
            // (n of the shader is t turned a quarter: which way that points does not matter to it)
            const lift = wallBase(p.c.x - p.n.x * 0.9, p.c.z - p.n.z * 0.9, p.c.y, p.c.x, p.c.z) - terrainT(p.c.x, p.c.z), foot = this.d.groundY(p.c.x + p.n.x * 0.6, p.c.z + p.n.z * 0.6);
            A.set([p.c.x + p.n.x * 0.012, p.c.y + lift, p.c.z + p.n.z * 0.012, p.hw - 0.03], n * 4);
            B.set([p.t.x, p.t.z, p.hh - 0.03, p.c.y - foot - 0.02], n * 4);
            C.set([rel, deep, Math.floor(hash(s, k * 7 + 5) * COLS), 0.94 + 0.09 * hash(s, k * 7 + 6)], n * 4);
            D.set([SKINS[Math.floor(hash(s, k + 60) * SKINS.length)], TOPS[Math.floor(hash(s, k + 70) * TOPS.length)], LEGS[Math.floor(hash(s, k + 80) * LEGS.length)]], n * 3);
            n++;
          }
        }
      }
      yield;
    }
    for (const [t, a] of [[this.A, A], [this.B, B], [this.C, C], [this.D, D]] as const) (t.array as Float32Array).set(a), (t.needsUpdate = true);
    this.g.instanceCount = n;
    Object.assign(this.stats, { shops, people: who, cards: n });
  }

  /** Every frame: looks again after a few steps or a quarter of an hour, a millisecond at a time. */
  update(px: number, pz: number) {
    if (this.work) {
      const t0 = performance.now();
      while (performance.now() - t0 < 1) if (this.work.next().done) return void (this.work = null);
      return;
    }
    const slot = Math.floor(this.d.hour() * 4), open = openKey();
    if (Math.hypot(px - this.at[0], pz - this.at[1]) < 8 && slot === this.at[2] && open === this.at[3]) return;
    this.at = [px, pz, slot, open];
    if (this.panes.size > 4000) this.panes.clear();
    this.work = this.fill(px, pz, this.d.hour());
  }
}
