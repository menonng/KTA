// The big rooms behind glass of the station's towers, each fitted out as its own photograph shows it.
import { disc, guest, I, room, shelves } from './indoors';
import { Face, rgb, rng, shade, type Kit, type RGB, type V2, type V3 } from './kit';

const OAK = rgb(206, 164, 112), CREAM = rgb(244, 238, 226), STEEL = rgb(176, 180, 184), BLACK = rgb(18, 19, 21);
const COATS = [rgb(38, 42, 52), rgb(120, 104, 88), rgb(70, 86, 74), rgb(196, 190, 180), rgb(96, 44, 48), rgb(54, 72, 110)];

/** The phone maker's store on the corner: one white room behind glass from floor to ceiling, black slits in
 * its ceiling, oak along the walls and in rows of tables, square white columns, a revolving door on the
 * corner itself. `F`: the corner of the two fronts, `A` and `E` their far ends; `edge`: how far in the glass is. */
export function oakStore(k: Kit, F: V2, A: V2, E: V2, edge: number, H: number, lengthA: number, lengthE: number) {
  const un = (p: V2): V2 => {
    const l = Math.hypot(p[0] - F[0], p[1] - F[1]);
    return [(p[0] - F[0]) / l, (p[1] - F[1]) / l];
  };
  const a = un(A), e = un(E), at = (s: number, t: number): V2 => [F[0] + a[0] * s + e[0] * t, F[1] + a[1] * s + e[1] * t], v = (s: number, y: number, t: number): V3 => [at(s, t)[0], y, at(s, t)[1]];
  const y0 = 0.1, S1 = lengthA, T1 = lengthE, D = 15, turn = a[0] * e[1] - a[1] * e[0] > 0;
  // (a point set out in the room's own metres: s along one front, t along the other)
  const quad = (p: V3[], l: ReturnType<typeof I>) => (turn ? k.quad('inn', p[3], p[2], p[1], p[0], l) : k.quad('inn', p[0], p[1], p[2], p[3], l));
  const flat = (s0: number, s1: number, t0: number, t1: number, y: number, up: boolean, l: ReturnType<typeof I>) => {
    const p = [v(s0, y, t0), v(s1, y, t0), v(s1, y, t1), v(s0, y, t1)];
    quad(up ? p : [p[3], p[2], p[1], p[0]], l);
  };
  // floor and ceiling: an L along both fronts, in strips by how much daylight reaches them
  const cuts = [edge, edge + 1.4, edge + 4, D + 0.2];
  for (let i = 0; i < 3; i++) {
    const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2 - edge;
    for (const [y, up, c] of [[y0, true, rgb(214, 211, 204)], [H, false, rgb(240, 238, 232)]] as const) {
      const l = I(c, m + (up ? 0 : 1), up ? 0 : 0.12);
      flat(p, S1, p, q, y, up, l);
      flat(p, q, q, T1, y, up, l);
    }
  }
  // the back walls: oak cupboards as high as a door, cream above, screens let into them
  const wall = (p: V2, q: V2, towards: V2) => {
    const f = new Face(k, p, q), m = f.xz(f.len / 2);
    return f.n[0] * (towards[0] - m[0]) + f.n[1] * (towards[1] - m[1]) > 0 ? f : new Face(k, q, p);
  };
  const backs = [wall(at(D, D), at(S1, D), at(D + 5, 0)), wall(at(D, D), at(D, T1), at(0, D + 5)), wall(at(S1, edge), at(S1, D), at(0, 5)), wall(at(edge, T1), at(D, T1), at(5, 0))];
  backs.forEach((f, i) => {
    f.rect('inn', 0, f.len, 2.7, H, 0, I(CREAM, 7, 0.12));
    f.rect('inn', 0, f.len, y0, 2.7, i > 1 ? 0 : 0.45, I(OAK, 7, 0.04));
    if (i > 1) {
      // slats the height of the room
      k.detail(() => {
        for (let u = f.len * 0.3; u < f.len * 0.7; u += 0.22) f.box('inn', u, u + 0.1, y0, H, 0, 0.07, I(shade(OAK, 0.9), 5, 0.04));
      });
      return;
    }
    f.box('inn', 0, f.len, 2.66, 2.72, 0, 0.5, I(CREAM, 7, 0.3));
    k.detail(() => {
      const n = Math.max(2, Math.floor(f.len / 3.2)), w = f.len / n;
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) * w;
        if (j % 3 === 1) shelves(k, f, u - 1.1, u + 1.1, 0.7, 2.3, 0.46, 4, 'g_game', 700 + j + i * 9, rgb(226, 206, 172), 0.5, 7);
        else {
          f.rect('inn', u - 1.15, u + 1.15, 0.95, 2.25, 0.46, I(BLACK, 7));
          f.pic(j % 3 ? 'dev_b' : 'dev_a', u - 0.95, u + 0.95, 1.05, 2.15, 0.47, 0.9, 7);
        }
      }
    });
  });
  // columns
  const block = (s: number, t: number, w: number, d: number, ya: number, yb: number, c: RGB, g: number, top = true) => {
    const r = [at(s - w / 2, t - d / 2), at(s + w / 2, t - d / 2), at(s + w / 2, t + d / 2), at(s - w / 2, t + d / 2)];
    k.block('inn', r, ya, yb, I(c, Math.max(0.5, Math.min(s, t) - edge), g), top);
  };
  for (const [s, t] of [[7, 8.5], [16, 8.5], [25, 8.5], [8.5, 17], [8.5, 26]]) if (s < S1 && t < T1) block(s, t, 1.0, 1.0, y0, H, CREAM, 0.1, false);
  k.detail(() => {
    // the slits: across the room, a hand wide
    for (let t = edge + 1.2; t < T1; t += 1.55) flat(edge + 0.3, t < D ? S1 - 0.3 : D, t, t + 0.07, H - 0.012, false, I(BLACK, 9));
    // a run of light round the glass
    flat(edge + 0.5, S1 - 1, edge + 0.42, edge + 0.55, H - 0.014, false, I(rgb(255, 250, 238), 9, 2.4));
    flat(edge + 0.42, edge + 0.55, edge + 0.5, T1 - 1, H - 0.014, false, I(rgb(255, 250, 238), 9, 2.4));
    const R = rng(61);
    const desk = (s: number, t: number, along: boolean) => {
      const w = along ? 2.7 : 1.15, d = along ? 1.15 : 2.7;
      block(s, t, w, d, 0.86, 0.95, OAK, 0.06);
      for (const x of [-1, 1]) for (const z of [-1, 1]) block(s + x * (w / 2 - 0.07), t + z * (d / 2 - 0.07), 0.12, 0.12, y0, 0.86, shade(OAK, 0.85), 0, false);
      for (let i = 0; i < 6; i++) {
        const q = -1.05 + (i % 3) * 1.05, z = i < 3 ? -0.3 : 0.3, x = along ? q : z, y = along ? z : q;
        block(s + x, t + y, 0.24, 0.24, 0.95, 0.97, BLACK, 0);
        if (R() < 0.6) block(s + x * 0.96, t + y * 0.9, along ? 0.3 : 0.03, along ? 0.03 : 0.3, 0.97, 1.16, [rgb(60, 110, 190), rgb(220, 224, 230), rgb(210, 90, 110)][i % 3], 1.1);
      }
      if (R() < 0.8) {
        const z = (along ? d : w) / 2 + 0.4, x = (R() - 0.5) * 1.8, p = along ? at(s + x, t + z) : at(s + z, t + x);
        const c = at(s, t);
        guest(k, p[0], y0, p[1], Math.atan2(c[0] - p[0], c[1] - p[1]), false, R() < 0.45 ? rgb(34, 64, 132) : COATS[Math.floor(R() * COATS.length)], R() < 0.7 ? rgb(24, 21, 20) : rgb(74, 52, 38), 4);
      }
    };
    for (let s = 11; s < S1 - 2; s += 3.9) for (const t of [5.4, 11.2]) desk(s, t, true);
    for (let t = 12.5; t < T1 - 2; t += 3.9) for (const s of [5.4, 11.6]) desk(s, t, false);
    // two standing pictures of what is new, close to the glass
    for (const [s, t, id, along] of [[17.5, 3.1, 'dev_a', true], [22.5, 3.1, 'dev_b', true], [3.1, 19, 'dev_a', false]] as const) {
      if (s > S1 - 2 || t > T1 - 2) continue;
      block(s, t, along ? 2.6 : 0.5, along ? 0.5 : 2.6, y0, 2.7, rgb(240, 240, 238), 0.25);
      const p = along ? wall(at(s - 1.3, t - 0.26), at(s + 1.3, t - 0.26), at(s, 0)) : wall(at(s - 0.26, t - 1.3), at(s - 0.26, t + 1.3), at(0, t));
      p.pic(id, 0.05, p.len - 0.05, 0.75, 2.62, 0.004, 1.0, 1);
    }
  });
  // the door on the corner: polished steel posts and head, a dark disc over the leaves
  const c = at(edge + 2.55, edge + 2.55), r = 1.75, n = 20, hd = 3.3;
  const ringAt = (i: number, q: number): V2 => [c[0] + Math.cos((i / n) * 6.2832) * q, c[1] + Math.sin((i / n) * 6.2832) * q];
  const rim = Array.from({ length: n }, (_, i) => ringAt(i, r + 0.12));
  k.block('metal', rim, hd, hd + 0.3, { col: rgb(120, 124, 128), aux: [0, 0, 0] }, true);
  k.cap('metal', rim, hd, { col: BLACK, aux: [0, 0, 0] }, true);
  k.cap('inn', rim, y0 + 0.01, I(rgb(70, 70, 70), 1));
  const out = Math.atan2(-(a[1] + e[1]), -(a[0] + e[0]));
  k.detail(() => {
    for (let i = 0; i < n; i++) {
      // (open towards the street and the room, glass at the sides)
      const m = ((i + 0.5) / n) * 6.2832 - out, open = Math.abs(Math.sin(m)) < 0.62;
      if (open) continue;
      const f = wall(ringAt(i, r), ringAt(i + 1, r), [2 * ringAt(i, r)[0] - c[0], 2 * ringAt(i, r)[1] - c[1]]);
      f.pane(0, f.len, y0, hd, 0, 0.06, 0.8);
    }
    for (const q of [0.67, -0.67, Math.PI - 0.67, Math.PI + 0.67]) k.bar('metal', [c[0] + Math.cos(out + q) * r, y0, c[1] + Math.sin(out + q) * r], [c[0] + Math.cos(out + q) * r, hd, c[1] + Math.sin(out + q) * r], 0.16, 0.16, { col: STEEL, aux: [0, 0, 0] });
    for (let w = 0; w < 3; w++) {
      const g = out + 0.5 + (w * 6.2832) / 3, p: V2 = [c[0] + Math.cos(g) * (r - 0.06), c[1] + Math.sin(g) * (r - 0.06)];
      const f = new Face(k, c, p);
      f.pane(0, f.len, y0, hd - 0.1, 0, 0.05, 0.6);
      f.frame({ u0: 0, u1: f.len, y0, y1: hd - 0.1 }, -0.02, 0.05, 0.04, { col: STEEL, aux: [0, 0, 0] });
      f.box('metal', f.len * 0.5, f.len * 0.94, 1.02, 1.07, 0.03, 0.06, { col: STEEL, aux: [0, 0, 0] });
    }
  });
}

