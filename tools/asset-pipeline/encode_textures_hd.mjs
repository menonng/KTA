// Encode the high-resolution wall and ground layers (fetch_textures_hd.py) into one KTX2 file per
// layer and map, for the 높음·최상 tiers. The game assembles them into the same 2D arrays as the
// small files (web/src/render/textures.ts), so the layer order is textures.json's.
//   albedo: UASTC (sRGB) + RDO + Zstd, 2048 px with mips: ETC1S at this size smears the mortar
//           joints and tile edges into blocks, which is what the small set looked like up close;
//   normal: UASTC (linear, normal-map preset) + RDO + Zstd, 1024 px with mips.
// Also writes index.json: { walls: [ids], ground: [ids], size: {...} }.
// Usage: node encode_textures_hd.mjs <work_dir> <out_dir> [--albedo uastc|etc1s] [--rdo <scalar>] [--only <id> | --index-only]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeBasisEncoder } from 'ktx2-encoder';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const [work, out] = args;
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const albedoMode = opt('--albedo', 'uastc');
const rdo = Number(opt('--rdo', '1'));
const only = opt('--only', null);
const lambda = opt('--lambda', null);
const indexOnly = args.includes('--index-only'); // write index.json only (after --only runs in parallel)
const spec = JSON.parse(readFileSync(join(here, 'textures.json'), 'utf8'));
const manifest = JSON.parse(readFileSync(join(work, 'manifest.json'), 'utf8'));
mkdirSync(out, { recursive: true });
const mod = await new NodeBasisEncoder().init();

function encodeOne(id, kind) {
  const enc = new mod.BasisEncoder();
  try {
    enc.setTexType(0); // cBASISTexType2D
    const m = manifest[`${id}_${kind}`];
    const raw = new Uint8Array(readFileSync(join(work, `${id}_${kind}.rgba`)));
    enc.setSliceSourceImage(0, raw, m.w, m.h, 0);
    enc.setCreateKTX2File(true);
    enc.setMipGen(true);
    const srgb = kind === 'diff';
    (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, srgb);
    if (kind === 'diff' && albedoMode === 'etc1s') {
      enc.setUASTC(false);
      enc.setPerceptual(true);
      enc.setQualityLevel?.(255);
    } else {
      enc.setUASTC(true);
      enc.setPerceptual(srgb);
      if (!srgb) (enc.setNormalMapPreset ?? enc.setNormalMap).call(enc);
      enc.setKTX2UASTCSupercompression(true);
      enc.setRDOUASTC(true);
      enc.setRDOUASTCQualityScalar(rdo);
      if (lambda !== null) enc.setLambda(Number(lambda));
    }
    const buf = new Uint8Array(Math.ceil(m.w * m.h * 4 * 1.4) + 65536);
    const n = enc.encode(buf);
    if (!n) throw new Error(`encode failed: ${id} ${kind}`);
    return buf.slice(0, n);
  } finally {
    enc.delete();
  }
}

const index = { size: { albedo: 0, normal: 0 } };
for (const [name, a] of Object.entries(spec.arrays)) {
  index[name] = a.layers.map((l) => l.id);
  for (const id of index[name]) for (const kind of ['diff', 'nor']) index.size[kind === 'diff' ? 'albedo' : 'normal'] = manifest[`${id}_${kind}`].w;
  for (const id of index[name]) {
    if ((only && id !== only) || indexOnly) continue;
    for (const kind of ['diff', 'nor']) {
      const data = encodeOne(id, kind);
      writeFileSync(join(out, `${id}_${kind === 'diff' ? 'a' : 'n'}.ktx2`), data);
      console.log(`${id}_${kind}`, (data.length / 1024).toFixed(0) + ' KB');
    }
  }
}
if (!only) writeFileSync(join(out, 'index.json'), JSON.stringify(index) + '\n');
