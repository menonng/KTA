// What a shop shows through its glass, by trade: a café's bar at the window with stools, lamps on
// their flexes, a blackboard, jars on shelves; an eating place's tables; a clothes shop's rails and
// dummies; a convenience store packed to the ceiling; a salon's mirrors and chairs. And the people
// sitting and standing there. The large things go into the room's mesh and are seen from afar,
// the small ones near by only.
import { F } from './tex';
import type { MB } from './geo';
import { GOODS, type Out } from './goods';

type R = () => number;
const pick = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
const COAT = ['#2b2e35', '#e4dccb', '#7a5c44', '#59677a', '#8d8f8c', '#3d4a3c', '#c3a27a', '#6d3f41', '#d9d6cf', '#404a63'];
const HAIR = ['#17130f', '#2a1c13', '#3d281a', '#0f0f12', '#5a3b25'];
const LEG = ['#23262e', '#3b475c', '#54504a', '#1a1a1c', '#8b8274'];

export interface Box {
  u0: number; u1: number; y: number; H: number; D: number;
  door: [number, number];
  /** Top of the boarded foot of the glass over the floor. */
  foot: number;
}

/** A guest or the staff, facing out (turn with MB.sub): about 260 triangles, seen through glass. */
export function figure(m: MB, r: R, sit: boolean, seat = 0.45) {
  const c = pick(r, COAT), leg = pick(r, LEG), h = sit ? seat : 0.86, long = r() < 0.5;
  m.m({ l: F.CLOTH, c: leg, glow: 0.35 });
  for (const s of [-0.085, 0.085]) {
    if (sit) m.tube([[s, h + 0.07, 0], [s * 1.2, h + 0.08, 0.4], [s * 1.2, 0.08, 0.45]], 0.066, 6);
    else m.tube([[s, h + 0.05, 0], [s * 1.1, 0.45, 0.02], [s * 1.1, 0.07, 0]], 0.072, 6);
    m.m({ l: F.PANEL, c: '#e6e3dc', glow: 0.25 }).box(s * 1.2 - 0.045, 0, sit ? 0.38 : -0.08, s * 1.2 + 0.045, 0.085, sit ? 0.64 : 0.18, 'd').m({ l: F.CLOTH, c: leg, glow: 0.35 });
  }
  m.m({ l: F.CLOTH, c, glow: 0.4 }).rings(0, 0, [[h - (sit ? 0 : 0.12), 0.175, 0.125], [h + 0.2, 0.165, 0.115], [h + 0.42, 0.2, 0.125], [h + 0.53, 0.17, 0.1], [h + 0.58, 0.06, 0.055]], 9);
  const reach = r();
  for (const s of [-1, 1]) {
    const e = sit || reach < 0.5 ? [s * 0.15, h + 0.24 + reach * 0.12, 0.3] : [s * 0.25, h + 0.02, 0.06];
    m.m({ l: F.CLOTH, c, glow: 0.4, ao: 0.92 }).tube([[s * 0.19, h + 0.48, 0], [s * 0.25, h + 0.22, 0.03], [e[0], e[1], e[2]]], 0.046, 6);
    m.m({ l: F.PANEL, c: '#d9ab8a', glow: 0.35 }).box(e[0] - 0.03, e[1] - 0.03, e[2] - 0.02, e[0] + 0.03, e[1] + 0.03, e[2] + 0.07);
  }
  m.m({ l: F.PANEL, c: '#dbb091', glow: 0.35 }).rings(0, 0.02, [[h + 0.56, 0.046, 0.046], [h + 0.63, 0.052, 0.056], [h + 0.68, 0.072, 0.084], [h + 0.76, 0.08, 0.092], [h + 0.83, 0.066, 0.08]], 9);
  const hc = pick(r, HAIR);
  m.m({ l: F.CLOTH, c: hc, glow: 0.2 }).rings(0, -0.005, [[h + 0.755, 0.088, 0.09], [h + 0.82, 0.086, 0.097], [h + 0.87, 0.055, 0.065], [h + 0.885, 0.001, 0.001]], 9);
  if (long) m.box(-0.085, h + 0.5, -0.1, 0.085, h + 0.8, -0.03, 'd');
  else m.box(-0.08, h + 0.66, -0.095, 0.08, h + 0.8, -0.03, 'd');
}
/** A cord with a shade and a bulb, or a bare bulb in a glass. */
function pendant(n: MB, R: MB, u: number, o: number, H: number, y: number, kind: number) {
  n.m({ l: F.METAL, c: '#1b1917' }).bar([u, H, o], [u, y + 0.12, o], 0.005);
  if (kind === 0) R.m({ l: F.METAL, c: '#2a2622', glow: 0.3 }).rings(u, o, [[y + 0.14, 0.03, 0.03], [y, 0.15, 0.15]], 9);
  else if (kind === 1) R.m({ l: F.LIT, c: '#f7dca6', glow: 1.7 }).rings(u, o, [[y - 0.09, 0.001, 0.001], [y - 0.07, 0.08, 0.08], [y + 0.02, 0.12, 0.12], [y + 0.12, 0.05, 0.05]], 9);
  R.m({ l: F.LIT, c: '#ffd08a', glow: 5.5 }).rings(u, o, [[y - 0.065, 0.001, 0.001], [y - 0.05, 0.032, 0.032], [y, 0.035, 0.035], [y + 0.05, 0.015, 0.015]], 6);
}
function stool(n: MB, u: number, o: number, h: number, c: string) {
  n.m({ l: F.TIMBER, c }).rings(u, o, [[h - 0.035, 0.155, 0.155], [h, 0.16, 0.16], [h + 0.001, 0.001, 0.001]], 9).m({ l: F.METAL, c: '#26272a' });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) n.bar([u + a * 0.16, 0, o + b * 0.16], [u + a * 0.1, h - 0.03, o + b * 0.1], 0.009);
}
function shelfRow(R: MB, n: MB, r: R, u0: number, u1: number, v: number, back: number, wood: string) {
  R.m({ l: F.TIMBER, c: wood, glow: 0.5 }).box(u0, v, back + 0.005, u1, v + 0.032, back + 0.24, 'b');
  for (let u = u0 + 0.12; u < u1 - 0.1; ) {
    const k = r(), w = 0.07 + r() * 0.07;
    if (k < 0.2) n.sub(u + 0.06, v + 0.03, back + 0.11, 0, () => leaf(n, r, 0.24));
    else if (k < 0.62) n.m({ l: F.PANEL, c: pick(r, ['#efe9dc', '#b8774a', '#8aa39a', '#d9c08a', '#5c4033', '#c8d4d6']), glow: 0.5 }).rings(u + w / 2, back + 0.11, [[v + 0.03, w * 0.5, w * 0.5], [v + 0.11 + r() * 0.08, w * 0.5, w * 0.5], [v + 0.2 + r() * 0.03, w * 0.3, w * 0.3]], 8);
    else if (k < 0.85) for (let i = 0; i < 4; i++) n.m({ l: F.PANEL, c: pick(r, COAT), glow: 0.45 }).box(u + i * 0.032, v + 0.03, back + 0.03, u + i * 0.032 + 0.028, v + 0.2 + r() * 0.05, back + 0.18, 'bd');
    u += 0.2 + r() * 0.12;
  }
}
/** A pot of leaves, h high. */
function leaf(n: MB, r: R, h: number) {
  n.m({ l: F.PANEL, c: pick(r, ['#e9e4da', '#6b6f70', '#b5714c']), glow: 0.3 }).rings(0, 0, [[0, h * 0.16, h * 0.16], [h * 0.3, h * 0.22, h * 0.22]], 8);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, q = h * (0.3 + 0.24 * r()), y = h * (0.42 + 0.5 * r()), w = h * 0.1, c = Math.cos(a), s = Math.sin(a);
    n.m({ l: F.CLOTH, c: pick(r, ['#3f6b35', '#547d3e', '#2f5530', '#6d8f4c']), glow: 0.3 });
    n.quad([-s * w, h * 0.3, c * w], [s * w, h * 0.3, -c * w], [c * q + s * w, y, s * q - c * w], [c * q - s * w, y, s * q + c * w]).quad([c * q - s * w, y, s * q + c * w], [c * q + s * w, y, s * q - c * w], [s * w, h * 0.3, -c * w], [-s * w, h * 0.3, c * w]);
  }
}
function tableSet(n: MB, r: R, wood: string, busy: number, cloth: boolean) {
  n.m({ l: F.TIMBER, c: wood, glow: 0.3 }).box(-0.38, 0.7, -0.38, 0.38, 0.735, 0.38).m({ l: F.METAL, c: '#26272a' }).bar([0, 0, 0], [0, 0.7, 0], 0.028).rings(0, 0, [[0, 0.24, 0.24], [0.02, 0.24, 0.24], [0.022, 0.03, 0.03]], 8);
  for (const s of [-1, 1]) {
    n.m({ l: F.TIMBER, c: wood, ao: 0.8, glow: 0.25 }).box(s * 0.66 - 0.19, 0.42, -0.2, s * 0.66 + 0.19, 0.45, 0.2).box(s * 0.85 - 0.015, 0.45, -0.19, s * 0.85 + 0.015, 0.84, 0.19).m({ l: F.METAL, c: '#2a2a2c' });
    for (const [a, b] of [[-0.16, -0.17], [0.16, -0.17], [0.16, 0.17], [-0.16, 0.17]]) n.bar([s * 0.66 + a, 0, b], [s * 0.66 + a, 0.42, b], 0.011);
    if (r() < busy) n.sub(s * 0.62, 0, 0, -s * 1.5708, () => figure(n, r, true, 0.42));
    if (cloth) n.m({ l: F.FOOD, glow: 0.8 }).rings(s * 0.18, 0.02, [[0.736, 0.05, 0.05], [0.765, 0.09, 0.09], [0.766, 0.001, 0.001]], 8);
    else n.m({ l: F.PANEL, c: '#f4f2ec', glow: 0.4 }).rings(s * 0.2, 0.08, [[0.736, 0.03, 0.03], [0.82, 0.036, 0.036]], 7);
  }
  if (!cloth && r() < 0.4) n.m({ l: F.METAL, c: '#c5c9cb', glow: 0.3 }).box(-0.16, 0.736, -0.12, 0.16, 0.75, 0.1).m({ l: F.LIT, c: '#cfe2f2', glow: 1.4 }).face(-0.15, 0.76, 0.15, 0.95, -0.115).m({ l: F.METAL, c: '#c5c9cb', glow: 0.3 }).face(-0.16, 0.75, 0.16, 0.96, -0.12, undefined, -1);
}

