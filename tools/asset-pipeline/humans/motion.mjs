// CMU BVH clips -> game skeleton. Each game bone takes its direction from the
// matching source bone and its twist from the source bone's local axis, so the
// different rest poses (CMU T-pose, MakeHuman A-pose) do not matter. Loops are
// cut where the pose repeats; travel is removed and its speed recorded.

import { readFileSync } from 'node:fs';
import { v3, m3, frame, quatFromM3 } from './math.mjs';
import { BONES, BI, SRC, AXIS } from './skeleton.mjs';

/** Posture corrections per bone: [pitch about +X (negative = up / back), roll about +Z] in degrees. */
const POSTURE = {
  spineMid: [-3, 0],
  chest: [-4, 0],
  neck: [-7, 0],
  head: [-9, 0],
  'clavicle.L': [0, -7],
  'clavicle.R': [0, 7],
};

export function parseBVH(text) {
  const tok = text.split(/\s+/).filter(Boolean);
  let i = 0;
  const joints = [];
  const stack = [];
  while (tok[i] !== 'MOTION') {
    const t = tok[i++];
    if (t === 'ROOT' || t === 'JOINT') {
      joints.push({ name: tok[i++], parent: stack.length ? stack[stack.length - 1] : -1, offset: [0, 0, 0], channels: [] });
      stack.push(joints.length - 1);
    } else if (t === 'End') {
      i++;
      const parent = stack[stack.length - 1];
      joints.push({ name: joints[parent].name + '_end', parent, offset: [0, 0, 0], channels: [] });
      stack.push(joints.length - 1);
    } else if (t === 'OFFSET') {
      joints[stack[stack.length - 1]].offset = [+tok[i], +tok[i + 1], +tok[i + 2]];
      i += 3;
    } else if (t === 'CHANNELS') {
      const n = +tok[i++];
      joints[stack[stack.length - 1]].channels = tok.slice(i, i + n);
      i += n;
    } else if (t === '}') stack.pop();
  }
  i += 2;
  const nf = +tok[i++];
  i += 2;
  const ft = +tok[i++];
  const nch = joints.reduce((s, j) => s + j.channels.length, 0);
  const data = new Float32Array(nf * nch);
  for (let k = 0; k < nf * nch; k++) data[k] = +tok[i++];
  return { joints, nf, ft, nch, data };
}

/** World rotation + position of every joint at frame f. */
function fk(bvh, f) {
  const W = [];
  const Pp = [];
  let c = f * bvh.nch;
  bvh.joints.forEach((j, ji) => {
    let R = m3.I();
    let t = null;
    for (const ch of j.channels) {
      const v = bvh.data[c++];
      if (ch.endsWith('position')) {
        t = t ?? [0, 0, 0];
        t['XYZ'.indexOf(ch[0])] = v;
      } else R = m3.mul(R, m3.rot(ch[0], v));
    }
    if (j.parent < 0) {
      W[ji] = R;
      Pp[ji] = t ?? j.offset;
    } else {
      W[ji] = m3.mul(W[j.parent], R);
      Pp[ji] = v3.add(Pp[j.parent], m3.apply(W[j.parent], j.offset));
    }
  });
  return { W, P: Pp };
}

export function loadClip(path) {
  const bvh = parseBVH(readFileSync(path, 'utf8'));
  const idx = Object.fromEntries(bvh.joints.map((j, i) => [j.name, i]));
  const frames = [];
  for (let f = 0; f < bvh.nf; f++) frames.push(fk(bvh, f));
  const legLen = v3.len(bvh.joints[idx.LeftLeg].offset) + v3.len(bvh.joints[idx.LeftFoot].offset);
  return { bvh, idx, frames, fps: 1 / bvh.ft, legLen };
}

/** Pose features for loop matching: feet and hands relative to the hips, in the hips' heading frame. */
function feature(clip, f) {
  const { P, W } = clip.frames[f];
  const h = P[clip.idx.Hips];
  const fw = m3.apply(W[clip.idx.Hips], [0, 0, 1]);
  const yaw = Math.atan2(fw[0], fw[2]);
  const c = Math.cos(-yaw);
  const s = Math.sin(-yaw);
  const o = [];
  for (const n of ['LeftFoot', 'RightFoot', 'LeftHand', 'RightHand', 'Head']) {
    const d = v3.sub(P[clip.idx[n]], h);
    o.push(c * d[0] + s * d[2], d[1], -s * d[0] + c * d[2]);
  }
  return o;
}

export function findLoop(clip, minS, maxS, searchFrom = 0, searchTo = Infinity) {
  const fps = clip.fps;
  const nf = clip.frames.length;
  const feats = clip.frames.map((_, f) => feature(clip, f));
  let best = { err: Infinity, s: 0, p: 0 };
  const step = 2;
  for (let s = searchFrom; s < Math.min(nf, searchTo); s += step) {
    for (let p = Math.round(minS * fps); p <= Math.round(maxS * fps) && s + p + 2 < nf; p += 1) {
      let e = 0;
      for (let k = 0; k < feats[s].length; k++) {
        const d = feats[s][k] - feats[s + p][k];
        const dv = feats[s + 2][k] - feats[s][k] - (feats[s + p + 2][k] - feats[s + p][k]);
        e += d * d + 4 * dv * dv;
      }
      if (e < best.err) best = { err: e, s, p };
    }
  }
  return best;
}

/**
 * Retarget frames [s, s + p) of a clip to a body, resampled to `fps`.
 * Returns per frame: root offset (3) + quaternion per game bone (4 x 20), and the travel speed (m/s).
 */
