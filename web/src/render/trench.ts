// What stands behind the walls of the underpasses (render/overpass.ts), so that nothing opens into
// the empty space under the map: wherever the ground is cut away a skin of concrete hangs from the
// edge of the hole down past the road (`curtains`: the very contour the ground's shader cuts at),
// the ground between two sunk roads that part is paved (`floors`), and where tunnels meet, part or
// end their walls close round the end (`Halls`). Walls and floors that are there hide all of it.
import type { Geo } from './roadside';

export type Way = { wi: number; half: number; x: number[]; y: number[]; z: number[] };
type Cells = (x: number, z: number) => { retain: Geo; troad: Geo; lining: Geo };

const RC = 12;
const key = (i: number, j: number) => (i + 5000) * 10007 + (j + 5000);

/** The roads below the street, by place. */
export class Halls {
  /** ax, ay, az, bx, by, bz, half width, way, whether its way begins (1) or ends (2) with it (9 each). */
  private segs: number[] = [];
  private grid = new Map<number, number[]>();
  private mix = new Map<number, boolean>();
  private tips = new Map<number, number[]>();
  constructor(profs: Way[], skip: Set<number>) {
    for (const p of profs) {
      if (skip.has(p.wi)) continue;
      this.tips.set(p.wi, [p.x[0], p.z[0], p.x[p.x.length - 1], p.z[p.x.length - 1]]);
      for (let k = 0; k + 1 < p.x.length; k++) {
        if (Math.min(p.y[k], p.y[k + 1]) > -0.02) continue;
        const id = this.segs.length, r = p.half + 4;
        this.segs.push(p.x[k], p.y[k], p.z[k], p.x[k + 1], p.y[k + 1], p.z[k + 1], p.half, p.wi, (k ? 0 : 1) + (k + 2 < p.x.length ? 0 : 2));
        const i1 = Math.floor((Math.max(p.x[k], p.x[k + 1]) + r) / RC), j1 = Math.floor((Math.max(p.z[k], p.z[k + 1]) + r) / RC);
        for (let i = Math.floor((Math.min(p.x[k], p.x[k + 1]) - r) / RC); i <= i1; i++)
          for (let j = Math.floor((Math.min(p.z[k], p.z[k + 1]) - r) / RC); j <= j1; j++) {
            const l = this.grid.get(key(i, j));
            if (l) l.push(id);
            else this.grid.set(key(i, j), [id]);
          }
      }
    }
  }
  /** Every sunk road within 4 m of (x, z): metres past the edge of its lanes, its height there, half width, way,
   *  whether that is at an end of the way or past it. */
  each(x: number, z: number, f: (past: number, y: number, half: number, wi: number, end: boolean) => void) {
    const s = this.segs;
    for (const q of this.grid.get(key(Math.floor(x / RC), Math.floor(z / RC))) ?? []) {
      const dx = s[q + 3] - s[q], dz = s[q + 5] - s[q + 2];
      const t = Math.max(0, Math.min(1, ((x - s[q]) * dx + (z - s[q + 2]) * dz) / (dx * dx + dz * dz || 1)));
      const ex = x - s[q] - dx * t, ez = z - s[q + 2] - dz * t, e2 = ex * ex + ez * ez, far = s[q + 6] + 4;
      if (e2 < far * far) f(Math.sqrt(e2) - s[q + 6], s[q + 1] + (s[q + 4] - s[q + 1]) * t, s[q + 6], s[q + 7], (t === 0 && (s[q + 8] & 1) > 0) || (t === 1 && s[q + 8] > 1));
    }
  }
  /** The ways within 4 m of (x, z), each at its nearest. */
  near(x: number, z: number) {
    const l: { wi: number; past: number; y: number; half: number; end: boolean }[] = [];
    this.each(x, z, (past, y, half, wi, end) => {
      const q = l.find((e) => e.wi === wi);
      if (!q) l.push({ wi, past, y, half, end });
      else if (past < q.past) Object.assign(q, { past, y, end });
    });
    return l;
  }
  /** Is (x, z) in the lanes of a way between its ends? */
  goes(x: number, z: number) {
    return this.near(x, z).some((e) => e.past < -0.2 && !e.end);
  }
  /** Does way `wi` end within `r` m of (x, z)? */
  tip(wi: number, x: number, z: number, r: number) {
    const t = this.tips.get(wi);
    return !!t && Math.min(Math.hypot(x - t[0], z - t[1]), Math.hypot(x - t[2], z - t[3])) < r;
  }
  /** Can (x, z) lie between two roads, or by the end of one? */
  mixed(x: number, z: number) {
    const s = this.segs, k = key(Math.floor(x / RC), Math.floor(z / RC));
    let m = this.mix.get(k);
    if (m === undefined) {
      const l = this.grid.get(k);
      this.mix.set(k, (m = !!l && l.some((q) => s[q + 8] > 0 || s[q + 7] !== s[l[0] + 7])));
    }
    return m;
  }
  /** Is (x, z) at least `by` m inside the lanes of one? */
  covers(x: number, z: number, by: number) {
    const s = this.segs, l = this.grid.get(key(Math.floor(x / RC), Math.floor(z / RC)));
    if (l)
      for (const q of l) {
        const dx = s[q + 3] - s[q], dz = s[q + 5] - s[q + 2], r = s[q + 6] - by;
        const t = Math.max(0, Math.min(1, ((x - s[q]) * dx + (z - s[q + 2]) * dz) / (dx * dx + dz * dz || 1)));
        const ex = x - s[q] - dx * t, ez = z - s[q + 2] - dz * t;
        if (r > 0 && ex * ex + ez * ez < r * r) return true;
      }
    return false;
  }
  /** Inside another road below the street (`pad` m past its lanes) at about height `y`. */
  inside(x: number, z: number, y: number, but: number, pad: number) {
    let is = false;
    this.each(x, z, (past, h, _, wi) => (is ||= wi !== but && past < pad && Math.abs(h - y) < 4));
    return is;
  }
}

