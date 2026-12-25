// What the game needs to paint a sign again at full size when the player stands before it
// (web/src/render/signhd.ts, signpaint.ts): the atlas's requests, without the words only the
// generator reads, and the letters each font has to have. Run after gen.mjs and real_names.mjs:
//   node tools/signgen/hd_data.mjs data-src/gen/seoul.signreq.json web/public seoul <letters.json>
//   python3 -I tools/signgen/hd_fonts.py <letters.json> <@fontsource folder> web/public/data/signhd
// Fails when a sign's design no longer gives the name the atlas shows.
import fs from 'node:fs';
import { FALLBACK, makeDesign, setRegion } from './design.mjs';
import { lettersOf, parseFont, withFallbacks } from './paint.mjs';

const [reqFile, pub, region, lettersFile] = process.argv.slice(2);
const reqs = JSON.parse(fs.readFileSync(reqFile, 'utf8')).signs;
const { signs } = JSON.parse(fs.readFileSync(`${pub}/data/${region}.signs.json`, 'utf8'));
const design = (i) => {
  setRegion(region);
  if (reqs[i].r) setRegion(reqs[i].r);
  return withFallbacks(makeDesign(reqs[i], i));
};
const all = reqs.map((_, i) => design(i));
const same = (d, s) => (d.text || '') === s.t && d.style === s.st;
// (real_names.mjs points some signs at another's artwork: its place in the atlas says whose)
const key = (s) => `${s.l}:${s.r}`;
const owner = new Map();
signs.forEach((s, i) => same(all[i], s) && owner.set(key(s), i));
const from = signs.map((s, i) => (same(all[i], s) ? i : owner.get(key(s)) ?? -1));
const lost = from.filter((i) => i < 0).length;
if (lost > signs.length * 0.01) throw new Error(`${lost} of ${signs.length} signs have no design any more`);

// columns of the requests, each word once
const used = [...new Set(from)].filter((i) => i >= 0);
const cols = {};
for (const k of ['k', 'c', 't', 'fg', 'bg', 'w', 'h', 's', 'f', 'ten', 'r']) {
  const words = new Map(), v = reqs.map((r) => {
    const j = JSON.stringify(r[k] ?? null);
    if (!words.has(j)) words.set(j, words.size);
    return words.get(j);
  });
  cols[k] = words.size < reqs.length / 4 ? { words: [...words.keys()].map((j) => JSON.parse(j)), v } : { v: reqs.map((r) => r[k] ?? null) };
}
const moved = [];
from.forEach((f, i) => f !== i && moved.push(i, f));
fs.mkdirSync(`${pub}/data/signhd`, { recursive: true });
fs.writeFileSync(`${pub}/data/signhd/${region}.json`, JSON.stringify({ region, n: reqs.length, moved, cols }));

const need = {};
for (const [spec, text] of lettersOf(used.map((i) => all[i]))) {
  const [face, fb = 'ko'] = spec.split('|');
  const { weight, fam } = parseFont(face);
  (need[spec] = { emoji: spec === 'EMOJI', weight, chain: [fam, ...(FALLBACK[fb] ?? FALLBACK.ko)], text: [...new Set([...text])].join('') });
}
fs.writeFileSync(lettersFile, JSON.stringify(need));
console.log(`${reqs.length} signs, ${moved.length / 2} with another's artwork, ${lost} without a design; ${Object.keys(need).length} fonts wanted`);
