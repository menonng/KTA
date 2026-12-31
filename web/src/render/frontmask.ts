// Where a shop front of the city is built in 3D (render/fronts/city.ts): a raster round the player,
// 0.25 m a texel, holding the height up to which the façade shader leaves its ground floor undrawn
// there, so the front and the room behind it show. The façade kit's own joinery (render/kit/) gives
// way in the same bays. Looked up a little inside the wall.
//
// Small and free of the fronts' code: world.ts imports it on the first screen.
import * as THREE from 'three';

const N = 1024, CELL = 0.25;
/** The strip inside the wall that is marked (m), and where the shaders look. */
const IN0 = 0.12, IN1 = 0.72, AT = 0.4;
/** Heights are kept in steps of 2 cm. */
const STEP = 0.02;

const blank = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
blank.needsUpdate = true;
export const FRONT_MASK = {
  uFrontMask: { value: blank as THREE.Texture },
  /** x0, z0, metres a texel, texels a side (0: none). */
  uFrontRect: { value: new THREE.Vector4(0, 0, CELL, 0) },
};
/** GLSL: height (over the building's foot) up to which the wall at p, facing n, is a built front; 0: none. */
export const FRONT_HEAD = /* glsl */ `
uniform sampler2D uFrontMask;
uniform vec4 uFrontRect;
float kFrontTop(vec2 p, vec2 n) {
  if (uFrontRect.w < 0.5) return 0.0;
  vec2 q = (p - n * ${AT} - uFrontRect.xy) / uFrontRect.z;
  if (q.x < 0.0 || q.y < 0.0 || q.x >= uFrontRect.w || q.y >= uFrontRect.w) return 0.0;
  return texelFetch(uFrontMask, ivec2(q), 0).r * ${(255 * STEP).toFixed(2)};
}
`;

/** Stretches of ground-floor wall without shop glass between the fronts (middle, outward normal, half
 * width, whether a door or shutter takes its middle), and a count that goes up when they change:
 * what hangs or leans on a wall may ask here (render/alleydress.ts). */
export interface PlainWall { x: number; z: number; nx: number; nz: number; hw: number; door: boolean }
export const PLAIN = { list: [] as PlainWall[], rev: 0 };
/** The plain stretch at (x, z), a point on the wall, with r metres free to both sides. */
export function plainAt(x: number, z: number, r: number): PlainWall | null {
  for (const p of PLAIN.list) {
    const dx = x - p.x, dz = z - p.z;
    if (Math.abs(dx) + Math.abs(dz) < 12 && Math.abs(dx * p.nx + dz * p.nz) < 0.6 && Math.abs(dx * p.nz - dz * p.nx) + r < p.hw) return p;
  }
  return null;
}

export interface Marked {
  /** Ends of the front on the wall, the outward normal, the height it reaches. */
  a: [number, number]; b: [number, number]; nx: number; nz: number; h: number;
}
const data = new Uint8Array(N * N);
let live: THREE.DataTexture | null = null;

export function setFrontMask(cx: number, cz: number, list: readonly Marked[]) {
  const R = FRONT_MASK.uFrontRect.value;
  if (!list.length) return void (R.w = 0);
  const x0 = Math.floor(cx / CELL - N / 2) * CELL, z0 = Math.floor(cz / CELL - N / 2) * CELL;
  data.fill(0);
  for (const q of list) {
    const dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1], L = Math.hypot(dx, dz), v = Math.min(255, Math.round(q.h / STEP));
    const n = Math.ceil(L / 0.1);
    for (let i = 0; i <= n; i++)
      for (let d = IN0; d <= IN1; d += 0.1) {
        const X = Math.floor((q.a[0] + (dx * i) / n - q.nx * d - x0) / CELL), Z = Math.floor((q.a[1] + (dz * i) / n - q.nz * d - z0) / CELL);
        if (X >= 0 && Z >= 0 && X < N && Z < N) data[Z * N + X] = v;
      }
  }
  if (!live) {
    live = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
    live.magFilter = live.minFilter = THREE.NearestFilter;
    live.generateMipmaps = false;
    FRONT_MASK.uFrontMask.value = live;
  }
  live.needsUpdate = true;
  R.set(x0, z0, CELL, N);
}
