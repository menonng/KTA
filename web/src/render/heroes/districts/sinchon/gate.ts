// 독립문: the granite gate of 1897, 11.48 m wide and 14.28 m tall, and the two stumps of the older gate before it.
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { L, moulding } from './parts';

/** Its middle and the way its broad side to the park runs (from 2025 street photographs, within some 5 m). */
export const GATE: V2 = [2999.4, -1684.9], RUN: V2 = [-0.5, 0.866];
export const WIDE = 11.1, DEEP = 6.4;
/** A point `u` along the broad side from the middle, `d` out to the park. */
export const gateAt = (u: number, d: number): V2 => [GATE[0] + RUN[0] * u - RUN[1] * d, GATE[1] + RUN[1] * u + RUN[0] * d];

export function stoneGate(k: Kit) {
  const st = rgb(136, 127, 109), S = L(st, 0.56, 0.31, 2), P = L(rgb(150, 142, 124)), D = L(shade(st, 0.72), 0.56, 0.31, 2), R = rng(1897);
  const w = WIDE / 2, h = DEEP / 2, r = 2.45, spring = 7.1, top = 11.2, notch = 0.98, col = 0.9, n = 14;
  const corner: V2[] = [gateAt(-w, h), gateAt(w, h), gateAt(w, -h), gateAt(-w, -h)];
  const F = [0, 1, 2, 3].map((i) => new Face(k, corner[i], corner[(i + 1) % 4]));
  const arc = (i: number, e = 0): V2 => [w - Math.cos((Math.PI * i) / n) * (r + e), spring + Math.sin((Math.PI * i) / n) * (r + e)];
  /** Blocks standing a finger's breadth out of the wall here and there, runs of rust and lichen. */
  const rough = (f: Face, free: (u: number, y: number) => boolean, seed: number) => {
    const q = rng(seed);
    k.detail(() => {
      for (let i = 0; i < f.len * 13; i++) {
        const j = Math.floor(q() * 34), y = 0.5 + j * 0.31, u = (Math.floor(q() * (f.len / 0.56)) + (j % 2) * 0.5) * 0.56, a = Math.min(f.len - 0.02, u + 0.54);
        if (a - u < 0.2 || !free(u, y) || !free(a, y + 0.3)) continue;
        f.box('stone', u + 0.01, a, y + 0.01, y + 0.3, 0, 0.012 + q() * 0.03, L(shade(st, 0.78 + q() * 0.42)));
      }
      for (let i = 0; i < 16; i++) { const u = q() * f.len, l = 0.8 + q() * 3; if (free(u, top - 0.2) && free(u, top - 0.2 - l)) for (let b = 0; b < 3; b++) f.rect('stone', u + b * 0.05, u + b * 0.05 + 0.03, top - 0.1 - l * (0.6 + q() * 0.4), top - 0.1, 0.046, L(q() < 0.35 ? rgb(138, 106, 62) : shade(st, 0.62))); }
    });
  };
  for (const s of [0, 2]) {
    const f = F[s];
    f.rect('stone', 0, w - r - notch, 0, top, 0, S);
    f.rect('stone', w + r + notch, WIDE, 0, top, 0, S);
    f.rect('stone', w - r - notch, w - r, spring, top, 0, S);
    f.rect('stone', w + r, w + r + notch, spring, top, 0, S);
    for (let i = 0; i < n; i++) {
      const a = arc(i), b = arc(i + 1);
      k.quad('stone', f.at(...a), f.at(...b), f.at(b[0], top), f.at(a[0], top), S, [a, b, [b[0], top], [a[0], top]]);
      // the vault, half the way through from each side, of darker brick
      k.quad('stone', f.at(...b, 0), f.at(...a, 0), f.at(...a, -h), f.at(...b, -h), L(rgb(96, 70, 58), 0.4, 0.2, 2));
      // voussoirs
      const e = 0.62, g = 0.02;
      const A = (t: number, o: number): V2 => [w - Math.cos((Math.PI * t) / n) * (r + o), spring + Math.sin((Math.PI * t) / n) * (r + o)];
      f.plate('stone', [A(i + g, 0), A(i + g, e), A(i + 1 - g, e), A(i + 1 - g, 0)], -0.02, 0.07, L(shade(rgb(164, 155, 136), 0.86 + R() * 0.24)), P, 'stone');
    }
    for (const q of [-1, 1]) {
      // the corner of the passage cut back, a square column in it on a plinth, its capital in five steps
      const at = (e: number) => w + q * e, lo = (a: number, b: number): [number, number] => [Math.min(at(a), at(b)), Math.max(at(a), at(b))];
      const [n0, n1] = lo(r, r + notch), [c0, c1] = lo(r - 0.02, r + col - 0.12);
      f.box('stone', n0, n1, 0, 1.65, -notch, 0, S);
      f.box('stone', n0 - 0.04, n1 + 0.02, 1.65, 1.95, -notch, 0.05, P);
      f.rect('stone', n0, n1, 1.95, spring, -notch, D);
      k.quad('stone', ...((q < 0 ? [f.at(n0, 1.95, 0), f.at(n0, 1.95, -notch), f.at(n0, spring, -notch), f.at(n0, spring, 0)] : [f.at(n1, 1.95, -notch), f.at(n1, 1.95, 0), f.at(n1, spring, 0), f.at(n1, spring, -notch)]) as [V3, V3, V3, V3]), D);
      f.box('stone', c0, c1, 1.95, 6.05, -0.86, -0.1, L(rgb(160, 150, 130), 0, 1.36));
      let y = 5.75;
      for (const [dy, o] of [[0.14, 0.05], [0.24, 0.02], [0.14, 0.1], [0.3, 0.12], [0.16, 0.2], [0.28, 0.26], [0.1, 0.32]] as V2[]) f.box('stone', Math.max(n0 - 0.24, c0 - o), Math.min(n1 + 0.2, c1 + o), y, (y += dy), -notch, -0.1 + o, P);
      // the wall of the passage behind it
      const [p, z] = q < 0 ? [f.xz(at(r), -notch), f.xz(at(r), -h)] : [f.xz(at(r), -h), f.xz(at(r), -notch)];
      const g = new Face(k, p, z);
      g.rect('stone', 0, g.len, 0, spring, 0, D);
      g.box('stone', 0, g.len, spring - 0.3, spring, 0, 0.12, P);
      // a carved spout under the cornice
      const u = at(3.55);
      f.box('stone', u - 0.24, u + 0.24, top - 0.32, top, 0, 0.42, P);
      f.box('stone', u - 0.13, u + 0.13, top - 0.42, top - 0.2, 0.3, 0.7, P);
    }
    // the shield at the crown, and the tablet with the gate's name between two flags' signs
    f.plate('stone', [[w - 0.4, 9.35], [w, 8.98], [w + 0.4, 9.35], [w + 0.4, 10.1], [w, 10.36], [w - 0.4, 10.1]], 0, 0.3, L(rgb(172, 166, 152)), P, 'stone');
    k.detail(() => {
      for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 + 0.3, c: V2 = [w + Math.cos(a) * 0.15, 9.72 + Math.sin(a) * 0.15]; f.plate('stone', Array.from({ length: 7 }, (_, j) => [c[0] + Math.cos(j * 0.9) * 0.1, c[1] + Math.sin(j * 0.9) * 0.1] as V2), 0.3, 0.33, L(rgb(140, 133, 118)), P, 'stone'); }
    });
    const T = L(rgb(170, 162, 146)), y0 = 10.42, y1 = 11.14;
    f.box('stone', w - 2.06, w + 2.06, y0, y1, 0, 0.08, T);
    const cut = L(rgb(112, 104, 90)), up = L(rgb(178, 171, 156));
    k.detail(() => {
      for (let i = 0; i < 5; i++) { const a = w - 2.03 + i * 0.812; for (const [p, q, b, t] of [[a, a + 0.81, y0, y0 + 0.03], [a, a + 0.81, y1 - 0.03, y1], [a, a + 0.03, y0, y1], [a + 0.78, a + 0.81, y0, y1]]) f.box('stone', p, q, b, t, 0.08, 0.1, up); }
      for (const c of [w - 1.625, w + 1.625]) {
        f.plate('stone', Array.from({ length: 18 }, (_, j) => [c + Math.cos(j * 0.349) * 0.15, (y0 + y1) / 2 + Math.sin(j * 0.349) * 0.15] as V2), 0.08, 0.105, up, up, 'stone');
        f.wire('stone', Array.from({ length: 11 }, (_, j) => [c - 0.15 + j * 0.03, (y0 + y1) / 2 + Math.sin(j * 0.628) * 0.06, 0.106] as V3), 0.018, cut);
        for (const [dx, dy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) for (let b = 0; b < 3; b++) { const x = c + dx * (0.17 + b * 0.045), y = (y0 + y1) / 2 + dy * (0.155 + b * 0.045); f.plate('stone', [[x - 0.07, y + dx * dy * 0.07 - 0.012], [x + 0.07, y - dx * dy * 0.07 - 0.012], [x + 0.07, y - dx * dy * 0.07 + 0.012], [x - 0.07, y + dx * dy * 0.07 + 0.012]], 0.08, 0.1, up, up, 'stone'); }
      }
    });
    f.letters((s ? 'sc_gate_ko' : 'sc_gate_han') as never, w, y0 + 0.1, 0.52, { col: rgb(128, 118, 100), side: rgb(104, 96, 82), d: 0.08, t: 0.03, track: 0.42, day: 0, night: 0, m: 'stone', ms: 'stone' });
    rough(f, (u, y) => { const e = Math.abs(u - w); return e > r + notch + 0.1 || (y > spring && Math.hypot(e, y - spring) > r + 0.95 && (y < y0 - 0.35 || e > 2.35)); }, 11 + s);
  }
  for (const s of [1, 3]) {
    const f = F[s];
    f.rect('stone', 0, f.len, 0, top, 0, S);
    rough(f, () => true, 31 + s);
    // a low door in one flank: the stair to the top is inside
    if (s === 1) { f.box('stone', h - 0.6, h + 0.6, 0, 2.2, 0, 0.06, P); f.rect('metal', h - 0.42, h + 0.42, 0.05, 1.95, 0.065, L(rgb(62, 54, 46), 0, 0.3)); }
  }
  for (const f of F) {
    // quoins, long and short; plinth; cornice
    for (let i = 0; i < 18; i++) for (const e of [0, 1]) { const l = i % 2 ? 0.62 : 0.36, a = e ? f.len - l : -0.05, b = e ? f.len + 0.05 : l; f.box('stone', a, b, 0.02 + i * 0.62, 0.6 + i * 0.62, 0, 0.05, L(shade(st, 0.9 + ((i * 7) % 5) * 0.06))); }
    moulding(f, 0, f.len, top, [[0.1, 0.06], [0.16, 0.18], [0.14, 0.12]], 'stone', P);
    // the balustrade between the four posts
    const a = 1.62, b = f.len - 1.62, c = Math.round((b - a) / 0.38);
    f.box('stone', a, b, 11.6, 11.76, -0.42, -0.02, P);
    f.box('stone', a, b, 12.36, 12.58, -0.44, 0, P);
    for (let i = 0; i < c; i++) {
      const p = f.xz(a + ((i + 0.5) * (b - a)) / c, -0.22);
      k.tube('stone', p[0], p[1], 0.075, 11.76, 12.36, P, 6);
      k.detail(() => { k.tube('stone', p[0], p[1], 0.125, 11.86, 12.04, P, 8); k.tube('stone', p[0], p[1], 0.11, 12.12, 12.24, P, 8); });
    }
  }
  const yaw = Math.atan2(-RUN[1], RUN[0]);
  k.cap('stone', corner, 11.6, L(rgb(132, 126, 112), 0.8, 0.8));
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const [px, pz] = gateAt(x * (w - 0.76), z * (h - 0.76));
    k.box('stone', px, 11.6, pz, 0.78, 1.32, 0.78, yaw, L(st, 0.52, 0.33, 2));
    k.box('stone', px, 12.92, pz, 0.92, 0.16, 0.92, yaw, P, true);
    // four-sided cap in steps, a ball
    for (let i = 0; i < 4; i++) k.box('stone', px, 13.08 + i * 0.13, pz, 0.8 - i * 0.17, 0.13, 0.8 - i * 0.17, yaw, P);
    k.tube('stone', px, pz, 0.14, 13.6, 13.75, P, 8);
    for (let i = 0; i < 6; i++) { const y0 = i / 6, y1 = (i + 1) / 6, c = (t: number) => 0.27 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)); cone(k, px, pz, 13.72 + y0 * 0.55, 13.72 + y1 * 0.55, c(y0), c(y1), 9, P); }
  }
  // floor of the passage: worn slabs, a chain before it
  k.cap('stone', [gateAt(-r, h), gateAt(r, h), gateAt(r, -h), gateAt(-r, -h)], 0.04, L(rgb(150, 146, 136), 0.9, 0.6));
  // the stumps of the gate that stood here before: square, tapering, a waist low down, on natural rock
  for (const x of [-2.6, 2.6]) {
    const [px, pz] = gateAt(x, -h - 6), G0 = L(rgb(146, 144, 138));
    k.box('stone', px, 0, pz, 0.95, 0.22, 0.95, yaw + 0.3, L(rgb(98, 96, 90)));
    pyramid(k, px, pz, 0.2, 1.35, 0.68, 0.64, yaw, G0);
    pyramid(k, px, pz, 1.35, 1.5, 0.64, 0.54, yaw, G0);
    pyramid(k, px, pz, 1.5, 4.3, 0.54, 0.42, yaw, G0);
    k.box('stone', px, 4.3, pz, 0.42, 0.02, 0.42, yaw, L(rgb(120, 118, 112)));
  }
  const m = gateAt(-4.3, -h - 5.2);
  k.box('stone', m[0], 0, m[1], 0.16, 1.0, 0.12, yaw, L(rgb(176, 174, 166)));
}

