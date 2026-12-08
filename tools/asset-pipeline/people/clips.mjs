// Animation clips for every people variant: CMU walks (several subjects, so
// the crowd does not march in step), a CMU run and the designed standing loop.
// Output goes to its own file (people_anim.binz) so motion can be rebuilt in
// seconds without touching meshes or textures (people/build_motion.mjs).

import { join } from 'node:path';
import { loadClip, findLoop, retarget, designedIdle, designedSit, designedAction, designedLimp, designedPhone } from '../humans/motion.mjs';
import { BI, BONES, PARENT } from '../humans/skeleton.mjs';

// ---- quaternion helpers (x, y, z, w) ----
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qnorm = (q) => {
  const l = Math.hypot(...q) || 1;
  return q.map((v) => v / l);
};
/** q^k for a unit quaternion (scales its rotation angle). */
const qpow = (q, k) => {
  const w = Math.min(1, Math.max(-1, q[3]));
  const half = Math.acos(w);
  const s = Math.sin(half);
  if (s < 1e-6) return [0, 0, 0, 1];
  const nh = half * k;
  const f = Math.sin(nh) / s;
  return [q[0] * f, q[1] * f, q[2] * f, Math.cos(nh)];
};
const qaxis = (ax, ay, az, a) => [ax * Math.sin(a / 2), ay * Math.sin(a / 2), az * Math.sin(a / 2), Math.cos(a / 2)];

/**
 * Gait by age and build, designed per bone on top of the capture:
 *   old   - stooped spine and neck, small arm swing, less bounce
 *   heavy - wider track (thighs out), arms held away from the body, more side sway
 *   child - bouncier, bigger arm swing
 *   young - a little more spring and arm swing
 */
function styleGait(data, frames, style) {
  const stride = 3 + BONES.length * 4;
  const get = (k, bi) => Array.from(data.subarray(k * stride + 3 + bi * 4, k * stride + 3 + bi * 4 + 4));
  const set = (k, bi, q) => data.set(qnorm(q), k * stride + 3 + bi * 4);
  const mean = (bi) => {
    const acc = [0, 0, 0, 0];
    const ref = get(0, bi);
    for (let k = 0; k < frames; k++) {
      const q = get(k, bi);
      const sgn = q[0] * ref[0] + q[1] * ref[1] + q[2] * ref[2] + q[3] * ref[3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) acc[i] += q[i] * sgn;
    }
    return qnorm(acc);
  };
  const scaleDev = (bi, k) => {
    const m = mean(bi);
    const mi = qinv(m);
    for (let f = 0; f < frames; f++) set(f, bi, qmul(qpow(qmul(get(f, bi), mi), k), m));
  };
  const addRot = (bi, q) => {
    for (let f = 0; f < frames; f++) set(f, bi, qmul(q, get(f, bi)));
  };
  const scaleRoot = (kx, ky) => {
    let mx = 0, my = 0;
    for (let f = 0; f < frames; f++) {
      mx += data[f * stride] / frames;
      my += data[f * stride + 1] / frames;
    }
    for (let f = 0; f < frames; f++) {
      data[f * stride] = mx + (data[f * stride] - mx) * kx;
      data[f * stride + 1] = my + (data[f * stride + 1] - my) * ky;
    }
  };
  const deg = Math.PI / 180;
  if (style === 'old') {
    // Forward stoop (+X rotates up towards forward), head held up to look ahead.
    addRot(BI.spineMid, qaxis(1, 0, 0, 7 * deg));
    addRot(BI.chest, qaxis(1, 0, 0, 14 * deg));
    addRot(BI.neck, qaxis(1, 0, 0, 10 * deg));
    addRot(BI.head, qaxis(1, 0, 0, 2 * deg));
    for (const s of ['L', 'R']) {
      addRot(BI[`clavicle.${s}`], qaxis(1, 0, 0, 14 * deg));
      scaleDev(BI[`upperarm.${s}`], 0.5);
      scaleDev(BI[`lowerarm.${s}`], 0.6);
      addRot(BI[`upperarm.${s}`], qaxis(1, 0, 0, 8 * deg));
    }
    scaleDev(BI.root, 0.7);
    scaleRoot(0.8, 0.55);
    // A slightly bent knee all through the cycle.
    for (const s of ['L', 'R']) addRot(BI[`lowerleg.${s}`], qaxis(1, 0, 0, -5 * deg));
  } else if (style === 'heavy') {
    for (const s of ['L', 'R']) {
      const side = s === 'L' ? 1 : -1;
      addRot(BI[`upperleg.${s}`], qaxis(0, 0, 1, side * 2.5 * deg));
      addRot(BI[`upperarm.${s}`], qaxis(0, 0, 1, side * 7 * deg));
      scaleDev(BI[`upperarm.${s}`], 0.75);
    }
    scaleDev(BI.chest, 0.8);
    scaleDev(BI.root, 1.2);
    scaleRoot(1.7, 0.85);
  } else if (style === 'child') {
    for (const s of ['L', 'R']) scaleDev(BI[`upperarm.${s}`], 1.2);
    scaleRoot(1.1, 1.35);
  } else if (style === 'young') {
    for (const s of ['L', 'R']) scaleDev(BI[`upperarm.${s}`], 1.08);
    scaleRoot(1, 1.15);
  }
}

