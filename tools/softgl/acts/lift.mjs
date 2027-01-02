// A hand-built place's lift: GV='name,x,z,height,lookX,lookZ,pitch,dist' where its car is; a picture there, E, a picture at the other floor, E, back.
export default async ({ K, run, view, say, nap }) => {
  const a = process.env.GV.split(','), [x, z, y, lx, lz, pitch, dist] = a.slice(1).map(Number), t0 = Date.now();
  K.teleport(x, z);
  for (let i = 0; i < 400 && Date.now() - t0 < 150000; i++) { await run(1); await nap(150); if (i > 10 && K.heroes && !K.heroes.busy) break; }
  K.putAt(x, z, y); await run(30);
  for (const n of ['a', 'b', 'c']) { K.setView(Math.atan2(x - lx, z - lz), pitch, dist); await run(6); await view(a[0] + n, 3); say(a[0] + n, JSON.stringify(K.climb.state().floor), K.use()); await run(40); }
};