export function retarget(clip, s, p, body, fps, inPlace) {
  const n = Math.max(2, Math.round((p / clip.fps) * fps));
  const I = clip.idx;
  const F = clip.frames;
  // Heading: travel direction (moving clips) or the average facing (idle).
  const h0 = F[s].P[I.Hips];
  const h1 = F[s + p].P[I.Hips];
  let yaw;
  const travel = v3.sub(h1, h0);
  if (inPlace && Math.hypot(travel[0], travel[2]) > 1) yaw = Math.atan2(travel[0], travel[2]);
  else {
    let fx = 0;
    let fz = 0;
    for (let f = s; f < s + p; f++) {
      const fw = m3.apply(F[f].W[I.Hips], [0, 0, 1]);
      fx += fw[0];
      fz += fw[2];
    }
    yaw = Math.atan2(fx, fz);
  }
  const H = m3.rot('Y', (-yaw * 180) / Math.PI);
  const tgtLeg = v3.len(v3.sub(body.pivot[BI['lowerleg.L']], body.pivot[BI['upperleg.L']])) + v3.len(v3.sub(body.pivot[BI['foot.L']], body.pivot[BI['lowerleg.L']]));
  const scale = tgtLeg / clip.legLen;
  const dur = p / clip.fps;
  const speed = inPlace ? (Math.hypot(travel[0], travel[2]) * scale) / dur : 0;
  // Rest frames of the target bones (primary = bone direction, secondary = the twist axis).
  const restB = BONES.map((b) => {
    const [, from, to] = body.defs[b];
    return frame(v3.sub(to, from), AXIS[SRC[b][2]]);
  });
  // Mean hips height over the loop (the root offset is relative to it).
  let meanY = 0;
  for (let f = s; f < s + p; f++) meanY += F[f].P[I.Hips][1];
  meanY /= p;
  const meanH = (() => {
    const a = [0, 0, 0];
    for (let f = s; f < s + p; f++) for (let k = 0; k < 3; k++) a[k] += F[f].P[I.Hips][k] / p;
    return a;
  })();
  // Start the loop at the left heel strike (left foot furthest forward), so walk and run cycles line up.
  let shift = 0;
  if (inPlace) {
    let best = -Infinity;
    for (let f = s; f < s + p; f++) {
      const d = m3.apply(H, v3.sub(F[f].P[I.LeftFoot], F[f].P[I.Hips]));
      if (d[2] > best) {
        best = d[2];
        shift = f - s;
      }
    }
  }
  const outF = new Float32Array(n * (3 + BONES.length * 4));
  for (let k = 0; k < n; k++) {
    const u = (((k / n) * p + shift) % p) / p;
    const tf = s + u * p;
    const f = Math.min(F.length - 1, Math.round(tf));
    const { W, P } = F[f];
    const o = k * (3 + BONES.length * 4);
    let chestW = m3.I();
    // Root: vertical bob and residual sway (forward progression removed).
    const hp = v3.sub(P[I.Hips], meanH);
    const prog = inPlace ? v3.scale(travel, u - 0.5) : [0, 0, 0];
    const rel = m3.apply(H, v3.sub(hp, prog));
    outF[o] = rel[0] * scale;
    outF[o + 1] = (P[I.Hips][1] - meanY) * scale;
    outF[o + 2] = rel[2] * scale;
    BONES.forEach((b, bi) => {
      const [from, to, ax] = SRC[b];
      const pf = P[I[from]];
      const pt = P[I[to]];
      const prim = m3.apply(H, v3.sub(pt, pf));
      const sec = m3.apply(H, m3.apply(W[I[from]], AXIS[ax]));
      let Wt = m3.mul(frame(prim, sec), m3.T(restB[bi]));
      // Feet keep their own rest angle (heels, sneakers) and take only the source's rotation from
      // its rest pose (the BVH rest has identity joint rotations).
      if (b.startsWith('foot.')) Wt = m3.mul(m3.mul(H, W[I[from]]), m3.T(H));
      // Shoulders ride on the chest: the capture subjects' clavicles lift and shrug with
      // every step, which reads as raised shoulders on the target body.
      if (b.startsWith('clavicle.')) Wt = chestW;
      if (b === 'chest') chestW = Wt;
      // Posture: the capture subjects stoop a little; stand taller, lift the gaze, drop the shoulders.
      const corr = POSTURE[b];
      if (corr) Wt = m3.mul(m3.mul(m3.rot('Z', corr[1]), m3.rot('X', corr[0])), Wt);
      const q = quatFromM3(Wt);
      outF.set(q, o + 3 + bi * 4);
    });
  }
  // Level the gaze: capture subjects often look down at the floor. If the head's average pitch over the
  // loop is more than 6 degrees down, lift the head (and the neck by half) by the excess.
  {
    const stride = 3 + BONES.length * 4;
    const pitchOf = (k, bi) => {
      const o = k * stride + 3 + bi * 4;
      const [x, y, z, w] = outF.slice(o, o + 4);
      // Rotate (0, 1, 0) by the quaternion.
      const uy = 1 - 2 * (x * x + z * z);
      const uz = 2 * (y * z + w * x);
      return Math.atan2(uz, uy);
    };
    let mean = 0;
    for (let k = 0; k < n; k++) mean += pitchOf(k, BI.head) / n;
    const excess = mean - (6 * Math.PI) / 180;
    if (excess > 0) {
      const fix = (bi, a) => {
        const qx = Math.sin(-a / 2), qw = Math.cos(-a / 2);
        for (let k = 0; k < n; k++) {
          const o = k * stride + 3 + bi * 4;
          const [x, y, z, w] = outF.slice(o, o + 4);
          // q' = qfix * q (rotation about world X applied after the bone's rotation).
          outF.set([qw * x + qx * w, qw * y - qx * z, qw * z + qx * y, qw * w - qx * x], o);
        }
      };
      fix(BI.head, excess);
      fix(BI.neck, excess * 0.5);
    }
  }
  return { data: outF, frames: n, speed };
}


