// The round brick church by the river side of the assembly, and the white gabled bell tower on its forecourt.
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { DARK, L, lobby, Plan, STEEL } from './parts';

const BRICK = rgb(152, 90, 64), PALE_SCREEN = rgb(150, 154, 148), WHITE = rgb(206, 205, 198);

/**
 * The hall: a drum 77.6 m across (map), 28.8 m high; read against that on a photograph from the south-west: an open
 * ground floor of 6.2 m, latticed windows from 8.2 to 24, bays of 5.5 m. The porch is 33 m high.
 */
export function church(k: Kit) {
  const C: V2 = [-200.9, 2911], R = 38.6, N = 44, H = 28.8, b = L(BRICK, 0.24, 0.075, 2);
  const at = (i: number, r: number): V2 => [C[0] + r * Math.cos((i / N) * 2 * Math.PI), C[1] + r * Math.sin((i / N) * 2 * Math.PI)];
  for (let i = 0; i < N; i++) {
    const f = new Face(k, at(i + 1, R), at(i, R)), l = f.len, out = f.n[0] * (at(i + 0.5, 1)[0] - C[0]) + f.n[1] * (at(i + 0.5, 1)[1] - C[1]) > 0;
    const g = out ? f : new Face(k, at(i, R), at(i + 1, R));
    // (none where the porch goes through)
    const c = at(i + 0.5, R), px = c[0] + 239.6, pz = c[1] - 2893.9;
    if (Math.abs(px * -0.337 + pz * 0.941) < 8.2 && c[0] < -200) continue;
    g.rect('brick', 0, l, 24, H, 0, b);
    g.rect('brick', 0, l, 6.2, 8.2, 0, b);
    k.quad('brick', g.at(0, 6.2, -3.4), g.at(l, 6.2, -3.4), g.at(l, 6.2, 0), g.at(0, 6.2, 0), L(shade(BRICK, 0.6), 0.24, 0.075, 2));
    g.glass(-0.2, l + 0.2, 0.05, 6.2, -3.4, { nu: 3, nv: 2, col: rgb(70, 78, 82), use: i % 3 ? 0 : 3 });
    // piers from the ground to the band
    g.box('brick', -0.36, 0.36, 0, 25.4, -0.5, 0.45, b);
    // the lattice over dark glass: from afar one grey-green field
    g.rect('metal', 0.36, l - 0.36, 8.2, 24, -0.42, L(rgb(58, 62, 60)));
    k.detail(() => {
      const w = l - 0.72, h = 15.8, s = 0.96, m = Math.ceil((w + h) / s), c = L(PALE_SCREEN);
      for (let j = 1; j < m; j++)
        for (const way of [0, 1]) {
          // a 45 degree strip clipped to the field
          const q = j * s, x0 = Math.max(0, q - h), x1 = Math.min(w, q), X = (x: number) => 0.36 + (way ? w - x : x);
          const a0 = g.at(X(x0), 8.2 + q - x0, -0.3), a1 = g.at(X(x1), 8.2 + q - x1, -0.3);
          k.bar('metal', a0, a1, 0.24, 0.1, c, [g.n[0], 0, g.n[1]]);
        }
      g.box('metal', l / 2 - 0.45, l / 2 + 0.45, 18.4, 19.6, -0.3, 0.1, L(rgb(188, 188, 180)));
    });
    g.box('stone', 0, l, H, H + 0.35, -0.6, 0.1, L(rgb(168, 160, 148)));
  }
  // the roof: a shallow cone of metal, ribbed
  const seg = 44, top: V3 = [C[0], H + 4.6, C[1]];
  k.cap('conc', Array.from({ length: N }, (_, i) => at(i, R)), H - 0.6, L(rgb(140, 138, 130), 3, 3));
  for (let i = 0; i < seg; i++) {
    const a = at(i, 31), c = at(i + 1, 31);
    k.quad('metal', [a[0], H - 0.2, a[1]], [a[0], H + 1, a[1]], [c[0], H + 1, c[1]], [c[0], H - 0.2, c[1]], L(rgb(150, 150, 144)));
    k.tri('metal', [a[0], H + 1, a[1]], top, [c[0], H + 1, c[1]], L(i % 2 ? rgb(166, 168, 164) : rgb(152, 155, 152)));
  }
  k.tube('metal', C[0], C[1], 3, H + 4, H + 5.6, L(rgb(170, 170, 164)), 16);

  // the lower hall on the south side and the link to the school building
  k.block('brick', [[-197.25, 2938], [-198.25, 2945.25], [-204.1, 2947.45], [-213.7, 2955.35], [-221.5, 2950.15], [-228.95, 2942.75], [-235, 2933.35], [-228, 2928]], 0, 21, b);
  k.block('brick', [[-179.95, 2947.05], [-170.45, 2959.15], [-174.25, 2962.4], [-184.25, 2949.25], [-190.15, 2942.5], [-189.65, 2939], [-182, 2938]], 0, 20, b);
  for (const f of k.faces([[-179.95, 2947.05], [-170.45, 2959.15], [-174.25, 2962.4], [-184.25, 2949.25]])) if (f.len > 10) for (let j = 0; j < 5; j++) f.glass(1, f.len - 1, 1.2 + j * 3.8, 3.4 + j * 3.8, 0.03, { nu: 9, nv: 1, col: rgb(80, 90, 96) });

  // the porch: a brick frame, a field of pale stone, doors below it at the head of the steps
  const f = new Face(k, [-236.35, 2884.85], [-242.85, 2903]), l = f.len, P = 33, base = 4.2, o = [3.4, l - 1.8] as const, D = -15;
  f.box('brick', 0, o[0], 0, P, D, 0, b), f.box('brick', o[1], l, 0, P, D, 0, b);
  f.box('brick', 0, l, 27, P, D, 0, b);
  f.box('stone', 0, l, P, P + 0.4, D, 0.1, L(rgb(168, 160, 148)));
  f.rect('stone', o[0], o[1], 13, 27, -3.2, L(rgb(200, 188, 172), 2.3, 2.3));
  f.box('stone', o[0], o[1], 12.4, 13, -3.4, -2.6, L(rgb(120, 78, 58)));
  k.detail(() => {
    // rolling bands in the stone, as of hills and light: no figures
    for (let j = 0; j < 7; j++) for (let i = 0; i < 24; i++) {
      const u = (x: number) => o[0] + 0.5 + ((o[1] - o[0] - 1) * x) / 24, y = (x: number) => 14.6 + j * 1.7 + 0.7 * Math.sin(x * 0.42 + j * 1.3) + 0.35 * Math.sin(x * 0.9 + j);
      k.bar('stone', f.at(u(i), y(i), -3.12), f.at(u(i + 1), y(i + 1), -3.12), 0.32, 0.24, L(shade(rgb(200, 188, 172), 1.02 - 0.03 * (j % 3))));
    }
  });
  f.rect('metal', o[0], o[1], 9.4, 12.4, -4.4, L(rgb(62, 42, 34), 1.2, 0));
  k.quad('metal', f.at(o[0], 12.4, -4.4), f.at(o[1], 12.4, -4.4), f.at(o[1], 12.4, -3.2), f.at(o[0], 12.4, -3.2), L(rgb(90, 60, 46)));
  f.part(0, l).box('metal', o[0] + 1, o[1] - 1, 8.4, 9.4, -4.6, -3.4, L(rgb(150, 122, 60)));
  lobby(f, o[0], o[1], base, 8.4, { d: -4.6, deep: 7, wall: rgb(158, 120, 82), pane: 1.7, doors: [o[0] + 3, (o[0] + o[1]) / 2, o[1] - 3], col: DARK });
  k.quad('stone', f.at(o[0], base, 0), f.at(o[1], base, 0), f.at(o[1], base, -4.6), f.at(o[0], base, -4.6), L(rgb(168, 164, 156), 1.2, 0.8));
  f.letters('yeouido_church', l / 2, 29.6, 1.9, { col: rgb(214, 210, 200), d: 0.05, t: 0.3, day: 0, night: 1.6 });
  // steps up to the doors, 13 m of them, a bed and a low wall on each side
  const S = 26, tread = 0.5;
  for (let i = 0; i < S; i++) f.box('stone', 1, l - 0.4, 0, base - (i * base) / S, i * tread, (i + 1) * tread, L(rgb(170, 166, 158), 1.4, 0));
  for (const u of [-1.4, l + 0.2]) f.box('brick', u, u + 1.2, 0, 4.6, -2, 6, b), f.box('brick', u, u + 1.2, 0, 2.3, 6, 13, b);
  // white rolls where porch and drum meet
  for (const [u, e] of [[-1.7, -7], [l + 1.7, -7]]) for (let j = 0; j < 14; j++) {
    const y = 8.6 + j * 1.25, q = f.at(u, y, e);
    k.bar('metal', f.at(u - 1.5, y, e), f.at(u + 1.5, y, e), 1.0, 1.0, L(WHITE));
    void q;
  }
  for (const u of [-1.7, l + 1.7]) f.box('brick', u - 1.5, u + 1.5, 0, 27, -12, -7.6, b);
  // the cross
  const m = l / 2;
  f.box('metal', m - 1.2, m + 1.2, P + 0.4, P + 1.4, -4.6, -2.2, L(rgb(150, 150, 146)));
  for (const s of [-0.28, 0.28]) k.bar('metal', f.at(m + s, P + 1.4, -3.4), f.at(m + s, P + 9.8, -3.4), 0.16, 0.5, L(STEEL)), k.bar('metal', f.at(m - 1.9, P + 7 + s, -3.4), f.at(m + 1.9, P + 7 + s, -3.4), 0.16, 0.5, L(STEEL));
  f.box('face', m - 0.2, m + 0.2, P + 1.4, P + 9.8, -3.6, -3.2, { col: rgb(196, 198, 194), aux: [0, 1.4, 0] });
  f.box('face', m - 1.9, m + 1.9, P + 6.8, P + 7.2, -3.6, -3.2, { col: rgb(196, 198, 194), aux: [0, 1.4, 0] });
}

