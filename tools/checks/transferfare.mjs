// One fare through a transfer: the card and the gates' own code (play/tcard.ts, play/gates.ts) along
// every way examples/linkwalk walked from one line's platform to the other's, in Node, no browser.
//   WAYS=/tmp/ways.tsv cargo run --release -p kta-core --example linkwalk -- web/public/data/tiles seoul
//   node tools/checks/transferfare.mjs /tmp/ways.tsv        (after a wasm build; about a minute)
// Tapped in through a gate of the first line, walked over at 1.4 m/s, tapped out through a gate of
// the second: one base fare in all, no tap and no evasion on the way. Ends with 1 otherwise.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const web = path.join(root, 'web');
const { rolldown } = await import(pathToFileURL(createRequire(path.join(web, 'package.json')).resolve('rolldown')).href);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-fare-'));
const src = (p) => JSON.stringify(path.join(web, 'src', p));
const entry = path.join(dir, 'entry.ts');
fs.writeFileSync(entry, `export { Gates } from ${src('play/gates.ts')};\nexport { TCard, FARE } from ${src('play/tcard.ts')};\nexport { initSync, GameBoot } from ${src('wasm/kta_wasm.js')};\n`);
const b = await rolldown({ input: entry, platform: 'node', resolve: { modules: [path.join(web, 'node_modules')] }, logLevel: 'silent' });
await b.write({ file: path.join(dir, 'out.mjs'), format: 'esm' });
// (the reader's line on the screen: no page here)
const el = () => ({ style: {}, appendChild() {}, remove() {}, innerHTML: '', textContent: '' });
globalThis.document = { createElement: el, getElementById: el };
const { Gates, TCard, FARE, initSync, GameBoot } = await import(pathToFileURL(path.join(dir, 'out.mjs')).href);

initSync({ module: fs.readFileSync(path.join(web, 'src/wasm/kta_wasm_bg.wasm')) });
const man = JSON.parse(fs.readFileSync(path.join(web, 'public/data/seoul.tiles.json')));
const parts = man.tiles.map((t) => fs.readFileSync(path.join(web, 'public/data', t.file)));
const bin = Buffer.concat([Buffer.from('KTAM'), Buffer.from(Uint32Array.of(parts.length, ...parts.map((p) => p.length)).buffer), ...parts]);
const boot = new GameBoot(new Uint8Array(bin), 20261127, 0);
while (!boot.step()) {}
const game = boot.finish();

// the stops as render/station.ts names them: a platform and the F_STATION nearest it
const F = game.under_features();
const feats = [];
for (let i = 0; i < F.length; i += 7) if (F[i] === 0) feats.push({ x: F[i + 1], y: F[i + 2], z: F[i + 3], line: F[i + 5], name: game.map_name(F[i + 6]) });
const stops = feats.map((f) => ({ name: f.name, line: f.line, platform: { x: f.x, y: f.y, z: f.z, yaw: 0 }, concourse: { x: f.x, y: 0, z: f.z, yaw: 0 } }));
const quiet = new Proxy({}, { get: () => () => undefined });
let bad = 0, n = 0;
const key = (s) => s.replace(/역$/, '').replace('을지로', '을지');
for (const row of fs.readFileSync(process.argv[2], 'utf8').trim().split('\n')) {
  const [name, a, c, pts] = row.split('\t');
  const way = pts.split(';').map((p) => p.split(' ').map(Number));
  const card = new TCard({ audio: quiet, people: quiet, scene: quiet, camera: quiet, root: el() });
  let t = 0;
  card.clock = () => ({ abs: t / 2, hour: 12 });
  card.sound = card.reach = card.show = card.prompt = () => {};
  const gates = new Gates({ game, card, commuters: { list: [] }, money: () => 0, pay: () => {} });
  gates.init({ stops, solids: [] });
  const lineOf = (l) => gates.lines.filter((q) => key(q.station) === key(name) && q.line === l);
  const [A, B] = [lineOf(a), lineOf(c)];
  const fail = [];
  if (!A.length || !B.length) fail.push(`no gates of line ${A.length ? c : a}`);
  const at = (l, p) => (l[0] ? { x: l[0].x, y: l[0].y, z: l[0].z } : { x: p[0], y: p[1], z: p[2] });
  const start = card.balance;
  card.tap('gate-in', at(A, way[0]), { station: name, line: a });
  t += 60;
  const taps = card.taps;
  const crossed = [];
  for (let i = 0; i + 1 < way.length; i++) {
    const [p, q] = [way[i], way[i + 1]];
    const d = Math.hypot(q[0] - p[0], q[2] - p[2]), k = Math.max(1, Math.ceil(d / 0.12));
    for (let j = 0; j < k; j++) {
      const f = (j + 1) / k, dt = d / k / 1.4;
      t += dt;
      const e = gates.stats.evaded;
      gates.update(dt, p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, true, false);
      if (gates.stats.evaded > e) crossed.push(`${p[0].toFixed(0)},${p[2].toFixed(0)}`);
    }
  }
  if (card.taps !== taps) fail.push(`${card.taps - taps} taps on the way`);
  if (crossed.length) fail.push(`evasion at ${crossed.join(' ')}`);
  if (!card.leg || card.leg.free) fail.push('the leg was lost');
  card.tap('gate-out', at(B, way[way.length - 1]), { station: name, line: c });
  const paid = start - card.balance;
  if (paid !== FARE.subway) fail.push(`paid ${paid}`);
  n++;
  if (fail.length) bad++;
  console.log(`${name} ${a}-${c}: ${way.length} points, paid ${paid}${fail.length ? '  FAIL ' + fail.join(', ') : ''}`);
}
console.log(`ways ${n}, failed ${bad}`);
fs.unlinkSync(entry);
process.exit(bad ? 1 : 0);
