// Helicopters, the rough side: the pilot thrown out as the player sees it, a jump in the air, one
// set down on the river, one flown into a wall (play/helifly.ts). TC=-1,2.
export default async ({ K, run, view, key, say }) => {
  const P = K.play, pv = P.pv;
  for (let k = 0; k < 40 && !K.heli; k++) await run(30);
  const H = K.heli, c = H.list[0], [bx, bz] = H.spotBy(0);
  const st = () => JSON.stringify(H.stats().list[0]).slice(30);
  K.teleport(bx, bz);
  await run(60);
  await key('KeyF', 2);
  for (const n of [14, 22, 22]) await run(n), await view(`haul${n}${H.stats().state}`), say(H.stats().state);
  for (let k = 0; k < 20 && c.spin < 0.99; k++) await run(20);
  say('ready', H.stats().state, st());
  const up = async () => { c.x = -1150; c.z = 2250; c.Y = 60; c.vx = c.vz = c.vy = 0; c.ground = false; await run(10); };
  if (process.env.JUMP) {
    K.give?.('parachute');
    await up();
    c.x = -1322; c.z = 2440; c.Y = 150;
    await run(5);
    await key('KeyF', 2);
    await run(25);
    say('jumped', H.stats().state, K.moves.act, 'over the ground', K.moves.lift.toFixed(1), K.moves.chuteReady);
    await key('Space', 2);
    await run(30);
    await view('canopy');
    for (let k = 0; k < 40 && K.moves.act === 'air'; k++) await run(30);
    say('landed', K.moves.act, K.moves.lift.toFixed(1), pv[0].toFixed(0), pv[2].toFixed(0), 'hp', P.hp, P.state);
    await view('down');
    return;
  }
  await up();
  // onto the water
  await key('ControlLeft', 330);
  say('water', H.stats().state, st(), 'hp', P.hp, K.swim?.state?.());
  await run(30);
  await view('water');
  // the other way out: in the air over the park, with a canopy in the bag (JUMP=1)
};
