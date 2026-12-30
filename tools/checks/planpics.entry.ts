// The pictures of planpics.mjs (bundled and run in Node by stationhalls.mjs with ENTRY; see there).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { boot } from './stationhalls.entry';
import { UpPlans } from '../../web/src/render/upplan';

type P2 = [number, number];
interface Tri { p: ArrayLike<number>; n: ArrayLike<number>; c: number[]; own: boolean }
interface View { n: string; top?: { c: P2; h: number; lo: number; hi: number; outline: P2[][] }; e?: number[]; t?: number[]; fov?: number }

const W = 800, H = 450;
const NAMED: Record<string, number[]> = { steel: [170, 175, 180], dark: [40, 42, 45], lamp: [255, 255, 235], tactile: [235, 190, 40], guide: [240, 200, 60], nosing: [90, 90, 90], tunnel: [70, 70, 75], bed: [60, 55, 50], void: [0, 0, 0] };

function trisOf(g: THREE.Object3D): Tri[] {
  const T: Tri[] = [];
  g.traverse((m: any) => {
    if (!m.isMesh || m.isInstancedMesh) return;
    const G = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = G.getAttribute('position'), q = G.getAttribute('normal'), k = m.name || 'shop';
    if (!a || !q || k === 'glass' || k === 'sky' || k === 'canopy' || k.startsWith('ao')) return;
    let h = 7;
    for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const c = NAMED[k] ?? (k.startsWith('floor') ? [165, 160, 155] : k.startsWith('ceil') ? [215, 215, 210] : k.startsWith('fin') ? [205, 185, 150] : k.includes('plaster') ? [160, 160, 175] : [90 + (h % 150), 90 + ((h >> 8) % 150), 90 + ((h >> 16) % 150)]);
    T.push({ p: a.array.length ? a.array : m.userData.kept, n: q.array, c, own: m.material?.side === THREE.DoubleSide });
  });
  return T;
}

/** One picture; the share of it where one sees the back of something or nothing at all. */
function draw(T: Tri[], v: View, file: string): number {
  const cam = v.top ? new THREE.OrthographicCamera((-v.top.h * W) / H / 2, (v.top.h * W) / H / 2, v.top.h / 2, -v.top.h / 2, 0.1, 200) : new THREE.PerspectiveCamera(v.fov ?? 70, W / H, 0.1, 400);
  if (v.top) { cam.position.set(v.top.c[0], 100, v.top.c[1]); cam.up.set(0, 0, -1); cam.lookAt(v.top.c[0], 0, v.top.c[1]); } else { cam.position.set(v.e![0], v.e![1], v.e![2]); cam.lookAt(v.t![0], v.t![1], v.t![2]); }
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements, img = Buffer.alloc(W * H * 3), Z = new Float32Array(W * H).fill(-1), what = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { img[i * 3] = v.top ? 245 : 255; img[i * 3 + 1] = v.top ? 245 : 40; img[i * 3 + 2] = v.top ? 245 : 40; }
  const near = 0.15, clip = (P: number[][]) => {
    const R: number[][] = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      if (a[2] > near) R.push(a);
      if (a[2] > near !== b[2] > near) { const t = (near - a[2]) / (b[2] - a[2]); R.push(a.map((x, k) => x + (b[k] - x) * t)); }
    }
    return R;
  };
  const px = (x: number, y: number, c: number[]) => { if (x >= 0 && y >= 0 && x < W && y < H) for (let e = 0; e < 3; e++) img[(y * W + x) * 3 + e] = c[e]; };
  for (const { p, n: q, c, own } of T) for (let i = 0; i < p.length; i += 9) {
    if (v.top && Math.min(p[i + 1], p[i + 4], p[i + 7]) > v.top.hi) continue;
    if (v.top && Math.max(p[i + 1], p[i + 4], p[i + 7]) < v.top.lo) continue;
    // (x, y before the division; what the depth grows with; the divisor)
    const P = [0, 3, 6].map((k) => {
      const [x, y, z] = [p[i + k], p[i + k + 1], p[i + k + 2]], w = v.top ? 1 : M[3] * x + M[7] * y + M[11] * z + M[15];
      return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], w, y];
    });
    const Q = (v.top ? P : clip(P)).map((a) => [(a[0] / a[2] / 2 + 0.5) * W, (0.5 - a[1] / a[2] / 2) * H, v.top ? a[3] + 100 : 1 / a[2]]);
    const sh = 0.55 + 0.25 * Math.abs(q[i + 1]) + 0.2 * Math.abs(q[i]);
    for (let k = 1; k + 1 < Q.length; k++) {
      let [a, b, d] = [Q[0], Q[k], Q[k + 1]], A = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      if (Math.abs(A) < 1e-9 || (v.top && A > 0)) continue;
      const back = A > 0 && !own;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], d[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], d[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + 0.5, Y = y + 0.5, u = ((b[0] - X) * (d[1] - Y) - (b[1] - Y) * (d[0] - X)) / A, w = ((d[0] - X) * (a[1] - Y) - (d[1] - Y) * (a[0] - X)) / A, s = 1 - u - w;
        if (u < 0 || w < 0 || s < 0) continue;
        const z = u * a[2] + w * b[2] + s * d[2], o = y * W + x;
        // (a back is not drawn in the game: it only marks where one looks through)
        if (z <= Z[o] || (v.top && z - 100 > v.top.hi) || back) continue;
        Z[o] = z;
        what[o] = 1;
        const f = sh * (v.top ? 1 : 0.5 + 0.5 * Math.min(1, z * 8));
        for (let e = 0; e < 3; e++) img[o * 3 + e] = Math.min(255, c[e] * f);
      }
    }
  }
  if (v.top) for (const R of v.top.outline) for (let i = 0; i < R.length; i++) {
    const [a, b] = [R[i], R[(i + 1) % R.length]].map(([x, z]) => [((x - v.top!.c[0]) / ((v.top!.h * W) / H) + 0.5) * W, ((z - v.top!.c[1]) / v.top!.h + 0.5) * H]), n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), 1));
    for (let k = 0; k <= n; k++) px(Math.round(a[0] + ((b[0] - a[0]) * k) / n), Math.round(a[1] + ((b[1] - a[1]) * k) / n), [225, 40, 30]);
  }
  writeFileSync(file, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), img]));
  return what.reduce((s, x) => s + (x ? 0 : 1), 0) / (W * H);
}

