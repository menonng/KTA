// The arithmetic behind render/stationtiles.ts: how the pieces of a finish fill a texture, and its bytes.
// Without three.js and the DOM, so that a worker paints them; the page paints the same bytes itself where
// it has no worker, or needs them at once.

/** What is printed on a tile: how much ink lies at (u, v) of two by two pieces. */
const DECOR = {
  /** A flower in a ring. */
  rosette: (u: number, v: number) => {
    const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x), line = (d: number, w: number) => Math.max(0, Math.min(1, (w - Math.abs(d)) * 90));
    const petal = 0.17 + 0.05 * Math.abs(Math.cos(a * 4)), rim = 0.36 + 0.035 * Math.abs(Math.cos(a * 6));
    return 0.85 * Math.max(line(r - petal, 0.013), line(r - rim, 0.013), line(r - 0.29, 0.009), line(r - 0.06, 0.02), r < 0.16 ? line(Math.sin(a * 8) * r, 0.007) : 0);
  },
};
export type DecorId = keyof typeof DECOR;

export interface PieceSpec {
  /** Size of a piece, m. */
  w: number;
  h: number;
  /** Colour of a piece and of the joint (#rrggbb). */
  tone: string;
  joint: string;
  /** Joint width, mm. */
  jw: number;
  /** Every other course shifted by this share of a piece (0: stacked). */
  bond?: number;
  /** How far the pieces differ in shade (0..1; glazed tile 0.06, enamel 0.02, granite 0.08). */
  vary?: number;
  /** What the surface itself looks like. */
  grain?: 'glaze' | 'enamel' | 'granite' | 'terrazzo' | 'slate' | 'brush' | 'ribs' | 'matt';
  /** How coarse and strong the grain is (1). */
  amount?: number;
  /** Roughness of the face (0..1). */
  rough: number;
  metal?: number;
  /** Rounded edge, mm (glazed tile 4, bent metal panel 12, sawn stone 1). */
  bevel?: number;
  /** How far out of true a piece lies (rad; hand-set small tile 0.012, panels 0.003). */
  tilt?: number;
  /** Courses in another colour, counted from the floor: [first, last, colour]. */
  rows?: [number, number, string][];
  /** Scattered pieces in another colour: [share, colour]. */
  mix?: [number, string][];
  /** Blocks of so many pieces across and up in another colour, by turns with the tone. */
  check?: [number, number, string];
  /** Colour of the piece at (i, j), where it differs from the tone. */
  paint?: (i: number, j: number) => string | null;
  /** Printed tiles, two pieces square, where `paint` colours all four: how much of `ink` lies at (u, v) of one (0..1; a drawing of DECOR). */
  decor?: { ink: string; draw: DecorId };
  /** The wide joints run upright only (ribs between tall panels); level joints stay 8 mm. */
  upright?: boolean;
}

const lin = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647 - 58);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/**
 * Value noise that repeats every `px` cells across and `py` up, one row of it at height `y`: `row` holds the
 * lattice values there, `at` reads between them. (The hash is taken once a cell, not four times a texel.)
 */
const noiseRow = (y: number, px: number, py: number, s: number, row: Float64Array) => {
  const yi = Math.floor(y), y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  let fy = y - yi;
  fy = fy * fy * (3 - 2 * fy);
  for (let x = 0; x < px; x++) { const a = hash(x, y0, s); row[x] = a + (hash(x, y1, s) - a) * fy; }
};
const at = (row: Float64Array, px: number, x: number) => {
  const xi = Math.floor(x), x0 = ((xi % px) + px) % px, fx = x - xi, a = row[x0];
  return a + (row[x0 + 1 === px ? 0 : x0 + 1] - a) * fx * fx * (3 - 2 * fx);
};

/** One finish laid out: its texture's size in metres, pieces and texels, and the pieces of their own colour. */
export interface PieceJob {
  p: Omit<PieceSpec, 'paint'>;
  seed: number;
  pu: number;
  pv: number;
  nx: number;
  ny: number;
  W: number;
  H: number;
  own: (string | null)[] | null;
}

