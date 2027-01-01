// draw calls by layer from one place: GV=eyeX,eyeZ,toX,toZ
export default async ({ K, run, shot, say, nap }) => {
  const [ex, ez, tx, tz] = process.env.GV.split(',').map(Number), t0 = Date.now();
  K.teleport(ex, ez);
  for (let i = 0; i < 80 && Date.now() - t0 < 150000; i++) { await run(1); await nap(250); if (i > 8 && K.heroes && !K.heroes.busy) break; }
  await run(4); shot('v', [ex, 1.7, ez], [tx, 12, tz], 60, 3);
  const p = K.callBreakdown(); await run(4); const o = await p;
  const g = {}; for (const [k, v] of Object.entries(o)) { const [n, m] = k.split('|'), q = n.replace(/[-_ :\d.,]+.*$/, '') + '|' + m; (g[q] ??= [0, 0]); g[q][0] += v[0]; g[q][1] += v[1]; }
  say('heroes', Object.keys(K.heroes.stats).length, 'calls', K.stats().calls, JSON.stringify(Object.entries(g).sort((a, b) => b[1][0] - a[1][0]).slice(0, 45).map(([k, v]) => k + ' ' + v[0])));
};
