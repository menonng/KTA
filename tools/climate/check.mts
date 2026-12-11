// Simulate years of weather at the real pace and compare monthly figures with the normals.
// node --experimental-strip-types tools/climate/check.mts [years=30] [seed=1] [TUNE json] [brief]
import { airAt, NORMALS, dateOf, sunOf, Climate, TUNE } from '../../web/src/sim/climate.ts';
const YEARS = Number(process.argv[2] ?? 30), seed = Number(process.argv[3] ?? 1);
if (process.argv[4]) Object.assign(TUNE, JSON.parse(process.argv[4]));
const BRIEF = !!process.argv[5];
const M = Array.from({ length: 12 }, () => ({ rain: 0, wet: 0, snow: 0, hi: 0, lo: 0, cloud: 0, th: 0, fog: 0, dust: 0, days: 0, maxRate: 0, wetH: 0, clearD: 0, pm: 0 }));
for (let y = 0; y < YEARS; y++) for (let d = 0; d < 365; d++) {
  const m = M[dateOf(d).month - 1];
  let rain = 0, snow = 0, hi = -99, lo = 99, cl = 0, th = 0, fog = 0, dust = 0, pm = 0;
  for (let i = 0; i < 48; i++) {
    const t = y * 365 + d + i / 48;
    const a = airAt(t, d + i / 48, seed);
    rain += a.rate / 2; if (a.rate > 0) m.wetH += 0.5;
    if (a.snowShare > 0.5 && a.rate > 0) snow += a.rate / 2;
    hi = Math.max(hi, a.temp); lo = Math.min(lo, a.temp); cl += a.cloud / 48; th = Math.max(th, a.storm); fog = Math.max(fog, a.fog); dust = Math.max(dust, a.yellow); pm += a.pm10 / 48;
    m.maxRate = Math.max(m.maxRate, a.rate);
  }
  m.rain += rain; if (rain >= 0.1) m.wet++; if (snow >= 0.1) m.snow++; m.hi += hi; m.lo += lo; m.cloud += cl; if (th > 0.3) m.th++; if (fog > 0.45) m.fog++; if (dust > 0.5) m.dust++; m.days++; if (cl < 0.25) m.clearD++; m.pm += pm;
}
const f = (x: number, n = 1) => x.toFixed(n).padStart(7);
console.log('mon   rain(norm)   wetD(norm)  snowD(norm)    hi(norm)     lo(norm)   cloud(norm)  thD(n) fogD(n) dustD(n) maxRate wetH/wetD clearD pm10');
M.forEach((m, i) => {
  const k = 1 / YEARS;
  console.log(String(i + 1).padStart(2), f(m.rain * k), f(NORMALS.rain[i]), f(m.wet * k), f(NORMALS.wetDays[i]), f(m.snow * k), f(NORMALS.snowDays[i]), f(m.hi / m.days), f(NORMALS.hi[i]), f(m.lo / m.days), f(NORMALS.lo[i]), f(m.cloud / m.days, 2), f(NORMALS.cloud[i], 2), f(m.th * k), f(NORMALS.thunderDays[i]), f(m.fog * k), f(NORMALS.fogDays[i]), f(m.dust * k), f(NORMALS.dustDays[i]), f(m.maxRate), f(m.wetH / Math.max(1, m.wet)), f(m.clearD * k), f(m.pm / m.days, 0));
});
console.log('year rain', f(M.reduce((a, m) => a + m.rain, 0) / YEARS), 'norm', NORMALS.rain.reduce((a, b) => a + b, 0).toFixed(1));
if (!BRIEF) for (const d of [79, 171, 265, 355, 331]) { const s = sunOf(d); const hm = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`; console.log('doy', d, JSON.stringify(dateOf(d)), 'rise', hm(s.rise), 'set', hm(s.set), 'noon', hm(s.noon), 'noon alt', (90 - 37.56 + s.decl * 180 / Math.PI).toFixed(1)); }
// ground: a winter fortnight and a July week through the class
if (!BRIEF) for (const [mo, da, n] of [[1, 5, 10], [7, 10, 6]] as const) {
  const c = new Climate({ doy0: 0, pace: 1, seed, day: 0 }); c.setDate(mo, da);
  for (let dd = 0; dd < n; dd++) { let line = `${mo}/${da + dd}`; for (let h = 0; h < 24; h += 3) { for (let k = 0; k < 90; k++) c.tick(h + k / 30, 2); const g = c.ground; line += ` | ${String(h).padStart(2)}h ${c.air.temp.toFixed(0).padStart(3)}° ${c.label.padEnd(5)} w${g.wet.toFixed(1)} p${g.puddle.toFixed(1)} s${g.snow.toFixed(1)}/${g.roadSnow.toFixed(1)} i${g.ice.toFixed(1)}`; } console.log(line); c.nextDay(); }
}
