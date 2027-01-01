// Pictures of places in the game: GV='name,eyeX,eyeY,eyeZ,toX,toY,toZ,fov;…' (daynight.mjs: the same by day and night)
export default async ({ K, run, shot, say, nap }) => {
  for (const s of process.env.GV.split(';')) {
    const a = s.split(','), [ex, ey, ez, tx, ty, tz, f] = a.slice(1).map(Number), t0 = Date.now();
    K.teleport(ex, ez);
    for (let i = 0; i < 400 && Date.now() - t0 < 200000; i++) { await run(1); await nap(200); if (i > 8 && K.heroes && !K.heroes.busy) break; }
    await run(5); shot(a[0], [ex, ey, ez], [tx, ty, tz], f, 3); say(a[0], K.heroes.busy);
  }
};
