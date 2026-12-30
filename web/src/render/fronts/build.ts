// One surveyed building from its row (data.ts): its body cut into the stretches the row lists, each
// with its own height, cladding, roof and colour; on the street a front per shop (goods.ts KINDS),
// open at the pavement and with a room behind; upstairs the windows, films and boards of who is
// there. Generators: the caller takes a slice at a time.
import { F } from './tex';
import { MB, type Mat, type P3 } from './geo';
import { GOODS, KINDS, ceilingLamps, letters, rng, seedOf, sign, type Out } from './goods';
import { FILL, TENANT, dressFace, dressRoof, dressShop, glassLetters, papers, run, scrawl } from './dress';
import { count } from './tally';
import { joinery, word, WORDS_OF, type Make } from './joinery';
import { furnish } from './rooms';
import type { Blade, Face, Section, Surveyed, Unit, Upper } from './data';

const CLAD: Record<string, number> = { plaster: F.PLASTER, brick: F.BRICK, tile: F.TILE, stone: F.STONE, sheet: F.SHEET, plank: F.PLANK, panel: F.PANEL, conc: F.CONC };
type XZ = [number, number];
export interface Solid { pts: number[]; top: number; tall: boolean }
export interface Site {
  /** walls, roofs, awnings: they take snow */ skin: MB;
  /** the rooms behind the fronts */ room: MB;
  /** goods, stands, lamps: near by only */ near: MB;
  sg: MB; gl: MB;
  sheet: Out['sheet'];
  /** Ground height over the building's pad at x, z. */
  ground: (x: number, z: number) => number;
  /** Is a stand of radius r free there (no wall, pole, car)? */
  free: (x: number, z: number, r: number) => boolean;
  gaps: number[];
  solids: Solid[];
}

function simplify(P: XZ[], tol: number): XZ[] {
  // drop corners that stand less than tol off the line of their neighbours, the least first
  const p = P.slice();
  for (;;) {
    let k = -1, m = tol;
    for (let i = 0; p.length > 4 && i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      const dx = c[0] - a[0], dz = c[1] - a[1], l = Math.hypot(dx, dz) || 1, d = Math.abs((b[0] - a[0]) * dz - (b[1] - a[1]) * dx) / l;
      if (d < m) (m = d), (k = i);
    }
    if (k < 0) return p;
    p.splice(k, 1);
  }
}
export interface Edge { a: XZ; b: XZ; nx: number; nz: number; len: number }
/** Edges with a at the left as the street sees it. */
function edgesOf(P: XZ[]): Edge[] {
  let A = 0;
  P.forEach((p, i) => (A += p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1]));
  return P.map((p, i) => {
    const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1e-6, s = A > 0 ? 1 : -1;
    const nx = (s * (q[1] - p[1])) / l, nz = (-s * (q[0] - p[0])) / l;
    // the frame runs along (nz, -nx)
    const fwd = (q[0] - p[0]) * nz - (q[1] - p[1]) * nx > 0;
    return { a: fwd ? p : q, b: fwd ? q : p, nx, nz, len: l };
  });
}
function clip(P: XZ[], x: number, z: number, dx: number, dz: number): XZ[] {
  // keep the side (p - (x,z)) . d >= 0
  const out: XZ[] = [], f = (p: XZ) => (p[0] - x) * dx + (p[1] - z) * dz;
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length], a = f(p), b = f(q);
    if (a >= 0) out.push(p);
    if (a >= 0 !== b >= 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]);
  });
  return out.filter((p, i) => Math.hypot(p[0] - out[(i + 1) % out.length][0], p[1] - out[(i + 1) % out.length][1]) > 0.02);
}
const near = (e: Edge, to: XZ) => {
  const dx = e.b[0] - e.a[0], dz = e.b[1] - e.a[1], t = Math.max(0, Math.min(1, ((to[0] - e.a[0]) * dx + (to[1] - e.a[1]) * dz) / (e.len * e.len)));
  const front = (to[0] - e.a[0]) * e.nx + (to[1] - e.a[1]) * e.nz;
  return front > 0 && e.len > 1.5 ? Math.hypot(e.a[0] + dx * t - to[0], e.a[1] + dz * t - to[1]) - front * 0.001 : Infinity;
};
const closest = (E: Edge[], to: XZ) => E.reduce((m, e) => (near(e, to) < near(m, to) ? e : m), E[0]);
/** Lengths of the listed things over a run L, in the frame's order (left to right). */
function spans<T extends { w?: number }>(list: readonly T[], L: number, reversed: boolean): [T, number, number][] {
  const s = list.reduce((a, q) => a + (q.w ?? 1), 0), out: [T, number, number][] = [];
  let u = 0;
  for (const q of reversed ? [...list].reverse() : list) {
    const w = ((q.w ?? 1) / s) * L;
    out.push([q, u, u + w]);
    u += w;
  }
  return out;
}

export function* buildSite(s: Surveyed, S: Site): Generator<void> {
  const row = s.row, P = simplify(s.pts, row.tol ?? 0.55).map((p): XZ => [p[0], p[1]]);
  let E = edgesOf(P), main = closest(E, row.to);
  if (row.tol) {
    // the straightened face stands as far out as the bend did, or the core's wall is before it
    const out = Math.max(...s.pts.map((p) => (p[0] - main.a[0]) * main.nx + (p[1] - main.a[1]) * main.nz));
    for (const q of P) if ([main.a, main.b].some((k) => Math.hypot(k[0] - q[0], k[1] - q[1]) < 0.01)) (q[0] += main.nx * out), (q[1] += main.nz * out);
    E = edgesOf(P);
    main = closest(E, row.to);
  }
  const d2 = (p: XZ) => Math.hypot(p[0] - row.from[0], p[1] - row.from[1]);
  const rev = d2(main.a) > d2(main.b);
  const [hg, hs] = row.storey ?? [3.3, 3.1];
  const tx = main.nz, tz = -main.nx;
  const used = new Set<Face>();
  for (const [sec, u0, u1] of spans(row.sec, main.len, rev)) {
    const at = (u: number): XZ => [main.a[0] + tx * u, main.a[1] + tz * u];
    let Q = P;
    if (u0 > 0.05) Q = clip(Q, ...at(u0), tx, tz);
    if (u1 < main.len - 0.05) Q = clip(Q, ...at(u1), -tx, -tz);
    if (Q.length < 3) continue;
    const eq = edgesOf(Q);
    const mid = at((u0 + u1) / 2);
    let depth = 0;
    for (const p of Q) depth = Math.max(depth, -((p[0] - mid[0]) * main.nx + (p[1] - mid[1]) * main.nz));
    for (const e of eq) {
      if (e.len < 0.25) continue;
      const dot = e.nx * main.nx + e.nz * main.nz;
      const onMain = dot > 0.995 && Math.abs((e.a[0] - main.a[0]) * main.nx + (e.a[1] - main.a[1]) * main.nz) < 0.05;
      const cut = [u0, u1].some((u) => u > 0.05 && u < main.len - 0.05 && [e.a, e.b].every((p) => Math.abs((p[0] - at(u)[0]) * tx + (p[1] - at(u)[1]) * tz) < 0.03));
      if (cut) {
        wall(S, e, sec, 0, sec.h, []);
        continue;
      }
      let spec: { u?: Unit[]; up?: Section['up']; blades?: Blade[]; billboard?: Face['billboard'] } | undefined;
      if (onMain) spec = sec;
      else {
        const f = row.faces?.find((q) => !used.has(q) && closest(eq, q.to) === e && closest(E, q.to).nx * e.nx + closest(E, q.to).nz * e.nz > 0.99);
        if (f) used.add(f), (spec = f);
        else if (dot < -0.7) spec = sec.back;
        // a narrow chamfer beside the front goes on as the front does, without its boards
        else if (dot > 0.3 && e.len < 3) spec = { up: sec.up?.map((q) => (Array.isArray(q) ? q[0] : q)).map((q) => ({ ...q, w: 1, n: undefined, a: undefined })) };
      }
      const near0 = d2(e.a) <= d2(e.b), lean = leanOf(Q, e);
      for (const m of [S.skin, S.room, S.near, S.sg, S.gl]) m.lean = lean;
      yield* face(S, e, sec, spec, !near0, hg, hs, onMain ? depth * (sec.back ? 0.48 : 0.9) : Math.min(3, sec.back && dot < -0.7 ? depth * 0.48 : 2.4));
      for (const m of [S.skin, S.room, S.near, S.sg, S.gl]) m.lean = null;
      yield;
    }
    roof(S, sec, Q, { a: at(u0), b: at(u1), nx: main.nx, nz: main.nz, len: u1 - u0 }, depth);
    yield;
  }
}

/** How the walls beside an edge run in from its ends, where they close in on it: a room behind the
 * edge leans with them, or it would come out through them at a sharp corner. */
function leanOf(Q: XZ[], e: Edge) {
  const tx = e.nz, tz = -e.nx, n = Q.length, side = (at: XZ, other: XZ) => {
    const i = Q.findIndex((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) < 0.01);
    if (i < 0) return 0;
    const j = (i + 1) % n, step = Math.hypot(Q[j][0] - other[0], Q[j][1] - other[1]) < 0.01 ? n - 1 : 1;
    for (let k = 1, q = (i + step) % n; k < n; k++, q = (q + step) % n) {
      const dx = Q[q][0] - at[0], dz = Q[q][1] - at[1], d = -(dx * e.nx + dz * e.nz);
      if (d > 0.8) return (dx * tx + dz * tz) / d;
    }
    return 0;
  };
  const l = Math.min(2, Math.max(0, side(e.a, e.b))), r = Math.max(-2, Math.min(0, side(e.b, e.a)));
  return l > 0.02 || r < -0.02 ? { x: e.a[0], z: e.a[1], nx: e.nx, nz: e.nz, len: e.len, l, r } : null;
}

const bodyMat = (sec: Section, ao = 1): Mat => ({ l: CLAD[sec.body[0]] ?? F.PLASTER, c: sec.body[1], ao });
function put(S: Site, e: Edge) {
  for (const m of [S.skin, S.room, S.near, S.sg, S.gl]) m.frame(e.a[0], e.a[1], e.nx, e.nz, 0);
}
/** A plain stretch of wall with holes (u0, u1, y0, y1), sorted along u. */
function wall(S: Site, e: Edge, sec: Section, y0: number, y1: number, holes: number[][], u0 = 0, u1 = e.len, mat = bodyMat(sec)) {
  put(S, e);
  const m = S.skin.m(mat);
  let u = u0;
  const f = (a: number, b: number, c: number, d: number) => {
    if (b - a > 0.01 && d - c > 0.01) m.face(a, c, b, d, 0);
  };
  for (const h of holes) {
    f(u, h[0], y0, y1);
    f(h[0], h[1], y0, h[2]);
    f(h[0], h[1], h[3], y1);
    u = h[1];
  }
  f(u, u1, y0, y1);
}