/**
 * Women's gait from the (male) CMU walks: narrower step (thighs drawn in so the
 * feet land near the line of travel), more pelvis rotation and side-to-side
 * hip shift, less shoulder counter-rotation and a smaller arm swing. The clip
 * stores world-space bone rotations per frame, so each change scales a bone's
 * deviation from its mean over the loop or adds a fixed rotation.
 */
function feminize(data, frames) {
  const stride = 3 + BONES.length * 4;
  const get = (k, bi) => Array.from(data.subarray(k * stride + 3 + bi * 4, k * stride + 3 + bi * 4 + 4));
  const set = (k, bi, q) => data.set(qnorm(q), k * stride + 3 + bi * 4);
  const mean = (bi) => {
    const acc = [0, 0, 0, 0];
    const ref = get(0, bi);
    for (let k = 0; k < frames; k++) {
      const q = get(k, bi);
      const sgn = q[0] * ref[0] + q[1] * ref[1] + q[2] * ref[2] + q[3] * ref[3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) acc[i] += q[i] * sgn;
    }
    return qnorm(acc);
  };
  const scaleDev = (bi, k) => {
    const m = mean(bi);
    const mi = qinv(m);
    for (let f = 0; f < frames; f++) set(f, bi, qmul(qpow(qmul(get(f, bi), mi), k), m));
  };
  scaleDev(BI.root, 1.45);
  scaleDev(BI.chest, 0.75);
  for (const s of ['L', 'R']) {
    scaleDev(BI[`upperarm.${s}`], 0.62);
    scaleDev(BI[`lowerarm.${s}`], 0.72);
    // Thighs in by 2.6 degrees (about Z: +X is the character's left).
    const add = qaxis(0, 0, 1, ((s === 'L' ? -1 : 1) * 2.6 * Math.PI) / 180);
    for (let f = 0; f < frames; f++) set(f, BI[`upperleg.${s}`], qmul(add, get(f, BI[`upperleg.${s}`])));
  }
  // Side-to-side hip shift over the stance foot.
  let mx = 0;
  for (let f = 0; f < frames; f++) mx += data[f * stride] / frames;
  for (let f = 0; f < frames; f++) data[f * stride] = mx + (data[f * stride] - mx) * 1.5;
}

/**
 * Final pass for every clip and variant, after the capture has been retargeted and styled.
 *
 * - Side-to-side sway: the capture subjects (and the gait styles above) rock the pelvis and
 *   the upper body about the line of travel and shift the hips over each stance foot. On a
 *   game body seen from behind this reads as waddling. Real walkers keep the head level and
 *   the trunk nearly upright; the hips shift only a couple of centimetres. So the roll
 *   (rotation about the travel axis, Z) of the trunk bones is scaled down, the head most,
 *   and the lateral root shift likewise. Pitch and yaw (pelvis rotation, arm swing) stay.
 * - Ground contact: the root height is set per frame so the lowest point of either sole
 *   (the variant's own skinned sole vertices, through the frame's pose) is on the ground.
 *   Walks and idle are pinned exactly; the run only lifts (it keeps its flight phase).
 */