/** Lay a finish out over at least `spanU` x `spanV` metres. */
export function layPieces(p: PieceSpec, spanU: number, spanV: number, seed: number): PieceJob {
  const bonded = (p.bond ?? 0) > 0;
  let nx = Math.max(p.w >= 1.2 ? 1 : 2, Math.ceil(spanU / p.w - 0.01));
  let ny = Math.max(p.h >= 1.2 ? 1 : 2, Math.ceil(spanV / p.h - 0.01));
  if (bonded) {
    // (a repeat holds whole steps of the bond)
    const q = Math.max(2, Math.round(1 / p.bond!));
    ny = Math.ceil(ny / q) * q;
  }
  if (p.check) {
    nx = Math.ceil(nx / (2 * p.check[0])) * 2 * p.check[0];
    ny = Math.ceil(ny / (2 * p.check[1])) * 2 * p.check[1];
  }
  const pu = nx * p.w, pv = ny * p.h;
  // 2 mm to 4.7 mm a texel
  const size = (m: number) => (m > 2.6 ? 1024 : m > 0.62 ? 512 : 256);
  const W = size(pu), H = size(pv);
  const { paint, ...rest } = p;
  return { p: rest, seed, pu, pv, nx, ny, W, H, own: paint ? Array.from({ length: nx * ny }, (_, k) => paint(k % nx, Math.floor(k / nx))) : null };
}

