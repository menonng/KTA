// Inside hand-built places with the game's own camera: GV='name,x,z,height,lookX,lookZ,pitch,dist;…' (height over the pavement, about)
export default async ({ K, run, view, say, nap }) => {
  for (const s of process.env.GV.split(';')) {
    const a = s.split(','), [x, z, y, lx, lz, pitch, dist] = a.slice(1).map(Number), t0 = Date.now();
    K.teleport(x, z);
    for (let i = 0; i < 400 && Date.now() - t0 < 150000; i++) { await run(1); await nap(150); if (i > 10 && K.heroes && !K.heroes.busy) break; }
    for (const d of [0, 1, -1, 2, 3, -2, 4]) { K.putAt(x, z, y + d); K.setView(Math.atan2(x - lx, z - lz), pitch, dist); await run(3); if (K.climb.state().floor > y - 2.5) break; }
    await run(30); K.setView(Math.atan2(x - lx, z - lz), pitch, dist); await run(4); await view(a[0], 3); say(a[0], JSON.stringify(K.climb.state().floor), K.heroes.busy);
  }
};
