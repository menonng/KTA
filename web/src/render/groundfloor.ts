// The ground floor of a wall with no shop front: the windows, the entrance and the garage, as the
// façade shader paints them (world.ts kGround and the block after it). The core says which wall and
// bay has the entrance (kta_core::groundfloor, the last five values of a building in facade_cell);
// the windows between are the seed's integer hashes, worked out here for the façade kit
// (kit/facade.ts), the breaking glass (play/glass.ts) and the checks. A change here goes into the
// shader too.
import { kHc, kHs } from './kit/facade';

const f = Math.fround;

/** Heights and hashes the ground floor needs of a building (kit/facade.ts Look and Bld). */
export interface GroundLook { floorH: number; groundH: number; colW: number; fH: number; winW: number; home: boolean; form: number }
export interface GroundBld { seed: number; zone: number; kind: number; gf: GroundPlan }
export interface GroundPlan {
  /** 0 none, 1, or 2: under a use site's own canopy (render/uses.ts). */
  on: number;
  street: number;
  wall: number;
  bay: number;
  garage: number;
}
/** A window of the ground floor: width as a share of the bay, sill and height over the street (m). */
export interface GroundWin { w: number; sill: number; h: number; lobby: boolean }

/** Buildings this tall keep the painted entrance: a lobby may open in their front (play/towers.ts). */
export const KIT_MAX = 17.2;

export const groundPlanAt = (d: ArrayLike<number>, o: number): GroundPlan => ({ on: d[o + 9], street: d[o + 10], wall: d[o + 11], bay: d[o + 12], garage: d[o + 13] });

/** 0 nothing, 1 side wall, 2 street wall, 3 the wall with the entrance (kta_core Ground::class). */
export function groundClass(gf: GroundPlan, i: number, shop: boolean) {
  return !gf.on || shop ? 0 : gf.wall === i ? 3 : i < 24 && (gf.street >> i) & 1 ? 2 : 1;
}

/** Bays from the entrance at bay k (the shader knows the entrance's bay modulo 32). */
export const fromDoor = (gf: GroundPlan, k: number) => ((((k - gf.bay + 16) % 32) + 32) % 32) - 16;
export const isLobby = (gf: GroundPlan) => gf.garage === 3;
/** The front hall of a public building over one storey: glazed over several bays, a wider canopy. */
export const bigLobby = (b: GroundBld, lk: GroundLook) => b.zone === 5 && lk.fH > 7;
const lobbyHalf = (b: GroundBld, lk: GroundLook) => (bigLobby(b, lk) ? Math.max((lk.fH > 20 ? 2.2 : 1.2) * lk.colW, 3.4) : 2.2);
/** Where a lobby's glazing ends to either side of the entrance's middle, and its height (m). */
export const lobbyEdge = (b: GroundBld, lk: GroundLook) => (bigLobby(b, lk) ? (Math.floor(lobbyHalf(b, lk) / lk.colW) + 0.5) * lk.colW : 2.2);
export const lobbyTop = (b: GroundBld, lk: GroundLook) => Math.min(lk.groundH - 0.45, bigLobby(b, lk) ? 3.4 : 2.9);
/** The shutter's bay from the entrance's, or 0. */
export const garageStep = (gf: GroundPlan) => (gf.garage === 1 ? 2 : gf.garage === 2 ? -2 : 0);
export const garageWidth = (seed: number) => 2.4 + 0.4 * kHs(seed, 815);
export const garageHeight = (seed: number) => 2.15 + 0.2 * kHs(seed, 819);
/** Offices, public buildings, schools, campuses: ordinary tall windows and a lobby. */
export const civic = (b: GroundBld, lk: GroundLook) => (b.zone === 3 && !lk.home) || b.zone >= 5 || b.kind === 6 || b.kind === 3;
/** The housing blocks with a glazed common entrance; the rest have a steel door. */
export const glazedDoor = (b: GroundBld, lk: GroundLook) => b.zone <= 1 && b.kind <= 1 && lk.fH >= 6.5;