function* face(S: Site, e: Edge, sec: Section, spec: { u?: Unit[]; up?: Section['up']; blades?: Blade[]; billboard?: Face['billboard']; foot?: Face['foot'] } | undefined, rev: boolean, hg: number, hs: number, depth: number): Generator<void> {
  put(S, e);
  const r = rng(seedOf(e.a[0], e.a[1]) || 5);
  const floors = Math.max(1, 1 + Math.round((sec.h - hg - 0.25) / hs));
  let y = 0;
  if (spec?.u?.length) {
    for (const [q, a, b] of spans(spec.u, e.len, rev)) {
      yield* unit(S, e, sec, q, a, b, hg, depth, r);
      yield;
    }
    y = hg;
  }
  for (let k = y ? 1 : 0; k < floors; k++) {
    const y0 = k ? hg + (k - 1) * hs : 0, y1 = k === floors - 1 ? sec.h : y0 + (k ? hs : hg);
    const got = spec?.up?.[k - 1];
    if (!got || k === 0) {
      wall(S, e, sec, k ? y0 : -0.8, y1, []);
      if (!k && !spec?.u) sideWall(S, e, sec, spec?.up || spec?.billboard ? 1 : floors, hg, hs, r, spec?.foot);
      continue;
    }
    for (const [q, a, b] of spans(Array.isArray(got) ? got : [got], e.len, rev)) {
      upper(S, e, sec, q, a, b, y0, Math.min(y1, y0 + hs), r);
      if (y1 > y0 + hs + 0.01) wall(S, e, sec, y0 + hs, y1, [], a, b);
      yield;
    }
  }
  put(S, e);
  if (spec?.u?.length) dressFace(S, bodyMat(sec), e.len, hg, sec.h, r);
  if (spec === sec) {
    const m = S.skin;
    if (sec.fins) for (const u of [0.12, 0.72, e.len - 0.72, e.len - 0.12]) m.m({ l: F.METAL, c: sec.fins }).box(u - 0.09, -0.5, 0, u + 0.09, sec.h - 0.2, 0.34, 'bd');
  }
  if (sec.crown) {
    const m = S.skin.m({ l: F.METAL, c: sec.crown });
    m.box(-0.2, sec.h - 0.38, 0, e.len + 0.2, sec.h + 0.5, 0.45, 'b').box(-0.1, sec.h - 0.62, 0, e.len + 0.1, sec.h - 0.38, 0.22, 'b');
  }
  const o = outOf(S, S.near, r);
  for (const b of spec?.blades ?? []) blade(o, S, b, (rev ? 1 - b.u : b.u) * e.len);
  const bb = spec?.billboard;
  if (bb) {
    const u = (rev ? 1 - bb.u : bb.u) * e.len - bb.w / 2;
    S.skin.m({ l: F.METAL, c: '#2b2c2f' }).box(u - 0.06, bb.y - 0.06, 0.02, u + bb.w + 0.06, bb.y + bb.h + 0.06, 0.2, 'b');
    count('billboard');
    sign(o, { t: bb.n, t2: bb.n2, w: bb.w, h: bb.h, bg: bb.c, ink: bb.i, k: 'ad' }, u, bb.y, 0.21, 0.55);
    for (let x = 0.5; x < bb.w; x += 1.6) lampArm(S, u + x, bb.y + bb.h + 0.12, 0.2);
  }
}