// ------------------------------------------------------------------ designed idle
/** Rotation matrix taking unit vector a onto unit vector b (shortest arc). */
export function rotFromTo(a, b) {
  const ax = v3.cross(a, b);
  const s = v3.len(ax);
  const c = Math.max(-1, Math.min(1, v3.dot(a, b)));
  if (s < 1e-8) return m3.I();
  return rodrigues(v3.scale(ax, 1 / s), Math.atan2(s, c));
}
export function rodrigues(k, ang) {
  const c = Math.cos(ang), s = Math.sin(ang), t = 1 - c;
  const [x, y, z] = k;
  return [c + x * x * t, x * y * t - z * s, x * z * t + y * s, y * x * t + z * s, c + y * y * t, y * z * t - x * s, z * x * t - y * s, z * y * t + x * s, c + z * z * t];
}

/**
 * A relaxed standing loop designed for the game (instead of a stiff capture): weight on one leg
 * (contrapposto) shifting to the other and back, chest up, shoulders down, arms hanging with soft
 * elbows, breathing, slow glances around. Feet stay planted (two-bone IK). body: { pivot, defs }.
 * The character faces +Z, its left side is +X. Returns frames like retarget().
 */
export function designedIdle(body, fps = 30, seconds = 12) {
  const n = Math.round(fps * seconds);
  const P = (b) => body.pivot[BI[b]];
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const D = Math.PI / 180;
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const legLen = (s) => [v3.len(v3.sub(P(`lowerleg.${s}`), P(`upperleg.${s}`))), v3.len(v3.sub(P(`foot.${s}`), P(`lowerleg.${s}`)))];
  for (let k = 0; k < n; k++) {
    const t = k / fps;
    const ph = (2 * Math.PI * t) / seconds;
    // Weight shift: held stance, quick change (left = +1).
    const st = Math.tanh(3 * Math.sin(ph)) / Math.tanh(3);
    const breath = Math.sin((2 * Math.PI * t) / (seconds / 3));
    const sway = Math.sin((2 * Math.PI * t) / (seconds / 2) + 0.7);
    const W = {};
    // Pelvis: over the standing leg, its hip raised, slight turn.
    const rootOff = [0.028 * st + 0.004 * sway, -0.012 * Math.abs(st) - 0.004, 0.0];
    W.root = m3.mul(Ry(2.5 * D * st), Rz(3.0 * D * st));
    // Spine counter-curves so the shoulders stay nearly level; chest lifts on the in-breath.
    W.spineLow = m3.mul(W.root, Rz(-1.8 * D * st));
    W.spineMid = m3.mul(W.spineLow, m3.mul(Rz(-0.9 * D * st), Rx(-1.5 * D)));
    W.chest = m3.mul(W.spineMid, m3.mul(Rx((-2.5 - 1.2 * breath) * D), Rz(-0.6 * D * st)));
    // Head: level gaze with slow glances.
    const lookY = 9 * D * Math.sin(ph + 1.3) + 4 * D * Math.sin(3 * ph + 0.4);
    const lookP = -2 * D + 2 * D * Math.sin(2 * ph + 2.1);
    W.neck = m3.mul(Ry(lookY * 0.4), Rx(lookP * 0.5 - 4 * D));
    W.head = m3.mul(Ry(lookY), Rx(lookP));
    // Arms: hang under gravity, slightly away from the hips, soft elbows, palms facing the thighs.
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const swing = 1.2 * D * breath + 1.5 * D * st * side;
      W[`clavicle.${s}`] = m3.mul(W.chest, Rz(-side * 6 * D));
      const ua = v3.norm([side * 0.13, -1, 0.03 + Math.sin(swing) * 0.2]);
      const la = v3.norm([side * 0.07, -0.94, 0.3]);
      const wr = v3.norm([side * 0.02, -0.96, 0.27]);
      W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
      W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
      W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), wr);
    }
    // Legs: two-bone IK to planted feet; the free leg's knee bends and its foot turns out.
    const rootP = v3.add(P('root'), rootOff);
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const load = Math.max(0, st * side); // 1 = this leg carries the weight
      const free = 1 - load;
      const hip = v3.add(rootP, m3.apply(W.root, v3.sub(P(`upperleg.${s}`), P('root'))));
      const ankle0 = P(`foot.${s}`);
      const ankle = v3.add(ankle0, [side * 0.03 * free, 0.006 * free, 0.06 * free]);
      const [l1, l2] = legLen(s);
      const d = Math.min(v3.len(v3.sub(ankle, hip)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(ankle, hip));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      let bend = v3.sub([side * 0.15, 0, 1], v3.scale(dir, v3.dot([side * 0.15, 0, 1], dir)));
      bend = v3.norm(bend);
      const knee = v3.add(hip, v3.add(v3.scale(dir, a), v3.scale(bend, h)));
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), v3.norm(v3.sub(knee, hip)));
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), v3.norm(v3.sub(ankle, knee)));
      W[`foot.${s}`] = Ry(side * (6 + 8 * free) * D);
    }
    const o = k * stride;
    out[o] = rootOff[0];
    out[o + 1] = rootOff[1];
    out[o + 2] = rootOff[2];
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames: n, speed: 0 };
}

