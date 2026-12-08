// The kitbash parts, generated in code at start-up with an LOD chain each (see mesh.ts for the
// vertex layout). Dimensions follow the Seoul alleys: 10.5 m spun-concrete poles with a
// galvanised cross-arm, pin insulators and pole transformers; 800 x 560 mm air-conditioner
// outdoor units on angle brackets; aluminium sash balconies on the villas; yellow city-gas risers
// with a meter on every floor; PVC drain pipes; stainless and FRP water tanks on the slabs.
//
// Local frame of façade parts: +x along the wall, +y up, +z out of the wall (z = 0 on the wall).
// Ground parts face +z (away from the wall they stand against, or towards the junction).

import { KB } from './mesh';
import { L } from './tex';
import type { PartType } from './layer';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// Façade parts.

/** Window surround and sill. Origin: middle of the opening's bottom edge; size (w, h). Parts:
 * 1 aluminium surround, 2 rendered surround, 3 granite sill, 4 pressed-metal sill. */
function frame(lod: number) {
  const k = new KB();
  for (const [part, layer, fw, fd] of [[1, L.SASH, 0.055, 0.05], [2, L.RENDER, 0.1, 0.04]] as const) {
    k.s({ layer, mode: 0, part, ao: 1 });
    // jambs (their inner faces are the reveal)
    k.box([-fw, 0, 0], [0, 0, fd], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 0], skip: 'zyY' });
    k.box([0, 0, 0], [fw, 0, fd], { a0: [0.5, 0, 0], a1: [0.5, 1, 0], skip: 'zyY' });
    // head with a small drip lip
    k.box([-fw, 0, 0], [fw, fw, fd + 0.012], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'z' });
    if (lod === 0) k.box([-fw, -0.012, fd], [fw, 0, fd + 0.012], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'zY' });
  }
  // sill: granite slab (part 3) or a folded metal one
  for (const [part, layer, t, d] of [[3, L.GRANITE, 0.045, 0.11], [0, L.SASH, 0.02, 0.07]] as const) {
    k.s({ layer, mode: 0, part: part === 0 ? 4 : part, ao: 1 });
    k.box([-0.08, -t, 0], [0.08, 0, d], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0], skip: 'z', aoBottom: 0.75 });
    if (lod === 0) k.box([-0.08, -t - 0.015, d - 0.02], [0.08, -t, d], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0], skip: 'zY', aoBottom: 0.7 });
  }
  return k.build();
}

/** Security bars (방범창) standing off the wall over the opening. Origin as the frame; size
 * (w, h) of the opening. Vertical bars every ~13 cm (12 across), two flats, a frame. */
function bars(lod: number) {
  const k = new KB().s({ layer: L.PAINT, mode: 0, part: 0, ao: 1 });
  const z0 = 0.06, t = 0.022, m = 0.035;
  // frame
  k.box([-m - t, -m, z0], [-m, m, z0 + t], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 0] });
  k.box([m, -m, z0], [m + t, m, z0 + t], { a0: [0.5, 0, 0], a1: [0.5, 1, 0] });
  k.box([-m - t, -m - t, z0], [m + t, -m, z0 + t], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0] });
  k.box([-m - t, m, z0], [m + t, m + t, z0 + t], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0] });
  // stand-offs to the wall at the corners
  for (const [sx, sy] of [[-0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]] as const) {
    const ox = sx < 0 ? -m - t * 0.5 : m + t * 0.5, oy = sy ? m - 0.02 : -m + 0.02;
    k.box([ox - 0.012, oy - 0.012, 0], [ox + 0.012, oy + 0.012, z0], { a0: [sx, sy, 0], a1: [sx, sy, 0], skip: 'zZ' });
  }
  const nb = lod === 0 ? 12 : 6;
  const bt = lod === 0 ? 0.014 : 0.02;
  for (let i = 1; i < nb; i++) {
    const f = i / nb - 0.5;
    k.box([-bt / 2, -m, z0 + 0.004], [bt / 2, m, z0 + 0.004 + bt], { a0: [f, 0, 0], a1: [f, 1, 0], skip: 'yYz' });
  }
  for (const fy of lod === 0 ? [0.33, 0.66] : [0.5]) k.box([-m, -0.015, z0 + 0.018], [m, 0.015, z0 + 0.024], { a0: [-0.5, fy, 0], a1: [0.5, fy, 0], skip: 'z' });
  return k.build();
}

/** Air-conditioner outdoor unit (실외기) on two angle brackets, with its refrigerant pipes
 * wrapped in tape running into the wall. Origin: bottom of the body on the wall. */
function aircon(lod: number) {
  const k = new KB().s({ layer: L.PAINT, mode: 0, part: 0, ao: 1 });
  const W = 0.8, H = 0.56, z0 = 0.06, D = 0.28;
  k.box([-W / 2, 0, z0], [W / 2, H, z0 + D], { decal: 'Z', decalLayer: L.ACFRONT, aoBottom: 0.8 });
  if (lod === 0) {
    // fan guard rim and the louvred top cover overhanging a little
    const pts: V3[] = [];
    for (let i = 0; i <= 14; i++) pts.push([-0.112 + Math.cos((i / 14) * TAU) * 0.2, 0.29 + Math.sin((i / 14) * TAU) * 0.2, z0 + D + 0.012]);
    k.s({ layer: L.PAINT }).tube(pts, 0.011, 5);
    k.box([-W / 2 - 0.01, H, z0 - 0.005], [W / 2 + 0.01, H + 0.018, z0 + D + 0.012], { skip: 'z' });
    // rubber feet
    k.s({ layer: L.RUBBER });
    for (const x of [-0.3, 0.3]) k.box([x - 0.04, -0.03, z0 + 0.04], [x + 0.04, 0, z0 + D - 0.04], { skip: 'Y' });
    // refrigerant pipes: out of the right side, along and into the wall
    k.s({ layer: L.PVC });
    for (const [y, r] of [[0.14, 0.024], [0.07, 0.018]] as const) {
      k.tube([[W / 2 - 0.02, y, z0 + 0.12], [W / 2 + 0.08, y, z0 + 0.12], [W / 2 + 0.14, y, z0 + 0.06], [W / 2 + 0.16, y - 0.02, 0.02], [W / 2 + 0.16, y - 0.05, -0.01]], r, 6);
    }
  }
  // brackets: a wall plate, an arm under the unit, a diagonal brace
  k.s({ layer: L.STEEL });
  for (const x of [-0.29, 0.29]) {
    k.box([x - 0.02, -0.36, 0], [x + 0.02, 0.02, 0.012], { skip: 'z' });
    k.box([x - 0.018, -0.035, 0], [x + 0.018, -0.03 + 0.0, z0 + D + 0.03], { skip: 'z' });
    if (lod === 0) k.box([x - 0.018, -0.035 - 0.035, 0], [x - 0.014, -0.03, z0 + D + 0.03], { skip: 'z' });
    // brace from the foot of the plate to the end of the arm
    const len = Math.hypot(0.32, z0 + D);
    const ang = Math.atan2(z0 + D, 0.32);
    k.at([x, -0.34, 0.006], 0, -ang).box([-0.015, 0, -0.008], [0.015, len, 0.008]).pop();
  }
  return k.build();
}

