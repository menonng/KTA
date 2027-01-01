// Two towers of flats by the avenue: the waving one of round bays and pale floor slabs behind the stepped tower, and the
// stone one shaped like a cross opposite it.
import { Face, type Kit, type Look, type V2 } from '../../kit';
import { bed, DARK, front, inset, L, off, people, plant, railing, rgb, SOOT, STEEL } from './parts';

const WAVE: V2[] = [[3841.5, 3321], [3842.6, 3323.8], [3838.2, 3330.4], [3838.45, 3333.45], [3839.6, 3335.75], [3845.25, 3340.05], [3845.7, 3341.4], [3842.5, 3346.85], [3836.45, 3353.8], [3829.3, 3349.3], [3823.35, 3349.35], [3819.35, 3354.85], [3816.8, 3355.6], [3811.3, 3352.8], [3806.5, 3348.35], [3806.3, 3346.1], [3811.1, 3338.8], [3810.6, 3333.95], [3804.8, 3329], [3804.9, 3327.1], [3812.9, 3317.25], [3818.6, 3320.95], [3824.85, 3320.7], [3829.85, 3315.35], [3832.8, 3314.6], [3837.4, 3317.1]];

/** A ring with its corners cut, once: the bays read as round. */
const round = (r: V2[], q = 0.27): V2[] => r.flatMap((a, i) => { const b = r[(i + 1) % r.length]; return [[a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q], [b[0] - (b[0] - a[0]) * q, b[1] - (b[1] - a[1]) * q]] as V2[]; });
/** A floor slab standing out past a wall's ring: its edge and underside, its top near by. */
function lip(k: Kit, r: V2[], y: number, h: number, out: number, l: Look) {
  const A = k.faces(r), B = k.faces(inset(r, -out));
  B.forEach((f, i) => {
    const g = A[i];
    f.rect('metal', 0, f.len, y, y + h, 0, l);
    k.quad('metal', g.at(0, y), g.at(g.len, y), f.at(f.len, y), f.at(0, y), l);
    k.detail(() => k.quad('metal', f.at(0, y + h), f.at(f.len, y + h), g.at(g.len, y + h), g.at(0, y + h), l));
  });
}
/**
 * The waving flats (한강로3가, 120 m on the map). The upper part from a street photograph (mediahub 2025), two from the sky
 * (ArchDaily 2018) and one by night (Mapillary 828854099197920, 2024-03); its foot was in none of them and is a guess.
 */