function outOf(S: Site, mb: MB, r: () => number): Out {
  return {
    mb, sg: S.sg, gl: S.gl, sheet: S.sheet, r,
    ground: (u, o) => S.ground(...mb.xz(u, o)),
    solid: (u, o, hw, hd, top) => {
      const pts: number[] = [];
      for (const [a, b] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) pts.push(...mb.xz(u + a, o + b));
      S.solids.push({ pts, top, tall: top > 1.05 });
    },
  };
}
/** A sign's board under a row of lamps: a bright scallop below each, dying away downwards. */
function lamplit(S: Site, a: number, b: number, y0: number, y1: number, o0: number, o1: number, c: string) {
  const m = S.skin.m({ l: F.PANEL, c, glow: 1.5 }).box(a, y0, o0, b, y1, o1, 'bf'), n = Math.max(1, Math.round((b - a) / 1.35)), k = (b - a) / n / 2, mid = y1 - Math.min(0.75, (y1 - y0) * 0.6);
  for (let i = 0; i < n * 2; i++) {
    const u = a + i * k, L = i % 2 ? [1, 0.62] : [0.62, 1], M = i % 2 ? [0.72, 0.5] : [0.5, 0.72];
    m.quad([u, mid, o1], [u + k, mid, o1], [u + k, y1, o1], [u, y1, o1], undefined, [M[0], M[1], L[1], L[0]]);
    m.quad([u, y0, o1], [u + k, y0, o1], [u + k, mid, o1], [u, mid, o1], undefined, [0.42, 0.42, M[1], M[0]]);
  }
}
function lampArm(S: Site, u: number, y: number, o: number) {
  count('arm lamps over signs');
  S.near.m({ l: F.METAL, c: '#1f1f21' }).bar([u, y, o - 0.15], [u, y + 0.12, o + 0.3], 0.011).box(u - 0.06, y + 0.06, o + 0.26, u + 0.06, y + 0.14, o + 0.4, 'd');
  S.near.m({ l: F.LIT, c: '#fff0d0', glow: 4 }).flat(u - 0.055, u + 0.055, o + 0.265, o + 0.395, y + 0.06, -1);
}
const shade = (c: string, k: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/** A wall nobody made a front of still has what a wall of this street has: small windows of stairs
 * and lavatories with their sills, bars low down, gas and drain pipes, meters, vents, outdoor units
 * on brackets with their lines, and a painted band where the bins stand. */
function sideWall(S: Site, e: Edge, sec: Section, floors: number, hg: number, hs: number, r: () => number, foot?: Face['foot']) {
  if (e.len < 2.2) return;
  const m = S.skin, L = e.len, y0 = S.ground(...m.xz(L / 2, 0.3));
  m.m({ l: F.CONC, c: '#8d8a83', ao: 0.8 }).box(0, y0 - 0.4, 0, L, y0 + 0.55, 0.035, 'bd');
  count('drain pipes'), count('gas pipes'), count('stains', 1);
  const drain = L * (0.06 + r() * 0.1), gas = L - 0.35 - r() * 0.3;
  m.m({ l: F.METAL, c: '#b9b8b2' }).tube([[drain, y0, 0.08], [drain, sec.h - 0.1, 0.08]], 0.05, 7);
  m.m({ l: F.METAL, c: '#d9b23a' }).tube([[gas, y0 + 0.3, 0.06], [gas, sec.h - 1.2, 0.06]], 0.022, 6);
  for (let y = 1; y < sec.h - 0.5; y += 1.9) m.m({ l: F.METAL, c: '#77756f' }).box(drain - 0.075, y, 0, drain + 0.075, y + 0.05, 0.14, 'b');
  // (walls are painted over low down, where bins, bikes and bills wear them)
  const paint = foot?.low ?? (['plaster', 'panel', 'conc'].includes(sec.body[0]) && r() < 0.5 ? ([shade(sec.body[1], 0.9), shade(sec.body[1], 0.72), 1.9 + r() * 0.5] as const) : null);
  if (paint) {
    const [up, low, h] = paint;
    count('two-tone paint');
    m.m({ l: F.PLASTER, c: up }).box(0, y0 + h * 0.52, 0, L, y0 + h, 0.012, 'bdlr').m({ l: F.PLASTER, c: low }).box(0, y0 + 0.3, 0, L, y0 + h * 0.52, 0.013, 'bdlr');
  }
  for (let i = 0, N = foot?.ac ?? (L > 4.5 && r() < 0.6 ? 2 : 0); i < N; i++) {
    // outdoor units in a line on their brackets, the lagged lines gathered into the wall
    const u = L * 0.5 + (i - (N - 1) / 2) * 1.02;
    if (u < drain + 0.6 || u > gas - 0.6) continue;
    acUnit(m, u, y0 + 2.95, 0.06);
    count('lagged lines'), m.m({ l: F.PANEL, c: '#e6e3da' }).tube([[u + 0.36, y0 + 3.2, 0.2], [u + 0.45, y0 + 3.72, 0.06], [L * 0.5, y0 + 3.8 + i * 0.05, 0.06]], 0.03, 6);
  }
  const n = Math.max(1, Math.floor(L / 3.4)), col = r() < 0.5;
  scrawl(S, L, y0, r);
  for (let u = 0.4; u < L - 0.5; u += 1 + r() * 1.8) run(S.near, bodyMat(sec), u, u + 0.25 + r() * 0.5, Math.max(1.2, sec.h - 1.2 - r() * 2.2), sec.h - 0.02, 0.6 + r() * 0.15);
  wallFoot(S, gas - 0.6, y0, r, drain);
  for (let k = 0; k < floors; k++) {
    const y = k ? hg + (k - 1) * hs : 0;
    if (y + 2.4 > sec.h) break;
    m.m({ l: F.METAL, c: '#d9b23a' }).tube([[gas, y + 2.1, 0.06], [gas - 0.8, y + 2.1, 0.06]], 0.016, 6);
    m.m({ l: F.PANEL, c: '#e4e2da' }).box(gas - 1.08, y + 1.92, 0, gas - 0.8, y + 2.24, 0.17, 'b');
    for (let i = 0; i < n; i++) {
      const u = drain + 0.7 + ((gas - 1.3 - drain - 0.7) * (i + 0.5)) / n, what = r();
      const w = i % 2 === (col ? 0 : 1) || n === 1 ? 0.62 : 1.3, h = w > 1 && k ? 1.1 : 0.62, v = y + (k ? (w > 1 ? 1.05 : 1.45) : 2.25);
      if (what > 0.82 || u - w / 2 < drain + 0.15 || u + w / 2 > gas - 0.2) {
        // a vent with its hood
        m.m({ l: F.METAL, c: '#c4c8ca' }).box(u - 0.14, y + (k ? 2.0 : 2.75), 0, u + 0.14, y + (k ? 2.25 : 3.0), 0.16, 'b');
        count('wall vents');
        continue;
      }
      // a window with its reveal, frame, sill and head
      const t = 0.045, lit = r() < 0.4;
      count(w < 1 ? 'small windows' : 'side windows');
      if (k) count('blinds, curtains, films');
      m.m({ l: lit ? F.WINLIT : F.WINDOW, glow: lit ? 1.6 : 0 }).face(u - w / 2, v, u + w / 2, v + h, 0.012, [r() * 0.6, 0.1, r() * 0.1 + 0.7, 0.9]);
      m.m({ l: F.METAL, c: '#e9e7e1' }).box(u - w / 2 - t, v - t, 0, u - w / 2, v + h + t, 0.075, 'b').box(u + w / 2, v - t, 0, u + w / 2 + t, v + h + t, 0.075, 'b').box(u - w / 2, v + h, 0, u + w / 2, v + h + t, 0.075, 'b').box(u - w / 2, v - t, 0, u + w / 2, v, 0.075, 'b').box(u - 0.018, v, 0, u + 0.018, v + h, 0.05, 'b');
      m.m({ l: F.CONC }).box(u - w / 2 - 0.12, v - t - 0.07, 0, u + w / 2 + 0.12, v - t, 0.13, 'b').box(u - w / 2 - 0.12, v + h + t, 0, u + w / 2 + 0.12, v + h + t + 0.05, 0.11, 'b');
      if (!k) {
        const nr = S.near.m({ l: F.METAL, c: '#b8bbbd' });
        for (let q = u - w / 2; q <= u + w / 2 + 0.01; q += 0.11) nr.bar([q, v - 0.02, 0.11], [q, v + h + 0.02, 0.11], 0.008);
        nr.bar([u - w / 2, v + 0.1, 0.11], [u + w / 2, v + 0.1, 0.11], 0.01).bar([u - w / 2, v + h - 0.1, 0.11], [u + w / 2, v + h - 0.1, 0.11], 0.01);
      }
      if (w > 1 && what < 0.55 && k) {
        acUnit(m, u, v - 0.95, 0.06);
        count('lagged lines'), m.m({ l: F.PANEL, c: '#e6e3da' }).tube([[u + 0.3, v - 0.5, 0.2], [u + 0.62, v - 0.4, 0.06], [u + 0.62, v + h * 0.4, 0.06]], 0.032, 6);
      }
    }
  }
}
/** A stretch of ground floor nobody sells from, between the shops of the city: wall with a barred
 * window and bills, a steel door with its lamp, or a shutter. `own`: the building's number, which
 * picks the cladding all its stretches share. */
export function plainBay(S: Site, e: Edge, k: string, hg: number, lid: number, own: number, r: () => number) {
  put(S, e);
  const m = S.skin, W = e.len, q = rng(own || 5), mid = W / 2, g = S.ground(...m.xz(mid, 0.4)), y = Math.max(g + 0.02, 0.05);
  for (let i = 0; i < 3; i++) q();
  const [l, c] = pickOf(q, [[F.BRICK, '#b98a72'], [F.BRICK, '#9a5f4a'], [F.BRICK, '#d8cdbd'], [F.TILE, '#cfc6b8'], [F.TILE, '#a8b0ae'], [F.TILE, '#8f6a58'], [F.STONE, '#c9c3b6'], [F.STONE, '#8d8a86'], [F.PLASTER, '#e4dccb'], [F.PLASTER, '#c4b8a4'], [F.PLASTER, '#a9b3b0']] as [number, string][]);
  const wallM: Mat = { l, c }, hole = (u0: number, u1: number, v0: number, v1: number) => {
    m.m(wallM).face(0, g - 0.5, u0, hg, 0).face(u1, g - 0.5, W, hg, 0).face(u0, v1, u1, hg, 0);
    if (v0 > g) m.m(wallM).face(u0, g - 0.5, u1, v0, 0);
    m.m({ ...wallM, ao: 0.6 }).side(u0, v0, v1, -0.14, 0, 1).side(u1, v0, v1, -0.14, 0, -1).flat(u0, u1, -0.14, 0, v1, -1);
  };
  const base = q() < 0.7 ? ['#5d5b57', '#7b7770', '#4a3d36'][Math.floor(q() * 3)] : null, low = y + 0.35 + q() * 0.3;
  const foot = (a: number, b: number) => base && b - a > 0.05 && m.m({ l: F.CONC, c: base }).box(a, g - 0.5, 0, b, low, 0.03, 'bd');
  const lampOver = (u: number, v: number) => {
    S.near.m({ l: F.METAL, c: '#2a2b2d' }).box(u - 0.06, v, 0, u + 0.06, v + 0.16, 0.05, 'b').rings(u, 0.14, [[v + 0.08, 0.1, 0.1], [v + 0.15, 0.04, 0.04]], 8).m({ l: F.LIT, c: '#ffe2ae', glow: 3 }).flat(u - 0.06, u + 0.06, 0.08, 0.2, v + 0.078, -1);
  };
  if (k === 'shutter') {
    const u0 = 0.18, u1 = W - 0.18, top = Math.min(lid, y + 2.5), c2 = pickOf(r, ['#b9bbb9', '#9aa3a6', '#d2cdbf', '#6f8a86', '#8d5a46', '#5c6470']);
    hole(u0, u1, y - 0.4, top);
    m.m({ l: F.SHUTTER, c: c2 }).face(u0, y - 0.4, u1, top - 0.22, -0.11).m({ l: F.METAL, c: c2, ao: 0.85 }).box(u0, top - 0.24, -0.14, u1, top, 0.02, 'btlr').box(u0, y - 0.4, -0.12, u0 + 0.06, top, 0.0, 'bdlt').box(u1 - 0.06, y - 0.4, -0.12, u1, top, 0.0, 'bdrt');
    m.m({ l: F.METAL, c: '#3a3b3e' }).box(mid - 0.12, y + 0.06, -0.11, mid + 0.12, y + 0.1, -0.08, 'b');
    foot(0, u0), foot(u1, W);
    papers(S.near, r, u0 + 0.2, u1 - 0.2, y, -0.1, 1 + Math.floor(r() * 3), 0);
    if (r() < 0.3) S.near.m({ l: F.SCRAWL, c: pickOf(r, ['#2c2c33', '#a8323c', '#3a4f86']) }).face(mid - 0.7, y + 0.5, mid + 0.7, y + 1.3, -0.095, [0, 0, 1, 1]);
    return;
  }
  if (k === 'door') {
    const u = Math.max(0.7, Math.min(W - 0.7, W * (0.3 + r() * 0.4))), a = u - 0.47, b = u + 0.47, top = y + 2.08, c2 = pickOf(r, ['#5d6a6e', '#7a4a3a', '#3f5a4c', '#a9a69c', '#39404a', '#8a7a5c']);
    hole(a, b, y - 0.4, top);
    m.m({ l: F.GRANITE }).box(a - 0.06, g - 0.4, -0.14, b + 0.06, y + 0.02, 0.1, 'bd');
    m.m({ l: F.METAL, c: c2 }).face(a, y, b, top, -0.1).box(a + 0.12, y + 1.1, -0.1, b - 0.12, y + 1.9, -0.088, 'b').box(a + 0.12, y + 0.18, -0.1, b - 0.12, y + 0.95, -0.088, 'b').m({ l: F.METAL, c: c2, ao: 0.7 }).box(a, y, -0.12, a + 0.05, top, -0.06, 'bd').box(b - 0.05, y, -0.12, b, top, -0.06, 'bd').box(a, top - 0.05, -0.12, b, top, -0.06, 'b');
    S.near.m({ l: F.METAL, c: '#c9ccd0' }).bar([b - 0.14, y + 1.02, -0.05], [b - 0.27, y + 1.02, -0.05], 0.012).m({ l: F.PANEL, c: '#2f5f9e' }).box(b + 0.12, y + 1.6, 0, b + 0.32, y + 1.74, 0.012, 'b').m({ l: F.PANEL, c: '#e9e6de' }).box(b + 0.14, y + 1.24, 0, b + 0.27, y + 1.42, 0.03, 'b');
    lampOver(u, Math.min(hg - 0.25, top + 0.14));
    foot(0, a), foot(b, W);
    papers(S.near, r, a + 0.1, b - 0.1, y, -0.085, 1 + Math.floor(r() * 2), 0);
    if (a > 1.2) papers(S.near, r, 0.1, a - 0.15, y, 0.012, 2, 0);
    else if (W - b > 1.2) papers(S.near, r, b + 0.4, W - 0.1, y, 0.012, 2, 0);
  } else if (W > 1.5 && r() < 0.62) {
    // a window high in the wall behind bars, dark or lit
    const w = Math.min(W - 0.7, 0.7 + r() * 0.6), u = W * (0.35 + r() * 0.3), v0 = y + 1.45, v1 = v0 + 0.62, a = u - w / 2, b = u + w / 2, lit = r() < 0.4;
    hole(a, b, v0, v1);
    m.m({ l: lit ? F.WINLIT : F.WINDOW, glow: lit ? 1.3 : 0 }).face(a, v0, b, v1, -0.1, [r() * 0.6, 0.1, r() * 0.1 + 0.7, 0.9]).m({ l: F.METAL, c: '#dedbd2' }).box(a, v0, -0.1, b, v0 + 0.04, -0.05, 'bt').box(a, v1 - 0.04, -0.1, b, v1, -0.05, 'bd').box(u - 0.02, v0, -0.1, u + 0.02, v1, -0.06, 'b').m({ l: F.CONC }).box(a - 0.08, v0 - 0.07, 0, b + 0.08, v0, 0.07, 'b');
    const n = S.near.m({ l: F.METAL, c: '#8f9496' });
    for (let x = a; x <= b + 0.01; x += 0.11) n.bar([x, v0 - 0.02, 0.05], [x, v1 + 0.02, 0.05], 0.008);
    n.bar([a, v0 + 0.08, 0.05], [b, v0 + 0.08, 0.05], 0.01).bar([a, v1 - 0.08, 0.05], [b, v1 - 0.08, 0.05], 0.01);
    foot(0, W);
  } else {
    m.m(wallM).face(0, g - 0.5, W, hg, 0);
    foot(0, W);
    if (r() < 0.55) papers(S.near, r, 0.2, W - 0.2, y, 0.012, 2 + Math.floor(r() * 4), 0);
  }
  for (let u = 0.2 + r(); u < W - 0.4; u += 1.2 + r() * 1.5) run(S.near, wallM, u, u + 0.2 + r() * 0.4, y + 0.6 + r(), hg - 0.02, 0.68 + r() * 0.15);
}
const pickOf = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
const CLOTHS: [string, string, string, string][] = [
  ['연습실 · 합주실', '당일 예약 / 지하 1층', '#f4f1e8', '#b3261e'], ['2층 보드게임', '음료 포함 2시간', '#1f4e79', '#ffffff'], ['상가 임대', '1층 · 2층 문의', '#ffffff', '#c22a22'],
  ['겨울옷 정리', '전 품목 50%까지', '#c8302b', '#fff3c4'], ['4컷 사진', '골목 안 30 m', '#f3c6d2', '#5a2338'], ['타로 · 사주', '늦은 밤까지', '#3a2354', '#f1d98c'],
];
/** The foot of a blank wall is where the street pastes, hangs and leaves things: a run of posters
 * one over the other, a printed cloth on its cords, a tenants' board, a bench or crates. */
function wallFoot(S: Site, L: number, y: number, r: () => number, from: number) {
  const o = outOf(S, S.near, r);
  for (let u = from + 0.3; u < L - 1.2; ) {
    const k = r(), room = L - u - 0.6;
    if (k < 0.36 && room > 2.3) {
      count('banner cloths');
      const w = Math.min(room, 2.2 + r() * 1.2), h = 0.82, v = y + 1.35 + r() * 0.4, c = CLOTHS[Math.floor(r() * CLOTHS.length)];
      sign(o, { t: c[0], t2: c[1], w, h, bg: c[2], ink: c[3], k: 'panel' }, u, v, 0.075, 0);
      for (const [a, b] of [[u, v], [u + w, v], [u, v + h], [u + w, v + h]]) S.near.m({ l: F.METAL, c: '#8c8a84' }).bar([a, b, 0.07], [a + (a > u ? 0.14 : -0.14), b + (b > v ? 0.1 : -0.1), 0.01], 0.006);
      u += w + 0.45;
    } else if (k < 0.72) {
      // paste-ups, two rows, some of last month's still under them
      const n = Math.min(Math.floor(room / 0.5), 3 + Math.floor(r() * 4));
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) if (r() < 0.86) {
        count('posters');
        const p = Math.floor(r() * 16), x = u + i * 0.47 + r() * 0.03, v = y + 0.72 + j * 0.68 + r() * 0.04;
        S.skin.m({ l: F.POSTER, ao: 0.82 + r() * 0.18 }).face(x, v, x + 0.45, v + 0.65, 0.04 + i * 0.0015, [(p % 8) / 8, p > 7 ? 0 : 0.5, (p % 8) / 8 + 0.125, p > 7 ? 0.5 : 1]);
      }
      u += n * 0.47 + 0.5;
    } else {
      count('tenants boards');
      S.skin.m({ l: F.METAL, c: '#34373a' }).box(u, y + 1.0, 0, u + 0.72, y + 2.0, 0.07, 'b');
      const first = Math.floor(r() * TENANT.length);
      for (let j = 0; j < 5; j++) {
        const [bg, ink] = [['#f3f1ea', '#22242a'], ['#1f4e79', '#ffffff'], ['#f3f1ea', '#b3261e'], ['#2f3a33', '#f0e6c8']][(first + j) % 4];
        sign(o, { t: `${j ? `${j}F` : 'B1'} ${TENANT[(first + j * 5) % TENANT.length]}`, w: 0.62, h: 0.17, bg, ink, k: 'panel' }, u + 0.05, y + 1.05 + j * 0.185, 0.073, 0.2);
      }
      u += 1.15;
    }
  }
  goodsOut(S, r() < 0.5 ? ['crate', 'plant', 'stool'] : ['plant', 'crate'], from + 0.3, L - 0.6, 0.12, r);
}
/** The frame by the road where a district's printed cloths hang one under the other, w wide. */
export function bannerStand(S: Site, u: number, o: number, y: number, w: number, r: () => number) {
  const m = S.skin, H = 4.35, n = 5, h = 0.62;
  m.m({ l: F.METAL, c: '#7c8a86' });
  for (const s of [-1, 1]) m.tube([[u + (s * w) / 2, y - 0.2, o], [u + (s * w) / 2, y + H, o]], 0.055, 8).box(u + (s * w) / 2 - 0.16, y, o - 0.16, u + (s * w) / 2 + 0.16, y + 0.05, o + 0.16, 'd').tube([[u + (s * w) / 2, y + 0.03, o - 0.28], [u + (s * w) / 2, y + 1.3, o]], 0.03, 6);
  m.m({ l: F.PANEL, c: '#2f6d62' }).box(u - w / 2, y + H - 0.02, o - 0.05, u + w / 2, y + H + 0.3, o + 0.05).m({ l: F.WORDS, c: '#ffffff' });
  const first = Math.floor(r() * 8);
  for (let i = 0; i < n; i++) {
    const v = y + H - 0.12 - (i + 1) * (h + 0.1), k = (first + i * 3) % 8, sag = 0.03 + r() * 0.05;
    m.m({ l: F.METAL, c: '#8d9894' }).bar([u - w / 2, v + h + 0.03, o], [u + w / 2, v + h + 0.03, o], 0.014);
    if (r() < 0.12) continue;
    // the cloth between its cords, a little slack in the middle
    for (let j = 0; j < 4; j++) {
      const a = u - w / 2 + 0.12 + ((w - 0.24) * j) / 4, b = a + (w - 0.24) / 4, f = (q: number) => -sag * Math.sin((q / 4) * Math.PI), t0 = 1 - k / 8 - 0.004, t1 = 1 - (k + 1) / 8 + 0.004;
      for (const d of [1, -1]) {
        const z = o + 0.02 * d + (d > 0 ? 0 : 0);
        const uv: [number, number][] = d > 0 ? [[j / 4, t1], [(j + 1) / 4, t1], [(j + 1) / 4, t0], [j / 4, t0]] : [[1 - (j + 1) / 4, t1], [1 - j / 4, t1], [1 - j / 4, t0], [1 - (j + 1) / 4, t0]];
        m.m({ l: F.BANNERS, ao: d > 0 ? 1 : 0.8 });
        if (d > 0) m.quad([a, v + f(j), z], [b, v + f(j + 1), z], [b, v + h + f(j + 1) * 0.5, z], [a, v + h + f(j) * 0.5, z], uv);
        else m.quad([b, v + f(j + 1), z], [a, v + f(j), z], [a, v + h + f(j) * 0.5, z], [b, v + h + f(j + 1) * 0.5, z], uv);
      }
    }
  }
}
function acUnit(m: MB, u: number, y: number, o: number, where = 'outdoor units on walls') {
  count(where);
  m.m({ l: F.METAL, c: '#dddbd3' }).box(u - 0.42, y, o, u + 0.42, y + 0.58, o + 0.32, '', { m: { l: F.ACFRONT }, t: [0, 0, 1, 1] });
  m.m({ l: F.METAL, c: '#8c8c88' }).box(u - 0.4, y - 0.04, o, u - 0.36, y, o + 0.34).box(u + 0.36, y - 0.04, o, u + 0.4, y, o + 0.34);
}
function blade(o: Out, S: Site, b: Blade, u: number) {
  count(b.r ? 'round signs' : 'blade signs');
  const n = b.n.replace(/ /g, '').length, w = b.r ? b.h : Math.max(0.42, Math.min(0.85, (b.h / Math.max(2, n)) * 1.05)), t = 0.09;
  const q = o.sheet.get({ t: b.n, w, h: b.h, bg: b.c, ink: b.i, k: b.r ? 'disc' : b.h > w * 1.35 ? 'up' : 'panel' });
  S.skin.m({ l: F.METAL, c: '#3a3b3e' }).bar([u, b.y + b.h * 0.85, 0], [u, b.y + b.h * 0.85, 0.2], 0.02).bar([u, b.y + b.h * 0.15, 0], [u, b.y + b.h * 0.15, 0.2], 0.02);
  if (!b.r) S.skin.m({ l: F.METAL, c: b.c, ao: 0.7 }).side(u - t, b.y, b.y + b.h, 0.18, 0.18 + w, -1).side(u + t, b.y, b.y + b.h, 0.18, 0.18 + w, 1).face(u - t, b.y, u + t, b.y + b.h, 0.18 + w).flat(u - t, u + t, 0.18, 0.18 + w, b.y + b.h).flat(u - t, u + t, 0.18, 0.18 + w, b.y, -1);
  const m = o.sg.m({ l: q.l, glow: 1 });
  // read from both ways: each face's picture runs left to right as it is seen
  m.side(u + t + 0.004, b.y, b.y + b.h, 0.18, 0.18 + w, 1, [q.t[2], q.t[1], q.t[0], q.t[3]].map((v, i) => [q.t[0], q.t[1], q.t[2], q.t[3]][i] ?? v) as [number, number, number, number]);
  m.side(u - t - 0.004, b.y, b.y + b.h, 0.18, 0.18 + w, -1, q.t);
}

