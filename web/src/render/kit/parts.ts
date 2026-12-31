// The kitbash parts, generated in code at start-up with an LOD chain each (see mesh.ts for the
// vertex layout). Dimensions follow the Seoul alleys: 14 and 16 m spun-concrete poles with a
// galvanised cross-arm, pin insulators, cut-outs and pole transformers; 800 x 560 mm air-conditioner
// outdoor units on angle brackets; aluminium sash balconies on the villas; yellow city-gas risers
// with a meter on every floor; PVC drain pipes; stainless and FRP water tanks on the slabs.
//
// Local frame of façade parts: +x along the wall, +y up, +z out of the wall (z = 0 on the wall).
// Ground parts face +z (away from the wall they stand against, or towards the junction).

import * as THREE from 'three';
import { KB } from './mesh';
import { L } from './tex';
import type { PartType } from './layer';

type V3 = [number, number, number];
const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------------------------
// Façade parts.

/** Window surround and sill. Origin: middle of the opening's bottom edge; size (w, h). Parts:
 * 1 aluminium surround, 2 rendered surround, 3 granite sill, 4 pressed-metal sill, 5 a deep
 * moulded architrave standing 9 cm proud round the opening (the 1990s villas' 창틀 몰딩: the
 * window reads set back in it), 6 a little rendered hood over the head (창 차양, 0.38 m out). */
function frame(lod: number) {
  const k = new KB();
  // 5: architrave: 0.14 m bands outside the surround, 9 cm proud, a 3 cm step on the inner edge
  {
    const o = 0.055, b = 0.14, d = 0.09;
    k.s({ layer: L.RENDER, mode: 0, part: 5, ao: 1 });
    k.box([-o - b, -o - b, 0], [-o, o + b, d], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 0], skip: 'z' });
    k.box([o, -o - b, 0], [o + b, o + b, d], { a0: [0.5, 0, 0], a1: [0.5, 1, 0], skip: 'z' });
    k.box([-o, o, 0], [o, o + b, d], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'zxX' });
    k.box([-o, -o - b, 0], [o, -o, d], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0], skip: 'zxX', aoBottom: 0.8 });
    if (lod === 0) {
      // the step on the inner edge (a second, shallower band) catches a line of light
      k.box([-o - 0.03, -o - 0.03, d], [-o, o + 0.03, d + 0.025], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 0], skip: 'z' });
      k.box([o, -o - 0.03, d], [o + 0.03, o + 0.03, d + 0.025], { a0: [0.5, 0, 0], a1: [0.5, 1, 0], skip: 'z' });
      k.box([-o, o, d], [o, o + 0.03, d + 0.025], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'zxX' });
    }
  }
  // 6: hood over the head: a thin slab with a drip lip, 0.18 m wider than the opening each side
  {
    k.s({ layer: L.RENDER, mode: 0, part: 6, ao: 1 });
    const y0 = 0.2, t = 0.07, d = 0.38;
    k.box([-0.18, y0, 0], [0.18, y0 + t, d], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'z', aoBottom: 0.65 });
    if (lod === 0) k.box([-0.18, y0 - 0.025, d - 0.025], [0.18, y0, d], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'zY', aoBottom: 0.7 });
  }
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
 * sashes over a tiled parapet, 2 open with a painted railing (its rails and posts), 3 the roof
 * slab (top floor); the open railing's infill: 4 stamped steel panels, 5 frosted glass, 6 bars. */
function balcony(lod: number) {
  const k = new KB().s({ layer: L.RENDER, mode: 0, part: 0, ao: 1 });
  const ST = 0.16;
  // floor slab (its edge shows on every floor)
  k.box([-0.5 * 0, -ST, 0], [0, 0, 0], { a0: [-0.5, 0, 0], a1: [0.5, 0, 1], skip: 'z', aoBottom: 0.7 });
  if (lod === 2) {
    // far: the parapet front and the glazing / railing as two flat panels
    k.s({ part: 1, layer: L.TILE }).box([0, 0, -0.08], [0, 0.95, 0], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1], skip: 'zy' });
    k.s({ part: 1, layer: L.WINGLASS }).box([0, 0.95, -0.06], [0, -ST, -0.04], { a0: [-0.5, 0, 1], a1: [0.5, 1, 1], skip: 'zy', decal: 'Z', decalLayer: L.WINGLASS });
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
  // (the glazing of the enclosed balcony is a room's window: curtains behind, lit at night)
  k.s({ layer: L.WINGLASS });
  k.box([0, 1.0, -0.065], [0, -ST - 0.06, -0.055], { a0: [-0.5, 0, 1], a1: [0.5, 1, 1], skip: 'z', decal: 'Z', decalLayer: L.WINGLASS });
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
  // 6: plain vertical bars (the older villas)
  k.s({ part: 6, layer: L.PAINT });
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
  }
  // 4: stamped steel panels (rings in a grid, cut out between) between the rails, front and ends;
  // 5: frosted glass panes in clamps instead. Thin boxes so the back shows from inside too.
  for (const [part, layer] of [[4, L.BPANEL], [5, L.FROST]] as const) {
    k.s({ part, layer, mode: 0 });
    k.box([0, 0.1, -0.026], [0, 0.94, -0.018], { a0: [-0.5, 0, 1], a1: [0.5, 0, 1], skip: 'yY' });
    k.box([0.006, 0.1, 0], [0.014, 0.94, -0.03], { a0: [-0.5, 0, 0], a1: [-0.5, 0, 1], skip: 'yY' });
    k.box([-0.014, 0.1, 0], [-0.006, 0.94, -0.03], { a0: [0.5, 0, 0], a1: [0.5, 0, 1], skip: 'yY' });
  }
  k.s({ part: 2, layer: L.PAINT });
  if (lod === 0) {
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

/** A lamp tube under an awning's cloth, along x (size x), on two wires; lit as a door lamp (size z). */
function tube() {
  const k = new KB().s({ layer: L.SASH, mode: 0, part: 0, ao: 1 });
  k.box([0.12, 0.025, -0.025], [-0.12, 0.045, 0.025], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0] });
  for (const s of [-0.5, 0.5]) k.box([-0.004 - s * 0.6, 0.045, -0.004], [0.004 - s * 0.6, 0.16, 0.004], { a0: [s, 0, 0], a1: [s, 0, 0], skip: 'yY' });
  k.s({ layer: L.LENS, mode: 3 }).box([0.14, -0.012, -0.018], [-0.14, 0.025, 0.018], { a0: [-0.5, 0, 0], a1: [0.5, 0, 0], skip: 'Y' });
  return k.build();
}

/** A box stretched to the instance size (columns of a car park under a villa, lintels,
 * slabs): x -0.5..0.5, y 0..1, z 0..1 of the size. */
