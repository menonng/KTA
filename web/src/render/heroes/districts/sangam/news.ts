// 상암: the news channel's building, two glass slabs and a round tower of white fins that hold a narrow yard between them,
// over a low curved foot of pale stone.
import { type Kit, rgb, rng, type V2 } from '../../kit';
import { DARK, edge, every, L, shops, skin, type Skin, STEEL, top, WHITE } from './parts';
import { planter } from '../itaewon/extras';

const R: V2[] = [[-2902.34, -2427.59], [-2930.78, -2394.66], [-2936.29, -2386.2], [-2950.12, -2392.28], [-2946.1, -2397.8], [-2952.52, -2401.45], [-2955.89, -2397.75], [-2960.05, -2403.88], [-2962.51, -2408.38], [-2963.28, -2412.98], [-2962.99, -2417.89], [-2952.13, -2429.76], [-2950.13, -2427.84], [-2928.34, -2449.32], [-2922.62, -2444.86]];
const LOW: V2[] = [[-2883.56, -2428.44], [-2920.05, -2383.05], [-2923.27, -2379.48], [-2925.48, -2378.33], [-2928, -2377.78], [-2930.07, -2377.87], [-2933.43, -2379.29], [-2935.58, -2381.43], [-2936.29, -2386.2], [-2930.78, -2394.66], [-2902.3, -2427.6], [-2889.2, -2433.58]];
export function news(k: Kit) {
  const H = 74.5, HT = 76, rnd = rng(4);
  const sea: Skin = { fh: 4, band: 1, pane: 1.5, col: rgb(58, 104, 132), bandCol: rgb(120, 146, 160), mix: 0.2, line: 0.035 }, green: Skin = { fh: 4, band: 0.9, pane: 1.5, col: rgb(66, 98, 102), bandCol: rgb(92, 120, 122), mix: 0.14 };
  const SE = edge(k, R, 0), NW = edge(k, R, 12), NE = edge(k, R, 14), N2 = edge(k, R, 13);
  skin(SE, 0, SE.len, 16, H, 0, sea, 1), skin(NW, 0, NW.len, 8, H, 0, green, 2), skin(N2, 0, N2.len, 6, H, 0, { ...green, col: rgb(40, 74, 76) }, 3);
  skin(edge(k, R, 1), 0, edge(k, R, 1).len, 16, H, 0, sea, 4), skin(edge(k, R, 2), 0, edge(k, R, 2).len, 8, H, 0, { ...sea, col: rgb(50, 84, 100) }, 5), skin(edge(k, R, 3), 0, edge(k, R, 3).len, 8, H, 0, green, 6);
  // ---- the end to 상암산로: dark glass, a folded wall leaning across it, a white frame of two columns of windows
  skin(NE, 0, NE.len, 16, H, 0, { ...sea, col: rgb(34, 58, 64), bandCol: rgb(46, 72, 78) }, 7);
  { const a = NE.len - 9, b = NE.len - 0.4; NE.box('metal', a, b, H - 3.5, H + 1, 0, 1.3, L(WHITE, 1.5, 1.5)); for (const u of [a, (a + b) / 2, b]) NE.box('metal', u - 0.25, u + 0.25, 16, H - 3.5, 0, 1.3, L(WHITE, 1.5, 0)); for (let y = 16; y < H - 4; y += 4) NE.box('metal', a, b, y, y + 0.5, 0, 1.25, L(WHITE, 1.5, 0), true);
    const P = (u: number, y: number, d: number) => NE.at(u, y, d), dk = L(rgb(40, 66, 70), 0.035, 0.03); k.quad('glass', P(1, 16, 0.1), P(a - 4, 16, 2.6), P(a - 7, H, 2.2), P(1, H, 0.1), dk, [[0, 0], [8, 0], [6, 29], [0, 29]]), k.quad('metal', P(a - 4, 16, 2.6), P(a, 16, 0), P(a - 1, H, 0), P(a - 7, H, 2.2), L(rgb(64, 76, 80), 1.5, 4)), k.tri('metal', P(1, H, 0.1), P(a - 7, H, 2.2), P(a - 1, H, 0), L(DARK)), k.quad('metal', P(1, 16, 0.1), P(a, 16, 0), P(a - 4, 16, 2.6), P(a - 4, 16, 2.6), L(DARK)); }
  // ---- the round tower: glass behind white upright fins, a ring beam, an open crown
  for (let i = 4; i <= 11; i++) {
    const f = edge(k, R, i);
    skin(f, 0, f.len, 6.5, HT - 4, 0, { fh: 4, band: 1.1, pane: 1.2, col: rgb(58, 82, 90), bandCol: rgb(96, 112, 114) }, 20 + i);
    for (const u of every(0, f.len, Math.max(1, Math.round(f.len / 1.15)), true)) f.box('metal', u - 0.12, u + 0.12, 6.5, HT, 0.15, 0.85, L(rgb(172, 177, 178)));
    for (const y of [6.3, 26, 46, HT - 4, HT - 0.4]) f.box('metal', 0, f.len, y, y + 0.4, 0, 0.9, L(WHITE), true);
    k.detail(() => { for (let y = 10.5; y < HT - 5; y += 4) f.box('metal', 0, f.len, y, y + 0.14, 0, 0.6, L(STEEL), true); });
  }
  // ---- the foot: pale stone in a curve, slits, a shop window, the yard's glass
  const pale = L(rgb(156, 156, 152), 1.2, 0.6);
  LOW.forEach((_, i) => {
    if (i === 8 || i === 9) return;
    const f = edge(k, LOW, i);
    if (f.len < 12) return void f.rect('stone', 0, f.len, -1.5, 16, 0, pale);
    f.rect('stone', 0, f.len, 5, 16, 0, pale), shops(k, f, 0, f.len, 4.6, ['cafe', 'bank', 'bakery', 'market', 'office'], 30 + i, { d: -0.5, door: 12 }), f.box('stone', 0, f.len, 4.6, 5, -0.6, 0.1, pale);
    k.detail(() => { for (let u = 3; u < f.len - 3; u += 5.5 + rnd() * 3) { const h = { u0: u, u1: u + 0.8 + rnd() * 1.6, y0: 7 + rnd() * 2, y1: 11 + rnd() * 2.5 }; f.glass(h.u0, h.u1, h.y0, h.y1, 0.02, { nu: 1, nv: 2, col: rgb(52, 70, 80), line: 0.05 }), f.frame(h, 0, 0.07, 0.07, L(DARK)); } f.wash(1, f.len - 1, 5.1, 12, 0.03, rgb(96, 84, 62)); });
  });
  k.roof('stone', LOW, 16, 0.9, 0.35, pale, L(rgb(104, 108, 98), 1.2, 1.2));
  for (const i of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]) { const f = edge(k, R, i); f.len > 5 ? shops(k, f, 0, f.len, i === 12 ? 7.6 : 6.1, ['lobby', 'cafe', 'lobby', 'office'], 40 + i, { door: 10, post: 1.9 }) : (f.rect('stone', 0, f.len, -1.5, 0.1, 0, pale), f.glass(0, f.len, 0.1, 6.4, 0, { nu: Math.ceil(f.len / 1.3), nv: 2, col: rgb(66, 92, 98), use: 2 })); }
  NW.box('metal', -0.5, NW.len, 7.6, 8, 0, 2.2, L(rgb(150, 156, 156), 1.5, 0), true), NW.glass(1.5, NW.len - 1.5, 9, 14.5, 0.06, { nu: 12, nv: 3, col: rgb(72, 128, 126), line: 0.06, dark: false, use: 2 });
  // ---- the name: high where slab and round tower meet; on the far side too
  NW.letters('sangam_news', 5.2, H - 3.2, 2.1, { col: rgb(212, 214, 212), side: rgb(70, 92, 94), d: 0.1, t: 0.2, day: 0.15, night: 1.25 });
  SE.letters('sangam_news', SE.len - 7, H - 3.2, 2, { col: rgb(212, 214, 212), side: rgb(70, 92, 104), d: 0.1, t: 0.2, day: 0.15, night: 1.25 });
  { const f = edge(k, LOW, 0); f.letters('sangam_news_f', f.len / 2, 13.4, 1.1, { col: rgb(88, 92, 94), d: 0.05, t: 0.1, day: 0.02, night: 0.9 }); }
  top(k, [R[0], R[1], R[2], R[3], R[4], R[12], R[13], R[14]], H, 8, { plant: 6, col: rgb(120, 146, 152) }), k.cap('conc', [R[4], R[5], R[6], R[7], R[8], R[9], R[10], R[11], R[12]], HT - 4, L(rgb(112, 114, 110), 1.2, 1.2));
  k.detail(() => { for (let i = 0; i < 4; i++) planter(k, NW, 2 + i * 7.4, 7 + i * 7.4, 5, 6.2, 0, 0.5, L(rgb(142, 140, 134), 1.2, 0), 80 + i * 12); });
}
