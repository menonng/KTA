// What the surveyed fronts put on one stretch of street, counted by name while they are built
// (web/src/render/fronts/tally.ts), as a table to set beside the counts taken from photographs.
//   ENTRY=density.entry.ts Z=400,480 node tools/checks/signcheck.mjs -1,0,0
import { GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { parts, site } from '../../web/src/render/fronts/cell';
import { buildSite } from '../../web/src/render/fronts/build';
import { matchRows, type FrontsDoc } from '../../web/src/render/fronts/data';
import { SignSheet } from '../../web/src/render/fronts/signs';
import { tally } from '../../web/src/render/fronts/tally';

interface Env { ix: number; iz: number; r: number; env: Record<string, string | undefined>; readFile(f: string): Uint8Array }

export async function run(e: Env): Promise<number> {
  const json = (f: string) => JSON.parse(new TextDecoder().decode(e.readFile(`public/data/${f}`)));
  initSync({ module: e.readFile('src/wasm/kta_wasm_bg.wasm') });
  const man = json('seoul.tiles.json') as { tiles: { file: string; ix: number; iz: number }[] };
  const b = e.readFile(`public/data/${man.tiles.find((t) => t.ix === e.ix && t.iz === e.iz)!.file}`);
  const bin = new Uint8Array(12 + b.length), dv = new DataView(bin.buffer);
  bin.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, 1, true);
  dv.setUint32(8, b.length, true);
  bin.set(b, 12);
  const gb = new GameBoot(bin, 20261127, 0);
  while (!gb.step());
  const game = gb.finish();
  const [z0, z1] = (e.env.Z ?? '400,480').split(',').map(Number), x1 = Number(e.env.X1 ?? -275);
  const rows = matchRows(json('seoul.fronts.json') as FrontsDoc, game as never).filter((s) => s.row.at[1] > z0 - 1 && s.row.at[1] < z1 && s.row.at[0] < x1);
  tally.on = true;
  let n = 0;
  for (const s of rows) {
    for (const g = buildSite(s, site(parts(), 0, new SignSheet(256), [], [], { pave: () => 0, free: () => true })); !g.next().done; );
    n++;
  }
  console.log(`buildings ${n}`);
  for (const [k, v] of Object.entries(tally.n).sort()) console.log(`${k}\t${v}`);
  return 0;
}
