// Rebuild only the animation clips (people_anim.binz + the clips section of
// people.json) from the rest skeletons stored in people.json.
//
//   node people/build_motion.mjs <models dir>                      every clip
//   ONLY=walk0,run node people/build_motion.mjs <models dir>       these; the others stay as they are
//   SET=b ...                                                      the second set (people_b.*)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { BONES } from '../humans/skeleton.mjs';
import { buildClips, soleOf, hipsOf } from './clips.mjs';
import { footProfile } from './gait.mjs';

const [OUT] = process.argv.slice(2);
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const SET = process.env.SET ? `_${process.env.SET}` : '';
if (!OUT) throw new Error('usage: [ONLY=<clips>] [SET=b] node people/build_motion.mjs <models dir>');
const header = JSON.parse(readFileSync(join(OUT, `people${SET}.json`), 'utf8'));
const bin = gunzipSync(readFileSync(join(OUT, `people${SET}.binz`)));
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
  variants[name] = { pivot, defs, sex: v.sex, style: v.style ?? 'adult', profile: footProfile(verts, pivot), ...soleOf(verts), ...hipsOf(verts, pivot) };
}
let { clips, buffer } = buildClips(variants, header.fps, ONLY);
if (ONLY) {
  // Keep the other clips' data where it is; the new ones go after it.
  const old = gunzipSync(readFileSync(join(OUT, header.anim)));
  const kept = {};
  const parts = [];
  let at = 0;
  const stride = (3 + BONES.length * 4) * 2;
  for (const [cn, c] of Object.entries(header.clips)) {
    if (ONLY.includes(cn)) continue;
    kept[cn] = { ...c, variants: {} };
    for (const [vn, v] of Object.entries(c.variants)) {
      parts.push(old.subarray(v.data, v.data + c.frames * stride));
      kept[cn].variants[vn] = { ...v, data: at };
      at += c.frames * stride;
    }
  }
  for (const c of Object.values(clips)) for (const v of Object.values(c.variants)) v.data += at;
  clips = { ...kept, ...clips };
  buffer = Buffer.concat([...parts, buffer]);
}
header.clips = clips;
header.anim = `people${SET}_anim.binz`;
header.animFormat = 'i16';
writeFileSync(join(OUT, header.anim), gzipSync(buffer, { level: 9 }));
writeFileSync(join(OUT, `people${SET}.json`), JSON.stringify(header));
console.log(`wrote ${header.anim} ${(buffer.length / 1024).toFixed(0)} KB`);
