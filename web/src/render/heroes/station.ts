// The buildings round 홍대입구역 that one knows the place by, built one by one after street
// photographs (docs/implementation-plan.md (136) lists them; looked at only, never used as images):
// the mass, the bands and panes of each front, the lower floors, the roof and where the signs are.
// Outlines are the map's; heights inside them were counted in storeys on the pictures.
import { Face, inset, Kit, outward, rgb, rng, shade, type Look, type RGB, type V2, type V3 } from './kit';

const PALE = rgb(206, 207, 204), WHITE = rgb(224, 225, 222), DARK = rgb(44, 47, 50), BLACK = rgb(24, 25, 27);
const L = (col: RGB, x = 0, y = 0, z = 0): Look => ({ col, aux: [x, y, z] });

/** Plant on a flat roof: a stair head, chillers in a row, a tank. */
export function plant(k: Kit, ring: V2[], y: number, seed: number, col: RGB = rgb(170, 172, 170)) {
  const r = rng(seed), c: V2 = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length];
  const f = [...k.faces(ring)].sort((a, b) => b.len - a.len)[0], yaw = Math.atan2(-f.t[1], f.t[0]);
  const at = (i: number, j: number): V2 => [c[0] + f.t[0] * i - f.n[0] * j, c[1] + f.t[1] * i - f.n[1] * j];
  const s = at(-f.len * 0.16, 1.5);
  k.box('metal', s[0], y, s[1], f.len * 0.13, 3.4, f.len * 0.09, yaw, L(col, 1.2, 0));
  k.detail(() => {
    for (let i = 0; i < 4; i++) {
      const q = at(f.len * (0.06 + i * 0.08), -1 + r());
      k.box('metal', q[0], y + 0.3, q[1], f.len * 0.03, 1.5 + r() * 0.5, f.len * 0.035, yaw, L(rgb(188, 190, 188), 0.16, 0));
      k.tube('metal', q[0], q[1], f.len * 0.022, y + 1.8, y + 2.1 + r() * 0.3, L(DARK));
    }
    const m = at(-f.len * 0.16, 1.5);
    k.tube('metal', m[0], m[1], 0.06, y + 3.4, y + 9, L(rgb(190, 60, 50)), 6);
  });
}

/** A glass front in storeys: a band of panel at each floor, panes over it. */
function banded(f: Face, u0: number, u1: number, y0: number, floors: number, fh: number, band: number, glass: RGB, wall: Look, o: { pane?: number; out?: number; use?: 0 | 1 | 2; m?: 'stone' | 'metal' } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / (o.pane ?? 1.5)));
  for (let i = 0; i < floors; i++) {
    const y = y0 + i * fh;
    f.box(o.m ?? 'metal', u0, u1, y, y + band, 0, o.out ?? 0.12, wall);
    f.glass(u0, u1, y + band, y + fh, 0, { nu: n, nv: 1, col: glass, line: 0.03, use: o.use ?? 0 });
  }
}

