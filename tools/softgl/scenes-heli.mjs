// Helicopters: the pad from outside, the pilot hauled out, off the ground, over the river and down
// again (play/helifly.ts). TC=-1,2 for the marina; HELI picks another machine of the list.
export default async ({ K, run, view, shot, key, say }) => {
  const P = K.play, pv = P.pv, i = Number(process.env.HELI ?? 0);
  for (let k = 0; k < 40 && !K.heli; k++) await run(30);
  const H = K.heli, st = () => JSON.stringify(H.stats().list[i]);
  say('machines', JSON.stringify(H.stats().list.map((c) => [c.pad, c.x, c.z, c.Y])), i);
  const [bx, bz] = H.spotBy(i), c = H.list[i];
  K.teleport(bx, bz);
  await run(60);
  if (c.pad.roof) H.stand(i);
  await run(90);
  say('on foot', pv[0].toFixed(1), pv[1].toFixed(2), pv[2].toFixed(1), st());
  const m = c;
  const y = H.stats().list[i].y, s = Math.sin(c.yaw), q = Math.cos(c.yaw);
  const at = (f, l) => [c.x + s * f + q * l, c.z + q * f - s * l];
  const cam = (name, f, l, h, t = 1.6, fov = 45) => { const [x, z] = at(f, l); shot(name, [x, y + h, z], [c.x, y + t, c.z], fov, 2); };
  cam('front', 9, -7, 2.2);
  cam('side', 0, -15, 2.4);
  cam('rear', -14, 8, 4);
  
  if (process.env.LOOK) { cam('top', 14, -16, 16, 0); cam('far', 40, -55, 34, 0, 50); cam('nose', 5.4, -3.6, 1.9, 1.5, 50); return; }
  await key('KeyF', 2);
  await run(50);
  say('F', H.stats().state);
  await view('haul');
  const pilotAt = JSON.stringify(H.stats());
  say(pilotAt.slice(0, 200));
  await run(110);
  say(H.stats().state, 'stars', P.stars);
  await run(120);
  say('spun up', st());
  await key('Space', 150);
  say('up', st());
  await view('hover');
  await key('KeyW', 200);
  say('ahead', st());
  await view('ahead');
  await key('KeyA', 90);
  say('turned', st());
  await view('turn');
  await run(150);
  say('let go', st());
  // back over the pad, as if flown there, and down onto it
  if (!process.env.WET) (m.x = m.pad.x + 3), (m.Y = Math.max(m.Y, m.pad.roof ? 170 : 0)), (m.z = m.pad.z - 2), (m.vx = m.vz = 0);
  for (let k = 0; k < 20 && !H.stats().list[i].ground; k++) await key('ControlLeft', 40);
  say('down', st(), H.stats().state, 'hp', P.hp);
  await key('KeyF', 2);
  for (let k = 0; k < 6; k++) await run(10), say(H.stats().state, pv[0].toFixed(2), pv[2].toFixed(2), P.boarding, K.moves.act);
  say('out', H.stats().state, pv[0].toFixed(1), pv[1].toFixed(1), pv[2].toFixed(1), P.state);
  await view('out');
};
