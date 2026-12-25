// Alley props, step 3: meshes from bake.py -> two levels each, their maps -> one shared atlas, the
// sheet of paint.py -> its own maps. Writes web/public/models/alley.glb (geometry only, quantised,
// meshopt) and web/public/textures/alley/*.ktx2, and render/alleysheet.json (where things are on
// the sheet).
//
//   cd tools/asset-pipeline && npm ci && node alley/pack.mjs <work folder> [--meshes]
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { NodeBasisEncoder } from 'ktx2-encoder';

const here = dirname(fileURLToPath(import.meta.url));
const pub = join(here, '../../../web/public');
const work = process.argv[2];
const meshesOnly = process.argv.includes('--meshes');
const { props } = JSON.parse(readFileSync(join(here, 'alley.json'), 'utf8'));
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const basis = await new NodeBasisEncoder().init();

function ktx2(rgba, w, h, srgb, quality) {
  const enc = new basis.BasisEncoder();
  enc.setSliceSourceImage(0, rgba, w, h, 0);
  enc.setCreateKTX2File(true);
  enc.setMipGen(true);
  (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, srgb);
  enc.setUASTC(false);
  enc.setPerceptual(srgb);
  enc.setMipSRGB?.(srgb);
  enc.setQualityLevel?.(quality);
  const buf = new Uint8Array(w * h * 4 + 65536);
  const n = enc.encode(buf);
  enc.delete();
  if (!n) throw new Error('KTX2 encode failed');
  return buf.slice(0, n);
}

// ------------------------------------------------------------------ atlas
const W = 4096, PAGE = 2048, PAGES = 3;
const pageOf = (n) => (at[n][0] >= PAGE ? 1 : 0) + (at[n][1] >= PAGE ? 2 : 0);
const names = Object.keys(props).sort((a, b) => props[b].tile - props[a].tile);
const at = {};
{
  // tiles are powers of two: big ones first, in Z order of 512 px slots, so each lies whole in
  // one of the 2048 px pages (the encoder cannot take 4096)
  let i = 0;
  for (const n of names) {
    const k = props[n].tile / 512;
    const slot = i;
    i += k * k;
    let x = 0, y = 0;
    for (let b = 0; b < 3; b++) (x |= ((slot >> (2 * b)) & 1) << b), (y |= ((slot >> (2 * b + 1)) & 1) << b);
    at[n] = [x * 512, y * 512, props[n].tile];
  }
  if (i > PAGES * 16) throw new Error('atlas full: ' + i);
  console.log('atlas slots', i, 'of', PAGES * 16);
}

const lum = (p, i) => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
let seed = 1;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
/** Smooth noise over a tile (for grime). */
async function grime(size, cells) {
  const a = Buffer.alloc(cells * cells);
  for (let i = 0; i < a.length; i++) a[i] = rand() * 255;
  return sharp(a, { raw: { width: cells, height: cells, channels: 1 } }).resize(size, size, { kernel: 'cubic' }).extractChannel(0).raw().toBuffer();
}

