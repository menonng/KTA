// Designed clips for using things in the hands and for shop work (people/build_more.mjs):
//
//   eat2    a bun / toast / waffle held in both hands at the chest, raised to the mouth, a bite
//           with the head coming forward, pulled away chewing, lowered
//   eat1    one long thing in the right hand (a gimbap roll, a triangle gimbap, a fish-cake
//           skewer): top end to the mouth, bite, down; the left arm hangs
//   sip     a paper cup in the right hand: up to the lips, tipped a little, a sip, down
//   straw   a squat milk jar held under the chin, the head dipped to the straw for a long pull
//   pick    a paper cup in the left hand at the chest, a skewer in the right going cup -> mouth
//   lick    a cone held upright before the face, the head leaning in to lick and back
//   swig    a can tipped well up, the head back
//   open    both hands before the chest pulling apart (a can's tab, a bag torn open), once
//   toss    the right hand thrown forward and down to let go of the rubbish, once
//   wipe    leaning over a counter, the right hand going round with a cloth, the left on the top
//   shelf   facing a shelf, both hands reaching out to set goods straight, side to side
//   bow     a shop greeting: hands together at the belly, a 30-degree bow from the hips, once
//
// Everyday life (crowd and train passengers; render/humans.ts plays these on the upper body over a
// walk, a stand or a seat): text / text1 a phone read in two hands / one hand, call a phone at the
// ear, carry a takeaway cup, umb an umbrella's shaft, talk a hand making a point, strap / pole a
// hand on a train's strap or pole, doze hands on the lap and the head nodding, read a book, bag a
// hand on a shoulder strap, smoke a cigarette to the lips, box a parcel in both hands, packs thumbs
// under backpack straps, pockets hands in the coat, fold arms folded, behind hands behind the back,
// lean forearms on a railing; and for citizens who step in: grab, press (pinning someone down), guard.
//
// The arms are placed by two-bone IK to a grip with a full hand frame (fingers, thumb), as the
// phone clips (motion.mjs designedPhone); the game hangs the held object on the same grip
// (render/handheld.ts uses the hand frame: palm towards the object, thumb along its axis).
// The character faces +Z, its left side is +X; W[bone] are model-space rotations.
import { v3, m3, frame, quatFromM3 } from './math.mjs';
import { BONES, BI } from './skeleton.mjs';
import { rotFromTo } from './motion.mjs';

const D = Math.PI / 180;
const Rx = (a) => m3.rot('X', a / D), Ry = (a) => m3.rot('Y', a / D), Rz = (a) => m3.rot('Z', a / D);
const ss = (a, b, x) => {
  const q = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return q * q * (3 - 2 * q);
};
const lerp = (a, b, t) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * t) : a + (b - a) * t);
/** Piecewise smooth keys [[u, value], ...] (u ascending; value a number or an array). */
const key = (ks, u) => {
  if (u <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (u <= ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], ss(ks[i - 1][0], ks[i][0], u));
  return ks[ks.length - 1][1];
};
const N = (x, y, z) => v3.norm([x, y, z]);

// Hand frames (fingers, thumb hint) for the holds used below.
const CUP_R = [N(0.4, 0, 0.9), [0, 1, 0]]; // right hand round a cup, thumb up its side
const SIDE_L = [N(0, -0.35, 0.94), N(0, 0.94, 0.35)]; // both hands at a bun's sides, palms in
const SIDE_R = SIDE_L;
// A right hand raised to the face: fingers round the far side, the hand in line with the forearm.
const UP_R = N(0.55, 0.4, 0.75);
const PALM_DOWN_R = [N(0, -0.15, 1), [1, 0, 0]];
const PALM_DOWN_L = [N(0, -0.15, 1), [-1, 0, 0]];
const MOUTH = [0, -0.075, -0.01];

/**
 * Pulling someone out of a seat by the collar (at height `h`) and flinging them away to the right:
 * the reach in, the grip, the weight thrown back, the swing. The hands' path is the game's own
 * (web/src/play/oust.ts PATH), which leads the body along it.
 */
const yank = (u, h, bend) => {
  const mid = key([[0, [0, h - 0.1, 0.35]], [0.3, [0, h, 0.7]], [0.4, [0, h, 0.7]], [0.6, [-0.02, h + 0.14, 0.32]], [0.8, [-0.42, h - 0.1, 0.44]], [1, [-0.2, h - 0.25, 0.3]]], u);
  const wide = key([[0, 0.17], [0.3, 0.15], [0.36, 0.12], [0.76, 0.12], [0.86, 0.24], [1, 0.22]], u);
  const lean = key([[0, 4], [0.3, bend], [0.4, bend], [0.6, -9], [0.8, 14], [1, 3]], u);
  const back = key([[0, 0], [0.3, 0.1], [0.4, 0.1], [0.6, -0.12], [0.8, 0.02], [1, 0]], u);
  const low = key([[0, -0.02], [0.3, -0.05], [0.42, -0.1], [0.6, -0.09], [0.8, -0.05], [1, -0.015]], u);
  const yaw = key([[0, 0], [0.4, 0], [0.6, 14], [0.8, -34], [1, -6]], u);
  const c = Math.cos(yaw * D), s = Math.sin(yaw * D);
  return {
    lean, yaw, neck: -2, head: 2 - lean * 0.35, root: [0, low, back], toe: { L: 0, R: key([[0, 0], [0.3, 16], [0.45, 4], [0.6, 0], [0.8, 14], [1, 0]], u) },
    feet: { L: [0.13, 0.085, 0.2], R: [-0.14, 0.085 + key([[0, 0], [0.3, 0.03], [0.5, 0], [0.8, 0.025], [1, 0]], u), -0.2] },
    L: { at: 'body', p: v3.add(mid, [wide * c, 0.01, -wide * s]), f: N(-0.2, -0.1, 1), t: N(-0.2, 1, 0), r: 0.03, pole: [0.8, -1, -0.4] },
    R: { at: 'body', p: v3.add(mid, [-wide * c, -0.02, wide * s]), f: N(0.2, -0.1, 1), t: N(0.2, 1, 0), r: 0.03, pole: [-0.8, -1, -0.4] },
  };
};