/** Is p inside the ring? */
const within = (p: V2, r: V2[]) => {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < ((r[j][0] - r[i][0]) * (p[1] - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
};

/** 양화로 144: a white frame hung before a dark tower, eight pleated blades in it that swell and shrink every other floor; a glass store below. */
export function waveHotel(k: Kit) {
  const ring: V2[] = [[-294.5, 215.85], [-274.75, 199.75], [-252.35, 228.3], [-269.85, 244.0]];
  const f = new Face(k, [-274.75, 199.75], [-294.5, 215.85]), len = f.len, deep = 32;
  const cream = L(rgb(216, 209, 194), 0, 0), brown = L(rgb(92, 80, 73), 1.6, 1.1), slate = L(rgb(66, 64, 68), 0, 0), base = 18.6, F0 = 22.6, F1 = 73.6, fh = (F1 - F0 - 1) / 14, u0 = 2.6, u1 = 21.6;
  const at = (a: number, b: number, d0: number, d1: number): V2[] => [f.xz(a, d1), f.xz(b, d1), f.xz(b, d0), f.xz(a, d0)];
  // the tower behind the frame, and the slab of the lifts at its left with a deep groove at each floor
  k.block('stone', at(u0 - 0.2, u1 + 0.2, -deep + 4, -1.4), base, F1 - 0.5, brown);
  k.roof('stone', at(u0 - 0.2, u1 + 0.2, -deep + 4, -1.4), F1 - 0.5, 1.1, 0.4, brown);
  k.block('metal', at(0.2, u0 + 1, -deep + 8, -4.5), base, 64, slate);
  const s = f.part(0.2, u0 - 0.2, -4.5);
  for (let y = base + 1; y < 61; y += fh) s.box('metal', 0.35, s.len, y + 2.6, y + 3.2, 0, 0.16, L(rgb(52, 50, 54)));
  // windows on the other sides
  for (const g of k.faces(at(u0 - 0.2, u1 + 0.2, -deep + 4, -1.4))) {
    if (g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9) continue;
    const n = Math.round(g.len / 4.4);
    for (let i = 0; i < 13; i++) for (let j = 0; j < n; j++) g.glass((j + 0.3) * (g.len / n), (j + 0.66) * (g.len / n), F0 + 1.1 + i * fh, F0 + 3 + i * fh, 0.03, { nu: 1, nv: 1, col: rgb(58, 68, 80), use: 1 });
  }
  // the front's own rooms: dark panes, a brown ledge at each floor
  const w = f.part(u0, u1, -1.35);
  for (let i = 0; i < 14; i++) {
    const y = F0 + 0.6 + i * fh;
    w.glass(0, w.len, y, y + fh, 0, { nu: 27, nv: 1, col: rgb(52, 72, 96), line: 0.05, use: 1 });
    w.box('stone', 0, w.len, y - 0.3, y + 0.32, 0, 0.72, L(rgb(108, 92, 83)), true);
  }
  // the frame
  const D0 = -1.4, D1 = 0.75;
  f.box('metal', u0 - 0.55, u1 + 0.55, F0 - 0.75, F0, D0, D1, cream, true);
  f.box('metal', u0 - 0.55, u1 + 0.55, F1, F1 + 0.75, D0, D1, cream, true);
  f.box('metal', u0 - 0.55, u0, F0, F1, D0, D1, cream, true);
  f.box('metal', u1, u1 + 0.55, F0, F1, D0, D1, cream, true);
  // the blades: a fold down the middle, both leaves swelling out between every second floor
  const n = 9, pitch = (u1 - u0) / n;
  for (let i = 0; i <= n; i++) {
    const c = u0 + i * pitch, odd = i % 2, rows = 28;
    const half = (r: number) => {
      // r counts half floors; the first and the last floors stay slim
      if (r <= (odd ? 0 : 2) || r >= rows - (odd ? 2 : 0) - 1) return 0.2;
      const t = Math.abs((((r + (odd ? 2 : 0)) / 2) % 2) - 1);
      return 0.2 + 0.86 * (1 - t);
    };
    for (let r = 0; r < rows; r++) {
      const ya = F0 + ((F1 - F0) * r) / rows, yb = F0 + ((F1 - F0) * (r + 1)) / rows, a = half(r), b = half(r + 1), ra = 0.1 + a * 0.55, rb = 0.1 + b * 0.55, E = -0.62;
      if (i < n) k.quad('metal', f.at(c, ya, ra), f.at(c + a, ya, E), f.at(c + b, yb, E), f.at(c, yb, rb), cream);
      if (i > 0) k.quad('metal', f.at(c - a, ya, E), f.at(c, ya, ra), f.at(c, yb, rb), f.at(c - b, yb, E), cream);
      k.detail(() => {
        // the bright bead along each leaf's edge
        if (i < n) k.bar('metal', f.at(c + a, ya, E), f.at(c + b, yb, E), 0.07, 0.07, L(rgb(232, 226, 212)));
        if (i > 0) k.bar('metal', f.at(c - a, ya, E), f.at(c - b, yb, E), 0.07, 0.07, L(rgb(232, 226, 212)));
      });
    }
  }
  // the floor between: brown piers, dark glass, the hotel's name
  const m = f.part(1.2, len - 1.2, -1.2);
  m.glass(0, m.len, base, F0 - 0.7, 0, { nu: 14, nv: 1, col: rgb(48, 58, 66), use: 2 });
  for (const u of [0, m.len * 0.3, m.len * 0.62, m.len - 1.4]) m.box('stone', u, u + 1.4, base, F0 - 0.7, 0, 0.35, brown);
  f.sign('cure', len * 0.72, F0 - 1.6, 1.0, -0.8, [1, 1, 1], 0.4);
  k.block('stone', at(0.4, len, -deep + 1, -1.3), 0, base, brown);
  // the store: clear glass in a black grid, grey panels at its left, a glass rail on top
  for (const g of k.faces(ring)) {
    const front = g.n[0] * f.n[0] + g.n[1] * f.n[1] > 0.9;
    if (!front) {
      g.rect('metal', 0, g.len, 0, base, 0, L(rgb(178, 178, 174), 2.2, 2.4));
      continue;
    }
    const pu = g.len * 0.24;
    g.room(0, pu, 0.1, 4.0, -0.3, 5, 3.9, 0, rgb(236, 214, 176));
    g.box('metal', 0, pu, 4.0, 11.4, -0.3, 0.25, L(rgb(136, 134, 132), 1.6, 3.6), true);
    g.glass(0, pu, 11.4, base, 0, { nu: 4, nv: 3, col: rgb(74, 116, 168), line: 0.03 });
    const ys = [0.1, 4.6, 8.0, 11.4, 15.0, base];
    for (let i = 0; i < 5; i++) {
      const top = ys[i + 1] - (i < 4 ? 0.8 : 0.3);
      if (i % 2 === 0 && i < 4) g.room(pu, g.len, ys[i], top, 0, 6, ys[i + 1] - ys[i] - 0.8, i ? 1 : 0, rgb(214, 206, 192));
      else g.glass(pu, g.len, ys[i], top, 0, { nu: 12, nv: 2, col: i === 4 ? rgb(66, 78, 90) : rgb(84, 98, 106), line: 0.03, use: 1 });
      g.glass(pu, g.len, ys[i + 1] - (i < 4 ? 0.8 : 0.3), ys[i + 1], 0, { nu: 12, nv: 1, col: i % 2 ? rgb(96, 108, 112) : rgb(130, 142, 146), line: 0.03, use: -1 });
    }
    k.detail(() => {
      for (let i = 0; i <= 12; i++) g.box('metal', pu + ((g.len - pu) * i) / 12 - 0.05, pu + ((g.len - pu) * i) / 12 + 0.05, 0.1, base + 1.3, 0, 0.14, L(BLACK));
      for (let i = 1; i < 5; i++) for (const y of [ys[i], ys[i] - 0.8, ys[i] - 2]) g.box('metal', pu, g.len, y - 0.04, y + 0.04, 0, 0.12, L(BLACK));
      g.glass(0, g.len, base, base + 1.3, 0, { nu: 16, nv: 1, col: rgb(150, 172, 184), line: 0.02, dark: false, use: -1 });
      // a run of light inside the third floor
      g.box('lamp', pu + 1, g.len - 1.5, 13.6, 13.75, -0.02, 0.03, L(rgb(244, 224, 150)));
    });
    g.sign('tien', g.len * 0.52, 17.2, 1.15, 0.24, [1, 1, 1], 0.9);
    g.sign('ad_face2', g.len * 0.8, 3.0, 3.0, 0.2, [1, 1, 1], 0.8);
    g.sign('ad_face3', g.len * 0.36, 13.2, 3.0, 0.16, [1, 1, 1], 0.5);
    g.sign('shoes', g.len * 0.76, 6.3, 0.9, 0.2, [1, 1, 1], 0.7);
  }
  k.cap('conc', inset(ring, 0.1), base, L(rgb(150, 148, 142)));
  plant(k, at(6, 19, -24, -10), F1 - 1.6, 144);
}

/** 양화로 140: two glass boxes on a clear store, the upper one shifted; pale fins, a white edge every other floor. */
export function yanghwa140(k: Kit) {
  const A: V2 = [-299.2, 219.45], B: V2 = [-286.95, 232.15], C: V2 = [-293.65, 238.55], D: V2 = [-278.35, 254.35], E: V2 = [-300.45, 275.5], F: V2 = [-328.05, 247.0];
  const ring = [A, B, C, D, E, F], glass = rgb(92, 122, 146), edge = L(WHITE);
  // the store: a rounded glass corner under a thin white brow, a dark gap over it
  const r = outward(ring), fi = r.findIndex((p) => p === F);
  const round = (p: V2, a: V2, b: V2, R: number, n: number): V2[] => {
    const u = [(a[0] - p[0]) / Math.hypot(a[0] - p[0], a[1] - p[1]), (a[1] - p[1]) / Math.hypot(a[0] - p[0], a[1] - p[1])], v = [(b[0] - p[0]) / Math.hypot(b[0] - p[0], b[1] - p[1]), (b[1] - p[1]) / Math.hypot(b[0] - p[0], b[1] - p[1])];
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, s = 1 - t;
      return [p[0] + u[0] * R * s * s + v[0] * R * t * t, p[1] + u[1] * R * s * s + v[1] * R * t * t] as V2;
    });
  };
  const prev = r[(fi + r.length - 1) % r.length], next = r[(fi + 1) % r.length];
  const base = r.flatMap((p, i) => (i === fi ? round(p, prev, next, 7, 8) : [p]));
  const store = inset(base, 1.6);
  k.faces(store).forEach((f) => {
    const mid = f.xz(f.len / 2), front = Math.hypot(mid[0] - F[0], mid[1] - F[1]) < 34;
    if (!front) return f.rect('metal', 0, f.len, 0, 6.6, 0, L(PALE, 1.5, 3));
    if (f.len < 3) return f.room(0, f.len, 0.1, 6.6, 0, 9, 6.5, 1, rgb(244, 238, 226));
    // white piers at the far ends, clear panes between
    const far = Math.hypot(f.a[0] - F[0], f.a[1] - F[1]) > Math.hypot(f.b[0] - F[0], f.b[1] - F[1]) ? 0 : 1;
    const a = far === 0 ? 4 : 0, b = far === 1 ? f.len - 4 : f.len;
    f.rect('metal', far ? b : 0, far ? f.len : a, 0, 6.6, 0, L(WHITE));
    f.room(a, b, 0.1, 6.6, 0, 9, 6.5, 1, rgb(244, 238, 226));
    k.detail(() => {
      const n = Math.round((b - a) / 3.4);
      for (let i = 0; i <= n; i++) f.box('metal', a + ((b - a) * i) / n - 0.03, a + ((b - a) * i) / n + 0.03, 0, 6.6, 0, 0.12, L(BLACK));
    });
  });
  k.block('metal', inset(base, 1.1), 6.6, 7.3, edge, true);
  k.block('metal', inset(base, 1.9), 7.3, 8.5, L(BLACK, 0.12, 0));
  // the lower box: a notch at the corner, fins, a white slab edge every other floor
  const box = (pts: V2[], y0: number, floors: number, fh: number, fins: boolean, tint: RGB) => {
    const h = floors * fh, i = inset(pts, 0.5);
    for (const f of k.faces(i)) {
      const n = Math.max(1, Math.round(f.len / 1.3));
      f.glass(0, f.len, y0, y0 + h, 0, { nu: n, nv: floors * 2, col: tint, line: 0.025, dark: !fins });
      if (fins && f.len > 6)
        k.detail(() => {
          for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.05, (f.len * j) / n + 0.05, y0, y0 + h, 0.05, 0.42, L(rgb(196, 200, 203)));
        });
    }
    for (let j = 0; j <= floors; j += 2) k.block('metal', pts, y0 + j * fh - (j ? 0.32 : 0.6), y0 + j * fh + 0.32, edge, true);
  };
  const lower = r.flatMap((p, i) => {
    if (i !== fi) return [p];
    // the corner bay set back three metres
    const s = (q: V2, d: number): V2 => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [((q[0] - p[0]) / l) * d, ((q[1] - p[1]) / l) * d];
    };
    const a = s(prev, 5), b = s(next, 5);
    return [[p[0] + a[0], p[1] + a[1]], [p[0] + (a[0] + b[0]) * 0.62, p[1] + (a[1] + b[1]) * 0.62], [p[0] + b[0], p[1] + b[1]]] as V2[];
  });
  box(lower, 9.1, 6, 3.8, true, glass);
  // a floor set back under the upper box
  k.block('metal', inset(ring, 2.6), 32.2, 32.6, L(DARK));
  for (const f of k.faces(inset(ring, 2.6))) f.glass(0, f.len, 32.6, 36.2, 0, { nu: Math.max(1, Math.round(f.len / 1.5)), nv: 1, col: rgb(60, 74, 86) });
  // the upper box, moved over towards 양화로 and out past the wall below
  const nx = (A[0] - F[0]) / 40, nz = (A[1] - F[1]) / 40;
  const up = [A, B, D, E, F].map(([x, z]) => [x + nx * 1.4 - (z - F[1] > 20 ? 1.0 : 0), z + nz * 1.4] as V2);
  box(up, 36.8, 6, 3.7, false, rgb(142, 166, 184));
  k.block('metal', inset(up, 0.2), 59, 60.4, L(PALE, 2.6, 0));
  k.roof('metal', inset(up, 0.2), 60.4, 1.2, 0.4, L(PALE));
  plant(k, inset(up, 6), 59.2, 140);
}