/** A villa balcony (빌라 베란다) for one bay and one floor. Origin: the bay's middle on the wall
 * at floor level; size (bay width, storey height, depth). Parts: 1 closed in with aluminium
 * sashes over a tiled parapet, 2 open with a painted railing, 3 the roof slab (top floor). */
function balcony(lod: number) {
  const k = new KB().s({ layer: L.RENDER, mode: 0, part: 0, ao: 1 });
  const ST = 0.16;
  // floor slab (its edge shows on every floor)
  k.box([-0.5 * 0, -ST, 0], [0, 0, 0], { a0: [-0.5, 0, 0], a1: [0.5, 0, 1], skip: 'z', aoBottom: 0.7 });
  if (lod === 2) {
    // far: the parapet front and the glazing / railing as two flat panels
    k.s({ part: 1, layer: L.TILE }).box([0, 0, -0.08], [0, 0.95, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1], skip: 'zy' });
    k.s({ part: 1, layer: L.GLASS }).box([0, 0.95, -0.06], [0, -ST, -0.04], { a0: [-0.5, 0, 1], a1: [0.5, 1, 1], skip: 'zy' });
    k.s({ part: 2, layer: L.PAINT }).box([0, 0, -0.03], [0, 1.0, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1], skip: 'z' });
    k.s({ part: 3, layer: L.RENDER }).box([0, -ST, 0], [0, 0, 0], { a0: [-0.5, 1, 0], a1: [0.5, 1, 1], skip: 'z', aoBottom: 0.7 });
    return k.build();
  }
  // ---- 1: closed balcony
  k.s({ part: 1, layer: L.TILE });
  k.box([0, 0, -0.1], [0, 0.95, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1], skip: 'z' });
  k.box([0, 0, 0], [0.1, 0.95, 0], { a0: [-0.5, 0, 0], a1: [-0.5, 0, 1], skip: 'x' });
  k.box([-0.1, 0, 0], [0, 0.95, 0], { a0: [0.5, 0, 0], a1: [0.5, 0, 1], skip: 'X' });
  k.s({ layer: L.SASH });
  k.box([0, 0.95, -0.11], [0, 1.0, 0.01], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1] }); // sill rail
  k.box([0, -ST - 0.06, -0.09], [0, -ST, -0.03], { a0: [-0.5, 1, 1], a1: [0.5, 1, 1] }); // head rail
  k.s({ layer: L.GLASS });
  k.box([0, 1.0, -0.065], [0, -ST - 0.06, -0.055], { a0: [-0.5, 0, 1], a1: [0.5, 1, 1], skip: 'z' });
  k.box([0.04, 1.0, 0], [0.05, -ST - 0.06, 0], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 1], skip: 'X' });
  k.box([-0.05, 1.0, 0], [-0.04, -ST - 0.06, 0], { a0: [0.5, 0, 0], a1: [0.5, 1, 1], skip: 'x' });
  k.s({ layer: L.SASH });
  const mull = lod === 0 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.5, 0, 0.5];
  for (const f of mull) k.box([-0.025, 1.0, -0.09], [0.025, -ST - 0.06, -0.03], { a0: [f, 0, 1], a1: [f, 1, 1], skip: 'yY' });
  for (const sx of [-0.5, 0.5]) k.box([-0.025, 1.0, 0], [0.025, -ST - 0.06, 0.05], { a0: [sx, 0, 0.55], a1: [sx, 1, 0.55], skip: 'yY' });
  if (lod === 0) {
    // a transom bar and laundry rails seen through the glass
    k.box([0, 1.75, -0.085], [0, 1.79, -0.035], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1] });
    k.s({ layer: L.STEEL }).box([0.15, -0.35, 0.3], [-0.15, -0.33, 0.32], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0] });
  }
  // ---- 2: open balcony with railing
  k.s({ part: 2, layer: L.PAINT });
  const RT = 0.045;
  k.box([0, 0.97, -RT], [0, 0.97 + RT, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1] });
  k.box([0, 0.06, -0.03], [0, 0.1, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1] });
  for (const sx of [-0.5, 0.5]) {
    const o = sx < 0 ? 0 : -RT;
    k.box([o, 0.97, 0], [o + RT, 0.97 + RT, 0], { a0: [sx, 0, 0], a1: [sx, 0, 1] });
    k.box([o, 0.06, 0], [o + 0.03, 0.1, 0], { a0: [sx, 0, 0], a1: [sx, 0, 1] });
  }
  const nb = lod === 0 ? 18 : 7;
  for (let i = 0; i <= nb; i++) {
    const f = i / nb - 0.5;
    k.box([-0.009, 0.06, -0.03], [0.009, 0.97, -0.012], { a0: [f, 0, 1], a1: [f, 0, 1], skip: 'yY' });
  }
  if (lod === 0) {
    for (const sx of [-0.5, 0.5]) for (let i = 1; i < 5; i++) {
      const f = i / 5;
      const o = sx < 0 ? 0.012 : -0.03;
      k.box([o, 0.06, -0.009], [o + 0.018, 0.97, 0.009], { a0: [sx, 0, f], a1: [sx, 0, f], skip: 'yY' });
    }
    // flower pots on the slab behind the railing
    k.s({ layer: L.POT });
    for (const f of [-0.3, 0.1, 0.32]) k.box([-0.12, 0, -0.42], [0.12, 0.22, -0.2], { a0: [f, 0, 1], a1: [f, 0, 1], skip: 'y' });
    k.s({ layer: L.LEAF, mode: 0 });
    for (const f of [-0.3, 0.1, 0.32]) k.box([-0.16, 0.22, -0.46], [0.16, 0.55, -0.16], { a0: [f, 0, 1], a1: [f, 0, 1], skip: 'y' });
  }
  // ---- 3: roof slab with a little eave
  k.s({ part: 3, layer: L.RENDER });
  k.box([-0.06, -ST, 0], [0.06, 0, 0.08], { a0: [-0.5, 1, 0], a1: [0.5, 1, 1], skip: 'z', aoBottom: 0.7 });
  return k.build();
}

/** Safety railing across the lower part of a window (apartments). Origin: bottom middle of the
 * opening; size (w, railing height). */
function rail(lod: number) {
  const k = new KB().s({ layer: L.SASH, mode: 0, part: 0, ao: 1 });
  const z0 = 0.07;
  k.box([-0.03, 0, z0], [0.03, 0.04, z0 + 0.04], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0] });
  if (lod === 0) k.box([-0.03, 0.03, z0 + 0.005], [0.03, 0.055, z0 + 0.03], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0] });
  for (const sx of [-0.5, 0.5]) k.box([-0.015, 0, 0], [0.015, 0.04, z0 + 0.04], { a0: [sx, 1, 0], a1: [sx, 1, 0], skip: 'z' });
  const nb = lod === 0 ? 10 : 4;
  for (let i = 0; i <= nb; i++) {
    const f = i / nb - 0.5;
    k.box([-0.008, 0.03, z0 + 0.012], [0.008, 0, z0 + 0.028], { a0: [f, 0, 0], a1: [f, 1, 0], skip: 'yY' });
  }
  return k.build();
}

/** A straight pipe along +y: size (radius, length, radius); the layer is the instance's layer
 * offset (gas yellow, PVC, steel). */