/**
 * Seated loops for vehicle occupants. The pelvis sits at y = SEAT_Y (model units, feet rest
 * at 0), so the game places a rider at seatHeight - SEAT_Y * scale.
 *   drive - hands on the wheel, feet on the pedals, small steering corrections
 *   sit   - passenger: hands on the thighs, slow glances out of the window
 */
export const SEAT_Y = 0.5;
export function designedSit(body, mode, fps = 30, seconds = 8) {
  const n = Math.round(fps * seconds);
  const P = (b) => body.pivot[BI[b]];
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const D = Math.PI / 180;
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const drive = mode === 'drive';
  // Astride a two-wheeler: upright, leaning a little forward, hands on the bars, feet down.
  const ride = mode === 'ride';
  for (let k = 0; k < n; k++) {
    const t = k / fps;
    const ph = (2 * Math.PI * t) / seconds;
    const breath = Math.sin((2 * Math.PI * t) / (seconds / 2));
    const steer = drive ? 3 * D * Math.sin(ph) + 1.5 * D * Math.sin(3 * ph + 1) : 0;
    const W = {};
    const rootOff = [0, SEAT_Y - P('root')[1], 0.02];
    // Reclined against the seat back; the spine curves forward again and the head comes level.
    W.root = Rx((ride ? 10 : -14) * D);
    W.spineLow = m3.mul(W.root, Rx(3 * D));
    W.spineMid = m3.mul(W.spineLow, Rx(2 * D));
    W.chest = m3.mul(W.spineMid, Rx((2 - 1.0 * breath) * D));
    const lookY = drive ? 4 * D * Math.sin(ph * 2 + 0.5) : 22 * D * Math.sin(ph + 1.1) + 8 * D * Math.sin(3 * ph);
    W.neck = m3.mul(Ry(lookY * 0.4), Rx((ride ? -6 : 5) * D));
    W.head = m3.mul(Ry(lookY), Rx((ride ? -8 : 4) * D));
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      W[`clavicle.${s}`] = m3.mul(W.chest, Rz(-side * (drive ? 2 : 6) * D));
      let ua, la, wr;
      if (ride) {
        // Hands on handlebar grips ~0.3 m apart each side, ahead of and below the shoulders.
        ua = v3.norm([side * 0.22, -0.6, 0.76]);
        la = v3.norm([side * 0.04 + steer, -0.25, 0.97]);
        wr = v3.norm([side * 0.02, -0.3, 0.95]);
      } else if (drive) {
        // Hands at ten to two on a wheel ~0.45 m ahead of the chest; steering turns the forearms.
        ua = v3.norm([side * 0.12, -0.62, 0.78]);
        la = v3.norm([-side * 0.32 + steer, 0.22, 0.92]);
        wr = v3.norm([-side * 0.3 + steer, 0.3, 0.9]);
      } else {
        ua = v3.norm([side * 0.1, -0.9, 0.42]);
        la = v3.norm([-side * 0.05, -0.38, 0.92]);
        wr = v3.norm([-side * 0.02, -0.55, 0.83]);
      }
      W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
      W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
      W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), wr);
      // Thighs along the seat cushion, shins down to the floor (driver: forward to the pedals).
      const th = ride ? v3.norm([side * 0.12, -0.62, 0.78]) : v3.norm([side * (drive ? 0.1 : 0.14), 0.1, 1]);
      const sh = ride ? v3.norm([side * 0.03, -0.97, -0.12]) : drive ? v3.norm([side * 0.03, -0.72, 0.69]) : v3.norm([side * 0.06, -0.94, 0.3]);
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), th);
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), sh);
      W[`foot.${s}`] = m3.mul(Ry(side * 8 * D), Rx((drive ? -28 : ride ? 0 : -8) * D));
    }
    const o = k * stride;
    out[o] = rootOff[0];
    out[o + 1] = rootOff[1];
    out[o + 2] = rootOff[2];
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames: n, speed: 0 };
}


/**
 * Standing action loops for the protagonist's fighting moves.
 *   aim   - two-handed pistol stance: right arm straight out at shoulder height, left hand
 *           cupping it, feet staggered, knees soft, a slow breathing sway
 *   punch - boxing guard (fists by the jaw) and a right straight that snaps out and back
 */