function slab() {
  // (mode 10: the instance's layer offset picks the cladding, L.RENDER + offset)
  const k = new KB().s({ layer: L.RENDER, mode: 10, part: 0, ao: 1 });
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

/** 한전 spun-concrete pole, built as the 16 m equipment pole (기기장치주: 2.5 m in the ground,
 * 13.5 m above); a 14 m line pole (11.6 m above) is the same part with its upper fittings let
 * down by the instance's size y (aKS.y = height - 13.5: every vertex anchored [0, 1, 0] follows
 * the top). Layers after the KEPCO training-centre study (2007, table 2): the 22.9 kV cross-arm
 * 0.25 m under the top, the cut-out (COS) and arrester arm 0.75 m below it, the transformers
 * between 2.8 and 4.0 m under the top, the low-voltage rack at 8.3 m and the telecom messengers
 * at 7.4 and 7.1 m above ground (those stay put on both heights). 190 mm at the top, tapering
 * 1/75 (about 400 mm at the ground). Origin: foot; +z points to the road, the arms run along z.
 * Parts: 1-3 pole transformers (+x, -x, -z; part 1 also brings the cut-out arm), 4 a cluster
 * of telecom terminal boxes, 5 coiled slack cable, 6 a security light on a short arm. */
function pole(lod: number) {
  const H = 13.5, R0 = 0.2, R1 = 0.095;
  const rAt = (y: number) => R0 + (R1 - R0) * (y / H);
  const UP: V3 = [0, 1, 0];
  const up = { a0: UP, a1: UP };
  const segs = lod === 0 ? 14 : lod === 1 ? 8 : 5;
  const k = new KB().s({ layer: L.CONC, mode: 1, part: 0, ao: 1 });
  k.cyl([0, 0, 0], R0, R1, H, segs, { caps: 2, ao0: 0.7, a1: UP });
  k.s({ mode: 0 }).cyl([0, H, 0], R1 + 0.01, 0.02, 0.12, segs, { caps: 0, ...up });
  if (lod < 2) {
    // guard sleeve and the flyers
    // (guard 1.2-1.5 m tall; flyers and stickers at 1.2-2.2 m)
    k.s({ layer: L.BAND, mode: 1 }).cyl([0, 0.05, 0], rAt(0.05) + 0.008, rAt(1.4) + 0.008, 1.35, segs, { caps: 0 });
    k.s({ layer: L.FLYER, mode: 1 }).cyl([0, 1.42, 0], rAt(1.42) + 0.005, rAt(2.3) + 0.005, 0.88, segs, { caps: 0, uRep: 1, v0: 0, v1: 1 });
    // pole number plate (about 15 x 8 cm) facing the road
    k.s({ layer: L.STAINLESS, mode: 0 }).box([-0.075, 2.35, rAt(2.4) - 0.01], [0.075, 2.43, rAt(2.4) + 0.006]);
  }
  // 22.9 kV cross-arm (완철, 2.4 m galvanised angle) with braces and a U-bolt band
  k.s({ layer: L.STEEL, mode: 0 });
  const AY = H - 0.25;
  if (lod === 0) {
    k.box([-0.045, AY - 0.045, -1.2], [0.045, AY - 0.04, 1.2], up);
    k.box([0.04, AY - 0.045, -1.2], [0.045, AY + 0.045, 1.2], up);
  } else k.box([-0.045, AY - 0.045, -1.2], [0.045, AY + 0.045, 1.2], up);
  k.cyl([0, AY - 0.06, 0], rAt(AY) + 0.012, rAt(AY) + 0.012, 0.12, Math.min(segs, 10), { caps: 0, ...up });
  if (lod < 2) {
    for (const sz of [-1, 1]) {
      const len = Math.hypot(0.62, 0.5);
      k.at([0, AY - 0.55, 0], 0, sz * -Math.atan2(0.62, 0.5)).box([-0.02, 0, -0.006], [0.02, len, 0.006], up).pop();
    }
  }
  // pin insulators (애자) on the arm
  const ins = (x: number, y: number, z: number) => {
    if (lod === 0) k.lathe([x, y, z], [[0.012, 0], [0.012, 0.03], [0.07, 0.05], [0.055, 0.08], [0.06, 0.1], [0.035, 0.13], [0.03, 0.16], [0, 0.17]], 10, { a: UP });
    else k.cyl([x, y, z], 0.05, 0.035, 0.15, lod === 1 ? 6 : 4, { caps: 2, ...up });
  };
  k.s({ layer: L.PAINT });
  ins(0, AY + 0.045, 0.75);
  ins(0, AY + 0.045, -0.75);
  if (lod < 2) ins(0, AY + 0.045, 0.3);
  // low-voltage neutral rack (8.3 m) and the telecom messenger clamps (7.4, 7.1 m)
  k.s({ layer: L.STEEL });
  k.box([-0.03, 8.24, rAt(8.3)], [0.03, 8.36, rAt(8.3) + 0.12]);
  if (lod < 2) for (const [y, z] of [[7.4, 0.2], [7.1, -0.25]] as const) k.box([-0.03, y - 0.05, -Math.abs(z)], [0.03, y + 0.03, Math.abs(z)]);
  // (no step bolts: the alleys' poles show none)
  // part 1: the cut-out arm 0.75 m under the cross-arm: two fused cut-outs (COS, ~0.6 m, hung
  // slanting) and two surge arresters (~0.4 m) standing on it
  const CY = AY - 0.75;
  k.s({ part: 1, layer: L.STEEL, mode: 0 });
  k.box([0.06, CY - 0.04, -0.7], [0.12, CY + 0.02, 0.7], up);
  k.cyl([0, CY - 0.05, 0], rAt(CY) + 0.012, rAt(CY) + 0.012, 0.1, Math.min(segs, 10), { caps: 0, ...up });
  if (lod < 2) {
    k.box([0, CY - 0.03, -0.03], [0.07, CY + 0.01, 0.03], up);
    k.s({ layer: L.PAINT });
    for (const z of [-0.38, 0.38]) {
      // cut-out body hanging forward of the arm, tilted 20 degrees
      k.at([0.16, CY - 0.02, z], 0, 0, -0.35).cyl([0, -0.58, 0], 0.025, 0.025, 0.58, lod === 0 ? 6 : 4, { caps: 2, ...up }).pop();
      if (lod === 0) k.at([0.16, CY - 0.02, z], 0, 0, -0.35).lathe([0, -0.62, 0], [[0.03, 0], [0.05, 0.03], [0.035, 0.06], [0.05, 0.09], [0.03, 0.12], [0, 0.13]], 8, { a: UP }).pop();
    }
    for (const z of [-0.62, 0.62]) {
      if (lod === 0) k.lathe([0.09, CY + 0.02, z], [[0.03, 0], [0.045, 0.04], [0.03, 0.08], [0.045, 0.12], [0.03, 0.16], [0.045, 0.2], [0.03, 0.24], [0.035, 0.36], [0.012, 0.4], [0, 0.41]], 8, { a: UP });
      else k.cyl([0.09, CY + 0.02, z], 0.04, 0.03, 0.4, 5, { caps: 2, ...up });
    }
    if (lod === 0) {
      // jumpers: line -> cut-out top, arrester leads
      k.s({ layer: L.CABLE });
      for (const sz of [-1, 1]) {
        k.tube([[0, AY + 0.2, sz * 0.75], [0.08, AY - 0.05, sz * 0.6], [0.16, CY + 0.02, sz * 0.38]], 0.008, 4, { a: [UP, UP, UP] });
        k.tube([[0.09, CY + 0.43, sz * 0.62], [0.05, AY + 0.1, sz * 0.7], [0, AY + 0.2, sz * 0.75]], 0.006, 4, { a: [UP, UP, UP] });
      }
    }
  }
  // transformers (단상 50 kVA: about 0.52 x 0.66 x 1.21 m, a rounded drum): 1 on +x, 2 on -x,
  // 3 on -z hung a little lower (a bank of three); hanger brackets 0.5 m apart
  const TY = H - 4.0;
  const xf = (part: number, yaw: number, dy: number) => {
    const yb = TY + dy;
    const off = rAt(yb + 0.6) + 0.33;
    const sg = lod === 0 ? 14 : lod === 1 ? 8 : 5;
    k.s({ part, layer: L.TRANSF, mode: 1 });
    k.at([0, 0, 0], yaw);
    k.cyl([off, yb, 0], 0.28, 0.28, 1.12, sg, { caps: 3, uRep: 1, v0: 0.05, v1: 0.95, ...up });
    k.s({ layer: L.TRANSF, mode: 0 });
    k.cyl([off, yb + 1.12, 0], 0.295, 0.23, 0.08, sg, { caps: 2, ...up });
    if (lod < 2) {
      k.cyl([off, yb - 0.03, 0], 0.26, 0.28, 0.03, sg, { caps: 1, ...up });
      // cooling fins on the far side
      if (lod === 0) {
        for (let i = -2; i <= 2; i++) {
          const a = i * 0.38;
          k.at([off, yb + 0.15, 0], a).box([0.27, 0, -0.008], [0.335, 0.78, 0.008], up).pop();
        }
      }
      // hanger brackets and bands
      k.s({ layer: L.STEEL });
      for (const hy of [yb + 0.85, yb + 0.35]) {
        k.box([rAt(hy), hy - 0.05, -0.035], [off - 0.27, hy + 0.05, 0.035], up);
        k.cyl([0, hy - 0.04, 0], rAt(hy) + 0.012, rAt(hy) + 0.012, 0.08, Math.min(segs, 8), { caps: 0, ...up });
      }
      // bushings
      k.s({ layer: L.PAINT });
      for (const z of [-0.1, 0.1]) {
        if (lod === 0) k.lathe([off, yb + 1.2, z], [[0.025, 0], [0.04, 0.03], [0.03, 0.06], [0.04, 0.09], [0.02, 0.13], [0, 0.14]], 8, { a: UP });
        else k.cyl([off, yb + 1.2, z], 0.035, 0.02, 0.13, 5, { ...up });
      }
      if (lod === 0) {
        // drop leads up to the cut-outs, the secondary down to the low-voltage rack
        k.s({ layer: L.CABLE });
        for (const sz of [-1, 1]) {
          k.tube([[off, yb + 1.34, sz * 0.1], [off * 0.7, yb + 1.9, sz * 0.25], [0.2, CY - 0.62, sz * 0.38]], 0.007, 4, { a: [UP, UP, UP] });
        }
        k.tube([[off - 0.2, yb + 0.1, 0.12], [off - 0.25, yb - 0.4, 0.15], [0.05, 8.42, rAt(8.3) + 0.1]], 0.009, 4, { a: [UP, UP, [0, 0, 0]] });
      }
    }
    k.pop();
  };
  xf(1, 0, 0);
  xf(2, Math.PI, 0);
  xf(3, Math.PI / 2, -0.35);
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
      k.tube([[0.08, 6.85, bz + 0.08], [0.08, 7.0, bz + 0.05], [0.05, 7.35, 0.2]], 0.012, 4);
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

/** Used-clothing bin (의류수거함) after the bins the districts put up from 2020: a narrow, tall
 * box with a half-round (arched) roof on four short legs, the coloured upper panel with the
 * lettering and the slot, a dark-grey lower panel. About 0.65 wide, 0.70 deep, 1.72 m to the
 * crown (photo proportions, low confidence). Texture regions of its layer (explicit uv, the
 * variant is the instance's layer offset): u 0..0.6 front, 0.6..0.8 sides, 0.8..1 roof. */
function clothbinPart(k: KB, part: number, lod: number) {
  const W = 0.65, D = 0.7, Y0 = 0.1, Y1 = 1.4, R = W / 2;
  const x0 = -W / 2, x1 = W / 2, zb = -D / 2, zf = D / 2;
  const fu = (x: number) => (0.6 * (x - x0)) / W;
  // (texture v = 1 - the painter's v: the kit's layers are stored from the painter's top row;
  // the lettering stood upside down before)
  const fv = (y: number) => 1 - (y - Y0) / (Y1 + R - Y0);
  const su = (z: number) => 0.6 + (0.2 * (z - zb)) / D;
  const sv = (y: number) => 1 - (y - Y0) / (Y1 - Y0);
  k.s({ layer: L.CLOTHBIN, mode: 11, part, ao: 1 });
  // front, sides, back, bottom
  k.plane([[x0, Y0, zf], [x1, Y0, zf], [x1, Y1, zf], [x0, Y1, zf]], [0, 0, 1], [[fu(x0), fv(Y0)], [fu(x1), fv(Y0)], [fu(x1), fv(Y1)], [fu(x0), fv(Y1)]]);
  k.plane([[x1, Y0, zf], [x1, Y0, zb], [x1, Y1, zb], [x1, Y1, zf]], [1, 0, 0], [[su(zf), sv(Y0)], [su(zb), sv(Y0)], [su(zb), sv(Y1)], [su(zf), sv(Y1)]]);
  k.plane([[x0, Y0, zb], [x0, Y0, zf], [x0, Y1, zf], [x0, Y1, zb]], [-1, 0, 0], [[su(zb), sv(Y0)], [su(zf), sv(Y0)], [su(zf), sv(Y1)], [su(zb), sv(Y1)]]);
  k.plane([[x1, Y0, zb], [x0, Y0, zb], [x0, Y1, zb], [x1, Y1, zb]], [0, 0, -1], [[0.62, 0.1], [0.78, 0.1], [0.78, 0.9], [0.62, 0.9]]);
  k.plane([[x0, Y0, zb], [x1, Y0, zb], [x1, Y0, zf], [x0, Y0, zf]], [0, -1, 0], [[0.62, 0.05], [0.78, 0.05], [0.78, 0.1], [0.62, 0.1]]);
  // arched caps front and back, the roof shell (overhanging 3 cm front and back)
  const n = lod === 0 ? 12 : 6;
  const P = (t: number, r: number): [number, number] => [Math.cos((t / n) * Math.PI) * r, Y1 + Math.sin((t / n) * Math.PI) * r];
  const cf = k.v([0, Y1, zf], [0, 0, 1], [fu(0), fv(Y1)]);
  const cb = k.v([0, Y1, zb], [0, 0, -1], [0.7, 0.95]);
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P(i, R), [bx, by] = P(i + 1, R);
    k.tri(cf, k.v([ax, ay, zf], [0, 0, 1], [fu(ax), fv(ay)]), k.v([bx, by, zf], [0, 0, 1], [fu(bx), fv(by)]));
    k.tri(cb, k.v([bx, by, zb], [0, 0, -1], [0.7, 0.95]), k.v([ax, ay, zb], [0, 0, -1], [0.7, 0.95]));
  }
  const RR = R + 0.012, za = zb - 0.03, zc = zf + 0.03;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = P(i, RR), [bx, by] = P(i + 1, RR);
    const na: V3 = [ax / RR, (ay - Y1) / RR, 0], nb: V3 = [bx / RR, (by - Y1) / RR, 0];
    const va = i / n, vb = (i + 1) / n;
    const q0 = k.v([bx, by, zc], nb, [1, vb]), q1 = k.v([ax, ay, zc], na, [1, va]), q2 = k.v([ax, ay, za], na, [0.8, va]), q3 = k.v([bx, by, za], nb, [0.8, vb]);
    k.quad(q0, q1, q2, q3);
    // underside of the overhang and the rim
    const r0 = k.v([bx, by, za], [-nb[0], -nb[1], 0], [0.85, vb]), r1 = k.v([ax, ay, za], [-na[0], -na[1], 0], [0.85, va]);
    const r2 = k.v([ax, ay, zc], [-na[0], -na[1], 0], [0.85, va]), r3 = k.v([bx, by, zc], [-nb[0], -nb[1], 0], [0.85, vb]);
    k.quad(r0, r1, r2, r3);
    if (lod === 0) {
      for (const [z, s] of [[zc, 1], [za, -1]] as const) {
        const [ix, iy] = P(i, R), [jx, jy] = P(i + 1, R);
        const e0 = k.v([ix, iy, z], [0, 0, s], [0.9, va]), e1 = k.v([ax, ay, z], [0, 0, s], [0.9, va]), e2 = k.v([bx, by, z], [0, 0, s], [0.9, vb]), e3 = k.v([jx, jy, z], [0, 0, s], [0.9, vb]);
        if (s > 0) k.quad(e0, e1, e2, e3);
        else k.quad(e0, e3, e2, e1);
      }
    }
  }
  // legs, the slot with its hood
  k.s({ layer: L.STEEL, mode: 0 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.box([sx * (W / 2 - 0.05) - 0.02, 0, sz * (D / 2 - 0.05) - 0.02], [sx * (W / 2 - 0.05) + 0.02, Y0, sz * (D / 2 - 0.05) + 0.02], { skip: 'yY' });
  if (lod === 0) {
    k.s({ layer: L.RUBBER }).box([-0.17, 1.02, zf], [0.17, 1.2, zf + 0.004], { skip: 'z' });
    k.s({ layer: L.PAINT }).at([0, 1.2, zf], 0, 0.5).box([-0.19, -0.015, 0], [0.19, 0.015, 0.2], { aoBottom: 0.7 }).pop();
  }
}

/** Yongsan's newer used-clothing bin (후암동 alley photographs, 2024): a wider sheet-steel
 * cabinet, 0.86 wide, 0.66 deep, 1.38 m to the eaves, with a hipped lid rising to 1.6 m that
 * carries a small solar panel on its front slope (the fill sensor), on four short feet. Its layer
 * (L.BIN2, explicit uv) has the purple, the hazard tape down the front edges, the hopper and the
 * amber side door. */
function clothbinYongsan(k: KB, part: number, lod: number) {
  const W = 0.86, D = 0.66, Y0 = 0.06, Y1 = 1.38, YR = 1.6, RX = 0.2, O = 0.035;
  const x0 = -W / 2, x1 = W / 2, zb = -D / 2, zf = D / 2;
  const fu = (x: number) => (0.6 * (x - x0)) / W;
  const fv = (y: number) => (y - Y0) / (Y1 - Y0);
  const su = (z: number) => 0.6 + (0.2 * (z - zb)) / D;
  // (the kit's layers are stored from the painter's top row: texture v = 1 - the painter's v)
  const F = (u: number, v: number): [number, number] => [u, 1 - v];
  k.s({ layer: L.BIN2, mode: 1, part, ao: 1 });
  k.plane([[x0, Y0, zf], [x1, Y0, zf], [x1, Y1, zf], [x0, Y1, zf]], [0, 0, 1], [F(fu(x0), 0), F(fu(x1), 0), F(fu(x1), 1), F(fu(x0), 1)]);
  k.plane([[x1, Y0, zf], [x1, Y0, zb], [x1, Y1, zb], [x1, Y1, zf]], [1, 0, 0], [F(su(zf), 0), F(su(zb), 0), F(su(zb), 1), F(su(zf), 1)]);
  k.plane([[x0, Y0, zb], [x0, Y0, zf], [x0, Y1, zf], [x0, Y1, zb]], [-1, 0, 0], [F(su(zb), 0), F(su(zf), 0), F(su(zf), 1), F(su(zb), 1)]);
  k.plane([[x1, Y0, zb], [x0, Y0, zb], [x0, Y1, zb], [x1, Y1, zb]], [0, 0, -1], [F(0.62, 0.5), F(0.78, 0.5), F(0.78, 0.95), F(0.62, 0.95)]);
  k.plane([[x0, Y0, zb], [x1, Y0, zb], [x1, Y0, zf], [x0, Y0, zf]], [0, -1, 0], [F(0.62, 0.45), F(0.78, 0.45), F(0.78, 0.5), F(0.62, 0.5)]);
  // hipped lid overhanging the body by 3.5 cm: front and back slopes to a short ridge along x,
  // triangular hips at the ends, the eaves' underside
  const ex0 = x0 - O, ex1 = x1 + O, ez0 = zb - O, ez1 = zf + O;
  const R = (u: number, v: number): [number, number] => [0.8 + 0.2 * u, 1 - v];
  const sl = Math.atan2(YR - Y1, ez1);
  const nf: V3 = [0, Math.cos(sl), Math.sin(sl)], nb: V3 = [0, Math.cos(sl), -Math.sin(sl)];
  k.plane([[ex0, Y1, ez1], [ex1, Y1, ez1], [RX, YR, 0], [-RX, YR, 0]], nf, [R(0, 0), R(1, 0), R(0.7, 1), R(0.3, 1)]);
  k.plane([[ex1, Y1, ez0], [ex0, Y1, ez0], [-RX, YR, 0], [RX, YR, 0]], nb, [R(0, 0), R(1, 0), R(0.7, 1), R(0.3, 1)]);
  const hs = Math.atan2(YR - Y1, ex1 - RX);
  const hx1 = k.v([ex1, Y1, ez1], [Math.sin(hs), Math.cos(hs), 0], R(0, 0)), hx2 = k.v([ex1, Y1, ez0], [Math.sin(hs), Math.cos(hs), 0], R(1, 0)), hx3 = k.v([RX, YR, 0], [Math.sin(hs), Math.cos(hs), 0], R(0.5, 1));
  k.tri(hx1, hx2, hx3);
  const hy1 = k.v([ex0, Y1, ez0], [-Math.sin(hs), Math.cos(hs), 0], R(0, 0)), hy2 = k.v([ex0, Y1, ez1], [-Math.sin(hs), Math.cos(hs), 0], R(1, 0)), hy3 = k.v([-RX, YR, 0], [-Math.sin(hs), Math.cos(hs), 0], R(0.5, 1));
  k.tri(hy1, hy2, hy3);
  k.plane([[ex0, Y1, ez0], [ex1, Y1, ez0], [ex1, Y1, ez1], [ex0, Y1, ez1]], [0, -1, 0], [R(0, 0.05), R(1, 0.05), R(1, 0.1), R(0, 0.1)]);
  // the solar panel on the front slope, the hopper's hood
  const mz = ez1 * 0.45, my = Y1 + (YR - Y1) * (1 - mz / ez1);
  k.s({ layer: L.SOLAR, mode: 0 }).at([0, my + 0.012, mz], 0, sl).box([-0.24, 0, -0.13], [0.24, 0.018, 0.13]).pop();
  k.s({ layer: L.STEEL, mode: 0 });
  if (lod === 0) k.at([0, Y0 + 0.86 * (Y1 - Y0), zf], 0, 0.5).box([-0.27, -0.012, 0], [0.27, 0.012, 0.09], { aoBottom: 0.7 }).pop();
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.box([sx * (W / 2 - 0.05) - 0.025, 0, sz * (D / 2 - 0.05) - 0.025], [sx * (W / 2 - 0.05) + 0.025, Y0, sz * (D / 2 - 0.05) + 0.025], { skip: 'yY' });
}

// ---------------------------------------------------------------------------------------------
// Street litter and seating, delivery scooters.

/** A tied refuse bag sitting on the ground: a slumped, bulging body narrowing to the twisted
 * neck with the two handle ears knotted on top. Size (width x height x depth) about a filled
 * 20 L bag (0.35 x 0.45 x 0.25 m) times `s`. */
function bag(k: KB, at: V3, yaw: number, s: number, lod: number, tilt = 0) {
  const sg = lod === 0 ? 9 : 5;
  k.at(at, yaw, tilt);
  k.push(new THREE.Matrix4().makeScale(0.9 * s, s, 0.62 * s));
  const prof: [number, number][] =
    lod === 0
      ? [[0.0, 0.0], [0.15, 0.005], [0.2, 0.05], [0.215, 0.13], [0.205, 0.24], [0.17, 0.33], [0.1, 0.4], [0.035, 0.44], [0.022, 0.47]]
      : [[0.0, 0.0], [0.19, 0.03], [0.21, 0.2], [0.13, 0.38], [0.025, 0.46]];
  k.lathe([0, 0, 0], prof, sg, { uRep: 2 });
  k.pop();
  // the knot: two flattened ears
  if (lod === 0) {
    for (const sd of [-1, 1]) k.at([sd * 0.035 * s, 0.47 * s, 0], 0, 0, sd * 0.7).box([-0.012 * s, 0, -0.03 * s], [0.012 * s, 0.09 * s, 0.03 * s]).pop();
  } else k.box([-0.04 * s, 0.45 * s, -0.02 * s], [0.04 * s, 0.52 * s, 0.02 * s]);
  k.pop();
}

/** Refuse put out by a pole, a tree guard or a corner (종량제 봉투 더미). Parts 1-8 bag slots in
 * the order a pile grows (big bags at the back, small ones in front, two on top); 9 flattened
 * cardboard leaning at the back; 10 a box with its flaps open; 11, 12 woven recycling sacks. The bags' colour is the
 * instance's tint (white general-waste bags, sky-blue reuse bags, yellow food-waste bags: one
 * instance per colour, each with its own slots). Origin on the ground, back to +z = away from
 * the wall or pole at -z. */
function bags(lod: number) {
  const k = new KB();
  const slots: [V3, number, number, number][] = [
    // position, size, yaw, tilt
    [[-0.3, 0, -0.12], 1.3, 0.3, 0],
    [[0.12, 0, -0.16], 1.0, -0.4, 0.05],
    [[-0.08, 0, 0.22], 1.0, 1.2, -0.06],
    [[0.44, 0, -0.02], 0.95, 0.8, 0.12],
    [[0.3, 0, 0.32], 0.75, -0.9, 0],
    [[-0.16, 0.5, -0.1], 0.9, 2.2, 0.15],
    [[-0.55, 0.13, 0.28], 0.8, 0.4, 1.45],
    [[0.22, 0.42, 0.04], 0.72, -1.7, -0.2],
  ];
  slots.forEach(([p, s, yaw, tilt], i) => {
    k.s({ layer: L.BAG, mode: 0, part: i + 1, ao: 1 });
    bag(k, p, yaw, s, lod, tilt);
  });
  // 11, 12: woven recycling sacks (재활용 마대) at the back, bulging, their necks tied
  k.s({ layer: L.SACK, mode: 0, part: 11, ao: 1 });
  bag(k, [-0.68, 0, -0.3], 0.5, 1.65, lod, 0.04);
  k.s({ part: 12 });
  bag(k, [0.2, 0, -0.45], -0.7, 1.45, lod, -0.05);
  // 9: flattened cartons leaning back
  k.s({ layer: L.CARDBOARD, mode: 0, part: 9 });
  k.at([0.7, 0, -0.32], 0.15, -0.22).box([-0.3, 0, -0.012], [0.3, 0.72, 0.012], { aoBottom: 0.8 }).pop();
  k.at([0.76, 0, -0.26], -0.1, -0.3).box([-0.24, 0, -0.01], [0.24, 0.55, 0.01], { aoBottom: 0.8 }).pop();
  // 10: an open box
  k.s({ part: 10 });
  k.at([-0.8, 0, 0.12], 0.5).box([-0.2, 0, -0.15], [0.2, 0.28, 0.15], { skip: 'Y', aoBottom: 0.8 });
  if (lod === 0) {
    k.at([0, 0.28, 0.15], 0, -0.5).box([-0.2, 0, -0.005], [0.2, 0.005, 0.15]).pop();
    k.at([0.2, 0.28, 0], 0, 0, -0.6).box([0, 0, -0.15], [0.005, 0.12, 0.15]).pop();
  }
  k.pop();
  return k.build();
}

/** Seats put out on the street (all origin on the ground, backs to -z, facing +z): 1-3 one-piece
 * moulded plastic chairs in a row (0.6 m apart; the colour is the instance's tint); 4 a low
 * pojangmacha stool; 5 a worn office chair; 6 a wooden platform (평상, 1.8 x 0.9 x 0.41 m). */
function seats(lod: number) {
  const k = new KB();
  const chair = (x: number, yaw: number) => {
    k.at([x, 0, 0], yaw);
    const SY = 0.43;
    // seat with a rolled front edge
    k.box([-0.22, SY - 0.03, -0.2], [0.22, SY, 0.22], { aoBottom: 0.85 });
    if (lod === 0) k.box([-0.22, SY - 0.06, 0.19], [0.22, SY, 0.23]);
    // splayed legs
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      const lx = sx * 0.2, lz = sz * 0.19;
      k.at([lx, 0, lz], 0, sz * 0.08, -sx * 0.08).box([-0.025, 0, -0.025], [0.025, SY - 0.02, 0.025], { skip: 'Y' }).pop();
    }
    // back: slats between two uprights, curved round the sitter
    k.at([0, SY, -0.2], 0, -0.16);
    for (const sx of [-1, 1]) k.box([sx * 0.21 - 0.025, 0, -0.025], [sx * 0.21 + 0.025, 0.42, 0.02]);
    const sl = lod === 0 ? 4 : 2;
    for (let i = 0; i < sl; i++) {
      const y = 0.12 + (i * 0.28) / Math.max(1, sl - 1);
      k.box([-0.2, y, -0.02], [0.2, y + 0.06, 0.012]);
    }
    k.box([-0.23, 0.4, -0.03], [0.23, 0.45, 0.02]);
    k.pop();
    k.pop();
  };
  k.s({ layer: L.PLASTIC, mode: 0, part: 1, ao: 1 });
  chair(-0.6, 0.08);
  k.s({ part: 2 });
  chair(0, -0.05);
  k.s({ part: 3 });
  chair(0.6, 0.12);
  // 4: low stool
  k.s({ part: 4, layer: L.PLASTIC });
  k.cyl([0, 0.27, 0], 0.16, 0.16, 0.03, lod === 0 ? 12 : 6, { caps: 3 });
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) k.at([sx * 0.11, 0, sz * 0.11], 0, sz * 0.12, -sx * 0.12).box([-0.022, 0, -0.022], [0.022, 0.28, 0.022], { skip: 'Y' }).pop();
  // 5: office chair: five-star base on casters, gas column, cushion and back in worn fabric
  k.s({ part: 5, layer: L.RUBBER, mode: 0 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    k.at([0, 0.08, 0], a).box([0, -0.02, -0.025], [0.3, 0.02, 0.025]).pop();
    if (lod === 0) k.cyl([Math.cos(a) * 0.29, 0, -Math.sin(a) * 0.29], 0.03, 0.03, 0.06, 6, { caps: 2 });
  }
  k.s({ layer: L.STEEL }).cyl([0, 0.08, 0], 0.025, 0.025, 0.3, lod === 0 ? 8 : 5, { caps: 0 });
  k.s({ layer: L.RUBBER }).cyl([0, 0.1, 0], 0.045, 0.045, 0.14, lod === 0 ? 8 : 5, { caps: 2 });
  k.s({ layer: L.FABRIC });
  k.box([-0.24, 0.38, -0.22], [0.24, 0.47, 0.24], { aoBottom: 0.7 });
  k.at([0, 0.47, -0.24], 0, -0.12).box([-0.22, 0.06, -0.07], [0.22, 0.6, 0], { aoBottom: 0.8 }).pop();
  k.s({ layer: L.RUBBER }).box([-0.03, 0.4, -0.29], [0.03, 0.62, -0.24]);
  if (lod === 0) for (const sx of [-1, 1]) k.box([sx * 0.25 - 0.025, 0.47, -0.12], [sx * 0.25 + 0.025, 0.66, 0.12]);
  // 6: wooden platform (평상): plank top on six legs with aprons
  k.s({ part: 6, layer: L.WOOD, mode: 0 });
  k.box([-0.9, 0.36, -0.45], [0.9, 0.41, 0.45], { aoBottom: 0.75 });
  k.box([-0.88, 0.26, -0.44], [0.88, 0.36, -0.41]);
  k.box([-0.88, 0.26, 0.41], [0.88, 0.36, 0.44]);
  for (const x of [-0.84, 0, 0.84]) for (const z of [-0.39, 0.39]) k.box([x - 0.04, 0, z - 0.04], [x + 0.04, 0.36, z + 0.04], { skip: 'Y', aoBottom: 0.7 });
  return k.build();
}

/** A 125 cc delivery scooter parked on its side stand (two common models: 1.935 x 0.74 x 1.10-1.16 m,
 * wheelbase 1.33 m, 14-inch wheels, seat 0.77 m). Length along z (+z the front). Parts: 1 black
 * top box (0.48 x 0.40 x 0.33) on the rear rack; 2 a windscreen; 3 winter handlebar muffs (토시);
 * 4 a knee blanket hanging from the bars; 5 a phone holder; 6 a soft insulated bag instead of
 * the box; 7 a yellow plastic crate instead (Chinese restaurants); 8, 9 a delivery app's
 * stickers on the top box. The body plastics are tinted per instance (white, grey, black). */
function scooter(lod: number) {
  const k = new KB().s({ layer: L.RUBBER, mode: 0, part: 0, ao: 1 });
  const WR = 0.275, ZF = 0.665, ZR = -0.665;
  const ws = lod === 0 ? 14 : 7;
  // tyres (cylinders across x) and rims
  for (const z of [ZF, ZR]) {
    k.at([0, WR, z], 0, 0, Math.PI / 2).cyl([0, -0.06, 0], WR, WR, 0.12, ws, { caps: 0 }).pop();
    k.s({ layer: L.STEEL });
    for (const sx of [-1, 1]) k.at([sx * 0.061, WR, z], 0, 0, -sx * Math.PI / 2).disc([0, 0, 0], WR * 0.68, ws, 1).pop();
    k.s({ layer: L.RUBBER });
    if (lod === 0) for (const sx of [-1, 1]) k.at([sx * 0.06, WR, z], 0, 0, -sx * Math.PI / 2).cyl([0, 0, 0], WR, WR * 0.68, 0.001, ws, { caps: 0 }).pop();
  }
  // body plastics (tinted)
  k.s({ layer: L.PLASTIC });
  // front fender, fork
  k.box([-0.075, WR + 0.22, ZF - 0.22], [0.075, WR + 0.27, ZF + 0.2]);
  k.s({ layer: L.STEEL });
  for (const sx of [-1, 1]) k.at([sx * 0.07, WR, ZF], 0, -0.42).box([-0.018, 0, -0.018], [0.018, 0.6, 0.018]).pop();
  k.s({ layer: L.PLASTIC });
  // apron (front shield) slanting back, with the leg shield behind it
  k.at([0, 0.38, 0.5], 0, -0.3).box([-0.21, 0, -0.07], [0.21, 0.68, 0.07], { aoBottom: 0.85 }).pop();
  k.at([0, 0.98, 0.32], 0, -0.3).box([-0.17, 0, -0.08], [0.17, 0.12, 0.06]).pop();
  // floorboard and centre tunnel
  k.box([-0.19, 0.28, -0.2], [0.19, 0.36, 0.38], { aoBottom: 0.7 });
  k.box([-0.11, 0.36, -0.15], [0.11, 0.52, 0.3]);
  // seat cowl over the engine, tapering to the tail
  k.box([-0.18, 0.4, -0.55], [0.18, 0.72, -0.08], { aoBottom: 0.8 });
  k.at([0, 0.5, -0.55], 0, -0.25).box([-0.15, 0, -0.38], [0.15, 0.22, 0]).pop();
  // rear fender and swingarm / engine case
  k.s({ layer: L.PAINT });
  k.box([0.03, 0.18, ZR - 0.05], [0.16, 0.42, -0.08], { aoBottom: 0.7 });
  k.s({ layer: L.RUBBER });
  k.box([-0.1, WR + 0.18, ZR - 0.3], [0.1, WR + 0.24, ZR + 0.15]);
  // seat
  k.box([-0.165, 0.72, -0.78], [0.165, 0.79, 0.0], { aoBottom: 0.9 });
  if (lod === 0) k.box([-0.15, 0.79, -0.78], [0.15, 0.81, -0.42]);
  // handlebar: cover, bars, grips, mirrors
  k.s({ layer: L.PLASTIC });
  k.box([-0.2, 0.98, 0.36], [0.2, 1.08, 0.52]);
  k.s({ layer: L.STEEL });
  k.box([-0.36, 1.02, 0.4], [0.36, 1.045, 0.43]);
  k.s({ layer: L.RUBBER });
  for (const sx of [-1, 1]) k.box([sx * 0.37 - 0.06, 1.01, 0.395], [sx * 0.37 + 0.06, 1.055, 0.435]);
  if (lod === 0) {
    k.s({ layer: L.STEEL });
    for (const sx of [-1, 1]) {
      k.tube([[sx * 0.22, 1.06, 0.44], [sx * 0.27, 1.2, 0.42], [sx * 0.29, 1.27, 0.42]], 0.008, 4);
      k.s({ layer: L.RUBBER }).box([sx * 0.29 - 0.06, 1.26, 0.41], [sx * 0.29 + 0.06, 1.33, 0.43]).s({ layer: L.STEEL });
    }
    // head and tail lights, muffler, plate, rack
    k.s({ layer: L.GLASS }).at([0, 0.86, 0.6], 0, -0.3).box([-0.12, 0, 0], [0.12, 0.07, 0.02]).pop();
    k.s({ layer: L.HYDRANT }).box([-0.08, 0.62, -0.96], [0.08, 0.66, -0.93]);
    k.s({ layer: L.STEEL }).at([0.19, 0.32, -0.42], 0, Math.PI / 2 - 0.12).cyl([0, 0, 0], 0.05, 0.045, 0.42, 8, { caps: 3 }).pop();
    k.s({ layer: L.STAINLESS }).at([0, 0.5, -0.97], 0, 0.5).box([-0.1, 0, 0], [0.1, 0.15, 0.01]).pop();
  }
  k.s({ layer: L.STEEL });
  k.box([-0.16, 0.8, -0.98], [0.16, 0.82, -0.62]);
  // side stand (the instance leans the scooter onto it)
  k.at([-0.16, 0.28, -0.05], 0, 0, -0.5).box([-0.012, -0.3, -0.012], [0.012, 0, 0.012]).pop();
  // 1: top box
  k.s({ part: 1, layer: L.TOPBOX });
  k.box([-0.24, 0.82, -1.05], [0.24, 1.17, -0.68], { aoBottom: 0.8 });
  k.box([-0.245, 1.17, -1.055], [0.245, 1.22, -0.675]);
  if (lod === 0) k.s({ layer: L.STEEL }).box([-0.05, 1.12, -0.675], [0.05, 1.16, -0.665]);
  // 8, 9: the delivery app's stickers on the top box (brand-bible parodies 배달의겨레, 저기요):
  // both sides and the back
  for (const [part, v0] of [[8, 0.5], [9, 0]] as const) {
    k.s({ part, layer: L.DLOGO, mode: 1 });
    // (texture v = 1 - the painter's v: the kit's layers are stored from the painter's top row)
    const uv: [number, number][] = [[0.02, 1 - v0 - 0.04], [0.48, 1 - v0 - 0.04], [0.48, 1 - v0 - 0.46], [0.02, 1 - v0 - 0.46]];
    k.plane([[0.2415, 0.88, -0.72], [0.2415, 0.88, -1.01], [0.2415, 1.12, -1.01], [0.2415, 1.12, -0.72]], [1, 0, 0], uv);
    k.plane([[-0.2415, 0.88, -1.01], [-0.2415, 0.88, -0.72], [-0.2415, 1.12, -0.72], [-0.2415, 1.12, -1.01]], [-1, 0, 0], uv);
    if (lod === 0) k.plane([[0.15, 0.9, -1.0515], [-0.15, 0.9, -1.0515], [-0.15, 1.12, -1.0515], [0.15, 1.12, -1.0515]], [0, 0, -1], uv);
  }
  // 7: a yellow plastic crate strapped on the rack instead (the Chinese restaurants' riders carry
  // the steel food box in one): open top, slotted sides seen from both faces
  {
    k.s({ part: 7, layer: L.DLOGO, mode: 1 });
    const x0 = -0.28, x1 = 0.28, y0 = 0.825, y1 = 1.17, z0 = -1.04, z1 = -0.62;
    const C: [number, number][] = [[0.5, 0], [1, 0], [1, 1], [0.5, 1]];
    k.plane([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], C, true);
    k.plane([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], C, true);
    k.plane([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], C, true);
    k.plane([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], C, true);
    k.plane([[x0, y0 + 0.01, z1], [x1, y0 + 0.01, z1], [x1, y0 + 0.01, z0], [x0, y0 + 0.01, z0]], [0, 1, 0], [[0.52, 0.02], [0.98, 0.02], [0.98, 0.1], [0.52, 0.1]]);
    // the strap over it, the dark steel box inside
    k.s({ layer: L.RUBBER, mode: 0 }).box([-0.03, 1.17, z0 - 0.01], [0.03, 1.18, z1 + 0.01]);
    if (lod === 0) k.s({ layer: L.STAINLESS }).box([-0.2, y0 + 0.01, -0.98], [0.2, 1.1, -0.68]);
  }
  // 6: soft insulated bag strapped on instead
  k.s({ part: 6, layer: L.INSUL });
  k.box([-0.23, 0.82, -1.02], [0.23, 1.15, -0.66], { aoBottom: 0.8 });
  if (lod === 0) k.box([-0.2, 1.15, -0.95], [0.2, 1.19, -0.73]);
  // 2: windscreen
  k.s({ part: 2, layer: L.GLASS });
  k.at([0, 1.06, 0.54], 0, -0.42).box([-0.2, 0, -0.004], [0.2, 0.42, 0.004]).pop();
  // 3: handlebar muffs (quilted)
  k.s({ part: 3, layer: L.QUILT });
  for (const sx of [-1, 1]) k.box([sx * 0.38 - 0.13, 0.96, 0.33], [sx * 0.38 + 0.13, 1.12, 0.5], { aoBottom: 0.85 });
  // 4: knee blanket hanging from the bars to the floorboard
  k.s({ part: 4, layer: L.QUILT });
  k.at([0, 0.4, 0.36], 0, -0.12).box([-0.26, 0, -0.02], [0.26, 0.6, 0.015]).pop();
  // 5: phone holder
  k.s({ part: 5, layer: L.RUBBER });
  k.box([-0.045, 1.1, 0.44], [0.045, 1.26, 0.455]);
  return k.build();
}

/** Ground clutter, one family (parts select what an instance shows; ground parts face +z with
 * their back to a wall). Bits: 1 hydrant; 2 food-waste bin; 3-8 crates 1-6 (stacked two high
 * in pairs along x); 9-14 pots 1-6 along x; 15-17 styrofoam boxes 1-3; 18-21 tyres 1-4
 * (stacked); 22-23 cones 1-2; 24 used-clothing bin; 25 Yongsan's purple bin (hipped lid). */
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
  clothbinPart(k, 24, lod);
  // 25: Yongsan's purple bin with the hipped lid
  clothbinYongsan(k, 25, lod);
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
  // only the front face carries the sign; the rest box-projected the sign texture and showed it mirrored from behind
  k.s({ layer: L.PAINT }).box([-0.25, 2.2, 0.06], [0.25, 2.65, 0.08], { decal: 'Z', decalLayer: L.CCTVSIGN });
  k.s({ layer: L.CONE }).box([-0.11, 1.2, 0.06], [0.11, 1.5, 0.16], { aoBottom: 0.8 }); // 비상벨
  if (lod === 0) k.s({ layer: L.HYDRANT }).cyl([0, 1.33, 0.16], 0.035, 0.035, 0.02, 8);
  // 3: steel bollard at a downtown crossing (자동차 진입억제용 말뚝): 180 mm post, 0.85 m, a domed
  // cap, a bright band under it and a base plate; painted, tinted black per instance.
  k.s({ part: 3, layer: L.PAINT, mode: 0 });
  k.cyl([0, 0, 0], 0.12, 0.12, 0.02, segs, { caps: 2 });
  k.cyl([0, 0.02, 0], 0.09, 0.09, 0.8, segs, { caps: 0 });
  k.lathe([0, 0.82, 0], [[0.09, 0], [0.085, 0.025], [0.06, 0.05], [0, 0.06]], segs);
  // the yellow reflective band near the top (종로·청계천로 street photographs)
  k.s({ layer: L.GAS }).cyl([0, 0.66, 0], 0.092, 0.092, 0.07, segs, { caps: 0 });
  // 4: low round granite post (대한문, 을지로): 0.45 m, 0.4 m across, a domed top
  k.s({ part: 4, layer: L.GRANITE, mode: 0 });
  k.cyl([0, 0, 0], 0.2, 0.19, 0.36, segs, { caps: 0 });
  k.lathe([0, 0.36, 0], [[0.19, 0], [0.17, 0.04], [0.12, 0.075], [0, 0.09]], segs);
  return k.build();
}

