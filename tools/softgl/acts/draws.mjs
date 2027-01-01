// draws per frame from fixed places: GV='name,ex,ez,tx,tz;…'
export default async ({ K, run, shot, say, nap, view }) => {
  for (const s of process.env.GV.split(';')) {
    const a = s.split(','), [ex, ez, tx, tz] = a.slice(1).map(Number), t0 = Date.now();
    K.teleport(ex, ez);
    for (let i = 0; i < 80 && Date.now() - t0 < 120000; i++) { await run(1); await nap(250); if (i > 8 && K.heroes && !K.heroes.busy) break; }
    await run(4);
    shot(a[0], [ex, 1.7, ez], [tx, 12, tz], 60, 3);
    const st = K.stats?.() ?? {};
    say(a[0], Object.keys(K.heroes?.stats ?? {}).length, JSON.stringify(st).slice(0, 500));
  }
};