const ROLL_KEEP = { root: 0.45, spineLow: 0.4, spineMid: 0.35, chest: 0.3, neck: 0.2, head: 0.12 };
export const LATERAL_KEEP = 0.4;
function qToVec(q) {
  const w = Math.min(1, Math.max(-1, q[3]));
  const s = Math.sqrt(Math.max(0, 1 - w * w));
  const a = 2 * Math.acos(w);
  if (s < 1e-7) return [0, 0, 0];
  const k = (a > Math.PI ? a - 2 * Math.PI : a) / s;
  return [q[0] * k, q[1] * k, q[2] * k];
}
function vecToQ(v) {
  const a = Math.hypot(v[0], v[1], v[2]);
  if (a < 1e-9) return [0, 0, 0, 1];
  const s = Math.sin(a / 2) / a;
  return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)];
}
const qrot = (q, v) => {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
};

/** Sole vertices of a body (rest pose, { p, skin: [[bone, w]...] }): the lowest few mm of each foot. */
export function soleOf(verts) {
  const sole = [];
  for (const side of ['L', 'R']) {
    const fb = BI[`foot.${side}`], lb = BI[`lowerleg.${side}`];
    const feet = verts.filter((v) => v.skin.some(([b, w]) => (b === fb || b === lb) && w > 0.3) && v.skin.reduce((a, [b, w]) => a + (b === fb ? w : 0), 0) > 0.2);
    if (!feet.length) continue;
    const minY = Math.min(...feet.map((v) => v.p[1]));
    for (const v of feet) if (v.p[1] < minY + 0.012) sole.push({ p: v.p, s: v.skin.filter(([, w]) => w > 0) });
  }
  return { sole, soleY: 0, soleRestMin: sole.length ? Math.min(...sole.map((v) => v.p[1])) : 0 };
}

/**
 * Per-body arm clearance: half-width of the hips/thighs (and coat skirt) at the height where a
 * hanging hand sits, for each side. The walk's upper arms are turned in or out so the wrist
 * passes this much plus a small gap (the capture subjects' arms are set for their own, slimmer
 * bodies; broadened shoulders and padded coats push hands outwards, slim bodies the other way).
 */
export function hipsOf(verts, pivot) {
  const TORSO = new Set(['root', 'spineLow', 'spineMid', 'upperleg.L', 'upperleg.R'].map((b) => BI[b]));
  const out = {};
  for (const side of ['L', 'R']) {
    const sg = side === 'L' ? 1 : -1;
    const sh = pivot[BI[`upperarm.${side}`]], el = pivot[BI[`lowerarm.${side}`]], wr = pivot[BI[`wrist.${side}`]];
    const len = Math.hypot(el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]) + Math.hypot(wr[0] - el[0], wr[1] - el[1], wr[2] - el[2]);
    const wy = sh[1] - len * 0.97; // hanging wrist height (elbow a little bent)
    let hx = 0;
    for (const v of verts) {
      if (v.p[1] < wy - 0.16 || v.p[1] > wy + 0.06 || v.p[0] * sg <= 0) continue;
      const dom = v.skin.reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0])[0];
      if (TORSO.has(dom)) hx = Math.max(hx, v.p[0] * sg);
    }
    out[side] = hx;
  }
  return { hips: out };
}

const rotFromTo = (a, b) => {
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  const ua = a.map((x) => x / la), ub = b.map((x) => x / lb);
  const c = [ua[1] * ub[2] - ua[2] * ub[1], ua[2] * ub[0] - ua[0] * ub[2], ua[0] * ub[1] - ua[1] * ub[0]];
  const d = ua[0] * ub[0] + ua[1] * ub[1] + ua[2] * ub[2];
  return qnorm([c[0], c[1], c[2], 1 + d]);
};
// Hand gap beyond the hips (wrist joint centre to the widest hip/coat point), and the forearm
// pronation that turns the palm from facing the thigh to facing a little backwards.
const HAND_GAP = 0.05;
const PRONATE = { lowerarm: 15, wrist: 30 };

