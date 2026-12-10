// Night life of the lights: how many windows are lit by building type and hour, whether the shops
// are still open, and a clock for the flicker of televisions. One shared uniform (vec4) read by the
// facade, skyline and sign shaders, so changing it costs no program and no draw.
//
//  x: share of office rooms lit (late work until ~21 h, then cleaners and a few floors)
//  y: share of homes lit (peaks 21-22 h, few after 1 h)
//  z: share of shop fronts open and lit (most until 22-23 h; bars and 24-hour shops after)
//  w: seconds (wrapped), for the TV flicker
// Shares follow the usual pattern of Seoul evenings (offices emptying from 19 h, homes lit from
// dusk to past midnight, most shops shut by 23 h); they are estimates, not survey figures.
import * as THREE from 'three';

export const NIGHT_MIX = { value: new THREE.Vector4(0.5, 0.65, 1, 0) };

// [hour, office, home, shop]; linear in between, wrapping at 24.
const TABLE: [number, number, number, number][] = [
  [0, 0.16, 0.36, 0.4],
  [1, 0.13, 0.24, 0.32],
  [2, 0.11, 0.14, 0.26],
  [4, 0.1, 0.1, 0.22],
  [5, 0.12, 0.16, 0.3],
  [6, 0.25, 0.36, 0.5],
  [7, 0.5, 0.42, 0.7],
  [9, 0.9, 0.2, 0.95],
  [17, 0.95, 0.4, 1],
  [19, 0.85, 0.6, 1],
  [20, 0.68, 0.68, 1],
  [21, 0.5, 0.72, 0.96],
  [22, 0.36, 0.72, 0.85],
  [23, 0.24, 0.58, 0.62],
  [24, 0.16, 0.36, 0.4],
];

/** Set the shares for the hour of day (0..24). */
export function updateNightMix(hours: number) {
  const h = ((hours % 24) + 24) % 24;
  let i = 0;
  while (i < TABLE.length - 2 && TABLE[i + 1][0] <= h) i++;
  const a = TABLE[i], b = TABLE[i + 1];
  const t = (h - a[0]) / Math.max(1e-6, b[0] - a[0]);
  const v = NIGHT_MIX.value;
  v.set(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t, (performance.now() / 1000) % 600);
}

/** Declaration for a fragment shader body (prepended; no other change to the shader text). */
export const NIGHT_DECL = 'uniform vec4 uNightMix;\n';
