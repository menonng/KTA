// 강남대로 between 강남역 and 신논현역 (docs/districts/gangnam.md 8): what stands along its kerbs in the photographs — the tall
// black media poles with their screens, long beds of shrubs with a timber seat on the shops' side, round slatted tubs, bins,
// glass shelters at the bus stops. Where each stands is in spots.ts (worked out from the map, clear of the carriageways).
import { Face, rgb, type Kit, type V2 } from '../../kit';
import { bench, L } from './parts';
import { BEDS, BINS, POLES, STOPS, TUBS } from './spots';

const BLACK = rgb(26, 27, 30), STEEL = rgb(120, 122, 124), RUSTY = rgb(58, 50, 46);
/** A wall through (x, z) along the kerb, `half` to each side, looking at the road (or at the shops). */
const wall = (k: Kit, x: number, z: number, yaw: number, half: number, back = false): Face => { const t: V2 = [Math.cos(yaw), -Math.sin(yaw)], a: V2 = [x - t[0] * half, z - t[1] * half], b: V2 = [x + t[0] * half, z + t[1] * half]; return back ? new Face(k, b, a) : new Face(k, a, b); };
export function street(k: Kit) {
  POLES.forEach(([x, z, yaw], i) => {
    // a slab of black glass eleven metres high: a screen on both faces, a small one to touch under it, a steel foot
    k.box('metal', x, 0, z, 0.72, 11, 0.21, yaw, L(BLACK, 0, 0)); k.box('metal', x, 0, z, 0.78, 0.5, 0.27, yaw, L(STEEL, 0, 0));
    for (const back of [false, true]) { const f = wall(k, x, z, yaw, 0.72, back); f.pic(`gn_pole${(i + (back ? 2 : 0)) % 4}`, 0.1, 1.34, 3.3, 10.6, 0.215, 1.3, 0, 'sign'); k.detail(() => { f.pic('gn_touch', 0.3, 1.14, 1.05, 1.95, 0.215, 0.9, 0, 'sign'); f.box('metal', 0.08, 1.36, 3.2, 3.28, 0.21, 0.24, L(STEEL)); f.box('metal', 0.5, 0.94, 10.75, 10.9, 0.21, 0.26, L(rgb(70, 72, 76))); }); }
    k.detail(() => k.box('lamp', x, 11, z, 0.5, 0.06, 0.1, yaw, L(rgb(150, 170, 200))));
  });
  k.detail(() => {
    BEDS.forEach(([x, z, yaw], i) => {
      // the bed: a low steel edge, shrubs and grasses, the long seat of timber on the shops' side with its rail
      const f = wall(k, x, z, yaw, 3.7, true); k.box('metal', x, 0, z, 3.7, 0.42, 0.55, yaw, L(RUSTY, 0, 0)); k.box('conc', x, 0.42, z, 3.6, 0.03, 0.45, yaw, L(rgb(70, 60, 50)));
      for (let q = 0; q < 6; q++) { const p = f.xz(0.7 + q * 1.2, -0.55 + (q % 2) * 0.2); k.shrub(p[0], 0.4, p[1], 0.55 + 0.25 * ((q * 7 + i) % 3) * 0.5, 300 + i * 7 + q); }
      bench(k, f.xz(0.5, 0.45), f.xz(6.9, 0.45), { wood: true }); f.box('metal', 0.3, 7.1, 0.78, 0.82, 0.02, 0.06, L(STEEL)); for (const u of [0.3, 3.7, 7.1]) f.box('metal', u - 0.03, u + 0.03, 0.42, 0.8, 0.01, 0.07, L(STEEL));
    });
    TUBS.forEach(([x, z], i) => { k.tube('metal', x, z, 0.62, 0, 0.55, L(RUSTY, 0.09, 0), 14); k.tube('conc', x, z, 0.56, 0.5, 0.56, L(rgb(70, 60, 50)), 12); k.shrub(x, 0.5, z, 0.62, 340 + i); if (i % 3 === 0) k.shrub(x + 0.2, 0.9, z - 0.1, 0.4, 350 + i); });
    BINS.forEach(([x, z]) => { k.tube('metal', x, z, 0.27, 0, 0.92, L(BLACK), 10); k.tube('metal', x, z, 0.29, 0.92, 0.98, L(STEEL), 10); k.tube('metal', x + 0.7, z, 0.27, 0, 0.92, L(rgb(52, 70, 84)), 10); });
  });
  STOPS.forEach(([x, z, yaw], i) => {
    // a shelter: a roof of dark steel on four posts, glass behind the seat, a lit board at one end
    const f = wall(k, x, z, yaw, 3.2, true), P = L(rgb(44, 46, 50));
    f.box('metal', -0.2, 6.6, 2.55, 2.7, -0.9, 0.9, P, true);
    k.detail(() => { for (const u of [0.05, 6.35]) for (const d of [-0.75, 0.75]) f.box('metal', u - 0.05, u + 0.05, 0, 2.55, d - 0.05, d + 0.05, P, true); f.rect('glass', 0.1, 4.6, 0.3, 2.3, -0.72, { col: rgb(120, 146, 150), aux: [0.02, 0.02, -1] }); bench(k, f.xz(0.6, -0.35), f.xz(4.2, -0.35), { wood: true }); });
    f.box('metal', 4.8, 6.3, 0.25, 2.4, -0.78, -0.62, P, true); f.pic(`gn_pole${(i + 1) % 4}`, 4.88, 6.22, 0.35, 2.3, -0.6, 1, 0, 'sign'); new Face(k, f.b, f.a).pic(`gn_pole${(i + 3) % 4}`, 0.18, 1.52, 0.35, 2.3, 0.8, 1, 0, 'sign');
  });
}