/** Views to look at: every floor from above, the platforms along, the gates, and up every stair. */
function views(plan: any): View[] {
  /** The farthest of `far` metres back from a place that still stands on a floor of its height. */
  const back = (x: number, z: number, y: number, dx: number, dz: number, far: number) => {
    const on = (px: number, pz: number) => plan.floors.some((f: any) => { if (Math.abs(f.y - y) > 2.5) return false; let c = false; for (let i = 0, j = f.outline.length - 1; i < f.outline.length; j = i++) { const [a, b] = [f.outline[i], f.outline[j]]; if (a[1] > pz !== b[1] > pz && px < ((b[0] - a[0]) * (pz - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; });
    let d = 0.4;
    while (d + 0.4 <= far && on(x - dx * (d + 0.8), z - dz * (d + 0.8))) d += 0.4;
    return d;
  };
  const R: View[] = [], yOf = new Map(plan.floors.map((f: any) => [f.id, f.y]));
  for (const f of plan.floors) {
    const xs = f.outline.map((p: P2) => p[0]), zs = f.outline.map((p: P2) => p[1]), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    R.push({ n: `top-${f.id}`, top: { c: [(x0 + x1) / 2, (z0 + z1) / 2], h: Math.max((z1 - z0) * 1.12, ((x1 - x0) * 1.12 * H) / W), lo: f.y - 1.5, hi: f.y + 2.2, outline: [f.outline, ...(f.holes ?? [])] } });
  }
  for (const [i, p] of plan.platforms.entries()) {
    // (along the axis itself, which may be a curve; a side platform's axis is the middle between its tracks)
    const y = yOf.get(p.floors[0]) as number, len = p.axis.slice(1).map((q: P2, k: number) => Math.hypot(q[0] - p.axis[k][0], q[1] - p.axis[k][1])), L = len.reduce((q: number, v: number) => q + v, 0), u = p.form === 'side' ? p.edge + 2 : p.edge * 0.62;
    const at = (m: number, side: number): P2 => {
      let k = 0;
      while (k < len.length - 1 && m > len[k]) m -= len[k++];
      const [a, b] = [p.axis[k], p.axis[k + 1]], dx = (b[0] - a[0]) / len[k], dz = (b[1] - a[1]) / len[k];
      return [a[0] + dx * m + dz * side, a[1] + dz * m - dx * side];
    };
    const on = (q: P2) => plan.floors.some((f: any) => p.floors.includes(f.id) && f.outline.reduce((c: boolean, v: P2, k: number) => { const w = f.outline[(k + 1) % f.outline.length]; return (v[1] > q[1]) !== (w[1] > q[1]) && q[0] < ((w[0] - v[0]) * (q[1] - v[1])) / (w[1] - v[1]) + v[0] ? !c : c; }, false));
    for (const e of [1, -1]) { const m = L * (0.5 - e * 0.18), s = on(at(m, u * e)) ? e : -e, a = at(m, u * s), b = at(m + e * 14, u * s); R.push({ n: `plat-${i}-${p.line}${e > 0 ? 'a' : 'b'}`, e: [a[0], y + 1.65, a[1]], t: [b[0], y + 1.55, b[1]] }); }
  }
  for (const [i, g] of plan.gates.entries()) {
    const y = (yOf.get(g.floor) as number) + 1.65, m = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2], L = Math.hypot(g.into[0] - m[0], g.into[1] - m[1]) || 1, nx = (g.into[0] - m[0]) / L, nz = (g.into[1] - m[1]) / L;
    const g7 = back(m[0], m[1], y - 1.65, nx, nz, 7);
    R.push({ n: `gate-${i}`, e: [m[0] - nx * g7, y, m[1] - nz * g7], t: [m[0], y - 0.3, m[1]] });
  }
  for (const [i, s] of [...plan.stairs.map((q: any) => ({ ...q, k: 'stair' })), ...plan.exits.map((q: any) => ({ ...q, k: `exit${q.no}` }))].entries()) {
    const P = s.path[0][2] < s.path[s.path.length - 1][2] ? s.path : [...s.path].reverse(), a = P[0], b = P[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
    const s3 = back(a[0], a[1], a[2], dx, dz, 3.5);
    R.push({ n: `${s.k}-${i}`, e: [a[0] - dx * s3, a[2] + 1.65, a[1] - dz * s3], t: [a[0] + dx * 3, a[2] + 2.1, a[1] + dz * 3] });
  }
  return R;
}

/** `out`: `folder` or `folder:key,key` (none: every station), or `folder:key@views.json` ([{n, e, t}]). */
export function run(web: string, tc: string, out: string, plans_ = '') {
  const [dir, keys = ''] = out.split(':'), [only, own] = keys.split('@'), D = plans_ || `${web}/public/data/stations`;
  const { st, game } = boot(web, tc, plans_);
  for (const { key } of JSON.parse(readFileSync(`${D}/index.json`, 'utf8'))) {
    if (only && !only.split(',').includes(key)) continue;
    if (process.env.VIEWS) { writeFileSync(`${process.env.VIEWS}/${key}.json`, JSON.stringify(views(JSON.parse(readFileSync(`${D}/${key}.json`, 'utf8'))).filter((v) => !v.top).map((v) => ({ ...v, n: `${key}-${v.n}`, world: 1 })))); continue; }
    const plan = JSON.parse(readFileSync(`${D}/${key}.json`, 'utf8')), P = st.planStats().find((q: any) => q.name === plan.name);
    if (!P) { console.log(key, 'not drawn'); continue; }
    st.ensure(P.x, P.z, 1);
    const T: Tri[] = [], L: string[] = [];
    st.group.parent?.updateMatrixWorld(true);
    // (a station over the street has a part of its own there, and its shell from render/upplan.ts)
    (st.group.parent ?? st.group).traverse((q: any) => { if (q.name === `station ${plan.name}` || q.name === `station ${plan.name} over the street`) T.push(...trisOf(q)); });
    if (plan.up) { const u = new UpPlans([plan], new THREE.Scene(), game); u.ensure(plan.up.along[0][0], plan.up.along[0][1]); T.push(...trisOf(u.group)); }
    for (const v of own && existsSync(own) ? (JSON.parse(readFileSync(own, 'utf8')) as View[]) : views(plan)) {
      const s = draw(T, v, `${dir}/${key}.${v.n}.ppm`);
      if (!v.top && s > 0.001) L.push(`${v.n} ${(s * 100).toFixed(1)}`);
    }
    console.log(key, 'open to nothing, % of the picture:', L.join(', ') || 'none');
    st.update(0.016, true, 1e6, 1e6);
  }
}