function pipe(lod: number) {
  const k = new KB().s({ layer: 0, mode: 12, part: 0, ao: 1 });
  const segs = lod === 0 ? 8 : 4;
  const r0: number[] = [], r1: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * TAU;
    const c = Math.cos(a), s = Math.sin(a);
    r0.push(k.v([0, 0, 0], [c, 0, s], [(i / segs) * 0.3, 0], [c, 0, s]));
    r1.push(k.v([0, 0, 0], [c, 0, s], [(i / segs) * 0.3, 0], [c, 1, s]));
  }
  for (let i = 0; i < segs; i++) k.quad(r0[i], r1[i], r1[i + 1], r0[i + 1]);
  return k.build();
}

/** Fittings on the façade (one part per instance): 1 gas meter with its branch and valve,
 * 2 gas riser foot with the main valve, 3 drain head (scupper and hopper), 4 drain shoe,
 * 5 pipe clamp. Origin on the pipe's axis. */
function fittings() {
  const k = new KB().s({ layer: L.GAS, mode: 0, part: 1, ao: 1 });
  // 1: branch to the meter beside the riser, the meter, the pipe into the wall
  const R = 0.022;
  k.tube([[0, 0.3, 0], [0.12, 0.3, 0], [0.18, 0.3, 0.02], [0.3, 0.3, 0.06], [0.3, 0.2, 0.06]], R, 6);
  k.s({ layer: L.PAINT }).box([0.17, -0.06, 0.0], [0.43, 0.18, 0.15], { decal: 'Z', decalLayer: L.METER });
  k.s({ layer: L.GAS }).tube([[0.3, -0.06, 0.06], [0.3, -0.14, 0.06], [0.3, -0.18, 0.02], [0.3, -0.18, -0.02]], R, 6);
  k.s({ layer: L.HYDRANT }).box([0.08, 0.28, -0.015], [0.1, 0.36, 0.08]); // valve lever
  k.s({ layer: L.STEEL }).cyl([0, 0.18, 0], 0.032, 0.032, 0.05, 8); // clamp band
  // 2: riser foot: elbow out of the ground, the main valve box
  k.s({ part: 2, layer: L.GAS });
  k.tube([[0, 0.5, 0], [0, 0.12, 0], [0, 0.04, 0.06], [0, 0.0, 0.16], [0, -0.1, 0.18]], 0.03, 6);
  k.s({ layer: L.PAINT }).box([-0.09, 0.55, -0.02], [0.09, 0.75, 0.1], { aoBottom: 0.8 });
  k.s({ layer: L.HYDRANT }).box([-0.06, 0.66, 0.1], [0.06, 0.68, 0.16]);
  // 3: drain head: scupper through the parapet into a hopper on the pipe
  k.s({ part: 3, layer: L.PVC });
  k.lathe([0, 0, 0], [[0.05, 0], [0.06, 0.05], [0.12, 0.18], [0.12, 0.24], [0.1, 0.24]], 8);
  k.tube([[0, 0.26, -0.02], [0, 0.32, -0.05], [0, 0.34, -0.12]], 0.04, 6);
  // 4: drain shoe turning out to the pavement
  k.s({ part: 4, layer: L.PVC });
  k.tube([[0, 0.3, 0], [0, 0.12, 0], [0, 0.06, 0.04], [0, 0.04, 0.16]], 0.052, 8);
  k.s({ layer: L.RENDER }).box([-0.14, -0.02, 0.04], [0.14, 0.02, 0.4]);
  // 5: clamp
  k.s({ part: 5, layer: L.STEEL });
  k.cyl([0, -0.02, 0], 0.06, 0.06, 0.04, 8);
  k.box([-0.012, -0.02, -0.12], [0.012, 0.02, 0]);
  return k.build();
}

/** Electric meter box (계량기함) with a rain cap, the conduit out of its top. Origin: bottom
 * middle on the wall; size (w, h, d). */
function emeter() {
  const k = new KB().s({ layer: L.PAINT, mode: 0, part: 0, ao: 1 });
  k.box([0, 0, 0], [0, 0, 0], { a0: [-0.5, 0, 0], a1: [0.5, 1, 1], skip: 'z', decal: 'Z', decalLayer: L.EMETER, aoBottom: 0.85 });
  k.at([0, 0, 0], 0, 0.25).box([-0.03, 0, 0], [0.03, 0.02, 0.05], { a0: [-0.5, 1, 0], a1: [0.5, 1, 1], skip: 'z' }).pop();
  k.s({ layer: L.PVC }).cyl([0, 0, 0], 0.025, 0.025, 0.6, 6, { a0: [0.3, 1, 0.5], a1: [0.3, 1, 0.5], caps: 0 });
  return k.build();
}

/** A run of pipe railing on a parapet: from the origin along +x for the instance length; posts
 * at the start (and at the end with part 1). Size (length, height). */
function parapetRail(lod: number) {
  const k = new KB().s({ layer: L.STEEL, mode: 0, part: 0, ao: 1 });
  const t = 0.04;
  k.box([0, -t, -t / 2], [0, 0, t / 2], { a0: [0, 1, 0], a1: [1, 1, 0] });
  if (lod === 0) k.box([0, -t / 2, -t / 2], [0, 0, t / 2], { a0: [0, 0.5, 0], a1: [1, 0.5, 0] });
  k.box([0, 0, -t / 2], [t, 0, t / 2], { a0: [0, 0, 0], a1: [0, 1, 0], skip: 'y' });
  k.s({ part: 1 }).box([-t, 0, -t / 2], [0, 0, t / 2], { a0: [1, 0, 0], a1: [1, 1, 0], skip: 'y' });
  return k.build();
}

/** Folding-arm shop awning (어닝). Origin: the wall at the top of the cassette, middle; size
 * (width, -, projection). The fabric is the instance's layer offset (L.AWNING + 0..3). */
function awning(lod: number) {
  const k = new KB().s({ layer: L.SASH, mode: 0, part: 0, ao: 1 });
  k.box([0, -0.14, 0], [0, 0.02, 0.17], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0], skip: 'z' });
  k.s({ layer: L.AWNING, mode: 10 });
  const drop = -0.42;
  const n: V3 = [0, 0.94, 0.33];
  const p: V3[] = [[0, -0.06, 0.12], [0, -0.06, 0.12], [0, drop, 0], [0, drop, 0]];
  const a: V3[] = [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 0, 1], [-0.5, 0, 1]];
  // fabric seen from above and from below, then the valance
  k.plane([p[3], p[2], p[1], p[0]], n, [[0, 0], [0, 0], [0, 0], [0, 0]], lod === 0, [a[3], a[2], a[1], a[0]]);
  k.plane(
    [[0, drop - 0.22, 0], [0, drop - 0.22, 0], [0, drop, 0], [0, drop, 0]],
    [0, 0, 1],
    [[0, 0], [0, 0], [0, 0], [0, 0]],
    lod === 0,
    [[-0.5, 0, 1], [0.5, 0, 1], [0.5, 0, 1], [-0.5, 0, 1]],
  );
  k.s({ layer: L.SASH, mode: 0 });
  k.box([0, drop - 0.05, -0.05], [0, drop, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1] }); // front bar
  if (lod === 0) {
    for (const sx of [-0.5, 0.5]) {
      const o = sx < 0 ? 0.25 : -0.25;
      k.box([o - 0.02, drop - 0.07, 0.04], [o + 0.02, drop - 0.04, 0], { a0: [sx, 0, 0], a1: [sx, 0, 1] }); // arms
      k.box([o - 0.04, -0.6, 0], [o + 0.04, -0.12, 0.05], { a0: [sx, 0, 0], a1: [sx, 0, 0], skip: 'z' });
    }
  }
  return k.build();
}

