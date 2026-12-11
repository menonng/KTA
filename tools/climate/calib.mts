// Fixed-point calibration of FIX against the normals. Prints the table to paste into climate.ts
// (set FIX there to ones and zeros first, or it starts from the present corrections).
// node --experimental-strip-types tools/climate/calib.mts [years=20] [rounds=5] [TUNE json]
import { airAt, NORMALS, dateOf, FIX, TUNE } from '../../web/src/sim/climate.ts';
const YEARS = Number(process.argv[2] ?? 20), ROUNDS = Number(process.argv[3] ?? 5);
if (process.argv[4]) Object.assign(TUNE, JSON.parse(process.argv[4]));
function sim(seed: number) {
  const M = Array.from({ length: 12 }, () => ({ rain: 0, wet: 0, hi: 0, lo: 0, days: 0 }));
  for (let y = 0; y < YEARS; y++) for (let d = 0; d < 365; d++) {
    const m = M[dateOf(d).month - 1];
    let rain = 0, hi = -99, lo = 99;
    for (let i = 0; i < 48; i++) { const a = airAt(y * 365 + d + i / 48, d + i / 48, seed); rain += a.rate / 2; hi = Math.max(hi, a.temp); lo = Math.min(lo, a.temp); }
    m.rain += rain; if (rain >= 0.1) m.wet++; m.hi += hi; m.lo += lo; m.days++;
  }
  return M.map((m) => ({ rain: m.rain / YEARS, wet: m.wet / YEARS, hi: m.hi / m.days, lo: m.lo / m.days }));
}
for (let r = 0; r < ROUNDS; r++) {
  const a = sim(11), b = sim(23), c = sim(37);
  let err = 0;
  for (let i = 0; i < 12; i++) {
    const rain = (a[i].rain + b[i].rain + c[i].rain) / 3, wet = (a[i].wet + b[i].wet + c[i].wet) / 3, hi = (a[i].hi + b[i].hi + c[i].hi) / 3, lo = (a[i].lo + b[i].lo + c[i].lo) / 3;
    err += Math.abs(rain / NORMALS.rain[i] - 1) + Math.abs(wet / NORMALS.wetDays[i] - 1) + Math.abs(hi - NORMALS.hi[i]) / 10 + Math.abs(lo - NORMALS.lo[i]) / 10;
    FIX.wet[i] = Math.min(4, Math.max(0.3, FIX.wet[i] * Math.pow(NORMALS.wetDays[i] / wet, 0.9)));
    FIX.rain[i] = Math.min(3, Math.max(0.3, FIX.rain[i] * Math.pow(NORMALS.rain[i] / rain, 0.9)));
    FIX.hi[i] += (NORMALS.hi[i] - hi) * 0.9; FIX.lo[i] += (NORMALS.lo[i] - lo) * 0.9;
  }
  console.error('round', r, 'err', err.toFixed(3));
}
const row = (k: keyof typeof FIX, n: number) => `  ${k}: [${FIX[k].map((v) => v.toFixed(n)).join(', ')}],`;
console.log(row('wet', 2)); console.log(row('rain', 2)); console.log(row('hi', 1)); console.log(row('lo', 1));