const B = 64, FAR = -2;
/** The level the ground's shader cuts at, in metres inside the rectangles (its byte: 128 + 63.5 e). */
const AT = -0.5 / 63.5;

/** How far inside the cut rectangles (x, z, ux, uz, half length, half width; m, within 2) every texel of
 *  the cut mask lies: Overpass.redrawMask over the whole map. */
export class CutField {
  readonly blocks = new Map<number, Float32Array>();
  private last = NaN;
  private hit: Float32Array | undefined;
  *fill(cuts: number[]): Generator<void, void> {
    for (let q = 0; q < cuts.length; q += 6) {
      if (q % 192 === 0) yield;
      const [cx, cz, ux, uz, hl, hw] = [cuts[q], cuts[q + 1], cuts[q + 2], cuts[q + 3], cuts[q + 4], cuts[q + 5]];
      const r = Math.hypot(hl, hw) + 2;
      for (let j = Math.floor(cz - r); j <= Math.ceil(cz + r); j++)
        for (let i = Math.floor(cx - r); i <= Math.ceil(cx + r); i++) {
          const dx = i + 0.5 - cx, dz = j + 0.5 - cz;
          const e = Math.min(hw - Math.abs(-dx * uz + dz * ux), hl + 0.75 - Math.abs(dx * ux + dz * uz));
          if (e <= FAR) continue;
          const bk = key(Math.floor(i / B), Math.floor(j / B));
          let b = this.blocks.get(bk);
          if (!b) this.blocks.set(bk, (b = new Float32Array(B * B).fill(FAR)));
          const o = (j - Math.floor(j / B) * B) * B + i - Math.floor(i / B) * B;
          if (e > b[o]) b[o] = Math.min(2, e);
        }
    }
  }
  /** At texel (i, j): its middle is at (i + 0.5, j + 0.5). */
  texel(i: number, j: number) {
    const bi = Math.floor(i / B), bj = Math.floor(j / B), k = key(bi, bj);
    if (k !== this.last) (this.last = k), (this.hit = this.blocks.get(k));
    return this.hit ? this.hit[(j - bj * B) * B + i - bi * B] : FAR;
  }
  /** Is the ground cut away at (x, z)? */
  open(x: number, z: number) {
    const i = Math.floor(x - 0.5), j = Math.floor(z - 0.5), u = x - 0.5 - i, v = z - 0.5 - j;
    const a = this.texel(i, j) * (1 - u) + this.texel(i + 1, j) * u, b = this.texel(i, j + 1) * (1 - u) + this.texel(i + 1, j + 1) * u;
    return a * (1 - v) + b * v > AT;
  }
  /** Every square between four texels with any of them inside, a block of them at a time. */
  *each(f: (i: number, j: number, a: number, b: number, c: number, d: number) => void): Generator<void, void> {
    for (const k of this.blocks.keys()) {
      yield;
      const bi = Math.floor(k / 10007) - 5000, bj = (k % 10007) - 5000;
      // (a square belongs to the block of its first texel, or to the one after it where that has none)
      const i0 = this.blocks.has(key(bi - 1, bj)) ? 0 : -1, j0 = this.blocks.has(key(bi, bj - 1)) ? 0 : -1;
      for (let j = j0; j < B; j++)
        for (let i = i0; i < B; i++) {
          const x = bi * B + i, z = bj * B + j;
          const a = this.texel(x, z), b = this.texel(x + 1, z), c = this.texel(x + 1, z + 1), d = this.texel(x, z + 1);
          if (Math.max(a, b, c, d) > AT) f(x, z, a, b, c, d);
        }
    }
  }
}