/** A box stretched to the instance size (columns of a car park under a villa, lintels,
 * slabs): x -0.5..0.5, y 0..1, z 0..1 of the size. */
function slab() {
  const k = new KB().s({ layer: L.RENDER, mode: 0, part: 0, ao: 1 });
  k.box([0, 0, 0], [0, 0, 0], { a0: [-0.5, 0, 0], a1: [0.5, 1, 1], skip: 'z', aoBottom: 0.8 });
  return k.build();
}

/** Rooftop stair tower or room: rendered box with a cap slab, a steel door on +z, a small
 * window on +x (part 1), a door canopy (part 2). Origin: centre of the floor; size (w, h, d). */
function tower(lod: number) {
  const k = new KB().s({ layer: L.RENDER, mode: 0, part: 0, ao: 1 });
  k.box([0, 0, 0], [0, 0, 0], { a0: [-0.5, 0, -0.5], a1: [0.5, 1, 0.5], skip: 'y', aoBottom: 0.75 });
  k.box([-0.15, 0, -0.15], [0.15, 0.16, 0.15], { a0: [-0.5, 1, -0.5], a1: [0.5, 1, 0.5], aoBottom: 0.7 });
  if (lod === 2) return k.build();
  k.s({ layer: L.DOOR }).box([-0.45, 0, 0], [0.45, 2.0, 0.035], { a0: [0, 0, 0.5], a1: [0, 0, 0.5], skip: 'z', decal: 'Z', decalLayer: L.DOOR });
  k.s({ layer: L.SASH }).box([-0.5, 2.0, 0], [0.5, 2.06, 0.05], { a0: [0, 0, 0.5], a1: [0, 0, 0.5], skip: 'z' });
  k.s({ part: 1, layer: L.GLASS }).box([0, 1.3, -0.4], [0.03, 1.9, 0.4], { a0: [0.5, 0, 0], a1: [0.5, 0, 0], skip: 'x' });
  if (lod === 0) {
    k.s({ part: 1, layer: L.PAINT });
    for (let i = 0; i < 6; i++) k.box([0.035, 1.3, -0.38 + i * 0.152], [0.05, 1.9, -0.37 + i * 0.152], { a0: [0.5, 0, 0], a1: [0.5, 0, 0], skip: 'x' });
  }
  k.s({ part: 2, layer: L.RENDER }).box([-0.65, 2.25, 0], [0.65, 2.33, 0.55], { a0: [0, 0, 0.5], a1: [0, 0, 0.5], skip: 'z', aoBottom: 0.7 });
  return k.build();
}

/** Rooftop water tanks (one part per instance): 1 stainless cylinder with a domed top on a steel
 * stand; 2 round PE tank straight on the slab; 3 bolted FRP panel tank on a stand. Origin: the
 * slab; size (radius, height, radius). */
function tank(lod: number) {
  const k = new KB().s({ layer: L.STAINLESS, mode: 0, part: 1, ao: 1 });
  const segs = lod === 0 ? 20 : lod === 1 ? 10 : 6;
  const STAND = 0.5;
  // ring helper: radius by anchor (cos, sin) * size.x, height fixed + anchor y * size.y
  const ring = (y: number, ay: number, rs: number, n: number, ao = 1) => {
    const ids: number[] = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const c = Math.cos(a), s = Math.sin(a);
      ids.push(k.v([0, y, 0], [c, 0, s], [(i / n) * 4, y], [c * rs, ay, s * rs], ao));
    }
    return ids;
  };
  const wall = (r0: number[], r1: number[]) => {
    for (let i = 0; i < r0.length - 1; i++) k.quad(r0[i], r1[i], r1[i + 1], r0[i + 1]);
  };
  // 1: stainless
  k.s({ layer: L.STAINLESS, mode: 2, part: 1 });
  const b0 = ring(STAND, 0, 1, segs, 0.8), b1 = ring(STAND, 1, 1, segs);
  wall(b0, b1);
  const dome = lod === 0 ? [[0.75, 0.12], [0.4, 0.2], [0.0, 0.23]] : [[0.5, 0.18], [0, 0.23]];
  let prev = b1;
  for (const [rs, dy] of dome) {
    const r = ring(STAND + dy, 1, rs, segs);
    wall(prev, r);
    prev = r;
  }
  k.s({ mode: 0 }).disc([0, STAND, 0], 0, segs, -1);
  if (lod < 2) {
    k.s({ layer: L.STEEL, mode: 0 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + Math.PI / 4;
      const c = Math.cos(a) * 0.8, s = Math.sin(a) * 0.8;
      k.box([-0.03, 0, -0.03], [0.03, STAND, 0.03], { a0: [c, 0, s], a1: [c, 0, s], skip: 'y' });
    }
    k.box([-0.03, STAND - 0.06, -0.03], [0.03, STAND, 0.03], { a0: [-0.6, 0, 0], a1: [0.6, 0, 0] });
    k.box([-0.03, STAND - 0.06, -0.03], [0.03, STAND, 0.03], { a0: [0, 0, -0.6], a1: [0, 0, 0.6] });
    if (lod === 0) {
      // manhole lid, overflow and supply pipes
      k.cyl([0, STAND + 0.23, 0], 0.22, 0.2, 0.06, 10, { a0: [0, 1, 0], a1: [0, 1, 0] });
      // supply pipe up the side
      k.s({ layer: L.PVC }).box([-0.025, 0, -0.025], [0.025, STAND, 0.025], { a0: [1.1, 0, 0], a1: [1.1, 0.9, 0] });
    }
  }
  // 2: PE tank on the slab, ribbed, with a screw lid
  k.s({ layer: L.PLASTIC, mode: 2, part: 2 });
  const ribs = lod === 0 ? 5 : lod === 1 ? 2 : 0;
  let pr = ring(0, 0, 1, segs, 0.8);
  for (let i = 1; i <= ribs * 2; i++) {
    const r = ring(0, i / (ribs * 2 + 1), i % 2 ? 1.025 : 1, segs);
    wall(pr, r);
    pr = r;
  }
  const t1 = ring(0, 1, 1, segs);
  wall(pr, t1);
  const t2 = ring(0.1, 1, 0.85, segs);
  wall(t1, t2);
  const t3 = ring(0.14, 1, 0.3, segs);
  wall(t2, t3);
  const t4 = ring(0.14, 1, 0, segs);
  wall(t3, t4);
  if (lod === 0) k.cyl([0, 0.14, 0], 0.18, 0.18, 0.08, 10, { a0: [0, 1, 0], a1: [0, 1, 0] });
  // 3: FRP panel tank on a stand (square: size.x is half the side)
  k.s({ layer: L.FRP, mode: 0, part: 3 });
  k.box([0, STAND, 0], [0, STAND, 0], { a0: [-0.9, 0, -0.9], a1: [0.9, 1, 0.9], aoBottom: 0.85 });
  if (lod < 2) {
    k.s({ layer: L.STEEL });
    for (const [sx, sz] of [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]] as const) k.box([-0.04, 0, -0.04], [0.04, STAND, 0.04], { a0: [sx, 0, sz], a1: [sx, 0, sz], skip: 'y' });
    k.box([-0.04, STAND - 0.08, -0.04], [0.04, STAND, 0.04], { a0: [-0.9, 0, -0.85], a1: [0.9, 0, -0.85] });
    k.box([-0.04, STAND - 0.08, -0.04], [0.04, STAND, 0.04], { a0: [-0.9, 0, 0.85], a1: [0.9, 0, 0.85] });
    if (lod === 0) {
      // ladder up the side
      k.box([-0.2, 0, 0], [-0.17, 0.3, 0.04], { a0: [0, 0, 0.9], a1: [0, 1, 0.9], skip: 'y' });
      k.box([0.17, 0, 0], [0.2, 0.3, 0.04], { a0: [0, 0, 0.9], a1: [0, 1, 0.9], skip: 'y' });
      for (let i = 1; i < 7; i++) k.box([-0.17, 0.3 * i, 0.01], [0.17, 0.3 * i + 0.025, 0.035], { a0: [0, 0, 0.9], a1: [0, 0, 0.9] });
    }
  }
  return k.build();
}