const WOODS = ['#8a5a35', '#a9764a', '#5b3a24', '#c29a68', '#6d4a30'];
/** Fill the room; false: this trade has none of its own (the caller puts in the kind's goods). */
export function furnish(o: Out, Rm: MB, set: string, b: Box, r: R, glow: number): boolean {
  const n = o.mb, { u0, u1, y, H, D } = b, W = u1 - u0, back = -D, wood = pick(r, WOODS), lamp = Math.floor(r() * 3);
  const clear = (u: number, w = 0.45) => u + w < b.door[0] || u - w > b.door[1];
  const put = (m: MB, u: number, v: number, z: number, yaw: number, f: () => void) => m.sub(u, v, z, yaw, f);
  const goods = (k: string, u: number, z: number, yaw: number) => put(n, u, y, z, yaw, () => GOODS[k][1](o, GOODS[k][0]));
  switch (set) {
    case 'cafe': case 'bakery': {
      // the blackboard and the shelves behind the counter, the machine, somebody serving
      const cu = u0 + W * (r() < 0.5 ? 0.3 : 0.7), cw = Math.min(W * 0.5, 2.6), cz = back + 0.95;
      Rm.m({ l: F.CHALK, glow: 0.85 * glow }).face(cu - 0.8, y + 1.3, cu + 0.8, Math.min(H - 0.08, y + 2.25), back + 0.03, [0, 0, 1, 1]);
      for (const v of [1.25, 1.62, 2.0]) if (y + v < H - 0.25) for (const [p, q] of [[u0, cu - 0.9], [cu + 0.9, u1]]) if (q - p > 0.6) shelfRow(Rm, n, r, p, q, y + v, back, wood);
      Rm.m({ l: set === 'bakery' ? F.TILE : F.TIMBER, c: set === 'bakery' ? '#e9e4d8' : wood, glow: 0.45 * glow }).box(cu - cw / 2, y, cz - 0.55, cu + cw / 2, y + 0.98, cz, 'bd').m({ l: F.TIMBER, c: '#d9b98a', glow: 0.5 }).box(cu - cw / 2 - 0.04, y + 0.98, cz - 0.6, cu + cw / 2 + 0.04, y + 1.03, cz + 0.04);
      Rm.m({ l: F.METAL, c: '#cfd3d5', glow: 0.6 }).box(cu - 0.35, y + 1.03, cz - 0.5, cu + 0.35, y + 1.45, cz - 0.12);
      n.m({ l: F.METAL, c: '#2a2b2e' }).box(cu - 0.3, y + 1.12, cz - 0.12, cu + 0.3, y + 1.3, cz - 0.1);
      if (r() < 0.9) put(n, cu + cw * 0.36, y, cz - 0.72, 0, () => figure(n, r, false));
      if (set === 'bakery') for (let u = u0 + 0.65; u < u1 - 0.5; u += 1.25) {
        if (!clear(u, 0.6)) continue;
        for (const [v, z] of [[0.75, -0.75], [1.12, -0.95], [1.45, -1.12]]) Rm.m({ l: F.TIMBER, c: '#c79a62', glow: 0.5 }).box(u - 0.58, y + v - 0.04, z - 0.3, u + 0.58, y + v, z + 0.2).m({ l: F.FOOD, c: '#f3c98a', glow: 1.1 }).flat(u - 0.55, u + 0.55, z - 0.27, z + 0.17, y + v + 0.012, 1, [0, 0.5 * Math.floor(r() * 2), 1, 0.5]);
        Rm.m({ l: F.TIMBER, c: '#8a5a35', glow: 0.35 }).box(u - 0.58, y, -1.42, u + 0.58, y + 0.7, -0.6, 'bd');
      } else {
        // the bar along the window
        const v = Math.max(b.foot + 0.05, 0.98), seats: number[] = [];
        for (const [p, q] of [[u0, b.door[0] - 0.1], [b.door[1] + 0.1, u1]]) {
          if (q - p < 0.7) continue;
          Rm.m({ l: F.TIMBER, c: '#d08a3e', glow: 0.6 }).box(p, y + v, -0.6, q, y + v + 0.045, -0.2);
          for (let u = p + 0.4; u < q - 0.25; u += 0.66) seats.push(u);
        }
        for (const u of seats) {
          stool2(u);
          if (r() < 0.45) put(n, u, y, -0.92, 0, () => figure(n, r, true, 0.72));
          if (r() < 0.6) n.m({ l: F.PANEL, c: '#f6f3ec', glow: 0.5 }).rings(u + 0.14, -0.36, [[y + v + 0.045, 0.032, 0.032], [y + v + 0.14, 0.04, 0.04]], 7);
          if (r() < 0.25) n.m({ l: F.METAL, c: '#c5c9cb', glow: 0.3 }).box(u - 0.15, y + v + 0.045, -0.52, u + 0.15, y + v + 0.06, -0.3).face(u - 0.15, y + v + 0.06, u + 0.15, y + v + 0.27, -0.29);
        }
      }
      if (D > 2.9 && W > 2.6) for (let u = u0 + 1; u < u1 - 0.9; u += 2) if (clear(u, 0.3)) put(n, u, y, -1.75, 0, () => tableSet(n, r, wood, 0.55, false));
      for (let u = u0 + 0.45; u < u1 - 0.3; u += 0.85 + 0.5 * (lamp === 2 ? 0 : 1)) pendant(n, Rm, u, -0.55, H, y + 1.95 + (lamp === 2 ? 0.1 * Math.sin(u * 5) : 0), lamp);
      for (let u = cu - cw / 2 + 0.3; u < cu + cw / 2; u += 0.7) pendant(n, Rm, u, cz - 0.1, H, y + 1.9, lamp);
      { const u = b.door[0] - u0 > 0.8 ? b.door[0] - 0.35 : b.door[1] + 0.35; if (u > u0 + 0.2 && u < u1 - 0.2) put(n, u, y, -0.95, 0, () => leaf(n, r, 1.25)); }
      return true;
    }
    case 'food': case 'pub': {
      Rm.m({ l: F.MENU, glow: 0.95 * glow }).face(u0 + 0.1, y + 1.55, u1 - 0.1, Math.min(H - 0.1, y + 2.2), back + 0.03, [0, 0.5, Math.max(0.5, Math.round(W * 1.4) / 4), 1]);
      Rm.m({ l: F.TIMBER, c: wood, glow: 0.4 }).side(u0 - 0.09, y, y + 1.0, back, -0.02, 1).side(u1 + 0.09, y, y + 1.0, back, -0.02, -1);
      Rm.m({ l: F.TIMBER, c: wood, glow: 0.45 }).box(u0 + W * 0.15, y, back + 0.5, u1 - W * 0.15, y + 1.02, back + 0.95, 'bd');
      if (set === 'pub') Rm.m({ l: F.DRINKS, glow: 1.3 * glow }).face(u0 + 0.2, y + 1.05, u0 + 1.4, y + 1.55, back + 0.05);
      put(n, u0 + W * (0.3 + 0.4 * r()), y, back + 0.25, 0, () => figure(n, r, false));
      for (let z = -0.85; z > back + 1.35; z -= 1.15) for (let u = u0 + 0.95; u < u1 - 0.85; u += 1.95) {
        const k = u + (z < -1.5 ? 0.4 : 0);
        if (z > -1.4 && !clear(k, 0.5)) continue;
        put(n, k, y, z, 0, () => tableSet(n, r, wood, 0.6, true));
        pendant(n, Rm, k, z, H, y + 1.75, lamp);
      }
      return true;
    }
    case 'wear': {
      const w = '#c9a67a';
      Rm.m({ l: F.LINEN, glow: 0.85 * glow }).face(u0, y, u0 + W * 0.45, Math.min(H, y + 2), back + 0.02);
      for (const [u, s] of [[u0 + 0.28, 1], [u1 - 0.28, -1]] as const) if (D > 2) put(n, u, y, -D * 0.55, s * 1.5708, () => GOODS.rail[1](o, 1.3));
      for (let u = u0 + 0.45; u < u1 - 0.35; u += 0.82) {
        if (!clear(u, 0.3)) continue;
        if (r() < 0.62) goods('mannequin', u, -0.78, (r() - 0.5) * 0.7);
        else if (W > 2.4) goods('dress', u, -0.8, 0);
      }
      Rm.m({ l: F.TIMBER, c: w, glow: 0.4 }).box((u0 + u1) / 2 - 0.55, y, -D * 0.72 - 0.3, (u0 + u1) / 2 + 0.55, y + 0.72, -D * 0.72 + 0.3, 'd');
      for (let i = 0; i < 6; i++) n.m({ l: F.CLOTH, c: pick(r, COAT), glow: 0.45 }).box((u0 + u1) / 2 - 0.5 + (i % 3) * 0.34, y + 0.72, -D * 0.72 - 0.25 + Math.floor(i / 3) * 0.28, (u0 + u1) / 2 - 0.2 + (i % 3) * 0.34, y + 0.8 + r() * 0.12, -D * 0.72 - 0.03 + Math.floor(i / 3) * 0.28, 'd');
      if (r() < 0.6) put(n, u0 + W * 0.7, y, back + 0.6, r() * 2, () => figure(n, r, false));
      for (let u = u0 + 0.5; u < u1; u += 1) n.m({ l: F.METAL, c: '#202124' }).bar([u, H, -0.5], [u, H - 0.16, -0.5], 0.03).m({ l: F.LIT, c: '#fff0d2', glow: 4.5 }).box(u - 0.028, H - 0.18, -0.47, u + 0.028, H - 0.13, -0.43);
      return true;
    }
    case 'cvs': case 'pharmacy': {
      const l = set === 'cvs' ? F.CVSGOODS : F.BEAUTY, z1 = back + 0.4;
      Rm.m({ l, glow: 1.15 * glow }).face(u0 - 0.08, y, u1 + 0.08, H - 0.05, back + 0.02).side(u0 - 0.08, y, H - 0.3, back, -0.5, 1).side(u1 + 0.08, y, H - 0.3, back, -0.5, -1);
      if (set === 'cvs') Rm.m({ l: F.DRINKS, glow: 1.5 * glow }).face(u0 + W * 0.55, y + 0.1, u1, y + 2.0, back + 0.04);
      // shelves standing end on to the street, and one along the glass
      for (let u = u0 + 1.0; u < u1 - 0.6; u += 1.5) {
        if (!clear(u, 0.25)) continue;
        Rm.m({ l, glow: 1.0 * glow }).side(u - 0.22, y, y + 1.5, z1 + 0.6, -0.95, -1).side(u + 0.22, y, y + 1.5, z1 + 0.6, -0.95, 1).face(u - 0.22, y, u + 0.22, y + 1.5, -0.95).m({ l: F.PANEL, c: '#eef0f0', glow: 0.7 }).flat(u - 0.23, u + 0.23, z1 + 0.6, -0.94, y + 1.51);
      }
      for (const [p, q] of [[u0, b.door[0] - 0.15], [b.door[1] + 0.15, u1]]) if (q - p > 0.7 && r() < 0.75) Rm.m({ l, glow: 0.8 }).face(p, y + 0.05, q, y + 1.0, -0.3).face(p, y + 0.05, q, y + 1.0, -0.62, undefined, -1).m({ l: F.PANEL, c: '#eef0f0', glow: 0.6 }).flat(p, q, -0.62, -0.3, y + 1.0);
      { const u = b.door[1] + 0.9 < u1 ? b.door[1] + 0.5 : b.door[0] - 0.5; put(n, u, y, -1.3, 0.4, () => figure(n, r, false)); }
      return true;
    }
    case 'salon': {
      const s = r() < 0.5 ? 1 : -1, wall = s > 0 ? u0 - 0.08 : u1 + 0.08;
      Rm.m({ l: F.MIRRORS, glow: 0.95 * glow }).side(wall, y, H - 0.04, back, -0.05, s, [0, 0, (D / 2.6) || 1, 1]).face(u0, y, u1, H - 0.04, back + 0.02, [0, 0, W / 2.6, 1]);
      for (let z = -0.7; z > back + 0.7; z -= 1.15) chair(s > 0 ? u0 + 0.85 : u1 - 0.85, z, -s * 1.5708);
      for (let u = u0 + (s > 0 ? 2 : 0.6); u < u1 - (s > 0 ? 0.5 : 1.9); u += 1.25) chair(u, back + 0.95, 3.1416);
      put(n, (u0 + u1) / 2, y, -1.1, 0, () => leaf(n, r, 0.9));
      for (let u = u0 + 0.7; u < u1; u += 1.2) pendant(n, Rm, u, -1.2, H, y + 2.15, 1);
      return true;
    }
    case 'laundry': {
      Rm.m({ l: F.WASHERS, glow: 0.9 * glow }).face(u0 - 0.08, y, u1 + 0.08, y + 2, back + 0.45).side(u0 + 0.02, y, y + 2, back, -0.8, 1);
      Rm.m({ l: F.TIMBER, c: '#c9a26c', glow: 0.5 }).box((u0 + u1) / 2 - 0.7, y + 0.4, -1.25, (u0 + u1) / 2 + 0.7, y + 0.46, -0.85);
      if (r() < 0.6) put(n, (u0 + u1) / 2 + 0.3, y, -1.05, 0, () => figure(n, r, true, 0.45));
      for (let i = 0; i < 2; i++) n.m({ l: F.CLOTH, c: pick(r, ['#5f86a8', '#d9c15c']), glow: 0.4 }).rings((u0 + u1) / 2 - 0.5 + i * 0.4, -1.05, [[y + 0.46, 0.13, 0.13], [y + 0.72, 0.17, 0.17]], 9);
      return true;
    }
    case 'books': {
      Rm.m({ l: F.BOOKS, glow: 0.85 * glow }).face(u0 - 0.08, y, u1 + 0.08, H - 0.05, back + 0.02).side(u0 - 0.07, y, H - 0.1, back, -0.3, 1).side(u1 + 0.07, y, H - 0.1, back, -0.3, -1);
      for (let u = u0 + 0.8; u < u1 - 0.6; u += 1.6) if (clear(u, 0.4)) {
        Rm.m({ l: F.TIMBER, c: wood, glow: 0.4 }).box(u - 0.6, y, -1.35, u + 0.6, y + 0.74, -0.7, 'd');
        for (let i = 0; i < 8; i++) n.m({ l: F.POSTER, glow: 0.6 }).flat(u - 0.56 + (i % 4) * 0.28, u - 0.36 + (i % 4) * 0.28, -1.3 + Math.floor(i / 4) * 0.3, -1.05 + Math.floor(i / 4) * 0.3, y + 0.76 + r() * 0.03, 1, [(i % 8) / 8, r() < 0.5 ? 0 : 0.5, (i % 8) / 8 + 0.125, 0.5]);
      }
      if (r() < 0.7) put(n, u0 + W * 0.6, y, back + 0.55, 3.1, () => figure(n, r, false));
      return true;
    }
    case 'office': {
      for (let u = u0 + 0.9; u < u1 - 0.7; u += 1.9) {
        if (!clear(u, 0.2)) continue;
        Rm.m({ l: F.PANEL, c: '#e7e0d2', glow: 0.5 }).box(u - 0.65, y, -2.0, u + 0.65, y + 0.73, -1.35, 'bd');
        n.m({ l: F.METAL, c: '#222428' }).box(u - 0.28, y + 0.82, -1.62, u + 0.28, y + 1.16, -1.59, 'f').bar([u, y + 0.73, -1.62], [u, y + 0.85, -1.62], 0.03).m({ l: F.METAL, c: '#2b2d31' }).face(u - 0.28, y + 0.82, u + 0.28, y + 1.16, -1.588);
        n.m({ l: F.PANEL, c: '#ffffff', glow: 0.5 }).box(u + 0.36, y + 0.73, -1.75, u + 0.58, y + 0.76 + r() * 0.12, -1.45, 'd');
        if (r() < 0.75) put(n, u, y, -2.25, 0, () => figure(n, r, true, 0.45));
      }
      Rm.m({ l: F.BOOKS, glow: 0.7 }).face(u0, y, u0 + W * 0.4, y + 2, back + 0.03);
      Rm.m({ l: F.POSTER, glow: 0.7 }).face(u0 + W * 0.55, y + 0.9, u0 + W * 0.55 + 1.1, y + 1.9, back + 0.03, [0.25, 0.5, 0.375, 1]);
      put(n, b.door[0] - u0 > 0.8 ? u0 + 0.35 : u1 - 0.35, y, -0.6, 0, () => leaf(n, r, 1.1));
      return true;
    }
  }
  return false;

  function stool2(u: number) {
    put(n, u, y, -0.92, 0, () => stool(n, 0, 0, 0.72, wood));
  }
  function chair(u: number, z: number, yaw: number) {
    put(n, u, y, z, yaw, () => {
      n.m({ l: F.METAL, c: '#c5c9cb' }).rings(0, 0, [[0, 0.26, 0.26], [0.03, 0.26, 0.26], [0.04, 0.05, 0.05], [0.42, 0.05, 0.05]], 10);
      n.m({ l: F.PANEL, c: '#2a2523', glow: 0.25 }).box(-0.27, 0.42, -0.26, 0.27, 0.54, 0.26).box(-0.25, 0.54, -0.28, 0.25, 1.05, -0.19).box(-0.32, 0.54, -0.2, -0.27, 0.72, 0.18).box(0.27, 0.54, -0.2, 0.32, 0.72, 0.18);
      if (r() < 0.5) figure(n, r, true, 0.5);
    });
  }
}
