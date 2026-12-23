// The loading screen's game (web/public/boot/metrostop.js) without a browser: a careful player can
// always stop at the mark, whatever the load; a press that arrives late gives the same ride as one
// in time; and what a second of it costs.   node tools/checks/metrostop.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../web/public/boot/metrostop.js');
vm.runInThisContext(fs.readFileSync(file, 'utf8'));
const { Ride, brakeOf } = globalThis.metrostop;
let bad = 0;
const check = (name, ok, info) => (console.log(ok ? 'ok ' : 'BAD', name, info), ok || bad++);

/** Brakes when the stopping distance is what is left, `slip` m of error. */
function play(seed, secs, late, slip) {
  const r = new Ride(seed, 0), queue = [], stops = [];
  let held = false, was = 'run', twin = new Ride(seed, 0);
  for (let t = 0; t < secs; t += 1 / 60) {
    twin.run(t);
    const s = twin.s;
    if (s.mode !== was) {
      if (s.mode === 'stand') stops.push([Math.abs(s.off), s.load]);
      was = s.mode;
    }
    const want = s.mode === 'run' && (s.v * s.v) / (2 * brakeOf(s.load)) >= -s.x + slip * Math.sin(seed + stops.length);
    if (want !== held) {
      held = want;
      twin.key(held, t);
      queue.push([t + late, held, t]);
    }
    while (queue.length && queue[0][0] <= t) r.key(queue[0][1], queue.shift()[2]);
    r.run(t);
  }
  for (const q of queue) r.key(q[1], q[2]);
  return { r, twin, stops };
}
const good = [1, 2, 3, 4, 5, 6].map((s) => play(s, 300, 0, 0));
const all = good.flatMap((g) => g.stops);
check('good play stops within 35 cm', all.every((s) => s[0] <= 0.35), `${all.length} stops, worst ${Math.max(...all.map((s) => s[0])).toFixed(2)} m`);
check('the train fills and does not burst', good.every((g) => g.twin.s.most > 150 && g.twin.s.most <= 640), good.map((g) => g.twin.s.most).join(' '));
const poor = [1, 2, 3].map((s) => play(s, 300, 0, 2.5));
check('poor play carries fewer', Math.max(...poor.map((g) => g.twin.s.most)) < Math.min(...good.map((g) => g.twin.s.most)), poor.map((g) => g.twin.s.most).join(' '));
for (const late of [0.25, 1.5, 3]) {
  const g = play(7, 120, late, 0);
  check(`presses ${late} s late: the same ride`, Math.abs(g.r.s.x - g.twin.s.x) < 1e-6 && g.r.s.most === g.twin.s.most, `x ${g.r.s.x.toFixed(3)} / ${g.twin.s.x.toFixed(3)}, most ${g.r.s.most} / ${g.twin.s.most}`);
}
const r = new Ride(1, 0), t0 = performance.now();
for (let t = 0; t < 600; t += 1 / 60) r.run(t);
console.log(`simulation ${((performance.now() - t0) / 600).toFixed(3)} ms per second of play; file ${(fs.statSync(file).size / 1024).toFixed(1)} kB`);
process.exit(bad ? 1 : 0);
