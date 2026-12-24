// The check of plancrowd.mjs (bundled and run in Node; see there).
import { Commuters } from '../../web/src/sim/commuters';
import { Gates } from '../../web/src/play/gates';
import { stationDef } from '../../web/src/sim/stations';
import { boot } from './stationhalls.entry';

export function run(web: string, tc = '', _out = '', plans_ = '') {
  const { game, st } = boot(web, tc, plans_);
  const g: any = game;
  let bad = 0, people = 0, worst = 0;
  const t0 = performance.now();
  const C: any = new Commuters(game.under_spaces(), game.under_space_tags());
  const gates: any = new Gates({ game, card: {} as any, commuters: C, money: () => 0, pay: () => {} });
  gates.init(st);
  // (the longest single call of each kind the search makes of the core)
  const top: Record<string, number> = {};
  C.game = Object.fromEntries(['under_walk_grid', 'under_walk_ask', 'under_walk_step', 'under_walk_drop', 'under_point'].map((f) => [f, (...a: any[]) => {
    const t = performance.now(), v = g[f](...a);
    top[f] = Math.max(top[f] ?? 0, performance.now() - t);
    return v;
  }]));
  console.log('commuters and gates', Math.round(performance.now() - t0), 'ms');
  st.shapes.forEach((S: any, k: number) => {
    const name = stationDef(game.map_name(S.name)).name;
    if (process.env.NAME && process.env.NAME !== name) return;
    const plats = C.plats.filter((p: number) => C.sp[p].plan === k), exits = C.byPlat.get(plats[0]) ?? [];
    const fail = (s: string) => { bad++; console.log('BAD', name, s); };
    if (plats.length !== S.platforms.length) fail(`${plats.length} of ${S.platforms.length} platforms known`);
    if (exits.length !== new Set(S.exits.map((e: any) => e.top.join())).size) fail(`${exits.length} of ${S.exits.length} exits known`);
    // the gates: whose they are, and which side of them is paid
    for (const L of gates.lines.filter((l: any) => l.plan === k)) {
      const n = Math.sin(L.yaw), c = Math.cos(L.yaw);
      const at = (v: number) => g.under_paid_at(L.x + n * v, L.y, L.z + c * v);
      if (L.station !== name || !L.lanes.length) fail(`a gate line of '${L.station}' with ${L.lanes.length} lanes`);
      if (at(1.2 * L.paid) < 0 || (at(-1.2 * L.paid) >= 0) !== L.transfer) fail(`gate line at ${L.x.toFixed(1)},${L.z.toFixed(1)}: paid ${at(1.2 * L.paid)} inside, ${at(-1.2 * L.paid)} outside`);
    }
    // half a minute at the first exit, then twenty seconds on each platform; a train on every
    // track every 20 s once he is down
    C.list.length = C.owed = 0;
    C.target = 60;
    const top0 = S.exits[0].top;
    let seen = 0, off = 0, most = 0, max = 0, sum = 0, steps = 0;
    const none1: Record<string, number> = {};
    const lines = new Set<number>(), where = new Map<string, number>();
    for (let t = 0; t < 30 + 20 * plats.length; t += 1 / 30) {
      steps++;
      const P = t < 30 ? null : C.sp[plats[Math.min(plats.length - 1, Math.floor((t - 30) / 20))]];
      if (P && Math.floor((t - 10) / 20) !== Math.floor((t - 10 - 1 / 30) / 20)) for (const p of plats) for (const i of [0, 1]) if (C.sp[p].one === undefined || C.sp[p].one === i) C.doors(C.sp[p].cx, C.sp[p].cz, i);
      const a = performance.now();
      P ? C.update(1 / 30, P.cx, P.y0, P.cz) : C.update(1 / 30, top0[0], 0, top0[1]);
      const d = performance.now() - a;
      sum += d;
      max = Math.max(max, d);
      most = Math.max(most, C.list.length);
      if (steps % 15) continue;
      if (process.env.NAME && steps % 150 === 0) {
        const n: Record<string, number> = {};
        for (const c of C.list) { const q = `${plats.indexOf(c.plat ?? c.of)} ${c.goal}${c.path.length ? '' : ' there'}`; n[q] = (n[q] ?? 0) + 1; }
        console.log(t.toFixed(0), 'owed', C.owed, 'asked', C.asked.length, 'known', [...(C.ways.get(k)?.values() ?? [])].filter((w: any) => w.pts).length, JSON.stringify(n));
      }
      for (const c of C.list) {
        if (C.sp[c.si]?.plan !== k) continue;
        seen++;
        if (c.goal === 'wait' && !c.path.length) lines.add(c.plat);
        const [u, v, f] = g.under_point(c.x, c.z, c.y + 0.25, 0.05);
        const boarding = c.goal === 'board' || c.path.length === 0;
        if (!boarding && (Math.hypot(u - c.x, v - c.z) > 0.12 || !(Math.abs(f - c.y) < 0.45))) {
          off++;
          const q = `${c.x.toFixed(0)},${c.y.toFixed(1)},${c.z.toFixed(0)} pushed ${Math.hypot(u - c.x, v - c.z).toFixed(1)} floor ${(f - c.y).toFixed(1)} ${c.goal}`;
          where.set(q, (where.get(q) ?? 0) + 1);
        }
      }
    }
    people += most;
    worst = Math.max(worst, max);
    const ways = [...(C.ways.get(k)?.values() ?? [])] as any[], none = ways.filter((w) => w.pts === null).length;
    console.log(name, 'people', most, 'waiting on', lines.size, 'of', plats.length, 'platforms, ways', ways.length, 'without', none, 'standing wrong', off, 'of', seen, 'frame ms', (sum / steps).toFixed(2), 'at most', max.toFixed(1));
    if (process.env.NAME) {
      console.log(top, 'active', C.active.map((p: number) => [plats.indexOf(p), C.sp[p].plan === k]));
      for (const [key, w] of C.ways.get(k) ?? []) if (w.pts === null) (none1[key.replace(/:\d+/g, '')] ??= 0), none1[key.replace(/:\d+/g, '')]++;
      console.log('no way', none1, exits.map((e: number) => `e${e} ${S.exits.find((x: any) => Math.hypot(x.top[0] - C.streetTop(e)[0], x.top[1] - C.streetTop(e)[1]) < 4)?.no ?? '?'}`).join(' '), plats);
    }
    if (process.env.NAME) console.log([...where].sort((a, b) => b[1] - a[1]).slice(0, 20));
    if (lines.size < plats.length) fail(`nobody waits on ${plats.length - lines.size} platforms`);
    if (off > seen * 0.01) fail(`${off} of ${seen} times someone stands in a wall or off the floor`);
  });
  console.log('people', people, 'longest frame', worst.toFixed(1), 'ms  bad', bad);
}