/** The painting of its colours (AD) and its relief (RD), four bytes a texel, in steps of 1-2 ms. */
export function pieceSteps(job: PieceJob, AD: Uint8Array, RD: Uint8Array): (() => void)[] {
  const { p, seed, nx, ny, pu, pv, W, H } = job, bonded = (p.bond ?? 0) > 0, draw = p.decor ? DECOR[p.decor.draw] : null;
  const ink = p.decor ? lin(p.decor.ink) : null, tone = lin(p.tone), joint = lin(p.joint), other = p.check ? lin(p.check[2]) : null;
  const rows = (p.rows ?? []).map(([a, b, c]) => [a, b, lin(c)] as const);
  const mix = (p.mix ?? []).map(([s, c]) => [s, lin(c)] as const);
  // (few pieces to a repeat: their differences would come round as a chequer; the shader adds its own)
  const vary = (p.vary ?? 0.05) * (nx * ny < 12 ? 0.4 : 1), amt = p.amount ?? 1, grain = p.grain ?? 'matt', tilt = p.tilt ?? 0.003;
  const mx = pu / W, my = pv / H; // metres a texel
  // a joint is never thinner than a texel, or it breaks up into dots
  const jx = Math.max(p.jw / 2000, mx * 0.55), jy = Math.max((p.upright ? 8 : p.jw) / 2000, my * 0.55);
  const bev = Math.max(0.001, (p.bevel ?? 2) / 1000), bx = Math.max(bev, mx * 1.2), by = Math.max(bev, my * 1.2);
  const steps: (() => void)[] = [];
  // what differs piece by piece, worked out once a course: colour, shade and tilt
  const R0 = new Float64Array(nx), G0 = new Float64Array(nx), B0 = new Float64Array(nx), K0 = new Float64Array(nx), X0 = new Float64Array(nx), Y0 = new Float64Array(nx), PR = new Uint8Array(nx);
  let course = -1;
  const layCourse = (j: number) => {
    course = j;
    let rowTone: readonly [number, number, number] | null = null;
    for (const [a, b, c] of rows) if (j >= a && j <= b) rowTone = c;
    for (let i = 0; i < nx; i++) {
      const q0 = job.own?.[j * nx + i];
      let c: readonly [number, number, number] = rowTone ?? tone;
      if (q0) c = lin(q0);
      else if (other && !rowTone && ((Math.floor(i / p.check![0]) + Math.floor(j / p.check![1])) & 1)) c = other;
      else if (!rowTone && mix.length) {
        let q = hash(i, j, seed + 29);
        for (const [s, m] of mix) {
          if (q < s) { c = m; break; }
          q -= s;
        }
      }
      R0[i] = c[0]; G0[i] = c[1]; B0[i] = c[2];
      K0[i] = 1 + (hash(i, j, seed) - 0.5) * 2 * vary;
      X0[i] = (hash(i, j, seed + 7) - 0.5) * 2 * tilt;
      Y0[i] = (hash(i, j, seed + 13) - 0.5) * 2 * tilt;
      PR[i] = ink && q0 ? 1 : 0;
    }
  };
  // the grain's own cells: [across, up, seed]
  const W5 = Math.round(W / 5), H5 = Math.round(H / 5), W3 = Math.round(W / 3), H3 = Math.round(H / 3);
  const cells: [number, number, number][] = grain === 'granite' || grain === 'terrazzo' ? [[W5, H5, seed + 43]]
    : grain === 'slate' ? [[1024, 1024, seed + 59], [W3, H3, seed + 61]] : grain === 'brush' ? [[6, H, seed + 71]]
    : grain === 'glaze' ? [[nx * 3, ny * 3, seed + 73]] : grain === 'enamel' ? [[nx * 2, ny * 2, seed + 83]] : grain === 'ribs' ? [] : [[24, 24, seed + 97]];
  const scaleV = grain === 'granite' || grain === 'terrazzo' ? [H / 5] : grain === 'slate' ? [90, H / 3] : cells.map((c) => c[1]);
  const NR = cells.map((c) => new Float64Array(c[0])), [n0, n1] = NR, [c0, c1] = cells.map((c) => c[0]);
  const J0 = joint[0], J1 = joint[1], J2 = joint[2];
  const byte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  // (a step of about 1-2 ms)
  const CH = Math.max(2, 3072 / W);
  for (let y0 = 0; y0 < H; y0 += CH) {
    steps.push(() => {
      for (let y = y0; y < Math.min(H, y0 + CH); y++) {
        const vm = (y + 0.5) * my, V = vm / pv;
        const j = Math.min(ny - 1, Math.floor(vm / p.h));
        if (j !== course) layCourse(j);
        const dv = vm - j * p.h, ey0 = Math.min(dv, p.h - dv);
        const off = bonded ? ((j * p.bond!) % 1) * p.w : 0;
        for (let k = 0; k < cells.length; k++) noiseRow(V * scaleV[k], cells[k][0], cells[k][1], cells[k][2], NR[k]);
        const brush = grain === 'brush' ? hash(0, y * 3 + j, seed + 67) * 0.6 : 0;
        for (let x = 0; x < W; x++) {
          const um = (x + 0.5) * mx + off;
          const iu = Math.floor(um / p.w), i = iu % nx;
          const du = um - iu * p.w, printed = PR[i] === 1;
          // (a printed tile has no joints inside)
          const ex = printed ? (i & 1 ? p.w - du : du) : Math.min(du, p.w - du), ey = printed ? (j & 1 ? p.h - dv : dv) : ey0;
          const o = (y * W + x) * 4;
          let c0r = R0[i], c0g = G0[i], c0b = B0[i], k = K0[i], nX = X0[i], nY = Y0[i], rg = 0;
          if (printed) {
            const q = draw!(((i & 1) + du / p.w) / 2, ((j & 1) + dv / p.h) / 2);
            c0r += (ink![0] - c0r) * q;
            c0g += (ink![1] - c0g) * q;
            c0b += (ink![2] - c0b) * q;
          }
          const U = um / pu;
          if (grain === 'glaze') {
            // glaze pools a shade deeper towards the edges of a tile and ripples
            k *= 1 + (Math.min(ex, ey, 0.02) / 0.02 - 0.7) * 0.05 * amt;
            rg += (at(n0, c0, U * c0) - 0.5) * 0.06 * amt;
          } else if (grain === 'enamel') {
            // (no ripple in its normal: under two levels of a byte, a mirror shows it as contour lines)
            k *= 1 + (at(n0, c0, U * c0) - 0.5) * 0.015;
          } else if (grain === 'granite' || grain === 'terrazzo') {
            // crystals of two sizes; terrazzo's chips are larger and rounder
            const big = grain === 'terrazzo' ? 3 : 1;
            const f = hash(x / big, y / big, seed + 41 + (big > 1 ? 1 : 0)), m = at(n0, c0, (U * W) / 5);
            const s = f < 0.2 ? -0.3 * (0.4 + f * 3) : f > 0.86 ? 0.16 : (f - 0.5) * 0.1;
            k *= 1 + (s + (m - 0.5) * 0.14) * amt;
            rg += (m - 0.5) * 0.08;
          } else if (grain === 'slate') {
            const a = at(n0, c0, U * 14 + i * 3.1), d = at(n1, c1, (U * W) / 3);
            k *= 1 + ((a - 0.5) * 0.22 + (d - 0.5) * 0.18) * amt;
            nX += (d - 0.5) * 0.02 * amt;
            nY += (a - 0.5) * 0.025 * amt;
            rg += (a - 0.5) * 0.14;
          } else if (grain === 'brush') {
            const a = brush + at(n0, c0, U * 6) * 0.4;
            k *= 1 + (a - 0.5) * 0.16 * amt;
            nY += (a - 0.5) * 0.05 * amt;
            rg += (a - 0.5) * 0.1;
          } else if (grain === 'ribs') {
            // upright ribs, 5 cm
            const q = ((um * 20) % 1) * Math.PI * 2;
            nX += Math.cos(q) * 0.42 * amt;
            k *= 1 + Math.sin(q) * 0.12 * amt;
          } else k *= 1 + ((hash(x, y, seed + 89) - 0.5) * 0.07 + (at(n0, c0, U * 24) - 0.5) * 0.06) * amt;
          let r = c0r * k, g = c0g * k, b = c0b * k;
          // the edge turns down into the joint
          if (ex < jx + bx || ey < jy + by) {
            const ju = jx - ex, jv = jy - ey;
            if (ex < jx + bx) nX += (du < p.w / 2 ? -1 : 1) * 0.55 * (1 - Math.max(0, ex - jx) / bx) * (ju > 0 ? 0.3 : 1);
            if (ey < jy + by) nY += (dv < p.h / 2 ? -1 : 1) * 0.55 * (1 - Math.max(0, ey - jy) / by) * (jv > 0 ? 0.3 : 1);
            const J = Math.min(1, Math.max(0, Math.max(ju / mx, jv / my) + 0.5));
            if (J > 0) {
              const q = 0.9 + 0.2 * hash(x, y, seed + 101);
              r = (1 - J) * r + J * J0 * q;
              g = (1 - J) * g + J * J1 * q;
              b = (1 - J) * b + J * J2 * q;
              rg += 0.45 * J;
            }
          }
          AD[o] = byte(r);
          AD[o + 1] = byte(g);
          AD[o + 2] = byte(b);
          AD[o + 3] = 255;
          RD[o] = byte(128 + 127 * nX);
          RD[o + 1] = byte(128 + 127 * nY);
          RD[o + 2] = byte(128 + 127 * rg);
          RD[o + 3] = 255;
        }
      }
    });
  }
  return steps;
}

export interface PieceDone { id: number; a: Uint8Array; r: Uint8Array }
// (as a worker: paint what is asked for and hand the bytes over)
const scope = globalThis as unknown as { document?: unknown; WorkerGlobalScope?: unknown; onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown, t: Transferable[]): void };
if (typeof scope.document === 'undefined' && typeof scope.WorkerGlobalScope !== 'undefined')
  scope.onmessage = (e: MessageEvent<{ id: number; job: PieceJob }>) => {
    const { id, job } = e.data, a = new Uint8Array(job.W * job.H * 4), r = new Uint8Array(job.W * job.H * 4);
    for (const f of pieceSteps(job, a, r)) f();
    scope.postMessage({ id, a, r } satisfies PieceDone, [a.buffer, r.buffer]);
  };