/** The changes to the makers' colours (docs/licenses.md says so for each). */
const FIX = {
  // the makers' label and lettering painted out: the polygon's texels take the average of the
  // plain plastic round about, with the plastic's own fine grain
  async can(p, s) {
    const poly = [[[0.0, 0.33], [0.1, 0.33], [0.26, 0.42], [0.2, 0.77], [0, 0.72]], [[0.24, 0.29], [0.49, 0.24], [0.56, 0.5], [0.31, 0.57]], [[0.8, 0.1], [0.97, 0.1], [0.97, 0.42], [0.8, 0.36]]];
    const inside = (x, y) => poly.some((q) => {
      let c = false;
      for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c;
      return c;
    });
    const g = await grime(s, 12), f = await grime(s, 160);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      if (!inside(x / s, y / s)) continue;
      const i = (y * s + x) * 4, k = 0.86 + 0.12 * (g[y * s + x] / 255) + 0.04 * (f[y * s + x] / 255);
      p[i] = 226 * k; p[i + 1] = 222 * k; p[i + 2] = 210 * k;
    }
  },
  /** plain plastic for the instance colour, grimy */
  async crate(p, s, orm) {
    const g = await grime(s, 9), f = await grime(s, 90);
    for (let j = 0; j < s * s; j++) {
      const ao = Math.pow(orm[j * 4] / 255, 0.7);
      const k = 235 * (0.62 + 0.3 * (g[j] / 255) + 0.08 * (f[j] / 255)) * (0.35 + 0.65 * ao);
      p[j * 4] = k; p[j * 4 + 1] = k * 0.985; p[j * 4 + 2] = k * 0.955;
      orm[j * 4 + 1] = 110 + 70 * (g[j] / 255);
      orm[j * 4 + 2] = 0;
    }
  },
  async chair(p, s) {
    const g = await grime(s, 10);
    for (let j = 0; j < s * s; j++) {
      const k = Math.min(255, 60 + lum(p, j * 4) * 1.15) * (0.82 + 0.18 * (g[j] / 255));
      p[j * 4] = k; p[j * 4 + 1] = k; p[j * 4 + 2] = k * 0.98;
    }
  },
  async cone(p, s) {
    const g = await grime(s, 14);
    for (let j = 0; j < s * s; j++) {
      const i = j * 4, k = 0.62 + 0.38 * Math.min(1, (g[j] / 255) * 1.4);
      if (p[i] - p[i + 2] > 90) { p[i] = 204 * k; p[i + 1] = 66 * k; p[i + 2] = 34 * k; }
      else for (let c = 0; c < 3; c++) p[i + c] *= k;
    }
  },
  async truck(p, s) {
    for (let j = 0; j < s * s; j++) {
      const i = j * 4;
      if (p[i] - p[i + 2] > 70) { const k = lum(p, i) * 0.95; p[i] = k * 0.42; p[i + 1] = k * 0.62; p[i + 2] = k * 0.6; }
    }
  },
  async baga(p, s) { for (let j = 0; j < s * s; j++) { const k = Math.min(250, 150 + lum(p, j * 4) * 1.5); p[j * 4] = k; p[j * 4 + 1] = k; p[j * 4 + 2] = k; } },
  async bagb(p, s) { return FIX.baga(p, s); },
  async dish(p, s) {
    for (let j = 0; j < s * s; j++) { const i = j * 4, k = 70 + lum(p, i) * 1.15; for (let c = 0; c < 3; c++) p[i + c] = p[i + c] * 0.35 + k * 0.65; }
  },
  async ladder(p, s) { const g = await grime(s, 12); for (let j = 0; j < s * s; j++) for (let c = 0; c < 3; c++) p[j * 4 + c] *= 0.62 + 0.3 * (g[j] / 255); },
};

/** Plastic, paper and plants whose source files call them metal: [least roughness 0-255]. */
// painted sheet steel is no metal either; bare steel stands mostly in shade here, where a full metal
// is black: [most metalness 0-255, least roughness, colour gain]
const STEEL = { acwall: [0, 150, 1.28], keg: [90, 110, 1.2], bucket: [70, 130, 1], ladder: [90, 110, 1], bike: [70, 120, 1.1] };
const PLAIN = { can: 100, crate: 100, chair: 105, baga: 85, bagb: 85, bin: 110, cone: 120, boxes: 190, dracena: 120, shrub: 130, flowers: 140 };

async function atlas() {
  const a = Buffer.alloc(W * W * 4, 255), n = Buffer.alloc((W / 2) ** 2 * 4, 255), o = Buffer.alloc((W / 2) ** 2 * 4, 255);
  for (let i = 0; i < n.length; i += 4) (n[i] = 128), (n[i + 1] = 128);
  for (const [name, [x, y, s]] of Object.entries(at)) {
    const rd = async (t) => sharp(join(work, `${name}_${t}.png`)).ensureAlpha().raw().toBuffer();
    const pa = await rd('a'), po = await rd('o');
    await FIX[name]?.(pa, s, po);
    if (STEEL[name]) {
      const [m, r, k] = STEEL[name];
      for (let i = 0; i < po.length; i += 4) {
        po[i + 2] = Math.min(po[i + 2], m);
        po[i + 1] = Math.max(po[i + 1], r);
        for (let c = 0; c < 3; c++) pa[i + c] = Math.min(255, pa[i + c] * k);
      }
    }
    if (PLAIN[name]) for (let i = 0; i < po.length; i += 4) (po[i + 2] = 0), (po[i + 1] = Math.max(po[i + 1], PLAIN[name]));
    for (let r = 0; r < s; r++) pa.copy(a, ((y + r) * W + x) * 4, r * s * 4, (r + 1) * s * 4);
    const h = s / 2;
    const half = (buf) => sharp(buf, { raw: { width: s, height: s, channels: 4 } }).resize(h, h, { kernel: 'cubic' }).raw().toBuffer();
    const pn = await half(await rd('n')), ho = await half(po);
    for (let r = 0; r < h; r++) {
      pn.copy(n, ((y / 2 + r) * (W / 2) + x / 2) * 4, r * h * 4, (r + 1) * h * 4);
      ho.copy(o, ((y / 2 + r) * (W / 2) + x / 2) * 4, r * h * 4, (r + 1) * h * 4);
    }
  }
  return { a, n, o };
}

