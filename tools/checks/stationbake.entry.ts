// (bundled and run in Node by stationhalls.mjs; see stationbake.mjs)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { boot } from './stationhalls.entry';
import { readBaked } from '../../web/src/render/stationbaked';

const pad = (b: Uint8Array) => (b.length % 4 ? Buffer.concat([b, new Uint8Array(4 - (b.length % 4))]) : b);

/** The meshes of a built station [geometry's mesh, over the street] as the file render/stationbaked.ts reads. */
function pack(E: any, meshes: [any, number][]) {
  const out: Uint8Array[] = [], head: any = { meshes: [] };
  let at = 0;
  const put = (b: Uint8Array) => { const q = pad(b); out.push(q); at += q.length; return [at - q.length, b.length]; };
  for (const [m, u] of meshes) {
    const G = m.geometry, P = G.attributes.position.array as Float32Array, N = G.attributes.normal.array, U = G.attributes.uv.array, R = G.attributes.aRef?.array, n = P.length / 3;
    // corner: whole metres, so that the sum gives the positions back to the 0.1 mm
    const c = [Infinity, Infinity, Infinity];
    for (let i = 0; i < P.length; i++) c[i % 3] = Math.min(c[i % 3], P[i]);
    for (let k = 0; k < 3; k++) c[k] = Math.floor(c[k]);
    const seen = new Map<string, number>(), of: number[] = [], idx = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const key = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]},${N[i * 3].toFixed(4)},${N[i * 3 + 1].toFixed(4)},${N[i * 3 + 2].toFixed(4)},${U[i * 2]},${U[i * 2 + 1]}${R ? `,${R[i * 4]},${R[i * 4 + 1]},${R[i * 4 + 2]},${R[i * 4 + 3]}` : ''}`;
      let v = seen.get(key);
      if (v === undefined) { seen.set(key, (v = of.length)); of.push(i); }
      idx[i] = v;
    }
    // (the triangles keep their order: glass and flush decals are drawn as they were laid)
    const v = of.length, p = new Float32Array(v * 3), nn = new Float32Array(v * 4), uv = new Float32Array(v * 2), ref = R ? new Float32Array(v * 4) : null;
    of.forEach((i, k) => {
      for (let j = 0; j < 3; j++) { p[k * 3 + j] = P[i * 3 + j] - c[j]; nn[k * 4 + j] = N[i * 3 + j]; }
      uv[k * 2] = U[i * 2]; uv[k * 2 + 1] = U[i * 2 + 1];
      if (ref) for (let j = 0; j < 4; j++) ref[k * 4 + j] = R[i * 4 + j];
    });
    const w = v > 65535 ? 4 : 2, ib = w === 4 ? idx : new Uint16Array(idx), bytes = (a: any) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    head.meshes.push({
      n: m.name, o: m.renderOrder, u, v, i: n, c,
      s: [
        put(E.encodeGltfBuffer(E.encodeFilterExp(p, v, 12, 22), v, 12, 'ATTRIBUTES', 1)),
        put(E.encodeGltfBuffer(E.encodeFilterOct(nn, v, 8, 14), v, 8, 'ATTRIBUTES', 1)),
        put(E.encodeGltfBuffer(E.encodeFilterExp(uv, v, 8, 20), v, 8, 'ATTRIBUTES', 1)),
        ref ? put(E.encodeGltfBuffer(bytes(ref), v, 16, 'ATTRIBUTES', 1)) : [0, 0],
        put(E.encodeGltfBuffer(bytes(ib), n, w, 'TRIANGLES', 0)),
      ],
    });
  }
  let h = Buffer.from(JSON.stringify(head));
  h = Buffer.concat([h, Buffer.alloc((4 - (h.length % 4)) % 4, 32)]);
  const l = Buffer.alloc(8); l.write('KSB1'); l.writeUInt32LE(h.length, 4);
  return Buffer.concat([l, h, ...out]);
}

export async function run(web: string, tc = '', out = '', plans = '') {
  const req = createRequire(`${web}/../tools/asset-pipeline/package.json`), { MeshoptEncoder: E } = await import(pathToFileURL(req.resolve('meshoptimizer')).href);
  await E.ready; await MeshoptDecoder.ready;
  const { st, scene } = boot(web, tc, plans), dir = plans || `${web}/public/data/stations`, index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8'));
  if (out) mkdirSync(out, { recursive: true });
  const only = process.env.KEYS?.split(','), sum = { file: 0, gz: 0, raw: 0 };
  const find = (n: string) => { const r: any[] = []; scene.traverse((o: any) => o.name === n && r.push(o)); st.group.traverse((o: any) => o.name === n && !r.includes(o) && r.push(o)); return r; };
  for (const I of index) {
    if (only && !only.includes(I.key)) continue;
    const P = st.planStats().find((q: any) => q.name === I.name && Math.hypot(q.x - (I.bbox[0] + I.bbox[2]) / 2, q.z - (I.bbox[1] + I.bbox[3]) / 2) < 150);
    if (!P) { console.log(I.key, 'not on the map'); continue; }
    const say: string[] = [];
    // (the first build paints what all stations share: the third is the station's own cost)
    for (let n = 0; n < (process.env.TIMES ? 3 : 1); n++) {
      st.update(0.016, true, 1e6, 1e6);
      st.ensure(P.x, P.z, 1);
      const q = st.planStats().find((x: any) => x.name === P.name && x.x === P.x);
      say.push(`${q.ms} ms ${JSON.stringify(Object.fromEntries(Object.entries(q.parts).filter(([, v]: any) => v > 1).map(([k, v]: any) => [k, Math.round(v)])))}`);
    }
    const all: [any, number][] = [];
    let shops = 0, inst = 0, raw = 0, verts = 0;
    for (const [name, u] of [[`station ${I.name}`, 0], [`station ${I.name} over the street`, 1]] as const) for (const g of find(name)) g.traverse((m: any) => {
      if (!m.isMesh) return;
      if (m.isInstancedMesh) return void inst++;
      for (const a of Object.values(m.geometry.attributes) as any[]) raw += a.array.byteLength;
      verts += m.geometry.attributes.position.count;
      if (m.parent !== g || !m.name || m.name.startsWith('station ') || m.name.startsWith('fare gate')) return void shops++;
      all.push([m, u]);
    });
    const plain = pack(E, all), f = gzipSync(plain, { level: 9 }), gz = f.length;
    readBaked(new Uint8Array(plain));
    sum.file += plain.length; sum.gz += gz; sum.raw += raw;
    console.log(I.key, I.name, 'meshes', all.length, 'of shops and others', shops, 'instanced', inst, 'vertices', verts, 'raw MB', (raw / 1e6).toFixed(2), 'file kB', Math.round(plain.length / 1e3), 'gzip', Math.round(gz / 1e3), '\n   ', say.join('\n    '));
    if (out) writeFileSync(`${out}/${I.key}.bin`, f);
  }
  console.log('all: raw MB', (sum.raw / 1e6).toFixed(1), 'files MB', (sum.file / 1e6).toFixed(2), 'gzip', (sum.gz / 1e6).toFixed(2));
}
