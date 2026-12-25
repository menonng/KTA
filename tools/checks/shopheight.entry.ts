// The check of shopheight.mjs (bundled and run in Node; see there).
import { level } from '../../web/src/play/level';
import { Walkin } from '../../web/src/play/walkin';
import { Stores } from '../../web/src/play/stores';
import { Towers } from '../../web/src/play/towers';
import { Mall } from '../../web/src/play/mall';
import { FLOORS, HOTEL_Y, aqWorld } from '../../web/src/render/aqsite';
import { HOTEL_F, LIFTS, lanes } from '../../web/src/render/aqmall';

/** Heights of the feet, what the core says of them (World::player_level) and whether a street shop is there. */
const AT: [string, number, number, boolean][] = [
  ['deep platform', -18, 1, false],
  ['station hall', -6, 1, false],
  ['station stair, low', -2.4, 1, false],
  ['station stair, high', -1.2, 1, false],
  ['station stair, top steps', -0.4, 1, false],
  ['underpass', -4, 2, false],
  ['shop floor', 0.03, 0, true],
  ['on a stool', 0.5, 0, true],
  ['a jump', 1.0, 0, true],
  ['on the awning', 2.4, 0, false],
  ['roof of a low shop', 3.4, 0, false],
  ['roof', 14, 0, false],
  ['elevated station', 11, 1, false],
  ['flyover', 7, 2, false],
];