/** Clear height under what lies over a road that goes on below (m), as render/overpass.ts's roofs and beams. */
const clear = (half: number) => (half <= 4.6 ? 3.75 : 4.7);

/** The skin of the cuttings: from the edge of every hole in the ground down past the road in it, open
 *  where the road goes on under the street; and the floor between roads that part. `bed`: how high the
 *  ground of a stream's channel lies at a point (NaN outside one): there the skin shows from both sides. */
export function* curtains(field: CutField, halls: Halls, cell: Cells, bed: (x: number, z: number) => number): Generator<void, { wall: number; floor: number }> {
  const stats = { wall: 0, floor: 0 };
  /** From where down to where it hangs at (x, z); null: nowhere. */
  const foot = (x: number, z: number, gx: number, gz: number): [number, number] | null => {
    let side = Infinity, pass = -Infinity, top = 0.02, on = false;
    // (does a road go on under the street from here, out of the hole? Round the end of one there is a wall)
    for (const r of [0.8, 2, 3]) on ||= halls.goes(x - gx * r, z - gz * r);
    for (const { wi, past, y, half } of halls.near(x, z)) {
      // (a road that comes down through the edge: from under its asphalt; at its side a wall)
      const through = past < (y < -0.35 ? -0.5 : 0.3) && (on || y > -0.35 || !halls.tip(wi, x, z, half + 3));
      if (through) y > -2.2 ? (top = Math.min(top, y - 0.04)) : (pass = Math.max(pass, y + clear(half)));
      if (past < 3.5 && (!through || y > -2.2)) side = Math.min(side, y - 0.6);
    }
    let low = side === Infinity ? -0.6 : side;
    if (pass > -Infinity) low = Math.max(pass, Math.min(side, pass));
    return low > top - 0.05 ? null : [top, low];
  };
  // (every point of the edge belongs to two squares)
  const feet = new Map<number, [number, number] | null>();
  const footAt = (x: number, z: number, gx: number, gz: number) => {
    const id = Math.round((x + 40000) * 64) * 8388608 + Math.round((z + 40000) * 64);
    let f = feet.get(id);
    if (f === undefined) feet.set(id, (f = foot(x, z, gx, gz)));
    return f;
  };
  /** The ground between the roads, and up to a metre and a half behind the edge of the hole (a wall may stand
   *  farther out than it): the square at texel (i, j). */
  const paved = new Set<number>(), CORNERS = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const pave = (i: number, j: number) => {
    if (!halls.mixed(i + 1, j + 1)) return;
    const id = (i + 40000) * 80021 + j + 40000;
    if (paved.has(id)) return;
    paved.add(id);
    const x = i + 0.5, z = j + 0.5;
    if (halls.covers(x + 0.5, z + 0.5, 0.4)) return;
    // (beside one road alone its own skin does: `hull`)
    let bare = false, one = -1, more = false, least = Infinity;
    for (const [u, v] of [[0.5, 0.5], ...CORNERS]) {
      let any = false, near = false;
      halls.each(x + u, z + v, (past, y, _, wi, end) => {
        near = true;
        if (y < least) least = y;
        any ||= past < 0.35;
        more ||= end || (one >= 0 && one !== wi);
        one = wi;
      });
      if (near && !any) bare = true;
    }
    if (!bare || !more) return;
    const ys = CORNERS.map(([u, v]) => {
      let w = 0, s = 0;
      halls.each(x + u, z + v, (past, y) => {
        // (beside a much higher one it stays down: a slope up to it would stand there like a splinter)
        if (y > least + 1) return;
        const e = 1 / (Math.max(0, past) + 0.15) ** 3;
        w += e;
        s += e * y;
      });
      return (w ? s / w : least < 0 ? least : -0.3) - 0.1;
    });
    const G = cell(x, z).troad, vert = (u: number, v: number, y: number) => G.vert(x + u, y, z + v, 0, 1, 0, 0.08 + 0.36 * Math.abs((((x + u) / 4) % 1 + 1) % 1 * 2 - 1), (z + v) / 8);
    G.quad(vert(0, 1, ys[3]), vert(0, 0, ys[0]), vert(1, 1, ys[2]), vert(1, 0, ys[1]));
    stats.floor++;
  };
  yield* field.each((i, j, a, b, c, d) => {
    const x = i + 0.5, z = j + 0.5;
    // the edge of the hole through this square
    if (Math.min(a, b, c, d) <= AT) {
      const p: [number, number][] = [], cut = (u: number, v: number) => (AT - u) / (v - u);
      if (a > AT !== b > AT) p.push([x + cut(a, b), z]);
      if (b > AT !== c > AT) p.push([x + 1, z + cut(b, c)]);
      if (c > AT !== d > AT) p.push([x + 1 - cut(c, d), z + 1]);
      if (d > AT !== a > AT) p.push([x, z + 1 - cut(d, a)]);
      // (two corners across from each other: joined over the middle or not, as the shader sees it)
      const pairs = p.length < 4 ? [[0, 1]] : (a + b + c + d) / 4 > AT === a > AT ? [[0, 1], [2, 3]] : [[3, 0], [1, 2]];
      for (const [m, n] of pairs) {
        const [q, r] = [p[m], p[n]];
        if (Math.hypot(q[0] - r[0], q[1] - r[1]) < 1e-3) continue;
        const u = (q[0] + r[0]) / 2 - x, v = (q[1] + r[1]) / 2 - z;
        let gx = (b - a) * (1 - v) + (c - d) * v, gz = (d - a) * (1 - u) + (c - b) * u;
        const l = Math.hypot(gx, gz) || 1;
        gx /= l;
        gz /= l;
        let fq = footAt(q[0], q[1], gx, gz), fr = footAt(r[0], r[1], gx, gz);
        if (!fq && !fr) continue;
        fq ??= fr!;
        fr ??= fq;
        const G = cell(q[0], q[1]).retain, along = (e: [number, number]) => (e[0] * gz - e[1] * gx) / 3;
        const vert = (e: [number, number], y: number) => {
          // (a hand past its ends: two that meet at a corner leave no hairline)
          const o = e === s ? t : s, far = 0.04 / Math.hypot(e[0] - o[0], e[1] - o[1]);
          return G.vert(e[0] - gx * 0.02 + (e[0] - o[0]) * far, y, e[1] - gz * 0.02 + (e[1] - o[1]) * far, gx, 0, gz, along(e), y / 1.5);
        };
        const [s, t] = (r[0] - q[0]) * gz - (r[1] - q[1]) * gx > 0 ? [q, r] : [r, q], fs = s === q ? fq : fr, ft = s === q ? fr : fq;
        G.quad(vert(s, fs[1]), vert(s, fs[0]), vert(t, ft[1]), vert(t, ft[0]));
        const under = bed(q[0] - gx * 0.6, q[1] - gz * 0.6);
        if (Number.isFinite(under)) {
          const back = (e: [number, number], y: number) => G.vert(e[0] - gx * 0.05, y, e[1] - gz * 0.05, -gx, 0, -gz, along(e), y / 1.5);
          G.quad(back(s, Math.min(fs[1], under - 0.6)), back(s, fs[0]), back(t, Math.min(ft[1], under - 0.6)), back(t, ft[0]));
        }
        stats.wall++;
      }
    }
    for (let q = 0; q < 9; q++) if (q === 4 || Math.min(a, b, c, d) <= AT) pave(i + (q % 3) - 1, j + Math.floor(q / 3) - 1);
  });
  return stats;
}