// ---- upper floors ------------------------------------------------------------------------------
function upper(S: Site, e: Edge, sec: Section, q: Upper, a: number, b: number, y0: number, y1: number, r: () => number) {
  put(S, e);
  const W = b - a, m = S.skin, o = outOf(S, S.near, r), c = q.c ?? '#2a2b2e';
  const glass = (u0: number, u1: number, v0: number, v1: number, dep: number, lit: boolean, cafe = false) => {
    const k = r() * 0.5;
    count('blinds, curtains, films');
    if (cafe || lit) count('lit rooms upstairs');
    m.m({ ...bodyMat(sec, 0.62) }).side(u0, v0, v1, -dep, 0, 1).side(u1, v0, v1, -dep, 0, -1).flat(u0, u1, -dep, 0, v1, -1).flat(u0, u1, -dep, 0, v0);
    if (!cafe) {
      glassLetters(o, r, u0, u1, v0, v1, -dep + 0.012);
      S.room.m({ l: lit ? F.WINLIT : F.WINDOW, c: q.t ?? '#ffffff', glow: lit ? 1.5 : 0 }).face(u0, v0, u1, v1, -dep, [k, 0, k + (u1 - u0) / 5.2, 1]);
      return;
    }
    // a room upstairs: lamps over tables at the window, the far wall two metres in
    const R = S.room, back = -dep - 2.3, warm = '#ffdcae';
    R.m({ l: F.PLANK, c: '#caa27a', glow: 0.5 }).side(u0, v0 - 0.5, v1, back, -dep, 1, undefined, [0.6, 1]).side(u1, v0 - 0.5, v1, back, -dep, -1, undefined, [0.6, 1]);
    R.m({ l: F.WINCAFE, glow: 1.1 }).face(u0, v0 - 0.5, u1, v1, back, [k, 0, k + (u1 - u0) / 3.2, 1]);
    R.m({ l: F.FLOOR, c: warm, glow: 0.35 }).flat(u0, u1, back, -dep, v0 - 0.5);
    R.m({ l: F.PANEL, c: '#8a6a4c', glow: 0.5 }).flat(u0, u1, back, -dep, v1, -1);
    for (let u = u0 + 0.7; u < u1 - 0.3; u += 1.5) {
      const z = -dep - 0.7;
      S.near.m({ l: F.METAL, c: '#1c1a18' }).bar([u, v1, z], [u, v1 - 0.42, z], 0.008).rings(u, z, [[v1 - 0.42, 0.02, 0.02], [v1 - 0.6, 0.17, 0.17]], 8);
      R.m({ l: F.LIT, c: '#ffd89a', glow: 5 }).flat(u - 0.11, u + 0.11, z - 0.11, z + 0.11, v1 - 0.59, -1);
      S.near.m({ l: F.PLANK, c: '#8a5c38', glow: 0.5 }).box(u - 0.4, v0 + 0.17, z - 0.3, u + 0.4, v0 + 0.21, z + 0.3).m({ l: F.PANEL, c: '#5b2f22', glow: 0.4 }).box(u - 0.62, v0 - 0.2, z - 0.2, u - 0.56, v0 + 0.42, z + 0.2).box(u + 0.56, v0 - 0.2, z - 0.2, u + 0.62, v0 + 0.42, z + 0.2);
    }
    S.gl.m({ l: F.LIT }).face(u0, v0, u1, v1, -dep + 0.01);
  };
  const frame = (u0: number, u1: number, v0: number, v1: number, dep: number, cols: number, rows: number, fc: string) => {
    const t = 0.035;
    m.m({ l: F.METAL, c: fc });
    m.box(u0, v0, -dep, u0 + t * 1.4, v1, -dep + 0.07, 'bld').box(u1 - t * 1.4, v0, -dep, u1, v1, -dep + 0.07, 'brd').box(u0, v1 - t * 1.4, -dep, u1, v1, -dep + 0.07, 'btlr').box(u0, v0, -dep, u1, v0 + t * 1.4, -dep + 0.07, 'bdlr');
    for (let i = 1; i < cols; i++) m.box(u0 + ((u1 - u0) * i) / cols - t / 2, v0, -dep, u0 + ((u1 - u0) * i) / cols + t / 2, v1, -dep + 0.05, 'btd');
    for (let i = 1; i < rows; i++) m.box(u0, v0 + ((v1 - v0) * i) / rows - t / 2, -dep, u1, v0 + ((v1 - v0) * i) / rows + t / 2, -dep + 0.05, 'blr');
  };
  /** The tenant's board over or under the windows. */
  const board = (y: number, h: number) => {
    if (!q.n) return;
    count('tenants boards');
    const w = Math.min(W - 0.3, Math.max(1.6, q.n.length * h * 0.95 + (q.n2 ? 1.6 : 0)));
    m.m({ l: F.METAL, c: '#2f3033' }).box((a + b - w) / 2 - 0.03, y - 0.03, 0, (a + b + w) / 2 + 0.03, y + h + 0.03, 0.13, 'b');
    sign(o, { t: q.n, t2: q.n2, w, h, bg: c, ink: q.i ?? '#ffffff', k: 'panel' }, (a + b - w) / 2, y, 0.135, 0.9);
  };
  const H = y1 - y0;
  switch (q.k) {
    case 'sash': case 'ribbon': case 'cafe': case 'film': {
      const v0 = y0 + (q.n && q.k !== 'film' ? 0.78 : 0.5), v1 = y1 - 0.28, u0 = a + 0.18, u1 = b - 0.18, dep = q.k === 'cafe' ? 0.28 : 0.16;
      wall(S, e, sec, y0, y1, [[u0, u1, v0, v1]], a, b);
      put(S, e);
      const n = Math.max(1, Math.round((u1 - u0) / (q.k === 'ribbon' ? 1.25 : 1.05)));
      if (q.k === 'film') {
        m.m(bodyMat(sec, 0.62)).side(u0, v0, v1, -dep, 0, 1).side(u1, v0, v1, -dep, 0, -1).flat(u0, u1, -dep, 0, v1, -1).flat(u0, u1, -dep, 0, v0);
        if (q.n) count('window letters upstairs', n);
        sign(o, { t: q.n ?? '', w: u1 - u0, h: v1 - v0, bg: c, ink: q.i ?? '#ffffff', k: 'film' }, u0, v0, -dep, 1);
      } else glass(u0, u1, v0, v1, dep, q.k === 'cafe' || r() < 0.6, q.k === 'cafe');
      frame(u0, u1, v0, v1, dep, n, q.k === 'sash' ? 3 : q.k === 'ribbon' ? 1 : 2, q.k === 'sash' ? '#1b1c1f' : '#4a4d50');
      if (q.k === 'cafe') {
        // sashes folded out, a rail, a string of bulbs
        count('open sashes', Math.floor(n / 2));
        for (let i = 1; i < n; i += 2) {
          const u = u0 + ((u1 - u0) * i) / n;
          m.m({ l: F.METAL, c: '#26272a' }).bar([u, v0, -0.1], [u, v0, 0.4], 0.02).bar([u, v1 - 0.05, -0.1], [u, v1 - 0.05, 0.4], 0.02).bar([u, v0, 0.4], [u, v1 - 0.05, 0.4], 0.02);
          S.gl.m({ l: F.LIT }).side(u, v0, v1 - 0.05, -0.1, 0.4, 1).side(u, v0, v1 - 0.05, -0.1, 0.4, -1);
        }
        bulbs(S, u0, u1, v1 + 0.02, 0.05);
      }
      if (q.k !== 'film') board(y0 + 0.08, 0.58);
      break;
    }
    case 'big': {
      // a frame of posts and beams with a pane filling each opening
      const n = Math.max(1, Math.round(W / 3.4)), P = 0.42, dep = 0.32, v0 = y0 + 0.42, v1 = y1 - 0.34, w = (W - P * (n + 1)) / n;
      const hs = Array.from({ length: n }, (_, i): [number, number] => [a + P + i * (w + P), a + P + i * (w + P) + w]);
      wall(S, e, sec, y0, y1, hs.map(([p, t]) => [p, t, v0, v1]), a, b);
      put(S, e);
      for (const [p, t] of hs) glass(p, t, v0, v1, dep, r() < 0.55), frame(p, t, v0, v1, dep, 2, 1, '#5d6366');
      board(y0 + 0.02, 0.5);
      break;
    }
    case 'win': case 'shutters': {
      const n = Math.max(1, Math.round(W / 2.3)), w = Math.min(1.25, (W / n) * 0.6), v0 = y0 + 1.0, v1 = Math.min(y1 - 0.45, v0 + 1.35);
      const hs = Array.from({ length: n }, (_, i) => a + (W * (i + 0.5)) / n);
      wall(S, e, sec, y0, y1, hs.map((u) => [u - w / 2, u + w / 2, v0, v1]), a, b);
      put(S, e);
      for (const u of hs) {
        glass(u - w / 2, u + w / 2, v0, v1, 0.18, r() < 0.5);
        frame(u - w / 2, u + w / 2, v0, v1, 0.18, 2, 1, '#e9e7e1');
        m.m({ l: F.CONC }).box(u - w / 2 - 0.06, v0 - 0.07, 0, u + w / 2 + 0.06, v0, 0.09, 'b');
        run(S.near, bodyMat(sec), u - w / 2 - 0.02, u - w / 2 + 0.22, v0 - 0.75, v0 - 0.07);
        run(S.near, bodyMat(sec), u + w / 2 - 0.2, u + w / 2 + 0.03, v0 - 0.9, v0 - 0.07);
        if (r() < 0.28 && !q.n) acUnit(m, u, v0 - 0.75, 0.06);
        if (q.k === 'shutters') for (const d of [-1, 1]) {
          const x = u + d * (w / 2 + 0.24);
          m.m({ l: F.SHUTTER, c }).box(x - 0.2, v0, 0, x + 0.2, v1, 0.05, 'b');
        }
      }
      board(y0 + 0.12, 0.6);
      break;
    }
    case 'slats': {
      wall(S, e, sec, y0, y1, [[a + 0.1, b - 0.1, y0 + 0.15, y1 - 0.15]], a, b);
      put(S, e);
      glass(a + 0.1, b - 0.1, y0 + 0.15, y1 - 0.15, 0.2, true);
      for (let u = a + 0.12; u < b - 0.12; u += 0.21) m.m({ l: F.PLANK, c, ao: 0.8 + r() * 0.2 }).box(u, y0 + 0.02, 0.02, u + 0.1, y1 - 0.04, 0.17);
      board(y0 + H * 0.35, 0.62);
      break;
    }
    case 'corr': {
      // ribs of a container's side, really there
      m.m({ l: F.METAL, c, glow: 0.45 });
      for (let u = a; u < b - 0.05; u += 0.3) {
        const w = Math.min(0.3, b - u);
        m.quad([u, y0, 0.1], [u + w * 0.42, y0, 0.1], [u + w * 0.42, y1, 0.1], [u, y1, 0.1]).quad([u + w * 0.42, y0, 0.1], [u + w * 0.55, y0, 0.03], [u + w * 0.55, y1, 0.03], [u + w * 0.42, y1, 0.1], undefined, [0.7, 0.55, 0.55, 0.7]);
        m.quad([u + w * 0.55, y0, 0.03], [u + w * 0.87, y0, 0.03], [u + w * 0.87, y1, 0.03], [u + w * 0.55, y1, 0.03], undefined, [0.75, 0.75, 0.75, 0.75]).quad([u + w * 0.87, y0, 0.03], [u + w, y0, 0.1], [u + w, y1, 0.1], [u + w * 0.87, y1, 0.03], undefined, [0.8, 1, 1, 0.8]);
      }
      m.box(a, y1 - 0.1, 0, b, y1, 0.13, 'b').box(a, y0, 0, b, y0 + 0.1, 0.13, 'b');
      if (q.n) {
        letters(o, q.n, (a + b) / 2, (y0 + y1) / 2, 0.13, W * 0.85, Math.min(1.1, H * 0.5), q.i ?? '#ffffff', 0.9);
        for (let u = a + 0.6; u < b - 0.3; u += 1.5) lampArm(S, u, y1 - 0.05, 0.12);
      }
      break;
    }
    case 'open': {
      // a terrace: back wall, floor, rail, bulbs
      count('terraces');
      const D = 1.5;
      m.m({ l: F.PANEL, c: sec.body[1], ao: 0.7 }).flat(a, b, -D, 0, y0 + 0.02).flat(a, b, -D, 0, y1 - 0.12, -1).side(a, y0, y1, -D, 0, 1).side(b, y0, y1, -D, 0, -1);
      S.room.m({ l: F.WINCAFE, glow: 1 }).face(a, y0, b, y1 - 0.12, -D, [0, 0, W / 2.6, 1]);
      m.m(bodyMat(sec)).box(a, y1 - 0.12, -0.1, b, y1, 0.05, 'b');
      m.m({ l: F.METAL, c: '#1f2022' }).bar([a, y0 + 1.05, -0.05], [b, y0 + 1.05, -0.05], 0.025);
      for (let u = a + 0.06; u < b; u += 0.14) m.box(u - 0.008, y0, -0.058, u + 0.008, y0 + 1.05, -0.042, 'tdb');
      for (let u = a + 0.9; u < b - 0.6; u += 1.7) S.near.sub(u, y0 + 0.02, -1.0, 0, () => GOODS.table[1]({ ...o, mb: S.near }, 1));
      bulbs(S, a, b, y1 - 0.2, -0.05);
      board(y0 + 0.1, 0.55);
      break;
    }
    case 'sign': {
      wall(S, e, sec, y0, y1, [], a, b);
      put(S, e);
      const h = H - 0.5, t = 0.16;
      lamplit(S, a + 0.12, b - 0.12, y0 + 0.2, y0 + 0.2 + h, 0, t, c);
      if (q.n) letters(o, q.n, (a + b) / 2, y0 + 0.2 + h / 2, t, W * 0.8, Math.min(1.15, h * (q.n2 ? 0.75 : 0.5)), q.i ?? '#ffffff', 1, q.n2);
      for (let u = a + 0.7; u < b - 0.4; u += 1.5) lampArm(S, u, y0 + 0.22 + h, t);
      break;
    }
    default:
      wall(S, e, sec, y0, y1, [], a, b);
      put(S, e);
      board(y0 + H * 0.3, 0.7);
  }
  if (q.a) awning(S, { k: '', w: W, a: q.a, ad: 0.8 }, a + 0.15, b - 0.15, y1 - 0.02, r, 0.62);
}
function bulbs(S: Site, u0: number, u1: number, y: number, o: number, y1 = y) {
  const n = Math.round((u1 - u0) / 0.24);
  S.near.m({ l: F.METAL, c: '#17171a' }).bar([u0, y + 0.04, o], [u1, y1 + 0.04, o], 0.006);
  S.near.m({ l: F.LIT, c: '#ffdf9a', glow: 5 });
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n, v = y + ((y1 - y) * i) / n;
    S.near.box(u - 0.022, v - 0.03, o - 0.022, u + 0.022, v + 0.025, o + 0.022, 'tb');
  }
}

