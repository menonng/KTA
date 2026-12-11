// Swimming clips for the protagonist, made here in code (no capture data) and appended to his
// animation texture the first time he goes into the water (HumanKind.addClips):
//
//   swim   front crawl: alternate overarm strokes (pull under the body, high-elbow recovery over
//          the back), a six-beat flutter kick with pointed toes, the body rolling to the stroking
//          side and the head turned up to breathe. Drawn with the whole body pitched flat
//          (HeroPose.pitch about 1.4 rad), so "up" in the clip is ahead in the water.
//   tread  treading water upright: hands sculling flat to and fro in front, legs in an eggbeater.
//   dive   under water: a breaststroke pull (arms sweep out and back to the thighs, glide, recover
//          along the chest) with a dolphin kick of both legs together.
//
// The clips are written in the same form as the baked ones (root offset + one model-space
// rotation per bone per frame, relative to the rest pose); see HumanKind.bake.
import * as THREE from 'three';
import type { HumanKind } from './humans';

const FPS = 30;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

type Pose = (u: number) => { q: THREE.Quaternion[]; root: [number, number, number] };

/** Bone indices (people.json bone order). */
const B = { root: 0, spineLow: 1, spineMid: 2, chest: 3, neck: 4, head: 5, clavL: 6, uaL: 7, laL: 8, wrL: 9, clavR: 10, uaR: 11, laR: 12, wrR: 13, ulL: 14, llL: 15, ftL: 16, ulR: 17, llR: 18, ftR: 19 };

const ax = (a: THREE.Vector3, ang: number) => new THREE.Quaternion().setFromAxisAngle(a, ang);

function makePoser(kind: HumanKind) {
  const pv = (b: number) => kind.pivot(b);
  const dir = (a: number, b: number) => pv(b).sub(pv(a)).normalize();
  const rest = {
    uaL: dir(B.uaL, B.laL), laL: dir(B.laL, B.wrL),
    uaR: dir(B.uaR, B.laR), laR: dir(B.laR, B.wrR),
  };
  /** Global rotations of upper arm, forearm (and hand) pointing along u and f. */
  const arm = (side: 'L' | 'R', u: THREE.Vector3, f: THREE.Vector3): [THREE.Quaternion, THREE.Quaternion] => {
    const ru = side === 'L' ? rest.uaL : rest.uaR, rl = side === 'L' ? rest.laL : rest.laR;
    const qu = new THREE.Quaternion().setFromUnitVectors(ru, u.clone().normalize());
    // the forearm turned on from the upper arm's frame by the least rotation (no twist at the elbow)
    const cur = rl.clone().applyQuaternion(qu);
    const ql = new THREE.Quaternion().setFromUnitVectors(cur, f.clone().normalize()).multiply(qu);
    return [qu, ql];
  };
  return { arm };
}

/** Direction in the body's sagittal plane: t = 0 up (overhead), pi/2 forward, pi down, 3pi/2 back; `lat` outwards. */
const sag = (t: number, lat: number, side: number) => new THREE.Vector3(side * lat, Math.cos(t), Math.sin(t)).normalize();