export function wave(k: Kit) {
  const R = round(WAVE), slab = L(146, 151, 154), grey = L(122, 127, 131, 1.2, 1.56), glass = rgb(74, 96, 108), blue = rgb(62, 92, 118), y0 = 10.4, top = 118, n = 34, s = (top - y0) / n, refuge = 15;
  const mid: V2 = [3825, 3335], valleys: V2[] = [[3838.3, 3332], [3823, 3349.3], [3810.9, 3336.4], [3821.7, 3320.8]];
  const F = k.faces(R);
  for (const f of F) {
    const c = f.xz(f.len / 2), v = valleys.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 3.2);
    f.glass(0, f.len, y0, top, 0, { nu: Math.max(1, Math.round(f.len / (v ? 1.5 : 1.05))), nv: n, col: v ? blue : glass, line: 0.04, use: 1 });
    f.rect('metal', 0, f.len, y0 + refuge * s, y0 + (refuge + 1) * s, 0.06, L(92, 97, 101, 1.4, 0.5));
    // blinds behind some panes, low window breasts on the valleys
    k.detail(() => { const m = Math.max(1, Math.round(f.len / 1.05)), w = f.len / m; if (!v) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (i !== refuge && (i * 5 + j * 11 + Math.round(f.a[0] * 3)) % 9 === 0) f.rect('inn', j * w + 0.06, (j + 1) * w - 0.06, y0 + (i + 1) * s - 0.9 - ((i + j) % 3) * 0.5, y0 + (i + 1) * s, 0.012, { col: rgb(104, 110, 112), aux: [0.1, 0.25, 0] }); });
  }
  for (let i = 0; i <= n; i++) lip(k, R, y0 + i * s - 0.16, i === refuge || i === refuge + 1 ? 0.5 : 0.34, 0.42, slab);
  // rails on the slabs' edges
  k.detail(() => { for (const f of k.faces(inset(R, -0.36))) for (let i = 0; i < n; i++) if (i !== refuge) f.rect('metal', 0, f.len, y0 + i * s + 0.86, y0 + i * s + 0.92, 0, STEEL); });
  // pale piers up both sides of each valley
  for (const p of valleys) {
    const g = [...F].sort((a, b) => Math.hypot(a.xz(a.len / 2)[0] - p[0], a.xz(a.len / 2)[1] - p[1]) - Math.hypot(b.xz(b.len / 2)[0] - p[0], b.xz(b.len / 2)[1] - p[1]))[0];
    g.box('metal', g.len / 2 - 0.55, g.len / 2 + 0.55, 0, top + 1.3, -0.2, 0.62, grey);
  }
  k.cap('conc', R, top + 0.15, L(128, 131, 132, 2, 2));
  // the heads: on each lobe a white house whose walls lean out, pierced like a lattice, under a thin roof; rings of rails round them
  for (const [x, z, r, h] of [[3836.4, 3323.4, 4.6, 7], [3837.6, 3343.4, 4.8, 8.4], [3815.4, 3347, 4.8, 9.6], [3813, 3326.6, 4.4, 7.4]] as const) {
    const t = Math.atan2(z - mid[1], x - mid[0]), at = (q: number): V2[] => [0.785, 2.356, 3.927, 5.498].map((a) => [x + Math.cos(t + a) * q * 1.414, z + Math.sin(t + a) * q * 1.414] as V2), lo = k.faces(at(r)), hi = k.faces(at(r + 1.1)), T = top + h, white = L(178, 180, 180, 1.5, 1.2);
    lo.forEach((f, i) => {
      const g = hi[i], P = (u: number, v: number) => { const a = f.at(u * f.len, top), b = g.at(u * g.len, T); return [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v] as [number, number, number]; };
      const pane = (a: number, b: number, c: number, d: number, m: 'metal', l: Look) => k.quad(m, P(a, c), P(b, c), P(b, d), P(a, d), l);
      pane(0, 1, 0, 0.42, 'metal', white), pane(0, 1, 0.9, 1, 'metal', white);
      const cols = [0, 0.1, 0.36, 0.64, 0.9, 1];
      for (let j = 0; j < 5; j++) if (j === 0 || j === 4) pane(cols[j], cols[j + 1], 0.42, 0.9, 'metal', white); else if (j === 2) pane(cols[j], cols[j + 1], 0.42, 0.9, 'metal', white); else {
        const m = 3, w = (cols[j + 1] - cols[j]) / m;
        for (let q = 0; q < m; q++) pane(cols[j] + q * w, cols[j] + q * w + w * 0.3, 0.42, 0.9, 'metal', white);
        for (const y of [0.42, 0.56, 0.7, 0.84]) pane(cols[j], cols[j + 1], y, y + 0.045, 'metal', white);
      }
      // floodlit by night
      const w0 = f.at(0, top, 0.12), w1 = f.at(f.len, top, 0.12), w2 = P(1, 0.42), w3 = P(0, 0.42);
      for (const p of [w2, w3]) p[0] += f.n[0] * 0.12, p[2] += f.n[1] * 0.12;
      k.quad('wash', w0, w1, w2, w3, { col: rgb(62, 70, 78), aux: [0, 0, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    });
    // what shows through the lattice: a lit room's walls
    for (const f of k.faces(at(r - 0.4))) f.rect('face', 0, f.len, top, T, 0, { col: rgb(120, 126, 130), aux: [0, 0.55, 0] });
    k.block('metal', at(r + 1.7), T, T + 0.35, L(112, 118, 122), true);
    k.detail(() => { for (const y of [1, 1.7, 2.4, 3.1]) { const c: V2[] = Array.from({ length: 18 }, (_, i) => [x + Math.cos((i / 18) * 6.283) * 6.9, z + Math.sin((i / 18) * 6.283) * 6.9] as V2); for (let i = 0; i < 18; i++) { const a = c[i], b = c[(i + 1) % 18]; if (Math.hypot(a[0] - mid[0], a[1] - mid[1]) > 9) k.bar('metal', [a[0], top + y, a[1]], [b[0], top + y, b[1]], 0.07, 0.07, STEEL); if (y === 1 && i % 3 === 0) k.bar('metal', [a[0], top, a[1]], [a[0], top + 3.1, a[1]], 0.08, 0.08, STEEL); } } });
  }
  plant(k, [[3820, 3329], [3831, 3329], [3831, 3341], [3820, 3341]], top + 0.15, 71, 4);

  // --- the foot: stone piers and glass under the first slab
  const pier = L(138, 136, 131, 0.9, 0.6), B = k.faces(WAVE);
  k.faces(WAVE).forEach((f, i) => {
    const rooms = f.len > 6.4 && f.n[0] < 0.2 && f.n[1] > -0.8 || f.len > 12;
    f.rect('metal', 0, f.len, 4.6, 5.6, 0.02, L(104, 108, 111, 1.5, 0)), f.glass(0, f.len, 5.6, y0 - 0.2, 0, { nu: Math.max(1, Math.round(f.len / 1.3)), nv: 2, col: blue, line: 0.045, use: 0 });
    if (!rooms) return void (f.rect('stone', 0, f.len, 0, 4.6, 0.02, pier), f.len > 5 && k.detail(() => { f.box('metal', f.len / 2 - 0.9, f.len / 2 + 0.9, 0.05, 2.3, 0.02, 0.08, L(96, 100, 104)), f.box('metal', f.len / 2 - 0.02, f.len / 2 + 0.02, 0.05, 2.3, 0.08, 0.1, SOOT), f.box('metal', f.len / 2 + 0.06, f.len / 2 + 0.1, 1, 1.2, 0.08, 0.15, STEEL); for (let y = 2.7; y < 3.9; y += 0.16) f.box('metal', f.len / 2 - 0.9, f.len / 2 + 0.9, y, y + 0.06, 0.02, 0.1, L(112, 116, 118)); }));
    const home = f.len > 7.5 && f.len < 7.7 || f.len > 12, a = f.len > 12 ? f.len / 2 - 3.5 : 0.5, b = f.len > 12 ? f.len / 2 + 3.5 : f.len - 0.5;
    f.wall('stone', 0, f.len, 0, 4.6, [{ u0: a, u1: b, y0: 0.16, y1: 4 }], pier, 0.02), f.reveal('stone', { u0: a, u1: b, y0: 0.16, y1: 4 }, 0.3, pier);
    const kind = home ? 'lobby' : f.len > 8.5 ? 'cafe' : f.len > 8 ? 'market' : 'beauty';
    front(k, f, a, b, 0.16, 4, -0.26, [kind], 860 + i, home ? { door: 0.5 } : { name: kind === 'cafe' ? 'yongsan_w1' : kind === 'market' ? 'yongsan_w2' : 'yongsan_w3', fascia: kind === 'cafe' ? L(70, 58, 48) : kind === 'market' ? L(46, 84, 74) : L(150, 136, 128), door: i % 2, awning: kind === 'cafe' ? L(92, 70, 56) : undefined });
    f.box('stone', a, b, 0, 0.16, 0, 0.5, L(120, 119, 116));
    if (home) {
      f.box('metal', a + 0.6, b - 0.6, 3.1, 3.34, 0, 2.3, L(168, 170, 170), true);
      f.box('metal', f.len / 2 - 1.7, f.len / 2 + 1.7, 3.36, 3.94, 2.06, 2.18, L(74, 72, 68), true);
      k.detail(() => { for (const u of [a + 2, b - 2]) f.box('lamp', u - 0.12, u + 0.12, 3.07, 3.1, 1, 1.24, { col: rgb(255, 232, 200) }); f.letters('yongsan_w0', f.len / 2, 3.42, 0.42, { col: rgb(196, 190, 176), d: 2.2, t: 0.06, day: 0.1, night: 1 }); });
    }
    k.detail(() => { for (const u of [a - 0.26, b + 0.26]) f.box('lamp', u - 0.06, u + 0.06, 2.5, 2.95, 0.02, 0.12, { col: rgb(255, 228, 190) }); });
  });
  const w = B.find((f) => f.len > 12)!, q = B.find((f) => f.len > 7.5 && f.len < 7.7)!;
  for (const [f, u, v, e] of [[w, 0.3, 2, 861], [w, w.len - 2, w.len - 0.3, 862]] as const) bed(k, [f.xz(u, 0.4), f.xz(v, 0.4), f.xz(v, 1.6), f.xz(u, 1.6)], 0.5, e, 0.5);
  k.detail(() => { for (let i = 0; i < 6; i++) { const p = q.xz(0.4 + i * 1.4, 3); k.tube('metal', p[0], p[1], 0.07, 0, 0.85, STEEL, 8); } const p = w.xz(1.2, 0.25); k.tube('metal', p[0], p[1], 0.055, 0, 10, STEEL, 6); });
  const o = w.xz(w.len / 2 + 1, 2.2), e = q.xz(3, 2);
  people(k, [[o[0], o[1], 1], [o[0] - 0.9, o[1] + 0.3, -2], [e[0], e[1], 2.4]]);
}

const BEIGE: V2[] = [[3482.4, 3322.2], [3482.85, 3331], [3489.45, 3336.35], [3503.3, 3337.85], [3501.7, 3352.6], [3492.15, 3351.6], [3487.5, 3356.9], [3486.7, 3369.15], [3473.15, 3368.25], [3473.85, 3357.7], [3466.8, 3352.25], [3456.45, 3353.9], [3454.3, 3340.45], [3464.55, 3338.85], [3469.5, 3331.15], [3469.05, 3322.9]];

/** Stone storeys with two kinds of windows in upright rows, the glass well back, sills and sashes before it. */
function rows(k: Kit, f: Face, y0: number, y1: number, n: number, cols: string, wall: Look, strip: Look, blank = -1) {
  const h = (y1 - y0) / n, W = [...cols].map((c) => (c === 'W' ? 2.5 : 1.15)), sum = W.reduce((a, b) => a + b, 0), gap = (f.len - sum) / (cols.length + 1), deep = -0.32, win = 1.72, g = rgb(70, 92, 96);
  let u = 0;
  f.rect('stone', 0, gap, y0, y1, 0, wall);
  [...cols].forEach((c, j) => {
    u += gap;
    const a = u, b = (u += W[j]);
    f.glass(a, b, y0, y1, deep, { nu: c === 'W' ? 3 : 1, nv: n * 2, col: g, line: 0.035, dark: false, use: 1 });
    k.quad('stone', f.at(a, y0, 0), f.at(a, y0, deep), f.at(a, y1, deep), f.at(a, y1, 0), wall), k.quad('stone', f.at(b, y0, deep), f.at(b, y0, 0), f.at(b, y1, 0), f.at(b, y1, deep), wall);
    f.rect('stone', b, Math.min(f.len, b + gap), y0, y1, 0, wall);
    if (j < cols.length - 1 && gap > 0.5) f.rect('stone', b + gap * 0.3, b + gap * 0.7, y0, y1, 0.02, strip);
    for (let i = 0; i < n; i++) {
      const y = y0 + i * h;
      f.rect('stone', a, b, y, i === blank ? y + h : y + h - win, -0.06, wall);
      if (i === blank) continue;
      k.quad('stone', f.at(a, y + h - win, -0.06), f.at(b, y + h - win, -0.06), f.at(b, y + h - win, deep), f.at(a, y + h - win, deep), wall);
      if (c === 'W' && i < 24) k.detail(() => {
        f.rect('metal', a, b, y + h - win + 0.42, y + h - win + 0.47, -0.1, L(158, 160, 158));
        if ((i * 7 + j * 5 + Math.round(f.a[1])) % 6 === 0) f.rect('inn', a + 0.06, a + 0.8 + ((i + j) % 2) * 0.8, y + h - win, y + h, deep + 0.012, { col: rgb(122, 117, 108), aux: [0.1, 0.3, 0] });
      });
    }
  });
}
/**
 * The stone flats opposite (147 m on the map): faces from two photographs of 2024-03 (Mapillary 713514550969611,
 * 1346560619366849) and two from the avenue (mediahub 2025). The ground floor hides behind trees in all: a guess.
 */
export function beige(k: Kit) {
  const stone = L(168, 162, 151, 1.2, 0.75), pale = L(184, 181, 173, 1.2, 1), brown = L(122, 108, 94, 0, 3.02), top = 147, B = k.faces(BEIGE);
  const cols = (f: Face) => (f.len > 13.5 ? 'WNNW' : f.len > 12 ? 'WNW' : f.len > 10 ? 'NWN' : f.len > 8.4 ? 'WN' : 'W');
  for (const f of B) {
    rows(k, f, 9.2, 136.04, 42, cols(f), stone, brown, 27);
    f.box('stone', 0, f.len, 136.04, 136.6, -0.3, 0.4, pale, true);
    rows(k, f, 136.6, 142.7, 2, cols(f), pale, pale);
    f.box('stone', 0, f.len, 142.7, 143.2, -0.3, 0.5, pale, true);
    f.rect('stone', 0, f.len, 143.2, top, 0, pale), f.box('metal', 0, f.len, top - 0.1, top + 0.15, -0.4, 0.1, L(140, 138, 132), true);
    // pale frames up the corners that stand out
    for (const u of [0, f.len]) f.box('stone', Math.max(0, u - 0.55), Math.min(f.len, u + 0.55), 9.2, 142.7, 0, 0.16, pale);
    f.box('stone', 0, f.len, 91, 91.5, 0, 0.2, pale), f.box('stone', 0, f.len, 94.4, 94.9, 0, 0.2, pale);
  }
  k.cap('conc', BEIGE, top - 1.2, L(138, 135, 128, 2, 2));
  // the core above, a framed cage of steel and glass over it
  const core: V2[] = [[3470, 3336], [3484, 3337.5], [3482.6, 3352], [3468.6, 3350.5]];
  k.block('stone', core, top - 1.2, top + 6, pale);
  for (const f of k.faces(core)) {
    for (let i = 0; i < 3; i++) f.rect('metal', 1.4 + i * 4.3, 4 + i * 4.3, top + 2.6, top + 4.6, 0.03, L(84, 92, 96, 0, 0.3));
    f.box('metal', 0, f.len, top + 6, top + 6.35, -0.2, 0.5, STEEL, true);
    f.glass(0.4, f.len - 0.4, top + 6.4, top + 9.4, -0.6, { nu: 7, nv: 2, col: rgb(106, 126, 132), line: 0.05, use: -1 });
    k.detail(() => { for (let i = 0; i <= 5; i++) { const u = 0.3 + ((f.len - 0.6) * i) / 5; k.bar('metal', f.at(u, top + 6.3, 0.3), f.at(u, top + 11.4, -2.4), 0.18, 0.18, STEEL, [f.n[0], 0, f.n[1]]); } k.bar('metal', f.at(0.3, top + 11.4, -2.4), f.at(f.len - 0.3, top + 11.4, -2.4), 0.2, 0.2, STEEL); });
    f.wash(0, f.len, top - 1, top + 6, 0.04, rgb(110, 96, 72));
  }
  plant(k, BEIGE, top - 1.2, 51, 6);
  railing(k, inset(BEIGE, 0.5), top - 1.1, 1.3, true);

  // --- the foot: two storeys of darker stone, glass between its piers, rooms to the avenue and to the station
  const low = L(132, 124, 113, 1, 0.7), band = L(176, 170, 158, 1.5, 0);
  B.forEach((f, i) => {
    const open = f.len > 12 && (f.n[0] > 0.9 ? f.len > 14 : f.n[1] < -0.9), m = Math.max(1, Math.round(f.len / 6.8)), w = f.len / m, H = Array.from({ length: m }, (_, j) => ({ u0: j * w + 0.5, u1: (j + 1) * w - 0.5, y0: 0.18, y1: 4.5 }));
    f.box('stone', 0, f.len, 4.9, 5.4, 0, 0.3, band, true), f.box('stone', 0, f.len, 8.7, 9.2, -0.2, 0.35, band, true);
    const up = H.map((h) => ({ ...h, y0: 5.9, y1: 8.3 }));
    f.wall('stone', 0, f.len, 0, 9.2, open || f.len > 12 ? [...H, ...up] : up, low);
    for (const h of up) f.reveal('stone', h, 0.3, low), f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: Math.max(2, Math.round(w / 1.4)), nv: 1, col: rgb(62, 76, 82), line: 0.045, use: 0 });
    if (!open && f.len <= 12) return;
    H.forEach((h, j) => {
      f.reveal('stone', h, 0.35, low), f.box('stone', h.u0, h.u1, 0, 0.18, -0.35, 0.45, L(118, 116, 111));
      if (!open) return f.glass(h.u0, h.u1, h.y0, h.y1, -0.3, { nu: 4, nv: 2, col: rgb(54, 64, 70), line: 0.05, use: 0 });
      const main = f.n[0] > 0.9, kind = main ? (j ? 'office' : 'lobby') : f.a[1] > 3330 ? (j ? 'bakery' : 'bank') : j ? 'books' : 'beauty';
      const o = ({ lobby: {}, office: { name: 'yongsan_b4', fascia: L(64, 74, 84) }, bakery: { name: 'yongsan_s3', fascia: L(110, 84, 60), awning: L(142, 118, 88) }, bank: { name: 'yongsan_b1', fascia: L(52, 82, 78) }, books: { name: 'yongsan_b2', fascia: L(62, 56, 50) }, beauty: { name: 'yongsan_b3', fascia: L(158, 148, 142), ink: rgb(70, 60, 58) } } as const)[kind];
      front(k, f, h.u0, h.u1, h.y0, h.y1, -0.3, [kind], 880 + i * 3 + j, { ...o, door: kind === 'lobby' ? 0.5 : j % 2, out: 0.1 });
      if (kind === 'lobby') {
        f.box('metal', h.u0 - 0.3, h.u1 + 0.3, 3.3, 3.6, 0, 2.8, L(150, 146, 138), true);
        f.box('metal', (h.u0 + h.u1) / 2 - 1.8, (h.u0 + h.u1) / 2 + 1.8, 3.6, 4.25, 2.56, 2.68, L(70, 62, 54), true);
        k.detail(() => { f.letters('yongsan_b0', (h.u0 + h.u1) / 2, 3.68, 0.46, { col: rgb(198, 188, 168), d: 2.7, t: 0.07, day: 0.1, night: 1 }); for (const u of [1.2, 3, 4.6]) f.box('lamp', h.u0 + u - 0.13, h.u0 + u + 0.13, 3.27, 3.3, 1.2, 1.46, { col: rgb(255, 232, 200) }); });
        for (const u of [h.u0 - 0.1, h.u1 + 0.1]) { const p = f.xz(u, 2.6); k.tube('metal', p[0], p[1], 0.11, 0, 3.3, L(118, 112, 104), 10); }
      }
      k.detail(() => f.box('lamp', h.u0 - 0.36, h.u0 - 0.2, 2.5, 3, 0, 0.12, { col: rgb(255, 228, 190) }));
    });
  });
  const e = B.find((f) => f.n[0] > 0.9 && f.len > 14)!, t = e.t;
  const at = (u: number, d: number) => e.xz(u, d);
  for (const [u, v, s] of [[0.2, 5.6, 891], [9.2, e.len - 0.2, 892]] as const) bed(k, [at(u, 4.6), at(v, 4.6), at(v, 7), at(u, 7)], 0.4, s, 0.55);
  for (const [u, s] of [[1.6, 9], [4.4, 7.6], [11.6, 8.6]] as const) { const p = at(u, 5.8); k.pine(p[0], 0.35, p[1], s, 893 + Math.round(u)); }
  k.detail(() => {
    // benches along the beds, bicycles' hoops, bollards, a downpipe
    for (const u of [1, 10]) { const p = at(u + 1.3, 4.1), y = Math.atan2(-t[1], t[0]); k.box('inn', p[0], 0.4, p[1], 1.1, 0.07, 0.24, y, { col: rgb(122, 92, 66), aux: [0, 0.1, 0] }); for (const x of [-0.8, 0.8]) { const b = off(p, t, x); k.box('metal', b[0], 0, b[1], 0.05, 0.4, 0.2, y, DARK); } }
    for (let i = 0; i < 6; i++) { const p = at(6 + i * 0.7, 7.4); k.tube('metal', p[0], p[1], 0.07, 0, 0.85, STEEL, 8); }
    for (let i = 0; i < 4; i++) { const a = at(12.2 + i * 0.7, 1.1), b = at(12.2 + i * 0.7, 1.9); k.bar('metal', [a[0], 0, a[1]], [a[0], 0.8, a[1]], 0.05, 0.05, STEEL), k.bar('metal', [b[0], 0, b[1]], [b[0], 0.8, b[1]], 0.05, 0.05, STEEL), k.bar('metal', [a[0], 0.8, a[1]], [b[0], 0.8, b[1]], 0.05, 0.05, STEEL); }
  });
  const p = at(6.6, 2), q = at(7.5, 2.4);
  people(k, [[p[0], p[1], 0.5], [q[0], q[1], -2.2]]);
}