/** Two white slabs under one gable, 37 m (from the camera's height over the ground on the same photograph, +-15 %). */
export function bellTower(k: Kit) {
  const p = new Plan(k, [-277.6, 2853.1], [-276.664, 2853.45]), w = L(WHITE, 0.55, 0), d = 3.2, out = 4.3, inn = 2.6, E = 32, A = 37, e = E - 0.6, a = A - 2;
  const q = (u: number, y: number, v: number) => p.p(u, y, v);
  for (const s of [-1, 1]) {
    const F = (m: V3[], look = w) => k.quad('metal', ...((s > 0 ? m : [m[1], m[0], m[3], m[2]]) as [V3, V3, V3, V3]), look);
    // outside, inside, the gable's slopes, the two narrow ends
    F([q(s * out, 0, d), q(s * out, 0, -d), q(s * out, E, -d), q(s * out, E, d)]);
    F([q(s * inn, 0, -d), q(s * inn, 0, d), q(s * inn, e, d), q(s * inn, e, -d)], L(shade(WHITE, 0.9), 0.55, 0));
    F([q(s * out, E, d), q(s * out, E, -d), q(0, A, -d), q(0, A, d)]);
    F([q(s * inn, e, -d), q(s * inn, e, d), q(0, a, d), q(0, a, -d)], L(shade(WHITE, 0.8), 0.55, 0));
    for (const v of [d, -d]) {
      const G = (m: V3[]) => k.quad('metal', ...((s * v > 0 ? m : [m[1], m[0], m[3], m[2]]) as [V3, V3, V3, V3]), L(shade(WHITE, 0.97), 0, 2.4));
      G([q(s * inn, 0, v), q(s * out, 0, v), q(s * out, E, v), q(s * inn, e, v)]);
      G([q(s * inn, e, v), q(s * out, E, v), q(0, A, v), q(0, a, v)]);
    }
    // the lean-to at its foot
    const x = s * out, y = s * (out + 2.4), z = d - 0.7;
    F([q(y, 0, z), q(y, 0, -z), q(y, 4.6, -z), q(y, 4.6, z)]), F([q(y, 4.6, z), q(y, 4.6, -z), q(x, 8.4, -z), q(x, 8.4, z)], L(shade(WHITE, 1.02), 0.55, 0));
    for (const v of [z, -z]) k.quad('metal', ...((s * v > 0 ? [q(x, 0, v), q(y, 0, v), q(y, 4.6, v), q(x, 8.4, v)] : [q(y, 0, v), q(x, 0, v), q(x, 8.4, v), q(y, 4.6, v)]) as [V3, V3, V3, V3]), L(WHITE, 0, 2.4));
  }
  // the ladder and the landing of the bells between the slabs
  const g = L(rgb(112, 116, 118));
  k.detail(() => {
    for (const u of [-0.7, 0.7]) for (const v of [-0.6, 0.6]) k.bar('metal', q(-1.7 + u, 0, v), q(-1.7 + u, 24, v), 0.09, 0.09, g);
    for (let i = 0; i < 22; i++) k.bar('metal', q(-2.4, 1 + i * 1.05, i % 2 ? 0.6 : -0.6), q(-1, 1 + (i + 1) * 1.05, i % 2 ? 0.6 : -0.6), 0.06, 0.06, g), k.bar('metal', q(-2.4, 1 + i * 1.05, -0.6), q(-2.4, 1 + i * 1.05, 0.6), 0.06, 0.06, g);
  });
  k.block('metal', p.rect(-2.6, 2.6, -1.3, 1.3), 22, 22.3, g);
  k.bar('metal', q(-2.6, 23.4, 0), q(2.6, 23.4, 0), 0.4, 0.4, g);
  for (const u of [-1.3, 1.3]) {
    const c = p.xz(u, 0);
    k.tube('metal', c[0], c[1], 0.6, 21, 22, L(rgb(120, 100, 60)), 14), k.tube('metal', c[0], c[1], 0.8, 20.6, 21, L(rgb(120, 100, 60)), 14);
  }
}
