// 용산역's square as it lay in 2026: paving in bands, the great plain ring of concrete on its strip of lawn with pots of reeds, the
// round garden of pines with a sitting place in it, trees beside the cars' ramp, the bus stop under glass, the glass screens of the
// taxi queue, the kiosk, three concrete vents, bollards, lamps, bicycles. Places from an aerial of 2026 tied to the map by six
// points (1 m off at most, docs/districts/yongsan.md 8). Everything stands on the land (land.ts).
import { Face, rng, type Kit, type Look, type V2, type V3 } from '../../kit';
import { bike, bollard, tree } from '../itaewon/extras';
import { land, P, W } from './land';
import { DARK, L, people, poster, rgb, shops, STEEL } from './parts';

const G = (p: V2) => land(p[0], p[1]), CONC = L(172, 169, 160, 1.5, 1.5);
/** A flat shape laid on the land, cut small enough to follow it: a fan from its middle. */
export function lay(k: Kit, m: 'stone' | 'conc', q: V2[], lift: number, l: Look, rings = 2) {
  const c: V2 = [q.reduce((s, p) => s + p[0], 0) / q.length, q.reduce((s, p) => s + p[1], 0) / q.length], n = q.length, at = (i: number, r: number): V3 => { const p: V2 = [c[0] + ((q[i % n][0] - c[0]) * r) / rings, c[1] + ((q[i % n][1] - c[1]) * r) / rings]; return [p[0], G(p) + lift, p[1]]; };
  const up = (a: V3, b: V3, d: V3) => { const y = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (Math.abs(y) < 1e-4) return; if (y > 0) k.tri(m, a, b, d, l); else k.tri(m, a, d, b, l); };
  for (let i = 0; i < n; i++) for (let r = 0; r < rings; r++) { if (r) up(at(i, r), at(i, r + 1), at(i + 1, r + 1)), up(at(i, r), at(i + 1, r + 1), at(i + 1, r)); else up(at(0, 0), at(i, 1), at(i + 1, 1)); }
}
/** A kerb round a shape on the land, h high, w wide. */
function kerb(k: Kit, q: V2[], h: number, w: number, l: Look) { q.forEach((a, i) => { const b = q[(i + 1) % q.length], y = (p: V2) => G(p) + h / 2 - 0.05; k.bar('stone', [a[0], y(a), a[1]], [b[0], y(b), b[1]], w, h + 0.1, l); }); }
/** A street lamp of two arms. */
export function lamp(k: Kit, x: number, z: number, y: number, h: number, yaw: number) {
  k.tube('metal', x, z, 0.09, y, y + h, L(96, 100, 102), 8);
  for (const e of [1, -1]) { const q: V3 = [x + Math.cos(yaw) * 1.3 * e, y + h + 0.25, z - Math.sin(yaw) * 1.3 * e]; k.detail(() => { k.bar('metal', [x, y + h - 0.1, z], q, 0.08, 0.08, L(96, 100, 102)); k.box('metal', q[0], q[1], q[2], 0.42, 0.12, 0.16, yaw, L(70, 73, 76), true); k.box('lamp', q[0], q[1] - 0.04, q[2], 0.34, 0.04, 0.12, yaw, { col: rgb(255, 240, 214) }, true); }); }
}

