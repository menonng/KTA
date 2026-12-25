// The check of shopheight.mjs (bundled and run in Node; see there).
import { level } from '../../web/src/play/level';
import { Walkin } from '../../web/src/play/walkin';
import { Stores } from '../../web/src/play/stores';
import { Towers } from '../../web/src/play/towers';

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
  return bad;
}