/** The window in bay k of a wall of class c, or null. */
export function groundWin(b: GroundBld, lk: GroundLook, c: number, k: number): GroundWin | null {
  if (!c) return null;
  const s = b.seed, h = kHc(s, k, 0, 803), street = c > 1;
  let wm = 0, sill = 0, hm = 0;
  const lob = c === 3 && isLobby(b.gf);
  const d = c === 3 ? fromDoor(b.gf, k) * lk.colW : 99;
  if (lob && Math.abs(d) < f(lobbyHalf(b, lk))) return { w: 0.94, sill: 0.04, h: lobbyTop(b, lk) - 0.04, lobby: true };
  if (civic(b, lk)) {
    if (h < f(lk.form === 3 ? 0.3 : street ? 0.85 : 0.6)) (wm = lk.winW * lk.colW), (sill = 0.9), (hm = 1.6);
  } else if (b.zone === 4 || b.kind === 7) {
    if (h < 0.5) (wm = 1.4), (sill = lk.groundH - 1.3), (hm = 0.7);
  } else if (lk.fH <= lk.groundH + 0.3 * lk.floorH + 0.9) {
    if (h < f(street ? 0.8 : 0.5)) (wm = 1.3), (sill = 0.95), (hm = 1.15);
  } else if (b.zone >= 2) {
    if (h < f(street ? 0.3 : 0.2)) (wm = 0.9), (sill = 1.7), (hm = 0.6);
    else if (street && h < f(0.6)) (wm = 1.2), (sill = 1.0), (hm = 1.2);
  } else if (kHs(s, 801) < 0.25) {
    // (over a half-basement: its strip windows just clear of the pavement)
    if (h < f(street ? 0.7 : 0.4)) (wm = 1.1), (sill = 0.22), (hm = 0.42);
  } else {
    if (h < f(street ? 0.35 : 0.25)) (wm = 0.8), (sill = 1.55), (hm = 0.6);
    else if (h < f(street ? 0.75 : 0.4)) (wm = 1.2), (sill = 1.0), (hm = 1.15);
  }
  if (!wm) return null;
  wm = Math.min(wm, lk.colW * 0.96);
  hm = Math.min(hm, Math.min(lk.groundH - 0.25, lk.fH - 0.95) - sill);
  if (hm < 0.3) return null;
  // clear of the entrance (1 m to either side) and the shutter
  if (c === 3 && !lob) {
    if (Math.abs(d) < 1.0 + wm * 0.5) return null;
    const g = garageStep(b.gf);
    if (g && Math.abs(d - g * lk.colW) < 1.65 + wm * 0.5) return null;
  }
  return { w: wm / lk.colW, sill, h: hm, lobby: false };
}

/** Height of the stone band along the foot (0: none), and whether it is granite (else a coat of paint). */
export function plinth(b: GroundBld, lk: GroundLook): { h: number; stone: boolean } {
  if (!b.gf.on) return { h: 0, stone: false };
  const s = b.seed, housing = b.kind <= 1, off = b.zone === 3 || b.kind === 6;
  const p = housing && (b.zone <= 1 || (b.zone === 2 && lk.fH >= 6.5)) ? 0.55 : off || b.zone === 2 ? 0.45 : b.zone <= 5 ? 0.3 : 0;
  if (kHs(s, 741) < f(p)) return { h: 0.55 + 0.35 * kHs(s, 743), stone: true };
  return housing && b.zone <= 1 && kHs(s, 817) < f(0.6) ? { h: 0.5 + 0.4 * kHs(s, 743), stone: false } : { h: 0, stone: false };
}

/** Is the wall blank within r of facade coordinate u on its ground floor? */
export function groundClear(b: GroundBld, lk: GroundLook, w: { i: number; shop: boolean }, u: number, r: number) {
  const c = groundClass(b.gf, w.i, w.shop);
  if (!c) return true;
  for (let k = Math.max(0, Math.floor((u - r) / lk.colW)); k <= Math.floor((u + r) / lk.colW); k++) {
    const g = groundWin(b, lk, c, k);
    if (g && Math.abs((k + 0.5) * lk.colW - u) < r + (g.w * lk.colW) / 2) return false;
  }
  if (c === 3) {
    const d = u - (b.gf.bay + 0.5) * lk.colW, g = garageStep(b.gf);
    if (Math.abs(d) < r + (isLobby(b.gf) ? lobbyEdge(b, lk) + 0.2 : 1) || (g && Math.abs(d - g * lk.colW) < r + 1.65)) return false;
  }
  return true;
}
