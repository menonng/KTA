// What gathers on a street of shops over the years: posters, notices and price cards, clothes hung
// from the awning, loudspeakers and cameras, letters on the upstairs glass, cables, meters, ducts
// and the outdoor units with their lines, dishes and sheds on the roofs, dark runs under the sills.
// Counts follow what the street's photographs show; places are drawn from the shop's own numbers.
import { F } from './tex';
import type { Mat, MB, P3 } from './geo';
import { count } from './tally';
import { garment, type Out } from './goods';
import type { Site } from './build';

type R = () => number;
const pick = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
const WEAR = ['#e9e4da', '#2b2e35', '#c9a98a', '#6f8fae', '#b9646a', '#7d9b7a', '#e3c15c', '#8a7ab0', '#d9d6d0', '#41546e'];

/** One of the sixteen posters, or of the sixty-four small notices, as a tile of its layer. */
const poster = (r: R): [number, number, number, number] => {
  const i = Math.floor(r() * 8) / 8, j = Math.floor(r() * 2) / 2;
  return [i, j, i + 0.125, j + 0.5];
};
const notice = (r: R): [number, number, number, number] => {
  const i = Math.floor(r() * 8) / 8, j = Math.floor(r() * 8) / 8;
  return [i, j, i + 0.125, j + 0.125];
};
/** Posters and notices over a pane or a pier between u0 and u1 at depth o. */
export function papers(m: MB, r: R, u0: number, u1: number, y: number, o: number, n: number, glow = 0.12) {
  const W = u1 - u0;
  for (let i = 0; i < n; i++) {
    const big = W > 0.5 && r() < 0.45, w = big ? 0.36 + r() * 0.14 : 0.13 + r() * 0.1, h = big ? w * 2 * 0.72 : w * (0.9 + r() * 0.4);
    if (w > W - 0.04) continue;
    count(big ? 'posters' : 'notices');
    const u = u0 + 0.02 + r() * (W - w - 0.04), v = y + (big ? 0.75 + r() * 0.35 : 0.85 + r() * 0.95);
    m.m({ l: big ? F.POSTER : F.NOTICE, glow }).face(u, v, u + w, v + h, o + i * 0.0012, big ? poster(r) : notice(r));
  }
}

const CLOTHY = ['clothes', 'bags', 'shoes'], GLASSY = ['bakery', 'office', 'salon', 'laundry', 'pharmacy', 'cosmetics', 'estate', 'cafe', 'food', 'pub', 'cvs', 'piercing', 'pet'];