export function cone(k: Kit, x: number, z: number, y0: number, y1: number, r0: number, r1: number, seg: number, l: { col: RGB; aux?: V3 }, m: 'stone' | 'metal' | 'conc' = 'stone') {
  for (let i = 0; i < seg; i++) {
    const p = (j: number, r: number, y: number): V3 => [x + Math.cos((j / seg) * Math.PI * 2) * r, y, z + Math.sin((j / seg) * Math.PI * 2) * r];
    if (r0 > 1e-3) k.tri(m, p(i + 1, r0, y0), p(i, r0, y0), p(i, r1, y1), l);
    if (r1 > 1e-3) k.tri(m, p(i + 1, r0, y0), p(i, r1, y1), p(i + 1, r1, y1), l);
  }
}
export function pyramid(k: Kit, x: number, z: number, y0: number, y1: number, a: number, b: number, yaw: number, l: { col: RGB; aux?: V3 }, m: 'stone' | 'metal' | 'conc' = 'stone') {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (i: number, j: number, r: number, y: number): V3 => [x + (i * c + j * s) * r, y, z + (-i * s + j * c) * r];
  const q: V2[] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  q.forEach((p, i) => { const n = q[(i + 1) % 4]; k.quad(m, at(...p, a, y0), at(...n, a, y0), at(...n, b, y1), at(...p, b, y1), l); });
}