/** The red mesh wrap on 양화로 with the big screen: three glass shop floors, rounded corners, a see-through crown. */
export function redWrap(k: Kit) {
  const ring: V2[] = [[-231.7, 182.1], [-254.15, 203.05], [-266.4, 190.0], [-266.1, 188.45], [-246.55, 169.9], [-243.25, 169.8]];
  const red = rgb(176, 30, 34), H = 32.5, base = 10.2;
  const front = new Face(k, [-246.55, 169.9], [-266.1, 188.45]);
  // the beige body behind it
  const body = inset(ring, 0.7);
  k.ring('stone', body, base, 27.5, L(rgb(196, 184, 164), 1.2, 0.8));
  k.roof('stone', body, 27.5, 0.9, 0.35, L(rgb(196, 184, 164)));
  for (const f of k.faces(body)) {
    if (f.len < 12) continue;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < Math.floor(f.len / 5); j++) {
        const h = { u0: 2 + j * 5, u1: 3.5 + j * 5, y0: base + 1.4 + i * 4, y1: base + 3.2 + i * 4 };
        f.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 1, nv: 1, col: rgb(48, 56, 64), use: 0 });
        k.detail(() => f.frame(h, 0.02, 0.07, 0.08, L(DARK)));
      }
  }
  // shop floors
  for (const f of k.faces(inset(ring, 1.0))) {
    if (f.n[0] * front.n[0] + f.n[1] * front.n[1] < 0.2) {
      f.rect('stone', 0, f.len, 0, base, 0, L(rgb(196, 184, 164), 1.2, 0.8));
      continue;
    }
    f.room(0, f.len, 0.15, 4.3, 0, 6, 4.2, 0);
    f.room(0, f.len, 4.7, 7.3, 0, 5, 2.6, 1);
    f.room(0, f.len, 7.6, base, 0, 5, 2.6, 0);
    for (const [a, b] of [[4.3, 4.7], [7.3, 7.6]]) f.box('metal', 0, f.len, a, b, 0, 0.2, L(BLACK));
    k.detail(() => {
      const n = Math.max(1, Math.round(f.len / 2.6));
      for (let i = 0; i <= n; i++) f.box('metal', (f.len * i) / n - 0.05, (f.len * i) / n + 0.05, 0, base, 0, 0.14, L(BLACK));
    });
  }
  // the wrap: the front, both rounded corners, and on the sides stepping up to the top only
  const path: V2[] = [];
  const arc = (c: V2, a0: number, a1: number, r: number) => {
    for (let i = 0; i <= 8; i++) path.push([c[0] + Math.cos(a0 + ((a1 - a0) * i) / 8) * r, c[1] + Math.sin(a0 + ((a1 - a0) * i) / 8) * r]);
  };
  const R = 2.6, out = 0.5, t = front.t, n = front.n;
  const A: V2 = [front.a[0] + t[0] * R + n[0] * (out - R), front.a[1] + t[1] * R + n[1] * (out - R)], B: V2 = [front.b[0] - t[0] * R + n[0] * (out - R), front.b[1] - t[1] * R + n[1] * (out - R)];
  const ang = Math.atan2(n[1], n[0]);
  path.push([A[0] - n[0] * 15 - t[0] * R, A[1] - n[1] * 15 - t[1] * R]);
  arc(A, ang + Math.PI / 2, ang, R);
  arc(B, ang, ang - Math.PI / 2, R);
  path.push([B[0] - n[0] * 15 + t[0] * R, B[1] - n[1] * 15 + t[1] * R]);
  let s = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const f = new Face(k, path[i], path[i + 1]);
    const side = i === 0 || i === path.length - 2, y0 = side ? 21.5 : base;
    f.rect('metal', 0, f.len, y0, 26.8, 0, L(red, 0.62, 0.42), s);
    f.rect('metal', 0, f.len, 26.8, H - 0.5, 0, L(red, 0.62, 0.42, 1), s);
    f.box('metal', 0, f.len, H - 0.5, H, -0.25, 0.05, L(shade(red, 0.8)), true);
    f.box('metal', 0, f.len, y0 - 0.25, y0, -0.7, 0.05, L(shade(red, 0.55)), true);
    s += f.len;
  }
  k.detail(() => {
    // the frame that carries it, seen through the crown
    for (let i = 0; i <= 9; i++) front.box('metal', (front.len * i) / 9 - 0.07, (front.len * i) / 9 + 0.07, 26.8, H - 0.3, -0.4, -0.2, L(shade(red, 0.6)), true);
  });
  // the screen, the shop's own band and its neighbours'
  front.box('metal', front.len * 0.5, front.len * 0.94, base + 0.8, base + 17.3, 0.45, 0.95, L(BLACK));
  front.sign('ad_drink', front.len * 0.72, base + 9.05, 15.7, 0.98, [1, 1, 1], 0.9);
  front.box('metal', 0.4, front.len * 0.62, 3.5, 4.9, 0.1, 0.45, L(rgb(214, 216, 216)));
  front.sign('sport', front.len * 0.3, 4.2, 1.15, 0.48, rgb(40, 42, 46), 0.4);
  front.box('metal', front.len * 0.66, front.len - 0.4, 3.6, 4.8, 0.1, 0.4, L(rgb(36, 60, 116)));
  front.sign('bank', front.len * 0.82, 4.2, 1.1, 0.42);
  front.sign('dental', front.len * 0.45, 9.7, 0.75, 0.4);
  front.sign('skin', front.len * 0.72, 9.7, 0.75, 0.4);
}