/** Everything about a shop's opening that is neither its goods nor its sign. */
export function dressShop(S: Site, o: Out, k: string, b: { a: number; b: number; u0: number; u1: number; y: number; top: number; hg: number; D: number; door: number[]; open: string; glow: number }, r: R) {
  const m = S.skin, nr = S.near, W = b.u1 - b.u0, { u0, u1, y, top } = b;
  // the loudspeaker, a camera, the switch box with its conduit up the pier
  if (r() < 0.55) {
    const u = r() < 0.5 ? u0 + 0.12 : u1 - 0.12;
    count('loudspeakers');
    nr.m({ l: F.METAL, c: '#1d1e20' }).box(u - 0.09, top - 0.36, -0.06, u + 0.09, top - 0.06, 0.12, 'b').m({ l: F.METAL, c: '#3a3b3e' }).face(u - 0.07, top - 0.33, u + 0.07, top - 0.09, 0.123);
  }
  camera(nr, r() < 0.5 ? b.a + 0.16 : b.b - 0.16, b.hg - 0.16, 0.05);
  {
    const u = r() < 0.5 ? b.a + 0.07 : b.b - 0.07;
    count('meters and boxes');
    m.m({ l: F.METAL, c: '#9fa3a4' }).box(u - 0.06, y + 1.25, 0.03, u + 0.06, y + 1.5, 0.12, 'b').bar([u, y + 1.5, 0.06], [u, b.hg, 0.06], 0.011);
  }
  // glass: posters, opening hours, no smoking, cards taken; a mat at the door
  if (b.open === 'glass' || b.open === 'door') {
    for (const [p, q] of [[u0, b.door[0]], [b.door[1], u1]]) if (q - p > 0.25) papers(nr, r, p + 0.04, q - 0.04, y, -0.06, b.open === 'door' ? 1 : 2 + Math.floor(r() * 3 + (q - p)));
    const [p, q] = b.door;
    if (q - p > 0.6) count('door mats');
    if (q - p > 0.6) nr.m({ l: F.CLOTH, c: k === 'cosmetics' ? '#2f5a35' : '#3a3633' }).flat(p, q, 0.02, 0.62, S.ground(...nr.xz((p + q) / 2, 0.35)) + 0.045);
  }
  if (b.open === 'open') {
    // papers on the inner side walls, seen aslant
    for (const [u, d] of [[u0 - 0.09, 1], [u1 + 0.09, -1]] as const) for (let i = 0; i < 2; i++) {
      const w = 0.36, z = -0.25 - i * 0.5 - r() * 0.15, v = y + 1.15 + r() * 0.35;
      count('posters');
      nr.m({ l: F.POSTER, glow: 0.4 * b.glow }).side(u, v, v + 0.52, z - w, z, d, poster(r));
    }
    // price cards hung on threads over the goods
    for (let u = u0 + 0.35; u < u1 - 0.3; u += 0.75 + r() * 0.5) {
      count('price cards');
      const v = top - 0.42 - r() * 0.2, w = 0.24 + r() * 0.12;
      nr.m({ l: F.METAL, c: '#c9c9c6' }).bar([u, v + 0.22, -0.12], [u, top, -0.12], 0.003).m({ l: F.NOTICE, glow: 0.35 }).face(u - w / 2, v, u + w / 2, v + 0.22, -0.115, notice(r)).face(u - w / 2, v, u + w / 2, v + 0.22, -0.125, notice(r), -1);
    }
  }
  if (k === 'clothes' && W > 1.8) {
    // tee-shirts and dresses hung along the opening's edge, dummies in caps on a shelf at the back
    nr.m({ l: F.METAL, c: '#8d8f92' }).bar([u0, top - 0.06, 0.02], [u1, top - 0.06, 0.02], 0.012);
    const mid = (u0 + u1) / 2;
    for (let u = u0 + 0.28; u < u1 - 0.2; u += 0.46 + r() * 0.16) {
      if (Math.abs(u - mid) < 0.55 || r() < 0.18) continue;
      const long = r() < 0.3;
      count('garments hung high');
      nr.sub(u, 0, 0.02, (r() - 0.5) * 0.5, () => garment(nr, top - 0.09, long ? 1.02 : 0.66, pick(r, WEAR), long));
    }
    if (b.D > 1.6) for (let u = u0 + 0.4; u < u1 - 0.3; u += 0.62) count('capped dummies'), nr.sub(u, y + 1.98, -b.D + 0.3, 0, () => torso(nr, r));
  }
  if (CLOTHY.includes(k) && r() < 0.7) {
    // clear sheeting drawn to the sides
    for (const [u, d] of [[b.a + 0.05, 1], [b.b - 0.05, -1]] as const) {
      if (r() < 0.35) continue;
      count('rain sheets');
      for (let i = 0; i < 4; i++) {
        const z0 = 0.06 + i * 0.2, w0 = i % 2 ? 0.05 : 0, w1 = i % 2 ? 0 : 0.05;
        S.gl.m({ l: F.LIT }).quad([u + d * w0, y + 0.12, z0], [u + d * w1, y + 0.12, z0 + 0.2], [u + d * w1, top + 0.02 - 0.05 * i, z0 + 0.2], [u + d * w0, top + 0.02 - 0.05 * (i - 1), z0]);
      }
      nr.m({ l: F.METAL, c: '#d5d8da' }).bar([u, top + 0.03, 0.05], [u, top - 0.18, 0.88], 0.01);
    }
  }
  if (GLASSY.includes(k) && r() < 0.5) {
    // a row of small cards along the head of the glass
    for (let u = u0 + 0.1; u < u1 - 0.3; u += 0.31) if (r() < 0.7) count('notices'), nr.m({ l: F.NOTICE, glow: 0.3 }).face(u, top - 0.3, u + 0.26, top - 0.08, -0.055, notice(r));
  }
  if (r() < 0.35 && W > 2.2 && b.open === 'open') {
    // a screen on the side wall playing colours
    count('screens');
    const c = pick(r, ['#5fb0e6', '#e67aa4', '#8fe0a0']);
    nr.m({ l: F.METAL, c: '#101113' }).box(u1 + 0.02, y + 1.5, -1.5, u1 + 0.1, y + 2.05, -0.6, 'br').m({ l: F.STRIPS, c, glow: 1.6 }).side(u1 + 0.018, y + 1.53, y + 2.02, -1.47, -0.63, -1, [0, 0, 0.6, 0.5]);
  }
  void o;
}
function camera(m: MB, u: number, y: number, o: number) {
  count('cameras');
  m.m({ l: F.METAL, c: '#efeeea' }).bar([u, y, o], [u, y - 0.05, o + 0.12], 0.012).bar([u, y - 0.05, o + 0.05], [u + 0.03, y - 0.1, o + 0.27], 0.032).m({ l: F.METAL, c: '#141516' }).bar([u + 0.03, y - 0.1, o + 0.27], [u + 0.032, y - 0.103, o + 0.28], 0.026);
}
/** A cut-off dummy in a tee-shirt and cap. */
function torso(m: MB, r: R) {
  m.m({ l: F.CLOTH, c: pick(r, WEAR) }).rings(0, 0, [[0, 0.15, 0.1], [0.26, 0.17, 0.11], [0.36, 0.19, 0.1], [0.43, 0.07, 0.05]], 8);
  m.m({ l: F.CLOTH, c: '#e6d8c4' }).rings(0, 0.01, [[0.41, 0.05, 0.05], [0.5, 0.07, 0.085], [0.6, 0.08, 0.095]], 8);
  const c = pick(r, WEAR);
  m.m({ l: F.CLOTH, c }).rings(0, 0.01, [[0.58, 0.09, 0.105], [0.66, 0.075, 0.09], [0.69, 0.001, 0.001]], 8).flat(-0.08, 0.08, 0.09, 0.2, 0.595).flat(-0.08, 0.08, 0.09, 0.2, 0.59, -1);
}

