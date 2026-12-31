// Walks and runs made from the joint curves of gait analysis instead of a capture.
//
// The captures these replace slid their planted feet (the ankle moved at anything from 0 to twice
// the walking speed during stance), stood on bent knees and, retargeted to bodies of other sizes,
// fell out of step with one another when blended. Here every body gets its own cycle:
//
//   legs   thigh, knee and foot angles over the cycle (the usual normal curves of clinical gait
//          analysis for walking, and of running at about 2.4, 3.4 and 6.4 m/s), laid over
//          the body's own leg lengths. In stance the foot rolls without slipping over its own sole
//          (heel, flat, ball, toe tip), so the ground never slides under it; the swing leg follows
//          the curves and is brought to where the foot left the ground and will meet it.
//   hips   as high as the leg that carries them makes them (walks), or on the leg spring and in
//          flight (runs); they turn, drop on the swinging side and shift over the standing foot.
//   trunk  the chest turns against the hips, the head stays level and looks ahead.
//   arms   swing against the legs from the shoulder, elbows bending more as they come forward.
//
// Every clip starts at the left heel strike, so any two of them blend in step.

import { v3, m3, quatFromM3 } from '../humans/math.mjs';
import { BI, BONES } from '../humans/skeleton.mjs';
import { rotFromTo } from '../humans/motion.mjs';

const D = Math.PI / 180, TAU = 2 * Math.PI;

/** Smooth periodic curve through [percent, degrees] knots (monotone cubic: no overshoot). */
function curve(knots) {
  const n = knots.length, x = knots.map((k) => k[0] / 100), y = knots.map((k) => k[1] * D);
  const X = (i) => x[((i % n) + n) % n] + Math.floor(i / n), Y = (i) => y[((i % n) + n) % n];
  const s = (i) => (Y(i + 1) - Y(i)) / (X(i + 1) - X(i));
  const m = x.map((_, i) => {
    const a = s(i - 1), b = s(i);
    if (a * b <= 0) return 0;
    const h0 = X(i) - X(i - 1), h1 = X(i + 1) - X(i), w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
    return (w0 + w1) / (w0 / a + w1 / b);
  });
  return (p) => {
    p -= Math.floor(p);
    let i = n - 1;
    if (p >= x[0]) while (x[i] > p) i--;
    else (i = -1);
    const h = X(i + 1) - X(i), t = (p - X(i)) / h, M = (j) => m[((j % n) + n) % n];
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y(i) + (t3 - 2 * t2 + t) * h * M(i) + (-2 * t3 + 3 * t2) * Y(i + 1) + (t3 - t2) * h * M(i + 1);
  };
}