export async function run() {
  const pv = new Float32Array(8);
  let k = 0;
  level.bind({ player_level: () => k, floor_under: () => pv[1], stand: () => new Float32Array([0, 0, pv[1], k]) } as never, () => pv);
  const said: string[] = [];
  const climb = { providers: [], feet: 0, settle() {} };
  const base = {
    scene: { add() {}, remove() {} }, game: { place_player() {} }, climb, list: [], cvs: [], text: () => '',
    play: { stars: 0, report: (_n: number, t: string) => said.push(`police: ${t}`), money: 0, victims: { adopt: () => ({}) } },
    shopping: { openAt: () => said.push('goods opened'), closeAt() {} },
    clock: () => ({ hour: 13, today: 'weekday', yesterday: 'weekday' }), aiming: () => false, free: () => true,
    // (a screen door broken in the station under the shop)
    panes: () => [{ key: 'psd', broken: true, x: 0, y: -6, z: 0, hw: 0.8 }],
    gaps() {}, taken: () => false, toast: (t: string) => said.push(t), sound() {},
  } as never;
  const room = { kind: 'cafe', name: 'test', hw: 3, d: 6, H: 2.75, du: 0, door: 1.2, x: 0, y: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0, seed: 1 };
  const clerk = () => ({ w: { x: 0, y: 0, z: 3, yaw: 0 }, gone: false, robT: 0, robbed: false, bowT: 0 });
  const shop = (open: boolean) => ({ i: 0, kind: 'cafe', name: 'test', room, week: { wd: [], we: [] }, open, broken: [], hole: null, staff: [clerk()], browse: [], taken: new Map(), trespass: false, closedT: 0, greetT: 0,
    built: { counter: { x: 0, z: 2 }, seats: [{ x: 0, z: 2, sx: 0, sz: 2, yaw: 0, hip: 0.45 }], glass: [], solids: [], group: { visible: true } } });
  let bad = 0;
  for (const [name, y, core, want] of AT) {
    k = core;
    const got: string[] = [];
    for (const z of [2, -0.8]) {
      pv[0] = 0; pv[1] = y; pv[2] = z;
      climb.feet = core === 0 ? y : 0; // (the climb layer knows no station)
      level.update(false, false);
      for (const open of [true, false]) {
        said.length = 0;
        const w = new Walkin(base) as never as { sites: unknown[]; inShop(dt: number, p: Float32Array): void; brokenPanes(dt: number, x: number, z: number): void; entered: boolean; interact(x: number, z: number): boolean; cameraClamp(a: unknown, b: unknown): number; stats: { brokenIn: number } };
        w.sites.push(shop(open));
        w.inShop(0.016, pv);
        if (w.entered) got.push('inside');
        if (w.interact(0, z)) got.push('E');
        if (Number.isFinite(w.cameraClamp({ x: 9, y: y + 2, z, set() {} }, { x: 0, y: y + 1.5, z }))) got.push('camera');
        w.brokenPanes(1, 0, z);
        if (w.stats.brokenIn) got.push('FRONT BROKEN');
        got.push(...said);
      }
      // the convenience store
      said.length = 0;
      const s = new Stores(base) as never as { fronts: { sites: unknown[]; update(): void; breakFront(): boolean }; update(dt: number, p: Float32Array, c: unknown): void; entered: boolean; interact(): boolean; stats: { brokenIn: number }; clerkOf(): unknown };
      s.fronts.sites.push({ x: 0, y: 0, z: 0, nx: 0, nz: 1, tx: 1, tz: 0, hw: 3, d: 6, name: 'cvs', group: {}, point: { x: 0, z: 2 }, open: [] });
      s.fronts.update = () => {};
      s.fronts.breakFront = () => true;
      s.clerkOf = () => ({ ...clerk(), greetT: 0, jobT: 9, said: false });
      s.update(1, pv, null);
      if (s.entered) got.push('store: inside');
      if (s.interact()) got.push('store: E');
      if (s.stats.brokenIn) got.push('FRONT BROKEN');
      got.push(...said);
      // the lobby of a tall building
      said.length = 0;
      const t = new Towers(base) as never as { towers: unknown[]; hints(dt: number, x: number, z: number, f: number): void; landing(x: number, z: number): unknown; roofAt(): number };
      t.towers.push({ key: 0, name: 'tower', room, built: {}, v0: 4, cu: 0, greetT: 0, car: { at: 0, state: 'open', y: 0 } });
      t.roofAt = () => 99;
      t.hints(0.1, 0, z, climb.feet);
      if (t.landing(0, 3.5)) got.push('lift');
      got.push(...said);
    }
    const front = got.includes('FRONT BROKEN');
    const ok = !front && (want ? ['inside', 'E', 'store: inside', 'store: E', 'lift'].every((g) => got.includes(g)) : got.length === 0);
    if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} ${name.padEnd(26)} ${String(y).padStart(6)} m  ${want ? 'in the shop' : 'not in it'}${ok ? '' : `: ${[...new Set(got)].join(' | ')}`}`);
  }
  console.log(`heights ${AT.length}, wrong ${bad}`);
  return bad + mall();
}

/**
 * The mall in 애겸타워 (play/mall.ts): five floors of shops and a hotel lobby over a station, at the same
 * x and z. At each height: the floor he is on, its greeting, the lift's E, the camera, whose people are
 * drawn, what is solid. Flat land, the core's level given.
 */
function mall() {
  const pv = new Float32Array(8), said: string[] = [];
  let core = 0;
  level.bind({ player_level: () => core, floor_under: () => pv[1], stand: () => new Float32Array([0, 0, pv[1], core]) } as never, () => pv);
  const climb = { providers: [] as ((x: number, z: number) => readonly unknown[])[], feet: 0, on: null as unknown, settle() {}, surfaces() {} };
  const m = new Mall({ game: { place_player() {} }, scene: { add() {} }, climb, free: () => true, hour: () => 13, toast: (t: string) => said.push(t), sound() {} } as never);
  const cam = { position: { x: 0, y: 0, z: 0 } } as never;
  const go = (u: number, v: number, y: number, k: number, on: unknown = null) => {
    [pv[0], pv[2]] = aqWorld(u, v);
    pv[1] = y;
    core = k;
    climb.on = on;
    climb.feet = k ? 0 : y; // (the climb layer knows no station and no deck)
    level.update(false, false);
    said.length = 0;
    const q = m as never as { told: number; hintT: number };
    (q.told = -2), (q.hintT = 0);
    m.update(0.016, pv, cam);
  };
  // the floors, the escalators and the lifts, built from the street in front
  go(-54, 0, 0, 0);
  m.buildNow();
  for (let i = 0; i < 40; i++) m.update(0.016, pv, cam);
  const L = LIFTS[0], H = LIFTS[2], lift = [L.u, L.v + L.stops[0].side * 2.6] as const, top = FLOORS[4];
  type Row = [string, number, number, number, number, number | null];
  const rows: Row[] = [];
  const add = (name: string, [u, v]: readonly [number, number], y: number, k: number, want: number | null) => rows.push([name, u, v, y, k, want]);
  for (const [f, y] of FLOORS.slice(0, 5).entries()) {
    add(`floor ${f + 1}`, lift, y + 0.02, 0, f);
    add(`floor ${f + 1}, a jump`, lift, y + 0.9, 0, f);
    if (f) add(`right under floor ${f + 1}`, lift, y - 0.8, 0, null);
  }
  add('hotel lobby', [H.u, H.v + 3], HOTEL_Y + 0.02, 0, HOTEL_F);
  add('plant floor under it', [H.u, H.v + 3], HOTEL_Y - 2.4, 0, null);
  add('garden over floor 5', lift, 27.6, 0, null);
  add('roof of the tower', [H.u, H.v + 3], 75.6, 0, null);
  for (const [name, y] of [['platform under it', -18], ['station hall under it', -6], ['station stair, low', -1.2], ['station stair, top steps', -0.3], ['elevated station', top]] as const) add(name, lift, y, 1, null);
  for (const [name, y] of [['underpass', -4], ['deck at floor 2', FLOORS[1]], ['deck at floor 5', top]] as const) add(name, lift, y, 2, null);
  for (const l of lanes()) add(`escalator ${l.floor + 1}-${l.floor + 2}, half way`, [(l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2], (l.y0 + l.y1) / 2, 0, null);
  let bad = 0;
  for (const [name, u, v, y, k, want] of rows) {
    const slope = name.startsWith('escalator') ? { slope: {} } : null, wrong: string[] = [];
    go(u, v, y, k, slope);
    const s = m.state(), away = k !== 0 || y > FLOORS[4] + 5 && want === null && y < HOTEL_Y - 1.2 || y > HOTEL_Y + 5;
    if (m.here !== want) wrong.push(`on floor ${m.here}`);
    const greet = said.some((t) => /층 · /.test(t));
    if (greet !== (want !== null && y - (want === HOTEL_F ? HOTEL_Y : FLOORS[want]) < 0.8)) wrong.push(greet ? `greeted: ${said[0]}` : 'not greeted');
    const E = m.interact();
    if (E !== (want !== null)) wrong.push(E ? 'E: lift' : 'no lift by E');
    // (half way up an escalator the camera keeps under the ceiling of the floor he leaves)
    const c = { x: pv[0] + 3, y: y + 2, z: pv[2], set() {} }, held = Number.isFinite(m.cameraClamp(c as never, { x: pv[0], y: y + 1.5, z: pv[2] } as never));
    if (away && held) wrong.push('camera held');
    if (want !== null && !held) wrong.push('camera free');
    const people = m.walkers(), riders = m.riders(new Float32Array(600), 0);
    if (away && (people.length || riders)) wrong.push(`${people.length} people, ${riders} seated`);
    // (those who stand on another floor; the escalators' riders are between two)
    if (want !== null && people.some((w) => FLOORS.concat(HOTEL_Y).some((g) => Math.abs(g - y) > 2 && Math.abs((w.y ?? 0) - g) < 0.02))) wrong.push('people of another floor');
    if (want !== null && !people.length) wrong.push('nobody here');
    if (k && climb.providers.some((f) => f(pv[0], pv[2]).length)) wrong.push('walls of the mall');
    if (wrong.length) bad++;
    console.log(`${wrong.length ? 'BAD' : 'ok '} mall: ${name.padEnd(28)} ${y.toFixed(1).padStart(6)} m  ${want === null ? 'on no floor' : `floor ${want}`}${wrong.length ? `: ${wrong.join(' | ')}` : ''}${s.inCar ? ' (in the lift)' : ''}`);
  }
  // in a lift's car, then in the station under it: its E is not his
  go(L.u, L.v, 0.02, 0);
  const inCar = m.state().inCar;
  go(L.u, L.v, -6, 1);
  const lost = !inCar || m.state().inCar || m.interact();
  if (lost) bad++;
  console.log(`${lost ? 'BAD' : 'ok '} mall: the station under the lift's car`);
  console.log(`mall: places ${rows.length + 1}, wrong ${bad}`);
  return bad;
}