/**
 * One frame's pose for a mode at cycle position u (0..1): spine lean (degrees forward), chest
 * yaw, neck / head pitch relative to the chest (positive = down), root offset, and per hand
 * either null (hanging) or { at, p, f, t, r, pole }: the object centre `p` relative to `at`
 * ('mouth', 'eye', 'body': model space, 'chest': the chest's frame from its joint), and the
 * object's radius `r` from the palm (the grip sits 2 cm off the palm).
 */
const MODES = {
  eat2: (u) => {
    const at = key([[0, 0], [0.3, 0], [0.45, 1], [0.55, 1], [0.62, 0.7], [0.8, 0], [1, 0]], u);
    const bite = ss(0.47, 0.52, u) * (1 - ss(0.54, 0.62, u));
    const chew = u > 0.55 ? Math.sin((u - 0.55) * 60) * 0.5 * (1 - ss(0.8, 1, u)) : 0;
    const c = lerp([0, -0.4 + 0.01 * Math.sin(u * 12.6), 0.27], [0, -0.085, 0.1], at);
    return {
      lean: 2 + 4 * bite, neck: 2 + 6 * at + 5 * bite, head: 3 + 6 * (1 - at) + 4 * bite + chew,
      L: { at: 'eye', p: v3.add(c, [0.068, 0, 0]), f: lerp(SIDE_L[0], N(-0.25, 0.75, 0.6), at), t: lerp(SIDE_L[1], N(0, 0.5, -0.85), at) },
      R: { at: 'eye', p: v3.add(c, [-0.068, 0, 0]), f: lerp(SIDE_R[0], N(0.25, 0.75, 0.6), at), t: lerp(SIDE_R[1], N(0, 0.5, -0.85), at) },
    };
  },
  eat1: (u) => {
    const at = key([[0, 0], [0.28, 0], [0.42, 1], [0.54, 1], [0.6, 0.75], [0.78, 0], [1, 0]], u);
    const bite = ss(0.44, 0.49, u) * (1 - ss(0.52, 0.6, u));
    const c = lerp([-0.13, -0.42, 0.24], [-0.01, -0.13, 0.055], at);
    const t = lerp(N(0.15, 1, 0.25), N(0.1, 0.78, -0.62), at);
    return {
      lean: 2 + 3 * bite, neck: 2 + 5 * at + 4 * bite, head: 4 + 5 * (1 - at) + 3 * bite,
      R: { at: 'eye', p: c, f: lerp(N(0.3, -0.1, 0.95), N(0.5, 0.45, 0.75), at), t, r: 0.03, pole: [-0.5, -1, -0.4] },
    };
  },
  sip: (u) => {
    const at = key([[0, 0], [0.25, 0], [0.4, 1], [0.62, 1], [0.74, 0], [1, 0]], u);
    const tip = ss(0.4, 0.5, u) * (1 - ss(0.58, 0.66, u));
    const c = lerp([-0.15, -0.46, 0.22], v3.add(MOUTH, [0.0, -0.04, 0.07]), at);
    const t = lerp(N(0, 1, 0.08), N(0, 0.78, -0.62), at * 0.6 + tip * 0.4);
    return {
      lean: 1, neck: 1 + 3 * at - 4 * tip, head: 5 * (1 - at) - 6 * tip,
      R: { at: 'eye', p: c, f: lerp(CUP_R[0], UP_R, at), t, r: 0.042, pole: [-0.9, -0.75, -0.15] },
    };
  },
  straw: (u) => {
    const at = key([[0, 0], [0.2, 0], [0.32, 1], [0.78, 1], [0.9, 0], [1, 0]], u);
    const pull = Math.sin(u * 40) * 0.004 * at;
    const c = lerp([-0.15, -0.46, 0.22], v3.add(MOUTH, [0.0, -0.165 + pull, 0.085]), at);
    return {
      lean: 2 + 3 * at, neck: 2 + 9 * at, head: 4 + 7 * at,
      R: { at: 'eye', p: c, f: lerp(CUP_R[0], UP_R, at), t: lerp(N(0, 1, 0.08), N(0.05, 0.92, -0.38), at), r: 0.036, pole: [-0.45, -1, -0.5] },
    };
  },
  pick: (u) => {
    // The cup stays at the chest; the pick goes in (0-0.25), up to the mouth (0.45-0.6), back.
    const cup = [0.035, -0.4, 0.27];
    const at = key([[0, 0], [0.22, 0], [0.42, 1], [0.6, 1], [0.8, 0], [1, 0]], u);
    const dip = ss(0.05, 0.12, u) * (1 - ss(0.16, 0.24, u));
    const rest = v3.add(cup, [-0.03, 0.12 - 0.035 * dip, -0.02]);
    const mouth = v3.add(MOUTH, [-0.075, -0.06, 0.12]);
    const f = v3.norm(lerp(N(0.15, -0.95, 0.2), N(0.5, 0.45, -0.72), at));
    const t = v3.norm(lerp([-1, 0, 0], [0, 1, 0], at));
    return {
      lean: 3, neck: 4 + 4 * (1 - at), head: 8 + 4 * (1 - at) - 3 * at,
      L: { at: 'eye', p: cup, f: N(-0.4, 0, 0.9), t: [0, 1, 0], r: 0.045, pole: [0.5, -1, -0.4] },
      R: { at: 'eye', p: lerp(rest, mouth, at), f, t, pole: [-0.6, -1, -0.2] },
    };
  },
  lick: (u) => {
    const at = key([[0, 0], [0.18, 0], [0.32, 1], [0.7, 1], [0.84, 0], [1, 0]], u);
    // Two licks: the head leans in and comes up along the scoop.
    const lk = at * Math.max(0, Math.sin(((u - 0.32) / 0.38) * Math.PI * 2));
    const c = lerp([-0.11, -0.33, 0.25], v3.add(MOUTH, [0.0, -0.105, 0.085]), at);
    return {
      lean: 2 + 4 * at, neck: 3 + 7 * at - 3 * lk, head: 4 + 9 * at - 8 * lk,
      R: { at: 'eye', p: c, f: lerp(N(0.3, -0.1, 0.95), UP_R, at), t: lerp(N(0.1, 1, 0.15), N(0.1, 0.95, -0.25), at), r: 0.028, pole: [-0.5, -1, -0.4] },
    };
  },
  swig: (u) => {
    const at = key([[0, 0], [0.22, 0], [0.38, 1], [0.64, 1], [0.78, 0], [1, 0]], u);
    const tip = ss(0.38, 0.48, u) * (1 - ss(0.58, 0.66, u));
    const c = lerp([-0.15, -0.46, 0.22], v3.add(MOUTH, [0.0, -0.025 + 0.02 * tip, 0.06]), at);
    const t = lerp(N(0, 1, 0.08), N(0, 0.25, -0.97), at * 0.55 + tip * 0.45);
    return {
      lean: 0, neck: 1 + 2 * at - 8 * tip, head: 5 * (1 - at) - 12 * tip,
      R: { at: 'eye', p: c, f: lerp(CUP_R[0], UP_R, at), t, r: 0.033, pole: [-0.9, -0.75, -0.15] },
    };
  },
  open: (u) => {
    const pull = ss(0.3, 0.55, u) * (1 - ss(0.75, 1, u));
    const c = [0, -0.4, 0.27];
    return {
      lean: 3, neck: 6, head: 9,
      L: { at: 'eye', p: v3.add(c, [0.045, -0.02 * pull, 0]), f: N(-0.4, 0, 0.9), t: [0, 1, 0], r: 0.035, pole: [0.5, -1, -0.4] },
      R: { at: 'eye', p: v3.add(c, [-0.035 - 0.03 * pull, 0.05 + 0.04 * pull, -0.01 - 0.02 * pull]), f: N(0.6, -0.3, 0.7), t: N(0, 1, 0.2), pole: [-0.5, -1, -0.3] },
    };
  },
  toss: (u) => {
    const out = ss(0.1, 0.5, u), back = ss(0.6, 1, u);
    const c = lerp(lerp([-0.15, -0.46, 0.22], [-0.24, -0.78, 0.46], out), [-0.18, -0.9, 0.1], back);
    return {
      lean: 2 + 6 * out * (1 - back), neck: 4 + 6 * out * (1 - back), head: 6 + 8 * out * (1 - back),
      R: back > 0.98 ? null : { at: 'eye', p: c, f: lerp(N(0.3, -0.1, 0.95), N(0.1, -0.7, 0.7), out), t: N(0, 0.5, 0.8), r: 0.03, pole: [-0.6, -1, -0.2] },
    };
  },
  wipe: (u) => {
    const a = u * Math.PI * 2;
    // Round twice and a sweep across per loop.
    const x = -0.1 + 0.13 * Math.sin(a * 2) + 0.06 * Math.sin(a);
    const z = 0.47 + 0.05 * Math.cos(a * 2);
    return {
      lean: 16, yaw: 3 * Math.sin(a), neck: 8, head: 14 + 3 * Math.sin(a * 2), root: [0, -0.02, -0.025],
      R: { at: 'body', p: [x, 1.01, z], f: PALM_DOWN_R[0], t: PALM_DOWN_R[1], r: 0.03, pole: [-0.7, -1, -0.1] },
      L: { at: 'body', p: [0.21, 1.01, 0.36], f: PALM_DOWN_L[0], t: PALM_DOWN_L[1], r: 0.03, pole: [0.7, -1, -0.1] },
    };
  },
  shelf: (u) => {
    const a = u * Math.PI * 2;
    const side = Math.sin(a);
    const hi = 0.5 + 0.5 * Math.sin(a * 2 + 0.6);
    return {
      lean: 4, yaw: 10 * side, neck: 2, head: -2 + 6 * (1 - hi),
      R: { at: 'body', p: [-0.14 + 0.16 * side, 1.18 + 0.2 * hi, 0.43], f: N(0.2, 0.1, 1), t: N(0, 1, -0.1), r: 0.04, pole: [-0.7, -1, -0.3] },
      L: { at: 'body', p: [0.16 + 0.16 * side, 1.12 + 0.18 * (1 - hi), 0.42], f: N(-0.2, 0.1, 1), t: N(0, 1, -0.1), r: 0.04, pole: [0.7, -1, -0.3] },
    };
  },
  bow: (u) => {
    const b = key([[0, 0], [0.18, 0], [0.42, 1], [0.62, 1], [0.92, 0], [1, 0]], u);
    return {
      lean: 30 * b, neck: -1 + 6 * b, head: 3 + 6 * b, root: [0, -0.008 * b, -0.05 * b], hipsBow: true,
      R: { at: 'chest', p: [-0.025, -0.36, 0.17], f: N(0.7, -0.6, 0.3), t: N(0.2, 0.3, 0.9), r: 0.02, pole: [-0.6, -1, 0] },
      L: { at: 'chest', p: [0.025, -0.37, 0.19], f: N(-0.7, -0.6, 0.3), t: N(-0.2, 0.3, 0.9), r: 0.02, pole: [0.6, -1, 0] },
    };
  },

  // ---- everyday life (crowd and passengers; upper body over a walk, a stand or a seat) ----
  text: (u) => {
    // Phone held in both hands at the chest, thumbs on the screen, head well down.
    const a = u * Math.PI * 2;
    const c = [0.005 * Math.sin(a), -0.36 + 0.006 * Math.sin(2 * a), 0.26];
    return {
      lean: 3, neck: 9, head: 20 + 1.5 * Math.sin(a * 2 + 0.4),
      L: { at: 'eye', p: v3.add(c, [0.043, -0.03, 0.004]), f: N(-0.22, 0.86, 0.42), t: N(0, 0.35, -1), r: 0.02, pole: [0.4, -1, -0.5] },
      R: { at: 'eye', p: v3.add(c, [-0.043, -0.03 + 0.008 * Math.max(0, Math.sin(a * 3)), 0.004]), f: N(0.22, 0.86, 0.42), t: N(0, 0.35, -1), r: 0.02, pole: [-0.4, -1, -0.5] },
    };
  },
  text1: (u) => {
    // The phone in the right hand alone, low before the chest (walking and reading it).
    const a = u * Math.PI * 2;
    return {
      lean: 2, neck: 8, head: 17 + 1.5 * Math.sin(a),
      R: { at: 'eye', p: [-0.07, -0.37 + 0.006 * Math.sin(a), 0.25], f: N(0.12, 0.92, 0.3), t: N(-1, 0, -0.25), r: 0.02, pole: [-0.4, -1, -0.5] },
    };
  },
  call: (u) => {
    // On the phone: the phone at the right ear, elbow out and down, the head tipped to it.
    const a = u * Math.PI * 2;
    return {
      lean: 1, yaw: 4 * Math.sin(a), neck: 1, head: 3 + 2 * Math.sin(a * 2),
      R: { at: 'eye', p: [-0.092, -0.035 + 0.004 * Math.sin(a), -0.07], f: N(0.1, 0.9, -0.4), t: N(0, 0.3, -1), r: 0.012, pole: [-1, -0.7, 0.1] },
    };
  },
  carry: (u) => {
    // A takeaway coffee in the right hand at the waist, forearm forward, bobbing with the step.
    const a = u * Math.PI * 2;
    return {
      lean: 0, neck: 0, head: 3,
      R: { at: 'eye', p: [-0.17, -0.6 + 0.008 * Math.sin(2 * a), 0.19], f: CUP_R[0], t: [0, 1, 0], r: 0.042, pole: [-0.9, -0.75, -0.15] },
    };
  },
  umb: (u) => {
    // An umbrella's shaft in the right fist before the shoulder, canopy over the head.
    const a = u * Math.PI * 2;
    return {
      lean: 1, neck: 0, head: 2,
      R: { at: 'eye', p: [-0.06, -0.4 + 0.006 * Math.sin(2 * a), 0.21], f: CUP_R[0], t: [0, 1, 0], r: 0.016, pole: [-0.8, -1, 0] },
    };
  },
  talk: (u) => {
    // Talking: the right hand comes up and opens to make a point, twice a loop; head nods.
    const g = key([[0, 0], [0.12, 1], [0.3, 1], [0.42, 0.2], [0.55, 0.9], [0.75, 0.9], [0.9, 0], [1, 0]], u);
    const w = Math.sin(u * Math.PI * 8) * g;
    return {
      lean: 1, yaw: 3 * w, neck: 1, head: 2 + 4 * Math.sin(u * Math.PI * 6),
      R: { at: 'eye', p: lerp([-0.19, -0.75, 0.12], [-0.15 + 0.03 * w, -0.5, 0.3], g), f: lerp(N(0.1, -1, 0.15), N(0.3, 0.1, 0.95), g), t: lerp(N(0, 0, 1), N(0.2, 1, -0.1), g), pole: [-0.6, -1, -0.2] },
    };
  },
  strap: (u) => {
    // Standing in a train: the right hand up on a strap, the body giving to the car's sway.
    const a = u * Math.PI * 2;
    return {
      lean: 0, yaw: 2 * Math.sin(a), neck: 2, head: 4, root: [0.012 * Math.sin(a), -0.006, 0],
      R: { at: 'body', p: [-0.17 - 0.012 * Math.sin(a), 1.92, 0.1], f: N(0, 0.3, 1), t: N(1, 0, 0), r: 0.02, pole: [-1, -0.2, -0.3] },
    };
  },
  pole: (u) => {
    // A hand round an upright pole before the shoulder (the car's grab poles), swaying a little.
    const a = u * Math.PI * 2;
    return {
      lean: 0, yaw: 2 * Math.sin(a), neck: 1, head: 6, root: [0.01 * Math.sin(a), -0.006, 0],
      R: { at: 'body', p: [-0.12, 1.32, 0.3], f: CUP_R[0], t: [0, 1, 0], r: 0.02, pole: [-0.9, -1, -0.2] },
    };
  },
  doze: (u) => {
    // Dozing in a seat: hands on the lap, the head sinking forward, a jerk back up, sinking again.
    const nod = key([[0, 0.2], [0.75, 1], [0.8, 1], [0.84, 0.05], [1, 0.2]], u);
    return {
      lean: 4, neck: 6 + 18 * nod, head: 6 + 22 * nod,
      L: { at: 'chest', p: [0.1, -0.36, 0.25], f: N(-0.25, -0.2, 1), t: N(-0.9, 0.3, 0), r: 0.02, pole: [0.5, -1, -0.3] },
      R: { at: 'chest', p: [-0.1, -0.37, 0.25], f: N(0.25, -0.2, 1), t: N(0.9, 0.3, 0), r: 0.02, pole: [-0.5, -1, -0.3] },
    };
  },
  read: (u) => {
    // A book open in both hands, low before the chest; a page turned once a loop.
    const turn = ss(0.7, 0.8, u) * (1 - ss(0.8, 0.9, u));
    const c = [0, -0.4, 0.3];
    return {
      lean: 4, neck: 10, head: 18,
      L: { at: 'eye', p: v3.add(c, [0.085, -0.05, 0]), f: N(-0.3, 0.6, 0.7), t: N(0, 0.4, -0.9), r: 0.02, pole: [0.4, -1, -0.5] },
      R: { at: 'eye', p: v3.add(c, [-0.085 + 0.07 * turn, -0.05 + 0.04 * turn, 0.01]), f: N(0.3, 0.6, 0.7), t: N(0, 0.4, -0.9), r: 0.02, pole: [-0.4, -1, -0.5] },
    };
  },
  bag: (u) => {
    // The strap of a shoulder bag pulled up, the hand riding on it at the right shoulder.
    const tug = ss(0.2, 0.35, u) * (1 - ss(0.5, 0.7, u));
    return {
      lean: 1, neck: 1, head: 3 + 4 * tug,
      R: { at: 'chest', p: [-0.12, 0.02 + 0.04 * tug, 0.12], f: N(0.1, -1, 0.1), t: N(0, 0, 1), r: 0.02, pole: [-0.7, -1, 0.1] },
    };
  },
  smoke: (u) => {
    // A cigarette between the fingers at the chest, up to the lips, held, down; head back to exhale.
    const at = key([[0, 0], [0.3, 0], [0.42, 1], [0.55, 1], [0.66, 0], [1, 0]], u);
    const out = ss(0.62, 0.7, u) * (1 - ss(0.8, 0.9, u));
    return {
      lean: 0, neck: 0 - 3 * out, head: 2 * (1 - at) - 8 * out,
      R: { at: 'eye', p: lerp([-0.16, -0.46, 0.2], v3.add(MOUTH, [-0.012, -0.01, 0.06]), at), f: lerp(N(0.3, 0.3, 0.9), UP_R, at), t: N(0, 1, 0.1), r: 0.01, pole: [-0.9, -0.75, -0.15] },
    };
  },
  grab: (u) => {
    // Grabbing hold of someone before you: both hands out at chest height, tugging.
    const a = u * Math.PI * 2;
    const z = 0.43 + 0.05 * Math.sin(a);
    return {
      lean: 10, yaw: 6 * Math.sin(a), neck: 2, head: 4, root: [0, -0.02, 0],
      L: { at: 'eye', p: [0.16, -0.42, z], f: N(-0.3, 0, 1), t: N(0, 1, 0), r: 0.04, pole: [0.6, -1, -0.3] },
      R: { at: 'eye', p: [-0.16, -0.44, z + 0.02], f: N(0.3, 0, 1), t: N(0, 1, 0), r: 0.04, pole: [-0.6, -1, -0.3] },
    };
  },
  yank: (u) => yank(u, 1.02, 30),
  yankh: (u) => yank(u, 1.45, 8),
  sing: (u) => {
    // Singing into a hand-held microphone: the right fist below the mouth, the left hand opening
    // out to the side on the long notes, the body giving with the beat.
    const a = u * Math.PI * 2;
    const g = key([[0, 0], [0.18, 1], [0.4, 0.8], [0.52, 0], [0.7, 0.5], [0.85, 0], [1, 0]], u);
    return {
      lean: 1 - 3 * g, yaw: 5 * Math.sin(a), neck: -1 - 2 * g, head: 1 - 5 * g + 2 * Math.sin(a * 4), root: [0.012 * Math.sin(a * 2), -0.008 * (1 + Math.sin(a * 4)), 0],
      R: { at: 'eye', p: v3.add(MOUTH, [-0.025, -0.15, 0.1]), f: N(0.75, 0.1, 0.45), t: N(0.12, 0.85, -0.5), r: 0.02, pole: [-0.9, -0.8, 0.1] },
      L: { at: 'eye', p: lerp([0.2, -0.72, 0.12], [0.36, -0.38, 0.28], g), f: lerp(N(-0.1, -1, 0.15), N(0.45, 0.35, 0.8), g), t: lerp(N(0, 0, 1), N(0.1, 1, 0.1), g), r: 0.04, pole: [0.8, -1, -0.2] },
    };
  },
  clap: (u) => {
    // Applause before the chest: four claps a loop, the left palm nearly still.
    const o = 0.5 + 0.5 * Math.cos(u * Math.PI * 8);
    return {
      lean: 1, neck: 0, head: -1 + 1.5 * Math.sin(u * Math.PI * 4),
      L: { at: 'eye', p: [0.035 + 0.03 * o, -0.4, 0.25], f: N(-0.35, 0.6, 0.7), t: N(-0.1, 0.7, -0.6), r: 0.012, pole: [0.9, -1, -0.1] },
      R: { at: 'eye', p: [-0.02 - 0.11 * o, -0.39 + 0.01 * o, 0.25], f: N(0.35, 0.6, 0.7), t: N(0.1, 0.7, -0.6), r: 0.012, pole: [-0.9, -1, -0.1] },
    };
  },
  press: (u) => {
    // Pinning someone on the floor: bent right over from the hips, both hands pressing down.
    const a = u * Math.PI * 2;
    const y = 0.58 + 0.03 * Math.sin(a);
    return {
      lean: 38, neck: 6, head: 10, root: [0, -0.03, -0.06], hipsBow: true,
      L: { at: 'body', p: [0.15, y, 0.5], f: N(-0.1, -0.6, 0.8), t: N(-1, 0, 0), r: 0.03, pole: [0.6, -0.8, -0.2] },
      R: { at: 'body', p: [-0.15, y + 0.02, 0.52], f: N(0.1, -0.6, 0.8), t: N(1, 0, 0), r: 0.03, pole: [-0.6, -0.8, -0.2] },
    };
  },
  guard: (u) => {
    // Covering up against blows: forearms up before the face, head tucked, flinching.
    const a = u * Math.PI * 2;
    const f = 0.01 * Math.sin(a * 2);
    return {
      lean: 10, neck: 8, head: 12,
      L: { at: 'eye', p: [0.07, -0.08 + f, 0.2], f: N(-0.2, 1, 0.3), t: N(-0.2, 0, 1), r: 0.03, pole: [0.8, -1, 0.2] },
      R: { at: 'eye', p: [-0.07, -0.1 - f, 0.21], f: N(0.2, 1, 0.3), t: N(0.2, 0, 1), r: 0.03, pole: [-0.8, -1, 0.2] },
    };
  },
  box: (u) => {
    // A parcel carried before the belly in both hands, palms against its sides.
    const a = u * Math.PI * 2;
    const y = 1.02 + 0.008 * Math.sin(2 * a);
    return {
      lean: -2, neck: 2, head: 5,
      L: { at: 'body', p: [0.17, y, 0.3], f: N(0, 0, 1), t: N(0, 1, 0), r: 0.02, pole: [0.5, -1, -0.4] },
      R: { at: 'body', p: [-0.17, y, 0.3], f: N(0, 0, 1), t: N(0, 1, 0), r: 0.02, pole: [-0.5, -1, -0.4] },
    };
  },
  pockets: (u) => {
    // Hands deep in the coat's side pockets, elbows a little back, shoulders drawn up.
    const a = u * Math.PI * 2, o = 0.006 * Math.sin(a);
    return {
      lean: 2, yaw: 2 * Math.sin(a), neck: 1, head: 3 + 2 * Math.sin(a * 2),
      L: { at: 'eye', p: [0.17, -0.63 + o, -0.01], f: N(-0.42, -0.72, 0.55), t: N(0.1, 0.55, 0.83), r: 0.02, pole: [0.75, -0.4, -1] },
      R: { at: 'eye', p: [-0.17, -0.63 + o, -0.01], f: N(0.42, -0.72, 0.55), t: N(-0.1, 0.55, 0.83), r: 0.02, pole: [-0.75, -0.4, -1] },
    };
  },
  fold: (u) => {
    // Arms folded: the right forearm over the left, each hand at the other upper arm.
    const a = u * Math.PI * 2, o = 0.005 * Math.sin(a * 2);
    return {
      lean: -1, yaw: 3 * Math.sin(a), neck: 0, head: 2 + 2 * Math.sin(a),
      L: { at: 'eye', p: [-0.1, -0.44 + o, 0.115], f: N(-1, 0.12, -0.12), t: N(0, 1, 0.1), r: 0.02, pole: [0.8, -1, 0.1] },
      R: { at: 'eye', p: [0.12, -0.385 + o, 0.16], f: N(1, 0.2, -0.2), t: N(0, 1, 0.1), r: 0.02, pole: [-0.8, -1, 0.1] },
    };
  },
  behind: (u) => {
    // One hand held in the other behind the back (older people strolling, somebody waiting).
    const a = u * Math.PI * 2;
    return {
      lean: 4, yaw: 2 * Math.sin(a), neck: 1, head: 2 + 3 * Math.sin(a),
      L: { at: 'eye', p: [0.035, -0.66, -0.3], f: N(-0.85, -0.5, 0), t: N(-0.4, 0.8, 0), r: 0.02, pole: [0.8, -0.6, -0.7] },
      R: { at: 'eye', p: [-0.035, -0.69, -0.32], f: N(0.85, -0.5, 0), t: N(0.4, 0.8, 0), r: 0.02, pole: [-0.8, -0.6, -0.7] },
    };
  },
  /**
   * Pedalling: the bicycles of render/cars.ts, seen from the saddle (pelvis y 0.5, z 0: the bike's
   * 0.98, -0.3). Bottom bracket 0.68 below and 0.28 ahead, cranks 0.16, grips 0.27 out, 0.06 above
   * and 0.64 ahead. At u = 0 the left pedal is at the top; the cranks turn forwards over it.
   */
  cycle: (u) => {
    const th = u * Math.PI * 2, feet = {}, toe = {};
    for (const [s, side, a] of [['L', 1, th], ['R', -1, th + Math.PI]]) {
      const t = (12 - 14 * Math.sin(a) + 4 * Math.cos(a)) * D, py = -0.18 + 0.16 * Math.cos(a), pz = 0.28 + 0.16 * Math.sin(a);
      // The ball of the foot over the axle, the ankle behind and above it, heel up as `toe` tips.
      feet[s] = [side * 0.1, py + 0.1 * Math.cos(t) + 0.12 * Math.sin(t), pz - 0.12 * Math.cos(t) + 0.1 * Math.sin(t)];
      toe[s] = t / D;
    }
    const grip = (side) => ({ at: 'body', p: [side * 0.27, 0.515, 0.665], r: 0.018, f: N(-side * 0.08, -0.35, 0.93), t: N(-side * 1, -0.1, 0.05), pole: [side * 0.6, -1, -0.3] });
    return { seat: true, feet, toe, lean: 34, yaw: 1.5 * Math.sin(th), neck: -12, head: -14, L: grip(1), R: grip(-1) };
  },
  lean: (u) => {
    // Forearms on a railing (its top 1.1 m up, 0.42 m before the feet), looking out over the water.
    const a = u * Math.PI * 2;
    return {
      lean: 34, yaw: 4 * Math.sin(a), neck: -10, head: -12 + 5 * Math.sin(a), hipsBow: true,
      L: { at: 'body', p: [0.06, 1.17, 0.52], f: N(-0.8, 0, 0.6), t: N(0, 1, 0.1), r: 0.02, pole: [1, -0.5, 0] },
      R: { at: 'body', p: [-0.06, 1.2, 0.54], f: N(0.8, 0, 0.6), t: N(0, 1, 0.1), r: 0.02, pole: [-1, -0.5, 0] },
    };
  },
  push: (u) => {
    // Walking a bicycle at the left side (render/traffic.ts draws it 0.43 m out: sim/streetlife.ts
    // `pushed`): the left hand on its near grip, the body a little over it.
    const a = u * Math.PI * 2;
    return {
      lean: 7, yaw: -4 + 1.5 * Math.sin(a), neck: -3, head: 1 + 2 * Math.sin(a),
      L: { at: 'body', p: [0.17, 0.995, 0.325], r: 0.018, f: N(0.05, -0.3, 0.95), t: N(-1, -0.1, 0.05), pole: [0.5, -0.6, -1] },
    };
  },
  packs: (u) => {
    // Thumbs hooked under a backpack's shoulder straps at the chest (students walking).
    const a = u * Math.PI * 2;
    return {
      lean: 2, neck: 0, head: 3 + 2 * Math.sin(a),
      L: { at: 'chest', p: [0.11, -0.02, 0.13], f: N(0.1, -1, 0.2), t: N(0, 0, 1), r: 0.02, pole: [0.8, -1, 0] },
      R: { at: 'chest', p: [-0.11, -0.02, 0.13], f: N(-0.1, -1, 0.2), t: N(0, 0, 1), r: 0.02, pole: [-0.8, -1, 0] },
    };
  },
};

