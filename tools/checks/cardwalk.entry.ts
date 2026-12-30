// The check of cardwalk.mjs (bundled and run in Node; see there).
import { Gates } from '../../web/src/play/gates';
import { TCard } from '../../web/src/play/tcard';
import { stationDef } from '../../web/src/sim/stations';
import { boot } from './stationhalls.entry';

type V3 = [number, number, number];

export function run(web: string, tc = '', _out = '', plans_ = '') {
  const { game, st } = boot(web, tc, plans_) as any;
  let bad = 0, walks = 0, taps = 0;
  const card: any = new TCard({} as any);
  card.sound = card.show = card.prompt = card.reach = () => {};
  let clock = 0;
  card.clock = () => ({ abs: clock / 2, hour: 12 });
  const log: string[] = [], tap = card.tap.bind(card);
  card.tap = (k: string, ...a: any[]) => { const r = tap(k, ...a); log.push(`${k} ${a[1]?.line} ${r.ok ? r.note || 'ok' : 'NO ' + r.note} ${card.balance}`); return r; };
  const gates: any = new Gates({ game, card, commuters: { list: [], setPlans() {} } as any, money: () => 0, pay: () => {} });
  gates.init(st);
  // (the core's way does not mind which way a lane runs; a walker reads its arrow)
  for (const l of gates.lanes) l.dirs = 3;
  for (const S of st.shapes) {
    const name = stationDef(game.map_name(S.name)).name;
    if (process.env.NAME && process.env.NAME !== name) continue;
    const fail = (s: string) => { bad++; console.log('BAD', name, s); };
    for (const g of S.gates) if (g.transfer && round(game, g)) fail(`the transfer gate at ${g.a.map((v: number) => v.toFixed(0))} can be walked round`);
    // a spot on each platform with a way to it from the first exit
    const e = S.exits[0]?.foot as V3;
    if (!e) continue;
    const lines = new Map<string, V3>();
    for (const p of S.platforms) {
      const f = S.floors.get ? S.floors.get(p.floors[0]) : S.floors[p.floors[0]], c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      for (const u of [0, 6, -6, 14, -14, 25, -25]) for (const w of [0, 3, -3, 5.5, -5.5]) {
        if (lines.has(`${p.line}`)) break;
        const q: V3 = [p.cx + s * u + c * w, f.y, p.cz + c * u - s * w], [x, z, y] = game.under_point(q[0], q[2], q[1] + 0.1, 0.25);
        if (Math.hypot(x - q[0], z - q[2]) < 0.02 && Math.abs(y - q[1]) < 0.3 && game.under_route(...e, ...q).length) lines.set(`${p.line}`, q);
      }
    }
    if (!lines.size) { fail('no platform with a way from the first exit'); continue; }
    const L = [...lines], legs: [string, V3, V3][] = [];
    L.forEach(([a, p], i) => legs.push(['exit>' + a, e, p], ...(L.length > 1 ? [[`${a}>${L[(i + 1) % L.length][0]}`, p, L[(i + 1) % L.length][1]] as [string, V3, V3]] : []), [`${L[(i + 1) % L.length][0]}>exit`, L[(i + 1) % L.length][1], e]));
    for (const [n, a, b] of legs) {
      const w = game.under_route(...a, ...b), was = { ...gates.stats };
      if (!w.length) { fail(`${n}: no way`); continue; }
      walks++;
      if (n.startsWith('exit')) { card.leg = card.trip = null; card.balance = 50000; }
      log.length = 0;
      gates.prev = null;
      gates.sides.clear();
      let last: V3 = a, pushed = 0;
      for (let i = 0; i < w.length; i += 3) {
        const p: V3 = [w[i], w[i + 1], w[i + 2]], m = Math.max(1, Math.ceil(Math.hypot(p[0] - last[0], p[2] - last[2]) / 0.1));
        for (let j = 1; j <= m; j++) {
          const q = last.map((v, k) => v + ((p[k] - v) * j) / m) as V3;
          clock += 1 / 14;
          gates.update(1 / 14, q[0], q[1], q[2], true, false);
          // (shut flaps stand in the core's way)
          const [x, z] = game.under_point(q[0], q[2], q[1] + 0.1, 0.2);
          if (Math.hypot(x - q[0], z - q[2]) > 0.3) pushed++;
        }
        last = p;
      }
      taps += log.length;
      const d = Object.fromEntries(Object.entries(gates.stats).filter(([k, v]) => v !== was[k]).map(([k, v]: any) => [k, v - was[k]])) as Record<string, number>;
      if (d.evaded || d.refused) fail(`${n}: ${JSON.stringify(d)} ${log.join(' / ')}`);
      if (process.env.WHERE) for (const g of S.gates) for (let i = 3; i < w.length; i += 3) {
        const ex = g.b[0] - g.a[0], ez = g.b[1] - g.a[1], G = Math.hypot(ex, ez), side = (k: number) => ((w[k] - g.a[0]) * ez - (w[k + 2] - g.a[1]) * ex) / G, u = ((w[i] - g.a[0]) * ex + (w[i + 2] - g.a[1]) * ez) / G;
        if (Math.abs(w[i + 1] - g.y) < 1.5 && side(i) * side(i - 3) <= 0 && u > -4 && u < G + 4) console.log('   crosses', n, 'gate', g.a.map((v: number) => v.toFixed(1)).join(), 'y', g.y.toFixed(1), 'at', u.toFixed(1), 'of', G.toFixed(1), 'lanes', g.lanes);
      }
      if (n.startsWith('exit') && !d.in) fail(`${n}: down to the trains without a tap`);
      if (n.endsWith('exit') && !d.out) fail(`${n}: out without a tap`);
      if (process.env.NAME) console.log(name, n, `${w.length / 3} points`, JSON.stringify(d), 'pushed', pushed, '|', log.join(' / '));
    }
  }
  console.log('walks', walks, 'taps', taps, 'bad', bad);
}

/** Whether one can walk from one side of a gate line to the other, on its floor, other than through it. */
function round(game: any, g: any): boolean {
  const ex = g.b[0] - g.a[0], ez = g.b[1] - g.a[1], L = Math.hypot(ex, ez), dx = ex / L, dz = ez / L, mx = (g.a[0] + g.b[0]) / 2, mz = (g.a[1] + g.b[1]) / 2, H = 0.35;
  const free = (i: number, j: number) => {
    const x = mx + dx * i * H - dz * (j + 0.5) * H, z = mz + dz * i * H + dx * (j + 0.5) * H, [u, v, f] = game.under_point(x, z, g.y + 0.1, 0.25);
    return Math.abs(f - g.y) < 0.4 && Math.hypot(u - x, v - z) < 0.03;
  };
  const seen = new Set<string>(), q: [number, number][] = [], half = Math.floor(L / 2 / H);
  for (let i = -half; i <= half; i++) for (const j of [4, 5, 6]) if (free(i, j)) q.push([i, j]), seen.add(`${i},${j}`);
  for (let n = 0; n < q.length; n++) {
    const [i, j] = q[n];
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const I = i + a, J = j + b, k = `${I},${J}`;
      if (seen.has(k) || Math.abs(I) > 250 || Math.abs(J) > 250 || ((j >= 0) !== (J >= 0) && Math.abs(I * H) < L / 2 + 0.2) || !free(I, J)) continue;
      if (J < 0 && J >= -7 && Math.abs(I * H) < L / 2) return true;
      seen.add(k);
      q.push([I, J]);
    }
  }
  return false;
}