// Thigh from the vertical (+ forward), knee bend, foot from flat (+ toes up); % of the stride.
const LEGS = {
  walk: {
    duty: 0.61,
    thigh: [[0, 23], [6, 23], [12, 20], [20, 13], [30, 3], [40, -7], [50, -16], [54, -17], [60, -11], [66, 1], [74, 15], [82, 24], [88, 27], [94, 25]],
    knee: [[0, 4], [5, 10], [12, 18], [18, 17], [28, 10], [38, 5], [44, 6], [50, 13], [56, 26], [62, 42], [68, 57], [73, 62], [79, 55], [86, 34], [92, 13], [97, 3]],
    foot: [[0, 22], [4, 13], [8, 4], [12, 0], [32, 0], [40, -2], [45, -8], [50, -18], [56, -37], [61, -55], [66, -67], [72, -62], [79, -34], [86, -4], [92, 14], [97, 22]],
  },
  jog: {
    duty: 0.39,
    thigh: [[0, 26], [7, 25], [15, 15], [24, 1], [32, -12], [39, -19], [44, -18], [52, -5], [62, 13], [72, 27], [80, 33], [88, 33], [94, 30]],
    knee: [[0, 14], [7, 30], [15, 40], [23, 36], [32, 24], [39, 18], [46, 32], [54, 58], [62, 78], [69, 82], [77, 71], [86, 42], [93, 19], [97, 13]],
    foot: [[0, 12], [5, 2], [8, 0], [17, 0], [22, -7], [30, -30], [39, -57], [45, -74], [54, -88], [62, -88], [72, -65], [82, -32], [91, 0], [97, 12]],
  },
  run: {
    duty: 0.34,
    thigh: [[0, 31], [6, 30], [13, 20], [20, 5], [28, -13], [34, -23], [39, -24], [47, -13], [57, 10], [68, 32], [77, 42], [85, 43], [93, 37]],
    knee: [[0, 15], [6, 32], [13, 43], [20, 38], [28, 25], [34, 17], [41, 28], [50, 62], [59, 91], [66, 98], [74, 88], [83, 57], [91, 24], [96, 13]],
    foot: [[0, 8], [4, 1], [7, 0], [14, 0], [19, -8], [27, -34], [34, -62], [41, -86], [50, -106], [58, -110], [68, -88], [79, -48], [90, -6], [96, 8]],
  },
  sprint: {
    duty: 0.24,
    thigh: [[0, 29], [5, 26], [11, 14], [17, -5], [23, -23], [27, -31], [32, -32], [41, -15], [51, 17], [61, 48], [69, 63], [76, 63], [85, 48], [93, 35]],
    knee: [[0, 22], [5, 35], [11, 41], [17, 34], [23, 22], [27, 20], [33, 38], [41, 80], [50, 115], [58, 124], [66, 114], [75, 86], [84, 54], [92, 30]],
    foot: [[0, 0], [3, -3], [8, -4], [13, -14], [20, -44], [25, -70], [31, -92], [41, -112], [51, -114], [61, -90], [73, -36], [82, -6], [92, 5]],
  },
};
for (const l of Object.values(LEGS)) for (const k of ['thigh', 'knee', 'foot']) l[k] = curve(l[k]);

/**
 * The clips. `T` one stride (s), `stride` its length for a leg of 0.8 m, `bob` how the run's hips
 * rise (m), `lean` of the trunk, `yaw`/`list` of the pelvis, `chest` turning against it, `shift`
 * sideways (m), `track` half the width between the feet (m), `out` toes, `arm` [mean, swing],
 * `elbow` [least, more when forward]. Angles in degrees.
 */
export const GAITS = {
  // Someone with nowhere to be in a hurry; the everyday walk; a brisk one; hands held quiet.
  walk0: { legs: 'walk', T: 1.1, stride: 1.4, lean: 2, yaw: 5, list: 2.6, chest: 5, shift: 0.013, track: 0.045, out: 7, arm: [-4, 18], elbow: [11, 13] },
  walk1: { legs: 'walk', T: 1.2, stride: 1.32, lean: 0.5, yaw: 4.5, list: 3, chest: 5.5, shift: 0.016, track: 0.05, out: 10, arm: [-5, 16], elbow: [9, 14], soft: 2 },
  walk2: { legs: 'walk', T: 1.0, stride: 1.56, lean: 3.5, yaw: 6, list: 2.4, chest: 6, shift: 0.011, track: 0.04, out: 6, arm: [-5, 22], elbow: [13, 14] },
  walk3: { legs: 'walk', T: 1.07, stride: 1.3, lean: 3, yaw: 5, list: 2.4, chest: 4, shift: 0.012, track: 0.045, out: 5, arm: [-2, 11], elbow: [16, 10], uneven: 0.3 },
  jog: { legs: 'jog', T: 0.76, stride: 1.85, bob: 0.06, lean: 6, yaw: 6, list: 3.5, chest: 9, shift: 0.008, track: 0.028, out: 5, arm: [-20, 19], elbow: [82, 14] },
  run: { legs: 'run', T: 0.71, stride: 2.45, bob: 0.062, lean: 8, yaw: 8, list: 4, chest: 12, shift: 0.007, track: 0.02, out: 4, arm: [-19, 30], elbow: [84, 18] },
  sprint: { legs: 'sprint', T: 0.54, stride: 3.45, bob: 0.045, lean: 13, yaw: 11, list: 4, chest: 15, shift: 0.005, track: 0.014, out: 2, arm: [-10, 49], elbow: [76, 26] },
};

