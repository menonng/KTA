// The city's shop fronts (web/src/render/fronts/city.ts) planned and built in Node over the real map:
// how many of the shops get one and why the others do not, fronts that stand into one another on a
// wall, two alike side by side, triangles and time.
//   ENTRY=cityfronts.entry.ts node tools/checks/signcheck.mjs 0,0,0        (STEP=n: every n-th cell)
import { GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { SignView, type SignAtlas } from '../../web/src/render/signs';
import { shopCategory } from '../../web/src/sim/hours';
import { CityFronts } from '../../web/src/render/fronts/city';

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
  const no = { add() {}, providers: [] } as never;
  const c = new CityFronts({ game, scene: no, climb: no, gaps() {}, px: 4, reach: 95, near: 48 }, shops);
  const step = 40, every = Number(e.env.STEP ?? 1), ms: number[] = [], tri: number[] = [], far: number[] = [];
  let n = 0, over = 0, twins = 0, pairs = 0, k = 0;
  for (let x = (e.ix - e.r) * 1000 + step / 2; x < (e.ix + e.r + 1) * 1000; x += step)
    for (let z = (e.iz - e.r) * 1000 + step / 2; z < (e.iz + e.r + 1) * 1000; z += step) {
      if (k++ % every) continue;
      const t = performance.now(), q = c.probe(x, z);
      if (!q?.plans.length) continue;
      n += q.plans.length;
      ms.push((performance.now() - t) / q.plans.length);
      tri.push(q.tris.all / q.plans.length);
      far.push(q.tris.far / q.plans.length);
      q.plans.forEach((p, i) => q.plans.slice(i + 1).forEach((o) => {
        if (p.e.nx * o.e.nx + p.e.nz * o.e.nz < 0.99) return;
        const dx = o.bay[0] - p.bay[0], dz = o.bay[1] - p.bay[1], v = Math.abs(dx * p.e.nx + dz * p.e.nz), u = Math.abs(dx * p.e.nz - dz * p.e.nx);
        if (v > 0.3) return;
        if (u < p.bay[2] + o.bay[2] - 0.02) over++;
        if (u < p.bay[2] + o.bay[2] + 0.4) pairs++, (p.q.k === o.q.k && p.q.j === o.q.j && p.q.f === o.q.f) && twins++;
      }));
    }
  const mid = (a: number[]) => a.sort((p, q) => p - q)[a.length >> 1]?.toFixed(1);
  const own = n - c.stats.between, w = c.stats.why, second = w['second sign of one shop'] ?? 0;
  console.log(`shops ${shops.length}; looked at ${own + c.stats.skipped}, fronts ${own} (${((100 * own) / Math.max(1, own + c.stats.skipped - second)).toFixed(0)} % of the shops), between them ${c.stats.between}`);
  console.log(JSON.stringify(w));
  console.log(JSON.stringify(c.stats.kinds));
  console.log(`steps ${c.stats.steps}, over 2 ms ${c.stats.over2}, longest ${c.stats.longest.toFixed(1)} ms`);
  console.log(`a front: triangles near ${mid(tri)}, far ${mid(far)}; ${mid(ms)} ms (medians of the cells)`);
  console.log(`side by side ${pairs}, of the same kind, make and paint ${twins}`);
  console.log(`${over ? 'FAULT' : 'ok'}  fronts standing into one another: ${over}`);
  return over ? 1 : 0;
}
