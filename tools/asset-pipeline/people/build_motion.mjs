// Rebuild only the animation clips (people_anim.bin + the clips section of
// people.json) from the rest skeletons stored in people.json.
//
//   CMU=<cmu-mocap/data> node people/build_motion.mjs <models dir>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { BONES } from '../humans/skeleton.mjs';
import { buildClips, soleOf, hipsOf } from './clips.mjs';

const [OUT] = process.argv.slice(2);
if (!OUT || !process.env.CMU) throw new Error('usage: CMU=<cmu-mocap/data> node people/build_motion.mjs <models dir>');
const header = JSON.parse(readFileSync(join(OUT, 'people.json'), 'utf8'));
const bin = readFileSync(join(OUT, 'people.bin'));
const variants = {};
for (const [name, v] of Object.entries(header.variants)) {
  const pivot = BONES.map((_, i) => v.pivots.slice(i * 3, i * 3 + 3));
  const defs = Object.fromEntries(BONES.map((b, i) => [b, [pivot[i], v.defs.slice(i * 6, i * 6 + 3), v.defs.slice(i * 6 + 3, i * 6 + 6)]]));
  const pos = new Float32Array(bin.buffer, bin.byteOffset + v.pos, v.verts * 3);
  const sk = new Uint8Array(bin.buffer, bin.byteOffset + v.skin, v.verts * 4);
  const sw = new Uint8Array(bin.buffer, bin.byteOffset + v.weight, v.verts * 4);
  const verts = [];
  for (let i = 0; i < v.verts; i++) {
    const skin = [];
    for (let k = 0; k < 4; k++) if (sw[i * 4 + k]) skin.push([sk[i * 4 + k], sw[i * 4 + k] / 255]);
    verts.push({ p: [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], skin });
  }
  variants[name] = { pivot, defs, sex: v.sex, style: v.style ?? 'adult', ...soleOf(verts), ...hipsOf(verts, pivot) };
}
const { clips, buffer } = buildClips(process.env.CMU, variants, header.fps);
header.clips = clips;
header.anim = 'people_anim.bin';
writeFileSync(join(OUT, 'people_anim.bin'), buffer);
writeFileSync(join(OUT, 'people.json'), JSON.stringify(header));
console.log(`wrote people_anim.bin ${(buffer.length / 1024).toFixed(0)} KB`);
