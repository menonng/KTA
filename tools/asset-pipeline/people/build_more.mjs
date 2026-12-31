// Extra designed clips loaded after the start (people_more.json + people_more.binz), so the
// boot download stays as it is: the protagonist's eating and drinking moves (his variant only),
// the shop clerks' work and the crowd's everyday upper-body moves (every crowd variant: phone,
// call, coffee, umbrella, talking, strap and pole, dozing, reading, bag, smoking, and the moves
// of citizens who step in: grab, press, guard). The game adds them to each body's animation
// texture when they arrive (render/humans.ts loadMoreClips).
//
//   node people/build_more.mjs <models dir>          the first set (people.json)
//   SET=b node people/build_more.mjs <models dir>    the second (people_b.json -> people_b_more.*)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { BONES } from '../humans/skeleton.mjs';
import { designedUse } from '../humans/use.mjs';

const [OUT] = process.argv.slice(2);
if (!OUT) throw new Error('usage: node people/build_more.mjs <models dir>');
const SET = process.env.SET ? `_${process.env.SET}` : '';
const header = JSON.parse(readFileSync(join(OUT, `people${SET}.json`), 'utf8'));
const names = Object.keys(header.variants);
const hero = names.includes('hero') ? 'hero' : '';

// clip: [seconds, fps, once, who]
const SPECS = {
  eat2: [3.2, 10, false, 'hero'],
  eat1: [3, 10, false, 'hero'],
  sip: [3.5, 10, false, 'hero'],
  straw: [4, 10, false, 'hero'],
  pick: [2.6, 10, false, 'hero'],
  lick: [2.6, 10, false, 'hero'],
  swig: [3, 10, false, 'hero'],
  open: [1, 10, true, 'hero'],
  toss: [0.9, 10, true, 'hero'],
  // Dragging a driver out of the seat (web/src/play/oust.ts): low as in a car, high as off a motorbike.
  yank: [1.35, 20, true, 'hero'],
  yankh: [1.35, 20, true, 'hero'],
  wipe: [3, 10, false, 'crowd'],
  shelf: [4, 10, false, 'crowd'],
  bow: [1.6, 10, true, 'crowd'],
  // Everyday life over a walk, a stand or a seat (render/humans.ts plays them on the upper body).
  text: [3, 4, false, 'crowd'],
  text1: [3, 4, false, 'crowd'],
  call: [4, 3, false, 'crowd'],
  carry: [2, 4, false, 'crowd'],
  umb: [2, 4, false, 'crowd'],
  talk: [4, 6, false, 'crowd'],
  strap: [4, 3, false, 'crowd'],
  pole: [4, 3, false, 'crowd'],
  doze: [6, 4, false, 'crowd'],
  read: [5, 4, false, 'crowd'],
  bag: [3, 5, false, 'crowd'],
  smoke: [5, 4, false, 'crowd'],
  grab: [1, 10, false, 'crowd'],
  press: [1.4, 8, false, 'crowd'],
  guard: [0.8, 10, false, 'crowd'],
  box: [2, 4, false, 'crowd'],
  packs: [3, 3, false, 'crowd'],
  pockets: [4, 3, false, 'crowd'],
  fold: [5, 3, false, 'crowd'],
  behind: [5, 3, false, 'crowd'],
  lean: [8, 3, false, 'crowd'],
  push: [3, 3, false, 'crowd'],
  // One turn of a bicycle's cranks (the game sets the phase from the wheels: render/traffic.ts).
  cycle: [1.2, 10, false, 'all'],
  // A street performance: the singer, and applause among those who stopped to listen.
  sing: [6, 5, false, 'crowd'],
  clap: [2, 14, false, 'crowd'],
};

const variants = {};
for (const [name, v] of Object.entries(header.variants)) {
  const pivot = BONES.map((_, i) => v.pivots.slice(i * 3, i * 3 + 3));
  const defs = Object.fromEntries(BONES.map((b, i) => [b, [pivot[i], v.defs.slice(i * 6, i * 6 + 3), v.defs.slice(i * 6 + 3, i * 6 + 6)]]));
  variants[name] = { pivot, defs, sex: v.sex, style: v.style ?? 'adult' };
}
const stride = BONES.length * 4 + 3;
const chunks = [];
let at = 0;
const clips = {};
for (const [cn, [seconds, fps, once, who]] of Object.entries(SPECS)) {
  if (who === 'hero' && !hero) continue;
  const c = { fps, variants: {} };
  for (const [name, b] of Object.entries(variants)) {
    if (who !== 'all' && (who === 'hero' ? name !== hero : name === hero)) continue;
    const r = designedUse(b, cn, fps, seconds, once);
    const arr = new Int16Array(r.data.length);
    for (let i = 0; i < r.data.length; i++) arr[i] = Math.max(-32767, Math.min(32767, Math.round(r.data[i] * (i % stride < 3 ? 8192 : 32767))));
    const buf = Buffer.from(arr.buffer);
    chunks.push(buf);
    c.frames = r.frames;
    c.variants[name] = { data: at, speed: 0 };
    at += buf.length;
  }
  clips[cn] = c;
}
const buffer = Buffer.concat(chunks);
writeFileSync(join(OUT, `people${SET}_more.binz`), gzipSync(buffer, { level: 9 }));
writeFileSync(join(OUT, `people${SET}_more.json`), JSON.stringify({ animFormat: 'i16', anim: `people${SET}_more.binz`, clips }));


console.log(`wrote people${SET}_more.binz ${(buffer.length / 1024).toFixed(0)} KB raw, ${Object.keys(clips).length} clips`);
