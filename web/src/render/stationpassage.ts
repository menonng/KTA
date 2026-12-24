// What stands in the transfer passages besides their walls (station.ts, from the core's
// F_RIDE, F_WALKWAY and F_PORTAL features): escalators drawn step by step, moving walkways whose
// belts run (`runBelts`), the shaft an elevated station sends down through the street, handrails
// and the vaulted ceilings. Set out from photographs of 홍대입구, 디지털미디어시티, 삼각지, 충정로
// and 종로3가 (looked at only).

import * as THREE from 'three';

interface BuilderLike {
  readonly discard: boolean;
  extra: THREE.BufferGeometry[];
  quad(a: number[], b: number[], c: number[], d: number[], ua: number[], ub: number[], uc: number[], ud: number[], r?: number[][], nrm?: number[][]): void;
  box(x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, uvScale?: number, uvScaleV?: number): void;
}
export interface PassageMats { steel: BuilderLike; rubber: BuilderLike; glass: BuilderLike; tread: BuilderLike; pallet: BuilderLike; post: BuilderLike }

function canvas(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
/** Ribbed die-cast plate, ribs along v; `edge`: yellow demarcation lines at the sides and the leading edge (an escalator's step). */
const ribbed = (edge: boolean) => canvas(256, 128, (g) => {
  g.fillStyle = '#26282a';
  g.fillRect(0, 0, 256, 128);
  for (let x = 0; x < 256; x += 4) {
    g.fillStyle = edge ? '#63676a' : '#84888b';
    g.fillRect(x, 0, 2, 128);
  }
  let s = 11;
  for (let i = 0; i < 500; i++) {
    s = (s * 16807) % 2147483647;
    g.fillStyle = `rgba(30,28,26,${0.08 + (s % 90) / 700})`;
    g.fillRect(s % 256, (s >> 8) % 128, 2 + (s % 9), 2);
  }
  if (edge) {
    g.fillStyle = 'rgba(214,168,40,0.92)';
    g.fillRect(0, 0, 9, 128);
    g.fillRect(247, 0, 9, 128);
    g.fillRect(0, 118, 256, 10);
  } else {
    // the joint between two pallets
    g.fillStyle = '#0f1011';
    g.fillRect(0, 0, 256, 3);
  }
});
/** How far the steps have come, in steps (0-1): every step stands where the next one stood when it wraps. */
const uSteps = { value: 0 };
/** The steps climb by their aRef (metres to the next step; zero for what stands still). */
export const treadMaterial = () => {
  const m = new THREE.MeshStandardMaterial({ map: ribbed(true), roughness: 0.5, metalness: 0.3 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSteps = uSteps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aRef;\nuniform float uSteps;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += aRef.xyz * uSteps;');
  };
  m.customProgramCacheKey = () => 'kta-tread';
  return m;
};
export const palletMaterial = () => new THREE.MeshStandardMaterial({ map: ribbed(false), roughness: 0.45, metalness: 0.3 });
/** White post with a black head and foot at the ends of a walkway (its sheet: the whole height once). */
export const postMaterial = () => new THREE.MeshStandardMaterial({
  roughness: 0.4,
  map: canvas(128, 256, (g) => {
    g.fillStyle = '#e8e9e7';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#1d1f21';
    g.fillRect(0, 0, 128, 34);
    g.fillRect(0, 226, 128, 30);
    g.fillStyle = '#2f3336';
    for (let i = 0; i < 9; i++) g.fillRect(20 + (i % 2) * 4, 60 + i * 15, 58 - (i * 7) % 24, 4);
    g.fillStyle = '#d8a522';
    g.fillRect(20, 44, 26, 10);
  }),
});

const PALLET = 0.4;
/** What they do (m/s; kta-core subway.rs WALKWAY_V, RIDE_V along the slope), and a step's length along the slope. */
const WALKWAY_V = 0.67, RIDE_V = 0.5, STEP = 0.4 * Math.hypot(1, 0.577);
/** The belts and the steps run on by `dt` seconds. */
export function runBelts(mat: THREE.Material | undefined, dt: number) {
  uSteps.value = (uSteps.value + (dt * RIDE_V) / STEP) % 1;
  const m = dt * WALKWAY_V;
  const t = (mat as THREE.MeshStandardMaterial | undefined)?.map;
  if (t) t.offset.y = (t.offset.y - m / PALLET) % 1;
}

type At = (u: number, v: number) => [number, number];

/** A length of rubber handrail bent round the end of a balustrade, and the half disc of panel inside it. */
function newel(M: PassageMats, side: BuilderLike, at: At, yaw: number, u: number, v: number, y: number, e: number, r: number, rail: boolean) {
  const [x, z] = at(u, v), turn = yaw + (e > 0 ? 0 : Math.PI);
  if (rail) M.rubber.extra.push(new THREE.TorusGeometry(r, 0.036, 6, 12, Math.PI).toNonIndexed().rotateZ(-Math.PI / 2).rotateY(-Math.PI / 2).rotateY(turn).translate(x, y, z));
  const d = new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.03, 14, 1, false, 0, Math.PI).toNonIndexed();
  side.extra.push(d.rotateZ(Math.PI / 2).rotateY(turn).translate(x, y, z));
}

/** Moving walkways `a` long, sides of glass, or of steel (`solid`): a pair side by side, or one at each wall of a passage `b` wide; or `lanes`: each belt's middle across and its way (+1: towards +z). */
export function walkway(M: PassageMats, at: At, y: number, yaw: number, a: number, solid: boolean, b = 3, lanes?: [number, number][]) {
  // (of a pair the belt on local x < 0 runs towards +z)
  const L = a / 2, off = Math.max(1.5, b / 2) - 0.75, belts = lanes ?? [[-off, 1], [off, -1]];
  const rails = belts.flatMap(([m]) => [m - 0.75, m + 0.75]).filter((u, i, r) => r.findIndex((q) => Math.abs(q - u) < 0.02) === i);
  for (const [mid, way] of belts) {
    const u0 = mid - 0.52, u1 = u0 + 1.04, V = (v: number) => (way * v) / PALLET, Y = y + 0.03;
    const p = (u: number, v: number) => { const [x, z] = at(u, v); return [x, Y, z]; };
    const n = Math.ceil(a / 8);
    for (let i = 0; i < n; i++) {
      const v0 = -L + (i * a) / n, v1 = v0 + a / n;
      M.pallet.quad(p(u0, v1), p(u1, v1), p(u1, v0), p(u0, v0), [0, V(v1)], [1, V(v1)], [1, V(v0)], [0, V(v0)]);
    }
    for (const w of [-1, 1]) {
      const [x, z] = at(mid, w * (L + 0.5));
      M.steel.box(x, y + 0.018, z, yaw, 1.3, 0.036, 1.02, 0.7);
      // the comb: yellow teeth where the belt goes under the plate
      const [cx, cz] = at(mid, w * (L - 0.04));
      M.tread.box(cx, y + 0.036, cz, yaw, 1.04, 0.012, 0.12, 6);
    }
  }
  for (const u of rails) {
    const [x, z] = at(u, 0), R = 0.33, yc = y + 0.62;
    // skirting and deck, panel, handrail; round ends
    M.steel.box(x, y + 0.13, z, yaw, 0.36, 0.26, a + 0.5, 0.7);
    if (solid) M.steel.box(x, y + 0.59, z, yaw, 0.12, 0.66, a, 0.7);
    else M.glass.box(x, y + 0.59, z, yaw, 0.03, 0.66, a);
    M.rubber.box(x, yc + R, z, yaw, 0.08, 0.06, a, 0.5);
    M.steel.box(x, yc + R - 0.045, z, yaw, 0.05, 0.03, a, 0.7);
    for (const w of [-1, 1]) {
      newel(M, solid ? M.steel : M.glass, at, yaw, u, w * L, yc, w, R, true);
      const [px, pz] = at(u, w * (L + 1.15));
      M.post.extra.push(new THREE.CylinderGeometry(0.085, 0.085, 0.92, 12).toNonIndexed().rotateY(yaw).translate(px, y + 0.46, pz));
    }
  }
}

/** Escalators, `run` along yaw, climbing `rise`, about at(0, 0), low floor y: `lanes` are the middles across and whether each climbs (a pair by default). */
export function escalators(M: PassageMats, at: At, y: number, yaw: number, run: number, rise: number, solid: boolean, lanes: [number, boolean][] = [[-0.6, true], [0.6, false]]) {
  const slope = Math.atan2(rise, run), lenS = Math.hypot(run, rise), n = Math.max(2, Math.round(run / 0.4)), d = run / n, h = rise / n;
  const lean = (BF: BuilderLike, w: number, hgt: number, u: number, up: number, len = lenS) => {
    const [x, z] = at(u, 0);
    BF.extra.push(new THREE.BoxGeometry(w, hgt, len).toNonIndexed().rotateX(-slope).rotateY(yaw).translate(x, y + rise / 2 + up, z));
  };
  for (const [mid, climbs] of lanes) {
    const e = climbs ? -1 : 1;
    const u0 = mid - 0.48, u1 = u0 + 0.96;
    const p = (u: number, v: number, yy: number) => { const [x, z] = at(u, v); return [x, yy, z]; };
    // (the lane on local x < 0 climbs; one step more than the flight has, coming out from under
    // the plate at one end as the last goes under the other)
    const [ox, oz] = at(0, 0), [dx, dz] = at(0, -e * d), mv = [dx - ox, -e * h, dz - oz, 0], R = [mv, mv, mv, mv];
    for (let k = e < 0 ? -1 : 0; k < (e < 0 ? n : n + 1); k++) {
      const v0 = -run / 2 + k * d, v1 = v0 + d, yt = y + k * h;
      M.tread.quad(p(u0, v1, yt), p(u1, v1, yt), p(u1, v0, yt), p(u0, v0, yt), [0, 1], [1, 1], [1, 0], [0, 0], R);
      M.tread.quad(p(u1, v0, yt - h), p(u0, v0, yt - h), p(u0, v0, yt), p(u1, v0, yt), [1, 0.05], [0, 0.05], [0, 0.9], [1, 0.9], R);
    }
    // The truss under the steps, clad in stainless: from the platform below one sees its soffit.
    lean(M.steel, 1.16, 0.7, mid, -0.56 / Math.cos(slope));
    for (const s of [-0.55, 0.55]) {
      const u = mid + s;
      lean(M.steel, 0.09, 0.34, u, 0.1);
      lean(solid ? M.steel : M.glass, solid ? 0.08 : 0.03, 0.72, u, 0.58);
      lean(M.rubber, 0.08, 0.06, u, 0.98);
      // level ends of the balustrade over the landings
      for (const w of [-1, 1]) {
        const yy = w < 0 ? y : y + rise, v = w * (run / 2 + 0.35), [x, z] = at(u, v), R = 0.33;
        M.steel.box(x, yy + 0.13, z, yaw, 0.09, 0.26, 0.8, 0.7);
        (solid ? M.steel : M.glass).box(x, yy + 0.6, z, yaw, solid ? 0.08 : 0.03, 0.68, 0.7);
        M.rubber.box(x, yy + 0.63 + R, z, yaw, 0.08, 0.06, 0.72, 0.5);
        newel(M, solid ? M.steel : M.glass, at, yaw, u, w * (run / 2 + 0.7), yy + 0.63, w, R, true);
      }
    }
  }
  for (const [v, yy] of [[-run / 2 - 0.5, y], [run / 2 + 0.5, y + rise]]) {
    const us = lanes.map((l) => l[0]), lo = Math.min(...us), hi = Math.max(...us), [x, z] = at((lo + hi) / 2, v);
    M.steel.box(x, yy + 0.011, z, yaw, hi - lo + 1.1, 0.022, 1.4, 0.7);
  }
}

/**
 * The shaft of an elevated station where it stands over the street: from v0 the flight climbs at
 * `pitch` (m/m) to the hall's floor at v1; metal panels under a sloping band of windows, a roof.
 * `a`: half its width; `top`: where the hall's own shell begins.
 */
export function shaft(P: { panel: BuilderLike; glass: BuilderLike; frame: BuilderLike }, at: At, yaw: number, a: number, back: number, v0: number, v1: number, pitch: number, top: number) {
  const floor = (v: number) => (v - v0) * pitch, T = 2.4;
  const side = (BF: BuilderLike, u: number, va: number, vb: number, lo: (v: number) => number, hi: (v: number) => number) => {
    const [ax, az] = at(u, va), [bx, bz] = at(u, vb);
    const [la, ha, lb, hb] = [lo(va), hi(va), lo(vb), hi(vb)];
    if (ha - la < 0.02 && hb - lb < 0.02) return;
    const A = [ax, la, az], B = [bx, lb, bz], C = [bx, Math.max(lb, hb), bz], D = [ax, Math.max(la, ha), az];
    const U = [[va / T, la / 3.2], [vb / T, lb / 3.2], [vb / T, C[1] / 3.2], [va / T, D[1] / 3.2]];
    BF.quad(A, B, C, D, U[0], U[1], U[2], U[3]);
    BF.quad(B, A, D, C, U[1], U[0], U[3], U[2]);
  };
  const cap = (v: number) => Math.min(top, floor(v) + 3.3), sill = (v: number) => Math.min(cap(v), Math.max(0, floor(v)) + 1.05), head = (v: number) => Math.max(sill(v), cap(v) - 0.55);
  const foot = (v: number) => Math.max(0, floor(v) - 0.4);
  const n = Math.max(1, Math.round((v1 + back) / 1.2)), dv = (v1 + back) / n;
  for (let i = 0; i < n; i++) {
    const va = -back + i * dv, vb = va + dv;
    for (const s of [-1, 1]) {
      const u = s * (a + 0.12);
      for (const o of [0, 0.1]) { // the two skins
        side(P.panel, u + s * o, va, vb, foot, sill);
        side(P.panel, u + s * o, va, vb, head, cap);
      }
      side(P.glass, u + s * 0.05, va, vb, sill, head);
      const [x, z] = at(u + s * 0.05, va), h = head(va) - sill(va);
      if (h > 0.2) P.frame.box(x, sill(va) + h / 2, z, yaw, 0.13, h, 0.06, 0.7);
    }
  }
  // roof: a sheet along the slope with an edge gutter either side, and the closed low end
  const vt = Math.min(v1, v0 + (top - 3.3) / pitch), [ra, rb] = [cap(-back), cap(vt)];
  const slab = (u0: number, u1: number, y: number, up: number) => {
    const c = [at(u0, -back), at(u1, -back), at(u1, vt), at(u0, vt)], Y = [ra + y, ra + y, rb + y, rb + y];
    const Q = c.map(([x, z], k) => [x, Y[k], z]), U = [[u0 / T, 0], [u1 / T, 0], [u1 / T, (vt + back) / 3.2], [u0 / T, (vt + back) / 3.2]];
    if (up > 0) P.panel.quad(Q[3], Q[2], Q[1], Q[0], U[3], U[2], U[1], U[0]);
    else P.panel.quad(Q[0], Q[1], Q[2], Q[3], U[0], U[1], U[2], U[3]);
  };
  slab(-a - 0.3, a + 0.3, 0.14, 1);
  slab(-a - 0.3, a + 0.3, 0, -1);
  const lenR = Math.hypot(vt + back, rb - ra), an = Math.atan2(rb - ra, vt + back);
  for (const s of [-1, 1]) {
    const [x, z] = at(s * (a + 0.33), (vt - back) / 2);
    P.frame.extra.push(new THREE.BoxGeometry(0.1, 0.24, lenR).toNonIndexed().rotateX(-an).rotateY(yaw).translate(x, (ra + rb) / 2 + 0.07, z));
  }
  const [ex, ez] = at(0, -back);
  P.panel.box(ex, ra / 2, ez, yaw, 2 * a + 0.44, ra, 0.16, 2.4, 3.2);
}

/** Stainless handrail along a wall from (x0, z0) to (x1, z1), its face looking along (nx, nz); floor y. */
export function wallRail(B: BuilderLike, x0: number, z0: number, x1: number, z1: number, y: number, nx: number, nz: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0), off = 0.075, H = 0.86;
  const [mx, mz] = [(x0 + x1) / 2 + nx * off, (z0 + z1) / 2 + nz * off];
  B.extra.push(new THREE.CylinderGeometry(0.02, 0.02, len, 8, 1).toNonIndexed().rotateX(Math.PI / 2).rotateY(yaw).translate(mx, y + H, mz));
  const n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, z] = [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
    B.box(x + nx * off * 0.5, y + H - 0.045, z + nz * off * 0.5, yaw, off, 0.015, 0.03);
    B.box(x + nx * 0.006, y + H - 0.05, z + nz * 0.006, yaw, 0.012, 0.07, 0.07);
  }
}