function fkPose(data, o, piv, parent) {
  const Q = BONES.map((_, bi) => Array.from(data.subarray(o + 3 + bi * 4, o + 7 + bi * 4)));
  const P = new Array(BONES.length);
  for (let bi = 0; bi < BONES.length; bi++) {
    const p = parent[bi];
    if (p < 0) P[bi] = [piv[bi][0] + data[o], piv[bi][1] + data[o + 1], piv[bi][2] + data[o + 2]];
    else {
      const r = qrot(Q[p], [piv[bi][0] - piv[p][0], piv[bi][1] - piv[p][1], piv[bi][2] - piv[p][2]]);
      P[bi] = [P[p][0] + r[0], P[p][1] + r[1], P[p][2] + r[2]];
    }
  }
  return { Q, P };
}

/** Bones under (and including) `b`. */
const subtree = (b) => BONES.filter((x) => { for (let y = x; y; y = PARENT[y]) if (y === b) return true; return false; }).map((x) => BI[x]);
/** Circular moving average (the clips are loops). */
const smoothLoop = (a, r) => a.map((_, k) => { let s = 0; for (let j = -r; j <= r; j++) s += a[(k + j + a.length) % a.length]; return s / (2 * r + 1); });

/**
 * Run posture (the capture runner leans from the hips with the chest thrust out, and the right
 * knee and both shins sweep in across the midline: knock-kneed, pigeon-toed). Designed fixes:
 *   trunk - lower spine back 10 deg, chest forward 6 deg, neck 4 deg so the eyes stay level
 *   legs  - per frame, the thigh is swung out about the hip so the knee stays under it, then the
 *           shin about the knee so the ankle stays under the knee and off the midline
 *   feet  - a constant yaw so the planted foot points a little outwards
 */
const RUN = { spineLow: -10, chest: 6, neck: 4, kneeIn: 0.015, ankleIn: 0.005, ankleMid: 0.06, toeOut: 6 };
function runPosture(data, frames, piv, parent, get, set, stride) {
  const d2r = Math.PI / 180;
  const turn = (k, list, q) => { for (const bi of list) set(k, bi, qmul(q, get(k, bi))); };
  const low = subtree('spineLow'), chest = subtree('chest'), neck = subtree('neck');
  for (let k = 0; k < frames; k++) {
    turn(k, low, qaxis(1, 0, 0, RUN.spineLow * d2r));
    turn(k, chest, qaxis(1, 0, 0, RUN.chest * d2r));
    turn(k, neck, qaxis(1, 0, 0, RUN.neck * d2r));
  }
  // Angle (frontal plane, from straight down towards +x) that moves the end of `a -> b` to x offset `want` (or keeps it).
  const swing = (a, b, minOff, sg) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], r = Math.hypot(dx, dy);
    if (r < 0.05 || sg * dx >= minOff) return 0;
    const t = Math.asin(Math.max(-1, Math.min(1, (sg * minOff) / r))) - Math.asin(Math.max(-1, Math.min(1, dx / r)));
    return Math.max(-20 * d2r, Math.min(20 * d2r, t));
  };
  for (const side of ['L', 'R']) {
    const sg = side === 'L' ? 1 : -1;
    const ub = BI[`upperleg.${side}`], lb = BI[`lowerleg.${side}`], fb = BI[`foot.${side}`];
    let a = [];
    for (let k = 0; k < frames; k++) { const { P } = fkPose(data, k * stride, piv, parent); a.push(swing(P[ub], P[lb], -RUN.kneeIn, sg)); }
    a = smoothLoop(a, 2);
    for (let k = 0; k < frames; k++) turn(k, [ub, lb, fb], qaxis(0, 0, 1, a[k]));
    a = [];
    for (let k = 0; k < frames; k++) {
      const { P } = fkPose(data, k * stride, piv, parent);
      const mid = P[0][0];
      const off = Math.max(-RUN.ankleIn, RUN.ankleMid - sg * (P[lb][0] - mid));
      a.push(swing(P[lb], P[fb], off, sg));
    }
    a = smoothLoop(a, 2);
    for (let k = 0; k < frames; k++) turn(k, [lb, fb], qaxis(0, 0, 1, a[k]));
    // Planted-foot yaw (frames where the ankle is near its lowest), corrected to a slight toe-out.
    const ys = [], yaw = [];
    for (let k = 0; k < frames; k++) {
      const { P } = fkPose(data, k * stride, piv, parent);
      const f = qrot(get(k, fb), [0, 0, 1]);
      ys.push(P[fb][1]);
      yaw.push(Math.atan2(f[0], f[2]));
    }
    const lo = Math.min(...ys), sel = yaw.filter((_, k) => ys[k] < lo + 0.03);
    const cur = sel.reduce((s, x) => s + x, 0) / sel.length;
    const fix = Math.max(-15 * d2r, Math.min(15 * d2r, sg * RUN.toeOut * d2r - cur));
    for (let k = 0; k < frames; k++) turn(k, [fb], qaxis(0, 1, 0, fix));
  }
}

