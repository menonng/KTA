// Sign artwork that carries a real university's or company's name: point those signs at the artwork
// of a like sign with a made-up name (docs/brand-bible.md 3.6), without rendering the atlas again
// (its request file and 36 pages take hours). Safe to run again: nothing left, nothing changed.
//   node tools/signgen/real_names.mjs [web/public/data/seoul.signs.json]     prints what it did
//   CHECK=1: only looks, exit 1 when a real name is left
import fs from 'node:fs';
import { REAL } from './design.mjs';

const file = process.argv[2] ?? 'web/public/data/seoul.signs.json';
const d = JSON.parse(fs.readFileSync(file, 'utf8'));
const bad = d.signs.filter((s) => REAL.test(s.t));
if (process.env.CHECK) {
  console.log(`${bad.length} signs with a real name${bad.length ? ': ' + [...new Set(bad.map((s) => s.t))].join(' | ') : ''}`);
  process.exit(bad.length ? 1 : 0);
}
// what a clinic, a school or a shop says it is, so a dentist stays a dentist
const TRADE = ['이비인후과', '재활의학과', '비뇨의학과', '가정의학과', '소아청소년과', '정형외과', '피부과', '한의원', '내과', '안과', '치과', '약국', '의원', '공인중개사', '구제', '김밥', '밥상', '포차', '한식', '기념품'];
const trade = (t) => TRADE.find((q) => t.includes(q)) ?? '';
// (the convenience stores are walked into by their name: play/stores.ts)
const good = d.signs.filter((s) => !REAL.test(s.t) && !/GG24|CUZ|SIX-TEN|식스텐|광고/.test(s.t));
const log = new Map();
bad.forEach((s, i) => {
  const a = s.px[0] / s.px[1], w = trade(s.t);
  // (the same kind of business first; a medical one of another sort when it has none in this make)
  const med = ['clinic', 'dentist', 'pharmacy'];
  const make = good.filter((q) => q.st === s.st && q.g === s.g && !q.box === !s.box);
  let own = make.filter((q) => q.c === s.c);
  if (!own.length && med.includes(s.c)) own = make.filter((q) => med.includes(q.c));
  const like = own.map((q) => ({ q, e: Math.abs(Math.log(q.px[0] / q.px[1] / a)) + (trade(q.t) === w ? 0 : 0.6) }));
  if (!like.length) throw new Error(`nothing like ${s.t} (${s.c} ${s.st})`);
  like.sort((x, y) => x.e - y.e);
  // one of the nearest, not the same one every time
  const near = like.filter((q) => q.e < like[0].e + 0.06).slice(0, 12);
  const { q } = near[(i * 7) % near.length];
  const was = s.t;
  Object.assign(s, { t: q.t, l: q.l, r: q.r, px: q.px, box: q.box, off: q.off });
  const k = `${was} -> ${s.t}`;
  log.set(k, (log.get(k) ?? 0) + 1);
});
if (bad.length) fs.writeFileSync(file, JSON.stringify(d));
console.log(`${bad.length} signs renamed`);
for (const [k, n] of log) console.log(`  ${n} x ${k}`);