/** A second skin close behind the walls, the road and the roof of a sunk road (`y`: its profile, `out`: how
 *  far from its middle, `roof` over it, null for an open one): whatever hairline stays open between two of
 *  them shows concrete, not the sky. It stops where another road runs through it. */
export function hull(p: { wi: number; x: number[]; y: number[]; z: number[] }, tx: number[], tz: number[], out: number, roof: number[] | null, bare: (k: number) => boolean, halls: Halls, field: CutField, cell: Cells) {
  const n = p.x.length;
  let quads = 0;
  for (let k = 0; k + 1 < n; k++) {
    if (bare(k) || bare(k + 1) || (!roof && Math.max(p.y[k], p.y[k + 1]) > -0.02)) continue;
    const len = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]);
    if (len < 0.01) continue;
    // (a little past its own ends)
    const e0 = roof && k === 0 ? -0.6 / len : 0, e1 = roof && k === n - 2 ? 1 + 0.6 / len : 1;
    const G = cell(p.x[k], p.z[k]).retain;
    const at = (u: number, o: number): [number, number] => {
      const m = (a: number[]) => a[k] + (a[k + 1] - a[k]) * u, v = Math.max(0, Math.min(1, u));
      const nx = tz[k] + (tz[k + 1] - tz[k]) * v, nz = tx[k] + (tx[k + 1] - tx[k]) * v;
      return [m(p.x) + nx * o, m(p.z) - nz * o];
    };
    const h = (l: number[], u: number) => l[k] + (l[k + 1] - l[k]) * u;
    /** Is another road near this length (then it goes in squares of a metre or so)? */
    let near = false;
    for (const u of [0, 0.5, 1]) for (const o of [-out, 0, out]) halls.each(...at(u, o), (_, y, __, wi) => (near ||= wi !== p.wi && Math.abs(y - h(p.y, u)) < 7));
    const m = near ? Math.max(1, Math.ceil((len * (e1 - e0)) / 1.2)) : 1, w = near ? Math.ceil((2 * out) / 1.2) : 1;
    for (let a = 0; a < m; a++) {
      const u0 = e0 + ((e1 - e0) * a) / m, u1 = e0 + ((e1 - e0) * (a + 1)) / m, um = (u0 + u1) / 2, y = h(p.y, um);
      // its sides
      for (const sd of [1, -1]) {
        const [x, z] = at(um, sd * out);
        if (near && halls.inside(x, z, y, p.wi, 0.7)) continue;
        if (!roof) continue;
        const v = (u: number, y: number, t: number) => { const q = at(u, sd * out); return G.vert(q[0], y, q[1], -sd * tz[k], 0, sd * tx[k], (u * len) / 3, t); };
        G.quad(v(u0, h(p.y, u0) - 0.6, 0), v(u0, h(roof, u0) + 0.35, 1), v(u1, h(p.y, u1) - 0.6, 0), v(u1, h(roof, u1) + 0.35, 1));
        quads++;
      }
      for (let b = 0; b < w; b++) {
        const o0 = out * ((2 * b) / w - 1), o1 = out * ((2 * (b + 1)) / w - 1), [x, z] = at(um, (o0 + o1) / 2);
        // (under another road's floor, over another's roof; none where that one's own lanes are)
        let low = false, high = false, drop = 0.55;
        if (near)
          halls.each(x, z, (past, q, half, wi) => {
            if (wi === p.wi || past > 1.6 || q > y + 5.5 || q < y - 7) return;
            // (each has its own roof and floor where one has room under the other)
            if (roof && (q < y - clear(half) - 0.6 || q > h(roof, um) + 0.6)) return;
            if (q < y - 0.05) past < -0.3 ? (low = true) : (drop = Math.max(drop, y - q + 0.15));
            else if (q > y + 0.05 && past < 1.2) high = true;
          });
        const sheet = (l: number[], d: number, ny: number) => {
          const v = (u: number, o: number) => { const q = at(u, o); return G.vert(q[0], h(l, u) + d, q[1], 0, ny, 0, (u * len) / 3, o / 3); };
          G.quad(v(u0, o0), v(u0, o1), v(u1, o0), v(u1, o1));
          quads++;
        };
        if (!low) sheet(p.y, -drop, 1);
        if (roof && !high && h(roof, um) + 0.35 < -0.02 && !field.open(x, z)) sheet(roof, 0.35, -1);
      }
    }
  }
  return quads;
}