// ---- roofs --------------------------------------------------------------------------------------
function roof(S: Site, sec: Section, Q: XZ[], e: Edge, D: number) {
  const R = sec.roof ?? { k: 'flat', c: '#cfcbc0' }, m = S.skin, r = rng(seedOf(e.a[0] + 3, e.a[1]) || 9), h = sec.h, L = e.len;
  put(S, e);
  if (R.k === 'flat') {
    m.m({ l: F.ROOF, c: R.c }).poly(Q, h - 0.02);
    // the parapet's top and its inner side
    for (const q of edgesOf(Q)) {
      if (q.len < 0.3) continue;
      put(S, q);
      m.m(bodyMat(sec)).box(0, h - 0.02, -0.16, q.len, h + 0.42, 0.02, 'd').m({ l: F.METAL, c: '#8f8d87' }).box(-0.02, h + 0.42, -0.19, q.len + 0.02, h + 0.46, 0.06, 'd');
    }
    put(S, e);
  } else {
    const o0 = 0.28, o1 = -D - 0.22, rise = R.k === 'gable' ? 0.95 : 0.3, om = R.k === 'gable' ? -D / 2 : o1, t = 0.05;
    const plane = (oa: number, ya: number, ob: number, yb: number) => {
      m.m({ l: F.SHEET, c: R.c });
      // the ribs run down the slope
      const l = Math.hypot(oa - ob, ya - yb), up = oa > ob;
      const uv: [number, number][] = [[0, 0], [L, 0], [L, l], [0, l]];
      if (up) m.quad([-0.05, ya, oa], [L + 0.05, ya, oa], [L + 0.05, yb, ob], [-0.05, yb, ob], uv).m({ l: F.SHEET, c: R.c, ao: 0.5 }).quad([-0.05, yb - t, ob], [L + 0.05, yb - t, ob], [L + 0.05, ya - t, oa], [-0.05, ya - t, oa], uv);
      else m.quad([L + 0.05, ya, oa], [-0.05, ya, oa], [-0.05, yb, ob], [L + 0.05, yb, ob], uv);
      m.m({ l: F.METAL, c: R.c, ao: 0.8 }).face(-0.05, Math.min(ya, yb) - t, L + 0.05, Math.min(ya, yb), up ? oa : oa, undefined, up ? 1 : -1);
    };
    plane(o0, h, om, h + rise);
    if (R.k === 'gable') plane(o1, h, om, h + rise);
    m.m(bodyMat(sec, 0.9));
    for (const [u, d] of [[0, -1], [L, 1]] as const) {
      const p: P3[] = [[u, h - 0.05, 0], [u, h - 0.05, -D], [u, h + rise - 0.04, om === o1 ? -D : om]];
      if (d < 0) m.quad(p[1], p[0], p[2], p[2]);
      else m.quad(p[0], p[1], p[2], p[2]);
    }
    if (R.k !== 'gable') m.face(0, h - 0.05, L, h + rise, -D, undefined, -1);
  }
  const yAt = (o: number) => (R.k === 'flat' ? h : R.k === 'gable' ? h + 0.95 * (1 - Math.abs(o + D / 2) / (D / 2 + 0.25)) : h + (0.3 * -o) / D);
  for (let i = 0; i < (R.ac ?? 0); i++) {
    const u = 0.7 + (i % Math.max(1, Math.floor(L / 1.1))) * 1.1, o = -Math.min(D - 0.6, 0.9 + Math.floor(i / Math.max(1, Math.floor(L / 1.1))) * 1.1 + r() * 0.2);
    if (u < L - 0.4) acUnit(m, u, yAt(o) + 0.1, o, 'outdoor units on roofs');
  }
  for (let i = 0; i < (R.tank ?? 0); i++) {
    count('water tanks');
    const u = L * 0.35 + i * 1.75, o = -Math.min(D * 0.5, 3.4), y = yAt(o);
    m.m({ l: F.CONC }).box(u - 0.9, y, o - 0.9, u + 0.9, y + 0.5, o + 0.9, 'd');
    m.m({ l: F.PANEL, c: '#2557a8' }).rings(u, o, [[y + 0.5, 0.78, 0.78], [y + 1.0, 0.81, 0.81], [y + 1.05, 0.77, 0.77], [y + 1.5, 0.81, 0.81], [y + 1.9, 0.77, 0.77], [y + 2.05, 0.42, 0.42], [y + 2.07, 0.4, 0.4], [y + 2.2, 0.38, 0.38], [y + 2.21, 0.001, 0.001]], 16);
  }
  for (let i = 0; i < (R.duct ?? 0); i++) {
    count('kitchen ducts'), count('roof vents');
    const u = L * (0.25 + 0.5 * (i / Math.max(1, R.duct ?? 1))) + r() * 0.5, o = -D * 0.55, y = yAt(o);
    m.m({ l: F.METAL, c: '#c4c8ca' }).tube([[u, y - 0.1, o], [u, y + 0.5, o], [u + 0.25, y + 0.62, o], [Math.min(L - 0.2, u + 2.2), y + 0.62, o], [Math.min(L, u + 2.4), y + 0.5, o]], 0.13, 8);
    m.m({ l: F.METAL, c: '#d5d8da' }).rings(u - 0.6, o - 0.2, [[y, 0.12, 0.12], [y + 0.35, 0.12, 0.12], [y + 0.37, 0.24, 0.24], [y + 0.55, 0.25, 0.25], [y + 0.68, 0.12, 0.12], [y + 0.69, 0.001, 0.001]], 10);
  }
  dressRoof(S, L, D, yAt, R.k === 'flat', r);
}

