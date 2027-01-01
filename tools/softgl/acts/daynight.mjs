// place.mjs by day (_d) and at 20:20 (_n)
export default async ({ K, run, shot, say, nap }) => {
  for (const s of process.env.GV.split(';')) {
    const a = s.split(','), [ex, ey, ez, tx, ty, tz, f] = a.slice(1).map(Number), t0 = Date.now();
    K.teleport(ex, ez); K.setTime?.(13);
    for (let i = 0; i < 80 && Date.now() - t0 < 60000; i++) { await run(1); await nap(250); if (i > 8 && K.heroes && !K.heroes.busy) break; }
    await run(8); shot(a[0] + '_d', [ex, ey, ez], [tx, ty, tz], f, 3); say(a[0]);
    if (K.setTime) { K.setTime(20.3); await run(8); shot(a[0] + '_n', [ex, ey, ez], [tx, ty, tz], f, 3); }
  }
};
