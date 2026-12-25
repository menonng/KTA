// The street light grid's arithmetic (web/src/render/skycalc.ts), without a browser:
//   node --experimental-strip-types tools/checks/skyfield.mjs
// 1. open ground: the light on it is the sky's (2 %); 2. an endless street 6 m wide between walls
// of 12 m: its middle sees 0.243 of the sky (10 %); 3. a block worked out again from the next
// window is the same to the byte; 4. half floats there and back; 5. the light
// of a lit shop front after dark (12 %, and 30 % as the shader puts it together). Prints the times too.
import { BLOCK, City, GLOW, HEIGHTS, LAYERS, Scene, farMap, half, unhalf } from '../../web/src/render/skycalc.ts';

let bad = 0;
const ok = (name, v, want, tol) => {
  const e = Math.abs(v - want) <= tol;
  if (!e) bad++;
  console.log(e ? 'ok  ' : 'BAD ', name, v.toFixed(4), 'want', want, '+-', tol.toFixed(4));
};
const dusk = { sun: [0, -1, 0], sunE: [0, 0, 0], skyE: [Math.PI, Math.PI, Math.PI] };
const noon = { sun: [0.3, 0.8, 0.52], sunE: [2, 1.9, 1.7], skyE: [1.5, 1.7, 2] };
const get = (b, i, j, l, m, k) => unhalf(b[((l + m * LAYERS) * BLOCK * BLOCK + j * BLOCK + i) * 4 + k]);
/** Sky share on a surface facing up. */
const up = (b, i, j, l) => Math.max(get(b, i, j, l, 0, 3) + 2 * get(b, i, j, l, 2, 3), 4 * get(b, i, j, l, 2, 3)); // (as the shader: skyfield.ts)
const box = (x0, z0, x1, z1, top, rgb = [0.3, 0.3, 0.3]) => ({ pts: new Float32Array([x0, z0, x1, z0, x1, z1, x0, z1]), top, rgb });

{
  const b = new Scene(new City([], [], [], null), 0, 0, dusk).block(1, 1);
  for (const l of [0, 5, 13]) ok(`open ground, ${HEIGHTS[l]} m`, up(b, 30, 30, l), 1, 0.02);
  ok('a wall in the open', get(b, 30, 30, 1, 0, 3) + 2 * get(b, 30, 30, 1, 1, 3), 0.5, 0.02);
}
{
  const city = new City([box(-2000, 0, 2000, 60, 12), box(-2000, 66, 2000, 126, 12)], [], [], null);
  const b = new Scene(city, 0, 0, dusk).block(0, 0);
  // (the cells of the street: 33.5 is its middle one, 66 / 2 = 33)
  ok('alley 6 m wide, 12 m walls', up(b, 30, 31, 0), 0.243, 0.0243);
  const w = new Scene(new City([box(-2000, 0, 2000, 60, 12), box(-2000, 80, 2000, 140, 12)], [], [], null), 0, 0, dusk).block(0, 0);
  ok('street 20 m wide, 12 m walls', up(w, 30, 34, 0), 1 / Math.sqrt(1 + (24 / 20) ** 2), 0.064);
}
{
  const list = [];
  for (let i = -20; i < 40; i++) for (let j = -20; j < 40; j++) list.push(box(i * 30, j * 34, i * 30 + 22, j * 34 + 20, 6 + ((i * 7 + j * 13) & 31), [0.3, 0.2, 0.15]));
  const deck = { pts: new Float32Array([-500, 128, 900, 260]), half: 8, y: new Float32Array([8, 8]) };
  const city = new City(list, [{ pts: new Float32Array([-500, 128, 900, 260]), half: 10 }], [deck], null);
  let t = performance.now();
  const A = new Scene(city, 0, 0, noon);
  console.log('scene', (performance.now() - t).toFixed(0), 'ms');
  t = performance.now();
  const a = A.block(2, 1);
  console.log('block', (performance.now() - t).toFixed(0), 'ms (16 of them a window)');
  const b = new Scene(new City(list, city.roads, city.decks, null), 1, 0, noon).block(2, 1);
  ok('bytes that differ from the next window', a.reduce((s, v, i) => s + (v !== b[i]), 0), 0, 0);
  ok('numbers out of range', a.reduce((s, v) => s + (Math.abs(unhalf(v)) > 2 ? 1 : 0), 0), 0, 0);
  t = performance.now();
  const f = farMap(city, 0, 0), f2 = farMap(city, 32, 0);
  console.log('far map', ((performance.now() - t) / 2).toFixed(0), 'ms');
  let d = 0;
  for (let j = 0; j < 256; j++) for (let i = 0; i < 128 - 32; i++) for (let k = 0; k < 4; k++) d += f[(j * 256 + i) * 4 + k] !== f2[(j * 256 + i) * 4 + k];
  ok('far map after a move', d, 0, 0);
}
{
  // After dark: a point 3 m before an endless lit front, its light on a surface facing up (view factor
  // of an endless strip seen between two elevations: half the difference of their cosines).
  const list = [box(-2000, 0, 2000, 60, 12), box(-2000, 260, 2000, 300, 12)], gl = [];
  for (let x = -300; x < 500; x += 1) for (const q of [0.4, 1.2, 2]) gl.push(x, 60 - q, 6);
  const b = new Scene(new City(list, [], [], null, Float32Array.from(gl)), 0, 0, { sun: [0, 1, 0], sunE: [0, 0, 0], skyE: [0, 0, 0], glow: 1 }).block(0, 0);
  const cs = (h) => Math.cos(Math.atan((h - HEIGHTS[0]) / 3)), up1 = (i, j, k) => { // (as the shader does after dark: skyfield.ts)
    const m = get(b, i, j, 0, 0, k), d = [1, 2, 3].map((q) => get(b, i, j, 0, q, k) / Math.max(m, 1e-6)), r = Math.max(Math.hypot(...d), 1e-4), p = 1 + 2 * r, a = (1 - r) / (1 + r);
    return m * (a + (1 - a) * (p + 1) * (0.5 + (0.5 * d[1]) / r) ** p);
  };
  const want = GLOW[5][0] * ((1 - cs(2.75)) / 2 + (0.5 * (cs(2.75) - cs(3.7))) / 2) + (0.012 * (cs(3.7) - cs(12))) / 2;
  ok('shop light, 3 m out, from the moments', 4 * get(b, 30, 31, 0, 2, 0), want, want * 0.12);
  ok('shop light, 3 m out, as drawn', up1(30, 31, 0), want, want * 0.3);
  ok('shop light behind the row', up1(30, 62, 0) < want * 0.12 ? 1 : 0, 1, 0);
}
ok('half floats', [0.1, 0.5, 1.25, 7].reduce((s, v) => s + Math.abs(unhalf(half(v)) - v), 0), 0, 0.003);
if (bad) process.exitCode = 1;