/** The electronics hall under the lace-printed glass: hundreds of small lamps, a pale oak desk, screens. */
export function lampHall(k: Kit, f: Face, a: number, b: number, H: number, at = 0) {
  const deep = 11 + at;
  room(k, f, a, b, 0.1, H, at - 0.12, deep, { floor: rgb(206, 194, 170), wall: rgb(224, 200, 146), ceil: rgb(232, 210, 158), lamps: 'none' });
  f.pane(a, b, 0.1, H, at, 0.05, 1);
  k.detail(() => {
    for (let d = 0.7 - at; d < deep; d += 0.95) for (let u = a + 0.35 + ((d / 0.95) % 2) * 0.4; u < b - 0.1; u += 0.85) disc(k, f.at(u, H - 0.03, -d), 0.075, I(rgb(255, 232, 180), 9, 5), 6);
    if (at) return;
    const n = Math.round((b - a) / 2.3), w = (b - a) / n;
    for (let i = 0; i <= n; i++) f.box('metal', a + w * i - 0.035, a + w * i + 0.035, 0.1, H, 0, 0.12, { col: rgb(150, 154, 152), aux: [0, 0, 0] });
    f.box('metal', a, b, 0.1, 0.24, 0, 0.12, { col: rgb(150, 154, 152), aux: [0, 0, 0] });
    // a gallery at the back, its edge lit; shelves under it
    f.box('inn', a, b, 3.1, 3.5, -deep, -deep + 2.4, I(rgb(214, 176, 112), 8, 0.1));
    f.box('inn', a, b, 3.04, 3.1, -deep + 2.3, -deep + 2.42, I(rgb(255, 236, 190), 8, 3));
    shelves(k, f, a + 0.4, b - 0.4, 0.3, 2.6, -deep + 0.2, 5, 'g_game', 811, rgb(232, 214, 176), 0.5, 9);
    // the desk, people at it
    f.box('inn', a + 0.6, b - 1.6, 0.1, 1.05, -5.2, -4.4, I(rgb(216, 178, 122), 4.5, 0.05));
    f.box('inn', a + 0.5, b - 1.5, 1.05, 1.11, -5.3, -4.3, I(rgb(240, 236, 226), 4.5, 0.05));
    const R = rng(83);
    for (let i = 0; i < 7; i++) {
      const u = a + 0.8 + R() * (b - a - 1.6), d = i < 3 ? 5.8 : 1.6 + R() * 2.2, p = f.at(u, 0.1, -d);
      guest(k, p[0], p[1], p[2], Math.atan2(f.n[0], f.n[1]) + (i < 3 ? 0 : 3.14 * R()), false, COATS[i % COATS.length], rgb(26, 22, 20), d);
    }
    for (const [u, id] of [[a + 0.9, 'dev_b'], [b - 1.1, 'dev_a']] as const) {
      f.box('inn', u - 0.5, u + 0.5, 0.1, 2.1, -1.35, -1.2, I(rgb(30, 32, 36), 1));
      f.pic(id, u - 0.46, u + 0.46, 0.5, 2.05, -1.19, 1, 1);
    }
  });
}
