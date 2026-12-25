// The check of plantrains.mjs (bundled and run in Node; see there).
import { Ride } from '../../web/src/sim/metro';
import { RailNet, carArc, hopPath, carPoseAt } from '../../web/src/sim/metroroute';
import { boxToLocal, boxToWorld, doorLz } from '../../web/src/sim/boxline';
import { doorX, edgeOf } from '../../web/src/sim/platform';
import { boot } from './stationhalls.entry';

const turn = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function run(web: string, tc = '', _out = '', plans_ = '') {
  const { game, st, scene } = boot(web, tc, plans_);
  const ride: any = new Ride(scene, st, 0, () => ({ x: 0, z: 0, y: 0, yaw: 0, v: 0, u: 0, seed: 0.5, scale: 1 }) as any, () => game.rails(), () => game.rail_tracks());
  const B = st.boxes, net = new RailNet(game.rails()!, game.rail_tracks()!);
  let bad = 0, planned = 0, doors = 0;
  const fail = (s: string) => { bad++; console.log('BAD', s); };
  const tracks = (b: any) => [0, 1].filter((i) => b.one === undefined || b.one === i);
  B.forEach((s: any, b: number) => {
    if (s.edge === undefined) return;
    planned++;
    for (const i of tracks(s)) {
      const side = ride.platSide(s, i), D = doorX(s, i);
      let blind = 0, off = 0, over = 0;
      for (let c = 0; c < s.ncar; c++) {
        ride.carPose(b, i, c, s.stopZ);
        const p = { ...ride.pose }, at = (x: number, z: number) => [p.x + x * Math.cos(p.yaw) + z * Math.sin(p.yaw), p.z - x * Math.sin(p.yaw) + z * Math.cos(p.yaw)];
        for (const d of [-7.5, -2.5, 2.5, 7.5]) {
          doors++;
          // (somewhere across the doorway a person can step out: beside a column or the foot of a stair, not all of it)
          const [x, z] = at(side * 2.6, d);
          if (![0, -0.35, 0.35].some((e) => {
            const [px, pz] = at(side * 2.6, d + e), [u, v, f] = game.under_point(px, pz, s.y0 + 0.3, 0.27);
            return Math.hypot(u - px, v - pz) < 0.06 && Math.abs(f - s.y0) < 0.18;
          })) { blind++; if (process.env.NAME === s.name) console.log('  door', i, c, d, 'at', x.toFixed(2), z.toFixed(2), 'floor', s.y0.toFixed(2)); }
          // the screen door it stands at: the nearest middle of a 5 m module
          const k = s.stopZ - s.ncar * 10 + c * 20 + 10 + s.run[i] * d, [mx, mz] = boxToWorld(s, D, doorLz(s, D, k)), [ex, ez] = at(side * 1.85, d);
          off = Math.max(off, Math.hypot(ex - mx, ez - mz));
        }
        for (let z = -9.75; z <= 9.75; z += 1.5) {
          const [x, w] = at(side * 1.56, z), lx = Math.abs(boxToLocal(s, x, w)[0]);
          over = Math.max(over, s.side ? lx - edgeOf(s) : edgeOf(s) - lx);
        }
      }
      if (blind) fail(`${s.name} ${s.line} track ${i}: ${blind} doors open on no floor`);
      if (off > 0.4) fail(`${s.name} ${s.line} track ${i}: a door ${off.toFixed(2)} m from its screen door`);
      // (the edge of a curve is laid in straight pieces: a car may reach over a corner of it, short of the screen doors' frames)
      if (over > 0.12) fail(`${s.name} ${s.line} track ${i}: a car ${over.toFixed(2)} m over the platform`);
    }
  });
  // the runs between stations
  let tight = 1e9, runs = 0, none = 0, worst = 0;
  B.forEach((s: any, b: number) => {
    for (const i of tracks(s)) {
      const h = ride.hopFrom(b, i, s.line);
      if (h.nb === b) { none++; continue; }
      const N = B[h.nb];
      if (s.edge === undefined && N.edge === undefined && !process.env.ALL) continue;
      runs++;
      const tag = `${s.name} -> ${N.name} (${s.line}) track ${i} -> ${h.ni}`;
      if (N.one !== undefined && N.one !== h.ni) fail(`${tag}: no such track`);
      const hp = hopPath(net, s, i, N, h.ni), P = hp.path;
      if (P.fallback) console.log('no track', tag);
      let jump = 0, yaw = 0;
      for (const [q, k, s0] of [[s, i, hp.sA], [N, h.ni, hp.sB]] as [any, number, number][]) {
        for (let c = 0; c < q.ncar; c++) {
          ride.carPose(B.indexOf(q), k, c, q.stopZ);
          const p = carPoseAt(P, s0 + carArc(q, k, c) * q.run[k]);
          jump = Math.max(jump, Math.hypot(p.x - ride.pose.x, p.z - ride.pose.z));
          yaw = Math.max(yaw, turn(p.yaw, ride.pose.yaw));
        }
      }
      // the tightest bend, over 10 m
      let bend = 0, where = 0;
      const n10 = Math.max(1, Math.round(10 / P.step));
      for (let k = 0; k + n10 < P.n; k++) { const t = turn(P.yaw[k + n10], P.yaw[k]); if (t > bend) (bend = t), (where = k * P.step); }
      worst = Math.max(worst, jump);
      tight = Math.min(tight, 10 / bend);
      if (jump > 0.1 || yaw > 0.03) fail(`${tag}: at the platform ${jump.toFixed(2)} m off, turned ${yaw.toFixed(3)}`);
      if (bend > 10 / 30) fail(`${tag}: a bend of ${(10 / bend).toFixed(0)} m at ${where.toFixed(0)} of ${P.len.toFixed(0)} (stops at ${hp.sA.toFixed(0)}, ${hp.sB.toFixed(0)})`);
    }
  });
  // where the trains of a line go, from its first box on
  for (const line of [2, 6]) {
    const b0 = B.findIndex((q: any) => q.line === line);
    if (b0 < 0) continue;
    let b = b0, i = tracks(B[b])[0], dir: number | undefined;
    const way = [B[b].name];
    for (let k = 0; k < 60; k++) {
      const h = ride.hopFrom(b, i, line, dir);
      b = h.nb; i = h.ni; dir = h.seqDir;
      way.push(B[b].name + (h.terminal ? '*' : ''));
    }
    console.log(`line ${line}:`, way.join(' '));
  }
  console.log('platforms from plans', planned, 'doors', doors, 'runs', runs, 'ends of the line', none, 'furthest from its place at a platform', worst.toFixed(2), 'm, tightest bend', tight.toFixed(0), 'm  bad', bad);
}