// ---- a shop on the street ------------------------------------------------------------------------
export function* unit(S: Site, e: Edge, sec: Section, q: Unit, a: number, b: number, hg: number, depth: number, r: () => number): Generator<void> {
  if (q.box) {
    count('containers');
    // a container stood before the wall: the shop's front is the container's, its room goes on into the building
    const d = q.bd ?? 1.2, off = (p: XZ): XZ => [p[0] + e.nx * d, p[1] + e.nz * d], h = Math.min(hg, 3.35);
    put(S, e);
    wall(S, e, sec, h, hg, [], a, b);
    yield* unit(S, { ...e, a: off(e.a), b: off(e.b) }, { ...sec, body: ['sheet', q.box] }, { ...q, box: undefined, bd: d, f: q.f ?? q.box, c: q.c ?? q.box }, a + 0.04, b - 0.04, h, depth + d, r);
    put(S, e);
    const m = S.skin.m({ l: F.METAL, c: q.box });
    for (const [u, k] of [[a + 0.04, -1], [b - 0.04, 1]] as const) for (let o = 0; o < d - 0.02; o += 0.3) {
      const t = Math.min(d, o + 0.18);
      m.side(u, -0.4, h, o, t, k).box(u - 0.02, -0.4, t, u + 0.02, h, Math.min(d, o + 0.3), 'bfd');
    }
    m.flat(a, b, 0, d + 0.03, h).box(a, h - 0.12, d, b, h + 0.04, d + 0.1, '').box(a, -0.3, d, a + 0.14, h, d + 0.1, 'd').box(b - 0.14, -0.3, d, b, h, d + 0.1, 'd');
    return;
  }
  put(S, e);
  const m = S.skin, W = b - a, o = outOf(S, S.near, r);
  if (q.tent) tent(S, (a + b) / 2, Math.min(W, 3), 0.35, q.tent);
  if (q.k === 'wall') {
    wall(S, e, sec, -0.8, hg, [], a, b);
    put(S, e);
    goodsOut(S, q.g ?? [], a, b, 0.05, r);
    if (q.a) awning(S, q, a, b, 2.75, r);
    if (q.n) sign(o, { t: q.n, t2: q.n2, w: Math.min(W - 0.2, 3), h: 0.7, bg: q.c ?? '#ffffff', ink: q.i ?? '#222222', k: 'panel' }, a + 0.1, 2.2, 0.03, 0.3);
    return;
  }
  const K = KINDS[q.k] ?? KINDS.clothes, fc = q.f ?? K.frame, st = q.st ?? 0;
  const g = S.ground(...m.xz((a + b) / 2, 0.4)), city = q.lid !== undefined;
  // (a city shop's floor is never under its building's foot, where the foundation wall shows)
  const y = Math.max(g + 0.03 + st * 0.16, city ? 0.05 : -1e9);
  const top = city ? q.lid! : Math.min(hg - 0.8, y + 2.6), pier = K.open === 'door' ? Math.max(0.12, (W - 1.5) / 2) : 0.13;
  const u0 = a + pier, u1 = b - pier, w = u1 - u0, D = Math.min(depth, K.depth ?? 2.6), glow = K.glow ?? 1;
  // piers and the band over the opening
  const fm: Mat = { l: q.j === 'timber' ? F.TIMBER : K.open === 'door' ? CLAD[sec.body[0]] ?? F.PLASTER : F.METAL, c: K.open === 'door' ? sec.body[1] : fc };
  m.m(fm).box(a, g - 0.5, -0.22, u0, hg, 0.03, 'bdt').box(u1, g - 0.5, -0.22, b, hg, 0.03, 'bdt');
  m.m(fm).box(u0, top, -0.22, u1, hg, 0.03, 'blrt');
  if (st) count('steps at doors');
  for (let i = 0; i < st; i++) m.m({ l: F.GRANITE }).box(a + 0.02, g - 0.3, 0, b - 0.02, g + (st - i) * 0.16, 0.05 + (i + 1) * 0.3, 'bd');
  m.m({ l: F.GRANITE }).box(u0, g - 0.5, -0.22, u1, y, 0.04, 'bd');
  // the sign's band
  const bh = hg - top, style = q.s ?? 'letters', bc = q.c ?? fc, ink = q.i ?? '#ffffff';
  if (style !== 'none' && q.n && q.k !== 'basement') {
    count('long band signs'), count(style === 'letters' ? 'raised letters' : 'box signs');
    const y0 = top + 0.06, h = bh - 0.1, t = style === 'box' ? 0.2 : 0.12;
    if (style === 'box') m.m({ l: F.METAL, c: bc }).box(a + 0.04, y0, 0.03, b - 0.04, y0 + h, t, 'b');
    else lamplit(S, a + 0.04, b - 0.04, y0, y0 + h, 0.03, t, bc);
    if (style === 'letters') letters(o, q.n, (a + b) / 2, y0 + h / 2, t, W * 0.86, h * (q.n2 ? 0.94 : 0.8), ink, 1.5, q.n2);
    else sign(o, { t: q.n, t2: q.n2, w: W - 0.14, h: h - 0.06, bg: bc, ink, k: 'panel' }, a + 0.07, y0 + 0.03, t + 0.004, style === 'box' ? 1.1 : 0.3);
    if (style !== 'box') for (let u = a + 0.5; u < b - 0.2; u += 1.25) lampArm(S, u, y0 + h - 0.04, t);
  }
  if (q.a) awning(S, q, a, b, top + 0.08 > hg - 0.3 ? hg - 0.3 : top + 0.1, r);

  if (K.open === 'shut') {
    m.m({ l: F.SHUTTER, c: fc }).face(u0, y, u1, top, -0.12).m({ l: F.METAL, c: fc, ao: 0.8 }).box(u0, top - 0.25, -0.2, u1, top, -0.02, 'btlr');
    m.m(fm).side(u0, y, top, -0.22, 0.03, 1).side(u1, y, top, -0.22, 0.03, -1);
    goodsOut(S, q.g ?? [], a, b, 0.1 + st * 0.3, r);
    return;
  }
  // ---- the room
  yield;
  const R = S.room, lc = K.light, dn = q.k === 'basement', up = q.k === 'stair';
  const back = -D, H = top + 0.04;
  if (dn) {
    count('basement stairs');
    // The street's ground lies over whatever is under it, so the way down is told by what goes down
    // with the stairs: the soffit, the rails and the light along them, over steps pressed flat.
    const s0 = -0.25, y1 = y + 1.25, P = { l: F.PLASTER, c: '#4a4038', glow: 0.35 * glow };
    for (let i = 0; i < 9; i++) {
      const p = s0 - i * 0.29, h = y + 0.02 - i * 0.004;
      R.m({ l: F.GRANITE, c: '#8c867c', glow: 0.5 - i * 0.03, ao: 1 - i * 0.07 }).flat(u0, u1, p - 0.29, p, h);
      R.m({ l: F.LIT, c: '#e8b93a', glow: 0.8 - i * 0.05, ao: 1 - i * 0.06 }).flat(u0, u1, p - 0.05, p, h + 0.004);
    }
    R.m({ l: F.GRANITE, c: '#8c867c' }).flat(u0, u1, s0, 0, y + 0.02);
    R.m({ ...P, glow: 0.5 }).quad([u0, y1, back], [u1, y1, back], [u1, H, s0], [u0, H, s0], undefined, [0.45, 0.45, 1, 1]);
    R.m({ l: F.PLASTER, c: '#5a4c40', glow: 0.8 }).side(u0, y, H, back, 0, 1, undefined, [0.4, 1]).side(u1, y, H, back, 0, -1, undefined, [0.4, 1]);
    R.m({ l: K.back, c: lc, glow: 1.2 }).face(u0, y, u1, y1, back, [0, 0.1, w / 2, 0.72]);
    for (const [u, k] of [[u0 + 0.06, 1], [u1 - 0.06, -1]]) {
      R.m({ l: F.METAL, c: '#c9a24a', glow: 0.6 }).bar([u, y + 0.95, -0.1], [u, y + 0.2, back + 0.1], 0.02);
      S.near.m({ l: F.LIT, c: '#ff5a8c', glow: 3.4 }).bar([u - k * 0.03, H - 0.12, s0], [u - k * 0.03, y1 + 0.02, back + 0.05], 0.014);
      for (let i = 0; i < 3; i++) R.m({ l: F.STRIPS, glow: 0.9, ao: 1 - i * 0.12 }).side(u - k * 0.05, y + 1.3 - i * 0.26, y + 1.95 - i * 0.26, s0 - 0.75 - i * 0.7, s0 - 0.25 - i * 0.7, k, [0.1 * i, 0, 0.1 * i + 0.4, 1]);
    }
  } else {
  R.m({ l: K.floor, c: lc, glow: 0.42 * glow }).flat(u0 - 0.1, u1 + 0.1, back, 0, y, 1, undefined, [0.7, 1]);
  R.m({ l: F.CEIL, c: lc, glow: 0.5 * glow }).flat(u0 - 0.1, u1 + 0.1, back, -0.02, H, -1, undefined, [0.75, 1]);
  R.m({ l: K.back, c: lc, glow: 0.95 * glow }).face(u0 - 0.1, y, u1 + 0.1, H, back, undefined, 1, [0.72, 1]);
  R.m({ l: K.side, c: K.side === F.LIT ? K.light : lc, glow: 0.8 * glow }).side(u0 - 0.1, y, H, back, 0, 1, undefined, [0.75, 1]).side(u1 + 0.1, y, H, back, 0, -1, undefined, [0.75, 1]);
  }
  R.m(fm).side(u0, y, top, -0.22, 0.03, 1, undefined, [0.7, 0.9]).side(u1, y, top, -0.22, 0.03, -1, undefined, [0.7, 0.9]).flat(u0, u1, -0.22, 0.03, top, -1);
  // shelves and rails standing off the walls
  if (!dn && [F.CARDS, F.BEAUTY, F.SHOES, F.PEGS, F.BAGS, F.BOXES, F.DRINKS, F.CLOTHES].includes(K.back as never)) {
    const n = K.back === F.CLOTHES ? 2 : K.back === F.CARDS ? 5 : K.back === F.BAGS ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const v = 2 * (1 - i / n) - (K.back === F.CLOTHES ? 0.08 : 0);
      if (v > top - y || v < 0.2) continue;
      R.m({ l: F.PANEL, c: K.back === F.BAGS || K.back === F.CLOTHES ? '#6b4a2e' : '#ffffff', glow: 0.5 * glow }).box(u0 - 0.1, y + v - 0.03, back, u1 + 0.1, y + v, back + (K.back === F.BEAUTY || K.back === F.SHOES ? 0.2 : 0.09), 'blr');
    }
  }
  if (!dn) ceilingLamps2(R, u0, w, H, D, lc, glow);
  if (up) for (let i = 0; i < 9; i++) R.m({ l: F.GRANITE, glow: 0.4 }).box(u0, y, back - 0.2, u1, y + 0.18 * (i + 1), -0.35 - i * 0.29, 'blrd');

  // ---- what closes it
  yield;
  const gl = S.gl, frame = { l: F.METAL, c: fc };
  let door = [u0, u1];
  let foot = 0;
  if (K.open === 'glass') {
    const J = joinery(m, S.near, gl, { make: (q.j ?? K.make?.[Math.floor(r() * K.make.length)] ?? 'alu') as Make, c: fc, ajar: !city }, u0, u1, y, top, r);
    door = J.door;
    foot = J.foot;
    const own = WORDS_OF[K.set ?? q.k] ?? [];
    for (const [p, t] of [[u0, door[0]], [door[1], u1]]) {
      if (t - p < 0.15) continue;
      if (q.k === 'estate') S.near.m({ l: F.PAPERS, glow: 0.3 }).face(p + 0.08, y + 0.95, t - 0.08, y + 1.85, -0.07, [0, 0, Math.max(0.17, Math.round((t - p) * 4) / 6), 1]);
      else if (q.k === 'cvs' || q.k === 'cosmetics') S.near.m({ l: F.LIT, c: bc === '#ffffff' ? '#d8465a' : bc, glow: 0.3 }).face(p + 0.03, y + 0.14, t - 0.03, y + 0.42, -0.07);
      if ((K.set === 'food' || K.set === 'pub') && t - p > 0.95 && r() < 0.6) {
        // pictures of the dishes in lit frames on the glass
        for (let i = 0, n = t - p > 2 ? 2 : 1; i < n; i++) {
          const u = p + 0.12 + i * 0.68, v = Math.floor(r() * 4) * 0.25, h = Math.floor(r() * 2) * 0.5;
          count('menu boards');
          S.near.m({ l: F.METAL, c: '#26272a' }).box(u - 0.02, y + 0.72, -0.07, u + 0.6, y + 1.92, -0.03, 'b').m({ l: F.MENU, glow: 1 }).face(u, y + 0.74, u + 0.58, y + 1.9, -0.027, [v + 0.004, h + 0.004, v + 0.246, h + 0.496]);
        }
      }
      if (own.length && t - p > 0.8) count('street window words'), word(S.near, r, (p + t) / 2 - 0.5, y + 1.38 + r() * 0.25, 1.0, -0.068, own[Math.floor(r() * own.length)]);
    }
  } else if (K.open === 'door' && city) {
    door = joinery(m, S.near, gl, { make: 'steel', c: '#2c2e31', ajar: false }, u0, u1, y, top, r).door;
  } else if (K.open === 'hatch') {
    m.m({ l: F.PANEL, c: bc }).box(u0, y, -0.45, u1, y + 1.02, 0.02, 'lrd').m({ l: F.METAL, c: '#d5d8da' }).box(u0 - 0.02, y + 1.02, -0.5, u1 + 0.02, y + 1.07, 0.16);
    for (let i = 0, n = Math.floor(w / 0.72); i < n; i++) {
      const x = u0 + (w * (i + 0.5)) / n;
      if (q.k === 'drink') S.near.m({ l: F.DRINKS, glow: 1 }).box(x - 0.3, y + 1.07, -0.35, x + 0.3, y + 1.42, -0.12, 'bd');
      else {
        const v = Math.floor(r() * 2) * 0.5, z = Math.floor(r() * 2) * 0.5;
        S.near.m({ l: F.METAL, c: '#c9cccf' }).box(x - 0.32, y + 1.07, -0.42, x + 0.32, y + 1.13, 0.04, 't').m({ l: F.FOOD, glow: 1 }).flat(x - 0.31, x + 0.31, -0.41, 0.03, y + 1.12, 1, [z, v, z + 0.5, v + 0.5]);
      }
      count('menu boards');
      S.near.m({ l: F.MENU, glow: 0.9 }).face(x - 0.32, top - 0.5, x + 0.32, top - 0.02, 0.05, [(i % 4) * 0.25, 0.5, (i % 4) * 0.25 + 0.25, 1]);
    }
    door = [u0, u0];
  }
  if (q.k === 'phone' || K.neon) {
    // tubes round the opening
    const c = K.neon ?? '#ffffff', n = S.near.m({ l: F.LIT, c, glow: 3.2 });
    n.box(u0 - 0.015, y + 0.05, 0.03, u0 + 0.015, top, 0.06, 'b').box(u1 - 0.015, y + 0.05, 0.03, u1 + 0.015, top, 0.06, 'b').box(u0, top - 0.03, 0.03, u1, top, 0.06, 'b');
  }
  if (dn || q.k === 'basement') {
    const h = 1.1;
    sign(o, { t: q.n ?? '지하', t2: 'B1', w: 1.0, h, bg: '#17130f', ink: '#ffd23e', k: 'arrow' }, (a + b) / 2 - 0.5, top + 0.02, 0.24, 1.2);
    m.m({ l: F.METAL, c: '#17130f' }).box((a + b) / 2 - 0.53, top - 0.01, 0.03, (a + b) / 2 + 0.53, top + h + 0.05, 0.235, 'b');
  }
  // inside, front to back
  yield;
  let oi = D > 3 ? 0.9 : 0.55;
  const furnished = K.set && !dn && furnish(o, R, K.set, { u0, u1, y, H, D, door: door as [number, number], foot }, r, glow);
  const list = furnished ? [] : K.inside ?? [];
  if (q.k === 'claw' || q.k === 'photo') {
    let u = u0 + 0.1;
    for (const k of list) {
      const [gw, f, gd, gt] = GOODS[k];
      if (u + gw > u1 + 0.05) break;
      S.near.sub(u + gw / 2, y, back + 0.05, 0, () => f(o, gw));
      o.solid(u + gw / 2, back + 0.05 + gd / 2, gw / 2, gd / 2, y + gt);
      u += gw + 0.02;
    }
  } else if (q.k !== 'stair' && !dn) for (const k of list) {
    const [gw, f, gd, gt] = GOODS[k];
    if (gw > w - 0.5 || oi + gd > D - 0.2) continue;
    const side = r() < 0.5 ? -1 : 1, u = (u0 + u1) / 2 + side * Math.max(0, (w - gw) / 2 - 0.25);
    S.near.sub(u, y, -oi - gd, 0, () => f(o, gw));
    o.solid(u, -oi - gd / 2, gw / 2, gd / 2, y + gt);
    oi += gd + 0.35;
  }
  yield;
  const out = q.g ?? K.out;
  if (!city) goodsOut(S, [...out, FILL[Math.floor(r() * FILL.length)], ...(K.open === 'glass' ? [FILL[Math.floor(r() * FILL.length)]] : [])], a, b, 0.12 + st * 0.3, r, K.open === 'glass' ? door : undefined);
  put(S, e);
  if (!dn) dressShop(S, o, q.k, { a, b, u0, u1, y, top, hg, D, door, open: K.open, glow }, r);
  // walking in: the hole in the wall, the room's own walls
  if (door[1] - door[0] > 0.7 && !(city && K.open !== 'open')) {
    // (the hole is in the building's own wall, behind a container)
    const p = m.xz(door[0], -(q.bd ?? 0)), t = m.xz(door[1], -(q.bd ?? 0));
    S.gaps.push(p[0], p[1], t[0], t[1], 2.4);
    if (!up && !dn) for (const [c, z, hw, hd] of [[u0 - 0.06, -D / 2, 0.06, D / 2], [u1 + 0.06, -D / 2, 0.06, D / 2], [(u0 + u1) / 2, back - 0.05, w / 2, 0.08]]) o.solid(c, z, hw, hd, y + 2.4);
    else o.solid((u0 + u1) / 2, -0.35, w / 2, 0.1, y + 2.4);
  }
}
function ceilingLamps2(m: MB, u0: number, w: number, H: number, d: number, c: string, glow: number) {
  m.sub(u0, 0, 0, 0, () => ceilingLamps(m, w, H, d, c, glow));
}