export const TENANT = ['네일', '타투', '보컬', '댄스', '스튜디오', '만화', '상담', '당구', '속눈썹', '헤어', 'PC', '사진', '요가', '학원'];
/** Letters of film on an upstairs pane; u0..u1, y0..y1 the glass, o its depth. */
export function glassLetters(o: Out, r: R, u0: number, u1: number, y0: number, y1: number, at: number) {
  const W = u1 - u0, h = Math.min(0.62, (y1 - y0) * 0.36);
  if (W < 0.9 || r() < 0.35) return;
  count('window letters upstairs');
  const w = pick(r, TENANT), ink = pick(r, ['#f4f3ee', '#f4f3ee', '#e8493a', '#f0c63a']);
  const q = o.sheet.get({ t: w, w: h * w.length * 0.95, h: 0.62, bg: ink, ink, k: 'letters' });
  const wide = Math.min(W * 0.92, h * w.length * 0.95), n = Math.max(1, Math.min(3, Math.floor(W / (wide + 0.9))));
  for (let i = 0; i < n; i++) {
    const c = u0 + (W * (i + 0.5)) / n;
    o.sg.m({ l: q.l, glow: 0.35 }).face(c - wide / 2, y0 + 0.12, c + wide / 2, y0 + 0.12 + h, at, q.t);
  }
}
/** Dark run down a wall from (u0..u1, y1), dying away at y0 and at its edges: the wall's own picture, shaded. */
export function run(m: MB, mat: Mat, u0: number, u1: number, y0: number, y1: number, k = 0.66) {
  const a = u0 + (u1 - u0) * 0.3, b = u0 + (u1 - u0) * 0.7, z = 0.004;
  count('stains');
  m.m(mat);
  m.quad([u0, y0, z], [a, y0, z], [a, y1, z], [u0, y1, z], undefined, [1, 1, k, 1]);
  m.quad([a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], undefined, [1, 1, k, k]);
  m.quad([b, y0, z], [u1, y0, z], [u1, y1, z], [b, y1, z], undefined, [1, 1, 1, k]);
}

/** Along a whole front: cables sagging from clamp to clamp over the signs, drains and conduits at
 * the joints between shops, meters, a service bracket, runs of dirt from the coping. */
