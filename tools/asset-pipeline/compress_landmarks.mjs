// Shrink the Blender landmark exports (models/lm_<id>.glb) for shipping: quantised vertex
// attributes (KHR_mesh_quantization) and meshopt-compressed buffers (EXT_meshopt_compression).
// The game's landmark loader decodes them with three.js's MeshoptDecoder.
// Empty nodes stay: the sign anchors ("sign:<name>") are leaves without a mesh.
//
// Cloudflare Pages refuses any file over 25 MiB, so a raw export of a detailed landmark (the old
// Seoul Station with its stone joints and dentils was 31 MB) breaks every deployment. Run this
// after each tools/asset-pipeline/blender/landmarks.py export.
//
// Usage: node compress_landmarks.mjs <models_dir> [id ...]   (no ids: every lm_*.glb)
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

const [dir, ...ids] = process.argv.slice(2);
if (!dir) {
  console.error('usage: node compress_landmarks.mjs <models_dir> [id ...]');
  process.exit(2);
}
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });

const files = ids.length ? ids.map((i) => `lm_${i}.glb`) : readdirSync(dir).filter((f) => /^lm_.*\.glb$/.test(f)).sort();
for (const f of files) {
  const path = join(dir, f);
  const before = statSync(path).size;
  const doc = await io.read(path);
  if (doc.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression')) {
    console.log(`${f}: already compressed (${(before / 1048576).toFixed(1)} MiB)`);
    continue;
  }
  // 14-bit positions keep about 6 mm over a 100 m building; colours stay 8-bit.
  await doc.transform(prune({ keepLeaves: true, keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeColor: 8 }));
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(path, doc);
  const after = statSync(path).size;
  console.log(`${f}: ${(before / 1048576).toFixed(1)} -> ${(after / 1048576).toFixed(1)} MiB`);
}