export function naturalize(data, frames, body, mode) {
  const stride = 3 + BONES.length * 4;
  const get = (k, bi) => Array.from(data.subarray(k * stride + 3 + bi * 4, k * stride + 3 + bi * 4 + 4));
  const set = (k, bi, q) => data.set(qnorm(q), k * stride + 3 + bi * 4);
  if (mode !== 'idle') {
    for (const [b, keep] of Object.entries(ROLL_KEEP)) {
      const bi = BI[b];
      // Mean over the loop, then each frame's deviation as a rotation vector in world axes.
      const acc = [0, 0, 0, 0];
      const ref = get(0, bi);
      for (let k = 0; k < frames; k++) {
        const q = get(k, bi);
        const sg = q[0] * ref[0] + q[1] * ref[1] + q[2] * ref[2] + q[3] * ref[3] < 0 ? -1 : 1;
        for (let i = 0; i < 4; i++) acc[i] += q[i] * sg;
      }
      const m = qnorm(acc);
      const mi = qinv(m);
      for (let k = 0; k < frames; k++) {
        const d = qToVec(qmul(get(k, bi), mi));
        d[2] *= keep;
        set(k, bi, qmul(vecToQ(d), m));
      }
    }
    let mx = 0;
    for (let k = 0; k < frames; k++) mx += data[k * stride] / frames;
    for (let k = 0; k < frames; k++) data[k * stride] = mx + (data[k * stride] - mx) * LATERAL_KEEP;
  }
  const piv = body.pivot;
  const parent = BONES.map((b) => (PARENT[b] ? BI[PARENT[b]] : -1));
  if (mode === 'run') runPosture(data, frames, piv, parent, get, set, stride);
  {
    for (const side of ['L', 'R']) {
      const sg = side === 'L' ? 1 : -1;
      const ub = BI[`upperarm.${side}`], lb = BI[`lowerarm.${side}`], wb = BI[`wrist.${side}`];
      const restU = [piv[lb][0] - piv[ub][0], piv[lb][1] - piv[ub][1], piv[lb][2] - piv[ub][2]];
      const restL = [piv[wb][0] - piv[lb][0], piv[wb][1] - piv[lb][1], piv[wb][2] - piv[lb][2]];
      // Elbow as a hinge: the forearm takes the upper arm's twist plus the bend (shortest arc
      // from the straight-arm direction to the captured one). Capture forearm/hand twist is noisy.
      // The designed idle has clean twists already; it only gets the hip clearance below.
      for (let k = 0; k < frames && mode !== 'idle'; k++) {
        const qu = get(k, ub), ql = get(k, lb);
        const dl = qrot(ql, restL);
        const bend = rotFromTo(qrot(qu, restL), dl);
        const n = Math.hypot(...dl), ax = dl.map((x) => x / n);
        const tw = (deg) => qaxis(ax[0], ax[1], ax[2], (-sg * deg * Math.PI) / 180); // + = pronation (palm turns back)
        const nl = qmul(tw(PRONATE.lowerarm), qmul(bend, qu));
        set(k, lb, nl);
        set(k, wb, qmul(tw(PRONATE.wrist - PRONATE.lowerarm), nl));
      }
      if (!body.hips) continue;
      // Arm in or out about the travel axis through the shoulder so the wrist clears the hips.
      let wx = 0, sx = 0, h = 0;
      for (let k = 0; k < frames; k++) {
        const { P } = fkPose(data, k * stride, piv, parent);
        wx += (P[wb][0] * sg) / frames;
        sx += (P[ub][0] * sg) / frames;
        h += (P[ub][1] - P[wb][1]) / frames;
      }
      const L = Math.hypot(...restU) + Math.hypot(...restL);
      const tx = body.hips[side] + HAND_GAP;
      const phi = Math.atan2(wx - sx, h), phiT = Math.asin(Math.max(-0.5, Math.min(0.5, (tx - sx) / L)));
      const a = Math.max(-12, Math.min(6, ((phiT - phi) * 180) / Math.PI));
      if (mode !== 'idle') {
        body.armFix = body.armFix ?? {};
        body.armFix[side] = +a.toFixed(1);
      }
      const rz = qaxis(0, 0, 1, (sg * a * Math.PI) / 180);
      for (let k = 0; k < frames; k++) for (const bi of [ub, lb, wb]) set(k, bi, qmul(rz, get(k, bi)));
    }
  }
  if (!body.sole) return;
  const lift = new Float32Array(frames);
  for (let k = 0; k < frames; k++) {
    const { Q, P } = fkPose(data, k * stride, piv, parent);
    let minY = Infinity;
    for (const v of body.sole) {
      let y = 0;
      for (const [bi, w] of v.s) y += w * (qrot(Q[bi], [v.p[0] - piv[bi][0], v.p[1] - piv[bi][1], v.p[2] - piv[bi][2]])[1] + P[bi][1]);
      minY = Math.min(minY, y);
    }
    lift[k] = body.soleY - minY;
  }
  for (let k = 0; k < frames; k++) data[k * stride + 1] += mode === 'run' ? Math.max(0, lift[k]) : lift[k];
}

