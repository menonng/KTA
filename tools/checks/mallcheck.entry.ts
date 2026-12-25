import fs from 'node:fs';
import type { Surface } from '../../web/src/play/climb';
import * as M from '../../web/src/render/aqmall';
import { FLOORS, GROUND, HOTEL_Y, aqColliders, aqWorld } from '../../web/src/render/aqsite';

const inside = (p: Float32Array, x: number, z: number) => {
  let s = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) s = !s;
  return s;
};
const dist = (p: Float32Array, x: number, z: number) => {
  if (inside(p, x, z)) return 0;
  let m = Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const j = (i + 2) % p.length, ex = p[j] - p[i], ez = p[j + 1] - p[i + 1], t = Math.max(0, Math.min(1, ((x - p[i]) * ex + (z - p[i + 1]) * ez) / (ex * ex + ez * ez || 1)));
    m = Math.min(m, Math.hypot(p[i] + ex * t - x, p[i + 1] + ez * t - z));
  }
  return m;
};

const STEP = 0.2, U0 = -60, V0 = -26, W = 640, H = 230, R = 0.27, PASSES = 9, SLOW = 3;

export async function run() {
  const lanes = M.lanes(), sides = lanes.flatMap((l) => M.buildLane(l).sides), core = aqColliders([]);
  // the tower's boxes for the core's checks (lanecheck, drivecheck: PARKOBS=<file>)
  if (process.env.OBS) {
    fs.writeFileSync(process.env.OBS, Array.from({ length: core.length / 6 }, (_, i) => Array.from(core.slice(i * 6, i * 6 + 6)).join(' ')).join('\n') + '\n');
    console.log(`${core.length / 6} boxes written to ${process.env.OBS}`);
  }
  let wrong = 0;
  for (const k of [0, 1, 2, 3, 4, M.HOTEL_F]) {
    const best: number[] = [];
    let f!: M.Built;
    for (let w = 0; w < PASSES; w++) {
      const g = M.buildFloor(k);
      for (let i = 0; ; i++) {
        const t = performance.now(), r = g.next();
        best[i] = Math.min(best[i] ?? Infinity, performance.now() - t);
        if (r.done) {
          f = r.value;
          break;
        }
      }
    }
    const y = k === M.HOTEL_F ? HOTEL_Y : FLOORS[k];
    const walls = [...f.solids, ...sides].filter((s: Surface) => s.top > y + 0.45 && s.top - s.solid! <= y + 1.7);
    // where one can stand on this floor
    const free = new Uint8Array(W * H);
    for (let i = 0; i < W; i++)
      for (let j = 0; j < H; j++) {
        const [x, z] = aqWorld(U0 + i * STEP, V0 + j * STEP);
        if (k && !f.floors.some((s) => inside(s.pts, x, z))) continue;
        if (walls.some((s) => x > s.x0 - R && x < s.x1 + R && z > s.z0 - R && z < s.z1 + R && dist(s.pts, x, z) < R)) continue;
        let hit = false;
        for (let q = 0; !k && !hit && q < core.length; q += 6) {
          const dx = x - core[q], dz = z - core[q + 1], c = Math.cos(core[q + 2]), s = Math.sin(core[q + 2]);
          hit = Math.abs(dx * c - dz * s) < core[q + 3] + R && Math.abs(dx * s + dz * c) < core[q + 4] + R;
        }
        if (!hit) free[i * H + j] = 1;
      }
    // walked from the street, the escalators' head, the hotel's lift
    const from = k === 0 ? [-55, 0] : k === M.HOTEL_F ? [47.2, -2] : [3, -1.4], cell = (u: number, v: number) => Math.round((u - U0) / STEP) * H + Math.round((v - V0) / STEP);
    const seen = new Uint8Array(W * H), todo = [cell(from[0], from[1])];
    while (todo.length) {
      const c = todo.pop()!;
      if (c < 0 || c >= W * H || !free[c] || seen[c]) continue;
      seen[c] = 1;
      todo.push(c + 1, c - 1, c + H, c - H);
    }
    const near = (u: number, v: number, r: number) => {
      for (let a = -r; a <= r; a += STEP) for (let b = -r; b <= r; b += STEP) if (seen[cell(u + a, v + b)]) return true;
      return false;
    };
    const lost: string[] = [];
    if (k < M.HOTEL_F) for (const q of M.UNITS[k]) for (const d of [1.2, Math.abs(q.back - q.front) / 2]) if (!near((q.u0 + q.u1) / 2, q.front + Math.sign(q.back - q.front) * d, 1.3)) lost.push(`${q.name} ${d.toFixed(1)} m in`);
    for (const { a, b, floor } of lanes) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), eu = ((b[0] - a[0]) / l) * 0.6, ev = ((b[1] - a[1]) / l) * 0.6;
      if (floor === k && !near(a[0] - eu, a[1] - ev, 0.3)) lost.push(`escalator foot ${a}`);
      if (floor + 1 === k && !near(b[0] + eu, b[1] + ev, 0.3)) lost.push(`escalator head ${b}`);
    }
    for (const L of M.LIFTS) for (const s of L.stops) if (s.f === k && !near(L.u, L.v + s.side * 2, 0.4)) lost.push(`lift ${L.u}`);
    if (!k)
      for (const [ua, va, ub, vb, kind] of GROUND) {
        if (kind !== 'doors') continue;
        const l = Math.hypot(ub - ua, vb - va), eu = (ub - ua) / l, ev = (vb - va) / l, mu = (ua + ub) / 2 + eu * 1.05, mv = (va + vb) / 2 + ev * 1.05;
        for (const o of [-1, 1]) if (!near(mu - ev * o, mv + eu * o, 0.4)) lost.push(`doors ${ua},${va} side ${o}`);
      }
    const slow = best.filter((t) => t > SLOW).length;
    if (slow) console.log('  slow steps', best.map((t, i) => [i, +t.toFixed(1)]).filter((q) => q[1] > SLOW).join(' | '));
    wrong += lost.length + slow;
    console.log(`floor ${k}: ${f.tris} triangles, ${f.group.children.length} meshes, ${f.solids.length} walls, ${f.staff.length} staff, ${f.seats.length} seats, ${best.length} steps, longest ${Math.max(...best).toFixed(1)} ms, all ${best.reduce((a, b) => a + b, 0).toFixed(0)} ms${lost.length ? `, NOT REACHED: ${lost.join('; ')}` : ''}`);
  }
  console.log(wrong ? `${wrong} wrong` : 'ok');
  if (wrong) process.exitCode = 1;
}
