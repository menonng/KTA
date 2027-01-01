// The flats on a white podium that every train passes north of 용산역 (청파로 쪽, 선로 옆): panelled walls with few windows,
// a grey stair tower, decks open to the air, and over its garden a long slab of teal balconies with a tall blank end.
import { Face, rgb, shade, type Kit, type V2 } from '../../kit';
import { fitOut } from '../../trades';
import { DARK, dir, hedge, L, off, plant, railing, SOOT, STEEL } from './parts';

const PLOT: V2[] = [[3719.75, 2621.7], [3720.7, 2625.95], [3734, 2623.25], [3734.45, 2624.3], [3741.5, 2623.15], [3742.65, 2630.2], [3736.15, 2631.85], [3736.55, 2634.25], [3727, 2636.9], [3727.85, 2642.75], [3719.75, 2644.35], [3683.3, 2672.1], [3682.85, 2668.4], [3678.75, 2672.05], [3669.95, 2659.5], [3676, 2654.1], [3674.85, 2646.1], [3667.8, 2647.3], [3666.05, 2636.1], [3672, 2634.7], [3671.3, 2631.1]];
/**
 * Plan and height (59.4 m) from the map, the rest scaled from four photographs taken from trains (Mapillary 403384364143899,
 * 141291514676723, 301307591487791, 824264138447749; 2015-12 to 2016-07). The side to the street was in none of them: its
 * ground floor is a guess.
 */