export function squareOf(k: Kit) {
  const R = rng(3), dark = L(56, 63, 67, 0, 0.6), stone = L(150, 148, 141, 1.2, 0);
  // --- bands of darker stone in the paving, every nine metres both ways on slabs of grey granite
  const inside = (s: number, t: number) => t < 110 - Math.max(0, s + 20) * 0.11 && t > (s < -50 ? 78 : s > 12 ? 88 : 74) && s > -98 && s < 58, run = (a: V2, b: V2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 6); for (let i = 0; i < n; i++) { const p: V2 = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], q: V2 = [a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n]; if (!inside(...p) || !inside(...q)) continue; const w = 0.28, e: V2 = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w], c = [P(p[0] - e[0], p[1] - e[1]), P(q[0] - e[0], q[1] - e[1]), P(q[0] + e[0], q[1] + e[1]), P(p[0] + e[0], p[1] + e[1])].map((v): V3 => [v[0], G(v) + 0.03, v[1]]); k.quad('stone', c[3], c[2], c[1], c[0], dark); } };
  for (let a = -98; a < 58; a += 6) for (let b = 74; b < 110; b += 6) { if (![[a, b], [a + 6, b], [a, b + 6], [a + 6, b + 6]].every(([x, z]) => inside(x + (x < a + 3 ? 0.1 : -0.1), z + (z < b + 3 ? 0.1 : -0.1)))) continue; const c = [P(a, b + 6), P(a + 6, b + 6), P(a + 6, b), P(a, b)].map((v): V3 => [v[0], G(v) + 0.018, v[1]]); k.quad('stone', c[0], c[1], c[2], c[3], L(86, 87, 85, 1.2, 0.6)); }
  for (let t = 79; t < 110; t += 9) run([-98, t], [58, t]);
  for (let s = -98; s < 58; s += 9) run([s, 74], [s, 110]);
  // --- the ring: a hoop of concrete panels seven metres high on a strip of lawn along the shops, pots of reeds before it
  const c: V2 = [3482.6, 3170.4], a: V2 = [3472.4, 3179.4], b: V2 = [3493.4, 3156.6], f = new Face(k, a, b), y0 = G(c), n = 40, r1 = 3.5, r0 = 2.65, w = 1.05, u0 = (c[0] - a[0]) * f.t[0] + (c[1] - a[1]) * f.t[1];
  const q = (i: number, r: number, d: number): V3 => { const e = (i / n) * 6.2832; return f.at(u0 + Math.cos(e) * r, y0 + 3.45 + Math.sin(e) * r, d); };
  for (let i = 0; i < n; i++) {
    const l = L(174, 171, 162, 1.5, 1.05), s = (i / n) * 22, e = ((i + 1) / n) * 22;
    k.quad('conc', q(i, r0, w), q(i, r1, w), q(i + 1, r1, w), q(i + 1, r0, w), l), k.quad('conc', q(i + 1, r0, -w), q(i + 1, r1, -w), q(i, r1, -w), q(i, r0, -w), l);
    k.quad('conc', q(i, r1, w), q(i, r1, -w), q(i + 1, r1, -w), q(i + 1, r1, w), l, [[s, 0], [s, 2.1], [e, 2.1], [e, 0]]), k.quad('conc', q(i + 1, r0, w), q(i + 1, r0, -w), q(i, r0, -w), q(i, r0, w), l, [[e, 0], [e, 2.1], [s, 2.1], [s, 0]]);
  }
  const lawn = [f.xz(0, -2.6), f.xz(f.len, -2.6), f.xz(f.len, 2.4), f.xz(0, 2.4)], green: Look = { col: rgb(88, 104, 58), aux: [0, 0, 0] };
  lay(k, 'conc', [...lawn.slice(0, 1), f.xz(f.len / 2, -2.6), lawn[1], lawn[2], f.xz(f.len / 2, 2.4), lawn[3]], 0.07, green), kerb(k, lawn, 0.14, 0.2, stone);
  k.detail(() => {
    for (let i = 0; i < 13; i++) { const p = f.xz(1 + i * 2.35, 3.1 + (i % 2) * 0.1); if (Math.abs(1 + i * 2.35 - u0) < 2) continue; k.tube('metal', p[0], p[1], 0.3, G(p), G(p) + 0.55, L(42, 42, 44), 10); for (let j = 0; j < 9; j++) { const e = j * 0.7 + i; k.bar('conc', [p[0], G(p) + 0.5, p[1]], [p[0] + Math.cos(e) * 0.42, G(p) + 1.2 + (j % 4) * 0.2, p[1] + Math.sin(e) * 0.42], 0.035, 0.02, { col: j % 3 ? rgb(108, 120, 64) : rgb(150, 138, 82), aux: [0, 0, 0] }); } }
    for (let i = 0; i < 16; i++) { const p = f.xz(0.9 + i * 1.95, -3.1); k.shrub(p[0], G(p), p[1], 0.42, 20 + i); }
    for (const u of [5, 24]) { const p = f.xz(u, 0.6); k.box('metal', p[0], G(p), p[1], 0.16, 0.22, 0.16, 0.5, DARK), k.box('lamp', p[0], G(p) + 0.22, p[1], 0.1, 0.03, 0.1, 0.5, { col: rgb(255, 236, 204) }); }
  });
  // --- the round garden: a low wall, a hill of shrubs with leaning pines, the sitting place inside open to the east
  const m: V2 = [3505.3, 3182.6], isle = Array.from({ length: 18 }, (_, i): V2 => { const e = (i / 18) * 6.2832, r = 13.6 + Math.sin(e * 2 + 0.6) * 1.5 + Math.sin(e * 3) * 0.7; return [m[0] + Math.cos(e) * r, m[1] + Math.sin(e) * r]; }), in2 = Array.from({ length: 12 }, (_, i): V2 => { const e = (i / 12) * 6.2832; return [m[0] + 3.4 + Math.cos(e) * 5.4, m[1] - 3.4 + Math.sin(e) * 4.2]; });
  lay(k, 'conc', isle, 0.34, { col: rgb(92, 98, 58), aux: [0, 0, 0] }, 3), kerb(k, isle, 0.44, 0.34, stone), lay(k, 'stone', in2, 0.38, L(162, 158, 148, 0.9, 0.9)), kerb(k, in2, 0.62, 0.34, stone);
  const path: V2[] = [[m[0] + 7.6, m[1] - 5.4], [m[0] + 11.4, m[1] - 7.3], [m[0] + 12, m[1] - 5.4], [m[0] + 8.5, m[1] - 3.2]]; lay(k, 'stone', path, 0.37, L(162, 158, 148, 0.9, 0.9));
  for (let i = 0; i < 9; i++) { const e = [0.5, 1.3, 1.9, 2.5, 3.1, 3.7, 4.3, 5.1, 2.2][i], r = i === 8 ? 5.4 : 10.2 + (i % 3) * 0.9, p: V2 = [m[0] + Math.cos(e) * r, m[1] + Math.sin(e) * r]; k.pine(p[0], G(p) + 0.3, p[1], 5.4 + ((i * 5) % 4) * 0.9, 60 + i); }
  k.detail(() => {
    for (let i = 0; i < 46; i++) { const e = i * 2.4, r = 6.6 + 6 * Math.sqrt((i * 0.618) % 1), p: V2 = [m[0] + Math.cos(e) * r, m[1] + Math.sin(e) * r]; if (Math.hypot(p[0] - m[0] - 3.4, p[1] - m[1] + 3.4) < 6.6 || (p[0] - m[0] > 6 && p[1] - m[1] < -2)) continue; k.shrub(p[0], G(p) + 0.28, p[1], 0.55 + R() * 0.55, 200 + i); }
    for (let i = 0; i < 12; i++) { const e = (i / 12) * 6.2832 + 0.2, p: V2 = [m[0] + 3.4 + Math.cos(e) * 4.6, m[1] - 3.4 + Math.sin(e) * 3.4]; if (Math.cos(e) > 0.5 && Math.sin(e) < 0.2) continue; k.box('stone', p[0], G(p) + 0.38, p[1], 0.7, 0.42, 0.25, -e + 1.57, L(118, 112, 102)); }
    people(k, [[m[0] + 3, m[1] - 4, 1], [m[0] + 1, m[1] - 2, 3], [m[0] + 5, m[1] - 2.4, 5]], G(m) + 0.42);
  });
  // --- trees beside the cars' way down, the kiosk, the vents, the trees and the lawn by the taxis
  const bed: V2[] = [[3449.6, 3178.6], [3457.6, 3176.2], [3478.6, 3193.6], [3475.6, 3198.2]]; lay(k, 'conc', bed, 0.3, { col: rgb(88, 94, 56), aux: [0, 0, 0] }, 3), kerb(k, bed, 0.4, 0.34, stone);
  for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, p: V2 = [3454 + 21 * t, 3177.6 + 17 * t]; tree(k, p[0], G(p) + 0.25, p[1], 6.4 + (i % 3) * 0.9, 80 + i, 2.3); k.detail(() => { for (const d of [-1.2, 1.1]) k.shrub(p[0] + d, G(p) + 0.25, p[1] + 1.1 + d * 0.3, 0.7, 90 + i * 3 + d); }); }
  const ks = W(k, -12.6, 104.6, -6, 104.6), kc = ks.xz(3.3, -1.5), gy = G(kc); k.block('metal', [ks.xz(-0.3, 0.5), ks.xz(6.9, 0.5), ks.xz(6.9, -3.5), ks.xz(-0.3, -3.5)], gy + 2.85, gy + 3.15, L(188, 190, 188), true);
  shops(k, ks, 0.1, 6.5, gy + 0.12, gy + 2.85, 0, ['bakery'], 12), ks.rect('metal', 0, 6.6, gy - 0.3, gy + 0.12, 0.02, DARK); for (const [p, r] of [[[6.6, 0], [6.6, -3.2]], [[6.6, -3.2], [0, -3.2]], [[0, -3.2], [0, 0]]] as [V2, V2][]) new Face(k, ks.xz(...p), ks.xz(...r)).rect('metal', 0, Math.hypot(r[0] - p[0], r[1] - p[1]), gy - 0.3, gy + 2.85, 0, L(120, 124, 126, 1.1, 0));
  for (let i = 0; i < 3; i++) { const p = P(18 + i * 3.1, 98.9), y = G(p); k.tube('conc', p[0], p[1], 1.25, y - 0.2, y + 2.3, CONC, 18), k.tube('metal', p[0], p[1], 1.05, y + 2.3, y + 2.5, L(74, 76, 78), 16); }
  for (const [s, t, i] of [[13.5, 99.2, 1], [30.6, 99.6, 2], [41, 100.6, 3]]) { const p = P(s, t); tree(k, p[0], G(p), p[1], 7.6, 120 + i, 2.6); }
  const tl = [P(35.5, 97.6), P(48, 96.6), P(61, 95.6), P(61, 99.6), P(48, 103), P(36, 102.6)]; lay(k, 'conc', tl, 0.1, green, 3), kerb(k, tl, 0.18, 0.24, stone);
  // --- the bus stop: a long glass roof on steel, screens, the line boards; the taxi queue's glass screens; bollards and lamps
  const bs = new Face(k, [3541.2, 3147.6], [3551.2, 3135.8]), by = G([3546, 3142]);
  bs.box('metal', -0.4, bs.len + 0.4, by + 2.75, by + 2.95, -0.9, 0.9, L(58, 62, 66), true), bs.box('metal', -0.4, bs.len + 0.4, by + 2.5, by + 2.75, 0.82, 0.9, L(44, 82, 130));
  k.detail(() => {
    for (let i = 0; i <= 5; i++) { const u = (bs.len * i) / 5; bs.box('metal', u - 0.05, u + 0.05, by, by + 2.75, -0.75, -0.65, STEEL); if (i < 5 && i !== 2) bs.pane(u, u + bs.len / 5, by + 0.3, by + 2.4, -0.7, 0.08, 0.8), new Face(k, bs.xz(u + bs.len / 5, -0.7), bs.xz(u, -0.7)).pane(0, bs.len / 5, by + 0.3, by + 2.4, 0, 0.08, 0.8); }
    for (const u of [2.2, 11]) bs.box('metal', u, u + 2, by + 0.42, by + 0.5, -0.55, -0.15, L(112, 92, 72), true);
    bs.sign('yongsan_bus', 6.8, by + 1.5, 1.9, -0.6); people(k, [[...bs.xz(4.6, 0.2), 0.8], [...bs.xz(5.6, 0), 0.6], [...bs.xz(9, 0.3), 1.4], [...bs.xz(13.4, 0.1), 0.2]], by + 0.02);
    const gs: V2[] = [[3525.2, 3168.6], [3528.6, 3163.4], [3530.2, 3158], [3530.2, 3152.8]];
    for (let i = 0; i < 3; i++) for (const [p, r] of [[gs[i], gs[i + 1]], [gs[i + 1], gs[i]]]) { const e = new Face(k, p, r), y = G(p); e.pane(0, e.len, y + 0.15, y + 2.1, 0.01, 0.12, 0.9); e.box('metal', -0.05, 0.05, y, y + 2.2, -0.05, 0.05, STEEL); e.box('metal', 0, e.len, y + 2.1, y + 2.18, -0.04, 0.04, STEEL); }
    const tx = new Face(k, [3530.6, 3152.4], [3533.4, 3149.2]); poster(tx, 'yongsan_taxi', 0.3, 3.3, G([3532, 3151]) + 2.3, G([3532, 3151]) + 3.7, 0.1, { night: 0.8 }); for (const u of [0.3, 3.3]) tx.box('metal', u - 0.06, u + 0.06, G([3532, 3151]), G([3532, 3151]) + 2.3, -0.1, 0.02, STEEL);
    for (let i = 0; i < 15; i++) { const p = P(-62 + i * 1.7 + 4, 117.6 - i * 0.28); if (i < 6) bollard(k, p[0], G(p), p[1], { h: 0.8 }); }
    for (let i = 0; i < 11; i++) { const p = P(-98 + i * 0.75, 116.5 + i * 0.5); bike(k, p[0], G(p), p[1], 0.3, [rgb(60, 84, 110), rgb(140, 60, 54), rgb(70, 74, 76), rgb(96, 120, 84)][i % 4]); }
  });
  for (const [s, t] of [[-95, 84], [-66, 97], [-54, 82], [-12, 90], [12, 92], [40, 92], [-102, 97]]) { const p = P(s, t); lamp(k, p[0], p[1], G(p), 7.4, 0.74); }
  k.detail(() => people(k, [[-70, 84], [-62, 86], [-58, 94], [-36, 100], [-30, 90], [-14, 96], [-4, 88], [6, 93], [22, 91], [34, 93], [50, 91], [-82, 86], [-88, 99], [-44, 84], [-20, 100]].map(([s, t], i) => [...P(s, t), i * 2.3] as [number, number, number]), 0.02 + G(P(-20, 92))));
  // --- the cars' way down beside the left block: striped cheeks, the height bar with its boards, a pay hut
  for (const [p, q2] of [[[3436.75, 3184.6], [3417.5, 3169]], [[3434.45, 3188.4], [3410.75, 3172.15]]] as [V2, V2][]) for (const e of [new Face(k, p, q2), new Face(k, q2, p)]) { const y = G(p); e.box('conc', 0, e.len, y - 0.4, y + 1.05, -0.15, 0.15, L(150, 146, 134, 3, 0)); k.detail(() => { for (let u = 0.3; u < e.len - 0.8; u += 1.6) e.rect('metal', u, u + 0.8, y + 0.55, y + 1, 0.16, L(178, 146, 52)); }); }
}
