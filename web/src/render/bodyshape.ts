// The build of the crowd's bodies (2026-12-25). The avatars the crowd is made from are broad:
// shoulders of 0.30 of the height on the women and 0.29 on the men, where the Size Korea survey has
// about 0.26 and 0.27, and thick necks and arms. Each body is brought in at load, in its rest
// pose: the vertices and the joints by the same rule, so that every clip, the clothes cut from the
// body (render/garment) and the ragdoll follow. Children keep their own build.

export interface Build {
  /** How far each shoulder and the arm on it comes in (m). */
  shoulder: number;
  /** Width of the neck, and of the arms about their bones, against the model's own. */
  neck: number;
  arm: number;
}
const WOMAN: Build = { shoulder: 0.026, neck: 0.86, arm: 0.88 };
const MAN: Build = { shoulder: 0.017, neck: 0.93, arm: 0.95 };
const HEAVY: Partial<Build> = { shoulder: 0.01, arm: 0.97 };
/** Bodies that want a build of their own. */
const OWN: Record<string, Partial<Build>> = {
  // (the padded and wool-coat bodies: most of their breadth is cloth)
  f_padding: { shoulder: 0.012, arm: 0.95 }, f_padding2: { shoulder: 0.012, arm: 0.95 }, m_padding: { shoulder: 0.01, arm: 0.97 },
};

export function buildOf(variant: string, sex: 'm' | 'f', style: string): Build | null {
  if (variant === 'hero' || style === 'child') return null;
  return { ...(sex === 'f' ? WOMAN : MAN), ...(style === 'heavy' ? HEAVY : {}), ...OWN[variant] };
}

const NECK = 4, ARMS = [[6, 7, 8, 9], [10, 11, 12, 13]];
const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Bring a body in: its rest vertices (x, y, z), joints (`piv`) and bone ends (`defs`), all in place. */
export function reshape(b: Build, pos: Float32Array, skin: Uint8Array, wts: Uint8Array, piv: number[], defs?: number[]) {
  const P = (k: number, src = piv) => [src[k * 3], src[k * 3 + 1], src[k * 3 + 2]];
  const [xs, ys] = [Math.abs(piv[21]), piv[22]], waist = piv[2 * 3 + 1];
  /** What a point of the trunk comes in by: nothing at the middle and the waist, all of it at the shoulder. */
  const trunk = (x: number, y: number) => b.shoulder * Math.min(1, Math.abs(x) / xs) * sstep(waist - 0.05, ys - 0.12, y);
  const joints = ARMS.map((a) => a.slice(1).map((k) => P(k)));
  const neck = P(NECK), head = P(NECK + 1);
  for (let v = 0; v < pos.length / 3; v++) {
    const o = v * 3;
    let x = pos[o], y = pos[o + 1], z = pos[o + 2];
    let arm = 0, nw = 0, limb = 0, side = 0;
    for (let i = 0; i < 4; i++) {
      const w = wts[v * 4 + i] / 255, k = skin[v * 4 + i];
      if (k === NECK) nw += w;
      for (let s = 0; s < 2; s++) {
        if (ARMS[s].includes(k) && k !== ARMS[s][0]) (arm += w), (side = s);
        // (the hands keep their size)
        if (k === ARMS[s][1] || k === ARMS[s][2]) limb += w;
      }
    }
    if (limb > 0.01) {
      // Towards the nearer of the two bones.
      const [a, e, h] = joints[side];
      let best = Infinity, c = a;
      for (const [p, q] of [[a, e], [e, h]]) {
        const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        const t = Math.min(1, Math.max(0, ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
        const n = [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], l = Math.hypot(x - n[0], y - n[1], z - n[2]);
        if (l < best) (best = l), (c = n);
      }
      // (all of it past the shoulder's round, none at the joint and at the wrist)
      const along = Math.hypot(x - a[0], y - a[1], z - a[2]), left = Math.hypot(x - h[0], y - h[1], z - h[2]);
      const k = 1 - (1 - b.arm) * limb * sstep(0.02, 0.12, along) * sstep(0.0, 0.06, left);
      (x = c[0] + (x - c[0]) * k), (y = c[1] + (y - c[1]) * k), (z = c[2] + (z - c[2]) * k);
    }
    if (nw > 0.01) {
      const t = Math.min(1, Math.max(0, (y - neck[1]) / Math.max(0.03, head[1] - neck[1])));
      const cz = neck[2] + (head[2] - neck[2]) * t, k = 1 - (1 - b.neck) * nw;
      x *= k;
      z = cz + (z - cz) * k;
    }
    const by = arm * b.shoulder + (1 - arm) * trunk(x, y);
    pos[o] = x - Math.sign(x) * by;
    pos[o + 1] = y;
    pos[o + 2] = z;
  }
  const move = (a: number[], i: number, onArm: boolean) => {
    a[i] -= Math.sign(a[i]) * (onArm ? b.shoulder : trunk(a[i], a[i + 1]));
  };
  for (let k = 0; k < piv.length / 3; k++) {
    if (k > 13) continue; // legs
    const on = ARMS.some((a) => a.indexOf(k) > 0), collar = k === 6 || k === 10;
    if (defs) {
      move(defs, k * 6, on);
      move(defs, k * 6 + 3, on || collar);
    }
    move(piv, k * 3, on);
  }
}
