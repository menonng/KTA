// 한강대로 south of the station: a round tower in a cut glass shell, and two grey towers on a cut-cornered base.
import { Face, inset, outward, rgb, type Kit, type V2 } from '../../kit';
import { backs, DARK, DECK, L, belt, every, fins, front, rect, roofPlant, storeys } from './parts';

/** 한강대로 372: a drum of glass with silver ledges, and round it a smooth blue-green shell, its top and its open edge cut aslant. */
export function shell(k: Kit) {
  const ring: V2[] = outward([[4172.7, 604.85], [4174.85, 604.05], [4180.55, 603.4], [4180.55, 602.35], [4189.25, 602.3], [4196.3, 602.85], [4198.9, 603.5], [4201.95, 605.4], [4204.2, 608.25], [4205.35, 611.65], [4206.1, 618.65], [4205.8, 634.35], [4204.8, 634.25], [4204.3, 637.9], [4203.1, 640.95], [4200.9, 643.35], [4203.4, 645.8], [4189.45, 647.05], [4173.7, 646.8], [4168.85, 645.35], [4164.05, 641.05], [4159.25, 644.4], [4162.75, 624.7], [4165.7, 612.85], [4167.4, 609.35], [4170.65, 606.05]]);
  const FH = 4.05, base = 12.2, teal = rgb(62, 92, 106), ledge = L(rgb(164, 172, 176)), frame = L(rgb(150, 168, 176)), H = 132.8;
  // how high the shell goes: highest at the west edge, down in a long slope to the notch in the north, up again to the east
  const hi = (p: V2) => {
    const a = (Math.atan2(p[0] - 4185, 625 - p[1]) * 180) / Math.PI; // from north, east positive
    if (a < -20) return H - 2;
    if (a < 4) return H - 2 - ((a + 20) / 24) * 24;
    if (a < 60) return 108.8 + ((a - 4) / 56) * 16;
    return 124.8;
  };
  // the drum inside
  const arc: V2[] = Array.from({ length: 7 }, (_, i) => [4162.4 + i * 1.95, 640.6 + Math.sin((i / 6) * 1.57) * 5 + i * 0.06]);
  const drum = inset(outward([...ring.filter((p) => !(p[1] > 640 && p[0] < 4174)), ...arc].sort((a, b) => Math.atan2(a[1] - 625, a[0] - 4184) - Math.atan2(b[1] - 625, b[0] - 4184))), 1.2), top = 126;
  for (const f of k.faces(drum)) storeys(f, 0, f.len, base, Math.round((top - base) / FH), FH, { band: 0.24, out: 0.3, l: ledge, col: rgb(74, 96, 108), pane: 1.35, nv: 2, line: 0.03 });
  k.cap('conc', drum, top, L(DECK));
  belt(k, 'metal', drum, top - 0.6, top + 0.4, 0.3, ledge);
  for (const f of k.faces(ring)) {
    const cut = f.n[1] > 0.3 && f.a[0] < 4174 && f.b[0] < 4174.5;
    if (cut) {
      // the open edge of the west side: its return, dark glass
      if (f.a[0] < 4164.2 && f.b[0] < 4164.2) f.glass(0, f.len, 0, H - 2, 0, { nu: 3, nv: 60, col: rgb(40, 62, 74), line: 0.03, use: 0 });
      continue;
    }
    const a = hi(f.a), b = hi(f.b), lo = Math.min(a, b), n = Math.max(1, Math.round(f.len / 1.5)), m = Math.round(lo / (FH / 2));
    const sail = f.n[0] < -0.8 && f.a[1] > 612 && f.len > 10; // (the flat west side comes down to the pavement)
    const y0 = sail || f.n[1] > 0.5 || f.n[0] > 0.5 ? 0.6 : 0.6;
    f.glass(0, f.len, y0, lo, 0, { nu: n, nv: m, col: teal, line: 0.022, use: 0 });
    if (Math.abs(a - b) > 0.2) k.tri('glass', f.at(0, lo), f.at(f.len, lo), a > b ? f.at(0, a) : f.at(f.len, b), { col: teal, aux: [0, 0, 0] }, [[0, 0], [1, 0], [0, 1]]);
    f.rect('stone', 0, f.len, 0, 0.6, 0.02, L(rgb(110, 112, 112), 1.2, 0.6));
    k.bar('metal', f.at(0, a), f.at(f.len, b), 0.34, 0.3, frame);
    // the shell stands free of the drum near its top: its inner side
    k.quad('metal', f.at(f.len, lo - 14, -0.12), f.at(0, lo - 14, -0.12), f.at(0, a, -0.12), f.at(f.len, b, -0.12), L(rgb(104, 122, 130), 1.5, 2));
  }
  // the open side at the south-west corner: the shell's edge leans, closing on the drum towards the top
  const g = new Face(k, [4164.05, 641.05], [4173.7, 646.8]), q = 118, P = g.len;
  k.tri('glass', g.at(P, base), g.at(P, q), g.at(0.4, q), { col: teal, aux: [0.02, 0.02, 0] }, [[8, 0], [8, 52], [0, 52]]);
  k.quad('glass', g.at(0.4, q), g.at(P, q), g.at(P, H - 8), g.at(0.4, H - 4), { col: teal, aux: [0.02, 0.02, 0] }, [[0, 0], [8, 0], [8, 5], [0, 7]]);
  k.bar('metal', g.at(P, 0), g.at(0.4, q), 0.4, 0.4, L(rgb(204, 208, 208)));
  // the entrance under the drum: round steel posts, a black canopy, a tall glazed hall
  for (const [u, d] of [[0.6, 0.2], [8.6, 0.6]]) {
    const p = g.xz(u, d);
    k.tube('metal', p[0], p[1], 0.75, 0, base, L(rgb(140, 146, 150), 0, 2.6), 18);
  }
  front(k, g, 0.5, P - 1.2, 0, 5.2, 2, 0.3, L(DARK), ['lobby', 'lobby'], 1, { d: -2.4, m: 'metal', door: [0, 1] });
  g.room(0, P, 5.9, base, -2.2, 12, 6, 0);
  k.detail(() => {
    for (const u of every(0, P, 7)) g.box('metal', u - 0.03, u + 0.03, 5.9, base, -2.2, -2.05, L(DARK));
    for (const y of [7.6, 9.8]) g.box('metal', 0, P, y, y + 0.06, -2.2, -2.05, L(DARK));
  });
  g.box('metal', -0.6, P - 0.3, 4.7, 5.75, -2, 1.7, L(rgb(40, 42, 46)), true);
  g.letters('seoulstn_shell', P / 2, 4.95, 0.62, { col: rgb(214, 214, 210), d: 1.72, t: 0.1, night: 1.2 });
  // a coffee house in the foot of the flat side
  const w = new Face(k, [4162.75, 624.7], [4159.25, 644.4]);
  w.letters('seoulstn_shell_cafe', 14, 4.1, 0.5, { col: rgb(206, 208, 206), d: 0.05, t: 0.08, night: 1.1 });
  const t = new Face(k, [4205, 611], [4175, 604]);
  t.letters('seoulstn_shell', 16.5, 119.4, 3.4, { col: rgb(196, 202, 204), side: rgb(120, 128, 132), d: 0.6, t: 0.3, night: 1, day: 0.02 });
  roofPlant(k, 4186, 624, top, 16, 10, 5.4, 0, 21, rgb(150, 154, 154));
  // the low stone wing with louvres on the lane behind
  const wing = rect(4190, 643.4, 4204, 647.6);
  k.block('stone', wing, 0, 7.4, L(rgb(128, 126, 122), 1.3, 0.9));
  const s = new Face(k, [4190, 647.6], [4204, 647.6]);
  for (const [a, b] of [[0.8, 3.2], [4.2, 8.4], [9.2, 13.4]]) s.rect('metal', a, b, 2.4, 6.2, 0.03, L(rgb(96, 98, 98), 0, 0.14));
}