// ------------------------------------------------------------------ meshes
function weld(raw) {
  const nV = raw.length / 8, map = new Map(), idx = new Uint32Array(nV), out = [];
  for (let i = 0; i < nV; i++) {
    const v = raw.subarray(i * 8, i * 8 + 8);
    const key = `${Math.round(v[0] * 5e3)},${Math.round(v[1] * 5e3)},${Math.round(v[2] * 5e3)},${Math.round(v[3] * 24)},${Math.round(v[4] * 24)},${Math.round(v[5] * 24)},${Math.round(v[6] * 4096)},${Math.round(v[7] * 4096)}`;
    let j = map.get(key);
    if (j === undefined) { j = out.length / 8; map.set(key, j); out.push(...v); }
    idx[i] = j;
  }
  const keep = [];
  for (let t = 0; t < nV; t += 3) if (idx[t] !== idx[t + 1] && idx[t + 1] !== idx[t + 2] && idx[t] !== idx[t + 2]) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  return { v: new Float32Array(out), i: new Uint32Array(keep) };
}
function compact(v, i) {
  const map = new Map(), out = [], ni = new Uint32Array(i.length);
  i.forEach((x, k) => { let j = map.get(x); if (j === undefined) { j = map.size; map.set(x, j); out.push(...v.subarray(x * 8, x * 8 + 8)); } ni[k] = j; });
  return { v: new Float32Array(out), i: ni };
}
function reduce(m, tris, loose) {
  if (m.i.length / 3 <= tris) return m;
  const n = m.v.length / 8, pos = new Float32Array(n * 3), att = new Float32Array(n * 5);
  for (let k = 0; k < n; k++) { pos.set(m.v.subarray(k * 8, k * 8 + 3), k * 3); att.set(m.v.subarray(k * 8 + 3, k * 8 + 8), k * 5); }
  const w = loose ? [0.05, 0.05, 0.05, 0.3, 0.3] : [0.25, 0.25, 0.25, 1, 1];
  let [ix] = MeshoptSimplifier.simplifyWithAttributes(m.i, pos, 3, att, 5, w, null, tris * 3, loose ? 0.25 : 0.05, []);
  if (loose && ix.length > tris * 3 * 2.2) {
    const [q] = MeshoptSimplifier.simplifySloppy(m.i, pos, 3, null, tris * 3, 0.2);
    if (q.length > 60) ix = q;
  }
  return compact(m.v, ix);
}

/** A plant from afar: some of its leaves, each larger and in few triangles. */
function thin(m, tris) {
  const n = m.v.length / 8, root = new Int32Array(n).map((_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  const byPos = new Map();
  for (let i = 0; i < n; i++) {
    const k = `${m.v[i * 8].toFixed(4)},${m.v[i * 8 + 1].toFixed(4)},${m.v[i * 8 + 2].toFixed(4)}`;
    if (byPos.has(k)) root[find(i)] = find(byPos.get(k)); else byPos.set(k, i);
  }
  for (let t = 0; t < m.i.length; t += 3) (root[find(m.i[t])] = find(m.i[t + 1])), (root[find(m.i[t + 1])] = find(m.i[t + 2]));
  const comps = new Map();
  for (let t = 0; t < m.i.length; t += 3) { const r = find(m.i[t]); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(m.i[t], m.i[t + 1], m.i[t + 2]); }
  const list = [...comps.values()], big = list.filter((c) => c.length > 60 * 3), small = list.filter((c) => c.length <= 60 * 3);
  const every = Math.max(1, Math.ceil((small.length * 4) / tris));
  const v = new Float32Array(m.v), idx = [];
  const pick = small.filter((_, i) => i % every === 0);
  for (const c of pick) {
    const mid = [0, 0, 0];
    for (const i of c) for (let k = 0; k < 3; k++) mid[k] += m.v[i * 8 + k] / c.length;
    const g = Math.min(2.2, Math.sqrt(every) * 1.05);
    for (const i of new Set(c)) for (let k = 0; k < 3; k++) v[i * 8 + k] = mid[k] + (m.v[i * 8 + k] - mid[k]) * g;
  }
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) pos.set(v.subarray(i * 8, i * 8 + 3), i * 3);
  for (const c of [...pick, ...big]) {
    const [ix] = MeshoptSimplifier.simplify(new Uint32Array(c), pos, 3, Math.min(c.length, (c.length > 180 ? Math.max(6, Math.round((tris * 0.5) / big.length)) : 4) * 3), 1, []);
    idx.push(...(ix.length ? ix : c.slice(0, 6)));
  }
  return compact(v, new Uint32Array(idx));
}

const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const Q = 8000; // positions in 1/8 mm
let total = 0;
for (const name of Object.keys(props)) {
  const b = readFileSync(join(work, name + '.bin'));
  const full = weld(new Float32Array(b.buffer, b.byteOffset, b.length / 4));
  const [t0, t1] = props[name].tris;
  const [ax, ay, s] = at[name].map((v, i) => (i < 2 ? v % PAGE : v));
  [reduce(full, t0, false), props[name].leafy ? thin(full, t1) : reduce(full, t1, true)].forEach((m, l) => {
    const n = m.v.length / 8;
    const P = new Int16Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2);
    for (let k = 0; k < n; k++) {
      const v = m.v.subarray(k * 8, k * 8 + 8);
      for (let c = 0; c < 3; c++) (P[k * 3 + c] = Math.round(v[c] * Q)), (N[k * 3 + c] = Math.round(v[3 + c] * 127));
      U[k * 2] = Math.round(((ax + 1 + Math.min(1, Math.max(0, v[6])) * (s - 2)) / PAGE) * 65535);
      U[k * 2 + 1] = Math.round(((ay + 1 + Math.min(1, Math.max(0, v[7])) * (s - 2)) / PAGE) * 65535);
    }
    const acc = (type, arr, norm) => doc.createAccessor().setType(type).setArray(arr).setNormalized(norm).setBuffer(buffer);
    const prim = doc.createPrimitive().setAttribute('POSITION', acc('VEC3', P, false)).setAttribute('NORMAL', acc('VEC3', N, true)).setAttribute('TEXCOORD_0', acc('VEC2', U, true)).setIndices(acc('SCALAR', new Uint16Array(m.i), false));
    scene.addChild(doc.createNode(`${name}.${l}.${pageOf(name)}`).setMesh(doc.createMesh(`${name}.${l}`).addPrimitive(prim)).setScale([1 / Q, 1 / Q, 1 / Q]));
    total += m.i.length / 3;
    process.stdout.write(`${l ? '' : name} ${m.i.length / 3}${l ? '\n' : ' /'}`);
  });
}
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const glb = await io.writeBinary(doc);
writeFileSync(join(pub, 'models/alley.glb'), glb);
console.log('triangles', total, 'alley.glb', glb.length);

