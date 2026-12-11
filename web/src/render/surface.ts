// Weather state shared by the surface shaders (roads, pavements, roofs), set each frame by
// render/environment.ts from what the ground holds (sim/climate.ts `Ground`).
export const SURFACE = {
  /** How wet the ground is, 0..1 (it stays wet a while after the rain). */
  uWet: { value: 0 },
  /** Standing water, 0..1 (fills in real rain, drains more slowly than the surface dries). */
  uPuddle: { value: 0 },
  /** Rain falling now, 0..1 (drop rings on the ground, drops in the lamp light). */
  uRain: { value: 0 },
  /** Snow cover on pavements and roofs: patches below 1, closed at 1, deep up to 1.5. */
  uSnow: { value: 0 },
  /** Share of that cover the carriageway keeps (tyres and salt clear it). */
  uSnowRoad: { value: 0.3 },
  /** Ice on the ground, 0..1 (no picture yet; the driving reads it). */
  uIce: { value: 0 },
  /** seconds, wraps every 1000 s (rain ripples) */
  uTime: { value: 0 },
};