/** How a body's age, build and sex change them. */
function styled(g, body, name) {
  const run = g.legs !== 'walk', s = body.style;
  g = { ...g, arm: [...g.arm], elbow: [...g.elbow], stoop: 0, abduct: 0, soft: g.soft ?? 0, uneven: g.uneven ?? 0 };
  if ((body.sex === 'f' || name.startsWith('f_')) && s !== 'child') {
    g.yaw *= 1.35;
    g.list *= 1.3;
    g.shift *= 1.15;
    g.track *= run ? 0.8 : 0.55;
    g.arm[1] *= run ? 0.9 : 0.8;
    g.chest *= 0.85;
    g.out *= 0.7;
    g.stride *= 0.96;
  }
  if (s === 'old') {
    g.stride *= 0.8;
    g.stoop = 15;
    g.soft += 6;
    g.arm[1] *= 0.6;
    g.arm[0] += 6;
    g.yaw *= 0.6;
    g.track += 0.018;
    g.out += 4;
    g.toe = 0.75;
  } else if (s === 'heavy') {
    g.track += 0.03;
    g.shift *= 1.5;
    g.list *= 0.8;
    g.arm[1] *= 0.8;
    g.abduct = 6;
    g.out += 4;
    g.stride *= 0.95;
  } else if (s === 'child') {
    g.arm[1] *= 1.2;
    g.T *= 0.86;
    g.stride *= 1.06;
  } else if (s === 'young') g.arm[1] *= 1.08;
  return g;
}

const hermite = (p0, m0, p1, m1, h, t) => {
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * h * m1;
};
/** Keep the mean and the listed harmonics of a loop of samples. */
function harmonics(a, keep) {
  const n = a.length, out = new Float64Array(n).fill(a.reduce((s, x) => s + x, 0) / n);
  for (const h of keep) {
    let c = 0, s = 0;
    for (let i = 0; i < n; i++) (c += a[i] * Math.cos((TAU * h * i) / n)), (s += a[i] * Math.sin((TAU * h * i) / n));
    for (let i = 0; i < n; i++) out[i] += (2 / n) * (c * Math.cos((TAU * h * i) / n) + s * Math.sin((TAU * h * i) / n));
  }
  return out;
}