/** 한강대로 366: two towers of grey panels with tall windows strewn over them and one smooth sheet of glass each; a cut-cornered base of dark fins. */
export function twin(k: Kit) {
  const panel = L(rgb(138, 134, 132), 1.35, 3.9), glass = rgb(76, 104, 130), slate = L(rgb(74, 76, 78)), FH = 3.9;
  const tower = (ring: V2[], y0: number, n: number, sheet: (f: Face) => [number, number] | null, seed: number) => {
    const top = y0 + n * FH;
    for (const f of k.faces(ring)) {
      const s = sheet(f), m = Math.max(2, Math.round(f.len / 2.7)), w = f.len / m;
      f.rect('metal', 0, f.len, y0, top + 2.2, 0, panel);
      if (s) f.glass(s[0], s[1], y0, top, 0.12, { nu: Math.round((s[1] - s[0]) / 1.35), nv: n * 2, col: glass, line: 0.02, use: 0 });
      if (s) for (const u of s) f.box('metal', u - 0.1, u + 0.1, y0, top, 0, 0.2, slate);
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          // (two of three places have a window, shifted half a place every other storey)
          const c = (j + 0.5 + (i % 2 ? 0.18 : -0.18)) * w;
          if ((i * 13 + j * 7 + seed) % 5 === 0 || (s && c > s[0] - 0.8 && c < s[1] + 0.8)) continue;
          f.glass(c - 0.55, c + 0.55, y0 + i * FH + 0.75, y0 + i * FH + 3.45, 0.03, { nu: 1, nv: 2, col: glass, line: 0.035, use: 0 });
        }
    }
    k.roof('metal', ring, top + 2.2, 1.6, 0.4, panel, L(DECK));
    k.cap('metal', ring, y0, slate, true);
    return top;
  };
  // the north tower stands on dark glass set back; the south one on the base at the corner
  const north: V2[] = [[4162.2, 674.4], [4202.4, 676.4], [4200.1, 709.2], [4160.4, 707]], south: V2[] = [[4150, 718.4], [4187.4, 719.4], [4186.8, 739.4], [4149.3, 738.4]];
  const N = tower(north, 13, 27, (f) => (f.n[0] < -0.8 ? [6, 22] : f.n[1] > 0.8 ? [9, 27] : null), 1);
  const S = tower(south, 17, 26, (f) => (f.n[0] < -0.8 ? [2, 19] : f.n[1] > 0.8 ? [4, 15] : null), 3);
  roofPlant(k, 4181, 692, N + 0.6, 20, 13, 4, 0.05, 3);
  roofPlant(k, 4168, 729, S + 0.6, 18, 11, 4, 0.03, 5);
  const foot = inset(north, 2.2);
  for (const f of k.faces(foot)) {
    if (f.n[0] < -0.8) front(k, f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.9, slate, ['lobby', 'cafe', 'office'], 2, { d: -0.6, m: 'metal', door: [1] });
    else backs(f, 0, f.len, 0, 5, Math.round(f.len / 6), 0.9, slate, 'metal');
    f.glass(0, f.len, 5, 13, 0, { nu: Math.round(f.len / 1.5), nv: 3, col: rgb(48, 62, 70), line: 0.03, use: 2 });
  }
  k.cap('metal', north, 12.9, slate, true);
  k.block('metal', rect(4164, 706, 4190, 720), 0, 15, slate);
  // the base: four storeys, the upper two behind upright dark fins, its corner to the crossing cut off
  const base: V2[] = outward([[4145.5, 734.8], [4144.8, 726.6], [4146.7, 717.9], [4188.2, 719], [4187, 739.4], [4192.7, 739.8], [4192.4, 747.2], [4185.3, 747.4], [4180, 745.3], [4155.6, 744.7]]);
  for (const f of k.faces(base)) {
    const street = f.n[0] < -0.5 || f.n[1] > 0.5;
    if (!street) {
      f.rect('metal', 0, f.len, 0, 17.2, 0, panel);
      continue;
    }
    const n = Math.max(1, Math.round(f.len / 5));
    front(k, f, 0, f.len, 0, 4.6, n, 0.35, slate, ['bank', 'cafe', 'clothes'], 1, { d: -0.3, m: 'metal', door: [0] });
    f.box('metal', 0, f.len, 4.6, 5.3, -0.4, 0.1, slate);
    f.glass(0, f.len, 5.3, 10.4, 0, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(116, 142, 154), line: 0.04, dark: true, use: 2 });
    f.box('metal', 0, f.len, 10.4, 11, -0.2, 0.4, slate);
    f.glass(0, f.len, 11, 16.4, -0.1, { nu: Math.max(1, Math.round(f.len / 2)), nv: 2, col: rgb(90, 116, 134), line: 0.04, use: 2 });
    fins('metal', f, every(0, f.len, Math.max(1, Math.round(f.len / 0.62)), true), 0.13, 11, 16.4, 0, 0.36, L(rgb(108, 110, 108)));
    f.box('metal', 0, f.len, 16.4, 17.2, -0.4, 0.45, slate);
    if (f.len > 7 && f.n[1] > 0.5 && f.n[0] < -0.4) {
      f.letters('seoulstn_twin_gym', f.len / 2, 12.9, 0.95, { col: rgb(208, 208, 204), d: 0.45, t: 0.12, night: 1, fit: Math.min(f.len - 1, 7.4) });
      f.letters('seoulstn_twin_bank', f.len / 2, 4.65, 0.6, { col: rgb(196, 204, 210), d: 0.12, t: 0.1, night: 1.1 });
    }
  }
  k.cap('conc', base, 16.9, L(DECK));
}