// ---- villa alleys (다세대·빌라): the shared front door, name plates, banners, garage shutters

/** The shared front door of a villa (공동현관), after the alley photographs: an aluminium frame
 * with two glass leaves and pull bars, a granite step, the door-phone keypad to the right (part
 * 1); part 2 a granite canopy, part 3 the mailbox bank on the wall to the left, part 4 the blue
 * address plate, 5 a charcoal metal portal and 6 a granite one round the door (no canopy,
 * mailboxes or plate with them: they would cut into its cheeks; a downlight in the soffit), 7 two
 * steps down from a door 0.3 m up, 8 the threshold step of a door at pavement level, 9 a round
 * sensor lamp over the head, 10 a square one. Origin: the wall at the foot of the door's middle;
 * +z out of the wall. Fixed size: the instance's size z carries the lamps' state after dark
 * (0 off, 1 warm, 2 cool white; layer.ts uv mode 3, render/alleyprops.ts the light they throw). */
function entry(lod: number) {
  const k = new KB().s({ layer: L.SASH, mode: 0, part: 1, ao: 1 });
  k.box([-0.67, 0, 0], [-0.6, 2.22, 0.1], { aoBottom: 0.8 });
  k.box([0.6, 0, 0], [0.67, 2.22, 0.1], { aoBottom: 0.8 });
  k.box([-0.67, 2.14, 0], [0.67, 2.22, 0.1]);
  k.box([-0.025, 0.02, 0.02], [0.025, 2.14, 0.08]);
  k.s({ layer: L.GLASS }).box([-0.6, 0.12, 0.045], [0.6, 2.14, 0.055], { skip: 'xXyY' });
  k.s({ layer: L.SASH }).box([-0.6, 0.02, 0.03], [0.6, 0.12, 0.07]); // kick plates
  if (lod === 0) {
    k.s({ layer: L.HAIRLINE });
    for (const x of [-0.1, 0.1]) {
      k.box([x - 0.015, 0.85, 0.06], [x + 0.015, 1.35, 0.075]);
      k.box([x - 0.012, 0.88, 0.055], [x + 0.012, 0.9, 0.07]);
      k.box([x - 0.012, 1.3, 0.055], [x + 0.012, 1.32, 0.07]);
    }
  }
  // 8: the granite threshold step (the door at pavement level)
  k.s({ part: 8, layer: L.GRANITE }).box([-0.85, 0, 0], [0.85, 0.13, 0.38], { skip: 'z' });
  // 7: two granite steps down to the pavement (the door 0.3 m up, over a half-basement: the
  // instance stands 0.3 m higher), the nosings a little proud
  k.s({ part: 7, layer: L.BASE });
  k.box([-1.0, -0.3, 0], [1.0, -0.15, 0.78], { skip: 'z', aoBottom: 0.7 });
  k.box([-0.9, -0.15, 0], [0.9, 0, 0.44], { skip: 'z', aoBottom: 0.8 });
  if (lod === 0) {
    k.s({ layer: L.GRANITE });
    k.box([-1.0, -0.165, 0.76], [1.0, -0.15, 0.8], { skip: 'z' });
    k.box([-0.9, -0.015, 0.42], [0.9, 0, 0.46], { skip: 'z' });
  }
  // 5: a portal standing out of the wall round the door (the newer villas: a deep frame in
  // charcoal metal panels, a downlight in its soffit) and 6 the same in granite with a thicker
  // head (the stone canopy). The door then reads as set back into the building.
  for (const [part, layer, head] of [[5, L.ACM2, 0.24], [6, L.BASE, 0.34]] as const) {
    k.s({ part, layer, mode: 0 });
    const X0 = 0.98, X1 = 1.18, D = 0.62, H = 2.5;
    // (the cheeks reach 0.3 m down: to the pavement past the steps of a raised door)
    k.box([-X1, -0.3, 0], [-X0, H, D], { skip: 'z', aoBottom: 0.75 });
    k.box([X0, -0.3, 0], [X1, H, D], { skip: 'z', aoBottom: 0.75 });
    k.box([-X1, H, 0], [X1, H + head, D + (part === 6 ? 0.1 : 0)], { skip: 'z', aoBottom: 0.6 });
    // soffit lining set in from the frame, its downlight
    k.s({ layer: L.SASH }).box([-X0, H - 0.02, 0], [X0, H, D - 0.04], { skip: 'zY', aoBottom: 0.85 });
    // (the downlight's diffuser glows after dark: uv mode 3, the instance's size z)
    k.s({ layer: L.LAMPHOUSE, mode: 0 }).box([-0.1, H - 0.03, D * 0.5 - 0.1], [0.1, H - 0.02, D * 0.5 + 0.1], { skip: 'Y' });
    k.s({ layer: L.LENS, mode: 3 }).plane([[-0.08, H - 0.031, D * 0.5 - 0.08], [0.08, H - 0.031, D * 0.5 - 0.08], [0.08, H - 0.031, D * 0.5 + 0.08], [-0.08, H - 0.031, D * 0.5 + 0.08]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // keypad
  k.s({ part: 1, layer: L.PAINT, mode: 0 }).box([0.76, 1.22, 0], [0.94, 1.56, 0.045], { skip: 'z', decal: 'Z', decalLayer: L.ENTRY, uv: [0.03, 0.48, 0.47, 0.02] });
  // 9: round sensor lamp over the door (the common 원형 직부 센서등: a white base ring 0.25 m
  // across and a milky dome 4 cm proud of it, the PIR eye at its foot); 10: a square one (0.24 m
  // plate, flat opal lens). The lens glows after dark (uv mode 3; lamp state in size z).
  {
    const yl = 2.41;
    const seg = lod === 0 ? 18 : 10;
    k.s({ part: 9, layer: L.LAMPHOUSE, mode: 0 });
    // (cylinders along +z: the part's y axis turned onto z)
    k.at([0, yl, 0], 0, Math.PI / 2, 0).cyl([0, 0, 0], 0.125, 0.12, 0.035, seg, { caps: 2, uRep: 1 }).pop();
    k.s({ layer: L.LENS, mode: 3 });
    k.at([0, yl, 0.035], 0, Math.PI / 2, 0).lathe([0, 0, 0], [[0.108, 0], [0.106, 0.012], [0.094, 0.026], [0.07, 0.037], [0.038, 0.044], [0, 0.046]], seg, { uRep: 1 }).pop();
    if (lod === 0) k.s({ layer: L.RUBBER, mode: 0 }).at([0, yl - 0.1, 0.032], 0, Math.PI / 2, 0).cyl([0, 0, 0], 0.016, 0.014, 0.016, 8, { caps: 1 }).pop();
    k.s({ part: 10, layer: L.LAMPHOUSE, mode: 0 }).box([-0.12, yl - 0.12, 0], [0.12, yl + 0.12, 0.04], { skip: 'z', aoBottom: 0.9 });
    k.s({ layer: L.LENS, mode: 3 }).box([-0.1, yl - 0.1, 0.04], [0.1, yl + 0.1, 0.055], { skip: 'zZ' });
    k.plane([[-0.1, yl - 0.1, 0.055], [0.1, yl - 0.1, 0.055], [0.1, yl + 0.1, 0.055], [-0.1, yl + 0.1, 0.055]], [0, 0, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // 2: canopy
  k.s({ part: 2, layer: L.GRANITE }).box([-0.9, 2.62, 0], [0.9, 2.74, 0.95], { skip: 'z', aoBottom: 0.7 });
  // 3: mailbox bank
  k.s({ part: 3, layer: L.PAINT }).box([-1.8, 0.95, 0], [-0.95, 1.6, 0.24], { skip: 'z', decal: 'Z', decalLayer: L.ENTRY, uv: [0.5, 0.5, 1, 0], aoBottom: 0.7 });
  k.s({ part: 3, layer: L.STEEL }).box([-1.82, 1.6, 0], [-0.93, 1.63, 0.27]);
  // 4: address plate
  k.s({ part: 4, layer: L.PAINT }).box([0.82, 2.28, 0], [1.22, 2.53, 0.02], { skip: 'z', decal: 'Z', decalLayer: L.ENTRY, uv: [0.02, 0.96, 0.48, 0.52] });
  return k.build();
}

/** A villa's name plate: a slab of granite or steel stretched to the instance size (width,
 * height), the name on its face; parts 1-8 pick the name row of L.VNAME (VILLA_NAMES). Origin:
 * the wall, bottom middle of the plate. */
function villaName() {
  const k = new KB().s({ layer: L.GRANITE, mode: 0, part: 0, ao: 1 });
  k.box([0, 0, 0], [0, 0, 0.035], { a0: [-0.5, 0, 0], a1: [0.5, 1, 0], skip: 'zZ' });
  const A: V3[] = [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]];
  const P: V3[] = [[0, 0, 0.035], [0, 0, 0.035], [0, 0, 0.035], [0, 0, 0.035]];
  // (texture rows run down from the canvas top: v grows downwards)
  for (let r = 0; r < 8; r++) {
    const v0 = (r + 1) / 8 - 0.004, v1 = r / 8 + 0.004;
    k.s({ part: r + 1, layer: L.VNAME, mode: 1 }).plane(P, [0, 0, 1], [[0, v0], [1, v0], [1, v1], [0, v1]], false, A);
  }
  return k.build();
}

/** A vinyl banner tied flat to a balcony front or a wall, stretched to (width, height); parts
 * 1-4 pick the row of L.BANNER. Origin: bottom middle, on the surface it hangs on. */
function banner() {
  const k = new KB().s({ layer: L.BANNER, mode: 1, part: 0, ao: 1 });
  const A: V3[] = [[-0.5, 0, 0], [0.5, 0, 0], [0.5, 1, 0], [-0.5, 1, 0]];
  const P: V3[] = [[0, 0, 0.012], [0, 0, 0.012], [0, 0, 0.012], [0, 0, 0.012]];
  // back (plain sheet seen through from behind)
  k.s({ layer: L.BANNER, mode: 1 }).plane([[0, 0, 0.008], [0, 0, 0.008], [0, 0, 0.008], [0, 0, 0.008]], [0, 0, -1], [[0.99, 0.995], [0.99, 0.995], [0.99, 0.99], [0.99, 0.99]], false, [A[1], A[0], A[3], A[2]]);
  for (let r = 0; r < 4; r++) {
    const v0 = (r + 1) / 4 - 0.004, v1 = r / 4 + 0.004;
    k.s({ part: r + 1 }).plane(P, [0, 0, 1], [[0, v0], [1, v0], [1, v1], [0, v1]], false, A);
  }
  return k.build();
}

/** Garage roller shutter on a villa's ground floor (차고 셔터): the ribbed curtain stretched to
 * (width, height), the housing box over it, guide channels at the sides; tinted per instance.
 * Origin: the wall at the middle of the sill. */
function shutter(lod: number) {
  const k = new KB().s({ layer: L.SHUTBOX, mode: 0, part: 0, ao: 1 });
  k.box([0, 0, 0], [0, 0, 0.05], { a0: [-0.5, 0, 0], a1: [0.5, 1, 0], skip: 'z', aoBottom: 0.75 });
  k.box([-0.08, 0, 0], [0.08, 0.32, 0.3], { a0: [-0.5, 1, 0], a1: [0.5, 1, 0], skip: 'z', aoBottom: 0.7 });
  k.s({ layer: L.STEEL });
  k.box([-0.07, 0, 0], [0, 0, 0.09], { a0: [-0.5, 0, 0], a1: [-0.5, 1, 0], skip: 'z' });
  k.box([0, 0, 0], [0.07, 0, 0.09], { a0: [0.5, 0, 0], a1: [0.5, 1, 0], skip: 'z' });
  if (lod === 0) k.box([-0.2, 0.02, 0.05], [0.2, 0.06, 0.08], { a0: [0, 0, 0], a1: [0, 0, 0] }); // bottom bar handle
  return k.build();
}

// ---- façade relief: bay windows, roof-edge profiles ------------------------------------------

/** A point of a bay window's plan: x = ax * width + ox, z = oz (out of the wall). */
type BP = [number, number, number];
/** Nominal width the bay's normals and glass u are worked out for (m). */
const BAY_W = 1.9;
/** Depth of a bay window out of the wall (m). */
export const BAY_D = 0.5;

/** The plan of a bay window from the wall at its left end round to the wall at its right end:
 * 1 square, 2 canted (45 degree cheeks), 3 rounded corners (radius 0.42, `seg` facets each). */
function bayPlan(kind: number, seg: number): BP[] {
  const D = BAY_D;
  if (kind === 1) return [[-0.5, 0, 0], [-0.5, 0, D], [0.5, 0, D], [0.5, 0, 0]];
  if (kind === 2) return [[-0.5, 0, 0], [-0.5, D, D], [0.5, -D, D], [0.5, 0, 0]];
  const R = 0.42;
  const out: BP[] = [[-0.5, 0, 0], [-0.5, 0, D - R]];
  for (let i = 1; i <= seg; i++) {
    const a = Math.PI - (i / seg) * (Math.PI / 2);
    out.push([-0.5, R + Math.cos(a) * R, D - R + Math.sin(a) * R]);
  }
  for (let i = 0; i <= seg; i++) {
    const a = Math.PI / 2 - (i / seg) * (Math.PI / 2);
    out.push([0.5, -R + Math.cos(a) * R, D - R + Math.sin(a) * R]);
  }
  out.push([0.5, 0, 0]);
  return out;
}

/** Bay window (돌출창) for one storey, after the villas and 도시형 생활주택 of the alleys: a box
 * 0.5 m out of the wall with a band of glazing round it, the slab edge at the floor, a solid
 * spandrel under the sill and a head over the glass; parts 1 square, 2 canted, 3 rounded (the
 * glass runs round the corners); 4 the soffit under the lowest storey, 5 the cap over the top
 * one. Origin: the wall at floor level in the middle of the bay; size (width, storey height, -).
 * The cladding is the instance's layer offset over L.RENDER (render, metal panel, granite); the
 * glass is L.WINGLASS (curtains behind, lit at night). */
function bay(lod: number) {
  const k = new KB();
  const seg = lod === 0 ? 5 : lod === 1 ? 3 : 2;
  const G0 = 0.27, G1 = 0.84; // glass band, storey fractions
  type N2 = [number, number];
  for (const kind of [1, 2, 3]) {
    const pl = bayPlan(kind, seg);
    const n = pl.length;
    // segment normals (for the nominal width), mitred offset directions and shading normals
    const nx = (p: BP) => p[0] * BAY_W + p[1];
    const segN: N2[] = [];
    for (let i = 0; i + 1 < n; i++) {
      const dx = nx(pl[i + 1]) - nx(pl[i]), dz = pl[i + 1][2] - pl[i][2];
      const l = Math.hypot(dx, dz) || 1;
      segN.push([-dz / l, dx / l]);
    }
    const miter: N2[] = pl.map((_, i) => {
      if (i === 0) return segN[0];
      if (i === n - 1) return segN[n - 2];
      const a = segN[i - 1], b = segN[i];
      const d = 1 + a[0] * b[0] + a[1] * b[1];
      return [(a[0] + b[0]) / d, (a[1] + b[1]) / d];
    });
    // the curve is shaded smooth, the corners where the box leaves the wall sharp
    const smooth = (i: number) => kind === 3 && i > 1 && i < n - 2;
    const shadeN = (i: number, s: number): N2 => {
      if (!smooth(i)) return segN[s];
      const m = miter[i], l = Math.hypot(m[0], m[1]) || 1;
      return [m[0] / l, m[1] / l];
    };
    // length along the plan (the glass u)
    const acc: number[] = [0];
    for (let i = 0; i + 1 < n; i++) acc.push(acc[i] + Math.hypot(nx(pl[i + 1]) - nx(pl[i]), pl[i + 1][2] - pl[i][2]));
    const at = (i: number, off: number, yo: number): V3 => [pl[i][1] + miter[i][0] * off, yo, pl[i][2] + miter[i][1] * off];
    /** Vertical strip round the plan from y = ya0 * H + yo0 up to ya1 * H + yo1, `off` out along
     * the normal; explicit uv over the glass when `glass`. */
    const strip = (ya0: number, yo0: number, ya1: number, yo1: number, off: number, glass = false) => {
      for (let i = 0; i + 1 < n; i++) {
        const na = shadeN(i, i), nb = shadeN(i + 1, i);
        const q0 = k.v(at(i, off, yo0), [na[0], 0, na[1]], glass ? [acc[i] / 2.5, 0] : [0, 0], [pl[i][0], ya0, 0]);
        const q1 = k.v(at(i + 1, off, yo0), [nb[0], 0, nb[1]], glass ? [acc[i + 1] / 2.5, 0] : [0, 0], [pl[i + 1][0], ya0, 0]);
        const q2 = k.v(at(i + 1, off, yo1), [nb[0], 0, nb[1]], glass ? [acc[i + 1] / 2.5, 1] : [0, 0], [pl[i + 1][0], ya1, 0]);
        const q3 = k.v(at(i, off, yo1), [na[0], 0, na[1]], glass ? [acc[i] / 2.5, 1] : [0, 0], [pl[i][0], ya1, 0]);
        k.quad(q0, q1, q2, q3);
      }
    };
    /** Level band round the plan at y = ya * H + yo between offsets off0 (inner) and off1, facing
     * up (dir 1) or down (-1). */
    const ledge = (ya: number, yo: number, off0: number, off1: number, dir: number) => {
      for (let i = 0; i + 1 < n; i++) {
        const nn: V3 = [0, dir, 0];
        const q0 = k.v(at(i, off1, yo), nn, [0, 0], [pl[i][0], ya, 0]);
        const q1 = k.v(at(i + 1, off1, yo), nn, [0, 0], [pl[i + 1][0], ya, 0]);
        const q2 = k.v(at(i + 1, off0, yo), nn, [0, 0], [pl[i + 1][0], ya, 0]);
        const q3 = k.v(at(i, off0, yo), nn, [0, 0], [pl[i][0], ya, 0]);
        if (dir > 0) k.quad(q0, q1, q2, q3);
        else k.quad(q0, q3, q2, q1);
      }
    };
    /** Flat face over the whole plan (to the wall) at y = ya * H + yo, `grow` out round it. */
    const capFace = (ya: number, yo: number, grow: number, dir: number) => {
      const c = k.v([0, yo, 0], [0, dir, 0], [0, 0], [0, ya, 0]);
      const ids = pl.map((p, i) => k.v(at(i, grow, yo), [0, dir, 0], [0, 0], [p[0], ya, 0]));
      // (the plan runs from -x round the front to +x: clockwise seen from above)
      for (let i = 0; i + 1 < n; i++) {
        if (dir > 0) k.tri(c, ids[i], ids[i + 1]);
        else k.tri(c, ids[i + 1], ids[i]);
      }
    };
    // cladding (mode 10: L.RENDER + the instance's layer offset; box-projected)
    k.s({ layer: L.RENDER, mode: 10, part: kind, ao: 1 });
    strip(0, -0.02, 0, 0.16, 0.02); // the slab edge, a little proud
    strip(0, 0.16, G0, -0.03, 0); // spandrel
    strip(G1, 0, 1, -0.02, 0); // head over the glass
    k.s({ ao: 0.6 });
    ledge(G1, 0, -0.045, 0, -1); // head soffit (the glass set back under it)
    k.s({ ao: 1 });
    ledge(0, 0.16, 0, 0.02, 1); // the top of the slab edge
    // granite sill along the foot of the glass, a nosing out over the spandrel
    k.s({ layer: L.GRANITE, mode: 0, ao: 1 });
    strip(G0, -0.03, G0, 0.01, 0.03);
    ledge(G0, 0.01, -0.045, 0.03, 1);
    k.s({ ao: 0.65 });
    ledge(G0, -0.03, 0, 0.03, -1);
    // glass, set back 4 cm
    k.s({ layer: L.WINGLASS, mode: 1, ao: 1 });
    strip(G0, 0.01, G1, 0, -0.04, true);
    // mullions at the corners of the plan (every other facet round a curve) and across the front
    k.s({ layer: L.SASH, mode: 0 });
    const posts: V3[] = [];
    for (let i = 1; i < n - 1; i++) if (kind !== 3 || i === 1 || i === n - 2 || i % 2 === 0) posts.push([pl[i][0], pl[i][1], pl[i][2]]);
    for (const f of lod === 0 ? [-0.25, 0, 0.25] : [0]) posts.push([f, 0, BAY_D]);
    for (const [ax, ox, oz] of posts) {
      const t = 0.026;
      k.box([ox - t, 0.01, oz - 0.06], [ox + t, 0, oz - 0.02], { a0: [ax, G0, 0], a1: [ax, G1, 0], skip: 'yYz' });
    }
    // transom bar across the glass
    if (lod === 0) strip(0.68, -0.015, 0.68, 0.015, -0.025);
    // soffit under the lowest storey (parts 4, 6, 8), the cap with its drip over the top one (5, 7, 9)
    k.s({ layer: L.RENDER, mode: 10, part: 2 + kind * 2, ao: 0.7 });
    capFace(0, -0.02, 0.02, -1);
    k.s({ part: 3 + kind * 2, ao: 1 });
    capFace(1, 0.08, 0.05, 1);
    strip(1, -0.02, 1, 0.08, 0.05);
    k.s({ ao: 0.65 });
    ledge(1, -0.02, 0, 0.05, -1);
  }
  return k.build();
}

/** Roof-edge profiles stretched along x for the instance length (origin: the wall line at the
 * profile's foot, +z out of the wall). Part 1 the coping on the parapet head (0.3 m wide, 6 cm
 * over the outside with a drip lip); part 2 a cornice of three stepped courses 0.2 m out (the
 * shader paints the band behind it: world.ts FACADE crown 1). The cladding is the instance's
 * layer offset over L.RENDER. */
function edgeProfile(lod: number) {
  const k = new KB().s({ layer: L.RENDER, mode: 10, part: 1, ao: 1 });
  const A0: V3 = [-0.5, 0, 0], A1: V3 = [0.5, 0, 0];
  k.box([0, 0, -0.24], [0, 0.07, 0.06], { a0: A0, a1: A1, aoBottom: 0.7 });
  if (lod === 0) k.box([0, -0.035, 0.035], [0, 0, 0.06], { a0: A0, a1: A1, skip: 'Y', aoBottom: 0.6 });
  k.s({ part: 2 });
  if (lod === 0) {
    k.box([0, 0, 0], [0, 0.1, 0.07], { a0: A0, a1: A1, skip: 'z', aoBottom: 0.6 });
    k.box([0, 0.1, 0], [0, 0.2, 0.14], { a0: A0, a1: A1, skip: 'z', aoBottom: 0.7 });
    k.box([0, 0.2, 0], [0, 0.32, 0.21], { a0: A0, a1: A1, skip: 'z', aoBottom: 0.75 });
  } else k.box([0, 0, 0], [0, 0.32, 0.17], { a0: A0, a1: A1, skip: 'z', aoBottom: 0.7 });
  return k.build();
}

/**
 * One bay of a shop front in real joinery, over the flat one the shader paints (world.ts: posts at
 * every `mw`, glass from 0.35 to 2.7 m). Origin: the wall at the ground, on the bay's first post;
 * +x to the next one, stretched to the instance's width. Parts: 1 the post, 2 head and sill rails,
 * 3 the panel under the glass, 4 a transom bar, 5 small panes, 6 a glazed door leaf with its pull,
 * closer rail and threshold, 7 a mat before it, 8 a strip of light under the head (size z: its
 * colour, layer.ts), 9 a box of plants on the sill, 10 the door's metal. The frame is the
 * instance's layer offset over L.PAINT, tinted; 7, 9 and 10 go in an instance of their own colour. Bit 16 (32768): left out where the shop is a real room (layer.ts FRONT_BIT).
 */
function shopFront(lod: number) {
  const k = new KB().s({ layer: L.PAINT, mode: 10, part: 1, ao: 1 });
  const A: V3 = [0, 0, 0], B: V3 = [1, 0, 0];
  const run = (y0: number, y1: number, z: number, x0 = 0.05, x1 = -0.05, z0 = 0) => k.box([x0, y0, z0], [x1, y1, z], { a0: A, a1: B, skip: 'zxX', aoBottom: 0.85 });
  k.box([-0.05, 0, 0], [0.05, 2.82, 0.075], { skip: 'z', aoBottom: 0.6 });
  k.s({ part: 2 });
  run(2.66, 2.82, 0.1, -0.05, 0.05);
  run(0.3, 0.37, 0.09);
  k.s({ part: 3 });
  run(0.0, 0.1, 0.075);
  run(0.1, 0.3, 0.05);
  k.s({ part: 4 });
  run(2.1, 2.16, 0.055);
  if (lod > 0) return k.build();
  k.s({ part: 5 });
  run(1.0, 1.035, 0.04);
  run(1.55, 1.585, 0.04);
  for (const q of [1 / 3, 2 / 3]) k.box([-0.016, 0.37, 0], [0.016, 2.1, 0.038], { a0: [q, 0, 0], a1: [q, 0, 0], skip: 'zyY' });
  // the door: stiles and rails, a stainless kick plate, a long pull, the sill plate on the ground
  k.s({ part: 6 });
  k.box([0.07, 0.03, 0.01], [0.13, 2.1, 0.06], { skip: 'z' }).box([-0.13, 0.03, 0.01], [-0.07, 2.1, 0.06], { a0: B, a1: B, skip: 'z' });
  run(2.02, 2.1, 0.06, 0.13, -0.13, 0.01);
  k.s({ layer: L.HAIRLINE, mode: 0, part: 10 });
  run(0.03, 0.36, 0.062, 0.13, -0.13, 0.01);
  k.tube([[-0.2, 0.72, 0.115], [-0.2, 1.62, 0.115]], 0.016, 8, { a: [B, B] });
  for (const y of [0.8, 1.54]) k.box([-0.21, y, 0.05], [-0.19, y + 0.02, 0.115], { a0: B, a1: B, skip: 'zZ' });
  k.s({ layer: L.STAINLESS });
  k.box([0.05, 0, 0], [-0.05, 0.025, 0.16], { a0: A, a1: B, skip: 'zy' });
  k.s({ layer: L.RUBBER, part: 7 });
  k.box([-0.42, 0.0, 0.24], [0.42, 0.018, 0.8], { a0: [0.5, 0, 0], a1: [0.5, 0, 0], skip: 'y' });
  k.s({ layer: L.LENS, mode: 3, part: 8 });
  k.plane([[0.06, 2.655, 0.03], [-0.06, 2.655, 0.03], [-0.06, 2.63, 0.095], [0.06, 2.63, 0.095]].reverse() as V3[], [0, -0.93, 0.36], [[0, 1], [1, 1], [1, 0], [0, 0]], true, [A, B, B, A]);
  // plants: a trough on brackets, leaves in two rows
  k.s({ layer: L.WOOD, mode: 0, part: 9 });
  k.box([0.12, 0.16, 0.08], [-0.12, 0.38, 0.27], { a0: A, a1: B, skip: 'Y', aoBottom: 0.6 });
  k.s({ layer: L.SOIL }).plane([[0.13, 0.35, 0.26], [-0.13, 0.35, 0.26], [-0.13, 0.35, 0.09], [0.13, 0.35, 0.09]], [0, 1, 0], [[0, 0], [1, 0], [1, 0.2], [0, 0.2]], false, [A, B, B, A]);
  k.s({ layer: L.LEAF, mode: 1, ao: 0.8 });
  for (const [z, h, u] of [[0.22, 0.24, 0], [0.17, 0.33, 0.6], [0.12, 0.42, 0.37]] as const) k.plane([[0.1, 0.32, z], [-0.1, 0.32, z], [-0.1, 0.32 + h, z + 0.03], [0.1, 0.32 + h, z + 0.03]], [0, 0.6, 0.8], [[u, 0], [u + 3, 0], [u + 3, 1], [u, 1]], false, [A, B, B, A]);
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
  BAGS: 17,
  SEATS: 18,
  SCOOTER: 19,
  ENTRY: 20,
  VNAME: 21,
  BANNER: 22,
  SHUTTER: 23,
  BAY: 24,
  EDGE: 25,
  FRONT: 26,
  TUBE: 27,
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
    { name: 'bags', lods: [{ geom: bags(0), far: near * 0.9 }, { geom: bags(1), far: r }], shadow: 0 },
    { name: 'seats', lods: [{ geom: seats(0), far: near }, { geom: seats(1), far: r }], shadow: 0 },
    { name: 'scooter', lods: [{ geom: scooter(0), far: near }, { geom: scooter(1), far: r * 1.1 }], shadow: 0 },
    { name: 'entry', lods: [{ geom: entry(0), far: near }, { geom: entry(1), far: r }], shadow: 0, fadeOut: 6 },
    { name: 'vname', lods: [{ geom: villaName(), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'banner', lods: [{ geom: banner(), far: r * 1.4 }], shadow: -1 },
    { name: 'shutter', lods: [{ geom: shutter(0), far: near }, { geom: shutter(1), far: r * 1.5 }], shadow: 0 },
    { name: 'bay', lods: [{ geom: bay(0), far: near }, { geom: bay(1), far: r }, { geom: bay(2), far: far * 0.7 }], shadow: 1 },
    { name: 'edge', lods: [{ geom: edgeProfile(0), far: near }, { geom: edgeProfile(1), far: far * 0.8 }], shadow: 0 },
    { name: 'front', lods: [{ geom: shopFront(0), far: near }, { geom: shopFront(1), far: r }], shadow: -1, fadeOut: 6 },
    { name: 'tube', lods: [{ geom: tube(), far: r }], shadow: -1, fadeOut: 6 },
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

