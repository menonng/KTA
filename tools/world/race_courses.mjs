// Bakes the night race courses (web/public/data/seoul.races.json) from the game's own lane graph:
//   node tools/world/race_courses.mjs            (from the repository root, Node 22+, web/npm ci done)
// Each course below is the shortest drive through its points (hand-picked on real
// arterials from a search for loops of 2-5 km). Run it again when the tiles or the lane plan change.
import fs from 'node:fs';
import path from 'node:path';
import { L, data, done, route } from './node_world.mjs';

/** Points [x, z] in the map frame (metres), driven in this order. */
const COURSES = [
  { id: 'sinchon', name: '신촌 한 바퀴', loop: true, via: [[1304, 131], [1599, 78], [1797, 209], [1712, 588], [1536, 912], [1337, 969], [1086, 666], [1022, 243]] },
  { id: 'yanghwa', name: '양화로 순환', loop: true, slow: true, via: [[-633, 511], [-443, 332], [-232, 366], [-214, 721], [-319, 1045], [-733, 1000], [-1021, 863], [-830, 693]] },
  { id: 'yeouido', name: '여의도 순환', loop: true, via: [[-567, 4094], [-696, 3953], [-445, 3783], [-221, 3834], [-58, 4027], [244, 4402], [72, 4419], [-497, 4139]] },
  { id: 'dangsan', name: '당산 심야선', loop: true, via: [[-2471, 3219], [-2105, 2649], [-1748, 2878], [-1769, 3447], [-1807, 3912], [-2107, 4058], [-2613, 3869], [-2541, 3492]] },
  { id: 'mapo', name: '마포대교 직선', loop: false, via: [[0, 3400], [1400, 2300], [2080, 1690]] },
  { id: 'jeungsan', name: '증산 야간선', loop: false, via: [[-750, -5900], [-900, -5000], [-1100, -3500], [-1900, -2400]] },
];

/** Lanes passing within r of a point: the nearest place on each. */
function near(x, z, r, slow) {
  const out = [];
  L.forEach((l, i) => {
    if (l.busOnly || l.tunnel || (l.vmax < 9 && !slow)) return;
    let q = null;
    for (let k = 0; k + 3 < l.pts.length; k += 2) {
      const ax = l.pts[k], az = l.pts[k + 1], dx = l.pts[k + 2] - ax, dz = l.pts[k + 3] - az, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * u - x, az + dz * u - z);
      if (d < r && (!q || d < q.d)) q = { lane: i, s: l.cum[k >> 1] + u * Math.sqrt(l2), d };
    }
    if (q) out.push(q);
  });
  return out.sort((a, c) => a.d - c.d).slice(0, 14);
}
const memo = new Map();
function leg(a, c) {
  if (a.lane === c.lane && c.s > a.s + 5) return { m: c.s - a.s, p: [] };
  const k = a.lane * 1e6 + c.lane;
  if (!memo.has(k)) memo.set(k, route(L, a.lane, c.lane, 4000));
  const p = memo.get(k);
  if (!p) return null;
  let m = L[a.lane].len - a.s + c.s;
  for (let i = 0; i < p.length - 1; i++) m += L[p[i]].len;
  return { m, p };
}
function solve(c) {
  const sets = c.via.map(([x, z]) => near(x, z, 25, c.slow).length ? near(x, z, 25, c.slow) : near(x, z, 60, c.slow));
  let best = null;
  for (const s0 of sets[0]) {
    let front = [{ at: s0, m: 0, path: [s0.lane] }];
    for (const S of [...sets.slice(1), ...(c.loop ? [[s0]] : [])]) {
      const nf = [];
      for (const e of S) {
        let q = null;
        for (const f of front) {
          const r = leg(f.at, e);
          if (r && (!q || f.m + r.m < q.m)) q = { at: e, m: f.m + r.m, path: [...f.path, ...r.p] };
        }
        if (q) nf.push(q);
      }
      front = nf;
    }
    for (const f of front) if (!best || f.m < best.m) best = { ...f, from: s0 };
  }
  if (!best) return null;
  const pts = [];
  best.path.forEach((li, n) => {
    const l = L[li];
    for (let i = 0; i < l.pts.length; i += 2) {
      const s = l.cum[i >> 1];
      if (n === 0 && s < best.from.s) continue;
      if (n === best.path.length - 1 && s > best.at.s) break;
      const q = pts[pts.length - 1];
      if (!q || Math.hypot(q[0] - l.pts[i], q[1] - l.pts[i + 1]) > 0.6) pts.push([l.pts[i], l.pts[i + 1]]);
    }
  });
  if (c.loop) pts.push([...pts[0]]);
  return pts;
}
/** Points that matter within `tol` metres (Douglas-Peucker). */
function thin(p, tol) {
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const go = (a, c) => {
    let m = 0, mi = -1;
    const dx = p[c][0] - p[a][0], dz = p[c][1] - p[a][1], l = Math.hypot(dx, dz);
    for (let i = a + 1; i < c; i++) {
      const d = l < 1e-6 ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : Math.abs((p[i][0] - p[a][0]) * dz - (p[i][1] - p[a][1]) * dx) / l;
      if (d > m) [m, mi] = [d, i];
    }
    if (m > tol) {
      keep[mi] = 1;
      go(a, mi);
      go(mi, c);
    }
  };
  go(0, p.length - 1);
  return p.filter((_, i) => keep[i]);
}
const out = [];
for (const c of COURSES) {
  const full = solve(c);
  if (!full) {
    console.log(c.id, 'no way through its points');
    continue;
  }
  const pts = thin(full, 0.35);
  let m = 0;
  for (let i = 1; i < pts.length; i++) m += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  console.log(c.id, c.name, `${Math.round(m)} m`, `${pts.length} points`, `start ${pts[0].map(Math.round)}`);
  out.push({ id: c.id, name: c.name, loop: c.loop, m: Math.round(m), pts: pts.flatMap((q) => q.map((v) => +v.toFixed(1))) });
}
fs.writeFileSync(path.join(data, 'seoul.races.json'), JSON.stringify({ courses: out }));
done();
