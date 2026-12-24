// The check of stationhalls.mjs (bundled and run in Node; see there).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { initSync, GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { startStation } from '../../web/src/render/station';
import { MAP_SHOPS, stationDef } from '../../web/src/sim/stations';
import * as THREE from 'three';

/** The map's core with the planned stations, and its stations built up to the start. */
export function boot(web: string, tc = '', plans_ = '') {
  const D = `${web}/public/data/`;
  initSync({ module: readFileSync(web + '/src/wasm/kta_wasm_bg.wasm') });
  const man = JSON.parse(readFileSync(D + 'seoul.tiles.json', 'utf8'));
  let tiles = man.tiles;
  if (tc) { const [x, z, r = 1] = tc.split(',').map(Number); tiles = tiles.filter((t: any) => Math.max(Math.abs(t.ix - x), Math.abs(t.iz - z)) <= r); }
  const parts = tiles.map((t: any) => readFileSync(D + t.file));
  const head = 8 + 4 * parts.length, out = new Uint8Array(head + parts.reduce((a: number, b: any) => a + b.length, 0)), dv = new DataView(out.buffer);
  out.set([0x4b, 0x54, 0x41, 0x4d]); dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b: any, i: number) => { dv.setUint32(8 + 4 * i, b.length, true); out.set(b, o); o += b.length; });
  const gb = new GameBoot(out, 20261127, 200);
  // the stations with a plan of their real shape (public/data/stations, or the folder given)
  const PD = plans_ || `${D}stations`, texts = plans_ !== 'none' && existsSync(`${PD}/index.json`) ? JSON.parse(readFileSync(`${PD}/index.json`, 'utf8')).map((q: any) => readFileSync(`${PD}/${q.key}.json`, 'utf8')) : [];
  if (texts.length || plans_ === 'none') for (const q of JSON.parse(readFileSync(`${plans_ === 'none' ? D + 'stations' : PD}/index.json`, 'utf8'))) if (q.shops !== undefined) MAP_SHOPS.set(stationDef(q.name).name, q.shops);
  if (texts.length) { const no = gb.set_stations(`[${texts.join(',')}]`); if (no) console.log('left out by the core:', no); }
  while (!gb.step());
  const game = gb.finish();
  const sc = new THREE.Scene();
  let t = performance.now();
  const b = startStation(game, sc, texts.map((q: string) => JSON.parse(q)));
  let n = 0; while (!b.step(8) && n++ < 1e5) { if (n > 20 && !(b as any).warm) { (b as any).warm = 1; } b.station.update(0.016, true, 1e6, 1e6); }
  const st: any = b.station;
  console.log('data', Math.round(performance.now() - t), 'ms steps', n, 'solids', st.solids.length / 7, 'shops', st.shops.list.filter((q: any) => !['vending', 'locker', 'office'].includes(q.trade)).length, 'in stations', new Set(st.shops.list.filter((q: any) => !['vending', 'locker', 'office'].includes(q.trade)).map((q: any) => q.station)).size, 'stops', st.stops.length);
  return { game, st, scene: sc };
}

export function run(web: string, tc = '', out_ = '', plans_ = '') {
  const { st } = boot(web, tc, plans_);
  const res: any[] = [];
  let bad = 0;
  for (let h = 0; h < (process.env.HALLS === '0' ? 0 : st.stops.length); h++) {
    const s = st.stops[h]; const t0 = performance.now();
    try { const m = st.hallStats(h); res.push([s.name + '|' + s.line, m, Math.round(performance.now() - t0)]); }
    catch (e: any) { bad++; console.log('ERR', s.name, s.line, String(e.stack).split('\n').slice(0, 6).join('\n')); }
  }
  if (out_) writeFileSync(out_, JSON.stringify({ solids: [...st.solids].map((v: number) => Math.round(v * 1000) / 1000), res }));
  // sliced: how long the longest step of a build is
  if (process.env.HALLS !== '0') for (const s of st.stops.slice(0, 40)) { const p = s.platform; for (let i = 0; i < 1500; i++) { st.update(0.016, true, p.x, p.z); if (i > 5 && !st.lazy().building.length) break; } st.update(0.016, true, 1e6, 1e6); }
  // the planned stations, each built at once: every number finite
  const box = new THREE.Box3();
  for (const P of st.planStats()) {
    const t0 = performance.now();
    try {
      st.ensure(P.x, P.z, 1);
      const g = st.group.children.find((q: any) => q.name === `station ${P.name}`);
      let nan = 0, verts = 0, meshes = 0;
      box.makeEmpty();
      g.traverse((m: any) => { const a = m.geometry?.getAttribute('position'); if (!a) return; meshes++; verts += a.count; const A = m.userData.kept ?? a.array; for (let i = 0; i < A.length; i++) if (!Number.isFinite(A[i])) nan++; box.expandByObject(m); });
      if (nan || !verts) bad++;
      console.log('plan', P.name, 'meshes', meshes, 'vertices', verts, 'not finite', nan, 'ms', Math.round(performance.now() - t0));
    } catch (e: any) { bad++; console.log('ERR plan', P.name, String(e.stack).split('\n').slice(0, 5).join('\n')); }
    st.update(0.016, true, 1e6, 1e6);
  }
  const n1 = Math.max(1, res.length), sum = (k: string) => Math.round(res.reduce((a, r) => a + r[1][k], 0) / n1);
  console.log('halls', res.length, 'failed', bad, 'meshes', sum('meshes'), 'vertices', sum('verts'));
  const L = st.lazy(); console.log('lazy', L.frameMax.toFixed(1), JSON.stringify(Object.entries(L.steps).sort((a: any, b: any) => b[1] - a[1]).slice(0, 10)), 'builds', L.builds);
}