/** 양화로 156: blue glass in pale stone bands, round bays at its north end, gardens on the stepped top, a gable with a round window. */
export function palace156(k: Kit) {
  const ring: V2[] = [[-167.25, 99.3], [-145.55, 122.65], [-182.5, 158.45], [-195.7, 163.2], [-209.85, 147.95], [-205.8, 133.55], [-174.3, 104.1]];
  const stone = rgb(206, 190, 176), blue = rgb(70, 118, 158), S = L(stone, 1.3, 0.9), fh = 3.7;
  const r = outward(ring);
  // four commercial floors on heavy piers
  for (const f of k.faces(r)) {
    const n = Math.max(1, Math.round(f.len / 6)), w = f.len / n;
    const holes = Array.from({ length: n }, (_, i) => [{ u0: i * w + 0.8, u1: (i + 1) * w - 0.8, y0: 0, y1: 4.6 }, ...[0, 1, 2].map((j) => ({ u0: i * w + 0.8, u1: (i + 1) * w - 0.8, y0: 6 + j * 3.7, y1: 8.5 + j * 3.7 }))]).flat();
    f.wall('stone', 0, f.len, 0, 17, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.5, S);
      if (h.y0 === 0) f.room(h.u0, h.u1, 0.05, h.y1, -0.5, 5.5, 4.5, 0);
      else f.glass(h.u0, h.u1, h.y0, h.y1, -0.5, { nu: 3, nv: 1, col: rgb(74, 96, 116), use: 2 });
    }
    f.box('stone', 0, f.len, 16.4, 17.1, 0, 0.5, S);
  }
  // the body, storey by storey: each a band of stone and one of glass; the upper ones step back
  // from both ends of the front and leave gardens
  const front = [...k.faces(r)].sort((a, b) => b.len - a.len).find((f) => f.n[0] < 0 && f.n[1] < 0)!;
  const cut = (d0: number, d1: number): V2[] => {
    // the ring kept between two lines square to the front
    let p = r;
    for (const [d, s] of [[d0, 1], [front.len - d1, -1]] as const) {
      const side = (q: V2) => ((q[0] - front.a[0]) * front.t[0] + (q[1] - front.a[1]) * front.t[1] - d) * s;
      const o: V2[] = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length], x = side(a), y = side(b);
        if (x >= 0) o.push(a);
        if (x >= 0 !== y >= 0) o.push([a[0] + ((b[0] - a[0]) * x) / (x - y), a[1] + ((b[1] - a[1]) * x) / (x - y)]);
      }
      p = o;
    }
    return p;
  };
  const floors = 14;
  let was = r;
  for (let i = 0; i < floors; i++) {
    const y = 17 + i * fh, up = Math.max(0, i - 8);
    const p = up ? cut(up * 1.6 - 1, -6 + up * 5) : r;
    if (up) {
      k.cap('conc', was, y + 0.02, L(rgb(132, 128, 118)));
      k.detail(() => {
        const g = new Face(k, front.xz(front.len + 6 - (up - 1) * 5, 0), front.xz(front.len + 6 - up * 5, 0));
        for (let j = 0; j < 4; j++) {
          const q = g.xz(1.2 + j * 0.2, -1.6 - j * 4.2);
          if (within(q, was)) k.shrub(q[0], y, q[1], 1.3 + ((j * 7 + i) % 3) * 0.35, i * 31 + j);
        }
      });
    }
    was = p;
    for (const f of k.faces(p)) {
      const n = Math.max(1, Math.round(f.len / 1.5));
      f.box('stone', 0, f.len, y, y + 1.55, 0, 0.14, S);
      f.glass(0, f.len, y + 1.55, y + fh, -0.02, { nu: n, nv: 1, col: blue, line: 0.025, dark: false, use: 1 });
      // round bays up the north half of the front
      if (f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.99 && f.len > 12) {
        const from = front.len * 0.42 - ((f.a[0] - front.a[0]) * front.t[0] + (f.a[1] - front.a[1]) * front.t[1]);
        for (let u = Math.max(1, from); u + 5.4 < f.len - 0.5; u += 6.2) {
          const N = 6, w = 5.4, d = 1.5;
          const q = Array.from({ length: N + 1 }, (_, j) => f.xz(u + (w * j) / N, Math.sin((Math.PI * j) / N) * d + 0.1));
          for (let j = 0; j < N; j++) {
            const b = new Face(k, q[j], q[j + 1]);
            b.rect('stone', 0, b.len, y, y + 1.55, 0.05, S);
            b.glass(0, b.len, y + 1.55, y + fh, 0, { nu: 1, nv: 1, col: blue, line: 0.03, dark: false, use: 1 });
          }
          k.cap('stone', q, y + 1.55, S);
          k.cap('stone', q, y, S, true);
        }
      }
    }
  }
  const top = 17 + floors * fh;
  k.ring('stone', was, top, top + 1.1, S);
  k.roof('stone', was, top + 1.1, 1.0, 0.4, S);
  // the gable over the south end of the front, a round window in it
  const g0 = front.len * 0.16, g1 = front.len * 0.46, gm = (g0 + g1) / 2, y0 = 17 + 9 * fh, y1 = top + 6.5;
  const P = (u: number, y: number, d: number): V3 => front.at(u, y, d);
  for (const [d, flip] of [[0.5, false], [-1.2, true]] as const) {
    const q = [P(g0, y0, d), P(g1, y0, d), P(g1, top + 1, d), P(gm, y1, d), P(g0, top + 1, d)];
    if (flip) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) k.tri('stone', q[0], q[i], q[i + 1], S);
  }
  k.quad('stone', P(g0, y0, -1.2), P(g0, y0, 0.5), P(g0, top + 1, 0.5), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(g1, y0, 0.5), P(g1, y0, -1.2), P(g1, top + 1, -1.2), P(g1, top + 1, 0.5), S);
  k.quad('stone', P(g0, top + 1, 0.5), P(gm, y1, 0.5), P(gm, y1, -1.2), P(g0, top + 1, -1.2), S);
  k.quad('stone', P(gm, y1, 0.5), P(g1, top + 1, 0.5), P(g1, top + 1, -1.2), P(gm, y1, -1.2), S);
  const cy = top - 1.2, R = 2.3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, b = ((i + 1) / 24) * Math.PI * 2;
    k.tri('metal', P(gm, cy, 0.53), P(gm + Math.cos(a) * R, cy + Math.sin(a) * R, 0.53), P(gm + Math.cos(b) * R, cy + Math.sin(b) * R, 0.53), L(rgb(38, 44, 52)));
    const e = (x: number, q: number, d: number) => P(gm + Math.cos(x) * q, cy + Math.sin(x) * q, d);
    k.quad('stone', e(a, R + 0.45, 0.72), e(b, R + 0.45, 0.72), e(b, R, 0.72), e(a, R, 0.72), L(shade(stone, 1.08)));
    k.quad('stone', e(b, R + 0.45, 0.5), e(b, R + 0.45, 0.72), e(a, R + 0.45, 0.72), e(a, R + 0.45, 0.5), S);
  }
  // blue bands across the gable below the window
  for (let i = 9; i < 12; i++) front.glass(g0 + 0.8, g1 - 0.8, 17 + i * fh + 1.55, 17 + (i + 1) * fh, 0.52, { nu: 6, nv: 1, col: blue, dark: false, use: 1 });
  front.sign('lz', gm, 18.4, 1.2, 0.3, [1, 1, 1], 0.3);
  front.sign('eye', front.len * 0.7, 9.7, 0.8, 0.12);
  front.sign('oriental', front.len * 0.3, 13.4, 0.8, 0.12);
  plant(k, inset(was, 5), top + 0.1, 156);
}