export function designedAction(body, mode, fps = 20, seconds = 1) {
  const n = Math.max(2, Math.round(fps * seconds));
  const P = (b) => body.pivot[BI[b]];
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const D = Math.PI / 180;
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const legLen = (s) => [v3.len(v3.sub(P(`lowerleg.${s}`), P(`upperleg.${s}`))), v3.len(v3.sub(P(`foot.${s}`), P(`lowerleg.${s}`)))];
  const aim = mode === 'aim';
  for (let k = 0; k < n; k++) {
    const t = k / fps;
    const ph = (2 * Math.PI * t) / seconds;
    const breath = Math.sin(ph);
    // Punch: guard until 0.2 of the cycle, out by 0.38, held to 0.5, back by 0.75.
    const u = (t / seconds) % 1;
    const sm = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
    const jab = aim ? 0 : sm(0.2, 0.38, u) * (1 - sm(0.5, 0.75, u));
    const W = {};
    const rootOff = [0, -0.035, 0];
    // Bladed stance: hips turned a little right, chest square to the target (punch: shoulder drives).
    W.root = Ry((aim ? -12 : -18 + 14 * jab) * D);
    W.spineLow = m3.mul(W.root, Ry((aim ? 4 : 5 + 4 * jab) * D));
    W.spineMid = m3.mul(W.spineLow, m3.mul(Ry((aim ? 4 : 4 + 4 * jab) * D), Rx((aim ? -2 : 4) * D)));
    W.chest = m3.mul(W.spineMid, m3.mul(Ry(4 * D), Rx((aim ? -3 - 0.8 * breath : 6) * D)));
    W.neck = m3.mul(Ry((aim ? 6 : 8) * D), Rx((aim ? -2 : 6) * D));
    W.head = m3.mul(Ry((aim ? 10 : 6) * D), Rx((aim ? 4 : 0) * D));
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      W[`clavicle.${s}`] = m3.mul(W.chest, Rz(-side * 4 * D));
      let ua, la, wr;
      if (aim) {
        if (side < 0) {
          // Gun arm: straight out, a breath of sway.
          ua = v3.norm([0.12, 0.02 + 0.01 * breath, 1]);
          la = v3.norm([0.1, 0.02 + 0.01 * breath, 1]);
          wr = v3.norm([0.08, 0.05, 1]);
        } else {
          // Support arm across to the grip.
          ua = v3.norm([-0.45, -0.22, 0.86]);
          la = v3.norm([-0.62, 0.12, 0.78]);
          wr = v3.norm([-0.5, 0.05, 0.86]);
        }
      } else {
        // Guard: elbows down, forearms up, fists at the jaw; the right straight extends from it.
        const g = [v3.norm([side * 0.2, -0.75, 0.62]), v3.norm([-side * 0.18, 0.86, 0.48]), v3.norm([-side * 0.1, 0.7, 0.7])];
        const hit = [v3.norm([0.06, 0.05, 1]), v3.norm([0.05, 0.06, 1]), v3.norm([0.04, 0.0, 1])];
        const w = side < 0 ? jab : 0;
        [ua, la, wr] = g.map((d, i) => v3.norm(v3.add(v3.scale(d, 1 - w), v3.scale(hit[i], w))));
      }
      W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
      W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
      W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), wr);
    }
    // Feet staggered (left forward), knees soft: two-bone IK as in the idle.
    const rootP = v3.add(P('root'), rootOff);
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const hip = v3.add(rootP, m3.apply(W.root, v3.sub(P(`upperleg.${s}`), P('root'))));
      const ankle = v3.add(P(`foot.${s}`), [side * 0.06, 0, side > 0 ? 0.14 : -0.12]);
      const [l1, l2] = legLen(s);
      const d = Math.min(v3.len(v3.sub(ankle, hip)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(ankle, hip));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const bend = v3.norm(v3.sub([side * 0.15, 0, 1], v3.scale(dir, v3.dot([side * 0.15, 0, 1], dir))));
      const knee = v3.add(hip, v3.add(v3.scale(dir, a), v3.scale(bend, h)));
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), v3.norm(v3.sub(knee, hip)));
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), v3.norm(v3.sub(ankle, knee)));
      W[`foot.${s}`] = Ry(side * (side > 0 ? 4 : 28) * D);
    }
    const o = k * stride;
    out[o] = rootOff[0];
    out[o + 1] = rootOff[1];
    out[o + 2] = rootOff[2];
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames: n, speed: 0 };
}

/** Spherical interpolation of unit quaternions (x, y, z, w). */
function qslerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  d = Math.min(1, Math.abs(d));
  if (d > 0.9995) {
    const q = a.map((x, i) => x + (s * b[i] - x) * t);
    const l = Math.hypot(...q) || 1;
    return q.map((x) => x / l);
  }
  const th = Math.acos(d), k0 = Math.sin((1 - t) * th) / Math.sin(th), k1 = (s * Math.sin(t * th)) / Math.sin(th);
  return a.map((x, i) => x * k0 + b[i] * k1);
}

/**
 * Filming with a phone (the bystanders who film instead of helping), as people do it: the phone
 * upright 25-30 cm in front of the face and a little under the eyes, the elbows bent and kept in
 * at the sides, the head tipped down to the screen, feet planted square.
 *   phone, phone1      held (both hands / the right hand alone), looping: the phone drifts a few
 *                      centimetres as it follows the scene, the chest turning with it
 *   phoneup, phoneup1  raising it from the arms hanging as in the idle (0.5 s; the game plays it
 *                      backwards to lower the phone). Its last frame is the hold's first.
 * The arm is placed by two-bone IK to a grip on the phone; hands and forearms get their roll
 * from a full frame (fingers and thumb direction), not the shortest arc, so the palms face the
 * phone. The character faces +Z, its left side is +X.
 */