export const CLIP_SPECS = {
  walk0: { file: '035/35_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk1: { file: '007/07_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk2: { file: '008/08_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk3: { file: '002/02_01.bvh', loop: [0.9, 1.3], inPlace: true },
  // A real run (3.7 m/s, about 13 km/h), not a jog: played near its own pace it keeps a long stride.
  run: { file: '035/35_22.bvh', loop: [0.6, 0.85], inPlace: true },
  idle: { designed: true, seconds: 12 },
  // Vehicle occupants (the game seats them with the pelvis at SEAT_Y = 0.5).
  drive: { seated: 'drive', seconds: 8 },
  sit: { seated: 'sit', seconds: 10 },
  ride: { seated: 'ride', seconds: 6 },
  // The protagonist's fighting moves (every variant gets them; only the hero plays them).
  aim: { action: 'aim', seconds: 2, fps: 10 },
  punch: { action: 'punch', seconds: 0.6, fps: 20 },
  // Limp bodies for the physics: tumbling through the air, and lying where they landed.
  flail: { limp: 'flail', seconds: 1.2, fps: 10 },
  sprawl: { limp: 'sprawl', seconds: 4, fps: 1 },
  // Bystanders filming on a phone: raising it (both hands / one), then holding it up.
  phoneup: { phone: 'phoneup', seconds: 0.5, fps: 20 },
  phone: { phone: 'phone', seconds: 4, fps: 10 },
  phoneup1: { phone: 'phoneup1', seconds: 0.5, fps: 20 },
  phone1: { phone: 'phone1', seconds: 4, fps: 10 },
};

/** variants: { name: { pivot: [[x,y,z]...20], defs: { bone: [pivot, from, to] } } }. Returns { clips, buffer }. */
export function buildClips(CMU, variants, fps = 30, only = null) {
  const chunks = [];
  let offset = 0;
  // Stored as int16: root offset in 1/8192 m (+-4 m), quaternion components x 32767.
  const stride = 3 + BONES.length * 4;
  const push = (f32) => {
    const arr = new Int16Array(f32.length);
    for (let i = 0; i < f32.length; i++) {
      const k = i % stride < 3 ? 8192 : 32767;
      arr[i] = Math.max(-32767, Math.min(32767, Math.round(f32[i] * k)));
    }
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    chunks.push(buf);
    const at = offset;
    offset += buf.length;
    return at;
  };
  const clips = {};
  for (const [cn, spec] of Object.entries(CLIP_SPECS)) {
    if (only && !only.includes(cn)) continue;
    const c = { variants: {} };
    if (spec.phone) {
      for (const [name, b] of Object.entries(variants)) {
        const r = designedPhone(b, spec.phone, spec.fps, spec.seconds);
        c.frames = r.frames;
        c.fps = spec.fps;
        c.variants[name] = { data: push(r.data), speed: 0 };
      }
    } else if (spec.limp) {
      for (const [name, b] of Object.entries(variants)) {
        const r = designedLimp(b, spec.limp, spec.fps, spec.seconds);
        c.frames = r.frames;
        c.fps = spec.fps;
        c.variants[name] = { data: push(r.data), speed: 0 };
      }
    } else if (spec.action) {
      for (const [name, b] of Object.entries(variants)) {
        const r = designedAction(b, spec.action, spec.fps, spec.seconds);
        c.frames = r.frames;
        c.fps = spec.fps;
        c.variants[name] = { data: push(r.data), speed: 0 };
      }
    } else if (spec.seated) {
      for (const [name, b] of Object.entries(variants)) {
        // Slow motion: few frames (3 per second); the game plays them at 1 / seconds cycles per second.
        const r = designedSit(b, spec.seated, 3, spec.seconds);
        c.frames = r.frames;
        c.fps = 3;
        c.variants[name] = { data: push(r.data), speed: 0 };
      }
    } else if (spec.designed) {
      for (const [name, b] of Object.entries(variants)) {
        // Slow motion: 10 frames per second is plenty (the game blends between frames).
        const r = designedIdle(b, 10, spec.seconds);
        c.frames = r.frames;
        c.fps = 10;
        naturalize(r.data, r.frames, b, 'idle');
        c.variants[name] = { data: push(r.data), speed: 0 };
      }
    } else {
      const clip = loadClip(join(CMU, spec.file));
      const nf = clip.frames.length;
      const lp = findLoop(clip, spec.loop[0], spec.loop[1], Math.floor((spec.from ?? 0) * nf), Math.floor((spec.to ?? 1) * nf));
      for (const [name, b] of Object.entries(variants)) {
        const r = retarget(clip, lp.s, lp.p, b, fps, spec.inPlace);
        if (cn.startsWith('walk') && (b.sex === 'f' || name.startsWith('f_')) && b.style !== 'child') feminize(r.data, r.frames);
        if (cn.startsWith('walk') && b.style) styleGait(r.data, r.frames, b.style);
        naturalize(r.data, r.frames, b, cn === 'run' ? 'run' : 'walk');
        if (cn === 'walk0' && process.env.ARMLOG) console.log(`  ${name}: hips ${b.hips?.L.toFixed(3)}/${b.hips?.R.toFixed(3)} arm fix ${b.armFix?.L}/${b.armFix?.R} deg`);
        c.frames = r.frames;
        c.fps = fps;
        c.variants[name] = { data: push(r.data), speed: +r.speed.toFixed(3) };
      }
      console.log(`clip ${cn}: ${spec.file} loop ${(lp.p / clip.fps).toFixed(2)} s, err ${lp.err.toFixed(2)}`);
    }
    clips[cn] = c;
  }
  return { clips, buffer: Buffer.concat(chunks) };
}