/** 양화로 147: a flush mirror front, a deep dark entrance beside a stone pier, a shop with a fan of red light sticks. */
export function ilex(k: Kit) {
  const ring: V2[] = [[-316.0, 137.75], [-302.15, 125.95], [-292.65, 120.7], [-279.9, 138.4], [-298.35, 152.15], [-306.7, 150.9]];
  const H = 69.4, mirror = rgb(150, 176, 198), base = 6.6;
  const f0 = new Face(k, [-298.35, 152.15], [-279.9, 138.4]);
  for (const f of k.faces(ring)) {
    const isFront = f.n[0] * f0.n[0] + f.n[1] * f0.n[1] > 0.95 && f.len > 15;
    const side = !isFront && f.n[0] * f0.n[0] + f.n[1] * f0.n[1] < -0.1;
    if (side) f.rect('metal', 0, f.len, 0, H, 0, L(rgb(128, 132, 134), 1.5, 3.9));
    else f.glass(0, f.len, isFront ? base : 0, H - 1.6, 0, { nu: Math.max(1, Math.round(f.len / 1.9)), nv: Math.round((H - base) / 3.1), col: mirror, line: 0.022 });
    f.rect('metal', 0, f.len, H - 1.6, H, 0, L(rgb(120, 128, 134), 1.9, 0));
  }
  k.roof('metal', ring, H, 1.3, 0.3, L(rgb(120, 128, 134)));
  plant(k, inset(ring, 5), H - 1.2, 147);
  const f = f0, u1 = f.len, mid = u1 * 0.46;
  // the pier, the dark hall, the shop
  f.box('stone', 0, 2.0, 0, base, -1.5, 0.12, L(rgb(176, 168, 154), 1.0, 0.75));
  f.rect('metal', 2.0, mid, base - 0.001, base, 0, L(BLACK));
  k.quad('metal', f.at(2, base, 0), f.at(2, base, -4), f.at(mid, base, -4), f.at(mid, base, 0), L(rgb(30, 30, 33)));
  k.quad('metal', f.at(2, 0, 0), f.at(2, 0, -4), f.at(2, base, -4), f.at(2, base, 0), L(BLACK));
  k.quad('metal', f.at(mid, 0, -4), f.at(mid, 0, 0), f.at(mid, base, 0), f.at(mid, base, -4), L(rgb(58, 54, 54)));
  k.quad('stone', f.at(2, 0.04, 0), f.at(mid, 0.04, 0), f.at(mid, 0.04, -4), f.at(2, 0.04, -4), L(rgb(120, 116, 110), 0.6, 0.6));
  f.room(2, mid, 0.05, 4.0, -4, 5, 4, 1);
  f.rect('metal', 2, mid, 4.0, base, -4, L(rgb(30, 26, 40)));
  f.box('metal', 2.2, mid - 0.3, 4.2, 5.7, -1.3, -1.0, L(rgb(40, 34, 92)), true);
  f.sign('gigabox', (2 + mid) / 2 + 0.2, 4.95, 1.25, -0.97);
  f.sign('game', 1.0 + 1.6, 5.4, 0.9, 0.16);
  f.sign('ilex', mid * 0.72, base + 0.8, 0.95, 0.08);
  f.sign('film1', 1.0, 3.2, 1.5, 0.14, [1, 1, 1], 0.5);
  f.sign('film2', 1.0, 1.5, 1.5, 0.14, [1, 1, 1], 0.5);
  f.room(mid, u1, 0.1, base, 0, 4.4, 6.4, 1);
  k.detail(() => {
    for (let u = mid; u <= u1 + 0.01; u += (u1 - mid) / 5) f.box('metal', u - 0.04, u + 0.04, 0, base, 0, 0.1, L(BLACK));
    f.box('metal', mid, u1, 3.1, 3.2, 0, 0.1, L(BLACK));
    // the sticks: hung in a swag, yellow at the top, red then rose lower down
    const n = 44;
    for (let i = 0; i < n; i++) {
      const u = mid + 0.5 + ((u1 - mid - 1) * i) / (n - 1), x = Math.abs(i / (n - 1) - 0.5) * 2, y1 = 5.9 + 0.35 * x, y0 = y1 - 1.0 - 2.9 * x * x;
      const m = y1 - (y1 - y0) * 0.35;
      f.rect('lamp', u - 0.05, u + 0.05, m, y1, 0.06, L(rgb(236, 168, 70)));
      f.rect('lamp', u - 0.05, u + 0.05, y0, m, 0.06, L(x > 0.3 ? rgb(216, 60, 46) : rgb(214, 66, 118)));
    }
  });
  // its door frame, and the name over it
  const c = (mid + u1) / 2;
  for (const [a, b, y0, y1] of [[c - 1.9, c - 1.6, 0, 3.1], [c + 1.6, c + 1.9, 0, 3.1], [c - 1.9, c + 1.9, 2.8, 3.1]]) f.box('metal', a, b, y0, y1, 0, 0.5, L(rgb(196, 62, 84)));
  f.sign('cosme', c, 4.75, 0.95, 0.2);
}

/** The pale metal corner at 홍익로: a curved front with one big window over three glass shop floors, a tall stair tower with slits, a mast. */
export function metalCorner(k: Kit) {
  const ring: V2[] = [[-327.75, 272.55], [-331.75, 276.05], [-338.0, 275.65], [-347.95, 284.2], [-358.85, 273.3], [-347.65, 263.45], [-335.65, 263.45]];
  const skin = rgb(186, 188, 190), P = L(skin, 1.5, 0.9), base = 13;
  const W: V2 = [-358.85, 273.3], N: V2 = [-347.65, 263.45], E: V2 = [-335.65, 263.45], F: V2 = [-327.75, 272.55];
  // the upper front, one hollow curve from the tower round to 홍익로
  const curve = (a: V2, b: V2, c: V2, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, s = 1 - t;
    return [a[0] * s * s + 2 * b[0] * s * t + c[0] * t * t, a[1] * s * s + 2 * b[1] * s * t + c[1] * t * t];
  });
  const w1: V2 = [W[0] + (N[0] - W[0]) * 0.42, W[1] + (N[1] - W[1]) * 0.42];
  const line = [...curve([w1[0] - 0.4, w1[1] - 0.6], [N[0] + 1, N[1] - 1.6], [E[0] + 1.4, E[1] - 1.4], 10), [F[0] + 1.2, F[1] - 0.6] as V2];
  const back: V2[] = [[-331.75, 276.05], [-338.0, 275.65], [-345, 281.6]];
  const body = [...line, ...back];
  const top = 36.5;
  let s = 0;
  const total = line.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]), 0);
  for (let i = 0; i + 1 < line.length; i++) {
    const f = new Face(k, line[i + 1], line[i]), a = (s + f.len) / total, b = s / total;
    // the top edge falls a little away from the tower
    const y = (t: number) => top - 2.2 * t;
    const win = b > 0.12 && a < 0.7;
    const put = (y0: number, y1a: number, y1b: number) => k.quad('metal', f.at(0, y0), f.at(f.len, y0), f.at(f.len, y1b), f.at(0, y1a), P, [[s + f.len, y0], [s, y0], [s, y1b], [s + f.len, y1a]]);
    if (win) {
      f.rect('metal', 0, f.len, base, 18.2, 0, P, s);
      f.glass(0, f.len, 18.2, 32.2, -0.25, { nu: 1, nv: 8, col: rgb(74, 126, 138), line: 0.05, dark: false });
      put(32.2, y(a), y(b));
      f.box('metal', 0, f.len, 18.0, 18.2, -0.3, 0.06, L(shade(skin, 0.8)));
      f.box('metal', 0, f.len, 32.2, 32.4, -0.3, 0.06, L(shade(skin, 0.8)));
    } else put(base, y(a), y(b));
    s += f.len;
  }
  k.ring('metal', [line[line.length - 1], ...back, line[0]], base, top - 2.4, L(shade(skin, 0.96), 1.5, 0.9));
  k.cap('conc', body, top - 2.4, L(rgb(118, 118, 114)));
  k.cap('metal', body, base, L(shade(skin, 0.7)), true);
  // the stair tower: its street side hollow too, the top rising to the front corner
  const t0: V2 = [W[0] - 0.5, W[1] - 0.2], t1: V2 = [-348.4, 284.6], t2: V2 = [-345, 281.6];
  const tw = [...curve([w1[0] + 0.5, w1[1] + 0.4], [w1[0] - 2.4, w1[1] + 0.6], t0, 5)].reverse();
  const T = [...tw, [w1[0] + 5, w1[1] + 5.4] as V2, t2, t1];
  const hAt = (p: V2) => 43.4 - 0.34 * Math.hypot(p[0] - t0[0], p[1] - t0[1]);
  const R = outward(T);
  let q = 0;
  for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length], f = new Face(k, a, b);
    k.quad('metal', f.at(0, base - 1), f.at(f.len, base - 1), f.at(f.len, hAt(b)), f.at(0, hAt(a)), P, [[q, base - 1], [q + f.len, base - 1], [q + f.len, hAt(b)], [q, hAt(a)]]);
    // slits of glass up the side
    if (f.len > 9) for (const [u, w, y0, y1] of [[f.len * 0.2, 0.9, 16, 36], [f.len * 0.42, 0.45, 18, 35]]) {
      f.glass(u, u + w, y0, y1, 0.03, { nu: 1, nv: 8, col: rgb(58, 96, 98), dark: true });
    }
    q += f.len;
  }
  k.cap('metal', R, base - 1, L(shade(skin, 0.6)), true);
  k.cap('conc', R, 38.5, L(rgb(118, 118, 114)));
  const bf = new Face(k, [w1[0] + 1.0, w1[1] - 1.5], [w1[0] - 0.3, w1[1] - 0.35]);
  bf.glass(0, 1.2, 17, 33, 0.35, { nu: 1, nv: 7, col: rgb(40, 58, 62) });
  // three shop floors in dark glass
  for (const f of k.faces(inset(ring, 0.6))) {
    f.room(0, f.len, 0.1, 4.0, 0, 5, 3.9, 0, rgb(226, 214, 196));
    f.glass(0, f.len, 4.6, base - 0.5, 0, { nu: Math.max(1, Math.round(f.len / 1.6)), nv: 4, col: rgb(52, 66, 70), line: 0.04, dark: false, use: 2 });
    f.box('metal', 0, f.len, 4.0, 4.6, 0, 0.35, L(DARK));
    f.box('metal', 0, f.len, base - 0.5, base, 0, 0.3, L(shade(skin, 0.7)));
  }
  const nw = new Face(k, N, W), ne = new Face(k, E, N), se = new Face(k, F, E);
  ne.sign('mc', 3.2, 4.4, 1.1, 0.5);
  ne.sign('pc', 8.2, 6.2, 0.9, 0.3);
  ne.sign('song', 4.2, 14.4, 1.0, 1.4);
  se.sign('hof', 4, 7.4, 0.9, 0.3);
  se.sign('pc', 8, 10.4, 0.9, 0.3);
  nw.sign('cafe', 9.5, 4.35, 0.8, 0.5);
  new Face(k, line[11], line[8]).sign('shoes', 5.6, 32.2, 1.3, 0.5, [1, 1, 1], 0.4);
  // the outside stair at the corner: white flights between landings
  k.detail(() => {
    const f = new Face(k, N, [W[0] + 0.4, W[1] - 0.4]), e = f.len;
    for (let i = 0; i < 3; i++) {
      const y = 0.2 + i * 4.2, a = e - (i % 2 ? 6.4 : 0.8), b = e - (i % 2 ? 0.8 : 6.4);
      k.bar('metal', f.at(a, y + 0.2, 0.9), f.at(b, y + 4.2, 0.9), 0.25, 0.9, L(WHITE), [0, 1, 0]);
      f.box('metal', b - (i % 2 ? 0 : 1.0), b + (i % 2 ? 0.8 : 0), y + 4.1, y + 4.35, 0, 1.4, L(WHITE));
    }
  });
  // the mast with its crown of aerials
  const m: V2 = [W[0] + 6, W[1] + 2.5];
  k.tube('metal', m[0], m[1], 0.12, 38, 50, L(rgb(150, 152, 152)), 6);
  k.detail(() => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, x = m[0] + Math.cos(a) * 1.7, z = m[1] + Math.sin(a) * 1.7;
      k.box('metal', x, 46.6, z, 0.14, 2.2, 0.09, a, L(rgb(206, 208, 206)));
      k.bar('metal', [m[0], 46.0, m[1]], [x, 46.8, z], 0.07, 0.07, L(rgb(150, 152, 152)));
    }
  });
}