/** The side of a sunk road's bed (`out` from its middle, `y` its top) where another runs beside it lower down. */
export function steps(p: { wi: number; x: number[]; y: number[]; z: number[] }, tx: number[], tz: number[], out: number, y: number[], halls: Halls, cell: Cells) {
  for (let k = 0; k + 1 < p.x.length; k++) {
    if (Math.min(p.y[k], p.y[k + 1]) > -0.06) continue;
    const len = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]), m = Math.max(1, Math.ceil(len));
    for (const sd of [1, -1]) {
      const at = (u: number, o: number): [number, number] => [p.x[k] + (p.x[k + 1] - p.x[k]) * u + (tz[k] + (tz[k + 1] - tz[k]) * u) * o, p.z[k] + (p.z[k + 1] - p.z[k]) * u - (tx[k] + (tx[k + 1] - tx[k]) * u) * o];
      for (let j = 0; j < m; j++) {
        const h = (u: number) => y[k] + (y[k + 1] - y[k]) * u, um = (j + 0.5) / m;
        let low = Infinity;
        halls.each(...at(um, sd * (out + 0.2)), (past, q, half, wi) => {
          // (one with room for its own roof under this one only crosses beneath)
          if (wi !== p.wi && past < 1.6 && q < h(um) - 0.1 && q > h(um) - clear(half) - 0.6) low = Math.min(low, q);
        });
        if (low === Infinity) continue;
        const G = cell(p.x[k], p.z[k]).retain;
        const v = (u: number, t: number) => { const q = at(u, sd * out); return G.vert(q[0], t, q[1], sd * tz[k], 0, -sd * tx[k], (u * len) / 3, t / 1.5); };
        const u0 = (j - 0.05) / m, u1 = (j + 1.05) / m;
        G.quad(v(u0, low - 0.6), v(u0, h(u0)), v(u1, low - 0.6), v(u1, h(u1)));
      }
    }
  }
}