/** One loop of gait `clip` for a body ({ pivot, defs, sex, style, profile }), like retarget() gives. */
export function designedGait(body, name, clip, fps) {
  const g = styled(GAITS[clip], body, name), L = LEGS[g.legs], walks = g.legs === 'walk';
  const P = (b) => body.pivot[BI[b]];
  const l1 = v3.len(v3.sub(P('lowerleg.L'), P('upperleg.L'))), l2 = v3.len(v3.sub(P('foot.L'), P('lowerleg.L')));
  const reach = l1 + l2, ls = reach / 0.8;
  const stride = g.stride * ls, frames = Math.round(GAITS[clip].T * fps), N = 480, duty = L.duty;
  const soft = g.soft * D, toe = g.toe ?? 1;
  const thigh = (p) => L.thigh(p) + soft * 0.5, knee = (p) => L.knee(p) + soft, foot = (p) => L.foot(p) * toe;
  // The foot's lower outline about the ankle (z forward, y up).
  const hull = body.profile, turn = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const low = (a) => {
    let b = 0;
    for (let i = 1; i < hull.length; i++) if (turn(hull[i], a)[1] < turn(hull[b], a)[1]) b = i;
    return b;
  };
  // Stance: rolling over that outline. Ankle (z against the hips, y over the ground) at each sample.
  const nS = Math.round(duty * N), az = new Float64Array(N + 1), ay = new Float64Array(N + 1);
  {
    let c = low(foot(0)), at = turn(hull[c], foot(0))[0];
    for (let i = 0; i <= nS; i++) {
      const a = foot(i / N), b = low(a);
      if (b !== c) {
        at += turn(hull[b], a)[0] - turn(hull[c], a)[0];
        c = b;
      }
      const v = turn(hull[c], a);
      az[i] = at - v[0] - (stride * i) / N;
      ay[i] = -v[1];
    }
    let off = 0;
    for (let i = 0; i <= nS; i++) off += (l1 * Math.sin(thigh(i / N)) + l2 * Math.sin(thigh(i / N) - knee(i / N)) - az[i]) / (nS + 1);
    for (let i = 0; i <= nS; i++) az[i] += off;
  }
  // The furthest an ankle gets from the hip: legs never lock.
  const bent = (walks ? 5 : 15) * D, most = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(bent));
  // Hip height.
  const legH = (i) => {
    const k = knee(i / N), r2 = l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(k);
    return ay[i] + Math.sqrt(Math.max(0.01, r2 - az[i] * az[i]));
  };
  const height = () => {
    let H = new Float64Array(N);
    if (walks) {
      const w = (i) => (i > nS ? 0 : Math.min(1, i / (0.12 * N), (nS - i) / (0.12 * N)) + 1e-3);
      for (let i = 0; i < N; i++) {
        const j = (i + N / 2) % N, a = w(i), b = w(j);
        H[i] = ((a > 0 ? a * legH(i) : 0) + (b > 0 ? b * legH(j) : 0)) / (a + b);
      }
      H = harmonics(H, [2, 4]);
    } else {
      const mid = Math.round(0.45 * nS), base = legH(mid) + (g.bob * ls) / 2;
      for (let i = 0; i < N; i++) H[i] = base - ((g.bob * ls) / 2) * Math.cos((2 * TAU * (i - mid)) / N);
    }
    // How far that is beyond what the legs reach.
    let over = 0;
    for (let i = 0; i <= nS; i++) over = Math.max(over, H[i % N] - (ay[i] + Math.sqrt(Math.max(0, most ** 2 - az[i] * az[i]))));
    return { H, over };
  };
  // The foot is set down only as far ahead as the leg reaches from that height (and so pushes off
  // further behind); what is still missing lowers the hips.
  let best = null;
  const az0 = Float64Array.from(az);
  for (let s = 0; s <= 0.16; s += 0.005) {
    for (let i = 0; i <= nS; i++) az[i] = az0[i] - s * ls;
    const r = height(), cost = r.over + s * 0.12;
    if (!best || cost < best.cost) best = { cost, s, ...r };
  }
  for (let i = 0; i <= nS; i++) az[i] = az0[i] - best.s * ls;
  const H = best.H;
  for (let i = 0; i < N; i++) H[i] -= best.over;
  if (process.env.GAITLOG) console.log(name, clip, 'back', best.s.toFixed(3), 'lower', best.over.toFixed(3));
  // Swing: the curves, brought to the two ends of stance (place and speed).
  const fk = (i) => {
    const p = i / N, t = thigh(p), k = knee(p);
    return [l1 * Math.sin(t) + l2 * Math.sin(t - k), H[((i % N) + N) % N] - l1 * Math.cos(t) - l2 * Math.cos(t - k)];
  };
  {
    const ends = [nS, N].map((i) => {
      const s = i === N ? 0 : nS, dir = i === N ? 1 : -1, f0 = fk(i), f1 = fk(i + dir);
      const d0 = [az[s] - f0[0], ay[s] - f0[1]], d1 = [az[s + dir] - f1[0], ay[s + dir] - f1[1]];
      return { d: d0, m: [(d1[0] - d0[0]) * dir, (d1[1] - d0[1]) * dir] };
    });
    const h = N - nS, miss = new Float64Array(N);
    for (let i = nS + 1; i < N; i++) {
      const t = (i - nS) / h, f = fk(i);
      az[i] = f[0] + hermite(ends[0].d[0], ends[0].m[0], ends[1].d[0], ends[1].m[0], h, t);
      ay[i] = f[1] + hermite(ends[0].d[1], ends[0].m[1], ends[1].d[1], ends[1].m[1], h, t);
      const a = foot(i / N), floor = 0.014 * Math.min(1, t / 0.12, (1 - t) / 0.12);
      miss[i] = Math.max(0, floor - (ay[i] + turn(hull[low(a)], a)[1]));
    }
    // Toes that would scrape are lifted, smoothly.
    const R = Math.round(0.05 * N);
    for (let i = nS + 1; i < N; i++) {
      let s = 0, w = 0;
      for (let j = -2 * R; j <= 2 * R; j++) {
        const q = Math.min(N - 1, Math.max(nS + 1, i + j)), k = Math.exp(-((j / R) ** 2));
        let mx = 0;
        for (let e = -8; e <= 8; e += 4) mx = Math.max(mx, miss[Math.min(N - 1, Math.max(nS + 1, q + e))]);
        s += k * mx;
        w += k;
      }
      ay[i] += (s / w) * Math.min(1, ((i - nS) / h) / 0.06, ((N - i) / h) / 0.06);
    }
    for (let i = nS + 1; i < N; i++) {
      const y = ay[i] - H[i], d = Math.hypot(az[i], y), k = most * 0.985;
      if (d <= k) continue;
      // (eased into, so the knee does not stop dead)
      const to = Math.min(1, ((N - i) / h) / 0.05), lim = k + (most - k) * (1 - Math.exp(-(d - k) / (most - k))), q = 1 + (lim / d - 1) * to;
      az[i] *= q;
      ay[i] = H[i] + y * q;
    }
    az[N] = az[0];
    ay[N] = ay[0];
  }
  const ankle = (p) => {
    const u = (p - Math.floor(p)) * N, i = Math.floor(u), t = u - i;
    // (lift-off is a corner of the path: never averaged across)
    return [az[i] + (az[Math.min(N, i + 1)] - az[i]) * t, ay[i] + (ay[Math.min(N, i + 1)] - ay[i]) * t];
  };
  const hAt = (p) => {
    const u = (p - Math.floor(p)) * N, i = Math.floor(u);
    return H[i] + (H[(i + 1) % N] - H[i]) * (u - i);
  };

  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
  const size = 3 + BONES.length * 4, out = new Float32Array(frames * size);
  const hipY0 = P('upperleg.L')[1] - P('root')[1];
  for (let f = 0; f < frames; f++) {
    const u = f / frames, c = (lag, h = 1) => Math.cos(TAU * h * (u - lag)), W = {};
    // Pelvis: the side of the leading leg forward, the swinging side a little lower.
    const yaw = -g.yaw * D * c(0.02), list = g.list * D * c(walks ? 0.17 : 0.14), lean = g.lean * D;
    const off = [g.shift * c(walks ? 0.3 : 0.18), hAt(u) - P('root')[1] - hipY0, (walks ? 0.006 : 0.004) * c(0.05, 2)];
    W.root = m3.mul(Ry(yaw), m3.mul(Rx(lean * 0.45 + (walks ? 0.8 : 1.5) * D * c(0.1, 2)), Rz(list)));
    // The trunk unwinds from the hips to the shoulders; the lumbar spine takes up the list.
    const chestYaw = g.chest * D * c(0.02 + 0.02), stoop = g.stoop * D;
    const trunk = (k, roll) => m3.mul(Ry(yaw + (chestYaw - yaw) * k), m3.mul(Rx(lean * (0.45 + 0.55 * k) + stoop * k * k), Rz(list * roll)));
    W.spineLow = trunk(0.25, 0.4);
    W.spineMid = trunk(0.6, 0.05);
    W.chest = trunk(1, -0.22);
    W.neck = m3.mul(Ry(chestYaw * 0.4), Rx(lean * 0.5 + stoop * 1.15));
    W.head = m3.mul(Ry(chestYaw * 0.12), Rx((walks ? 2 : 3) * D + stoop * 0.35 - 0.7 * D * c(0.1, 2)));
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const k = side > 0 ? 0 : 0.5, w = (lag, h = 1) => Math.cos(TAU * h * (u - k - lag));
      const amp = g.arm[1] * (1 - side * g.uneven);
      // Forward when the other leg is: from the shoulder, with the shoulder blade going along.
      const sw = (g.arm[0] - amp * w(0.03) - (walks ? 0.06 : 0.1) * amp * w(0.03, 2)) * D;
      const el = (g.elbow[0] + g.elbow[1] * 0.5 * (1 - w(0.07))) * D;
      W[`clavicle.${s}`] = m3.mul(Ry(-side * 0.16 * sw), m3.mul(W.chest, Rz(-side * (walks ? 5 : 3) * D)));
      const ab = (walks ? 7 : 11) * D + g.abduct * D;
      const ua = v3.norm([side * Math.sin(ab), -Math.cos(ab) * Math.cos(sw), Math.sin(sw)]);
      // Elbows bend the hand forward and, running, in towards the middle of the chest.
      const fore = sw + el, inn = walks ? 0.04 : 0.24 + 0.1 * -w(0.05);
      const la = v3.norm([side * (Math.sin(ab) * Math.cos(el) * 0.6 - inn * Math.sin(Math.min(el, Math.PI / 2))), -Math.cos(fore), Math.sin(fore)]);
      const lagW = (walks ? 5 : 3) * D * Math.sin(TAU * (u - k - 0.03));
      const wr = v3.norm([la[0], -Math.cos(fore + 4 * D - lagW), Math.sin(fore + 4 * D - lagW)]);
      W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), ua);
      W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), la);
      W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), wr);
      // Leg: knee and thigh from where the ankle has to be.
      const p = u - k, [z, y] = ankle(p), pitch = foot(p - Math.floor(p));
      const hip = v3.add(v3.add(P('root'), off), m3.apply(W.root, v3.sub(P(`upperleg.${s}`), P('root'))));
      const an = [side * g.track, y, z];
      const dir0 = v3.sub(an, hip), d = Math.min(v3.len(dir0), reach - 1e-4), dir = v3.norm(dir0);
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const fwd = [side * 0.1, 0, 1], bend = v3.norm(v3.sub(fwd, v3.scale(dir, v3.dot(fwd, dir))));
      // (a thigh near level: the knee goes up over the line to the ankle)
      const kn = v3.add(hip, v3.add(v3.scale(dir, a), v3.scale(bend, h)));
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), v3.norm(v3.sub(kn, hip)));
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), v3.norm(v3.sub(v3.add(hip, v3.scale(dir, d)), kn)));
      W[`foot.${s}`] = m3.mul(Ry(side * g.out * D), Rx(-pitch));
    }
    const o = f * size;
    out.set(off, o);
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames, speed: stride / (frames / fps) };
}

/** The lower outline of a body's foot about its ankle: [z, y] corners from heel to toe tip. */
export function footProfile(verts, pivot) {
  const fb = BI['foot.L'], [, py, pz] = pivot[fb];
  const pts = verts.filter((v) => v.p[0] > 0 && v.p[1] < py && v.skin.some(([b, w]) => b === fb && w > 0.6)).map((v) => [v.p[2] - pz, v.p[1] - py]);
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const hull = [];
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  for (const p of pts) {
    while (hull.length > 1 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop();
    hull.push(p);
  }
  return hull;
}