/** 홍익로6길 57: a glass box with a cut corner under a white brow; green light inside; a steel door at the corner. */
export function oliveCorner(k: Kit) {
  const ring: V2[] = [[-85.05, 77.2], [-94.65, 85.35], [-105.15, 73.1], [-94.15, 63.45], [-85.25, 72.9]];
  const H = 19.5, green = rgb(70, 196, 110), steel = rgb(150, 152, 152), fl = [0, 5.0, 9.6, 14.0, 17.6];
  for (const f of k.faces(ring)) {
    const back = f.n[0] < -0.2;
    if (back) {
      f.rect('metal', 0, f.len, 0, H, 0, L(PALE, 1.2, 2.4));
      continue;
    }
    const n = f.len < 6 ? 2 : Math.round(f.len / 1.75), cut = f.len < 6;
    f.room(0, f.len, 0.1, 4.0, 0, 6, 3.9, 0);
    f.box('metal', 0, f.len, 4.0, 5.0, 0, 0.16, L(cut ? steel : rgb(56, 54, 52)));
    for (let i = 1; i < 4; i++) {
      f.room(0, f.len, fl[i], fl[i + 1] - 1.0, 0, 6, fl[i + 1] - fl[i] - 1.0, 1, rgb(226, 236, 232));
      f.glass(0, f.len, fl[i + 1] - 1.0, fl[i + 1], 0, { nu: n, nv: 1, col: rgb(150, 178, 186), line: 0.035, use: -1 });
      // green sheets of light in some panes
      for (let j = 0; j < n; j++)
        if ((i === 3 && (j * 5 + 1) % 4 < 2) || (j === 0 && !cut) || (j === n - 1 && i < 3 && !cut)) f.rect('lamp', (f.len * (j + 0.12)) / n, (f.len * (j + (i === 3 ? 0.88 : 0.3))) / n, fl[i] + 0.1, fl[i + 1] - 1.1, 0.02, L(shade(green, 0.7)));
    }
    k.detail(() => {
      for (let j = 0; j <= n; j++) f.box('metal', (f.len * j) / n - 0.04, (f.len * j) / n + 0.04, 0.1, 17.6, 0, 0.12, L(DARK));
      for (let i = 1; i < 4; i++) for (const y of [fl[i], fl[i + 1] - 1.0]) f.box('metal', 0, f.len, y - 0.04, y + 0.04, 0, 0.12, L(DARK));
    });
    if (cut) {
      // the steel doorway
      for (const [a, b] of [[0, 0.9], [f.len - 0.9, f.len]]) f.box('metal', a, b, 0, 4.0, 0, 0.18, L(steel));
      f.sign('hongdae', f.len / 2, 3.7, 0.7, 0.22);
    } else f.sign('olive', f.len * 0.5, 4.5, 1.25, 0.22);
  }
  k.ring('metal', inset(ring, -0.12), 17.6, H, L(WHITE, 2.4, 0));
  k.cap('metal', inset(ring, -0.12), 17.6, L(WHITE), true);
  k.roof('metal', inset(ring, -0.12), H, 1.1, 0.35, L(WHITE));
  plant(k, inset(ring, 2.5), H - 1, 57);
}

/** The five-row grid of dotted glass with the lit hall at its corner. */
export function dottedBox(k: Kit) {
  const ring: V2[] = [[-150.8, -21.95], [-140.0, -34.55], [-121.55, -49.75], [-103.75, -30.75], [-132.35, -4.9], [-137.2, -7.6]];
  const H = 24.4, frit = rgb(150, 160, 154), rows = [0, 6.4, 11.0, 15.5, 20.0, H - 0.4];
  const front = new Face(k, [-132.35, -4.9], [-103.75, -30.75]);
  for (const f of k.faces(ring)) {
    const isF = f.n[0] * front.n[0] + f.n[1] * front.n[1] > 0.95 && f.len > 20, n = Math.max(1, Math.round(f.len / 4.6)), w = f.len / n;
    const street = f.n[0] * front.n[0] + f.n[1] * front.n[1] > -0.3;
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < n; j++) {
        const hall = isF && i === 0 && j >= n - 4;
        const wide = isF && j >= n - 3 && i > 0;
        if (hall) continue;
        if (!street) f.rect('metal', j * w, (j + 1) * w, rows[i], rows[i + 1], 0, L(rgb(168, 170, 168), 1.5, 0));
        else f.glass(j * w, (j + 1) * w, rows[i], rows[i + 1], 0, wide ? { nu: 1, nv: 1, col: rgb(124, 142, 150), line: 0.05, dark: false, use: 2 } : { nu: 1, nv: 1, col: shade(frit, 0.92 + ((i * 3 + j * 5) % 4) * 0.05), line: 0.05, dark: false, use: 4 });
      }
    k.detail(() => {
      for (let j = 0; j <= n; j++) if (!(isF && j > n - 4 && j < n)) f.box('metal', j * w - 0.06, j * w + 0.06, 0, H - 0.4, 0, 0.16, L(rgb(178, 182, 180)));
      for (let i = 1; i < 5; i++) f.box('metal', 0, f.len, rows[i] - 0.06, rows[i] + 0.06, 0, 0.16, L(rgb(178, 182, 180)));
    });
    if (isF) {
      const a = (n - 4) * w, b = (n - 2) * w;
      f.room(a, b, 0.1, 6.3, -0.1, 9, 6.2, 2, rgb(250, 226, 170));
      // the white portal at the corner, the entrance set back in it
      f.box('metal', b, f.len, 5.9, 6.4, -2.6, 0.12, L(WHITE));
      f.box('metal', b - 0.25, b, 0, 6.4, -2.6, 0.12, L(WHITE));
      f.box('metal', f.len - 0.9, f.len, 0, 6.4, -2.6, 0.12, L(WHITE));
      f.room(b, f.len - 0.9, 0.1, 5.9, -2.5, 5, 5.8, 1, rgb(240, 236, 226));
      f.rect('lamp', b + 0.3, b + 2.1, 0.5, 4.2, -2.42, L(rgb(30, 34, 38)));
      f.sign('ad_phone', b + 1.2, 2.4, 3.2, -2.36, [1, 1, 1], 0.7);
      f.sign('simsong', f.len - w * 1.35, rows[4] + 2.3, 2.1, 0.3);
      f.sign('ad_phone', f.len - w * 1.7, (rows[1] + rows[4]) / 2, 10.5, 0.14, [1, 1, 1], 0.25);
    }
  }
  k.ring('metal', inset(ring, -0.1), H - 0.4, H + 0.3, L(rgb(204, 206, 204), 4.6, 0));
  k.roof('metal', inset(ring, -0.1), H + 0.3, 1.0, 0.35, L(rgb(204, 206, 204)));
  plant(k, inset(ring, 6), H - 0.6, 165);
}