// ---------------------------------------------------------------------------------------------
// Alley parts.

/** 한전 concrete pole: the 12 m spun pole of the low-voltage lines with telecom attachments
 * (2.0 m in the ground, 10.0 m above), 190 mm at the top and tapering 1/75 (323 mm at the
 * ground). Origin: foot; +z points to the road, the cross-arm runs along z, 0.25 m under the
 * top. Parts: 1-3 pole transformers (+x, -x, -z), 4 a cluster of telecom terminal boxes,
 * 5 coiled slack cable, 6 a security light on a short arm. */
function pole(lod: number) {
  const H = 10.0, R0 = 0.162, R1 = 0.095;
  const rAt = (y: number) => R0 + (R1 - R0) * (y / H);
  const segs = lod === 0 ? 14 : lod === 1 ? 8 : 5;
  const k = new KB().s({ layer: L.CONC, mode: 1, part: 0, ao: 1 });
  k.cyl([0, 0, 0], R0, R1, H, segs, { caps: 2, ao0: 0.7 });
  k.s({ mode: 0 }).cyl([0, H, 0], R1 + 0.01, 0.02, 0.12, segs, { caps: 0 });
  if (lod < 2) {
    // guard sleeve and the flyers
    // (guard 1.2-1.5 m tall; flyers and stickers at 1.2-2.2 m)
    k.s({ layer: L.BAND, mode: 1 }).cyl([0, 0.05, 0], rAt(0.05) + 0.008, rAt(1.4) + 0.008, 1.35, segs, { caps: 0 });
    k.s({ layer: L.FLYER, mode: 1 }).cyl([0, 1.42, 0], rAt(1.42) + 0.005, rAt(2.3) + 0.005, 0.88, segs, { caps: 0, uRep: 1, v0: 0, v1: 1 });
    // pole number plate (about 15 x 8 cm) facing the road
    k.s({ layer: L.STAINLESS, mode: 0 }).box([-0.075, 2.35, rAt(2.4) - 0.01], [0.075, 2.43, rAt(2.4) + 0.006]);
  }
  // cross-arm (완금) with braces and a U-bolt band
  k.s({ layer: L.STEEL, mode: 0 });
  const AY = 9.75;
  if (lod === 0) {
    k.box([-0.045, AY - 0.045, -0.9], [0.045, AY - 0.04, 0.9]);
    k.box([0.04, AY - 0.045, -0.9], [0.045, AY + 0.045, 0.9]);
  } else k.box([-0.045, AY - 0.045, -0.9], [0.045, AY + 0.045, 0.9]);
  k.cyl([0, AY - 0.06, 0], rAt(AY) + 0.012, rAt(AY) + 0.012, 0.12, Math.min(segs, 10), { caps: 0 });
  if (lod < 2) {
    for (const sz of [-1, 1]) {
      const len = Math.hypot(0.62, 0.5);
      k.at([0, AY - 0.55, 0], 0, sz * -Math.atan2(0.62, 0.5)).box([-0.02, 0, -0.006], [0.02, len, 0.006]).pop();
    }
  }
  // pin insulators (애자) on the arm, a rack for the neutral, clamps for the telecom lines
  const ins = (x: number, y: number, z: number) => {
    if (lod === 0) k.lathe([x, y, z], [[0.012, 0], [0.012, 0.03], [0.07, 0.05], [0.055, 0.08], [0.06, 0.1], [0.035, 0.13], [0.03, 0.16], [0, 0.17]], 10);
    else k.cyl([x, y, z], 0.05, 0.035, 0.15, lod === 1 ? 6 : 4, { caps: 2 });
  };
  k.s({ layer: L.PAINT });
  ins(0, AY + 0.045, 0.75);
  ins(0, AY + 0.045, -0.75);
  if (lod < 2) ins(0, AY + 0.045, 0.3);
  k.s({ layer: L.STEEL });
  k.box([-0.03, 9.1, rAt(9.1)], [0.03, 9.22, rAt(9.1) + 0.12]);
  if (lod < 2) for (const [y, z] of [[7.9, 0.2], [7.6, -0.25]] as const) k.box([-0.03, y - 0.05, -Math.abs(z)], [0.03, y + 0.03, Math.abs(z)]);
  // (no step bolts: the alleys' poles show none)
  // transformers: 1 on +x, 2 on -x, 3 on -z (bank of three)
  const xf = (part: number, yaw: number) => {
    k.s({ part, layer: L.TRANSF, mode: 1 });
    k.at([0, 0, 0], yaw);
    const off = rAt(8.2) + 0.3;
    k.cyl([off, 7.85, 0], 0.25, 0.25, 0.85, lod === 0 ? 14 : lod === 1 ? 8 : 5, { caps: 3, uRep: 1, v0: 0.05, v1: 0.95 });
    k.s({ layer: L.TRANSF, mode: 0 });
    if (lod < 2) {
      k.cyl([off, 8.7, 0], 0.26, 0.2, 0.06, lod === 0 ? 14 : 8, { caps: 2 });
      // hanger bracket and band
      k.s({ layer: L.STEEL }).box([rAt(8.4), 8.45, -0.03], [off - 0.24, 8.55, 0.03]);
      k.box([rAt(8.0), 7.95, -0.03], [off - 0.24, 8.05, 0.03]);
      // bushings and drop leads up to the line
      k.s({ layer: L.PAINT });
      for (const z of [-0.1, 0.1]) {
        if (lod === 0) k.lathe([off, 8.76, z], [[0.025, 0], [0.04, 0.03], [0.03, 0.06], [0.04, 0.09], [0.02, 0.13], [0, 0.14]], 8);
        else k.cyl([off, 8.76, z], 0.035, 0.02, 0.13, 5);
      }
      if (lod === 0) {
        k.s({ layer: L.CABLE });
        k.tube([[off, 8.9, -0.1], [off - 0.05, 9.3, -0.3], [0, AY + 0.15, -0.75]], 0.008, 4);
        k.tube([[off, 8.9, 0.1], [off - 0.05, 9.3, 0.3], [0, AY + 0.15, 0.75]], 0.008, 4);
        // fused cut-out on the arm
        k.s({ layer: L.PAINT }).cyl([0.07, AY - 0.4, 0.55], 0.02, 0.02, 0.32, 6);
      }
    }
    k.pop();
  };
  xf(1, 0);
  xf(2, Math.PI);
  xf(3, Math.PI / 2);
  // 4: telecom terminal boxes, a cluster in grey and black plastic around the pole
  const bz = rAt(6.6) + 0.02;
  k.s({ part: 4, layer: L.PAINT, mode: 0 });
  k.box([-0.16, 6.35, bz], [0.16, 6.85, bz + 0.16], { decal: 'Z', decalLayer: L.TBOX, aoBottom: 0.8 });
  k.s({ layer: L.CABLE });
  if (lod < 2) {
    k.at([0, 0, 0], Math.PI / 2).box([-0.12, 6.5, rAt(6.6) + 0.02], [0.12, 6.9, rAt(6.6) + 0.15], { aoBottom: 0.8 }).pop();
    k.at([0, 0, 0], -Math.PI / 2).box([-0.1, 6.0, rAt(6.2) + 0.02], [0.1, 6.28, rAt(6.2) + 0.13], { aoBottom: 0.8 }).pop();
    k.at([0, 0, 0], Math.PI).box([-0.14, 6.6, rAt(6.7) + 0.02], [0.14, 6.85, rAt(6.7) + 0.14], { aoBottom: 0.8 }).pop();
    k.s({ layer: L.STEEL }).cyl([0, 6.55, 0], rAt(6.55) + 0.01, rAt(6.55) + 0.01, 0.05, Math.min(segs, 10), { caps: 0 });
    if (lod === 0) {
      k.s({ layer: L.CABLE });
      k.tube([[0.08, 6.85, bz + 0.08], [0.08, 7.2, bz + 0.05], [0.05, 7.55, 0.2]], 0.012, 4);
      k.tube([[-0.08, 6.35, bz + 0.08], [-0.1, 6.0, bz + 0.04], [-0.1, 5.2, rAt(5.2) + 0.02], [-0.1, 4.5, rAt(4.5) + 0.02]], 0.01, 4);
    }
  }
  // 6: security light (보안등): short arm and a flat LED head over the road at about 5.6 m
  k.s({ part: 6, layer: L.PAINT, mode: 0 });
  k.box([-0.025, 5.55, rAt(5.6)], [0.025, 5.6, rAt(5.6) + 0.7]);
  k.box([-0.11, 5.5, rAt(5.6) + 0.55], [0.11, 5.6, rAt(5.6) + 1.0], { aoBottom: 0.9 });
  if (lod < 2) k.s({ layer: L.GLASS }).box([-0.08, 5.49, rAt(5.6) + 0.6], [0.08, 5.5, rAt(5.6) + 0.95], { skip: 'YxXzZ' });
  // 5: coil of slack cable hung on the -x side
  k.s({ part: 5, layer: L.CABLE, mode: 0 });
  const turns = lod === 0 ? 3 : 1;
  for (let t = 0; t < turns; t++) {
    const pts: V3[] = [];
    const n = lod === 0 ? 16 : 8;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      pts.push([-(rAt(6.2) + 0.06 + t * 0.025), 6.2 - 0.32 + Math.cos(a) * 0.32, Math.sin(a) * 0.32 + t * 0.02]);
    }
    k.tube(pts, lod === 0 ? 0.014 : 0.02, lod === 0 ? 4 : 3);
  }
  return k.build();
}

