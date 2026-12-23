// Where the repair and paint shop's booths stand (web/public/data/seoul.bodyshops.json), beside
// petrol stations (render/fuel.ts):
//   node tools/world/bodyshop_sites.mjs            (from the repository root, Node 22+, web/npm ci done)
// A booth needs free ground beside the canopy and a way in from the road wide enough for a car,
// with the pumps and price signs in place; shops keep 800 m from each other. play/bodyshop.ts checks
// the spot once more against what the game has built there.
// Output: [x, z, yaw, ...], yaw looking out of the booth's mouth. Run again after new tiles.
import fs from 'node:fs';
import path from 'node:path';
import { L, data, done, game } from './node_world.mjs';

/** Outer half width and half length of a booth (play/bodyshop.ts BOOTH), the gap between shops. */
const HW = 2.7, HL = 4.4, APART = 800;
const a = JSON.parse(fs.readFileSync(path.join(data, 'seoul.uses.json'), 'utf8')).fuel;
const stations = [];
for (let k = 0; k + 5 < a.length; k += 6) stations.push({ x: a[k], z: a[k + 1], yaw: a[k + 2], len: a[k + 3], dep: a[k + 4] });
const at = (o, lx, lz) => [o.x + Math.cos(o.yaw) * lx + Math.sin(o.yaw) * lz, o.z - Math.sin(o.yaw) * lx + Math.cos(o.yaw) * lz];
// the solid things of every station, as fuel.ts build() puts them
for (const s of stations) {
  const { len, dep } = s, hx = dep / 2, hz = len / 2, il = Math.min(len - 3, 7.5), out = [];
  for (const ix of dep >= 8 ? [-dep / 4, dep / 4] : [0]) out.push(...at(s, ix, 0), s.yaw, 0.62, il / 2, 1.9);
  out.push(...at(s, -hx + 1, hz - 0.3), s.yaw, 0.78, 0.2, 4.3);
  game.add_obstacles(new Float32Array(out));
}
const free = (x, z, r) => {
  if (game.ground_y(x, z) > 0.2 || game.ground_y(x, z) < -0.2) return false;
  const q = game.resolve_circle(x, z, r);
  return Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) < 1e-3;
};
/** The lanes round the station looked at (set in the loop below). */
let roads = L;
const laneD = (x, z) => {
  let m = 99;
  for (const l of roads) {
    for (let i = 0; i + 3 < l.pts.length; i += 2) {
      const dx = l.pts[i + 2] - l.pts[i], dz = l.pts[i + 3] - l.pts[i + 1], q = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - l.pts[i]) * dx + (z - l.pts[i + 1]) * dz) / q));
      m = Math.min(m, Math.hypot(l.pts[i] + dx * u - x, l.pts[i + 1] + dz * u - z));
    }
  }
  return m;
};
/** Metres a car (a circle of 1.15 m) drives from (x, z) to the nearest lane round what stands there, the booth itself included. */
function wayOut(x, z, booth) {
  const C = 1, seen = new Map([['0,0', 0]]), q = [[0, 0]];
  let head = 0;
  while (head < q.length) {
    const [i, j] = q[head++], m = seen.get(`${i},${j}`);
    if (m > 34) return null;
    const px = x + i * C, pz = z + j * C;
    if (laneD(px, pz) < 1.5) return m;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${i + di},${j + dj}`;
      if (seen.has(k)) continue;
      const nx = x + (i + di) * C, nz = z + (j + dj) * C;
      const dx = nx - booth.x, dz = nz - booth.z, lx = dx * Math.cos(booth.yaw) - dz * Math.sin(booth.yaw), lz = dx * Math.sin(booth.yaw) + dz * Math.cos(booth.yaw);
      if ((Math.abs(lx) < HW + 1.15 && Math.abs(lz) < HL + 1.15) || !free(nx, nz, 1.15)) continue;
      seen.set(k, m + C);
      q.push([i + di, j + dj]);
    }
  }
  return null;
}
const out = [];
let none = 0;
for (const s of stations) {
  roads = L.filter((l) => l.pts.some((v, i) => !(i & 1) && Math.hypot(v - s.x, l.pts[i + 1] - s.z) < 130));
  if (out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < APART) || laneD(s.x, s.z) > 60) continue;
  const list = [];
  for (let lx = -s.dep / 2 - 7; lx <= s.dep / 2 + 7; lx++)
    for (let lz = -s.len / 2 - 9; lz <= s.len / 2 + 9; lz++)
      for (let o = 0; o < 4; o++) {
        const hx = o % 2 ? HL : HW, hz = o % 2 ? HW : HL;
        if (Math.abs(lx) < s.dep / 2 + hx + 0.2 && Math.abs(lz) < s.len / 2 + hz + 0.2) continue;
        const [x, z] = at(s, lx, lz);
        list.push({ x, z, yaw: s.yaw + (o * Math.PI) / 2, d: Math.hypot(lx, lz) });
      }
  list.sort((p, q) => p.d - q.d);
  let best = null, tries = 0;
  for (const b of list) {
    if ((best && b.d > best.d + 3) || tries > 30) break;
    let ok = true;
    for (let u = -1; u <= 1 && ok; u += 0.5) for (let v = -1; v <= 1 && ok; v += 0.25) ok = free(...at(b, u * (HW - 0.4), v * (HL - 0.4)), 0.7);
    // straight ahead of the mouth: room to line up
    for (let v = 1.5; v <= 6 && ok; v += 0.75) for (const u of [-0.7, 0.7]) ok &&= free(...at(b, u, HL + v), 1.1);
    // off the carriageway: every corner and the mouth's sill well clear of the lanes
    if (ok) for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) ok &&= laneD(...at(b, u * HW, v * (HL + 0.5))) > 3.4;
    if (!ok) continue;
    tries++;
    const m = wayOut(...at(b, 0, HL + 2.4), b);
    if (m === null) continue;
    const score = m + b.d;
    if (!best || score < best.score) best = { ...b, m, score };
  }
  if (best) out.push(best);
  else none++;
}
const pts = out.flatMap((o) => [+o.x.toFixed(2), +o.z.toFixed(2), +Math.atan2(Math.sin(o.yaw), Math.cos(o.yaw)).toFixed(4)]);
fs.writeFileSync(path.join(data, 'seoul.bodyshops.json'), JSON.stringify({ shops: pts }));
console.log(out.length, 'shops,', none, 'stations without room;', 'way to the lane', out.map((o) => o.m.toFixed(0)).join(' '));
for (const o of out) if (Math.hypot(o.x, o.z) < 2200) console.log(o.x.toFixed(1), o.z.toFixed(1), o.yaw.toFixed(2));
done();