export function dressFace(S: Site, mat: Mat, L: number, hg: number, h: number, r: R) {
  const m = S.near;
  for (let k = 0; k < 3; k++) {
    const y = hg + 0.02 + k * 0.05, z = 0.07 + k * 0.03, p: P3[] = [];
    for (let u = 0; u <= L + 0.01; u += Math.max(0.6, L / Math.ceil(L / 0.8))) p.push([Math.min(u, L), y - 0.1 * Math.abs(Math.sin((u / 2.4 + k * 0.3) * Math.PI)) * (0.5 + r()), z]);
    m.m({ l: F.METAL, c: pick(r, ['#1b1b1d', '#1b1b1d', '#d9d7d0']) });
    for (let i = 0; i + 1 < p.length; i++) m.bar(p[i], p[i + 1], 0.011 + k * 0.003);
  }
  for (let u = 0.5; u < L - 0.3; u += 4 + r() * 3) {
    // up to the eaves: a drain, a conduit, sometimes an exhaust
    const t = r();
    count(h > hg + 2 && t < 0.55 ? 'drain pipes' : h > hg + 2 && t < 0.75 ? 'kitchen ducts' : 'meters and boxes');
    if (h > hg + 2 && t < 0.55) m.m({ l: F.METAL, c: '#bfbeb8' }).tube([[u, hg + 0.05, 0.07], [u, h - 0.1, 0.07]], 0.045, 6);
    else if (h > hg + 2 && t < 0.75) m.m({ l: F.METAL, c: '#c4c8ca' }).tube([[u, hg + 0.25, 0.02], [u, hg + 0.25, 0.24], [u, hg + 0.6, 0.26], [u, h + 0.7, 0.26], [u, h + 0.95, 0.1]], 0.12, 8);
    else m.m({ l: F.METAL, c: '#8b8f90' }).bar([u, hg, 0.04], [u, h - 0.2, 0.04], 0.014).box(u - 0.14, hg + 0.35, 0, u + 0.14, hg + 0.75, 0.13, 'b');
  }
  for (let u = 0.3 + r(); u < L - 0.5; u += 1.1 + r() * 1.6) run(m, mat, u, u + 0.2 + r() * 0.5, Math.max(hg, h - 0.9 - r() * 1.6), h - 0.02, 0.62 + r() * 0.15);
  const u = L * (0.2 + r() * 0.6);
  count('service brackets'), count('cable runs', 3);
  m.m({ l: F.METAL, c: '#7b7f82' }).bar([u, h - 0.5, 0], [u, h - 0.4, 0.5], 0.02).bar([u - 0.18, h - 0.4, 0.5], [u + 0.18, h - 0.4, 0.5], 0.018);
  for (const d of [-0.14, 0, 0.14]) m.m({ l: F.PANEL, c: '#e9e6de' }).rings(u + d, 0.5, [[h - 0.38, 0.025, 0.025], [h - 0.3, 0.035, 0.035], [h - 0.26, 0.001, 0.001]], 6);
}

