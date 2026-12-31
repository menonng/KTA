// 신촌·충정로: the green apartment house of 1937 on 충정로, five storeys of rough render over a row of shops.
import { Face, outward, rgb, rng, shade, type Hole, type Kit, type RGB, type V2, type V3 } from '../../kit';
import { fitOut, type Trade } from '../../trades';
import { blade, cooler, DARK, G, L, lightbox, PALE } from './parts';

const near = (f: Face, a: V2, b: V2) => [a, b].every((p) => [f.a, f.b].some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3));

/**
 * Its street front has nine columns of small windows cut in green render, unevenly spaced; the blunt corner beyond it long bands of
 * steel casements between thin concrete ledges. A narrow court inside with grey galleries. Shops half a metre up behind steps.
 */
export function greenHouse(k: Kit) {
  const m: V2[] = [[3419.7, -484.4], [3423, -470.7], [3422.65, -470.55], [3423.25, -467.2], [3419.95, -466.35], [3421, -461.55], [3419, -460.95], [3419.45, -458.3], [3403.95, -454.25], [3403.35, -456.5], [3397.4, -455.05], [3394.65, -464.75], [3408.3, -491.65]];
  const ring = outward(m), H = 18.6, F = 3.53, green = rgb(100, 116, 66), R = rng(1937), W = L(green), IN = L(rgb(72, 82, 52)), grey = L(rgb(150, 150, 144)), pale = rgb(206, 206, 200);
  const court: V2[] = [[3411.5, -478.5], [3416.6, -474.9], [3414.8, -464.2], [3404.6, -466.8], [3403.6, -469.2]];

  /** A window of two sliding lights, its frame white or dark as each household put it in. */
  const window2 = (f: Face, u: number, y: number, w: number, h: number, i: number) => {
    const o: Hole = { u0: u - w / 2, u1: u + w / 2, y0: y - h / 2, y1: y + h / 2 }, q = R(), fr = L(q < 0.55 ? rgb(214, 214, 210) : rgb(62, 56, 52));
    f.reveal('conc', o, 0.16, IN);
    f.glass(o.u0, o.u1, o.y0, o.y1, -0.14, { nu: 2, nv: 1, col: q < 0.3 ? rgb(70, 104, 106) : rgb(66, 70, 72), line: 0.03, dark: q >= 0.55, use: 1 });
    k.detail(() => {
      f.frame(o, -0.14, 0.055, 0.05, fr, { u: [u + (i % 2 ? 0.02 : -0.02)] });
      if (q > 0.6 && q < 0.75) for (let b = 1; b < 5; b++) f.box('metal', o.u0, o.u1, o.y0 + b * 0.11, o.y0 + b * 0.11 + 0.02, 0.02, 0.04, L(rgb(176, 178, 178)));
      f.box('conc', o.u0 - 0.06, o.u1 + 0.06, o.y0 - 0.07, o.y0, -0.1, 0.05, IN);
      // what has run down the wall from the sill
      for (let s = 0; s < 3; s++) { const c = o.u0 + R() * w, l = 0.3 + R() * 1.3; f.rect('conc', c - 0.015 - R() * 0.03, c + 0.02, o.y0 - 0.07 - l, o.y0 - 0.07, 0.008, L(shade(green, 0.72 + R() * 0.12))); }
    });
    return o;
  };
  /** Old render: paler and darker coats, runs from the parapet, cracks filled with white. */
  const weather = (f: Face, y0: number, white: boolean) => k.detail(() => {
    for (let i = 0; i < f.len / 0.5; i++) { const u = R() * f.len, l = 0.2 + R() * 0.8, w = 0.02 + R() * 0.07; f.rect('conc', Math.max(0, u - w), Math.min(f.len, u + w), H - 0.25 - l, H - 0.25, 0.006, L(shade(green, 0.68 + R() * 0.22))); }
    for (let i = 0; i < f.len / 2.2; i++) { const u = R() * (f.len - 1.2), y = y0 + R() * (H - y0 - 2); f.wire('conc', Array.from({ length: 5 }, (_, j) => [u + j * 0.3, y + (R() - 0.5) * 0.35, 0.006] as V3), 0.02, L(shade(green, 0.5))); }
    if (white) for (const [u, y, s] of [[2.3, 14.7, 1], [2.4, 17.6, 1], [13.7, 11.2, 1.2], [14.6, 15.6, 0.7]]) for (let j = 0; j < 9; j++) {
      const a = u + (R() - 0.5) * 2.6 * s, b = y + (R() - 0.5) * 1.7;
      f.wire('conc', j % 2 ? [[a, b, 0.012], [a + 0.1, b + 0.7, 0.012]] : [[a - 0.4, b, 0.012], [a + 0.5, b + 0.06, 0.012]], 0.045, L(pale));
    }
  });
  const crown = (f: Face) => f.box('conc', -0.05, f.len + 0.05, H - 0.32, H, -0.1, 0.09, L(shade(green, 0.72)));

  for (const f of k.faces(ring)) {
    if (near(f, m[11], m[12])) front(f);
    else if (near(f, m[10], m[11])) corner(f);
    else {
      // the back and the yard side: fewer windows, greyer render, an iron stair and gas pipes
      const n = Math.floor(f.len / 3.1), holes: Hole[] = [];
      for (let i = 0; i < n; i++) for (let s = 0; s < 5; s++) if (R() > 0.12) holes.push(window2(f, ((i + 0.5) * f.len) / n, 2.3 + s * F, 1.35, 1.2, i + s));
      f.wall('conc', 0, f.len, 0, H, holes, W);
      crown(f);
      if (f.len > 3) weather(f, 1, false);
      if (f.len > 6) k.detail(() => {
        for (let i = 0; i < 3; i++) cooler(f, 1.2 + i * 2.4, 1.1 + i * F, 0.05);
        f.wire('metal', [[f.len - 0.4, 0.3, 0.07], [f.len - 0.4, H - 1, 0.07]], 0.06, L(rgb(196, 188, 150)));
      });
    }
  }
  // roof: parapet, court, sheds the tenants put up, tanks
  const i = ring.map((p) => p);
  k.cap('conc', i, H - 0.9, L(rgb(118, 122, 110)), false, [court]);
  for (const f of k.faces(ring)) { f.rect('conc', 0, f.len, H - 0.9, H, -0.25, L(shade(green, 0.7))); f.box('conc', 0, f.len, H - 0.9, H, -0.25, -0.02, L(shade(green, 0.8)), true); }
  const c = [...outward(court)].reverse();
  c.forEach((p, j) => {
    const f = new Face(k, p, c[(j + 1) % c.length]);
    f.rect('conc', 0, f.len, 0, H - 0.4, 0, grey);
    for (let s = 1; s < 5; s++) {
      // the galleries: a dark slot over a parapet on each floor
      f.box('conc', 0.3, f.len - 0.3, s * F + 1.1, s * F + 2.6, 0, 0.02, L(rgb(44, 44, 42)));
      k.detail(() => f.box('metal', 0.5, f.len * 0.5, s * F + 2.5, s * F + 2.58, 0.02, 0.6, L(rgb(168, 150, 128))));
    }
    f.box('conc', 0, f.len, H - 0.9, H - 0.4, -0.2, 0, grey, true);
  });
  k.cap('conc', court, 0.05, L(rgb(86, 86, 82)));
  k.box('conc', 3416.5, H - 0.9, -462.5, 2.2, 2.5, 1.8, 0.27, L(rgb(150, 150, 142)));
  k.detail(() => {
    for (const [x, z] of [[3399.5, -460], [3401.6, -459.4], [3409.5, -484]] as V2[]) k.tube('metal', x, z, 0.75, H - 0.6, H + 1, L(rgb(64, 110, 156)), 12);
    k.tube('brick', 3418.4, -478, 0.55, H - 0.9, H + 2.6, L(rgb(120, 72, 58)), 10);
    for (let j = 0; j < 14; j++) k.box('conc', 3399 + R() * 4, H - 0.88, -468 + R() * 6, 0.35, 0.3, 0.2, R() * 3, L([rgb(150, 84, 62), rgb(206, 204, 198), rgb(60, 118, 150)][j % 3]));
  });

  /** The blunt corner: four bands of casements, a ledge over and under each. */
  function corner(f: Face) {
    const w = f.len, holes: Hole[] = [];
    f.rect('conc', 0, w, 0, 0.6, 0.02, L(rgb(120, 118, 110)));
    for (let s = 1; s < 5; s++) {
      const top = s === 4, y0 = 1.62 + s * F, y1 = y0 + (top ? 1.35 : 1.5), n = 4, a = 0.55, b = w - 0.5, d = (b - a) / n;
      for (let i = 0; i < n; i++) {
        const o: Hole = top ? { u0: a + (i + 0.5) * d - 0.55, u1: a + (i + 0.5) * d + 0.55, y0, y1 } : { u0: a + i * d + 0.09, u1: a + (i + 1) * d - 0.09, y0, y1 };
        holes.push(o);
        f.reveal('conc', o, 0.2, IN);
        // (the two lower rows still have the steel casements of small panes)
        const old = s < 3;
        f.glass(o.u0, o.u1, o.y0, o.y1, -0.17, { nu: old ? 4 : 2, nv: old ? 4 : 1, col: old ? rgb(58, 62, 62) : rgb(84, 92, 94), line: old ? 0.022 : 0.03, dark: old, use: 1 });
        k.detail(() => {
          f.frame(o, -0.17, 0.05, 0.05, L(old ? rgb(92, 84, 70) : rgb(212, 212, 208)), { u: [(o.u0 + o.u1) / 2] });
          if (!old && R() < 0.5) f.box('metal', o.u0, o.u1, o.y1 - 0.5, o.y1, -0.1, 0.03, L(rgb(206, 208, 206)));
        });
      }
      for (const y of [y0 - 0.22, ...(top ? [] : [y1 + 0.06])]) f.box('conc', 0.2, w - 0.1, y, y + 0.14, -0.1, 0.32, L(rgb(92, 96, 70)));
      k.detail(() => { for (let i = 0; i < 6; i++) { const u = 0.4 + R() * (w - 1), l = 0.3 + R() * 0.7; f.rect('conc', u, u + 0.1 + R() * 0.3, y0 - 0.22 - l, y0 - 0.22, 0.008, L(shade(green, 0.55))); } });
    }
    const door: Hole = { u0: 5.5, u1: 6.7, y0: 0.1, y1: 2.3 };
    holes.push(door);
    f.reveal('conc', door, 0.2, IN);
    f.rect('metal', door.u0, door.u1, door.y0, door.y1, -0.18, L(rgb(84, 92, 88)));
    f.wall('conc', 0, w, 0, H, holes, W);
    f.box('metal', 0.6, 4.6, 2.6, 2.7, 0, 1.0, L(rgb(104, 68, 54)));
    crown(f);
    weather(f, 4, false);
    k.detail(() => {
      cooler(f, 2.4, 1.62 + 4 * F - 0.08, 0.1);
      cooler(f, 8.2, 0.05, 0.05, true);
      for (let i = 0; i < 9; i++) f.wire('metal', [[-0.1, 5.2 + i * 0.3, 0.2], [w + 0.1, 4.4 + i * 0.4, 0.4]], 0.018, L(DARK));
    });
  }

  function front(f: Face) {
    // measured from its left end, seen from across the street
    const at = [2.37, 5.95, 10.74, 13.7, 16.8, 19.65, 22.4, 25.1, 28.1], w = f.len, base = 0.55, holes: Hole[] = [];
    for (let s = 1; s < 5; s++) at.forEach((u, i) => (i < 8 || s === 4) && holes.push(window2(f, u, 5.9 + (s - 1) * F, 1.52, 1.4, i + s)));
    for (let s = 0; s < 4; s++) f.wall('conc', 0, w, s ? +(4.55 + s * F).toFixed(2) : 4.25, s === 3 ? H : +(4.55 + (s + 1) * F).toFixed(2), holes, L(shade(green, [1.07, 1.02, 0.97, 0.9][s])));
    crown(f);
    weather(f, 5, true);
    interface Shop { u0: number; u1: number; board: RGB; ink: RGB; id: string; sub?: string; trade: Trade; awning?: RGB; h?: number }
    const shops: Shop[] = [
      { u0: 0.05, u1: 4.3, board: rgb(206, 206, 200), ink: rgb(40, 104, 70), id: 'sc_gg', trade: 'market', awning: rgb(30, 78, 58) },
      { u0: 4.35, u1: 9.5, board: rgb(142, 46, 66), ink: rgb(240, 236, 230), id: 'sc_paper', sub: 'sc_paper2', trade: 'books' },
      { u0: 9.6, u1: 15.2, board: rgb(176, 82, 46), ink: rgb(246, 240, 226), id: 'sc_gimbap', trade: 'cafe', awning: rgb(172, 104, 70) },
      { u0: 15.3, u1: 16.95, board: rgb(62, 92, 120), ink: rgb(236, 236, 230), id: 'sc_photo', trade: 'office' },
      { u0: 17.0, u1: 20.9, board: rgb(196, 180, 86), ink: rgb(36, 56, 110), id: 'sc_land', trade: 'office', awning: rgb(44, 96, 78) },
    ];
    f.rect('conc', 0, w, 0, base, -0.02, L(rgb(140, 136, 126), 0, 0.28));
    for (const s of shops) {
      const u0 = s.u0 + 0.12, u1 = s.u1 - 0.12;
      for (const u of [s.u0, s.u1 - 0.12]) f.box('stone', u, u + 0.12, base, 3.3, -0.4, 0.02, L(rgb(134, 128, 118)));
      fitOut(k, f, u0, u1, base, 3.1, -0.35, [s.trade], Math.round(s.u0));
      const n = Math.max(2, Math.round((u1 - u0) / 1.05));
      f.frame({ u0, u1, y0: base, y1: 3.1 }, -0.35, 0.06, 0.07, L(rgb(154, 156, 156)), { u: Array.from({ length: n - 1 }, (_, i) => u0 + ((i + 1) * (u1 - u0)) / n), y: [2.55] });
      f.rect('conc', s.u0, s.u1, 3.1, 4.3, -0.2, L(rgb(110, 106, 98)));
      f.box('metal', s.u0, s.u1, 3.05, 3.2, -0.4, 0, L(rgb(90, 90, 88)));
      lightbox(f, s.u0 + 0.02, s.u1 - 0.02, 3.2, 4.3, 0, 0.16, s.board, { day: 0.05, night: 0.5 });
      if (s.id === 'sc_gg') for (const [y, c] of [[3.95, rgb(178, 92, 56)], [3.32, rgb(146, 54, 50)]] as [number, RGB][]) for (const [a, b] of [[0.06, 1.35], [2.95, 4.2]]) f.rect('face', s.u0 + a, s.u0 + b, y, y + 0.26, 0.172, G(c, 0.05, 0.5));
      f.letters(s.id as never, (s.u0 + s.u1) / 2, s.sub ? 3.72 : 3.5, s.sub ? 0.42 : 0.55, { col: s.ink, d: 0.17, t: 0.03, day: 0.06, night: 0.7, ...(s.u1 - s.u0 < 2 ? { fit: 1.35 } : {}) });
      if (s.sub) f.rect('face', s.u0 + 0.05, s.u1 - 0.05, 3.23, 3.55, 0.17, G(rgb(214, 210, 198), 0.05, 0.4)), f.letters(s.sub as never, (s.u0 + s.u1) / 2, 3.3, 0.2, { col: rgb(120, 40, 56), d: 0.171, t: 0.01, day: 0.05, night: 0.4 });
      if (s.awning) awning(f, s.u0 + 0.05, s.u1 - 0.05, 3.15, s.awning, s.id === 'sc_gimbap');
      k.detail(() => { for (let i = 0; i < 3; i++) if (R() < 0.7) f.rect('conc', u0 + 0.2 + R() * (u1 - u0 - 0.9), u0 + 0.7 + R() * (u1 - u0 - 0.9), 1.5, 2.1, -0.33, L([rgb(226, 224, 214), rgb(206, 178, 70), rgb(170, 52, 48)][i])); });
    }
    // goods before the paper shop, crates at the store, the red menu sheets of the kitchen
    k.detail(() => {
      for (let i = 0; i < 9; i++) { const p = f.xz(4.8 + i * 0.17, -0.1); k.tube('conc', p[0], p[1], 0.075, base, base + 1.5 + R() * 0.3, L([rgb(200, 170, 120), rgb(214, 206, 190), rgb(160, 120, 84)][i % 3]), 7); }
      for (let i = 0; i < 6; i++) f.box('conc', 0.3 + (i % 3) * 0.52, 0.76 + (i % 3) * 0.52, base + Math.floor(i / 3) * 0.32, base + 0.3 + Math.floor(i / 3) * 0.32, -0.28, 0.06, L(rgb(36, 84, 58)));
      for (const u of [10.4, 12.9]) { f.rect('conc', u, u + 1.7, base + 0.05, 1.5, -0.27, L(rgb(140, 50, 44))); for (let j = 0; j < 12; j++) f.rect('conc', u + 0.1 + (j % 4) * 0.4, u + 0.4 + (j % 4) * 0.4, base + 0.15 + Math.floor(j / 4) * 0.27, base + 0.3 + Math.floor(j / 4) * 0.27, -0.265, L(rgb(224, 196, 170))); }
    });
    // the way in to the flats, an old white shop, the grill house in slate boards on the corner
    entrance(f, 21.0, 24.2);
    whiteShop(f, 24.25, 26.8);
    grill(f, 26.85, w);
    // steps up from the pavement: tiled before the store, worn concrete along the rest
    for (let i = 0; i < 3; i++) { f.box('stone', 0, 4.9, 0, base - i * 0.18, 0, 0.32 + i * 0.32, L(rgb(178, 166, 156), 0.6, 0)); f.box('conc', 4.9, 21, 0, base - i * 0.18, 0, 0.3 + i * 0.3, L(rgb(126, 122, 114))); }
    // blades between the windows
    blade(k, f, 4.15, 4.6, 8.2, 0.15, 0.62, rgb(222, 218, 210), (s) => { s.letters('sc_paper' as never, s.len / 2, 7.6, 0.42, { col: rgb(166, 40, 58), d: 0.01, t: 0.01, down: 1.25, day: 0.05, night: 0.6 }); });
    blade(k, f, 18.25, 4.7, 7.2, 0.15, 0.6, rgb(44, 50, 100), (s) => { s.letters('sc_land3' as never, s.len / 2, 6.6, 0.42, { col: rgb(236, 236, 230), d: 0.01, t: 0.01, down: 1.25, day: 0.05, night: 0.6 }); });
    k.detail(() => {
      cooler(f, 7.6, 4.6, 0.05);
      f.wire('metal', [[8.4, 4.4, 0.05], [8.6, 9, 0.05], [8.2, 14, 0.05], [8.3, H, 0.05]], 0.03, L(DARK));
      f.wire('metal', [[w - 1.3, 4.4, 0.05], [w - 1.3, H - 1, 0.05]], 0.09, L(rgb(90, 100, 60)));
      f.wire('metal', [[0, 9.6, 0.1], [9, 9.2, 0.12], [20, 9.5, 0.12], [w, 9.1, 0.1]], 0.02, L(DARK));
    });
  }
  function awning(f: Face, u0: number, u1: number, y: number, col: RGB, stripes: boolean) {
    const n = stripes ? 24 : 1, w = (u1 - u0) / n;
    for (let i = 0; i < n; i++) {
      const c = L(stripes && i % 2 ? rgb(214, 200, 180) : col), a = u0 + i * w, b = a + w;
      k.quad('conc', f.at(a, y - 0.32, 0.9), f.at(b, y - 0.32, 0.9), f.at(b, y, 0.16), f.at(a, y, 0.16), c);
      k.quad('conc', f.at(b, y - 0.32, 0.9), f.at(a, y - 0.32, 0.9), f.at(a, y, 0.16), f.at(b, y, 0.16), L(shade(col, 0.4)));
      f.box('conc', a, b, y - 0.52, y - 0.32, 0.89, 0.91, c, true);
    }
  }
  function entrance(f: Face, a: number, b: number) {
    const S = L(rgb(170, 164, 152)), c = (a + b) / 2 + 0.2;
    f.box('stone', a, c - 0.95, 0, 3.2, -0.3, 0.05, S);
    f.box('stone', c + 0.95, b, 0, 3.2, -0.3, 0.05, S);
    f.box('brick', a, b, 3.2, 4.0, -0.3, 0.14, L(rgb(104, 72, 60)));
    f.rect('conc', a, b, 4.0, 4.3, 0, L(rgb(110, 90, 76)));
    f.box('conc', c - 0.95, c + 0.95, 2.72, 3.2, -0.3, -0.05, L(rgb(206, 204, 194)));
    f.letters('sc_apt' as never, c, 2.82, 0.27, { col: rgb(40, 40, 38), d: -0.045, t: 0.01, day: 0, night: 0.15 });
    f.glass(c - 0.95, c + 0.95, 1.0, 2.72, -0.28, { nu: 2, nv: 1, col: rgb(54, 60, 60), line: 0.06, dark: false, use: 3 });
    f.box('conc', c - 0.95, c + 0.95, 0, 1.0, -0.3, -0.28, L(rgb(120, 116, 106)));
    for (let i = 0; i < 5; i++) f.box('conc', c - 0.95 - i * 0.02, c + 0.95 + i * 0.02, 0, 1.0 - i * 0.2, -0.28, 0.1 + i * 0.27, L(rgb(150, 146, 136)));
    // render fallen off the plinth
    k.detail(() => {
      for (let i = 0; i < 14; i++) { const u = a + R() * (b - a - 0.4); if (Math.abs(u - c + 0.1) > 1.1) f.rect('conc', u, u + 0.12 + R() * 0.25, R() * 0.7, 0.8 + R() * 0.2, 0.056, L(R() < 0.5 ? rgb(214, 212, 204) : rgb(96, 84, 70))); }
      f.box('metal', a + 0.2, a + 0.55, 1.7, 2.3, 0.05, 0.09, L(rgb(46, 74, 110)));
      f.box('metal', b - 0.75, b - 0.3, 1.2, 2.2, 0.05, 0.2, L(rgb(120, 124, 122)));
    });
  }
  function whiteShop(f: Face, a: number, b: number) {
    const P = L(rgb(204, 202, 194)), c = (a + b) / 2, d: Hole = { u0: c - 0.75, u1: c + 0.75, y0: 0.75, y1: 2.9 };
    f.wall('brick', a, b, 0, 3.4, [d], P, 0.02);
    f.reveal('brick', d, 0.2, P, 0.02);
    f.glass(d.u0, d.u1, d.y0, d.y1, -0.16, { nu: 4, nv: 5, col: rgb(60, 58, 54), line: 0.045, dark: false, use: 2 });
    awning(f, a + 0.05, b - 0.05, 3.55, rgb(36, 46, 78), false);
    f.letters('sc_retro' as never, c, 3.08, 0.16, { col: rgb(230, 228, 220), d: 0.93, t: 0.01, day: 0.1, night: 0.4 });
    f.box('conc', a, b, 3.6, 4.3, -0.1, 0.08, L(rgb(196, 198, 196)));
    for (let i = 0; i < 3; i++) f.box('conc', d.u0, d.u1, 0, 0.72 - i * 0.24, 0.02, 0.32 + i * 0.28, P);
    k.detail(() => { for (let i = 0; i < 9; i++) f.rect('brick', a + R() * 2, a + 0.2 + R() * 2.2, R() * 0.4, 0.5, 0.028, L(rgb(146, 116, 98))); });
  }
  function grill(f: Face, a: number, b: number) {
    const S = L(rgb(56, 58, 62), 0, 0.16), T = b + 0.35;
    f.box('conc', a, T, 3.2, 5.1, -0.3, 0.42, S, true);
    f.box('conc', a, a + 0.2, 0, 3.2, -0.3, 0.12, S);
    f.box('conc', b - 0.25, b, 0, 3.2, -0.3, 0.12, S);
    f.rect('conc', a, b, 0, 0.75, 0.0, L(rgb(44, 46, 50), 0, 0.16));
    fitOut(k, f, a + 0.2, b - 0.25, 0.75, 3.2, -0.2, ['cafe'], 5, rgb(120, 90, 64));
    f.frame({ u0: a + 0.2, u1: b - 0.25, y0: 0.75, y1: 3.2 }, -0.2, 0.06, 0.07, L(DARK), { u: [a + 1.4, a + 2.35], y: [2.75] });
    f.box('conc', a + 0.9, b - 0.7, 3.75, 4.35, 0.42, 0.48, L(PALE));
    f.letters('sc_grill' as never, (a + b) / 2 + 0.1, 3.92, 0.26, { col: rgb(38, 36, 34), d: 0.481, t: 0.01, day: 0, night: 0.3 });
    f.wash(a + 0.9, b - 0.7, 4.35, 3.7, 0.5, [0.35, 0.28, 0.18]);
    f.box('conc', a + 1.4, a + 2.4, 0, 0.36, -0.2, 0.3, L(rgb(120, 118, 112)));
  }
}