function clips(kind: HumanKind): Record<string, { frames: number; speed: number; pose: Pose }> {
  const { arm } = makePoser(kind);
  const n = kind.nb;
  const base = () => Array.from({ length: n }, () => new THREE.Quaternion());

  const swim: Pose = (u) => {
    const q = base();
    const ph = u * Math.PI * 2;
    // roll to the side of the arm that is pulling (about the long axis, standing frame's Y)
    const roll = ax(Y, 0.38 * Math.sin(ph));
    for (const [side, s, off] of [['L', 1, 0], ['R', -1, Math.PI]] as const) {
      const t = (ph + off) % (Math.PI * 2);
      // the pull (under the body, through "forward") takes 60 % of the cycle
      const tt = t < Math.PI * 1.2 ? (t / (Math.PI * 1.2)) * Math.PI : Math.PI + ((t - Math.PI * 1.2) / (Math.PI * 0.8)) * Math.PI;
      const rec = tt > Math.PI;
      const lat = rec ? 0.18 + 0.55 * Math.sin(tt - Math.PI) : 0.1;
      const up = sag(tt, lat, s);
      const bend = rec ? 1.1 * Math.sin(tt - Math.PI) : 0.75 * Math.sin(tt);
      const fore = rec ? sag(tt - bend, lat * 1.4 + 0.2 * Math.sin(tt - Math.PI), s) : sag(tt + bend, 0.08, s);
      const [qu, ql] = arm(side, up, fore);
      const [iu, il, iw, ic] = side === 'L' ? [B.uaL, B.laL, B.wrL, B.clavL] : [B.uaR, B.laR, B.wrR, B.clavR];
      q[iu] = qu;
      q[il] = ql;
      // the hand flat and in line, the shoulder reaching on entry
      q[iw] = ql.clone().multiply(ax(X, 0.15));
      q[ic] = ax(Z, s * 0.18 * Math.cos(tt));
    }
    // flutter kick: three beats a stroke, from the hip, knees soft, toes pointed
    for (const [ul, ll, ft, off] of [[B.ulL, B.llL, B.ftL, 0], [B.ulR, B.llR, B.ftR, Math.PI]] as const) {
      const k = ph * 3 + off;
      const a = 0.28 * Math.sin(k);
      q[ul] = ax(X, a);
      q[ll] = ax(X, a + 0.18 + 0.2 * Math.max(0, Math.sin(k + 0.9)));
      q[ft] = ax(X, a + 1.25);
    }
    // the head up out of the water (the face forward when flat), turned to breathe on one side
    q[B.neck] = ax(X, -0.35).multiply(ax(Y, 0.5 * Math.max(0, Math.sin(ph - 0.6)) ** 2));
    q[B.head] = q[B.neck].clone().multiply(ax(X, -0.25));
    for (let b = 0; b < n; b++) q[b] = roll.clone().multiply(q[b]);
    return { q, root: [0, 0, 0] };
  };

  const tread: Pose = (u) => {
    const q = base();
    const ph = u * Math.PI * 2;
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      // upper arms out and a little forward, forearms forward and flat, sweeping in and out
      const sw = 0.45 * Math.sin(ph);
      const up = new THREE.Vector3(s * 0.85, -0.35, 0.35).applyAxisAngle(Y, s * sw * 0.5);
      const fore = new THREE.Vector3(s * 0.35, -0.12, 0.93).applyAxisAngle(Y, s * sw);
      const [qu, ql] = arm(side, up, fore);
      const [iu, il, iw] = side === 'L' ? [B.uaL, B.laL, B.wrL] : [B.uaR, B.laR, B.wrR];
      q[iu] = qu;
      q[il] = ql;
      q[iw] = ql.clone().multiply(ax(Z, -s * 0.5 * Math.cos(ph)));
    }
    // eggbeater: thighs forward and apart, shins circling in turn
    for (const [ul, ll, ft, s, off] of [[B.ulL, B.llL, B.ftL, 1, 0], [B.ulR, B.llR, B.ftR, -1, Math.PI]] as const) {
      const k = ph * 2 + off;
      q[ul] = ax(Z, s * 0.35).multiply(ax(X, -0.95 + 0.12 * Math.sin(k)));
      q[ll] = q[ul].clone().multiply(ax(X, 1.25 + 0.35 * Math.cos(k))).multiply(ax(Y, s * 0.4 * Math.sin(k)));
      q[ft] = q[ll].clone().multiply(ax(X, 0.5));
    }
    q[B.spineMid] = ax(X, 0.08);
    q[B.chest] = ax(X, 0.1);
    q[B.neck] = ax(X, -0.05);
    q[B.head] = ax(X, -0.12);
    // bobbing up and down a few centimetres with each beat
    return { q, root: [0, 0.03 * Math.sin(ph * 2), 0] };
  };

  const dive: Pose = (u) => {
    const q = base();
    // 0-0.4 pull out and back to the thighs, 0.4-0.65 glide, 0.65-1 recover along the chest
    for (const [side, s] of [['L', 1], ['R', -1]] as const) {
      let up: THREE.Vector3, fore: THREE.Vector3;
      if (u < 0.4) {
        const a = (u / 0.4) * Math.PI;
        up = new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0.15 * Math.sin(a));
        fore = new THREE.Vector3(s * Math.sin(a + 0.35 * Math.sin(a)), Math.cos(a + 0.35 * Math.sin(a)), 0.4 * Math.sin(a));
      } else if (u < 0.65) {
        up = new THREE.Vector3(s * 0.12, -1, -0.05);
        fore = new THREE.Vector3(s * 0.08, -1, 0.05);
      } else {
        const a = ((u - 0.65) / 0.35) * Math.PI;
        up = sag(Math.PI - a, 0.12, s);
        fore = sag(Math.PI - a - 1.3 * Math.sin(a), 0.05, s);
      }
      const [qu, ql] = arm(side, up, fore);
      const [iu, il, iw] = side === 'L' ? [B.uaL, B.laL, B.wrL] : [B.uaR, B.laR, B.wrR];
      q[iu] = qu;
      q[il] = ql;
      q[iw] = ql.clone();
    }
    // dolphin kick: both legs together, two beats a stroke
    const k = u * Math.PI * 4;
    for (const [ul, ll, ft] of [[B.ulL, B.llL, B.ftL], [B.ulR, B.llR, B.ftR]] as const) {
      const a = 0.25 * Math.sin(k);
      q[ul] = ax(X, a);
      q[ll] = ax(X, a + 0.25 + 0.3 * Math.max(0, Math.sin(k + 1.1)));
      q[ft] = ax(X, a + 1.3);
    }
    q[B.spineLow] = ax(X, -0.08 * Math.sin(k + 0.6));
    q[B.chest] = ax(X, 0.06 * Math.sin(k + 1.2));
    q[B.neck] = ax(X, -0.2);
    q[B.head] = ax(X, -0.3);
    return { q, root: [0, 0, 0] };
  };

  return {
    swim: { frames: 40, speed: 1.1, pose: swim },
    tread: { frames: 36, speed: 0, pose: tread },
    dive: { frames: 48, speed: 1.0, pose: dive },
  };
}

/** Append the swimming clips to `kind` (once; a no-op if it has them). */
export function addSwimClips(kind: HumanKind) {
  if (kind.clipFrames.swim !== undefined) return;
  const defs = clips(kind);
  const nb = kind.nb;
  const per = 3 + nb * 4;
  const total = Object.values(defs).reduce((s, d) => s + d.frames * per, 0);
  const data = new Float32Array(total);
  const out: Record<string, { frames: number; fps: number; variants: Record<string, { data: number; speed: number }> }> = {};
  let o = 0;
  for (const [name, d] of Object.entries(defs)) {
    out[name] = { frames: d.frames, fps: FPS, variants: { [kind.variant]: { data: o * 4, speed: d.speed } } };
    for (let f = 0; f < d.frames; f++) {
      const { q, root } = d.pose(f / d.frames);
      data.set(root, o);
      for (let b = 0; b < nb; b++) data.set([q[b].x, q[b].y, q[b].z, q[b].w], o + 3 + b * 4);
      o += per;
    }
  }
  kind.addClips({ animFormat: 'f32', clips: out }, data.buffer);
}