/** The blue glass tower beside it: a pale strip up its south-west side with a screen, a hollow hood on top, an open frame round the roof. */
export function hoodTower(k: Kit) {
  const ring: V2[] = [[-101.55, -66.8], [-94.6, -60.7], [-87.35, -59.0], [-79.35, -53.4], [-101.2, -33.45], [-107.55, -40.4], [-110.8, -45.35], [-117.3, -52.45]];
  const H = 61, blue = rgb(66, 100, 138), pale = L(rgb(204, 204, 200), 1.6, 1.2), fh = 3.4, base = 7.2;
  const sw = new Face(k, [-117.3, -52.45], [-101.2, -33.45]);
  for (const f of k.faces(ring)) {
    const toSw = f.n[0] * sw.n[0] + f.n[1] * sw.n[1] > 0.8, se = f.n[0] > 0 && f.n[1] > 0 && f.len > 20;
    f.room(0, f.len, 0.1, 4.4, 0, 5.5, 4.3, 0);
    f.box('metal', 0, f.len, 4.4, base, 0, 0.25, L(rgb(64, 66, 70), 1.4, 0));
    if (se) banded(f, 0, f.len, base, 16, fh, 0.6, blue, L(rgb(112, 132, 152)), { pane: 1.3, out: 0.06 });
    else if (toSw) {
      f.glass(0, f.len, base, base + 16 * fh, 0, { nu: Math.max(1, Math.round(f.len / 1.4)), nv: 32, col: shade(blue, 0.8), line: 0.03, dark: false });
    } else f.rect('metal', 0, f.len, base, base + 16 * fh, 0, pale);
    f.rect('metal', 0, f.len, base + 16 * fh, H + 1.2, 0, pale);
  }
  k.roof('metal', ring, H + 1.2, 1.1, 0.35, pale);
  // the strip: stone from the screen up to the hood
  const a = sw.len * 0.5, b = sw.len * 0.88;
  sw.box('stone', a, b, base, H + 3, -1.5, 1.4, L(rgb(214, 212, 204), 1.5, 1.0), true);
  // balconies cut in its edge
  k.detail(() => {
    for (let i = 0; i < 9; i++) sw.box('metal', b - 2.6, b - 0.4, 9.4 + i * fh * 0.62, 10.9 + i * fh * 0.62, 1.4, 1.46, L(rgb(52, 60, 68)));
  });
  sw.box('metal', a - 0.3, b - 0.1, 31, 53.4, 1.0, 1.9, L(BLACK), true);
  sw.sign('ad_tour', (a + b) / 2 - 0.2, 42.2, 21, 1.95, [1, 1, 1], 0.9);
  // the hood: a slab dished like a saddle over the strip
  const N = 10, u0 = a - 2.4, u1 = b + 2.4, hy = (t: number) => H + 6.4 - 2.6 * Math.sin(Math.PI * t);
  for (let i = 0; i < N; i++) {
    const t = i / N, s = (i + 1) / N, p = u0 + (u1 - u0) * t, q = u0 + (u1 - u0) * s, y = hy(t), z = hy(s), W2 = L(rgb(220, 221, 218));
    k.quad('metal', sw.at(p, y - 0.5, 2.2), sw.at(q, z - 0.5, 2.2), sw.at(q, z, 2.2), sw.at(p, y, 2.2), W2);
    k.quad('metal', sw.at(p, y, 2.2), sw.at(q, z, 2.2), sw.at(q, z, -5), sw.at(p, y, -5), W2);
    k.quad('metal', sw.at(p, y - 0.5, -5), sw.at(q, z - 0.5, -5), sw.at(q, z - 0.5, 2.2), sw.at(p, y - 0.5, 2.2), L(rgb(170, 172, 170)));
    k.quad('metal', sw.at(q, z - 0.5, -5), sw.at(p, y - 0.5, -5), sw.at(p, y, -5), sw.at(q, z, -5), W2);
  }
  for (const u of [a + 0.8, b - 0.8]) k.bar('metal', sw.at(u, H + 1, 0.4), sw.at(u, H + 5, 0.4), 0.5, 0.5, L(rgb(206, 207, 204)));
  // the open frame on the other sides
  k.detail(() => {
    for (const f of k.faces(inset(ring, 0.4))) {
      if (f.len < 6) continue;
      const n = Math.round(f.len / 2.2);
      for (let i = 0; i <= n; i++) k.bar('metal', f.at((f.len * i) / n, H + 1), f.at((f.len * i) / n, H + 4.5), 0.14, 0.14, L(rgb(188, 190, 190)));
      for (const y of [H + 2.8, H + 4.5]) k.bar('metal', f.at(0, y), f.at(f.len, y), 0.16, 0.16, L(rgb(188, 190, 190)));
    }
  });
  k.faces(ring).filter((f) => f.len > 20).forEach((f) => {
    if (f.n[1] > 0) f.sign('merc', f.len * 0.5, 5.8, 1.2, 0.32);
  });
}