/** The same over their heads: from the edge of a covered tunnel's roof up to the higher one of the tunnel
 *  beside it that it opens into. */
export function brows(p: { wi: number; x: number[]; y: number[]; z: number[] }, tx: number[], tz: number[], out: number, roof: number[], halls: Halls, cell: Cells) {
  for (let k = 0; k + 1 < p.x.length; k++) {
    if (Math.min(roof[k], roof[k + 1]) > -0.3) continue;
    const len = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]), m = Math.max(1, Math.ceil(len));
    for (const sd of [1, -1]) {
      const at = (u: number, o: number): [number, number] => [p.x[k] + (p.x[k + 1] - p.x[k]) * u + (tz[k] + (tz[k + 1] - tz[k]) * u) * o, p.z[k] + (p.z[k + 1] - p.z[k]) * u - (tx[k] + (tx[k + 1] - tx[k]) * u) * o];
      for (let j = 0; j < m; j++) {
        const h = (l: number[], u: number) => l[k] + (l[k + 1] - l[k]) * u, um = (j + 0.5) / m, y = h(p.y, um);
        let up = 0;
        for (const { wi, past, y: q } of halls.near(...at(um, sd * (out + 0.2)))) if (wi !== p.wi && past < 1.6 && q > y + 0.05 && q < h(roof, um) - 0.6) up = Math.max(up, q - y);
        if (!up) continue;
        const G = cell(p.x[k], p.z[k]).retain;
        const v = (u: number, top: boolean) => {
          const q = at(u, sd * (out + 0.02)), b = h(roof, u) - 0.02, t = top ? Math.max(b, Math.min(-0.04, b + up + 0.4)) : b;
          return G.vert(q[0], t, q[1], sd * tz[k], 0, -sd * tx[k], (u * len) / 3, t / 1.5);
        };
        const u0 = (j - 0.05) / m, u1 = (j + 1.05) / m;
        G.quad(v(u0, false), v(u0, true), v(u1, false), v(u1, true));
      }
    }
  }
}