/** Ground clutter, one family (parts select what an instance shows; ground parts face +z with
 * their back to a wall). Bits: 1 hydrant; 2 food-waste bin; 3-8 crates 1-6 (stacked two high
 * in pairs along x); 9-14 pots 1-6 along x; 15-17 styrofoam boxes 1-3; 18-21 tyres 1-4
 * (stacked); 22-23 cones 1-2; 24 used-clothing bin. */
function clutter(lod: number) {
  const k = new KB();
  const sg = lod === 0 ? 1 : 0.5;
  const seg = (n: number) => Math.max(5, Math.round(n * sg));
  // 1: hydrant: base flange, body, bonnet, two outlets with caps
  k.s({ layer: L.HYDRANT, mode: lod === 0 ? 1 : 0, part: 1, ao: 1 });
  k.cyl([0, 0, 0], 0.16, 0.16, 0.05, seg(12), { caps: 2, uRep: 1 });
  k.cyl([0, 0.05, 0], 0.11, 0.11, 0.62, seg(12), { caps: 0, uRep: 1, v0: 0, v1: 1 });
  k.s({ mode: 0 }).lathe([0, 0.67, 0], [[0.13, 0], [0.13, 0.04], [0.1, 0.1], [0.04, 0.16], [0.03, 0.2], [0, 0.21]], seg(12));
  for (const a of [Math.PI / 2, -Math.PI / 2]) k.at([0, 0.45, 0], a, Math.PI / 2).cyl([0, 0.09, 0], 0.05, 0.05, 0.1, seg(8)).pop();
  if (lod === 0) k.at([0, 0.38, 0], 0, Math.PI / 2).cyl([0, 0.1, 0], 0.07, 0.07, 0.07, 10).pop();
  // 2: food-waste bin (120 L): tapered body, hinged lid, wheels at the back
  k.s({ layer: L.PLASTIC, mode: 0, part: 2 });
  k.box([-0.25, 0.08, -0.27], [0.25, 0.92, 0.25], { decal: 'Z', decalLayer: L.FOODBIN, aoBottom: 0.8 });
  k.box([-0.27, 0.92, -0.29], [0.27, 0.98, 0.28]);
  if (lod === 0) k.box([-0.2, 0.86, 0.25], [0.2, 0.9, 0.3]);
  k.s({ layer: L.RUBBER });
  for (const x of [-0.2, 0.2]) k.at([x, 0.09, -0.24], 0, 0, Math.PI / 2).cyl([0, -0.03, 0], 0.09, 0.09, 0.06, seg(10)).pop();
  // 3-8: crates (480 x 330 x 300), two per column
  for (let i = 0; i < 6; i++) {
    const col = Math.floor(i / 2), up = i % 2;
    const x = (col - 1) * 0.5, y = up * 0.3;
    k.s({ layer: L.CRATE, mode: 1, part: 3 + i });
    k.box([x - 0.24, y, -0.165], [x + 0.24, y + 0.3, 0.165], { skip: 'y', uv: [0, 0, 1, 1] });
    if (lod === 0) {
      // bottles
      k.s({ layer: L.GLASS, mode: 0 });
      for (let b = 0; b < 4; b++) k.cyl([x - 0.15 + b * 0.1, y + 0.02, 0], 0.03, 0.03, 0.26, 5, { caps: 2 });
    }
  }
  // 9-14: pots along x (the instance origin is shifted for fewer), each with a plant
  for (let i = 0; i < 6; i++) {
    const x = -1.05 + 0.42 * i;
    const r = [0.16, 0.12, 0.18, 0.14, 0.17, 0.11][i];
    const h = r * 1.5;
    k.s({ layer: i % 3 === 1 ? L.PLASTIC : L.POT, mode: 0, part: 9 + i });
    k.lathe([x, 0, 0], [[r * 0.7, 0], [r, h * 0.92], [r * 1.08, h], [r * 0.98, h], [r * 0.92, h * 0.94]], seg(10));
    k.s({ layer: L.SOIL }).disc([x, h * 0.9, 0], r * 0.92, seg(10), 1);
    k.s({ layer: L.LEAF });
    const ph = h * 0.9, ps = r * (1.4 + (i % 2) * 0.8);
    for (let q = 0; q < (lod === 0 ? 3 : 2); q++) {
      const a = (q / 3) * Math.PI + i;
      const c = Math.cos(a) * ps, s = Math.sin(a) * ps;
      k.plane([[x - c, ph, -s], [x + c, ph, s], [x + c, ph + ps * 1.4, s], [x - c, ph + ps * 1.4, -s]], [s, 0, -c], [[0, 0], [1, 0], [1, 1], [0, 1]], true);
    }
  }
  // 15-17: styrofoam boxes with greens (상추, 고추)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.62;
    k.s({ layer: L.STYRO, mode: 0, part: 15 + i });
    k.box([x - 0.3, 0, -0.2], [x + 0.3, 0.32, 0.2], { aoBottom: 0.8 });
    k.s({ layer: L.SOIL }).box([x - 0.27, 0.32, -0.17], [x + 0.27, 0.325, 0.17], { skip: 'xXzZy' });
    k.s({ layer: L.LEAF });
    for (let q = 0; q < (lod === 0 ? 3 : 1); q++) {
      const zz = -0.1 + q * 0.1;
      k.plane([[x - 0.28, 0.32, zz], [x + 0.28, 0.32, zz], [x + 0.28, 0.62, zz], [x - 0.28, 0.62, zz]], [0, 0, 1], [[0, 0], [2, 0], [2, 1], [0, 1]], true);
    }
  }
  // 18-21: tyres stacked
  for (let i = 0; i < 4; i++) {
    k.s({ layer: L.RUBBER, mode: 0, part: 18 + i });
    const y = 0.11 + i * 0.205;
    const pts: V3[] = [];
    const n = seg(16);
    for (let q = 0; q <= n; q++) {
      const a = (q / n) * TAU;
      pts.push([Math.cos(a) * 0.22, y, Math.sin(a) * 0.22]);
    }
    k.tube(pts, 0.1, lod === 0 ? 7 : 4);
  }
  // 22-23: cones (700 mm)
  for (let i = 0; i < 2; i++) {
    const x = i * 0.42 - 0.21;
    k.s({ layer: L.CONE, mode: 1, part: 22 + i });
    k.box([x - 0.19, 0, -0.19], [x + 0.19, 0.035, 0.19], { uv: [0, 0, 1, 0.05], skip: 'y' });
    k.cyl([x, 0.035, 0], 0.13, 0.025, 0.66, seg(12), { caps: 2, uRep: 1, v0: 0.08, v1: 1 });
  }
  // 24: used-clothing bin
  k.s({ layer: L.CLOTHBIN, mode: 10, part: 24 });
  k.box([-0.5, 0, -0.4], [0.5, 1.75, 0.4], { decal: 'Z', decalLayer: L.CLOTHBIN, aoBottom: 0.8 });
  k.at([0, 1.75, 0], 0, 0).box([-0.52, 0, -0.42], [0.52, 0.06, 0.42]).pop();
  if (lod === 0) k.s({ layer: L.PAINT, mode: 0 }).box([-0.3, 1.25, 0.4], [0.3, 1.5, 0.48]);
  return k.build();
}

