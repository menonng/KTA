// Walks the planned stations with the game's own step, without a browser: from the street down every
// exit to a platform, back up again, and from every platform to every other.
//
//   ENTRY=planlegs.entry.ts node tools/checks/stationhalls.mjs all "out.json|-" [folder of plans]    KEYS=hongik,…: only these
//
// `stuck` must be 0 (a leg that has no way at all counts as `no way`, a height change over 0.6 m in one step as `jump`).
import { readFileSync, writeFileSync } from 'node:fs';
import { initSync } from '../../web/src/wasm/kta_wasm.js';
import { boot } from './stationhalls.entry';

type P3 = [number, number, number];

export function run(web: string, tc = '', out_ = '', plans_ = '') {
  const { game } = boot(web, tc, plans_);
  const mem: WebAssembly.Memory = (initSync({ module: new Uint8Array() } as any) as any).memory;
  const me = (): P3 => { const v = new Float32Array(mem.buffer, game.player_ptr(), 3); return [v[0], v[1], v[2]]; };
  const G = game.under_gate_pieces();
  for (let i = 0; i < G.length; i += 10) for (const k of [8]) if (G[i + k] >= 0) game.set_gate_open(G[i + k], true);
  const D = plans_ || `${web}/public/data/stations`, only = process.env.KEYS?.split(',');
  const list = JSON.parse(readFileSync(`${D}/index.json`, 'utf8')).filter((q: any) => !only || only.includes(q.key));
  const way = (a: P3, b: P3) => { const r = game.under_route(...a, ...b), o: P3[] = []; for (let i = 0; i < r.length; i += 3) o.push([r[i], r[i + 1], r[i + 2]]); return o; };
  const walk = (w: P3[]) => {
    let best = 1e9, idle = 0, m = 0, q = me();
    const jumps: number[][] = [];
    for (let i = 0; i < w.length;) {
      const p = me(), dx = w[i][0] - p[0], dz = w[i][2] - p[2], d = Math.hypot(dx, dz);
      if (d < 0.3) { i++; best = 1e9; idle = 0; continue; }
      if (d < best - 0.02) { best = d; idle = 0; } else if (++idle > 90) return { stuck: p.map((v) => +v.toFixed(2)), to: w[i].map((v) => +v.toFixed(2)), m, jumps };
      game.step(Math.min(0.05, d / 5), 1, dx / d, dz / d);
      const n = me(); m += Math.hypot(n[0] - q[0], n[2] - q[2]);
      if (Math.abs(n[1] - q[1]) > 0.6) jumps.push([...q, n[1]].map((v) => +v.toFixed(2)));
      q = n;
    }
    return { m, jumps, y: q[1] };
  };
  game.set_under_enabled(true);
  const all: any = {};
  let stuck = 0, none = 0, jump = 0, legs = 0;
  for (const { key, name } of list) {
    const plan = JSON.parse(readFileSync(`${D}/${key}.json`, 'utf8')), fl = new Map<string, any>(plan.floors.map((f: any) => [f.id, f]));
    const on = (f: any, x: number, z: number) => { let c = false; const o = f.outline; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if (o[i][1] > z !== o[j][1] > z && x < ((o[j][0] - o[i][0]) * (z - o[i][1])) / (o[j][1] - o[i][1]) + o[i][0]) c = !c; return c; };
    // standing places: a few on every platform floor
    const plats = plan.platforms.flatMap((p: any) => p.floors.map((id: string) => {
      const f = fl.get(id), A = p.axis, at: P3[] = [], len = A.slice(1).map((q: number[], i: number) => Math.hypot(q[0] - A[i][0], q[1] - A[i][1])), L = len.reduce((q: number, v: number) => q + v, 0);
      for (const t of [0.42, 0.55, 0.3, 0.7, 0.2, 0.8]) for (const u of [0, p.edge * 0.5, -p.edge * 0.5, p.edge + 1.5, -p.edge - 1.5]) {
        let i = 0, r = t * L;
        while (i < len.length - 1 && r > len[i]) r -= len[i++];
        const ax = (A[i + 1][0] - A[i][0]) / len[i], az = (A[i + 1][1] - A[i][1]) / len[i], x = A[i][0] + ax * r + az * u, z = A[i][1] + az * r - ax * u;
        // (not inside a lift's shaft, 1.2 m to each side)
        if (on(f, x, z) && !(plan.lifts ?? []).some((l: any) => Math.hypot(l.at[0] - x, l.at[1] - z) < 2)) at.push([x, f.y, z]);
      }
      // (a floor that lies to one side of the axis)
      for (let u = 2; !at.length && u < 40; u += 1) for (const t of [0.42, 0.55, 0.3, 0.7]) for (const v of [u, -u]) {
        let i = 0, r = t * L;
        while (i < len.length - 1 && r > len[i]) r -= len[i++];
        const ax = (A[i + 1][0] - A[i][0]) / len[i], az = (A[i + 1][1] - A[i][1]) / len[i], x = A[i][0] + ax * r + az * v, z = A[i][1] + az * r - ax * v;
        if (on(f, x, z)) at.push([x, f.y, z]);
      }
      return { n: `${p.line}/${id}`, at };
    }));
    const outs = plan.exits.map((e: any) => {
      const t = e.path[e.path.length - 1], b = e.path[e.path.length - 2], l = Math.hypot(b[0] - t[0], b[1] - t[1]), ex = (b[0] - t[0]) / l, ez = (b[1] - t[1]) / l, at: P3[] = [];
      for (const n of [Math.max(1, String(e.form ?? '').split('+').length)]) for (let k = 0; k < n; k++) { const s = e.w * ((k + 0.5) / n - 0.5); at.push([t[0] - ez * s + ex * 0.6, t[2] + ((b[2] - t[2]) * 0.6) / l, t[1] + ex * s + ez * 0.6]); }
      return { n: `exit ${e.no}`, at, street: (q: P3): P3 => {
        if (e.road) return [q[0] - ex * 2.4, t[2], q[2] - ez * 2.4];
        // straight out, or turned to the side where something stands in that line
        const free = (x: number, z: number) => { const a = Math.fround(x), b = Math.fround(z), r = game.resolve_circle(a, b, 0.35); return Math.hypot(r[0] - a, r[1] - b) < 0.01; };
        for (const t of [0, 0.45, -0.45, 0.9, -0.9]) {
          const dx = ex * Math.cos(t) - ez * Math.sin(t), dz = ez * Math.cos(t) + ex * Math.sin(t);
          if ([1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.6].every((d) => free(q[0] - dx * d, q[2] - dz * d))) return [q[0] - dx * 3.6, 0, q[2] - dz * 3.6];
        }
        return [q[0] - ex * 3.6, 0, q[2] - ez * 3.6];
      }, oneWay: /^(up|down)$/.test(e.form ?? '') ? e.form : '' };
    });
    const bad: any[] = [], t0 = performance.now();
    let m = 0, count = 0;
    /** The first way found between any two of the places. */
    const find = (A: P3[], B: P3[]) => { for (const a of A) for (const b of B) { const w = way(a, b); if (w.length) return { a, b, w }; } return null; };
    const leg = (n: string, A: any, B: any) => {
      count++;
      const f = find(A.at, B.at);
      if (!f) { none++; bad.push([n, 'no way', A.at.length, B.at.length, A.at[0], B.at[0]]); return false; }
      // (a place taken by eye may lie in a wall or just off the floor: the way starts and ends at the walkable spot nearest to it)
      if (f.w.length > 1) { f.w.pop(); f.b = f.w[f.w.length - 1]; }
      if (A.street) { const s = A.street(f.w[0]); if (s[1]) game.spawn_at(s[0], s[2], s[1]); else game.spawn(s[0], s[2]); } else game.place_under(f.w[0][0], f.w[0][2], f.w[0][1]);
      if (B.street) f.w.push(B.street(f.b));
      const r: any = walk(f.w), end = f.w[f.w.length - 1][1];
      m += r.m;
      if (r.stuck || Math.abs(r.y - end) > 0.7) { stuck++; bad.push([n, 'stuck', r.stuck ?? `ends at ${r.y}`, r.to ?? '', Math.round(r.m)]); }
      if (r.jumps.length) { jump++; bad.push([n, 'jump', r.jumps.slice(0, 3)]); }
      return true;
    };
    outs.forEach((o: any, i: number) => { const p = plats[i % plats.length]; 
      // (a lone escalator leads one way only)
      if (o.oneWay !== 'up') leg(`${o.n} > ${p.n}`, o, p);
      if (o.oneWay !== 'down') leg(`${p.n} > ${o.n}`, p, o);
    });
    for (const p of plats) for (const q of plats) if (p !== q) leg(`${p.n} > ${q.n}`, p, q);
    legs += count;
    all[key] = { count, m: Math.round(m), bad };
    console.log(key, name, 'legs', count, 'm', Math.round(m), 's', Math.round((performance.now() - t0) / 1000), 'faults', bad.length, bad.slice(0, 8).map((q) => JSON.stringify(q)).join(' '));
  }
  if (out_) writeFileSync(out_, JSON.stringify(all));
  console.log('stations', list.length, 'legs', legs, 'stuck', stuck, 'no way', none, 'jump', jump);
}