export function trackside(k: Kit) {
  const white = L(182, 186, 190, 1.5, 0.85), grey = L(140, 142, 146, 2.4, 0.42), dark = L(74, 77, 81, 1.2, 0.6), y0 = 23, top = 59.4, lip = 20.6, stair = 27.4;
  const teal = rgb(96, 136, 138), dim = rgb(50, 62, 66), F = k.faces(PLOT), front = F.find((f) => f.len > 30 && f.n[1] > 0)!, near = (f: Face, x: number, z: number) => Math.hypot(f.a[0] - x, f.a[1] - z) < 1 || Math.hypot(f.b[0] - x, f.b[1] - z) < 1;
  for (const f of F) {
    if (f.len < 0.2) continue;
    const west = f.a[0] < 3684 && f.b[0] < 3684, tower = near(f, 3727.85, 2642.75), foot = !west && f.n[1] > 0.5 && f.a[0] > 3726.5 && f.len > 5;
    if (f === front) {
      // the panelled front: a strip of sashes and a small one in two rows, the lit name between, a dark louvred wall behind its lip
      const H = [[0.085, 0.13], [0.235, 0.44], [0.61, 0.83]].flatMap(([a, b]) => [[13.1, 14.9], [16.9, 18.7]].map(([p, q]) => ({ u0: a * f.len, u1: b * f.len, y0: p, y1: q })));
      f.wall('metal', 0, f.len, 0, lip, H, white);
      H.forEach((h, i) => {
        f.glass(h.u0, h.u1, h.y0, h.y1, -0.22, { nu: i < 2 ? 2 : 6, nv: 1, col: shade(teal, i % 2 ? 1 : 0.7), line: 0.05, use: 0 });
        k.detail(() => {
          f.reveal('metal', h, 0.22, white), f.box('metal', h.u0 - 0.05, h.u1 + 0.05, h.y0 - 0.08, h.y0, -0.05, 0.1, STEEL), f.box('metal', h.u0, h.u1, h.y0 + 0.58, h.y0 + 0.64, -0.2, -0.12, STEEL);
          // some lower lights stand open, hung at their heads
          for (let j = i % 2; j < (i < 2 ? 1 : 6); j += i < 2 ? 1 : 2 + (i % 2)) { const w = (h.u1 - h.u0) / (i < 2 ? 2 : 6), u = h.u0 + j * w; k.quad('glass', f.at(u + 0.05, h.y0 + 0.05, 0.16), f.at(u + w - 0.05, h.y0 + 0.05, 0.16), f.at(u + w - 0.05, h.y0 + 0.57, -0.15), f.at(u + 0.05, h.y0 + 0.57, -0.15), { col: teal, aux: [0.06, 0.06, 0] }, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
        });
      });
      f.box('metal', 0, f.len, lip - 0.05, lip + 0.12, -0.9, 0.06, STEEL);
      const b = f.part(0, f.len, -0.9);
      b.rect('metal', 0, b.len, lip, y0 + 0.9, 0, dark), k.detail(() => { for (let y = lip + 0.3; y < y0 + 0.9; y += 0.3) b.box('metal', 0, b.len, y, y + 0.09, 0, 0.09, L(92, 95, 99)); });
      const ink = [rgb(166, 52, 48), rgb(188, 132, 40), rgb(66, 124, 76), rgb(52, 106, 138)];
      ['i', 'dash', 'o', 'n'].forEach((n, i) => f.letters(`yongsan_ion_${n}`, f.len * 0.52 + [-1.9, -1.05, 0.1, 1.75][i], n === 'dash' ? 18.6 : 17.9, n === 'dash' ? 0.4 : 1.7, { col: ink[i], d: 0.12, t: 0.16, day: 0.06, night: 1 }));
      f.letters('yongsan_ion_ko', f.len * 0.52, 17, 0.5, { col: rgb(92, 98, 104), d: 0.1, t: 0.05, day: 0.02, night: 0.5 });
      // what stands at its foot and on it: a drain, antennas on the lip, bamboo
      k.detail(() => {
        const p = f.xz(f.len - 0.25, 0.14); k.tube('metal', p[0], p[1], 0.09, 0, lip, STEEL, 8), k.tube('metal', f.xz(f.len * 0.985, 0.3)[0], f.xz(f.len * 0.985, 0.3)[1], 0.13, 0, 7.4, L(124, 108, 88), 8);
        for (const u of [0.5, 0.54, 0.57]) { const q = f.xz(u * f.len, -0.6); k.tube('metal', q[0], q[1], 0.04, lip, lip + 3, STEEL, 6), k.box('metal', q[0], lip + 1.7, q[1], 0.14, 1.3, 0.1, 0.6, L(188, 190, 190)); }
      });
      hedge(k, f.xz(2, 1), f.xz(f.len - 4, 1), 0, 0.9, 730, 2.6);
    } else if (west && f.len > 12 && f.n[0] < -0.5) {
      // decks where cars stand, open between dark bands
      const D = [5.2, 9.4, 13.6, 17.8].map((y) => ({ u0: 1, u1: f.len - 1.2, y0: y, y1: y + 2.3 }));
      f.wall('metal', 0, f.len, 0, y0 + 0.9, D, dark);
      for (const h of D) {
        f.rect('face', h.u0, h.u1, h.y0, h.y1, -3.2, { col: rgb(62, 64, 64), aux: [0.02, 0.5, 0] });
        k.detail(() => {
          f.reveal('metal', h, 3.2, L(96, 98, 98)), f.box('metal', h.u0, h.u1, h.y0 + 0.85, h.y0 + 0.93, -0.3, -0.24, STEEL), f.box('metal', h.u0, h.u1, h.y0 + 0.45, h.y0 + 0.5, -0.3, -0.24, STEEL);
          for (let u = h.u0 + 2; u < h.u1; u += 4) f.box('conc', u - 0.25, u + 0.25, h.y0, h.y1, -1.4, -0.9, L(150, 150, 146)), f.box('lamp', u + 1, u + 2.2, h.y1 - 0.12, h.y1 - 0.06, -2, -1.85, { col: rgb(224, 230, 226) });
        });
      }
    } else if (foot) {
      // the slab comes down to the ground: two small sashes, and a deck open right through under the flats
      const H = [[12.6, 14.1], [16.6, 18.1]].map(([p, q]) => ({ u0: f.len * 0.2, u1: f.len * 0.2 + 1.5, y0: p, y1: q }));
      f.wall('metal', 0, f.len, 0, y0 + 1, H, white);
      for (const h of H) f.glass(h.u0, h.u1, h.y0, h.y1, -0.2, { nu: 2, nv: 2, col: teal, line: 0.06, use: 0 }), k.detail(() => f.reveal('metal', h, 0.2, white));
    } else if (f.n[1] < -0.5 && f.len > 30) f.wall('metal', 0, f.len, 0, lip, [{ u0: 1, u1: 7.4, y0: 0, y1: 4.2 }, { u0: 9.4, u1: 16.8, y0: 0, y1: 3.6 }, { u0: 17.4, u1: 31, y0: 0, y1: 3.6 }], white);
    else if (!tower) f.rect('metal', 0, f.len, 0, y0 + 0.9, 0, west ? dark : white);
    if (f.n[1] < -0.5 && f.len > 30) {
      // the street's side: ribbons of sashes, cars' way in, a hall and two shops under a canopy
      f.rect('metal', 0, f.len, lip, y0 + 0.9, 0, dark);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const u = 4 + j * 11.2, y = 9.4 + i * 4.6; f.box('metal', u - 0.15, u + 8.15, y - 0.15, y + 1.95, 0, 0.14, STEEL), f.glass(u, u + 8, y, y + 1.8, 0.15, { nu: 6, nv: 1, col: teal, line: 0.05, use: 0 }); }
      f.box('metal', 9, f.len - 3, 4.6, 5.1, 0, 2.2, L(110, 113, 116), true), f.rect('metal', 1, 7.4, 0, 4.2, -2.5, SOOT), k.detail(() => f.reveal('metal', { u0: 1, u1: 7.4, y0: 0, y1: 4.2 }, 2.5, L(120, 122, 122))), f.box('metal', 0.8, 7.6, 4.2, 4.5, 0, 0.3, L(150, 128, 62));
      f.box('metal', 9, f.len - 3, 3.6, 4.6, 0, 0.12, dark);
      k.detail(() => {
        fitOut(k, f, 9.4, 16.8, 0.12, 3.6, 0.02, ['lobby'], 741), fitOut(k, f, 17.4, 31, 0.12, 3.6, 0.02, ['cafe', 'bakery'], 742);
        for (const [a, b] of [[9.4, 16.8], [17.4, 31]]) { const n = Math.round((b - a) / 1.5); for (let i = 0; i <= n; i++) { const u = a + ((b - a) * i) / n; f.box('metal', u - 0.035, u + 0.035, 0.1, 3.6, -0.02, 0.1, DARK); } f.box('metal', a, b, 2.55, 2.63, -0.02, 0.1, DARK), f.box('metal', a, b, 0, 0.14, -0.02, 0.12, L(120, 120, 118)); for (const u of [a + 1.42, a + 1.58]) f.box('metal', u - 0.02, u + 0.02, 0.8, 1.7, 0.12, 0.17, STEEL); }
        for (let u = 11; u < f.len - 4; u += 4) f.box('lamp', u, u + 0.3, 4.55, 4.6, 1, 1.3, { col: rgb(240, 222, 184) });
      });
      f.glass(31.6, f.len - 3.4, 0.14, 3.6, 0.03, { nu: 7, nv: 1, col: dim, line: 0.05, use: 2 }), f.wash(9, f.len - 3, 4.5, 0.2, 0.14, rgb(70, 60, 44));
    }
  }
  k.cap('conc', PLOT, y0, L(150, 150, 144));
  // ---- the stair tower at the front's end: grey courses, a strip of glass from the ground to its head
  { const r: V2[] = [[3719.75, 2644.35], [3727.85, 2642.75], [3726.6, 2633.6], [3718.4, 2635]];
    for (const f of k.faces(r)) {
      if (f.n[1] < 0.9 || f.a[1] < 2640) { f.rect('metal', 0, f.len, f.a[1] > 2640 || f.b[1] > 2640 ? 0 : y0, stair, 0, grey); continue; }
      const a = f.len * 0.62, b = a + 1.15;
      f.wall('metal', 0, f.len, 0, stair, [{ u0: a, u1: b, y0: 0.6, y1: stair - 0.6 }, { u0: 3, u1: 3.9, y0: 24.4, y1: 25.1 }], grey), f.glass(a, b, 0.6, stair - 0.6, -0.25, { nu: 1, nv: 16, col: shade(teal, 0.75), line: 0.05, use: 3 }), f.rect('metal', 3, 3.9, 24.4, 25.1, -0.15, SOOT);
      k.detail(() => { f.reveal('metal', { u0: a, u1: b, y0: 0.6, y1: stair - 0.6 }, 0.25, grey); for (let y = 3.4; y < stair; y += 3.4) f.box('metal', a, b, y, y + 0.5, -0.24, -0.1, grey); });
      f.box('metal', 0, f.len, stair, stair + 0.15, -0.3, 0.08, STEEL);
    }
    k.cap('conc', r, stair, L(150, 150, 144)); }

  // ---- the flats
  const o: V2 = [3666.4, 2637.2], t = dir([3666.05, 2636.1], [3741.5, 2623.15]), at = (s: number, v: number) => off(o, t, s, v), E = 70.6, deck = y0 + 1, up = y0 + 5;
  const slab = (s0: number, s1: number, h: number, name: string) => {
    for (const f of k.faces([at(s0, 0), at(s1, 0), at(s1, 9.6), at(s0, 9.6)])) {
      if (f.len < 11) { if (s1 < E || f.a[0] < 3700) f.rect('metal', 0, f.len, y0, h + 0.9, 0, f.a[0] > 3678 ? grey : white); continue; }
      const south = f.n[1] > 0, S = 2.8, n = Math.round((h - 1 - up) / S), G = Math.max(1, Math.round(f.len / 10.3)), w = f.len / G, b0 = h - 1 - n * S;
      f.rect('metal', 0, f.len, y0, b0, 0, white);
      for (let g = 0; g < G; g++) {
        const a = g * w + 0.4, e = (g + 1) * w - 0.4, c = (e - a) / 3, blank = south && s1 === E && g === G - 1 ? 1 : 0, y1 = b0 + blank * S;
        if (blank) f.rect('metal', a, e, b0, y1, 0, white);
        // sashes: a dark leaf, a wide teal one; before their feet a rail of glass
        for (let j = 0; j < 3; j++) { const p = a + j * c, q = p + c * 0.36; f.glass(p, q, y1, h - 1, -0.3, { nu: 1, nv: n - blank, col: dim, line: 0.05, use: 1 }), f.glass(q, p + c, y1, h - 1, -0.3, { nu: 2, nv: n - blank, col: teal, line: 0.05, use: 1 }); }
        for (let i = blank; i < n; i++) {
          const y = b0 + i * S;
          f.box('metal', a, e, y - 0.02, y + 0.42, -0.3, 0, L(182, 186, 190, 1.5, 0)), f.rect('glass', a, e, y + 0.42, y + 1.12, -0.06, { col: shade(teal, 1.12 + ((i * 3 + g) % 4) * 0.05), aux: [0.03, 0.02, 0] });
          k.detail(() => { f.box('metal', a, e, y + 1.12, y + 1.18, -0.1, -0.02, STEEL); if ((i * 7 + g * 5 + (south ? 1 : 0)) % 4 === 0) { const p = f.xz(a + c * ((i + g) % 3) + 0.5, -0.17), q = Math.atan2(-f.t[1], f.t[0]); k.box('metal', p[0], y + 0.44, p[1], 0.38, 0.55, 0.11, q, L(176, 178, 176)); } });
        }
        for (let j = 1; j < 3; j++) f.box('metal', a + j * c - 0.13, a + j * c + 0.13, y1, h - 1, -0.3, -0.02, white);
      }
      for (let g = 0; g <= G; g++) { const u = Math.min(f.len - 0.4, Math.max(0.4, g * w)); f.box('metal', u - 0.4, u + 0.4, b0, h, -0.3, g % 2 ? 0.55 : 0.12, white); }
      // an open frame stands along the roof
      f.box('metal', 0, f.len, h + 0.75, h + 0.95, -0.25, 0, white, true), f.box('metal', 0, f.len, h - 1, h - 0.75, -0.3, 0.02, white);
      k.detail(() => { for (let u = 0.1; u < f.len; u += 1.7) f.box('metal', u, u + 0.12, h - 0.75, h + 0.75, -0.2, -0.06, white); f.box('metal', 0, f.len, h, h + 0.08, -0.2, -0.06, white); });
      if (south) f.box('metal', 0.3, 9.2, h - 0.75, h + 1, -0.1, 0.1, white), f.letters(name, 4.9, h - 0.55, 1.35, { col: rgb(52, 58, 64), d: 0.12, t: 0.12, day: 0.03, night: 0.9 });
      if (south && s1 === E) { const a = f.len - 11, b = f.len - 0.9; f.rect('metal', a, b, deck, deck + 3.1, 0.02, SOOT), k.detail(() => { f.box('metal', a, b, deck + 0.95, deck + 1.02, 0.02, 0.1, STEEL); for (let u = a; u < b; u += 1.6) f.box('metal', u, u + 0.05, deck, deck + 1, 0.02, 0.08, STEEL); for (let u = a + 1; u < b; u += 3) f.box('lamp', u, u + 1, deck + 2.95, deck + 3, 0.02, 0.06, { col: rgb(226, 222, 204) }); }); }
    }
    const r = [at(s0, 0), at(s1, 0), at(s1, 9.6), at(s0, 9.6)];
    k.cap('conc', r, h - 0.9, L(150, 150, 146)), k.block('metal', [at(s0 + 4, 3), at(s0 + 11, 3), at(s0 + 11, 7.5), at(s0 + 4, 7.5)], h - 0.9, h + 3, white), plant(k, r, h - 0.9, 750 + s0, s1 - s0 > 20 ? 14 : 4);
  };
  slab(0, 15, top - 5.6, 'yongsan_flat1'), slab(19, E, top - 1.5, 'yongsan_flat2');
  // between the two: landings in the open air, their undersides lit
  k.block('metal', [at(15, 3), at(19, 3), at(19, 7), at(15, 7)], y0, top - 5.6, dark);
  for (let y = y0 + 2.8, i = 0; y < top - 6; y += 2.8, i++) { const r = [at(15, 0.4), at(19, 0.4), at(19, 9.2), at(15, 9.2)]; k.block('metal', r, y, y + 0.28, white, true); railing(k, [at(18.9, 9.1), at(15.1, 9.1)], y + 0.28), k.detail(() => { const p = at(17, 8.2); k.box('lamp', p[0], y - 0.06, p[1], 0.3, 0.05, 0.3, 0, { col: rgb(236, 226, 196) }, true); }); }
  // the tall end: blank grey from the ground to over the roof, a strip of glass in the corner by the flats
  { const r = [at(E, 0), at(76.3, 0), at(76.3, 7.3), at(E, 7.3)];
    for (const f of k.faces(r)) {
      if (f.n[1] > 0.9) { f.glass(0.1, 1.5, 1, top + 1, -0.1, { nu: 1, nv: 34, col: shade(teal, 0.72), line: 0.05, use: 3 }), f.rect('metal', 1.5, f.len, 0, top + 3.4, 0, grey), f.rect('metal', 0, 1.5, top + 1, top + 3.4, 0, grey), f.rect('metal', 0, 1.5, 0, 1, 0, grey), k.detail(() => { for (let y = 3.8; y < top; y += 2.8) f.box('metal', 0.1, 1.5, y, y + 0.35, -0.1, 0.02, grey); }); }
      else f.rect('metal', 0, f.len, f.n[0] < -0.5 ? y0 : 0, top + 3.4, 0, grey);
      f.box('metal', 0, f.len, top + 3.3, top + 3.5, -0.3, 0.08, STEEL);
    }
    k.cap('conc', r, top + 3.2, L(146, 146, 142)); }

  // ---- the garden on the podium: shrubs and small pines along its edge
  const G = front.part(0, front.len, -2.4);
  hedge(k, G.xz(0.5), G.xz(G.len - 3), y0, 1.2, 760, 1.9), k.detail(() => [0.12, 0.3, 0.55, 0.68, 0.86].forEach((q, i) => { const p = G.xz(G.len * q, -1.2); k.pine(p[0], y0 - 0.2, p[1], 4.2 + (i % 3) * 0.8, 770 + i); }));
  // ---- towards the tracks: a fence of ribbed sheet, a site office behind it
  const f0 = front.xz(-11, 4.4), f1 = front.xz(front.len + 1.4, 4.4), f2: V2 = [3748, 2636.5];
  for (const [a, b] of [[f0, f1], [f1, f2]]) {
    const q = new Face(k, a, b), n = Math.round(q.len / 0.42), w = q.len / n, zinc = L(122, 132, 138);
    for (const e of [q, new Face(k, b, a)]) e.rect('metal', 0, e.len, 0, 2.7, 0, L(122, 132, 138, 0.42, 0));
    k.detail(() => { for (let i = 0; i < n; i++) q.box('metal', i * w, i * w + w * 0.5, 0.05, 2.7, 0, 0.05, shade3(zinc, 0.94 + ((i >> 3) % 3) * 0.06)); for (let u = 0; u < q.len; u += 2.4) q.box('metal', u, u + 0.06, 0, 2.75, -0.12, -0.02, STEEL); });
  }
  { const q = new Face(k, front.xz(-10.4, 3.5), front.xz(-1, 3.5)), r = [q.xz(0), q.xz(q.len), q.xz(q.len, -2.6), q.xz(0, -2.6)], cream = L(168, 168, 146, 1.2, 0);
    k.block('metal', r, 0.2, 3.1, cream), k.cap('metal', r, 3.1, L(120, 124, 120, 0.4, 0)); for (const e of k.faces(r)) e.box('metal', 0, e.len, 3, 3.2, -0.05, 0.1, L(138, 140, 126));
    for (const u of [2, 6.2]) q.glass(u, u + 1.3, 1.3, 2.4, 0.03, { nu: 2, nv: 1, col: dim, line: 0.07, use: 0 }); }
}
const shade3 = (l: ReturnType<typeof L>, s: number) => ({ col: shade(l.col, s), aux: l.aux });
