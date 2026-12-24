// Which villas on pilotis have their car park built in 3D (render/piloti.ts): a raster around
// the player, 0.5 m a texel, set where a built building stands. The façade shader looks it up
// just inside the wall in its piloti branch (world.ts FACADE) and leaves the open bays of those
// buildings undrawn, so the real car park behind them shows; every other piloti villa keeps the
// painted (ray-cast) car park.
//
// Kept small and free of the car park's code: world.ts imports it on the first screen.
import * as THREE from 'three';

/** Texels a side and metres a texel. */
export const PIL_N = 400;
export const PIL_CELL = 0.5;

/** Texel values: inside a built car park; the same behind a wall that stays (a shop front). */
const OPEN = 255, SHUT = 160;
/** ... and just outside such a wall: only for the foundation walls, whose sample 0.6 m in from one
 * wall falls on the next wall's line at a corner (a hair of the foot stayed there). */
const FRINGE = 100, FRINGE_OUT = 0.4;
/** How far in from a wall that stays the texels are marked so (m). */
const SHUT_IN = 1.3;

const data = new Uint8Array(PIL_N * PIL_N);
const tex = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
tex.needsUpdate = true;

/** The façade shader's uniforms: the raster and x0, z0, metres a texel, texels a side (0: none). */
export const PILOTI_MASK = {
  uPilMask: { value: tex as THREE.Texture },
  uPilRect: { value: new THREE.Vector4(0, 0, PIL_CELL, 0) },
};

/** GLSL: is (x, z) inside a building whose car park is built? */
export const PILOTI_HEAD = /* glsl */ `
uniform sampler2D uPilMask;
uniform vec4 uPilRect;
bool kPilotiBuilt(vec2 p) {
  if (uPilRect.w <= 0.0) return false;
  vec2 q = (p - uPilRect.xy) / uPilRect.z;
  if (q.x < 0.0 || q.y < 0.0 || q.x >= uPilRect.w || q.y >= uPilRect.w) return false;
  return texelFetch(uPilMask, ivec2(q), 0).r > 0.5;
}
`;

/** GLSL: is (x, z) behind a wall the built car park is open at (or brings its own wall for)? For
 * the foundation walls (render/plinths.ts), which stay under the shop fronts. */
export const PILOTI_OPEN_HEAD = /* glsl */ `
uniform sampler2D uPilMask;
uniform vec4 uPilRect;
bool kPilotiOpen(vec2 p) {
  if (uPilRect.w <= 0.0) return false;
  vec2 q = (p - uPilRect.xy) / uPilRect.z;
  if (q.x < 0.0 || q.y < 0.0 || q.x >= uPilRect.w || q.y >= uPilRect.w) return false;
  float v = texelFetch(uPilMask, ivec2(q), 0).r;
  return v > 0.8 || (v > 0.3 && v < 0.5);
}
`;

function inPoly(x: number, z: number, p: ArrayLike<number>, n: number) {
  let c = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = p[i * 2], zi = p[i * 2 + 1], xj = p[j * 2], zj = p[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** The outline's wall nearest to (x, z), if within `max`: its index (from corner i to i + 1), else -1. */
function nearestWall(x: number, z: number, p: ArrayLike<number>, n: number, max: number) {
  let best = max * max, at = -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const ax = p[i * 2], az = p[i * 2 + 1], dx = p[j * 2] - ax, dz = p[j * 2 + 1] - az;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1e-6) continue;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2;
    if (d < best) (best = d), (at = i);
  }
  return at;
}

let live: THREE.DataTexture | null = null;

/**
 * Paint the raster afresh: centred on (cx, cz), every footprint in `polys` (x, z pairs) set; `shop`
 * marks the walls (1, corner i to i + 1) that stay as they are, with their foundation wall.
 * An empty list turns the lookup off.
 */
export function setPilotiMask(cx: number, cz: number, polys: { pts: ArrayLike<number>; shop: ArrayLike<number> }[]) {
  const r = PILOTI_MASK.uPilRect.value;
  if (!polys.length) {
    r.w = 0;
    return;
  }
  const half = (PIL_N * PIL_CELL) / 2;
  const x0 = Math.floor((cx - half) / PIL_CELL) * PIL_CELL, z0 = Math.floor((cz - half) / PIL_CELL) * PIL_CELL;
  data.fill(0);
  for (const { pts: p, shop } of polys) {
    const n = p.length >> 1;
    let shut = false;
    for (let i = 0; i < n; i++) shut ||= shop[i] === 1;
    let mnx = Infinity, mxx = -Infinity, mnz = Infinity, mxz = -Infinity;
    for (let i = 0; i < n; i++) {
      mnx = Math.min(mnx, p[i * 2]);
      mxx = Math.max(mxx, p[i * 2]);
      mnz = Math.min(mnz, p[i * 2 + 1]);
      mxz = Math.max(mxz, p[i * 2 + 1]);
    }
    const i0 = Math.max(0, Math.floor((mnx - x0) / PIL_CELL) - 1), i1 = Math.min(PIL_N - 1, Math.floor((mxx - x0) / PIL_CELL) + 1);
    const j0 = Math.max(0, Math.floor((mnz - z0) / PIL_CELL) - 1), j1 = Math.min(PIL_N - 1, Math.floor((mxz - z0) / PIL_CELL) + 1);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * PIL_CELL, z = z0 + (j + 0.5) * PIL_CELL;
        if (inPoly(x, z, p, n)) data[j * PIL_N + i] = shut && shop[nearestWall(x, z, p, n, SHUT_IN)] === 1 ? SHUT : OPEN;
        else if (!data[j * PIL_N + i]) {
          const w = nearestWall(x, z, p, n, FRINGE_OUT);
          if (w >= 0 && shop[w] !== 1) data[j * PIL_N + i] = FRINGE;
        }
      }
  }
  if (!live) {
    live = new THREE.DataTexture(data, PIL_N, PIL_N, THREE.RedFormat, THREE.UnsignedByteType);
    live.magFilter = live.minFilter = THREE.NearestFilter;
    live.generateMipmaps = false;
    PILOTI_MASK.uPilMask.value = live;
  }
  live.needsUpdate = true;
  r.set(x0, z0, PIL_CELL, PIL_N);
}
