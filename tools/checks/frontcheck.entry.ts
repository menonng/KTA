// The checks of frontcheck.mjs (bundled and run in Node by signcheck.mjs).
import { GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { SignView, type SignAtlas } from '../../web/src/render/signs';
import { shopCategory } from '../../web/src/sim/hours';
import { Frontage } from '../../web/src/render/frontage';

interface Env { ix: number; iz: number; r: number; env: Record<string, string | undefined>; readFile(f: string): Uint8Array }

export async function run(e: Env): Promise<number> {
  const json = (f: string) => JSON.parse(new TextDecoder().decode(e.readFile(`public/data/${f}`)));
  initSync({ module: e.readFile('src/wasm/kta_wasm_bg.wasm') });
  const man = json('seoul.tiles.json') as { tiles: { file: string; ix: number; iz: number }[] };
  const parts = man.tiles.filter((t) => Math.max(Math.abs(t.ix - e.ix), Math.abs(t.iz - e.iz)) <= e.r).map((t) => e.readFile(`public/data/${t.file}`));
  const bin = new Uint8Array(8 + 4 * parts.length + parts.reduce((a, b) => a + b.length, 0)), dv = new DataView(bin.buffer);
  bin.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = 8 + 4 * parts.length;
  parts.forEach((b, i) => (dv.setUint32(8 + 4 * i, b.length, true), bin.set(b, o), (o += b.length)));
  const gb = new GameBoot(bin, 20261127, 0);
  gb.set_real_uses(new Float32Array((json('seoul.realuse.json') as { flat: number[] }).flat));
  while (!gb.step());
  const game = gb.finish();
  const flat = (f: string) => new Float32Array((json(f) as { flat: number[] }).flat);
  game.settle_signs(flat('seoul.complexes.json'), new Float32Array((json('seoul.uses.json') as { restyle: number[] }).restyle), flat('seoul.campus.json'));
  const atlas = json('seoul.signs.json') as SignAtlas;
  // the shops, as main.ts lists them
  const shops = SignView.all(game.signs())
    .filter((g) => g.mount === 0 && !g.vertical && g.y < 5.5 && g.y - g.h / 2 > 2.0 && g.w >= 1.5)
    .map((g) => ({ g, cat: shopCategory(atlas.signs[g.label]?.c ?? 'retail', atlas.signs[g.label]?.t ?? '') }))
    .filter((s) => !['rent', 'church', 'stack', 'exit'].includes(s.cat));
  const f = new Frontage(game, { add() {} } as never, shops, null, { ring: 90, px: 4, shadows: false, density: 1 });
  type Item = ReturnType<Frontage['layout']>[number];
  const all = new Map<string, Item>();
  const step = 150;
  for (let x = (e.ix - e.r) * 1000 + step / 2; x < (e.ix + e.r + 1) * 1000; x += step)
    for (let z = (e.iz - e.r) * 1000 + step / 2; z < (e.iz + e.r + 1) * 1000; z += step) for (const it of f.layout(x, z)) all.set(`${it.part}${it.x.toFixed(2)},${it.z.toFixed(2)},${it.yaw.toFixed(2)}`, it);
  const by: Record<string, number> = {}, fronts = new Set<string>();
  // (the pot's leaves are a second record in the same place; what hangs overhead stands on nothing)
  const items = [...all.values()].filter((i, k, a) => i.part !== 'HANG' && (i.part !== 'POT' || a.findIndex((q) => q.part === 'POT' && q.x === i.x && q.z === i.z) === k));
  let inWall = 0, overlap = 0;
  const grid = new Map<string, Item[]>();
  for (const i of items) {
    by[i.part] = (by[i.part] ?? 0) + 1;
    fronts.add(`${i.sx},${i.sz}`);
    if (game.contact_at(i.x, i.z, Math.min(i.hw, i.hd) * 0.7)[0] !== 0) inWall++;
    const key = `${Math.floor(i.x / 8)},${Math.floor(i.z / 8)}`;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of grid.get(`${Math.floor(i.x / 8) + a},${Math.floor(i.z / 8) + b}`) ?? []) if (Math.hypot(q.x - i.x, q.z - i.z) < Math.min(i.hw, i.hd) + Math.min(q.hw, q.hd)) {
      overlap++;
      console.log(`  ${i.part} ${i.cat} (${i.sx.toFixed(1)},${i.sz.toFixed(1)}) and ${q.part} ${q.cat} (${q.sx.toFixed(1)},${q.sz.toFixed(1)}) at ${i.x.toFixed(1)},${i.z.toFixed(1)}`);
    }
    (grid.get(key) ?? grid.set(key, []).get(key)!).push(i);
  }
  console.log(`shops ${shops.length}, with something before them ${fronts.size} (${((100 * fronts.size) / shops.length).toFixed(0)} %), stands ${items.length}`);
  console.log(JSON.stringify(by));
  const [lx, lz, lr] = (e.env.LIST ?? '-303,414,60').split(',').map(Number);
  const here = items.filter((i) => Math.hypot(i.x - lx, i.z - lz) < lr);
  console.log(`within ${lr} m of ${lx},${lz}: ${here.length}`);
  if (e.env.LIST) for (const i of here) console.log(`  ${i.part} ${i.cat} ${i.x.toFixed(1)},${i.z.toFixed(1)}`);
  console.log(`${inWall ? 'FAULT' : 'ok'}  stands in a wall or another thing: ${inWall}`);
  console.log(`${overlap ? 'FAULT' : 'ok'}  stands in one another: ${overlap}`);
  const st = f.stats;
  console.log(`worked out in ${st.buildMs.toFixed(0)} ms, slowest shop ${st.maxSliceMs} ms, over 4 ms ${st.over4ms}`);
  return inWall || overlap ? 1 : 0;
}