/** The edge of a sunk road under the floor of a higher one that reaches over its lanes: it has no wall of its
 *  own there, as if the two were one hall. */
export function risers(p: { wi: number; x: number[]; y: number[]; z: number[] }, tx: number[], tz: number[], out: number, halls: Halls, cell: Cells) {
  for (let k = 0; k + 1 < p.x.length; k++) {
    if (Math.min(p.y[k], p.y[k + 1]) > -0.6) continue;
    const len = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]), m = Math.max(1, Math.ceil(len));
    for (const sd of [1, -1]) {
      const at = (u: number, o: number): [number, number] => [p.x[k] + (p.x[k + 1] - p.x[k]) * u + (tz[k] + (tz[k + 1] - tz[k]) * u) * o, p.z[k] + (p.z[k + 1] - p.z[k]) * u - (tx[k] + (tx[k + 1] - tx[k]) * u) * o];
      const h = (u: number) => p.y[k] + (p.y[k + 1] - p.y[k]) * u;
      for (let j = 0; j < m; j++) {
        const um = (j + 0.5) / m, y = h(um), [x, z] = at(um, sd * (out + 0.05));
        // (at the nearest of each way; none where a third one goes on at this one's own height)
        let up = 0, open = false;
        for (const { wi, past, y: q } of halls.near(x, z)) {
          if (wi === p.wi || past > 0.35) continue;
          if (Math.abs(q - y) <= 0.15) open = true;
          else if (q > y && q < y + 5) up = Math.max(up, q - y);
        }
        if (!up || open) continue;
        const G = cell(p.x[k], p.z[k]).retain, u0 = (j - 0.05) / m, u1 = (j + 1.05) / m;
        const v = (u: number, t: number) => { const q = at(u, sd * (out + 0.02)); return G.vert(q[0], t, q[1], -sd * tz[k], 0, sd * tx[k], (u * len) / 3, t / 1.5); };
        G.quad(v(u0, h(u0) - 0.4), v(u0, h(u0) + up + 0.05), v(u1, h(u1) - 0.4), v(u1, h(u1) + up + 0.05));
      }
    }
  }
}

/** The underside of a road where a sunk one lies lower beneath it: its sides hang there with nothing between.
 *  (High decks have their own.) */
export function soffit(p: { wi: number; x: number[]; y: number[]; z: number[] }, tx: number[], tz: number[], out: number, halls: Halls, cell: Cells) {
  let quads = 0;
  for (let k = 0; k + 1 < p.x.length; k++) {
    if (Math.min(p.y[k], p.y[k + 1]) > 4.6) continue;
    const at = (u: number, o: number): [number, number] => [p.x[k] + (p.x[k + 1] - p.x[k]) * u + (tz[k] + (tz[k + 1] - tz[k]) * u) * o, p.z[k] + (p.z[k + 1] - p.z[k]) * u - (tx[k] + (tx[k + 1] - tx[k]) * u) * o];
    const h = (u: number) => p.y[k] + (p.y[k + 1] - p.y[k]) * u;
    const under = (u: number, o: number) => {
      let is = false;
      const y = h(u) - 0.4;
      halls.each(...at(u, o), (past, q, _, wi) => (is ||= wi !== p.wi && past < 0.6 && q < y && q > y - 9));
      return is;
    };
    const rough = Math.ceil((2 * out) / 3);
    let any = false;
    for (let j = 0; j <= rough && !any; j++) any = under(0.5, out * ((2 * j) / rough - 1));
    if (!any) continue;
    const len = Math.hypot(p.x[k + 1] - p.x[k], p.z[k + 1] - p.z[k]), m = Math.max(1, Math.ceil(len / 1.3)), w = Math.ceil((2 * out) / 1.3), G = cell(p.x[k], p.z[k]).retain;
    const v = (u: number, o: number) => { const q = at(u, o); return G.vert(q[0], h(u) - 0.35, q[1], 0, -1, 0, (u * len) / 3, o / 3); };
    for (let a = 0; a < m; a++)
      for (let b = 0; b < w; b++) {
        const o0 = out * ((2 * b) / w - 1), o1 = out * ((2 * (b + 1)) / w - 1);
        if (!under((a + 0.5) / m, (o0 + o1) / 2)) continue;
        G.quad(v(a / m, o0), v(a / m, o1), v((a + 1) / m, o0), v((a + 1) / m, o1));
        quads++;
      }
  }
  return quads;
}