/** What stands on a roof of L x D metres at height y(o) (o negative going back). */
export function dressRoof(S: Site, L: number, D: number, y: (o: number) => number, flat: boolean, r: R) {
  let m = S.near;
  const area = L * D, at = (): [number, number] => [0.6 + r() * Math.max(0.1, L - 1.2), -0.7 - r() * Math.max(0.1, D - 1.4)];
  for (let i = 0; i < Math.min(8, area / 22); i++) {
    const [u, o] = at(), h = y(o), t = r();
    if (t < 0.24) {
      // a dish on its mast, leaning to the south-west sky
      count('satellite dishes');
      m.m({ l: F.METAL, c: '#b9bcbe' }).bar([u, h, o], [u, h + 0.75, o], 0.02);
      m.sub(u, h + 0.8, o, r() * 0.8, () => m.m({ l: F.PANEL, c: '#e9e9e6' }).quad([-0.36, -0.28, 0.1], [0.36, -0.28, 0.1], [0.42, 0.34, -0.16], [-0.42, 0.34, -0.16]).quad([0.36, -0.28, 0.09], [-0.36, -0.28, 0.09], [-0.42, 0.34, -0.17], [0.42, 0.34, -0.17]).m({ l: F.METAL, c: '#8c8f92' }).bar([0, -0.28, 0.1], [0, 0.02, 0.5], 0.012));
    } else if (t < 0.5) {
      // a turning cowl
      count('roof vents');
      m.m({ l: F.METAL, c: '#cdd1d3' }).rings(u, o, [[h, 0.14, 0.14], [h + 0.3, 0.14, 0.14], [h + 0.34, 0.24, 0.24], [h + 0.5, 0.29, 0.29], [h + 0.66, 0.2, 0.2], [h + 0.7, 0.001, 0.001]], 10);
    } else if (t < 0.68) {
      // lines of the outdoor units over the roof to the edge, bound in white lagging
      count('lagged lines');
      m.m({ l: F.PANEL, c: '#dedbd2' }).tube([[u, h + 0.35, o], [u + 0.2, h + 0.05, o * 0.8], [u + 0.1, h + 0.05, o * 0.4], [u + 0.3, y(-0.1) + 0.08, -0.1]], 0.035, 5);
    } else if (t < 0.82) {
      // a tarpaulin held down with blocks
      count('tarpaulins');
      const w = 0.9 + r() * 1.2, d = 0.8 + r(), c = pick(r, ['#2f66b0', '#2f66b0', '#8a8f86', '#3f7d59']);
      const g = (a: number, b: number): P3 => [u + a * w * 0.5, y(o + b * d * 0.5) + 0.05 + r() * 0.12, o + b * d * 0.5], P = [-1, 0, 1].map((b) => [-1, 0, 1].map((a) => g(a, b)));
      m.m({ l: F.CLOTH, c });
      for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) m.quad(P[q + 1][p], P[q + 1][p + 1], P[q][p + 1], P[q][p]);
      m.m({ l: F.CONC }).box(u - 0.2, h, o - 0.1, u + 0.2, h + 0.24, o + 0.1, 'd');
    } else {
      m.m({ l: F.PANEL, c: pick(r, ['#c9c4b6', '#7f8a8e', '#b5563f']) }).box(u - 0.3, h, o - 0.22, u + 0.3, h + 0.42, o + 0.22, 'd');
    }
  }
  if (flat && area > 40 && L > 3.4) {
    // the head of the stairs with its door
    count('roof sheds'), count('roof rails');
    m = S.skin;
    const u = L * (0.55 + r() * 0.2), o = -D * 0.62, h = y(o);
    m.m({ l: F.PLASTER, c: '#d9d5ca' }).box(u - 1.3, h, o - 1.5, u + 1.3, h + 2.35, o + 1.2, 'd').m({ l: F.ROOF, c: '#4d8a63' }).box(u - 1.42, h + 2.35, o - 1.62, u + 1.42, h + 2.47, o + 1.36, '').m({ l: F.METAL, c: '#7d8a90' }).box(u - 0.45, h, o + 1.2, u + 0.45, h + 1.95, o + 1.23, 'bd');
    // a rail round the front edge
    m.m({ l: F.METAL, c: pick(r, ['#3f7d59', '#8f9496']) });
    for (const v of [0.72, 0.98]) m.bar([0.1, y(-0.1) + v, -0.1], [L - 0.1, y(-0.1) + v, -0.1], 0.018);
    for (let x = 0.1; x < L; x += 1.4) m.bar([x, y(-0.1) + 0.4, -0.1], [x, y(-0.1) + 0.98, -0.1], 0.016);
  }
}

/** Scrawls and torn bills low on a blank wall. */
export function scrawl(S: Site, L: number, y: number, r: R) {
  if (L > 4) count('scrawls');
  if (L > 4) S.skin.m({ l: F.SCRAWL, c: pick(r, ['#2c2c33', '#a8323c', '#3a4f86']) }).face(L * 0.35, y + 0.75, L * 0.35 + Math.min(3.2, L * 0.4), y + 0.75 + Math.min(1.6, L * 0.2), 0.012, [0, 0, 1, 1]);
  papers(S.near, r, L * 0.12, L * 0.34, y, 0.012, 5, 0);
}
/** Small things that stand at a shop's corners. */
export const FILL = ['plant', 'crate', 'umbrellas', 'aframe', 'banner', 'stool', 'plant', 'banner'];