export function designedPhone(body, mode, fps = 10, seconds = 4) {
  const one = mode.endsWith('1');
  const up = mode.startsWith('phoneup');
  const n = up ? Math.round(fps * seconds) + 1 : Math.max(2, Math.round(fps * seconds));
  const P = (b) => body.pivot[BI[b]];
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const D = Math.PI / 180;
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const legLen = (s) => [v3.len(v3.sub(P(`lowerleg.${s}`), P(`upperleg.${s}`))), v3.len(v3.sub(P(`foot.${s}`), P(`lowerleg.${s}`)))];
  // Rotation taking the rest frame (r1 primary, r2 hint) onto the target frame (t1, t2).
  const rotMap = (r1, r2, t1, t2) => m3.mul(frame(t1, t2), m3.T(frame(r1, r2)));
  // Thumb side of the hand at rest (the hands hang, palms to the thighs, thumbs forward).
  const restThumb = (side) => v3.norm([-side * 0.45, 0.15, 0.88]);

  const legs = (W, rootP) => {
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const hip = v3.add(rootP, m3.apply(W.root, v3.sub(P(`upperleg.${s}`), P('root'))));
      const ankle = v3.add(P(`foot.${s}`), [side * 0.015, 0.003, 0.03]);
      const [l1, l2] = legLen(s);
      const d = Math.min(v3.len(v3.sub(ankle, hip)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(ankle, hip));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const bend = v3.norm(v3.sub([side * 0.15, 0, 1], v3.scale(dir, v3.dot([side * 0.15, 0, 1], dir))));
      const knee = v3.add(hip, v3.add(v3.scale(dir, a), v3.scale(bend, h)));
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), v3.norm(v3.sub(knee, hip)));
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), v3.norm(v3.sub(ankle, knee)));
      W[`foot.${s}`] = Ry(side * 10 * D);
    }
  };
  // The idle's arms and head (its pose at t = 0), the start of the raise.
  const idleArm = (W, s, side) => {
    W[`clavicle.${s}`] = m3.mul(W.chest, Rz(-side * 6 * D));
    W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), v3.norm([side * 0.13, -1, 0.03]));
    W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), v3.norm([side * 0.07, -0.94, 0.3]));
    W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), v3.norm([side * 0.02, -0.96, 0.27]));
  };
  const idlePose = () => {
    const W = {};
    const rootOff = [0, -0.004, 0];
    W.root = m3.I();
    W.spineLow = m3.I();
    W.spineMid = Rx(-1.5 * D);
    W.chest = m3.mul(W.spineMid, Rx(-2.5 * D));
    W.neck = Rx(-5 * D);
    W.head = Rx(-2 * D);
    idleArm(W, 'L', 1);
    idleArm(W, 'R', -1);
    legs(W, v3.add(P('root'), rootOff));
    return { W, rootOff };
  };
  /** The hold at drift phase ph (radians; 0 = the raise's end). */
  const phonePose = (ph) => {
    const W = {};
    const rootOff = [0, -0.006, 0];
    // Following the scene: the chest turns a few degrees and back, the phone drifts with it.
    const yaw = 4 * D * Math.sin(ph) + 1.5 * D * Math.sin(2 * ph);
    const breath = Math.sin(3 * ph);
    W.root = Ry(yaw * 0.25);
    W.spineLow = m3.mul(W.root, Ry(yaw * 0.25));
    W.spineMid = m3.mul(W.spineLow, m3.mul(Ry(yaw * 0.25), Rx(-1.5 * D)));
    W.chest = m3.mul(W.spineMid, m3.mul(Ry(yaw * 0.25), Rx((-3 - 0.6 * breath) * D)));
    // Head tipped down to the screen (level gaze is about -5 / -2 here).
    W.neck = m3.mul(Ry(yaw * 0.6), Rx(3 * D));
    W.head = m3.mul(Ry(yaw), Rx((11 + 1.5 * Math.sin(2 * ph + 0.5) - 1.5 * Math.sin(0.5)) * D));
    // Joint positions down the chain (forward kinematics of the pivots).
    const rootP = v3.add(P('root'), rootOff);
    const pos = { root: rootP };
    const chain = [['spineLow', 'root'], ['spineMid', 'spineLow'], ['chest', 'spineMid'], ['neck', 'chest'], ['head', 'neck']];
    for (const s of ['L', 'R']) chain.push([`clavicle.${s}`, 'chest'], [`upperarm.${s}`, `clavicle.${s}`]);
    for (const s of ['L', 'R']) W[`clavicle.${s}`] = m3.mul(W.chest, Rz((s === 'L' ? -1 : 1) * 3 * D));
    for (const [b, p] of chain) pos[b] = v3.add(pos[p], m3.apply(W[p], v3.sub(P(b), P(p))));
    const eye = v3.add(pos.head, m3.apply(W.head, [0, 0.077, 0.095]));
    // The phone: 24 cm out from the eyes and 11 cm under them, turned with the chest, drifting.
    const Y = Ry(yaw);
    const off = [one ? -0.035 : 0, -0.11 + 0.008 * Math.sin(2 * ph), 0.24 + 0.01 * Math.sin(ph)];
    const phone = v3.add(eye, m3.apply(Y, v3.add(off, [0.012 * Math.sin(ph), 0, 0])));
    const arm = (s, side, grip, fingers, thumbHint) => {
      const f = v3.norm(m3.apply(Y, fingers));
      let t = m3.apply(Y, thumbHint);
      t = v3.norm(v3.sub(t, v3.scale(f, v3.dot(t, f))));
      // Palm: cross(fingers, thumb) for the left hand, the opposite for the right (mirror).
      const palm = v3.scale(v3.norm(v3.cross(f, t)), side);
      // The wrist joint sits behind the grip point: back along the fingers, off the palm.
      const T = v3.sub(v3.sub(grip, v3.scale(f, 0.07)), v3.scale(palm, 0.02));
      const S = pos[`upperarm.${s}`];
      const l1 = v3.len(v3.sub(P(`lowerarm.${s}`), P(`upperarm.${s}`)));
      const l2 = v3.len(v3.sub(P(`wrist.${s}`), P(`lowerarm.${s}`)));
      const d = Math.min(v3.len(v3.sub(T, S)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(T, S));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      // Elbows down and in at the sides, a touch behind the shoulder line.
      const pole = [side * 0.4, -1, -0.5];
      const bend = v3.norm(v3.sub(pole, v3.scale(dir, v3.dot(pole, dir))));
      const E = v3.add(S, v3.add(v3.scale(dir, a), v3.scale(bend, h)));
      const ua = v3.norm(v3.sub(E, S)), la = v3.norm(v3.sub(T, E));
      // Upper arm: the elbow hinges forward at rest, towards the forearm here.
      W[`upperarm.${s}`] = rotMap(restDir(`upperarm.${s}`), [0, 0, 1], ua, la);
      // Forearm and hand roll together (the thumb side).
      W[`lowerarm.${s}`] = rotMap(restDir(`lowerarm.${s}`), restThumb(side), la, t);
      W[`wrist.${s}`] = rotMap(restDir(`wrist.${s}`), restThumb(side), f, t);
    };
    if (one) {
      // Right hand alone: the phone stands in the palm, fingers up its back, thumb on the side.
      arm('R', -1, phone, [0.12, 0.92, 0.3], [-1, 0, -0.25]);
      W['clavicle.L'] = m3.mul(W.chest, Rz(-6 * D));
      W['upperarm.L'] = rotFromTo(restDir('upperarm.L'), v3.norm([0.13, -1, 0.05]));
      W['lowerarm.L'] = rotFromTo(restDir('lowerarm.L'), v3.norm([0.07, -0.94, 0.3]));
      W['wrist.L'] = rotFromTo(restDir('wrist.L'), v3.norm([0.02, -0.96, 0.27]));
    } else {
      // Both hands at the phone's long sides, lower half, palms facing in, thumbs to the screen.
      for (const [s, side] of [['L', 1], ['R', -1]]) {
        const grip = v3.add(phone, m3.apply(Y, [side * 0.043, -0.03, 0.004]));
        arm(s, side, grip, [-side * 0.22, 0.86, 0.42], [0, 0.35, -1]);
      }
    }
    legs(W, rootP);
    return { W, rootOff };
  };

  const ease = (x) => x * x * (3 - 2 * x);
  for (let k = 0; k < n; k++) {
    const o = k * stride;
    if (up) {
      const p = ease(k / (n - 1));
      const a = idlePose(), b = phonePose(0);
      for (let i = 0; i < 3; i++) out[o + i] = a.rootOff[i] + (b.rootOff[i] - a.rootOff[i]) * p;
      // The forearms come up a little ahead of the upper arms (the hand leads).
      BONES.forEach((bn, bi) => {
        const lead = /lowerarm|wrist/.test(bn) ? Math.min(1, p * 1.15) : p;
        out.set(qslerp(quatFromM3(a.W[bn]), quatFromM3(b.W[bn]), lead), o + 3 + bi * 4);
      });
    } else {
      const { W, rootOff } = phonePose((2 * Math.PI * k) / n);
      out[o] = rootOff[0];
      out[o + 1] = rootOff[1];
      out[o + 2] = rootOff[2];
      BONES.forEach((bn, bi) => out.set(quatFromM3(W[bn]), o + 3 + bi * 4));
    }
  }
  return { data: out, frames: n, speed: 0 };
}

