// How high the hand-built buildings stand, against the map's outlines they replace.
//   node tools/heroes/roofs.mjs <map.jsonl> [id prefix]
// For each outline: its height in the map, then of the building over it the height that covers most of the plan
// (within 1.5 m), the height a tenth of the plan is over, and the share of the plan that is built on.
const { readFileSync } = (globalThis as any).process.getBuiltinModule('node:fs');
import { HEROES } from '../../web/src/render/heroes/places';
import { build } from '../../web/src/render/heroes/build';

const [, , file, only = ''] = (globalThis as any).process.argv;
type B = { f: string; i: number; h: number; lv: number; p: [number, number][] };
const all: B[] = readFileSync(file, 'utf8').split('\n').filter((l: string) => l.startsWith('{"t":"b"')).map((l: string) => JSON.parse(l));
const inside = (p: [number, number][], x: number, z: number) => {
  let k = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) k = !k;
  return k;
};
const signs: any = { get: () => ({ u0: 0, v0: 0, u1: 1, v1: 1, w: 1, h: 1, a: 1, aspect: 4 }) };
for (const h of HEROES) {
  if (!h.id.startsWith(only)) continue;
  const b = await build({ id: h.id, of: h.of!, x: h.at[0][0], z: h.at[0][1], signs });
  if (b.err) { console.log(h.id, 'ERR', b.err.slice(0, 200)); continue; }
  // the highest thing over each square metre
  const G = new Map<string, number>();
  for (const [, a] of b.base) for (let t = 0; t < a.p.length; t += 9) {
    const q = [0, 3, 6].map((k) => [a.p[t + k] + h.at[0][0], a.p[t + k + 1], a.p[t + k + 2] + h.at[0][1]]);
    const x0 = Math.min(q[0][0], q[1][0], q[2][0]), x1 = Math.max(q[0][0], q[1][0], q[2][0]), z0 = Math.min(q[0][2], q[1][2], q[2][2]), z1 = Math.max(q[0][2], q[1][2], q[2][2]);
    const den = (q[1][2] - q[2][2]) * (q[0][0] - q[2][0]) + (q[2][0] - q[1][0]) * (q[0][2] - q[2][2]);
    if (Math.abs(den) < 1e-4) continue;
    for (let i = Math.ceil(x0 - 0.5); i + 0.5 <= x1; i++) for (let j = Math.ceil(z0 - 0.5); j + 0.5 <= z1; j++) {
      const x = i + 0.5, z = j + 0.5;
      const u = ((q[1][2] - q[2][2]) * (x - q[2][0]) + (q[2][0] - q[1][0]) * (z - q[2][2])) / den, v = ((q[2][2] - q[0][2]) * (x - q[2][0]) + (q[0][0] - q[2][0]) * (z - q[2][2])) / den;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const y = u * q[0][1] + v * q[1][1] + (1 - u - v) * q[2][1], k = `${i},${j}`;
      if (y > (G.get(k) ?? -9)) G.set(k, y);
    }
  }
  const done = new Set<B>();
  for (const [x, z] of h.at) {
    const o = all.filter((m) => Math.abs(m.p[0][0] - x) < 200 && !done.has(m) && inside(m.p, x, z));
    if (!o.length) console.log(h.id, 'no outline at', x, z);
    for (const m of o) {
      done.add(m);
      const X = m.p.map((q) => q[0]), Z = m.p.map((q) => q[1]), L: number[] = [];
      let n = 0;
      for (let i = Math.floor(Math.min(...X)); i < Math.max(...X); i++) for (let j = Math.floor(Math.min(...Z)); j < Math.max(...Z); j++) if (inside(m.p, i + 0.5, j + 0.5)) {
        n++;
        const y = G.get(`${i},${j}`);
        if (y !== undefined && y > 1) L.push(y);
      }
      L.sort((a, c) => a - c);
      let best = 0, at = 0;
      for (const y of L) { const c = L.filter((q) => q >= y && q < y + 1.5).length; if (c > best) (best = c), (at = y); }
      const r = (v: number) => v.toFixed(1);
      console.log(`${h.id} ${m.f.replace('seoul_', '').replace('.bin', '')}#${m.i} [${x}, ${z}] map ${m.h} (${m.lv}) roof ${r(at)} for ${Math.round((100 * best) / (L.length || 1))}% top ${r(L[Math.floor(L.length * 0.9)] ?? 0)} built ${Math.round((100 * L.length) / (n || 1))}%${Math.abs(at - m.h) > Math.max(2, m.h * 0.06) ? ' <<' : ''}`);
    }
  }
}
