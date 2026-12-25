// One fare through a transfer: the card and the gates' own code (play/tcard.ts, play/gates.ts) along
// every way examples/linkwalk walked from one line's platform to the other's, in Node, no browser.
//   WAYS=/tmp/ways.tsv cargo run --release -p kta-core --example linkwalk -- web/public/data/tiles seoul
//   node tools/checks/transfers.mjs /tmp/ways.tsv        (after a wasm build; about a minute)
// Tapped in through a gate of the first line, walked over at 1.4 m/s, tapped out through a gate of
// the second: one base fare in all, no evasion on the way and no tap but at transfer gates, which
// must take the card and cost nothing. Then commuters (sim/commuters.ts) change between every two
// platforms their graph joins inside the gates, the way they do off a train: each must reach the
// other platform without walking through a wall. Ends with 1 otherwise.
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
fs.writeFileSync(entry, `export { Gates } from ${src('play/gates.ts')};\nexport { Commuters } from ${src('sim/commuters.ts')};\nexport { TCard, FARE } from ${src('play/tcard.ts')};\nexport { initSync, GameBoot } from ${src('wasm/kta_wasm.js')};\n`);
const b = await rolldown({ input: entry, platform: 'node', resolve: { modules: [path.join(web, 'node_modules')] }, logLevel: 'silent' });
await b.write({ file: path.join(dir, 'out.mjs'), format: 'esm' });
// (the reader's line on the screen: no page here)
const el = () => ({ style: {}, appendChild() {}, remove() {}, innerHTML: '', textContent: '' });
globalThis.document = { createElement: el, getElementById: el };
const { Gates, Commuters, TCard, FARE, initSync, GameBoot } = await import(pathToFileURL(path.join(dir, 'out.mjs')).href);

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
  let alarms = 0;
  card.reach = card.show = card.prompt = () => {};
  card.sound = (k) => void (k === 'tcard_alarm' && alarms++);
  const gates = new Gates({ game, card, commuters: { list: [] }, money: () => 0, pay: () => {} });
  gates.init({ stops, solids: [] });
  const lineOf = (l) => gates.lines.filter((q) => key(q.station) === key(name) && q.line === l);
  // (a guest platform has its host's gates: 홍대입구's 경의중앙 over 공항철도)
  const near = (p) => gates.lines.filter((q) => !q.transfer && key(q.station) === key(name)).sort((u, v) => Math.hypot(u.x - p[0], u.z - p[2]) - Math.hypot(v.x - p[0], v.z - p[2]));
  const [A, B] = [[a, way[0]], [c, way[way.length - 1]]].map(([l, p]) => (lineOf(l).length ? lineOf(l) : near(p).slice(0, 1)));
  const fail = [];
  if (!A.length || !B.length) fail.push(`no gates of line ${A.length ? c : a}`);
  const at = (l, p) => (l[0] ? { x: l[0].x, y: l[0].y, z: l[0].z } : { x: p[0], y: p[1], z: p[2] });
  const start = card.balance;
  card.tap('gate-in', at(A, way[0]), { station: name, line: a });
  t += 60;
  const taps = card.taps, mid = card.balance;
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
  const through = gates.stats.through;
  if (card.taps - taps !== through) fail.push(`${card.taps - taps} taps on the way, ${through} at transfer gates`);
  if (gates.stats.refused) fail.push(`${gates.stats.refused} refused`);
  if (alarms) fail.push(`${alarms} alarms`);
  if (card.balance !== mid) fail.push(`${mid - card.balance} paid on the way`);
  if (crossed.length) fail.push(`evasion at ${crossed.join(' ')}`);
  if (!card.leg || card.leg.free) fail.push('the leg was lost');
  card.tap('gate-out', at(B, way[way.length - 1]), { station: name, line: c });
  const paid = start - card.balance;
  if (paid !== FARE.subway) fail.push(`paid ${paid}`);
  n++;
  if (fail.length) bad++;
  console.log(`${name} ${a}-${c}: ${way.length} points, paid ${paid}, transfer gates ${through}${fail.length ? '  FAIL ' + fail.join(', ') : ''}`);
}
console.log(`ways ${n}, failed ${bad}`);

// people who change lines
const folk = new Commuters(game.under_spaces(), game.under_space_tags());
folk.target = 0;
const g0 = new Gates({ game, card: new TCard({ audio: quiet, people: quiet, scene: quiet, camera: quiet, root: el() }), commuters: folk, money: () => 0, pay: () => {} });
g0.init({ stops, solids: [] });
for (const l of g0.lanes) game.set_gate_open(l.i, true);
const nameAt = (q) => feats.reduce((a, b) => (Math.hypot(b.x - q.cx, b.z - q.cz) + 9 * Math.abs(b.y - q.y0) < Math.hypot(a.x - q.cx, a.z - q.cz) + 9 * Math.abs(a.y - q.y0) ? b : a));
let lost = 0, through = 0, went = 0;
const seen = new Set();
for (const [p, qs] of folk.others) {
  for (const q of qs) {
    const [A, B] = [nameAt(folk.sp[p]), nameAt(folk.sp[q])];
    let worst = 0, at = '', no = 0;
    for (let k = 0; k < 4; k++) {
      const [x, z] = folk.waitSpot(p, k % 2 ? 1 : -1), [wx, wz, side] = folk.waitSpot(q, k > 1 ? 1 : -1);
      const c = folk.make(x, z, p);
      const way = folk.route(p, x, z, q, wx, wz);
      went++;
      if (!way) {
        no++;
        continue;
      }
      Object.assign(c, { path: way, goal: 'wait', plat: q, side });
      folk.list.length = 0;
      folk.list.push(c);
      for (let t = 0; t < 1500 && c.path.length; t += 0.1) {
        folk.update(0.1, c.x + 60, c.y, c.z);
        const [rx, rz] = game.under_point(c.x, c.z, c.y, 0.12);
        const d = Math.hypot(rx - c.x, rz - c.z);
        // (in the transfer's own spaces: on the platforms people walk straight to the doors)
        if (d > worst && folk.paid[c.si]) (worst = d), (at = `${c.x.toFixed(1)},${c.z.toFixed(1)} y ${c.y.toFixed(1)}`);
      }
      if (c.path.length || Math.hypot(c.x - wx, c.z - wz) > 1) no++;
    }
    lost += no;
    if (worst > 0.1) through++;
    const key = `${A.name} ${A.line}-${B.line}`;
    seen.add(key);
    console.log(`${key}: ${4 - no} of 4 arrived${worst > 0.1 ? `, ${worst.toFixed(2)} m into a wall at ${at}` : ''}`);
  }
}
console.log(`changes ${went}, not arrived ${lost}, platform pairs with somebody in a wall ${through}`);
if (lost || through) bad++;
fs.unlinkSync(entry);
process.exit(bad ? 1 : 0);