// ------------------------------------------------------------------ textures
if (!meshesOnly) {
  const dir = join(pub, 'textures/alley');
  mkdirSync(dir, { recursive: true });
  const { a, n, o } = await atlas();
  await sharp(a, { raw: { width: W, height: W, channels: 4 } }).removeAlpha().jpeg({ quality: 90 }).toFile(join(work, 'atlas_look.jpg'));
  const out = (f, d) => { writeFileSync(join(dir, f), d); console.log(f, d.length); };
  for (let q = 0; q < PAGES; q++) {
    const cut = (buf, w) => sharp(buf, { raw: { width: w, height: w, channels: 4 } }).extract({ left: (q & 1) * (w / 2), top: (q >> 1) * (w / 2), width: w / 2, height: w / 2 }).raw().toBuffer();
    out(`props${q}_a.ktx2`, ktx2(await cut(a, W), PAGE, PAGE, true, 200));
    out(`props${q}_n.ktx2`, ktx2(await cut(n, W / 2), PAGE / 2, PAGE / 2, false, 180));
    out(`props${q}_o.ktx2`, ktx2(await cut(o, W / 2), PAGE / 2, PAGE / 2, false, 120));
  }
  const S = 2048;
  const sa = await sharp(join(work, 'sheet_a.png')).ensureAlpha().raw().toBuffer();
  const h = await sharp(join(work, 'sheet_h.png')).extractChannel(0).raw().toBuffer();
  const sn = Buffer.alloc(S * S * 4, 255);
  const H = (x, y) => h[Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))] / 255;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * 2.2, dy = (H(x, y - 1) - H(x, y + 1)) * 2.2, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    sn[i] = 127.5 - (dx / l) * 127.5; sn[i + 1] = 127.5 - (dy / l) * 127.5; sn[i + 2] = 127.5 + (1 / l) * 127.5;
  }
  out('sheet_a.ktx2', ktx2(sa, S, S, true, 220));
  out('sheet_n.ktx2', ktx2(await sharp(sn, { raw: { width: S, height: S, channels: 4 } }).resize(1024, 1024).raw().toBuffer(), 1024, 1024, false, 180));
  out('sheet_o.ktx2', ktx2(await sharp(join(work, 'sheet_r.png')).resize(1024, 1024).ensureAlpha().raw().toBuffer(), 1024, 1024, false, 110));
  const reg = JSON.parse(readFileSync(join(work, 'sheet.json'), 'utf8'));
  writeFileSync(join(here, '../../../web/src/render/alleysheet.json'), '{\n' + Object.entries(reg).map(([k, v]) => `  "${k}": ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
}