function awning(S: Site, q: Unit, a: number, b: number, y: number, r: () => number, drop = 0.24) {
  count('awnings');
  const D = q.ad ?? 1.1, c = q.a!, y1 = y - drop - D * 0.16, v = 0.2, m = S.skin, u0 = a + 0.03, u1 = b - 0.03;
  m.m({ l: F.CLOTH, c });
  // the cloth sags a little between its arms
  const n = Math.max(1, Math.round((b - a) / 1.6));
  for (let i = 0; i < n; i++) {
    const p = u0 + ((u1 - u0) * i) / n, t = u0 + ((u1 - u0) * (i + 1)) / n, k = (p + t) / 2;
    for (const [x0, x1, s0, s1] of [[p, k, 0, 0.035], [k, t, 0.035, 0]]) {
      m.m({ l: F.CLOTH, c }).quad([x0, y1 - s0, D], [x1, y1 - s1, D], [x1, y, 0.04], [x0, y, 0.04]);
      m.m({ l: F.CLOTH, c, ao: 0.62, glow: 0.45 }).quad([x0, y - 0.015, 0.04], [x1, y - 0.015, 0.04], [x1, y1 - s1 - 0.015, D], [x0, y1 - s0 - 0.015, D]);
      m.m({ l: F.CLOTH, c, ao: 0.94 }).quad([x0, y1 - v, D], [x1, y1 - v, D], [x1, y1 - s1, D], [x0, y1 - s0, D]).m({ l: F.CLOTH, c, ao: 0.6 }).quad([x1, y1 - v, D - 0.01], [x0, y1 - v, D - 0.01], [x0, y1 - s0, D - 0.01], [x1, y1 - s1, D - 0.01]);
    }
  }
  m.m({ l: F.METAL, c: '#c3c5c7' });
  for (let i = 0; i <= n; i++) {
    const u = u0 + ((u1 - u0) * i) / n;
    m.bar([u, y - 0.45, 0.04], [u, y1 - 0.04, D * 0.96], 0.014);
  }
  m.box(u0, y - 0.03, 0.02, u1, y + 0.09, 0.14, 'b');
  if (q.bulbs) bulbs(S, u0, u1, y1 - v - 0.03, D + 0.01);
  void r;
}
/** A pop-up canopy over a stall: four legs with blocks on their feet, a peaked cloth with its hem. */
function tent(S: Site, u: number, w: number, o0: number, c: string) {
  count('tents');
  const m = S.skin, h = w / 2, o = o0 + h, y = S.ground(...m.xz(u, o)), e = y + 2.12, top = y + 2.95;
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    m.m({ l: F.METAL, c: '#dfe1e2' }).bar([u + a * (h - 0.05), y, o + b * (h - 0.05)], [u + a * (h - 0.05), e + 0.02, o + b * (h - 0.05)], 0.02);
    S.near.m({ l: F.CONC, c: '#a9a69e' }).box(u + a * (h - 0.05) - 0.2, y, o + b * (h - 0.05) - 0.1, u + a * (h - 0.05) + 0.2, y + 0.19, o + b * (h - 0.05) + 0.1, 'd');
    o0 >= 0 && S.solids.push({ pts: [[-0.06, -0.06], [0.06, -0.06], [0.06, 0.06], [-0.06, 0.06]].flatMap(([p, q]) => [...m.xz(u + a * (h - 0.05) + p, o + b * (h - 0.05) + q)]), top: e, tall: true });
  }
  // four sides of the peak, each in two folds, light coming through the underside
  const P: [number, number][] = [[-h, h], [h, h], [h, -h], [-h, -h]];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = P[i], [bx, bz] = P[(i + 1) % 4], mx = (ax + bx) / 2, mz = (az + bz) / 2, s = 0.05;
    for (const [px, pz, qx, qz, ps, qs] of [[ax, az, mx, mz, 0, s], [mx, mz, bx, bz, s, 0]]) {
      const p: P3 = [u + px, e - ps, o + pz], q: P3 = [u + qx, e - qs, o + qz], t: P3 = [u, top, o];
      m.m({ l: F.CLOTH, c }).quad(p, q, t, t);
      m.m({ l: F.CLOTH, c, ao: 0.7, glow: 0.4 }).quad(q, p, t, t);
      m.m({ l: F.CLOTH, c, ao: 0.92 }).quad([p[0], p[1] - 0.24, p[2]], [q[0], q[1] - 0.24, q[2]], q, p).m({ l: F.CLOTH, c, ao: 0.6 }).quad([q[0], q[1] - 0.24, q[2]], [p[0], p[1] - 0.24, p[2]], p, q);
    }
  }
  for (const d of [-0.7, 0.7]) S.near.m({ l: F.LIT, c: '#fff4dc', glow: 3 }).box(u + d - 0.16, e - 0.02, o - 0.05, u + d + 0.16, e + 0.03, o + 0.05);
}