/** A city bicycle with a front basket (part 1) and a rear rack (part 2), its length along x,
 * standing on its stand. Frame colour from the instance tint. */
function bike(lod: number) {
  const k = new KB().s({ layer: L.RUBBER, mode: 0, part: 0, ao: 1 });
  const R = 0.33, wx = 0.52;
  const n = lod === 0 ? 20 : 8;
  for (const x of [-wx, wx]) {
    const pts: V3[] = [];
    for (let q = 0; q <= n; q++) {
      const a = (q / n) * TAU;
      pts.push([x + Math.cos(a) * R, R + Math.sin(a) * R, 0]);
    }
    k.s({ layer: L.RUBBER }).tube(pts, 0.022, lod === 0 ? 5 : 3);
    if (lod === 0) {
      k.s({ layer: L.STEEL });
      const rim: V3[] = pts.map((p) => [x + (p[0] - x) * 0.9, R + (p[1] - R) * 0.9, 0]);
      k.tube(rim, 0.008, 3);
      for (let s = 0; s < 12; s++) {
        const a = (s / 12) * TAU;
        k.tube([[x, R, 0], [x + Math.cos(a) * R * 0.9, R + Math.sin(a) * R * 0.9, 0]], 0.0025, 3);
      }
    }
  }
  // frame (step-through city frame)
  k.s({ layer: L.PAINT });
  const r = lod === 0 ? 0.017 : 0.022, sg = lod === 0 ? 6 : 3;
  const P = {
    rear: [-wx, R, 0] as V3, bb: [-0.05, 0.3, 0] as V3, seat: [-0.2, 0.95, 0] as V3, head: [0.38, 0.92, 0] as V3, fork: [wx, R, 0] as V3, low: [0.1, 0.42, 0] as V3,
  };
  k.tube([P.head, P.low, P.bb], r * 1.3, sg);
  k.tube([P.bb, P.seat], r, sg);
  k.tube([P.rear, P.bb], r * 0.8, sg);
  k.tube([P.rear, [-0.22, 0.78, 0]], r * 0.8, sg);
  k.tube([P.head, [0.42, 1.0, 0]], r, sg);
  k.tube([[0.4, 0.86, 0], P.fork], r * 0.8, sg);
  // bars, saddle, crank
  k.s({ layer: L.STEEL });
  k.tube([[0.3, 1.04, -0.28], [0.42, 1.02, -0.2], [0.42, 1.02, 0.2], [0.3, 1.04, 0.28]], 0.012, sg);
  k.s({ layer: L.RUBBER }).box([-0.32, 0.98, -0.09], [-0.08, 1.04, 0.09]);
  k.s({ layer: L.STEEL }).tube([[-0.22, 0.95, 0], [-0.2, 0.99, 0]], 0.013, 4);
  if (lod === 0) {
    k.tube([[-0.05, 0.3, -0.1], [-0.05, 0.3, 0.1]], 0.012, 4);
    k.tube([[-0.05, 0.3, 0.1], [0.09, 0.22, 0.1]], 0.008, 3);
    k.tube([[-0.05, 0.3, -0.1], [-0.19, 0.38, -0.1]], 0.008, 3);
    // chain guard and fenders
    k.s({ layer: L.PAINT }).box([-wx, 0.27, 0.025], [0.02, 0.36, 0.035]);
    const fender = (x: number, a0: number, a1: number): V3[] => {
      const out: V3[] = [];
      for (let q = 0; q <= 8; q++) {
        const a = a0 + ((a1 - a0) * q) / 8;
        out.push([x + Math.cos(a) * (R + 0.04), R + Math.sin(a) * (R + 0.04), 0]);
      }
      return out;
    };
    k.tube(fender(-wx, 0.2, 2.6), 0.03, 3);
    k.tube(fender(wx, 0.5, 2.2), 0.03, 3);
    // kickstand
    k.s({ layer: L.STEEL }).tube([[-0.25, 0.32, 0.03], [-0.3, 0.0, 0.12]], 0.008, 3);
  }
  // 1: front basket
  k.s({ part: 1, layer: L.STEEL });
  if (lod === 0) {
    for (let i = 0; i <= 4; i++) k.box([0.5 + i * 0.07, 0.72, -0.17], [0.505 + i * 0.07, 0.98, 0.17], { skip: 'yY' });
    for (const y of [0.72, 0.85, 0.98]) k.box([0.5, y, -0.17], [0.78, y + 0.006, 0.17], { skip: 'yY' });
  } else k.box([0.5, 0.72, -0.17], [0.78, 0.98, 0.17]);
  // 2: rear rack
  k.s({ part: 2, layer: L.STEEL }).box([-0.68, 0.8, -0.1], [-0.25, 0.82, 0.1]);
  k.tube([[-0.6, 0.8, 0.09], [-wx, R, 0.05]], 0.007, 3);
  return k.build();
}