/** Closes round the end `k` of covered tunnel `p` (`dir`: which way out along it, tx/tz its direction there):
 *  a wall right across where nothing goes on, else what the ways that go on leave open beside and over them. */
export function tunnelEnd(p: Way, tx: number, tz: number, k: number, dir: number, floor: number, roof: number, H: number, dead: boolean, halls: Halls, field: CutField, cell: Cells) {
  const c = cell(p.x[k], p.z[k]), G = c.lining, x0 = p.x[k], z0 = p.z[k];
  const wall = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, u0: number) => {
    // (a hand past its ends: behind the next one)
    const l = 0.08 / (Math.hypot(bx - ax, bz - az) || 1), ex = (bx - ax) * l, ez = (bz - az) * l;
    (ax -= ex), (az -= ez), (bx += ex), (bz += ez);
    const u1 = u0 + Math.hypot(bx - ax, bz - az) / 4, h = roof - floor;
    const v = (x: number, z: number, y: number, u: number) => G.vert(x, y, z, nx, 0, nz, u, (y - floor) / h);
    const flip = (bx - ax) * nz - (bz - az) * nx < 0;
    const [a, b] = flip ? [[bx, bz], [ax, az]] : [[ax, az], [bx, bz]];
    G.quad(v(a[0], a[1], floor - 0.05, u0), v(a[0], a[1], roof + 0.05, u0), v(b[0], b[1], floor - 0.05, u1), v(b[0], b[1], roof + 0.05, u1));
  };
  const ox = tx * dir, oz = tz * dir;
  if (dead) return wall(x0 + oz * H + ox * 0.05, z0 - ox * H + oz * 0.05, x0 - oz * H + ox * 0.05, z0 + ox * H + oz * 0.05, -ox, -oz, 0);
  const R = H + 0.12, S = Math.max(10, Math.ceil(R * 2.4));
  const at = (i: number, r: number): [number, number] => {
    const a = -Math.PI / 2 + (Math.PI * i) / S, s = Math.sin(a), t = Math.cos(a);
    return [x0 + (ox * t + oz * s) * r, z0 + (oz * t - ox * s) * r];
  };
  for (let i = 0; i < S; i++) {
    const m = at(i + 0.5, R), a = at(i, R), b = at(i + 1, R);
    if (!halls.inside(m[0], m[1], p.y[k], p.wi, 0.45)) wall(a[0], a[1], b[0], b[1], (x0 - m[0]) / R, (z0 - m[1]) / R, (i * Math.PI * R) / S / 4);
    // the road and the roof over the wedge between them
    const f = (q: [number, number]) => {
      let w = 0.02, s = 0.02 * p.y[k];
      halls.each(q[0], q[1], (past, y) => {
        if (Math.abs(y - p.y[k]) > 3) return;
        const e = 1 / (Math.max(0, past) + 0.15) ** 3;
        w += e;
        s += e * y;
      });
      return c.troad.vert(q[0], s / w + 0.02, q[1], 0, 1, 0, 0.08 + 0.36 * Math.abs((((q[0] / 4) % 1) + 1) % 1 * 2 - 1), q[1] / 8);
    };
    const g = [f([x0, z0]), f(a), f(b)], turn = (a[0] - x0) * (b[1] - z0) - (a[1] - z0) * (b[0] - x0) > 0;
    c.troad.idx.push(g[0], turn ? g[2] : g[1], turn ? g[1] : g[2]);
    if ([a, b, m, at(i + 0.5, R / 2)].some((q) => field.open(q[0], q[1]))) continue;
    const v = (q: [number, number]) => G.vert(q[0], roof + 0.03, q[1], 0, -1, 0, (q[0] + q[1]) / 8, 0.6);
    const o = v([x0, z0]), va = v(a), vb = v(b);
    if (turn) G.idx.push(o, va, vb);
    else G.idx.push(o, vb, va);
  }
}
