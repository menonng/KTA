// The second set of wall photos (walls_extra.py) as KTX2 arrays of 512 px layers. The game lays
// each layer out as a repeat of itself behind the first nine (web/src/render/textures.ts withExtra),
// so one file serves both sizes of the set:
//   walls2_albedo.ktx2 ETC1S, for the small set (it must come out in the same GPU format);
//   hd/walls2_a.ktx2   UASTC, for the HD set;  walls2_normal.ktx2 UASTC, for both.
// Usage: node encode_walls_extra.mjs <work_dir> <web/public/textures>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NodeBasisEncoder } from 'ktx2-encoder';
const [work, out] = process.argv.slice(2);
const { layers, size } = JSON.parse(readFileSync(join(work, 'manifest.json'), 'utf8'));
const mod = await new NodeBasisEncoder().init();
for (const [file, kind, uastc] of [['walls2_albedo.ktx2', 'diff', false], ['hd/walls2_a.ktx2', 'diff', true], ['walls2_normal.ktx2', 'nor', true]]) {
  const enc = new mod.BasisEncoder(), srgb = kind === 'diff';
  enc.setTexType(1);
  layers.forEach((id, i) => enc.setSliceSourceImage(i, new Uint8Array(readFileSync(join(work, `${id}_${kind}.rgba`))), size, size, 0));
  enc.setCreateKTX2File(true);
  enc.setMipGen(true);
  enc.setUASTC(uastc);
  enc.setPerceptual(srgb);
  (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, srgb);
  if (!uastc) enc.setQualityLevel?.(220);
  else {
    if (!srgb) (enc.setNormalMapPreset ?? enc.setNormalMap).call(enc);
    enc.setKTX2UASTCSupercompression(true);
    enc.setRDOUASTC(true);
    enc.setRDOUASTCQualityScalar(srgb ? 1 : 2);
  }
  const buf = new Uint8Array(size * size * 4 * layers.length * 1.4 + 65536 | 0);
  const n = enc.encode(buf);
  if (!n) throw new Error(`encode failed: ${file}`);
  writeFileSync(join(out, file), buf.slice(0, n));
  console.log(file, (n / 1024).toFixed(0), 'KB');
  enc.delete();
}