function goodsOut(S: Site, list: string[], a: number, b: number, o0: number, r: () => number, door?: number[]) {
  const o = outOf(S, S.near, r);
  let items = list.filter((k) => GOODS[k]);
  // a shop open its whole width sets things out all along it, but for the way in
  if (!door && items.length > 1) items = [...items, ...items, ...items].slice(0, Math.max(items.length, Math.round((b - a) / 1.15)));
  // from both ends towards the middle, the way in left open
  let l = a + 0.05, h = b - 0.05;
  items.forEach((k, i) => {
    const [w, f, d, t] = GOODS[k];
    if (h - l - w < (door ? 0 : 0.95)) return;
    let u = i % 2 ? h - w / 2 : l + w / 2;
    if (door && u + w / 2 > door[0] && u - w / 2 < door[1]) return;
    u += (r() - 0.5) * 0.06;
    const [x, z] = S.near.xz(u, o0 + d / 2);
    if (!S.free(x, z, Math.min(w, d) / 2)) return;
    const y = S.ground(x, z);
    count(`goods ${k}`);
    S.near.lit = 0.35;
    S.near.sub(u, y, o0, (r() - 0.5) * 0.12, () => f(o, w));
    S.near.lit = 0;
    o.solid(u, o0 + d / 2, w / 2, d / 2, y + t);
    if (i % 2) h -= w + 0.06;
    else l += w + 0.06;
  });
}
