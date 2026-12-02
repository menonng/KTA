// Animation clips for every people variant: CMU walks (several subjects, so
// the crowd does not march in step), a CMU run and the designed standing loop.
// Output goes to its own file (people_anim.bin) so motion can be rebuilt in
// seconds without touching meshes or textures (people/build_motion.mjs).

import { join } from 'node:path';
import { loadClip, findLoop, retarget, designedIdle } from '../humans/motion.mjs';
import { BI, BONES } from '../humans/skeleton.mjs';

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

export const CLIP_SPECS = {
  walk0: { file: '035/35_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk1: { file: '007/07_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk2: { file: '008/08_01.bvh', loop: [0.9, 1.3], inPlace: true },
  walk3: { file: '002/02_01.bvh', loop: [0.9, 1.3], inPlace: true },
  // A real run (3.7 m/s, about 13 km/h), not a jog: played near its own pace it keeps a long stride.
  run: { file: '035/35_22.bvh', loop: [0.6, 0.85], inPlace: true },
  idle: { designed: true, seconds: 12 },
};

/** variants: { name: { pivot: [[x,y,z]...20], defs: { bone: [pivot, from, to] } } }. Returns { clips, buffer }. */
export function buildClips(CMU, variants, fps = 30) {
  const chunks = [];
  let offset = 0;
  const push = (arr) => {
    const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    chunks.push(buf);
    const at = offset;
    offset += buf.length;
    return at;
  };
  const clips = {};
  for (const [cn, spec] of Object.entries(CLIP_SPECS)) {
    const c = { variants: {} };
    if (spec.designed) {
      for (const [name, b] of Object.entries(variants)) {
        const r = designedIdle(b, fps, spec.seconds);
        c.frames = r.frames;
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
        c.frames = r.frames;
        c.variants[name] = { data: push(r.data), speed: +r.speed.toFixed(3) };
      }
      console.log(`clip ${cn}: ${spec.file} loop ${(lp.p / clip.fps).toFixed(2)} s, err ${lp.err.toFixed(2)}`);
    }
    clips[cn] = c;
  }
  return { clips, buffer: Buffer.concat(chunks) };
}