export const MODE_NAMES = Object.keys(MODES);

export function designedUse(body, mode, fps = 10, seconds = 3, once = false) {
  const n = once ? Math.round(fps * seconds) + 1 : Math.max(2, Math.round(fps * seconds));
  const P = (b) => body.pivot[BI[b]];
  const restDir = (b) => v3.norm(v3.sub(body.defs[b][2], body.defs[b][1]));
  const stride = 3 + BONES.length * 4;
  const out = new Float32Array(n * stride);
  const legLen = (s) => [v3.len(v3.sub(P(`lowerleg.${s}`), P(`upperleg.${s}`))), v3.len(v3.sub(P(`foot.${s}`), P(`lowerleg.${s}`)))];
  const rotMap = (r1, r2, t1, t2) => m3.mul(frame(t1, t2), m3.T(frame(r1, r2)));
  const restThumb = (side) => v3.norm([-side * 0.45, 0.15, 0.88]);
  const make = MODES[mode];
  if (!make) throw new Error(`unknown use mode ${mode}`);

  for (let k = 0; k < n; k++) {
    const u = once ? k / (n - 1) : k / n;
    const q = make(u);
    const W = {};
    // (`seat`: astride, the pelvis at y 0.5 as designedSit's riders)
    const rootOff = q.seat ? [0, 0.5 - P('root')[1], 0.02] : q.root ?? [0, -0.006, 0];
    const lean = (q.lean ?? 0) * D, yaw = (q.yaw ?? 0) * D;
    // A bow folds at the hips (the pelvis tips too); other leans bend the spine.
    W.root = q.hipsBow ? Rx(lean * 0.45) : m3.mul(Ry(yaw * 0.2), Rx(lean * 0.1));
    W.spineLow = m3.mul(W.root, m3.mul(Ry(yaw * 0.25), Rx(lean * (q.hipsBow ? 0.2 : 0.3))));
    W.spineMid = m3.mul(W.spineLow, m3.mul(Ry(yaw * 0.25), Rx(lean * (q.hipsBow ? 0.15 : 0.3) - 1.5 * D)));
    W.chest = m3.mul(W.spineMid, m3.mul(Ry(yaw * 0.3), Rx(lean * (q.hipsBow ? 0.2 : 0.3) - 2.5 * D)));
    W.neck = m3.mul(W.chest, Rx((q.neck ?? -1) * D));
    W.head = m3.mul(W.neck, Rx((q.head ?? 3) * D));
    for (const s of ['L', 'R']) W[`clavicle.${s}`] = m3.mul(W.chest, Rz((s === 'L' ? -1 : 1) * 4 * D));
    // Joint positions down the chain.
    const rootP = v3.add(P('root'), rootOff);
    const pos = { root: rootP };
    const chain = [['spineLow', 'root'], ['spineMid', 'spineLow'], ['chest', 'spineMid'], ['neck', 'chest'], ['head', 'neck']];
    for (const s of ['L', 'R']) chain.push([`clavicle.${s}`, 'chest'], [`upperarm.${s}`, `clavicle.${s}`]);
    for (const [b, p] of chain) pos[b] = v3.add(pos[p], m3.apply(W[p], v3.sub(P(b), P(p))));
    const eye = v3.add(pos.head, m3.apply(W.head, [0, 0.077, 0.095]));
    const place = (h) => {
      if (h.at === 'body') return h.p;
      if (h.at === 'chest') return v3.add(pos.chest, m3.apply(W.chest, h.p));
      if (h.at === 'mouth') return v3.add(v3.add(eye, MOUTH), h.p);
      return v3.add(eye, h.p);
    };
    const arm = (s, side, h) => {
      const f = v3.norm(h.f);
      let t = v3.norm(h.t);
      t = v3.norm(v3.sub(t, v3.scale(f, v3.dot(t, f))));
      const palm = v3.scale(v3.norm(v3.cross(f, t)), side);
      // The object's centre is r off the palm; the grip point 2 cm off it; the wrist joint
      // behind the grip, back along the fingers.
      const grip = v3.sub(place(h), v3.scale(palm, Math.max(0, (h.r ?? 0.02) - 0.02)));
      const T = v3.sub(v3.sub(grip, v3.scale(f, 0.07)), v3.scale(palm, 0.02));
      const S = pos[`upperarm.${s}`];
      const l1 = v3.len(v3.sub(P(`lowerarm.${s}`), P(`upperarm.${s}`)));
      const l2 = v3.len(v3.sub(P(`wrist.${s}`), P(`lowerarm.${s}`)));
      const d = Math.min(v3.len(v3.sub(T, S)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(T, S));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const pole = h.pole ?? [side * 0.4, -1, -0.5];
      const bend = v3.norm(v3.sub(pole, v3.scale(dir, v3.dot(pole, dir))));
      const E = v3.add(S, v3.add(v3.scale(dir, a), v3.scale(bend, hh)));
      const ua = v3.norm(v3.sub(E, S)), la = v3.norm(v3.sub(T, E));
      W[`upperarm.${s}`] = rotMap(restDir(`upperarm.${s}`), [0, 0, 1], ua, la);
      // The forearm rolls with the hand: the thumb carried through the shortest turn from the
      // fingers onto the forearm (a thumb hint nearly along the forearm would flip the roll).
      const tf = m3.apply(rotFromTo(f, la), t);
      W[`lowerarm.${s}`] = rotMap(restDir(`lowerarm.${s}`), restThumb(side), la, tf);
      W[`wrist.${s}`] = rotMap(restDir(`wrist.${s}`), restThumb(side), f, t);
    };
    const hang = (s, side) => {
      // Hanging under gravity, whatever the trunk does (as the idle's arms).
      W[`clavicle.${s}`] = m3.mul(W.chest, Rz(-side * 6 * D));
      W[`upperarm.${s}`] = rotFromTo(restDir(`upperarm.${s}`), v3.norm([side * 0.13, -1, 0.03]));
      W[`lowerarm.${s}`] = rotFromTo(restDir(`lowerarm.${s}`), v3.norm([side * 0.07, -0.94, 0.3]));
      W[`wrist.${s}`] = rotFromTo(restDir(`wrist.${s}`), v3.norm([side * 0.02, -0.96, 0.27]));
    };
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const h = q[s];
      if (h) arm(s, side, h);
      else hang(s, side);
    }
    // Feet planted under the hips (two-bone IK), knees soft.
    for (const [s, side] of [['L', 1], ['R', -1]]) {
      const hip = v3.add(rootP, m3.apply(W.root, v3.sub(P(`upperleg.${s}`), P('root'))));
      const ankle = q.feet ? q.feet[s] : v3.add(P(`foot.${s}`), [side * 0.015, 0.003, 0.02]);
      const [l1, l2] = legLen(s);
      const d = Math.min(v3.len(v3.sub(ankle, hip)), l1 + l2 - 1e-4);
      const dir = v3.norm(v3.sub(ankle, hip));
      const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      const bend = v3.norm(v3.sub([side * 0.15, 0, 1], v3.scale(dir, v3.dot([side * 0.15, 0, 1], dir))));
      const knee = v3.add(hip, v3.add(v3.scale(dir, a), v3.scale(bend, hh)));
      W[`upperleg.${s}`] = rotFromTo(restDir(`upperleg.${s}`), v3.norm(v3.sub(knee, hip)));
      W[`lowerleg.${s}`] = rotFromTo(restDir(`lowerleg.${s}`), v3.norm(v3.sub(ankle, knee)));
      W[`foot.${s}`] = q.feet ? m3.mul(Ry(side * 4 * D), Rx(q.toe[s] * D)) : Ry(side * 9 * D);
    }
    const o = k * stride;
    out[o] = rootOff[0];
    out[o + 1] = rootOff[1];
    out[o + 2] = rootOff[2];
    BONES.forEach((b, bi) => out.set(quatFromM3(W[b]), o + 3 + bi * 4));
  }
  return { data: out, frames: n, speed: 0 };
}
