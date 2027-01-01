// The white bell tower on the church's forecourt: two thin slabs of ribbed panels meeting in a gable, and the lattice cross
// that hangs in the gap between them.
import { rgb, shade, type Kit, type Look, type V2, type V3 } from '../../kit';
import { bed, bench, camera, paving, post, rib } from './street';
import { DARK, L, Plan } from './parts';

const WHITE = rgb(198, 198, 189), D = 2.75, OUT = 3.35, INN = 2.45, E = 32, A = 37;
/**
 * Read from a photograph taken off a roof to the south (koreatimes 2023, the picture older). Slenderness, slab thickness, the
 * pitch of ribs (0.46) and seams (1.87), the cross and the lean-tos are in its proportions; 37 m is its height against the
 * church's 28.8 (+-15 %). The place of its two legs is the map's.
 */
export function bellTower(k: Kit) {
  const p = new Plan(k, [-277.6, 2853.1], [-276.664, 2853.45]), q = (u: number, y: number, v: number) => p.p(u, y, v);
  const N = (u: number, v: number, y = 0): V3 => { const l = Math.hypot(u, v, y) || 1; return [(p.t[0] * u - p.t[1] * v) / l, y / l, (p.t[1] * u + p.t[0] * v) / l]; };
  const face = (m: V3[], n: V3, l: Look) => { const [a, b, c, d] = m, x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (x * n[0] + y * n[1] + z * n[2] > 0) k.quad('metal', a, b, c, d, l); else k.quad('metal', d, c, b, a, l); };
  const w = L(WHITE, 0, 1.87), ins = L(shade(WHITE, 0.94), 0, 1.87), R = L(shade(WHITE, 1.03)), ri = L(shade(WHITE, 0.97)), e = E - 0.35, a = A - 1.15, sl = (A - E) / OUT, n = 12;
  for (const s of [-1, 1]) {
    // broad sides with their ribs, outside and in; the gable smooth above, ribbed below
    face([q(s * OUT, -0.4, D), q(s * OUT, -0.4, -D), q(s * OUT, E, -D), q(s * OUT, E, D)], N(s, 0), w);
    face([q(s * INN, -0.4, D), q(s * INN, -0.4, -D), q(s * INN, e, -D), q(s * INN, e, D)], N(-s, 0), ins);
    face([q(s * OUT, E, D), q(s * OUT, E, -D), q(0, A, -D), q(0, A, D)], N(s * sl, 0, 1), L(shade(WHITE, 1.02), 0, 1.5));
    face([q(s * INN, e, D), q(s * INN, e, -D), q(0, a, -D), q(0, a, D)], N(-s * sl, 0, -1), L(shade(WHITE, 0.82), 0, 1.5));
    for (const v of [D, -D]) face([q(s * INN, -0.4, v), q(s * OUT, -0.4, v), q(s * OUT, E, v), q(s * INN, e, v)], N(0, Math.sign(v)), w), face([q(s * INN, e, v), q(s * OUT, E, v), q(0, A, v), q(0, a, v)], N(0, Math.sign(v)), L(WHITE, 1.87, 0));
    for (let i = 0; i < n; i++) {
      const v = -D + ((i + 0.5) * 2 * D) / n;
      rib(k, q(s * OUT, -0.1, v), q(s * OUT, E - 0.12, v), N(s, 0), 0.34, 0.05, R);
      rib(k, q(s * INN, -0.1, v), q(s * INN, e - 0.1, v), N(-s, 0), 0.3, 0.07, ri);
      rib(k, q(s * INN, e + 0.06, v), q(s * 0.06, a - 0.06, v), N(-s * sl, 0, -1), 0.3, 0.07, L(shade(WHITE, 0.84)));
    }
    k.detail(() => {
      // open seams between the panels, the folded edge of the gable, its seams
      for (let y = 1.87; y < E; y += 1.87) rib(k, q(s * (OUT + 0.052), y, -D), q(s * (OUT + 0.052), y, D), N(s, 0), 0.035, 0.004, L(rgb(92, 94, 90))), rib(k, q(s * (INN - 0.072), y, -D), q(s * (INN - 0.072), y, D), N(-s, 0), 0.03, 0.004, L(rgb(84, 86, 82)));
      for (const t of [0.02, 0.34, 0.67]) { const u = s * OUT * (1 - t), y = E + (A - E) * t; rib(k, q(u, y, -D), q(u, y, D), N(s * sl, 0, 1), 0.04, 0.012, L(rgb(120, 122, 118))); }
      for (const v of [D, -D]) for (let y = 1.87; y < E; y += 1.87) rib(k, q(s * INN, y, v), q(s * OUT, y, v), N(0, Math.sign(v)), 0.03, 0.006, L(rgb(110, 112, 108)));
    });
    // the lean-to at its foot, set towards the back, past the slab's own edge
    const x = s * OUT, y = s * (OUT + 2.3), z1 = s > 0 ? D - 2 : D - 0.7, z0 = z1 - 4.8, lo = 4.5, hi = 7.9, c = L(shade(WHITE, 1.01), 0.45, 0);
    face([q(y, -0.4, z1), q(y, -0.4, z0), q(y, lo, z0), q(y, lo, z1)], N(s, 0), c), face([q(y, lo, z1), q(y, lo, z0), q(x, hi, z0), q(x, hi, z1)], N(s * (hi - lo), 0, 2.3), L(shade(WHITE, 1.05), 0, 0));
    for (const v of [z1, z0]) face([q(x, -0.4, v), q(y, -0.4, v), q(y, lo, v), q(x, hi, v)], N(0, v === z1 ? 1 : -1), c);
    face([q(x, -0.4, z0), q(x, -0.4, -D), q(x, hi, -D), q(x, hi, z0)], N(-s, 0), c);
    k.detail(() => {
      // standing edges of the folded roof, a steel door in its end, a lamp over it
      for (const v of [z1, z0]) rib(k, q(y, lo, v), q(x, hi, v), N(s * (hi - lo), 0, 2.3), 0.07, 0.05, L(WHITE));
      rib(k, q(y, lo, z0), q(y, lo, z1), N(s, 0), 0.08, 0.05, L(WHITE));
      const f = s > 0 ? p.face(x, z1, y, z1) : p.face(y, z1, x, z1);
      f.box('metal', 0.55, 1.5, 0, 2.15, 0, 0.05, L(rgb(132, 138, 138))), f.box('metal', 0.62, 1.43, 0.1, 2.06, 0.05, 0.07, L(rgb(158, 162, 160))), f.box('metal', s > 0 ? 0.72 : 1.28, s > 0 ? 0.77 : 1.33, 0.95, 1.15, 0.07, 0.14, L(rgb(196, 196, 192)));
      for (let i = 0; i < 6; i++) f.box('metal', 0.72, 1.33, 1.5 + i * 0.07, 1.53 + i * 0.07, 0.07, 0.09, L(rgb(96, 100, 100)));
      f.box('metal', 0.86, 1.2, 2.36, 2.46, 0, 0.16, L(DARK)), f.box('lamp', 0.9, 1.16, 2.34, 2.36, 0.02, 0.14, L(rgb(255, 238, 208)));
      camera(f, 1.95, 3.3, 0);
      f.box('stone', 0.35, 1.7, 0, 0.12, 0, 0.9, L(rgb(150, 148, 142)));
    });
  }
  k.bar('metal', q(0, A + 0.02, -D), q(0, A + 0.02, D), 0.16, 0.1, L(shade(WHITE, 0.96)));
  k.bar('metal', q(0, A, -0.4), q(0, A + 2.6, -0.4), 0.05, 0.05, L(rgb(120, 124, 126))); // lightning rod
  // the cross of lattice steel: a mast of four tubes, hoops all the way, arms to both slabs; it is the ladder too
  const g = L(rgb(128, 132, 134)), gd = L(rgb(104, 108, 110)), m = 0.62, B0 = 13.4, B1 = 28.4, Y = 24.9;
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.bar('metal', q(i * m, B0, j * m), q(i * m, B1, j * m), 0.1, 0.1, g);
  for (const j of [-1, 1]) for (const y of [Y - 0.65, Y + 0.65]) k.bar('metal', q(-INN, y, j * m), q(INN, y, j * m), 0.11, 0.11, g);
  k.detail(() => {
    const H = 13, h = (B1 - B0) / H;
    for (let i = 0; i <= H; i++) {
      const y = B0 + i * h;
      for (const s of [-1, 1]) k.bar('metal', q(-m, y, s * m), q(m, y, s * m), 0.07, 0.07, gd), k.bar('metal', q(s * m, y, -m), q(s * m, y, m), 0.07, 0.07, gd);
      if (i < H) for (const s of [-1, 1]) k.bar('metal', q(-m, y, s * m), q(m, y + h, s * m), 0.05, 0.05, gd), k.bar('metal', q(m, y, s * m), q(-m, y + h, s * m), 0.05, 0.05, gd), k.bar('metal', q(s * m, y, i % 2 ? m : -m), q(s * m, y + h, i % 2 ? -m : m), 0.05, 0.05, gd);
    }
    // rounded heads of the two frames
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const P = (t: number) => q(-m * Math.cos((t / 8) * Math.PI), B1 + 0.62 * Math.sin((t / 8) * Math.PI), s * m); k.bar('metal', P(i), P(i + 1), 0.08, 0.08, g); }
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = -INN + (i * 2 * INN) / n, b = a + (2 * INN) / n;
      for (const j of [-1, 1]) k.bar('metal', q(a, Y - 0.65, j * m), q(b, Y + 0.65, j * m), 0.05, 0.05, gd), k.bar('metal', q(b, Y - 0.65, j * m), q(a, Y + 0.65, j * m), 0.05, 0.05, gd), k.bar('metal', q(b, Y - 0.65, j * m), q(b, Y + 0.65, j * m), 0.06, 0.06, gd);
      for (const y of [Y - 0.65, Y + 0.65]) k.bar('metal', q(b, y, -m), q(b, y, m), 0.05, 0.05, gd);
    }
    // rungs up the near side, plates and bolts where the arms meet the slabs
    for (let y = B0; y < B1; y += 0.34) k.bar('metal', q(-0.24, y, m + 0.1), q(0.24, y, m + 0.1), 0.025, 0.025, g);
    for (const s of [-1, 1]) k.bar('metal', q(s * 0.24, B0, m + 0.1), q(s * 0.24, B1, m + 0.1), 0.04, 0.04, g), k.bar('metal', q(s * (INN - 0.12), Y, -m - 0.25), q(s * (INN - 0.12), Y, m + 0.25), 0.1, 1.7, g);
  });
  // ---- its piece of the forecourt: big pale slabs in a net of darker strips, beds with pines and clipped shrubs
  const U0 = -12.5, U1 = 14, V0 = -8.5, V1 = 11, lines: [V2, V2][] = [];
  for (let u = U0 + 3.3; u < U1; u += 4) lines.push([p.xz(u, V0), p.xz(u, V1)]);
  for (let v = V0 + 2.2; v < V1; v += 4) lines.push([p.xz(U0, v), p.xz(U1, v)]);
  paving(k, p.rect(U0, U1, V0, V1), rgb(170, 165, 154), 2, { lines, col: rgb(118, 112, 102), w: 0.34 });
  for (const s of [-1, 1]) k.block('stone', p.rect(s > 0 ? INN - 0.25 : -OUT - 0.25, s > 0 ? OUT + 0.25 : -INN + 0.25, -D - 0.25, D + 0.25), -0.3, 0.14, L(rgb(150, 147, 138), 0.9, 0));
  bed(k, p.rect(7.6, 13.4, -7.6, -0.6), { seed: 41, pines: [4.4, 3.6, 5], col: rgb(158, 142, 124) });
  bed(k, p.rect(-11.8, -7.2, 4, 10.2), { seed: 52, pines: [4.8, 3.4], col: rgb(158, 142, 124) });
  bench(k, p.xz(8.2, 1), p.xz(10.2, 1), { wood: true }), bench(k, p.xz(10.8, 1), p.xz(12.8, 1), { wood: true }), bench(k, p.xz(-6.2, 5), p.xz(-6.2, 7), { wood: true });
  k.detail(() => {
    for (const [u, v] of [[6.2, 9.6], [-9.8, -6.6]]) { const c = p.xz(u, v); post(k, c[0], c[1], 7.2, p.yaw + (u > 0 ? 0 : 2.4), { twin: true, col: rgb(150, 154, 154) }); }
    // floodlights in the ground against both slabs
    for (const s of [-1, 1]) for (const v of [-1.9, 1.9]) { const c = p.xz(s * (OUT + 0.9), v + (s > 0 ? 3.4 : 4)); k.box('metal', c[0], 0, c[1], 0.16, 0.22, 0.12, p.yaw, L(DARK)); }
    for (const s of [-1, 1]) { const f = s > 0 ? p.face(OUT + 0.06, D, OUT + 0.06, -D) : p.face(-OUT - 0.06, -D, -OUT - 0.06, D); f.wash(0, f.len, 0.1, 27, 0.03, rgb(214, 196, 162)); const g2 = s > 0 ? p.face(INN - 0.08, -D, INN - 0.08, D) : p.face(-INN + 0.08, D, -INN + 0.08, -D); g2.wash(0, g2.len, 0.1, 31, 0.03, rgb(224, 206, 172)); }
  });
}