/** Dark glass bowed between stone piers with square punched windows; a bank, a coffee shop, doctors' names at its foot. */
export function pierTower(k: Kit) {
  const ring: V2[] = [[-161.5, -7.45], [-146.25, 8.65], [-165.65, 26.85], [-184.1, 7.4], [-174.0, -2.1]];
  const H = 66, st = rgb(172, 164, 152), S = L(st, 1.1, 0.8), fh = 3.9, base = 12.4, glass = rgb(48, 74, 92);
  for (const f of k.faces(ring)) {
    const street = f.n[0] > 0 || f.n[1] > 0.4, w = Math.min(5, f.len * 0.24), n = Math.round((H - base) / fh);
    for (const [a, b] of [[0, w], [f.len - w, f.len]]) {
      const holes = Array.from({ length: n }, (_, i) => ({ u0: a + w * 0.24, u1: b - w * 0.24, y0: base + i * fh + 1.0, y1: base + i * fh + 3.3 }));
      const low = [0, 1].map((i) => ({ u0: a + w * 0.3, u1: b - w * 0.3, y0: 5.4 + i * 3.4, y1: 7.5 + i * 3.4 }));
      f.wall('stone', a, b, 0, H, [...holes, ...low], S);
      for (const h of [...holes, ...low]) {
        f.reveal('stone', h, 0.55, L(shade(st, 0.85)));
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.55, { nu: 2, nv: 1, col: rgb(42, 56, 66) });
      }
    }
    // the bowed middle
    const a = w, b = f.len - w, N = street ? 6 : 1, bow = street ? 1.1 : 0;
    const q = Array.from({ length: N + 1 }, (_, i) => f.xz(a + ((b - a) * i) / N, -0.3 + Math.sin((Math.PI * i) / N) * bow));
    for (let i = 0; i < N; i++) {
      const g = new Face(k, q[i], q[i + 1]);
      g.glass(0, g.len, base, H - 2, 0, { nu: Math.max(1, Math.round(g.len / 1.4)), nv: n * 2, col: glass, line: 0.03 });
      g.rect('metal', 0, g.len, H - 2, H, 0, L(rgb(120, 122, 120)));
      g.glass(0, g.len, 5.2, base - 0.6, 0, { nu: Math.max(1, Math.round(g.len / 1.5)), nv: 3, col: rgb(56, 78, 92), line: 0.03, use: 2 });
      g.rect('metal', 0, g.len, base - 0.6, base, 0.05, L(rgb(96, 98, 98)));
    }
    k.cap('stone', q, H, S);
    // ground floor: pale tiles over a wide window, a warm line of light under them
    f.room(w, f.len - w, 0.8, 3.6, 0.1, 6, 3.4, 0, rgb(196, 176, 150));
    f.rect('conc', w, f.len - w, 0, 0.8, 0.1, L(rgb(150, 148, 152)));
    f.box('conc', 0, f.len, 3.6, 5.2, -0.2, 0.7, L(rgb(200, 198, 192), 0.6, 0.16));
    if (street) f.box('lamp', 0.2, f.len - 0.2, 3.52, 3.6, 0.5, 0.66, L(rgb(240, 190, 110)));
  }
  k.roof('stone', ring, H, 1.2, 0.5, S);
  plant(k, inset(ring, 6), H - 1.2, 165);
  const f = new Face(k, [-165.65, 26.85], [-146.25, 8.65]);
  f.sign('cafe', f.len * 0.36, 4.45, 1.0, 0.76);
  f.box('metal', 5.5, f.len - 5.5, 5.5, 6.9, 0.7, 1.0, L(rgb(30, 132, 116)));
  f.sign('hana', f.len * 0.5, 6.2, 1.15, 1.04);
  f.sign('dental', f.len * 0.42, 8.0, 0.95, 1.2);
  f.sign('oriental', f.len * 0.72, 8.0, 0.95, 1.2);
  f.sign('skin', f.len * 0.42, 9.8, 0.95, 1.2);
  f.sign('eye', f.len * 0.7, 9.8, 0.95, 1.2);
  // red doors
  for (const u of [f.len * 0.72, f.len * 0.72 + 1.1]) k.detail(() => f.frame({ u0: u, u1: u + 1.0, y0: 0.4, y1: 3.0 }, 0.12, 0.22, 0.08, L(rgb(188, 36, 40))));
}

/** The white-panelled cinema and mall: few small windows on its south-west side, a tall glass front cut on the slant, open frames on the roof. */
export function cinemaMall(k: Kit) {
  const ring: V2[] = [[-14.75, -2.05], [-7.95, 4.45], [-46.45, 41.15], [-76.25, 8.65], [-38.7, -27.85]];
  const H = 56.4, white = L(rgb(214, 216, 216), 1.8, 1.1), glass = rgb(64, 78, 92);
  const front = new Face(k, [-38.7, -27.85], [-76.25, 8.65]), sw = new Face(k, [-76.25, 8.65], [-46.45, 41.15]);
  const same = (f: Face, g: Face) => f.n[0] * g.n[0] + f.n[1] * g.n[1] > 0.98;
  for (const f of k.faces(ring)) {
    if (same(f, front)) {
      f.room(0, f.len, 0.1, 5.2, 0, 7, 5.1, 0);
      f.box('metal', 0, f.len, 5.2, 6.4, 0, 0.5, L(rgb(196, 198, 198), 1.8, 0));
      // dark glass in white frames, floor by floor
      for (let i = 0; i < 10; i++) {
        const y = 6.4 + i * 4.6, n = 8, w = f.len / n;
        for (let j = 0; j < n; j++) {
          f.glass(j * w + 0.35, (j + 1) * w - 0.35, y + 0.7, y + 4.6, -0.3, { nu: 3, nv: 2, col: glass, line: 0.03 });
          f.box('metal', j * w - 0.35, j * w + 0.35, y, y + 4.6, -0.3, 0.1, white);
        }
        f.box('metal', 0, f.len, y, y + 0.7, -0.3, 0.1, white);
      }
      f.box('metal', 0, f.len, 52.4, H, -0.3, 0.1, white);
      f.sign('latte', f.len * 0.3, 54.4, 2.0, 0.2);
    } else if (same(f, sw)) {
      const holes = [];
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (!(i > 4 && j > 2)) holes.push({ u0: f.len * 0.42 + j * 6.2, u1: f.len * 0.42 + j * 6.2 + 1.9, y0: 17 + i * 6.0, y1: 19.2 + i * 6.0 });
      holes.push({ u0: 5.4, u1: 10.4, y0: 48, y1: 52.4 });
      f.wall('metal', 0, f.len, 0, H, holes, white);
      for (const h of holes) {
        f.reveal('metal', h, 0.35, L(rgb(170, 172, 172)));
        if (h.u1 - h.u0 > 3) f.rect('metal', h.u0, h.u1, h.y0, h.y1, -0.3, L(rgb(90, 94, 98), 0.2, 0));
        else f.glass(h.u0, h.u1, h.y0, h.y1, -0.35, { nu: 2, nv: 1, col: rgb(44, 52, 60) });
      }
      // the slanting edge of glass where it meets the front
      const G = (u: number, y: number): V3 => f.at(u, y, 0.06);
      const l: Look = { col: rgb(96, 108, 118), aux: [-0.03, 0.03, 0] };
      k.quad('glass', G(0, 5), G(4.6, 5), G(2.2, H - 4), G(0, H - 4), l, [[0, 0], [2, 0], [1, 24], [0, 24]]);
      f.sign('latte', f.len * 0.36, 50.6, 3.2, 0.1);
      // panel posts standing over the parapet
      for (const [a, b, h] of [[0.52, 0.55, 3], [0.66, 0.69, 3.4], [0.8, 0.83, 3], [0.94, 0.98, 3.6]]) f.box('metal', f.len * a, f.len * b, H - 4, H + h, -0.4, 0.12, white, true);
    } else f.rect('metal', 0, f.len, 0, H, 0, white);
  }
  k.roof('metal', ring, H, 1.4, 0.5, white);
  k.detail(() => {
    for (let i = 0; i < 5; i++) {
      const u = sw.len * (0.55 + i * 0.1);
      k.bar('metal', sw.at(u, H - 1, -2.5), sw.at(u, H + 3, -2.5), 0.2, 0.2, white);
      k.bar('metal', sw.at(u, H + 3, -2.5), sw.at(u, H + 3, -0.4), 0.2, 0.2, white);
    }
  });
  plant(k, inset(ring, 8), H - 1.4, 176);
}

/** Pale stone in a deep square grid of windows beside it. */
export function squareGrid(k: Kit) {
  const ring: V2[] = [[-97.0, 32.9], [-76.15, 13.45], [-65.4, 24.95], [-86.25, 44.35]];
  const H = 27, st = rgb(176, 178, 176), S = L(st, 1.2, 1.2), base = 5;
  for (const f of k.faces(ring)) {
    const n = Math.max(2, Math.round(f.len / 3.5)), w = f.len / n, holes = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) holes.push({ u0: j * w + 0.5, u1: (j + 1) * w - 0.5, y0: base + 0.8 + i * 3.5, y1: base + 3.3 + i * 3.5 });
    f.wall('stone', 0, f.len, base, H, holes, S);
    for (const h of holes) {
      f.reveal('stone', h, 0.6, L(shade(st, 0.88)));
      f.glass(h.u0, h.u1, h.y0, h.y1, -0.6, { nu: 2, nv: 1, col: rgb(50, 60, 68), line: 0.04 });
    }
    f.room(0, f.len, 0.1, 4.2, -0.1, 5.2, 4.1, 0);
    f.box('metal', 0, f.len, 4.2, base, -0.1, 0.3, L(DARK));
    for (let j = 0; j <= n; j += 2) f.box('stone', Math.max(0, j * w - 0.35), Math.min(f.len, j * w + 0.35), 0, base, -0.1, 0.12, S);
  }
  k.roof('stone', ring, H, 1.1, 0.4, S);
  plant(k, inset(ring, 4), H - 1, 170);
}
