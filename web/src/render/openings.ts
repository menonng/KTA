// Openings in the façades: the glazed fronts of the shops, stores and lobbies one can walk into
// (play/walkin.ts, render/storefront.ts, play/towers.ts). The façade shader (world.ts) and the
// foundation walls' (plinths.ts: the building may stand up to OFF over the ground) leave the wall
// undrawn there, so the room built behind it shows through the hole like any other thing in
// the world: whatever stands in front (people, cars, another building, a hill) hides it.
//
// (Before, a quad over the front reset the depth buffer there whatever stood before it, so a
// shop round the corner showed through walls, roofs and hillsides.)
import * as THREE from 'three';
import { terrainOn, terrainT } from './terrain';

const MAX = 12;
/** Fragments this far off the front's plane still belong to the wall (m). */
const THICK = 0.3;

/** Shared by the façade and the foundation wall materials. */
export const OPENINGS = {
  /** Circle over all of them: x, z, radius squared, and how many there are. */
  uOpenC: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Middle x, z; the direction along the front over its half width. */
  uOpenA: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
  /** Foot on the screen at the middle, its rise to the +u end, height, half width. */
  uOpenB: { value: Array.from({ length: MAX }, () => new THREE.Vector4()) },
};

/** GLSL: is the wall at p (local frame, lifted by `lift` on the screen, facing n) in an opening?
 * Only a wall along the front counts: one square to it, at a corner, passes within THICK too. */
export const OPENINGS_HEAD = /* glsl */ `
uniform vec4 uOpenC;
uniform vec4 uOpenA[${MAX}];
uniform vec4 uOpenB[${MAX}];
bool kOpening(vec3 p, float lift, vec3 n) {
  vec2 c = p.xz - uOpenC.xy;
  if (uOpenC.w < 0.5 || dot(c, c) > uOpenC.z) return false;
  bool hit = false;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uOpenC.w) break;
    vec4 a = uOpenA[i], b = uOpenB[i];
    vec2 d = p.xz - a.xy;
    float u = dot(d, a.zw), v = abs(d.x * a.w - d.y * a.z) * b.w; // (a.zw is 1 / b.w long)
    float side = abs(dot(n.xz, a.zw)) * b.w;
    float y = p.y + lift - b.x - b.y * u;
    if (abs(u) < 1.0 && side < 0.5 && v < ${THICK.toFixed(2)} && y > 0.0 && y < b.z) hit = true;
  }
  return hit;
}
`;

/** GLSL for a vertex shader: does the bay of a shop front centred at c (local x, z), h to either
 * side, reach into an opening? (render/kit/layer.ts: the kit's joinery gives way to the room's.) */
export const OPENINGS_BAY = /* glsl */ `
uniform vec4 uOpenC;
uniform vec4 uOpenA[${MAX}];
uniform vec4 uOpenB[${MAX}];
bool kOpenBay(vec2 c, float h) {
  vec2 q = c - uOpenC.xy;
  if (uOpenC.w < 0.5 || dot(q, q) > uOpenC.z + 25.0) return false;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uOpenC.w) break;
    vec4 a = uOpenA[i];
    float hw = uOpenB[i].w;
    vec2 d = c - a.xy;
    if (abs(dot(d, a.zw)) * hw < hw + h * 0.8 && abs(d.x * a.w - d.y * a.z) * hw < 0.6) return true;
  }
  return false;
}
`;

export interface Opening {
  /** Middle of the front at the wall, its floor. */
  x: number; z: number; y: number;
  /** Unit vector along the front, half width, clear height. */
  tx: number; tz: number; hw: number; h: number;
}

const open = new Map<object, Opening>();
/** Counts up when the openings change; `openingsNow` lists them (render/fronts/city.ts gives way to them). */
export const openingsRev = { n: 0 };
export const openingsNow = (): Opening[] => [...open.values()].slice(0, MAX);

/** The opening of `key` (a shop's site), or none. */
export function setOpening(key: object, o: Opening | null) {
  if (o ? open.get(key) === o : !open.has(key)) return;
  if (o) open.set(key, o);
  else open.delete(key);
  openingsRev.n++;
  const list = [...open.values()].slice(0, MAX), n = list.length;
  const C = OPENINGS.uOpenC.value;
  let cx = 0, cz = 0, r = 0;
  for (const q of list) (cx += q.x / n), (cz += q.z / n);
  list.forEach((q, i) => {
    r = Math.max(r, Math.hypot(q.x - cx, q.z - cz) + q.hw + 0.5);
    const at = (s: number) => (terrainOn() ? terrainT(q.x + q.tx * q.hw * s, q.z + q.tz * q.hw * s) : 0);
    const l = at(-1), e = at(1);
    OPENINGS.uOpenA.value[i].set(q.x, q.z, q.tx / q.hw, q.tz / q.hw);
    OPENINGS.uOpenB.value[i].set(q.y - 0.03 + (l + e) / 2, (e - l) / 2, q.h, q.hw);
  });
  C.set(cx, cz, r * r, n);
}

/** How far a building may stand off the street at a door for a walk-in room there (m): the room
 * follows the land, the building stands level on its pad. */
const OFF = 0.5;

/** The ground along a front keeps to the building's floor level (its pad) near enough for a door. */
export function levelFront(pad: number, x: number, z: number, tx: number, tz: number, hw: number) {
  if (!terrainOn()) return true;
  for (const u of [-hw, 0, hw]) if (Math.abs(terrainT(x + tx * u, z + tz * u) - pad) > OFF) return false;
  return true;
}
