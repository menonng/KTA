// The check of planclash.mjs (bundled and run in Node; see there).
import { Ride } from '../../web/src/sim/metro';
import { RailNet, hopPath, type Path } from '../../web/src/sim/metroroute';
import { BY_HAND } from '../../web/src/sim/railclear';
import { boot } from './stationhalls.entry';

/** The tube round the car floor: the bed, the roof (render/ridetunnel.ts). */
const LOW = -1.4, HIGH = 4.5, WALL = 2.3;

interface Hop { tag: string; line: number; a: any; b: any; P: Path; k0: number; k1: number }
/** A stretch of one path (samples k0 to k1) that something is in the way of: how low or how high its floor would have to be. */
interface Need { h: Hop; k0: number; k1: number; below: number; above: number }

export function run(web: string, tc = '', _out = '', plans_ = '') {
  const { game, st, scene } = boot(web, tc, plans_);
  const ride: any = new Ride(scene, st, 0, () => ({ x: 0, z: 0, y: 0, yaw: 0, v: 0, u: 0, seed: 0.5, scale: 1 }) as any, () => game.rails(), () => game.rail_tracks());
  const B = st.boxes, net = new RailNet(game.rails()!, game.rail_tracks()!);
  if (process.env.FIX) net.clear = BY_HAND.map((r) => r.slice());
  const S = game.under_spaces(), T = game.under_space_tags(), C = 100;
  const cell = new Map<string, number[]>();
  for (let q = 0; q * 11 < S.length; q++) {
    const r = Math.hypot(S[q * 11 + 4], S[q * 11 + 5]) + 8, x = S[q * 11 + 1], z = S[q * 11 + 2];
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) (cell.get(i + ',' + j) ?? cell.set(i + ',' + j, []).get(i + ',' + j)!).push(q);
  }
  // (what a tube is drawn as at sample k: nothing in the open)
  const tube = (P: Path, k: number) => P.y[k] < -2.5;
  const reach = (P: Path, k: number) => [Math.min(0, P.ut[k]) - WALL, Math.max(0, P.ut[k]) + WALL];
  const look = (say: boolean) => {
    const hops: Hop[] = [], seen = new Set<string>();
    let steep = 0;
    B.forEach((s: any, b: number) => {
      for (const i of [0, 1].filter((i) => s.one === undefined || s.one === i)) {
        const h = ride.hopFrom(b, i, s.line);
        if (h.nb === b) continue;
        const N = B[h.nb], key = [b, h.nb].sort((p, q) => p - q).join() + s.line, hp = hopPath(net, s, i, N, h.ni), P = hp.path, tag = `${s.name}-${N.name}(${s.line})`;
        let g = 0, at = 0;
        for (let k = 5; k < P.n; k++) if (!P.held[k]) { const v = Math.abs(P.y[k] - P.y[k - 5]) / (5 * P.step); if (v > g) (g = v), (at = k); }
        steep = Math.max(steep, g);
        if (say && g > 0.045) console.log('steep', tag, g.toFixed(3), 'at', P.x[at].toFixed(0), P.z[at].toFixed(0), 'floors', s.y0.toFixed(1), N.y0.toFixed(1));
        if (seen.has(key)) continue;
        seen.add(key);
        // (behind the stop at either end another run takes over: its tail there is not looked at)
        hops.push({ tag, line: s.line, a: s, b: N, P, k0: Math.max(0, Math.round((hp.sA - s.hz - 20) / P.step)), k1: Math.min(P.n, Math.round((hp.sB + N.hz + 20) / P.step)) });
      }
    });
    // the stations' rooms
    const rooms: { n: Need; what: string }[] = [];
    for (const h of hops) {
      const P = h.P, open = new Map<number, Need>();
      for (let k = h.k0; k < h.k1; k++) {
        if (P.held[k] || !tube(P, k)) continue;
        const near = cell.get(Math.floor(P.x[k] / C) + ',' + Math.floor(P.z[k] / C));
        if (!near) continue;
        const u = P.ut[k], c = Math.cos(P.yaw[k]), n = Math.sin(P.yaw[k]);
        // (the two tracks, as wide as the cars: a platform or a hall may stand right beside them)
        for (const e of [-1.5, 0, 1.5, u - 1.5, u, u + 1.5]) {
          const x = P.x[k] + e * c, z = P.z[k] - e * n;
          if (!near.some((q) => Math.hypot(S[q * 11 + 1] - x, S[q * 11 + 2] - z) < S[q * 11 + 4] + S[q * 11 + 5])) continue;
          const at = game.under_rooms_at(x, z);
          for (let o = 0; o < at.length; o += 3) {
            const q = at[o], f = at[o + 1], top = f + at[o + 2];
            if (Math.min(P.y[k] + HIGH, top) - Math.max(P.y[k] + LOW, f) < 0.15) continue;
            const N = open.get(q);
            if (N && k - N.k1 < 4) (N.k1 = k), (N.below = Math.min(N.below, f - HIGH)), (N.above = Math.max(N.above, top - LOW));
            else {
              const M = { h, k0: k, k1: k, below: f - HIGH, above: top - LOW };
              open.set(q, M);
              rooms.push({ n: M, what: `line ${T[q * 7]} kind ${S[q * 11]} floor ${f.toFixed(1)}` });
            }
          }
        }
      }
    }
    // the other lines' tubes
    const grid = new Map<string, [number, number][]>(), G = 20, tubes: [Need, Need][] = [];
    hops.forEach((h, n) => { for (let k = h.k0; k < h.k1; k++) if (tube(h.P, k)) { const key = Math.floor(h.P.x[k] / G) + ',' + Math.floor(h.P.z[k] / G); (grid.get(key) ?? grid.set(key, []).get(key)!).push([n, k]); } });
    hops.forEach((h, n) => {
      const P = h.P, open = new Map<number, [Need, Need]>();
      for (let k = h.k0; k < h.k1; k++) {
        if (!tube(P, k)) continue;
        const gx = Math.floor(P.x[k] / G), gz = Math.floor(P.z[k] / G);
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [m, q] of grid.get(gx + i + ',' + (gz + j)) ?? []) {
          const H = hops[m], O = H.P;
          // (two lines' trains at one platform come out of it in one tunnel)
          if (m <= n || H.line === h.line || (P.held[k] && O.held[q]) || [h.a, h.b].some((b) => [H.a, H.b].some((c) => Math.hypot(b.cx - c.cx, b.cz - c.cz) < 5 && b.y0 === c.y0 && Math.hypot(b.cx - P.x[k], b.cz - P.z[k]) < 600))) continue;
          if (Math.abs(O.y[q] - P.y[k]) >= HIGH - LOW - 0.1) continue;
          const dx = O.x[q] - P.x[k], dz = O.z[q] - P.z[k], d = Math.hypot(dx, dz), da = P.yaw[k] - O.yaw[q];
          const [a0, a1] = reach(P, k), [b0, b1] = reach(O, q), lat = dx * Math.cos(P.yaw[k]) - dz * Math.sin(P.yaw[k]);
          const [c0, c1] = Math.cos(da) >= 0 ? [lat + b0, lat + b1] : [lat - b1, lat - b0];
          if (Math.abs(Math.sin(da)) > 0.35 ? d > 7 : !(c0 < a1 - 0.3 && c1 > a0 + 0.3 && d < 14)) continue;
          let e = open.get(m);
          const ha = HIGH - LOW;
          if (!e || k - e[0].k1 > 6) open.set(m, (e = [{ h, k0: k, k1: k, below: 1e9, above: -1e9 }, { h: H, k0: q, k1: q, below: 1e9, above: -1e9 }])), tubes.push(e);
          const [u, v] = e;
          u.k1 = k; v.k0 = Math.min(v.k0, q); v.k1 = Math.max(v.k1, q);
          u.below = Math.min(u.below, O.y[q] - ha); u.above = Math.max(u.above, O.y[q] + ha);
          v.below = Math.min(v.below, P.y[k] - ha); v.above = Math.max(v.above, P.y[k] + ha);
        }
      }
    });
    return { hops, rooms, tubes, steep };
  };
  // How steep a path gets when it gives way, and which way is easier.
  const MARGIN = 0.4, TOP = -0.9 - HIGH;
  const ways = (n: Need) => {
    const P = n.h.P, out: { cost: number; row: number[] }[] = [], mid = (n.k0 + n.k1) >> 1;
    let r = 0;
    for (let k = n.k0; k <= n.k1; k++) r = Math.max(r, Math.hypot(P.x[k] - P.x[mid], P.z[k] - P.z[mid]));
    const gap = (from: number, d: number) => { let k = from; while (k >= 0 && k < P.n && !P.held[k]) k += d; return k; };
    const a = gap(n.k0, -1), b = gap(n.k1, 1);
    for (const [way, y] of [[-1, n.below - MARGIN], [1, n.above + MARGIN]]) {
      if (way > 0 && y > TOP) continue;
      const g = Math.max(a >= 0 ? Math.max(0, (P.y[a] - y) * -way) / Math.max(1, (n.k0 - a) * P.step - 8) : 0, b < P.n ? Math.max(0, (P.y[b] - y) * -way) / Math.max(1, (b - n.k1) * P.step - 8) : 0);
      out.push({ cost: g + Math.abs(y - P.y[mid]) * 1e-4, row: [n.h.line, Math.round(P.x[mid]), Math.round(P.z[mid]), Math.ceil(r + 8), way, Math.round(y * 10) / 10] });
    }
    return out;
  };
  if (process.env.FIX) {
    for (let round = 0; round < 14; round++) {
      const f = look(false), rows: { cost: number; row: number[] }[] = [];
      for (const q of f.rooms) { const w = ways(q.n).sort((a, b) => a.cost - b.cost)[0]; if (w && w.cost < 0.12) rows.push(w); }
      for (const [u, v] of f.tubes) { const w = [...ways(u), ...ways(v)].sort((a, b) => a.cost - b.cost)[0]; if (w && w.cost < 0.12) rows.push(w); }
      console.log('round', round, 'rooms', f.rooms.length, 'tubes', f.tubes.length, 'rows', net.clear.length, 'steepest', f.steep.toFixed(3));
      if (!rows.length) break;
      const before = JSON.stringify(net.clear);
      for (const { row } of rows) {
        const old = net.clear.find((o) => o[0] === row[0] && o[4] === row[4] && Math.hypot(o[1] - row[1], o[2] - row[2]) < 25);
        if (!old) net.clear.push(row);
        else (old[3] = Math.max(old[3], row[3])), (old[5] = row[4] < 0 ? Math.min(old[5], row[5]) : Math.max(old[5], row[5]));
      }
      if (JSON.stringify(net.clear) === before) break;
    }
    console.log('ROWS\n' + net.clear.slice(BY_HAND.length).map((r) => `  [${r.join(', ')}],`).join('\n'));
  }
  const f = look(true);
  const m = (n: Need) => ((n.k1 - n.k0 + 1) * n.h.P.step).toFixed(0) + ' m';
  if (process.env.LIST) {
    for (const { n, what } of f.rooms) console.log('room', n.h.tag, 'in', what, 'at', n.h.P.x[n.k0].toFixed(0), n.h.P.z[n.k0].toFixed(0), m(n), 'floor', n.h.P.y[n.k0].toFixed(1), 'may be', n.below.toFixed(1), n.above.toFixed(1));
    for (const [u, v] of f.tubes) console.log('tube', u.h.tag, v.h.tag, 'at', u.h.P.x[u.k0].toFixed(0), u.h.P.z[u.k0].toFixed(0), m(u), 'floors', u.h.P.y[u.k0].toFixed(1), v.h.P.y[v.k0].toFixed(1));
  }
  console.log(`paths ${f.hops.length}, rooms cut ${f.rooms.length}, tubes meeting ${f.tubes.length}, steepest ${f.steep.toFixed(3)}`);
  console.log('bad', f.rooms.length + f.tubes.length);
}