/** Corner furniture: 1 convex traffic mirror on its post, facing +z and tilted down; 2 CCTV
 * pole with two cameras, the yellow sign and an emergency bell box. */
function cornerKit(lod: number) {
  const k = new KB().s({ layer: L.STEEL, mode: 0, part: 1, ao: 1 });
  const segs = lod === 0 ? 10 : 5;
  k.cyl([0, 0, 0], 0.038, 0.038, 2.95, segs, { caps: 2 });
  k.s({ layer: L.BAND, mode: 1 }).cyl([0, 0.6, 0], 0.041, 0.041, 0.9, segs, { caps: 0 });
  // the head: built facing +y, turned to face +z, tilted 10 degrees down
  k.at([0, 2.65, 0.06], 0, Math.PI / 2 + 0.18);
  // housing (orange back), then the mirror face
  k.s({ layer: L.CONE, mode: 0 }).cyl([0, -0.04, 0], 0.4, 0.4, 0.04, lod === 0 ? 24 : 10, { caps: 1 });
  k.s({ layer: L.MIRROR, mode: 1 });
  const n = lod === 0 ? 24 : 10;
  const mid = k.v([0, 0.045, 0], [0, 1, 0], [0.5, 0.5]);
  const ids: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    ids.push(k.v([Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [Math.cos(a) * 0.3, 0.95, Math.sin(a) * 0.3], [0.5 + Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5]));
  }
  for (let i = 0; i < n; i++) k.tri(mid, ids[i + 1], ids[i]);
  k.pop();
  // 2: CCTV pole
  k.s({ part: 2, layer: L.PAINT, mode: 0 });
  k.cyl([0, 0, 0], 0.06, 0.05, 4.6, segs, { caps: 2 });
  k.box([-0.03, 4.4, 0], [0.03, 4.46, 0.7]);
  for (const x of [-0.12, 0.12]) {
    k.box([x - 0.06, 4.22, 0.45], [x + 0.06, 4.36, 0.72]);
    if (lod === 0) k.s({ layer: L.GLASS }).box([x - 0.04, 4.24, 0.72], [x + 0.04, 4.34, 0.73]).s({ layer: L.PAINT });
  }
  k.box([-0.12, 3.2, 0.06], [0.12, 3.5, 0.2]); // recorder box
  k.s({ layer: L.CCTVSIGN }).box([-0.25, 2.2, 0.06], [0.25, 2.65, 0.08], { decal: 'Z', decalLayer: L.CCTVSIGN });
  k.s({ layer: L.CONE }).box([-0.11, 1.2, 0.06], [0.11, 1.5, 0.16], { aoBottom: 0.8 }); // 비상벨
  if (lod === 0) k.s({ layer: L.HYDRANT }).cyl([0, 1.33, 0.16], 0.035, 0.035, 0.02, 8);
  return k.build();
}

/** All part types in the order the planners index them. */
export const T = {
  FRAME: 0,
  BARS: 1,
  AC: 2,
  BALCONY: 3,
  RAIL: 4,
  PIPE: 5,
  FIT: 6,
  EMETER: 7,
  PRAIL: 8,
  AWNING: 9,
  SLAB: 10,
  TOWER: 11,
  TANK: 12,
  POLE: 13,
  CLUTTER: 14,
  BIKE: 15,
  CORNER: 16,
} as const;

/** Ring radius (m) the façade parts are drawn to; the far LODs of the big parts reach `far`. */
export function partTypes(ring: number, far: number, low: boolean): PartType[] {
  const r = ring;
  const near = Math.min(30, r * 0.45);
  const types: PartType[] = [
    { name: 'frame', lods: [{ geom: frame(0), far: near }, { geom: frame(1), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'bars', lods: [{ geom: bars(0), far: near }, { geom: bars(1), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'aircon', lods: [{ geom: aircon(0), far: near }, { geom: aircon(1), far: r }], shadow: 0, fadeOut: 6 },
    { name: 'balcony', lods: [{ geom: balcony(0), far: near }, { geom: balcony(1), far: r }, { geom: balcony(2), far: far * 0.7 }], shadow: 1 },
    { name: 'rail', lods: [{ geom: rail(0), far: near }, { geom: rail(1), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'pipe', lods: [{ geom: pipe(0), far: near }, { geom: pipe(1), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'fitting', lods: [{ geom: fittings(), far: r * 0.8 }], shadow: -1 },
    { name: 'emeter', lods: [{ geom: emeter(), far: r * 0.85 }], shadow: -1 },
    { name: 'prail', lods: [{ geom: parapetRail(0), far: near }, { geom: parapetRail(1), far: r * 1.4 }], shadow: -1 },
    { name: 'awning', lods: [{ geom: awning(0), far: r }, { geom: awning(1), far: far * 0.6 }], shadow: 0 },
    { name: 'slab', lods: [{ geom: slab(), far: r * 1.6 }], shadow: 0 },
    { name: 'tower', lods: [{ geom: tower(0), far: near }, { geom: tower(1), far: r * 1.5 }, { geom: tower(2), far }], shadow: 1 },
    { name: 'tank', lods: [{ geom: tank(0), far: near }, { geom: tank(1), far: r * 1.6 }, { geom: tank(2), far }], shadow: 1 },
    { name: 'pole', lods: [{ geom: pole(0), far: near }, { geom: pole(1), far: r * 1.5 }, { geom: pole(2), far }], shadow: 1 },
    { name: 'clutter', lods: [{ geom: clutter(0), far: near * 1.2 }, { geom: clutter(1), far: r * 1.1 }], shadow: 0 },
    { name: 'bike', lods: [{ geom: bike(0), far: near * 0.8 }, { geom: bike(1), far: r }], shadow: 0 },
    { name: 'corner', lods: [{ geom: cornerKit(0), far: near * 1.4 }, { geom: cornerKit(1), far: r * 1.3 }], shadow: 0 },
  ];
  if (low) {
    // retro tiers: the poles and the rooftop tanks and towers, at their simplest
    for (const t of types) {
      const keep = t.name === 'pole' || t.name === 'tank' || t.name === 'tower';
      const last = t.lods[t.lods.length - 1];
      for (const l of t.lods) if (!keep || l !== last) l.geom.dispose();
      t.lods = keep ? [{ geom: last.geom, far }] : [];
      t.shadow = -1;
    }
  }
  return types;
}

/** Dispose every geometry of the part types. */
export function disposeParts(types: PartType[]) {
  for (const t of types) for (const l of t.lods) l.geom.dispose();
}

