// The check of stationhalls.mjs (bundled and run in Node; see there).
import { readFileSync, writeFileSync } from 'node:fs';
import { initSync, GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { startStation } from '../../web/src/render/station';
import * as THREE from 'three';

export function run(web: string, tc = '', out_ = '') {
  const D = `${web}/public/data/`;
  initSync({ module: readFileSync(web + '/src/wasm/kta_wasm_bg.wasm') });
  const man = JSON.parse(readFileSync(D + 'seoul.tiles.json', 'utf8'));
  let tiles = man.tiles;
  if (tc) { const [x, z] = tc.split(',').map(Number); tiles = tiles.filter((t: any) => Math.max(Math.abs(t.ix - x), Math.abs(t.iz - z)) <= 1); }
  const parts = tiles.map((t: any) => readFileSync(D + t.file));
  const head = 8 + 4 * parts.length, out = new Uint8Array(head + parts.reduce((a: number, b: any) => a + b.length, 0)), dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]); dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b: any, i: number) => { dv.setUint32(8 + 4 * i, b.length, true); out.set(b, o); o += b.length; });
  const gb = new GameBoot(out, 20261127, 200);
  while (!gb.step());
  const game = gb.finish();
  const sc = new THREE.Scene();
  let t = performance.now();
  const b = startStation(game, sc);
  let n = 0; while (!b.step(8) && n++ < 1e5) { if (n > 20 && !(b as any).warm) { (b as any).warm = 1; } b.station.update(0.016, true, 1e6, 1e6); }
  const st: any = b.station;
  console.log('data', Math.round(performance.now() - t), 'ms steps', n, 'solids', st.solids.length / 7, 'stops', st.stops.length);
  const res: any[] = [];
  let bad = 0;
  for (let h = 0; h < st.stops.length; h++) {
    const s = st.stops[h]; const t0 = performance.now();
    try { const m = st.hallStats(h); res.push([s.name + '|' + s.line, m, Math.round(performance.now() - t0)]); }
    catch (e: any) { bad++; console.log('ERR', s.name, s.line, String(e.stack).split('\n').slice(0, 6).join('\n')); }
  }
  if (out_) writeFileSync(out_, JSON.stringify({ solids: [...st.solids].map((v: number) => Math.round(v * 1000) / 1000), res }));
  // sliced: how long the longest step of a build is
  for (const s of st.stops.slice(0, 40)) { const p = s.platform; for (let i = 0; i < 1500; i++) { st.update(0.016, true, p.x, p.z); if (i > 5 && !st.lazy().building.length) break; } st.update(0.016, true, 1e6, 1e6); }
  const n1 = Math.max(1, res.length), sum = (k: string) => Math.round(res.reduce((a, r) => a + r[1][k], 0) / n1);
  console.log('halls', res.length, 'failed', bad, 'meshes', sum('meshes'), 'vertices', sum('verts'));
  const L = st.lazy(); console.log('lazy', L.frameMax.toFixed(1), JSON.stringify(Object.entries(L.steps).sort((a: any, b: any) => b[1] - a[1]).slice(0, 10)), 'builds', L.builds);
}
