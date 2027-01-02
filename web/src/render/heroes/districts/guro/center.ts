// The printers' block by the overpass of 경인로 (eleven floors): pale panels at its corners, dark green glass with pairs of black strips
// between them, a trellis of steel standing out along its head, and apart from it a shaft as high as the block with the name down it.
import { inset, rgb, rng, shade, type Face, type Kit, type V2 } from '../../kit';
import { apron, awning, bicycle, bollards, camera, coping, DARK, down, drain, front, hall, hut, L, meters, post, rail, roofRow, service, shops, skin, slat, STEEL, strip, topGear, turned } from './parts';
import { shut } from '../ydp/fittings';

const TILE = rgb(178, 180, 184), GLASS = rgb(38, 52, 51), BLACK = rgb(30, 34, 36), H = 53, GF = 5.2, N = 10, h = (H - GF) / N;
/** A stretch of panel wall with a small window a floor, deep in it. */
function panel(k: Kit, f: Face, u0: number, u1: number, y0: number, y1: number, n: number) {
  const s = (y1 - y0) / n, m = Math.max(1, Math.floor((u1 - u0) / 3.4)), w = (u1 - u0) / m, hs = Array.from({ length: n * m }, (_, i) => { const a = u0 + (i % m) * w + w * 0.3, y = y0 + Math.floor(i / m) * s + 1.3; return { u0: a, u1: a + Math.min(1.7, w * 0.5), y0: y, y1: y + 1.35 }; });
  f.wall('stone', u0, u1, y0, y1, hs, L(TILE, 1.8, 0.6));
  for (const q of hs) f.glass(q.u0, q.u1, q.y0, q.y1, -0.22, { nu: 2, nv: 1, col: GLASS }), f.reveal('stone', q, 0.22, L(shade(TILE, 0.8)));
  k.detail(() => { for (const q of hs) f.box('metal', q.u0 - 0.06, q.u1 + 0.06, q.y0 - 0.08, q.y0, 0, 0.1, L(shade(TILE, 0.72))); });
}
/** A front: panels at both ends, glass between, pairs of black strips down it. */
function side(k: Kit, f: Face, seed: number, end = 4) {
  const l = f.len; if (l < 9) { panel(k, f, 0, l, GF, H, N); return; }
  panel(k, f, 0, end, GF, H, N), panel(k, f, l - end, l, GF, H, N);
  skin(f, end, l - end, GF, H - 1.2, { n: N, glass: GLASS, w: 1.45, band: 0.22, out: 0.12, col: rgb(120, 130, 128), rows: 3, seed, open: 0.07 });
  f.box('stone', end, l - end, H - 1.2, H, -0.2, 0.12, L(TILE, 1.8, 0.6));
  const m = Math.max(1, Math.round((l - end * 2) / 15));
  for (let i = 0; i < m; i++) { const c = end + ((i + 0.5) * (l - end * 2)) / m; for (const e of [-3.6, 2]) f.box('metal', c + e, c + e + 1.6, GF, H - 1.2, 0, 0.16, L(BLACK, 1.6, h / 2)); f.rect('metal', c - 1.95, c - 0.8, GF, H - 1.2, 0.05, L(rgb(70, 82, 80), 0, 0.14)); k.detail(() => { for (let j = 0; j < N; j++) f.box('metal', c - 1.95, c - 0.8, GF + j * h + 0.1, GF + j * h + 0.2, 0.05, 0.5, L(STEEL)), f.box('metal', c - 1.95, c - 0.8, GF + j * h + 1.1, GF + j * h + 1.16, 0.44, 0.5, L(STEEL)); }); }
}
export function centerBlock(k: Kit) {
  const P: V2[] = [[-2510.9, 4958.9], [-2483.1, 5027.7], [-2520.9, 5044.4], [-2530.7, 5021.2], [-2524.9, 5018.8], [-2533.3, 4997.3], [-2539.7, 4999.8], [-2546.2, 4984.9], [-2549.7, 4976.6], [-2545.9, 4975]], R = rng(3);
  for (const f of k.faces(P)) {
    const l = f.len, east = f.n[0] > 0.85 && l > 60, north = f.n[1] < -0.8 && l > 30, south = f.n[1] > 0.8 && l > 30;
    side(k, f, 11 + Math.round(l), l < 20 ? 2.4 : 4.4); coping(f, H, L(shade(TILE, 0.72)), 0.7);
    if (east || north) {
      // the trellis: two rails on brackets, a slat every 1.5 m between them
      k.detail(() => { for (let u = 0.6; u < l; u += 1.5) f.box('metal', u - 0.06, u + 0.06, H + 1.7, H + 1.85, -0.3, 2.1, L(STEEL)); });
      slat(f, -0.4, l + 1.8, H + 1.6, H + 2, 1.9, 2.2, L(STEEL)), slat(f, -0.4, l + 0.4, H + 1.6, H + 2, -0.4, -0.1, L(STEEL)); for (let u = 1; u < l; u += 7.6) f.box('metal', u - 0.15, u + 0.15, H - 1.5, H + 1.7, 0, 0.4, L(STEEL)), k.bar('metal', f.at(u, H - 1, 0.3), f.at(u, H + 1.6, 2), 0.14, 0.14, L(STEEL));
    }
    if (east) {
      // (seen from the yard its south end is on the left) the way in under a slab, a print shop and a canteen, then the glass vault over the ramp and the loading bay
      const V = l - 32, W = l - 12;
      shops(k, f, l - 46, V, GF, 2, ['office', 'cafe'], ['gu_print', 'gu_lunch'], 21, { look: L(TILE, 1.2, 0.6) });
      hall(f, l - 58, l - 46, 0.05, 4, { d: -0.9, deep: 7, doors: [l - 54, l - 50], lifts: 3, gates: 0, desk: l - 48, lights: 'lines', floor: rgb(150, 146, 138), wall: rgb(170, 164, 152), ceil: rgb(206, 204, 198), col: rgb(60, 64, 66), seed: 22, people: 0 }); f.box('stone', l - 58, l - 46, 4, GF, -0.9, 0.05, L(TILE, 1.8, 0.6)), awning(k, f, l - 57, l - 47, 3.9, 0.3, 2.6, L(DARK, 2, 0), 1.2); f.letters('gu_center', l - 52, 4.3, 0.55, { col: rgb(60, 72, 92), d: 0.07, t: 0.07, day: 0.12, night: 1.4 });
      f.rect('stone', W, l, -0.5, GF, 0, L(TILE, 1.8, 0.6)), f.rect('stone', 0, l - 58, -0.5, GF, 0, L(TILE, 1.8, 0.6)), f.rect('conc', V, W, 0, GF, -3, L(rgb(96, 98, 98), 2, 1)), f.box('stone', V, W, 4.1, GF, -3, 0.02, L(TILE, 1.8, 0.6));
      for (const u of [V + 0.4, V + 6.8, V + 13.5, W]) f.box('stone', u - 0.35, u + 0.35, 0, 4.1, -0.9, 0.05, L(shade(TILE, 0.8), 0.7, 0.6));
      const g = rgb(58, 84, 76), ARC = 8, q = (t: number): [number, number] => [4.4 - 4.2 * Math.cos(t * 1.5708), 2.2 + 2.5 * Math.sin(t * 1.5708)], v0 = V + 1.6, v1 = W - 0.4;
      for (let i = 0; i < ARC; i++) { const [d0, y0] = q(i / ARC), [d1, y1] = q((i + 1) / ARC); for (const e of [0, 1]) { const a = e ? v1 : v0, b = e ? v0 : v1; k.quad('metal', f.at(a, y0, d0), f.at(b, y0, d0), f.at(b, y1, d1), f.at(a, y1, d1), { col: shade(g, 0.9 + 0.2 * R()), aux: [1.2, 0.8, 0] }); } k.detail(() => { for (let u = v0; u < v1 + 0.1; u += 2.2) k.bar('metal', f.at(u, y0, d0), f.at(u, y1, d1), 0.09, 0.09, L(STEEL)); }); }
      for (let u = v0; u < v1 + 0.5; u += 4.4) k.bar('metal', f.at(u, 0, 0.25), f.at(u, 2.3, 0.25), 0.12, 0.12, L(STEEL)); f.box('stone', v0, v1, 0, 0.9, 0.15, 0.4, L(rgb(132, 130, 124), 1.2, 0));
      k.detail(() => {
        f.letters('gu_parcel', V + 9, 4.4, 0.45, { col: rgb(60, 66, 72), d: 0.05, t: 0.05 }); f.box('metal', V + 1, W - 1, 3.55, 3.75, -0.7, -0.5, L(rgb(170, 138, 52), 0.5, 0)); f.pic('gu_let', 9, 13, 1.1, 2.3, 0.04, 0.1, 0, 'sign'); camera(f, l - 45.6, 3.9, 0.1), camera(f, l - 58.6, 3.9, 0.1);
        // the gate of the car park: its box and arm, the ticket post
        f.box('metal', l - 10.1, l - 9.6, 0, 1.15, 6.2, 6.65, L(rgb(190, 190, 186))), k.bar('metal', f.at(l - 9.9, 1, 6.4), f.at(l - 9.9, 1, 10.4), 0.09, 0.05, L(rgb(176, 84, 52))), f.box('metal', l - 8.8, l - 8.2, 0, 2.2, 6.1, 6.5, L(rgb(206, 208, 206)));
        for (let i = 0; i < 4; i++) { const p = f.xz(11 + i * 0.7, 1.1); bicycle(k, p[0], p[1], 0.4, [rgb(80, 104, 120), rgb(150, 84, 60), rgb(70, 74, 78)][i % 3]); }
      });
      apron(k, f, 5.4, rgb(122, 122, 118), 0.8, 0, V - 0.5), strip(k, f, l - 45, V - 0.6, 3.4, 4.8, 31, { trees: 2, th: 5.5 }), strip(k, f, 1, 14, 3.4, 4.8, 32, { trees: 2, th: 5.5 });
    } else if (north) { shops(k, f, 4.4, l - 4.4, GF, 4, ['office', 'cafe', 'market', 'office'], ['gu_realty', 'gu_cafe', 'gu_gg24', 'gu_print'], 41, { look: L(TILE, 1.2, 0.6) }); for (const [a, b] of [[0, 4.4], [l - 4.4, l]]) f.rect('stone', a, b, -0.5, GF, 0, L(TILE, 1.8, 0.6)); k.detail(() => meters(f, 1, 1.2, 3)); }
    else { f.rect('stone', 0, l, -0.5, GF, 0, L(TILE, 1.8, 0.6)); if (l > 9) service(k, f, GF, { at: south ? 6 : 2, col: shade(TILE, 0.7) }); if (south) for (let i = 0; i < 4; i++) { const a = 18.5 + i * 4.6; f.glass(a, a + 3.4, 1.1, 3.9, -0.02, { nu: 3, nv: 1, col: GLASS }), k.detail(() => f.box('metal', a - 0.06, a + 3.46, 1, 1.1, 0, 0.12, L(shade(TILE, 0.7)))); } drain(f, l - 0.4, GF, H, 0, shade(TILE, 0.75)); }
  }
  // the roof: brown boards, the green court on the south-east, houses over the two lifts, the mast at the north-east corner
  k.cap('conc', inset(P, 0.7), H - 1.3, L(rgb(118, 88, 68))), k.ring('conc', inset(P, 0.7).reverse(), H - 1.3, H, L(rgb(150, 152, 150), 2, 0));
  const e = k.faces(P).find((f) => f.n[0] > 0.85 && f.len > 60)!; topGear(k, [e.xz(48, -5), e.xz(72, -5), e.xz(72, -23), e.xz(48, -23)], H - 1.3, 5, { h: 4.6, col: rgb(168, 170, 168) });
  const gq: V2[] = [e.xz(8, -3), e.xz(34, -3), e.xz(34, -13), e.xz(8, -13)]; k.cap('conc', gq, H - 1.24, L(rgb(62, 118, 88))), k.detail(() => { for (const f of k.faces(gq)) { f.rect('metal', 0, f.len, H - 1.2, H + 1.6, 0, L(rgb(80, 120, 96), 0.12, 0.12, 1)); for (let u = 0; u <= f.len; u += 3.2) f.box('metal', u - 0.04, u + 0.04, H - 1.2, H + 1.7, -0.05, 0.05, L(rgb(66, 96, 80))); } });
  hut(k, e, 24, -23, 5, 4, H - 1.3, 5.2, L(rgb(150, 154, 152), 2, 1)); roofRow(k, e, 28, 46, H - 1.3, -18, 61, { units: 8 });
  const mq = e.xz(e.len - 1, -1); k.tube('metal', mq[0], mq[1], 0.35, H, H + 5, L(STEEL), 10), k.tube('metal', mq[0], mq[1], 0.14, H + 5, H + 10.5, L(STEEL), 8);
  // the shaft with the name: panels in courses, pale bands every sixth, letters turned down it on its east and south sides
  const E = e.len, s0 = e.xz(50.4, 18.2), sh = turned(s0, 3.7, 4.4, Math.atan2(e.n[1], e.n[0])), SH = 57;
  for (const f of k.faces(sh)) {
    f.rect('metal', 0, f.len, -0.5, SH, 0, L(rgb(160, 164, 172), 1.25, 0.95)); for (let y = 8; y < SH; y += 8.2) f.box('metal', -0.03, f.len + 0.03, y, y + 0.5, -0.1, 0.05, L(rgb(196, 198, 200))); f.box('metal', -0.05, f.len + 0.05, SH, SH + 0.2, -0.3, 0.08, L(rgb(120, 124, 130)));
    const wide = f.len > 6; down(k, f, 'gu_center', f.len * (wide ? 0.62 : 0.56), SH - 2, wide ? 2.5 : 2, rgb(52, 74, 104)), down(k, f, 'gu_center2', f.len * (wide ? 0.25 : 0.2), SH - 2, wide ? 1.15 : 0.95, rgb(52, 62, 78));
  }
  k.cap('conc', sh, SH, L(rgb(120, 122, 124)));
  bollards(k, e.xz(E - 8.4, 11.4), e.xz(E - 8.4, 17.6), 4), rail(k, e.xz(E - 26, 19), e.xz(E + 1, 19)); { const p = e.xz(E - 10.5, 10); post(k, p[0], p[1], 5.2, 0.3); } strip(k, e, E - 16, E - 1, 15.6, 17.6, 33, { trees: 3, th: 6.4 });
  // the low store behind it, along the lane
  const an: V2[] = [e.xz(33.6, 14.6), e.xz(45.9, 14.6), e.xz(45.9, 21.9), e.xz(33.6, 21.9)]; for (const f of k.faces(an)) { f.rect('metal', 0, f.len, -0.5, 4.2, 0, L(rgb(150, 154, 156), 0.9, 0)), f.box('metal', -0.1, f.len + 0.1, 4, 4.4, -0.3, 0.25, L(rgb(96, 102, 106))); if (f.n[0] < -0.8 && f.len > 9) { for (const u of [1, 5.2, 9]) shut(f, u, u + 3, 0, 3, 0.05, rgb(126, 132, 134), 5 + Math.round(u)); k.detail(() => f.letters('gu_print', f.len / 2, 3.25, 0.5, { col: rgb(70, 78, 92), d: 0.06, t: 0.05 })); } } k.cap('metal', an, 4.3, L(rgb(120, 126, 128), 0.5, 0));
}