/**
 * Limp bodies for the game's physics: no muscle tone, the limbs go where the throw takes them.
 *   flail  - airborne after a car or a blast: arms flung up and windmilling, legs kicking loose,
 *            the head lagging behind the body. The game tumbles the whole model over it.
 *   sprawl - four held poses for a body lying where it landed: 0-1 on the back (face up), 2-3
 *            on the front (face down). The game lays the model flat by pitching it -90 / +90
 *            degrees, so the limbs stay near the body's frontal plane (which becomes the floor):
 *            on the back nothing goes more than a little behind it (-z), face down nothing more
 *            than a little in front (+z); limbs only lift off the floor on the side that faces up.
 */
export function designedLimp(body, mode, fps = 10, seconds = 1.2) {
  const sprawl = mode === 'sprawl';
  const n = sprawl ? 4 : Math.max(2, Math.round(fps * seconds));
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const D = Math.PI / 180;
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const N = (x, y, z) => v3.norm([x, y, z]);
  // Floor-plane poses: [upperarm, lowerarm, upperleg, lowerleg] per side (L = +x), z as seen
  // lying on the back; face down mirrors z (and the floor side stays the floor side).
  const POSES = [
    {
      // On the back: left arm flung up beside the head, right arm out low, right knee up and
      // fallen out a little, head turned to the left.
      L: [N(0.74, 0.62, -0.08), N(0.42, 0.9, -0.06), N(0.26, -0.96, -0.05), N(0.3, -0.95, -0.03)],
      R: [N(-0.58, -0.8, -0.1), N(-0.32, -0.94, -0.08), N(-0.2, -0.9, 0.38), N(-0.08, -0.86, -0.42)],
      head: [55, 8], twist: 6, bend: 5, feet: 55,
    },
    {
      // On the back: both arms out at the sides, forearms up, legs apart, the left knee rolled out.
      L: [N(0.96, 0.18, -0.1), N(0.55, 0.82, -0.08), N(0.46, -0.87, 0.06), N(0.06, -0.99, -0.1)],
      R: [N(-0.95, 0.06, -0.1), N(-0.82, -0.55, -0.08), N(-0.2, -0.98, -0.04), N(-0.18, -0.98, -0.03)],
      head: [-48, -6], twist: -8, bend: -9, feet: 45,
    },
    {
      // Face down: right arm up by the head, left arm down by the side palm up, left knee drawn
      // up and out along the floor, head turned onto the right cheek.
      L: [N(0.34, -0.93, 0.12), N(0.2, -0.97, 0.12), N(0.58, -0.81, 0.04), N(-0.12, -0.99, 0.05)],
      R: [N(-0.72, 0.68, 0.1), N(-0.24, 0.97, 0.08), N(-0.12, -0.99, 0.03), N(-0.1, -0.99, 0.04)],
      head: [-50, 12], twist: -5, bend: -7, feet: -15,
    },
    {
      // Face down: both arms down along the sides, palms up, legs straight and a little apart,
      // toes turned in, head turned onto the left cheek.
      L: [N(0.3, -0.94, 0.14), N(0.16, -0.97, 0.14), N(0.15, -0.99, 0.03), N(0.1, -0.99, 0.05)],
      R: [N(-0.28, -0.95, 0.14), N(-0.2, -0.97, 0.13), N(-0.2, -0.98, 0.03), N(-0.06, -0.99, 0.05)],
      head: [50, -10], twist: 4, bend: 6, feet: -20,
    },
  ];
  for (let k = 0; k < n; k++) {
    const W = {};
    if (sprawl) {
      const p = POSES[k];
      const prone = k >= 2;
      W.root = m3.mul(Ry(p.twist * 0.5 * D), Rz(p.bend * 0.5 * D));
      W.spineLow = m3.mul(W.root, Rz(p.bend * 0.3 * D));
      W.spineMid = m3.mul(W.spineLow, m3.mul(Ry(p.twist * 0.5 * D), Rz(p.bend * 0.4 * D)));
      W.chest = m3.mul(W.spineMid, Rz(p.bend * 0.3 * D));
      // The head rolls onto a cheek (face down it has to: the nose would be in the floor).
      W.neck = m3.mul(W.chest, m3.mul(Ry(p.head[0] * 0.5 * D), Rx((prone ? 0 : 6) * D)));
      W.head = m3.mul(W.chest, m3.mul(Ry(p.head[0] * D), Rz(p.head[1] * D)));
      for (const [s, side] of [['L', 1], ['R', -1]]) {
        const [ua, la, th, sh] = p[s];
        const up = ua[1] > 0.3;
        W[`clavicle.${s}`] = m3.mul(W.chest, Rz(side * (up ? 14 : -4) * D));
        W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
        W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
        // Wrists dead: the hand carries on along the forearm and drops toward the floor.
        W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), v3.norm(v3.add(la, [0, 0, prone ? 0.25 : -0.25])));
        W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), th);
        W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), sh);
        // Feet follow the shins and flop: out to the side on the back, toes pointed (and turned
        // in) face down, where a foot at a right angle would stand on its toes.
        W[`foot.${s}`] = m3.mul(W[`lowerleg.${s}`], m3.mul(Ry(side * p.feet * D), Rx((prone ? 68 : 22) * D)));
      }
    } else {
      const t = k / fps;
      const ph = (2 * Math.PI * t) / seconds;
      // Back arched by the throw, head snapping behind it.
      W.root = Rx(-6 * D + 4 * D * Math.sin(ph));
      W.spineLow = m3.mul(W.root, Rx(-4 * D + 3 * D * Math.sin(ph + 0.6)));
      W.spineMid = m3.mul(W.spineLow, m3.mul(Rx(-5 * D + 4 * D * Math.sin(ph + 1.1)), Rz(5 * D * Math.sin(ph))));
      W.chest = m3.mul(W.spineMid, m3.mul(Rx(-4 * D + 3 * D * Math.sin(ph + 1.5)), Ry(6 * D * Math.sin(ph + 0.4))));
      W.neck = m3.mul(W.chest, Rx(-12 * D + 8 * D * Math.sin(ph + 2.0)));
      W.head = m3.mul(W.neck, m3.mul(Rx(-14 * D + 10 * D * Math.sin(ph + 2.4)), Ry(16 * D * Math.sin(ph + 0.9))));
      for (const [s, side] of [['L', 1], ['R', -1]]) {
        // Arms windmill out of phase; elbows trail the upper arms.
        const f = ph + (side > 0 ? 0 : Math.PI * 0.8);
        const ua = N(side * (0.62 + 0.25 * Math.cos(f)), 0.3 + 0.6 * Math.sin(f), 0.35 * Math.cos(f + 1.2));
        const la = v3.norm(v3.add(ua, [side * 0.1, 0.35 * Math.sin(f - 0.7), 0.4 * Math.cos(f + 0.4)]));
        W[`clavicle.${s}`] = m3.mul(W.chest, Rz(side * (8 + 6 * Math.sin(f)) * D));
        W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
        W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
        W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), v3.norm(v3.add(la, [0, -0.35, 0.1])));
        // Legs kick loose: thighs swing, knees fold and open behind them.
        const g = ph + (side > 0 ? Math.PI : 0);
        const th = N(side * (0.2 + 0.08 * Math.sin(g)), -0.85, 0.6 * Math.sin(g) + 0.25);
        const sh = N(side * 0.12, -0.75, -0.7 + 0.45 * Math.sin(g + 1.1));
        W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), th);
        W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), sh);
        W[`foot.${s}`] = m3.mul(W[`lowerleg.${s}`], m3.mul(Ry(side * 15 * D), Rx(40 * D)));
      }
    }
    const o = k * stride;
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames: n, speed: 0 };
}
