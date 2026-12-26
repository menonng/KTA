// Seasons and weather: the calendar, Seoul's climate by month, and the weather it makes.
//
// The game keeps a date (day of the year). Each game day (48 real minutes) the calendar moves on
// by `pace` days, so the year turns in a few dozen game days and the player sees the seasons.
// The weather is not a list of states switched by hand but one deterministic function of time:
// slow noise fields (a storm track swelling over most of a day, cloud banks, air masses, dust) read through
// the month's climate normals give cloud cover, rain or snow and how hard, temperature, wind,
// fog and fine dust for any moment — so a forecast is simply the same function asked about later
// hours, and it comes true. What has fallen stays: `ground` (wetness, puddles, snow lying, ice)
// is integrated as the clock runs, and worked out for the last day and a half when a game loads.
//
// Climate figures: 서울 (station 108) normals for 1991-2020 from the Korea Meteorological
// Administration's 한국기후표; docs/implementation-plan.md (49) says what was read from the
// source and what is estimated, and tools/climate/ holds the scripts that check the generator
// against them. Pure TypeScript, no rendering: main.ts ticks it and hands `air` and `ground` to
// the sky, the precipitation and the surfaces (render/environment.ts, render/weather.ts).

/** Days in the game's year (no leap day). */
export const YEAR = 365;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const MONTH_START = MONTH_DAYS.map((_, i) => MONTH_DAYS.slice(0, i).reduce((a, b) => a + b, 0));

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
/** What falls. */
export type Falling = 'none' | 'rain' | 'sleet' | 'snow';
/** The four coarse states the older code knows (saves, `?weather=`, F7). */
export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'snow';
/** States that can be forced (F7, `?weather=`, the debug console); `null` gives the real weather back. */
export type Forced = WeatherKind | 'storm' | 'fog' | 'dust' | 'sleet' | 'blizzard' | 'drizzle';
export const FORCED: Forced[] = ['clear', 'cloudy', 'drizzle', 'rain', 'storm', 'sleet', 'snow', 'blizzard', 'fog', 'dust'];

/** Month 1..12 and day 1..31 of a day of the year (0..364). */
export function dateOf(doy: number): { month: number; day: number } {
  const d = ((Math.floor(doy) % YEAR) + YEAR) % YEAR;
  let m = 11;
  while (MONTH_START[m] > d) m--;
  return { month: m + 1, day: d - MONTH_START[m] + 1 };
}
export function doyOf(month: number, day: number): number {
  const m = Math.min(12, Math.max(1, Math.round(month))) - 1;
  return MONTH_START[m] + Math.min(MONTH_DAYS[m], Math.max(1, Math.round(day))) - 1;
}
export function seasonOf(doy: number): Season {
  const m = dateOf(doy).month;
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
/** A date in the middle of each season (for `?season=` and the debug console). */
export const SEASON_DOY: Record<Season, number> = { spring: doyOf(4, 8), summer: doyOf(7, 24), autumn: doyOf(10, 30), winter: doyOf(1, 14) };

/**
 * 서울 (station 108) monthly normals for 1991-2020, January first, from the Korea Meteorological
 * Administration's 한국기후표 (basic elements II-27, days of phenomena II-837 and II-876).
 * `hi`/`lo`: mean daily maximum and minimum (°C); `rain`: precipitation (mm); `wetDays`: days
 * with 0.1 mm or more; `snowDays`: days snow, sleet or snow pellets were seen; `hum`: relative
 * humidity (%); `wind`: mean speed (m/s); `cloud`: mean total cover (0..1); `fogDays`
 * (visibility under 1 km), `dustDays` (황사), `thunderDays` (to 2016): days a month.
 * `pm10` (µg/m³) is not from that table: an estimate of the yearly shape (highest in spring,
 * lowest in late summer); monthly means were not found.
 */
export const NORMALS = {
  hi: [2.1, 5.1, 11.0, 17.9, 23.6, 27.6, 29.0, 30.0, 26.2, 20.2, 11.9, 4.2],
  lo: [-5.5, -3.2, 1.9, 8.0, 13.5, 18.7, 22.3, 22.9, 17.7, 10.6, 3.5, -3.4],
  rain: [16.8, 28.2, 36.9, 72.9, 103.6, 129.5, 414.4, 348.2, 141.5, 52.2, 51.1, 22.6],
  wetDays: [6.1, 5.8, 7.0, 8.4, 8.6, 9.9, 16.3, 14.7, 9.1, 6.1, 8.8, 7.8],
  snowDays: [7.1, 5.1, 2.8, 0.2, 0, 0, 0, 0, 0, 0, 2.3, 6.4],
  hum: [56.2, 54.6, 54.6, 54.8, 59.7, 65.7, 76.2, 73.5, 66.4, 61.8, 60.4, 57.8],
  wind: [2.3, 2.5, 2.7, 2.7, 2.5, 2.2, 2.2, 2.1, 1.9, 2.0, 2.2, 2.3],
  cloud: [0.36, 0.38, 0.43, 0.45, 0.49, 0.59, 0.73, 0.64, 0.51, 0.37, 0.42, 0.37],
  fogDays: [0.7, 0.9, 0.9, 0.9, 1.0, 1.2, 2.0, 0.3, 0.3, 0.2, 1.2, 0.7],
  dustDays: [0.4, 0.4, 2.2, 3.1, 1.5, 0, 0, 0, 0, 0.1, 0.6, 0.6],
  thunderDays: [0.2, 0.3, 0.5, 1.2, 1.6, 2.7, 4.9, 4.8, 1.8, 1.8, 1.3, 0.6],
  pm10: [48, 50, 58, 54, 48, 36, 27, 24, 24, 31, 42, 45],
};
type NormalKey = keyof typeof NORMALS;

/**
 * A monthly figure at a (fractional) day of the year: straight lines between the mid-months, or
 * with `flat` the month's own figure through its middle and a turn-over only near its ends (rain
 * comes and goes with the monsoon within days, not along a ramp two months long).
 */
export function normal(key: NormalKey, doy: number, flat = false): number {
  return monthly(NORMALS[key], doy, flat);
}

function monthly(a: readonly number[], doy: number, flat: boolean): number {
  const d = ((doy % YEAR) + YEAR) % YEAR;
  let m = 11;
  while (MONTH_START[m] > d) m--;
  const mid = MONTH_START[m] + MONTH_DAYS[m] / 2;
  const [i, j] = d >= mid ? [m, (m + 1) % 12] : [(m + 11) % 12, m];
  const mi = MONTH_START[i] + MONTH_DAYS[i] / 2, mj = MONTH_START[j] + MONTH_DAYS[j] / 2;
  const span = (mj - mi + YEAR) % YEAR, at = (d - mi + YEAR) % YEAR;
  const k = span > 0 ? at / span : 0;
  return a[i] + (a[j] - a[i]) * (flat ? sstep(0.3, 0.7, k) : k);
}

// ------------------------------------------------------------------ the sun
/**
 * The sun over Seoul (37.56 N, 126.98 E; clock in KST, whose meridian is 135 E) on a day of the
 * year: declination, the clock hour of solar noon, and sunrise and sunset (centre of the disc at
 * -0.83 degrees).
 */
export function sunOf(doy: number): { decl: number; noon: number; rise: number; set: number } {
  const B = (2 * Math.PI * (doy - 80)) / YEAR;
  const decl = (23.44 * Math.PI) / 180 * Math.sin(B);
  const Be = (2 * Math.PI * (doy - 81)) / 364;
  const eot = 9.87 * Math.sin(2 * Be) - 7.53 * Math.cos(Be) - 1.5 * Math.sin(Be); // minutes
  const noon = 12 + ((135 - 126.98) * 4) / 60 - eot / 60;
  const lat = (37.56 * Math.PI) / 180;
  const cosH = (Math.sin((-0.83 * Math.PI) / 180) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl));
  const half = (Math.acos(Math.min(1, Math.max(-1, cosH))) * 12) / Math.PI;
  return { decl, noon, rise: noon - half, set: noon + half };
}

// ------------------------------------------------------------------ noise
const hash = (n: number, ch: number) => {
  let h = (Math.imul(n | 0, 374761393) + Math.imul(ch | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
/** Smooth value noise in 0..1 along `x`, one independent track per channel. */
function vnoise(x: number, ch: number): number {
  const i = Math.floor(x), f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i, ch) * (1 - u) + hash(i + 1, ch) * u;
}
/** Two octaves: a slow swell with a quicker ripple on it. */
const swell = (x: number, ch: number) => 0.68 * vnoise(x, ch) + 0.32 * vnoise(x * 2.7 + 31.4, ch + 101);
/** `swell` is bunched round one half: its measured distribution, to read it as a quantile 0..1. */
let CDF: Float32Array | null = null;
function quantile(v: number): number {
  if (!CDF) {
    const n = 4096, s = new Float32Array(n);
    for (let i = 0; i < n; i++) s[i] = swell(i * 0.37 + 0.11, 977);
    CDF = s.sort();
  }
  let lo = 0, hi = CDF.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (CDF[mid] < v) lo = mid + 1;
    else hi = mid;
  }
  return lo / CDF.length;
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const sstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ------------------------------------------------------------------ the air
/** The air at one moment (no memory: what the ground has kept is `Ground`). */
export interface Air {
  /** Day of the year 0..364 and clock hour 0..24. */
  doy: number;
  hour: number;
  /** °C. */
  temp: number;
  /** Relative humidity 0..1. */
  humidity: number;
  /** Sky covered 0..1 (0 clear, 1 overcast). */
  cloud: number;
  /** Falling water in mm an hour (as rain or melted), and as what. */
  rate: number;
  falling: Falling;
  /** Share of it that is snow, 0..1 (sleet in between). */
  snowShare: number;
  /** How showery: 0 steady frontal rain .. 1 convective bursts. */
  showery: number;
  /** Thunderstorm 0..1. */
  storm: number;
  /** Wind speed (m/s) and the direction it blows towards (radians, 0 = +x east, pi/2 = +z south). */
  wind: number;
  windTo: number;
  /** Fog 0..1 (visibility under about 1 km at 0.5, 200 m at 1). */
  fog: number;
  /** Fine dust PM10 (µg/m³) and how much of it is yellow dust (황사) 0..1. */
  pm10: number;
  yellow: number;
}

/** What has stayed on the ground. */
export interface Ground {
  /** Surfaces wet 0..1, standing water 0..1. */
  wet: number;
  puddle: number;
  /** Snow lying on untrodden ground (cm) and on the carriageway (cm; traffic and salt clear it). */
  snow: number;
  roadSnow: number;
  /** Frozen wet ground 0..1 (black ice). */
  ice: number;
}

const DRY: Ground = { wet: 0, puddle: 0, snow: 0, roadSnow: 0, ice: 0 };

/**
 * Tuned against the normals by simulating thirty years (see the check script named in
 * docs/implementation-plan.md): the length of the storm track's swell in days, the share of a
 * wet day it rains, the share of warm-season time under a shower and of the rain showers bring.
 */
export const TUNE = { track: 0.7, wetShare: 0.17, shower: 0.014, showerRain: 0.22, showerTrack: 0.2, flurry: 0.07, thunder: 0.85 };

/**
 * Per-month corrections found by that simulation (fixed-point: simulate, compare with the
 * normals, correct, again): the wet share and rain amount as factors, the day's high and low as
 * degrees. They absorb what the generator's own couplings shift (rain cooling the afternoon,
 * spells straddling midnight counting as two wet days, and so on).
 */
export const FIX = {
  wet: [0.65, 1.17, 1.78, 1.90, 0.83, 0.77, 1.80, 1.44, 0.58, 0.86, 2.01, 1.31],
  rain: [0.93, 1.16, 1.08, 1.10, 1.08, 0.92, 1.07, 0.98, 1.06, 0.98, 1.31, 1.02],
  hi: [-1.0, -0.6, -0.6, -0.2, 0.1, 0.6, 0.7, 1.3, 0.1, -0.2, -0.0, -1.1],
  lo: [0.1, 0.4, 0.1, 0.5, 0.3, -0.0, 0.6, 1.0, 0.3, 0.5, 0.6, -0.2],
};

/**
 * The air at game time `t` (days since the game began; whole numbers are midnights), for the
 * (fractional) day of the year `doy` it falls on. `seed` picks the world's own weather history.
 */
export function airAt(t: number, doy: number, seed: number): Air {
  const s = (seed | 0) * 7;
  const hour = (t - Math.floor(t)) * 24;
  const md = MONTH_DAYS[dateOf(doy).month - 1];
  // The storm track: its top quantiles are the wet spells.
  const q = quantile(swell(t / TUNE.track, s + 1));
  const wetShare = clamp01((normal('wetDays', doy, true) / md) * TUNE.wetShare * monthly(FIX.wet, doy, true));
  const edge = 1 - wetShare;
  const x = q > edge ? (q - edge) / wetShare : 0;
  // Warm-season showers on their own, quicker track (소나기): short, hard, often with thunder.
  const warm = sstep(12, 22, (normal('hi', doy) + normal('lo', doy)) / 2);
  const qs = quantile(swell(t / TUNE.showerTrack, s + 2));
  const showerShare = TUNE.shower * warm;
  const xs = showerShare > 0 && qs > 1 - showerShare ? (qs - (1 - showerShare)) / showerShare : 0;
  // Mean rate over the wet hours gives the month's total; frontal rain peaks in the middle of a spell.
  const wetHours = wetShare * 24 * md;
  const rainN = normal('rain', doy, true) * monthly(FIX.rain, doy, true);
  const mean = (rainN * (1 - TUNE.showerRain * warm)) / Math.max(1, wetHours);
  const gust = vnoise(t * 24 * 1.6, s + 3); // bursts within the hour
  const showery = clamp01(0.15 + 0.65 * warm);
  const burst = lerp(1, 0.25 + 2.4 * gust * gust, showery);
  let rate = x > 0 ? mean * 2.6 * Math.pow(x, 1.6) * burst : 0;
  const showerMean = (rainN * TUNE.showerRain * warm) / Math.max(1, showerShare * 24 * md);
  if (xs > 0) rate += showerMean * 2.2 * Math.sin(Math.PI * Math.min(1, xs * 1.15)) * (0.4 + 1.6 * gust);
  if (rate < 0.04) rate = 0;

  // Cloud: banks drifting through on their own, closing in ahead of the rain.
  const bank = quantile(swell(t / 0.62, s + 4));
  const cn = normal('cloud', doy);
  let cloud = sstep(1 - cn - 0.32, 1 - cn + 0.32, 0.55 * q + 0.45 * bank);
  cloud = Math.max(cloud, sstep(edge - 0.16, edge + 0.01, q));
  if (xs > 0 || qs > 1 - showerShare * 2.2) cloud = Math.max(cloud, sstep(1 - showerShare * 2.2, 1 - showerShare, qs) * 0.92);
  if (rate > 0) cloud = Math.max(cloud, 0.9 + 0.1 * clamp01(rate / 4));

  // Temperature: the day's swing between the normal minimum (near sunrise) and maximum (about
  // 15 h), flatter under cloud; air masses passing every few days (삼한사온 in winter).
  const hi = normal('hi', doy) + monthly(FIX.hi, doy, false), lo = normal('lo', doy) + monthly(FIX.lo, doy, false);
  const sun = sunOf(doy);
  const hMin = sun.rise + 0.4, hMax = 15;
  const d = hour >= hMin && hour <= hMax
    ? 0.5 - 0.5 * Math.cos((Math.PI * (hour - hMin)) / (hMax - hMin))
    : 0.5 + 0.5 * Math.cos((Math.PI * (hour > hMax ? hour - hMax : hour + 24 - hMax)) / (24 - hMax + hMin));
  const cold = 1 - warm;
  const mass = (swell(t / 3.1, s + 5) - 0.5) * 2 * lerp(3.2, 6.5, cold);
  let temp = (hi + lo) / 2 + (d - 0.5) * (hi - lo) * (1.3 - 0.6 * cloud) + mass - 0.6 * (cloud - cn) * lerp(3, -2, cold);
  if (rate > 0) temp -= Math.min(3, 0.6 + rate * 0.25) * warm;

  // Flurries: light snow out of cold cloud on days no front passes (most of Seoul's snow days
  // leave a dusting or nothing).
  const fShare = (normal('snowDays', doy) / md) * TUNE.flurry;
  const qf = quantile(swell(t / 0.33, s + 13));
  if (rate <= 0 && fShare > 0 && qf > 1 - fShare && temp < 1.2) {
    rate = 0.08 + 0.5 * ((qf - (1 - fShare)) / fShare) * (0.4 + gust);
    cloud = Math.max(cloud, 0.82);
  }

  const snowShare = rate > 0 ? 1 - sstep(0.6, 2.6, temp) : 0;
  const falling: Falling = rate <= 0 ? 'none' : snowShare > 0.85 ? 'snow' : snowShare > 0.15 ? 'sleet' : 'rain';
  // Thunder: on the share of wet days the month's thunder days are, when the rain is more than
  // drizzle; any cloudburst brings it too.
  const tShare = (normal('thunderDays', doy) / Math.max(1, normal('wetDays', doy))) * TUNE.thunder;
  const qt = quantile(swell(t / 0.9, s + 14));
  const storm = rate > 0 && snowShare < 0.5
    ? Math.max(sstep(1 - tShare, 1 - tShare * 0.7, qt) * sstep(0.8, 3, rate), clamp01((rate - 14) / 14))
    : 0;

  // Wind: the month's mean, gusty ahead of fronts; from the north-west in winter, round to the
  // south-west in summer (blowing towards the opposite side).
  const front = Math.max(sstep(edge - 0.1, edge + 0.05, q) * (1 - sstep(0.5, 1, x)), xs > 0 ? 0.8 : 0);
  const wind = normal('wind', doy) * (0.35 + 1.3 * vnoise(t / 0.4, s + 6)) + 3.5 * front + 1.2 * gust * front;
  const from = lerp(315, 215, warm) + (swell(t / 1.9, s + 7) - 0.5) * 150; // degrees from north, clockwise
  const to = ((from + 180) * Math.PI) / 180;
  // World: +x east, +z south. A bearing b (from north, clockwise) points along (sin b, -cos b).
  const windTo = Math.atan2(-Math.cos(to), Math.sin(to));

  let humidity = normal('hum', doy) / 100 + 0.28 * (cloud - 0.5) - 0.16 * (d - 0.5);
  if (rate > 0) humidity = Math.max(humidity, 0.88 + 0.1 * clamp01(rate / 5));
  humidity = clamp01(humidity);

  // Fog: on the few mornings a month the still, clear, damp nights give, lifting by mid-morning.
  const fogDay = quantile(swell(Math.floor(t - 0.4) * 0.77 + 0.2, s + 8)) > 1 - (normal('fogDays', doy, true) / md) * 2.2 ? 1 : 0;
  const morning = sstep(sun.rise - 4.5, sun.rise - 1, hour) * (1 - sstep(sun.rise + 1.2, sun.rise + 3.6, hour));
  const fog = rate > 0 ? Math.min(0.35, rate * 0.05) : fogDay * morning * (1 - sstep(3.5, 6, wind)) * (0.55 + 0.45 * vnoise(t * 3.1, s + 9));

  // Fine dust: stagnant spells of a few days, washed out by rain and blown out by wind; yellow
  // dust on some spring days.
  const stagn = swell(t / 2.6, s + 10);
  let pm10 = normal('pm10', doy) * Math.exp((stagn - 0.5) * 2.4) * (1 - 0.35 * sstep(2.5, 6, wind));
  const dq = quantile(swell(t / 1.1, s + 11));
  const dustShare = (normal('dustDays', doy, true) / md) * 0.45;
  const yellow = dustShare > 0 && dq > 1 - dustShare ? sstep(0, 0.35, (dq - (1 - dustShare)) / dustShare) : 0;
  pm10 += yellow * (160 + 260 * vnoise(t / 0.5, s + 12));
  if (rate > 0) pm10 *= 1 - 0.6 * clamp01(rate / 2);

  return { doy, hour, temp, humidity, cloud: clamp01(cloud), rate, falling, snowShare, showery: xs > 0 ? 1 : showery * 0.6, storm, wind, windTo, fog: clamp01(fog), pm10, yellow };
}

/** Forced weather (F7, `?weather=`, the console): the real air with these fields overwritten. */
function force(a: Air, f: Forced): Air {
  const o = { ...a };
  const set = (cloud: number, rate: number, snowShare: number) => {
    o.cloud = cloud;
    o.rate = rate;
    o.snowShare = rate > 0 ? snowShare : 0;
    o.falling = rate <= 0 ? 'none' : snowShare > 0.85 ? 'snow' : snowShare > 0.15 ? 'sleet' : 'rain';
    o.storm = 0;
    o.fog = rate > 0 ? Math.min(0.3, rate * 0.04) : 0;
    o.humidity = rate > 0 ? 0.93 : cloud > 0.7 ? 0.7 : Math.min(o.humidity, 0.6);
  };
  switch (f) {
    case 'clear': set(Math.min(a.cloud, 0.18), 0, 0); break;
    case 'cloudy': set(0.92, 0, 0); break;
    case 'drizzle': set(0.95, 0.6, 0); break;
    case 'rain': set(1, 5, 0); break;
    case 'storm': set(1, 28, 0); o.storm = 1; o.wind = Math.max(o.wind, 9); o.showery = 1; break;
    case 'sleet': set(1, 2.5, 0.5); break;
    case 'snow': set(1, 1.6, 1); break;
    case 'blizzard': set(1, 5, 1); o.wind = Math.max(o.wind, 10); break;
    case 'fog': set(Math.max(a.cloud, 0.5), 0, 0); o.fog = 0.9; o.wind = Math.min(o.wind, 1.2); o.humidity = 0.97; break;
    case 'dust': set(Math.min(a.cloud, 0.4), 0, 0); o.pm10 = 420; o.yellow = 1; break;
  }
  // Snow needs cold air, rain warm: keep the thermometer honest with what falls.
  if (o.falling === 'snow') o.temp = Math.min(o.temp, -0.5);
  else if (o.falling === 'sleet') o.temp = Math.min(Math.max(o.temp, 0.8), 2.2);
  else if (o.falling === 'rain') o.temp = Math.max(o.temp, 3.5);
  return o;
}

/** One step of what the ground keeps, `h` game hours long, under air `a`. */
function settle(g: Ground, a: Air, h: number): void {
  const sun = sunOf(a.doy);
  const up = a.hour > sun.rise && a.hour < sun.set ? Math.sin((Math.PI * (a.hour - sun.rise)) / (sun.set - sun.rise)) : 0;
  const shine = up * (1 - 0.85 * a.cloud);
  const liquid = a.rate * (1 - a.snowShare);
  const snowfall = a.rate * a.snowShare; // 1 mm of water is about 1 cm of fresh snow
  // Snow lies when the ground is cold enough; it melts with warmth, sun and rain. The road keeps
  // less: tyres and salt clear it several times as fast.
  const stick = 1 - sstep(0.5, 2.5, a.temp);
  const melt = Math.max(0, a.temp) * 0.14 + shine * 0.22 * sstep(-6, 2, a.temp) + liquid * 0.35;
  const before = g.snow;
  g.snow = Math.max(0, g.snow + (snowfall * stick - melt) * h);
  g.roadSnow = Math.max(0, Math.min(g.snow, g.roadSnow + (snowfall * stick * 0.75 - melt * 1.6 - 0.12 - 0.25 * g.roadSnow) * h));
  const melted = Math.max(0, before - g.snow) + snowfall * (1 - stick) * h;
  // Wet: rain and melt water wet it within the hour; sun, wind, warmth and dry air dry it.
  const drying = (0.16 + 0.7 * shine + 0.05 * a.wind + 0.012 * Math.max(0, a.temp)) * (1.15 - a.humidity) * (a.temp < 0 ? 0.35 : 1);
  g.wet = clamp01(g.wet + (liquid * 1.6 + melted * 2.5 + (a.fog > 0.5 ? 0.15 : 0)) * h - (liquid > 0 ? 0 : drying * h));
  if (g.snow > 0.3 && a.temp > 0.5) g.wet = Math.max(g.wet, 0.6);
  // Puddles fill only in real rain and drain more slowly than the surface dries.
  g.puddle = clamp01(g.puddle + Math.max(0, liquid - 0.4) * 0.5 * h - (liquid > 0.4 ? 0 : (0.1 + 0.45 * drying) * h));
  if (g.wet < 0.15) g.puddle = Math.min(g.puddle, g.wet * 4);
  // Ice: wet ground freezing; gone once it thaws.
  g.ice = clamp01(g.ice + (a.temp < -0.5 ? Math.min(g.wet, 0.8) * 0.9 * h : -(0.4 + 0.5 * Math.max(0, a.temp)) * h));
  if (g.wet < 0.05 && g.roadSnow < 0.05) g.ice = Math.min(g.ice, 0.25);
}

/** The weather in words, as a forecast would give it. */
export function describe(a: Air): string {
  if (a.falling === 'snow') return a.rate >= 3 ? '함박눈' : a.rate >= 1 ? '눈' : '약한 눈';
  if (a.falling === 'sleet') return '진눈깨비';
  if (a.falling === 'rain') {
    if (a.storm > 0.3) return '뇌우';
    if (a.rate >= 30) return '매우 강한 비';
    if (a.rate >= 15) return '강한 비';
    if (a.rate >= 3) return a.showery > 0.8 ? '소나기' : '비';
    return a.rate >= 1 ? '약한 비' : '이슬비';
  }
  if (a.fog > 0.45) return '안개';
  if (a.yellow > 0.5) return '황사';
  if (a.cloud < 0.2) return '맑음';
  if (a.cloud < 0.5) return '구름 조금';
  if (a.cloud < 0.82) return '구름 많음';
  return '흐림';
}
/** The coarse state older code asks for. */
export function kindOf(a: Air): WeatherKind {
  if (a.rate > 0) return a.snowShare > 0.5 ? 'snow' : 'rain';
  return a.cloud > 0.62 ? 'cloudy' : 'clear';
}
/** Fine-dust grade of the Korean forecast (PM10): 좋음 / 보통 / 나쁨 / 매우 나쁨. */
export function dustGrade(pm10: number): string {
  return pm10 <= 30 ? '좋음' : pm10 <= 80 ? '보통' : pm10 <= 150 ? '나쁨' : '매우 나쁨';
}
/** What it feels like (°C): wind chill in the cold, a humid-heat lift in the warm. */
export function feelsLike(a: Air): number {
  if (a.temp <= 10 && a.wind > 1.3) {
    const v = Math.pow(a.wind * 3.6, 0.16);
    return 13.12 + 0.6215 * a.temp - 11.37 * v + 0.3965 * a.temp * v;
  }
  if (a.temp >= 26) return a.temp + (a.humidity - 0.5) * 8;
  return a.temp;
}

export interface ClimateSave {
  /** Day of the year the game began on, calendar days a game day, game days gone by. */
  doy0: number;
  pace: number;
  day: number;
  seed: number;
  /** A forced state, if the player left one on. */
  forced?: Forced | null;
  ground?: Ground;
}

/** A lightning stroke: when (game days), how far (m) and on what bearing (radians) it fell. */
export interface Flash {
  t: number;
  dist: number;
  bearing: number;
  /** Real seconds since it fell (the thunder follows at 340 m/s). */
  age: number;
}

/**
 * A weather history whose first day is fair from `hour` to the evening, after a dry day and a half:
 * clean dry air, a few clouds. The weather then comes as it comes. `r` is a random number 0..1.
 */
export function fairSeed(doy0: number, pace: number, hour: number, r: number): number {
  const from = Math.floor(r * 1e6);
  for (let i = 0; i < 4000; i++) {
    const seed = (from + i * 7919) % 1000003;
    let ok = true;
    for (let h = hour; ok && h <= hour + 6; h += 1.5) {
      const a = airAt(h / 24, doy0 + (h / 24) * pace, seed);
      ok = a.rate === 0 && a.cloud < 0.38 && a.pm10 < 42 && a.fog < 0.02 && a.humidity < 0.66;
    }
    for (let h = hour - 36; ok && h < hour; h += 3) ok = airAt(h / 24, doy0 + (h / 24) * pace, seed).rate === 0;
    if (ok) return seed;
  }
  return from;
}

/**
 * The game's calendar and weather. `tick(hours, dt)` every frame with the clock; read `air`,
 * `ground` and the date.
 */
export class Climate {
  doy0: number;
  /** Calendar days that go by each game day (1 = real pace, 7 = a week a day, 30 = a month a day). */
  pace: number;
  /** Game days gone by since the game began. */
  day: number;
  seed: number;
  forced: Forced | null = null;
  air: Air;
  readonly ground: Ground = { ...DRY };
  /** Strokes of lightning in the last few seconds (newest last); the sky and the sound read them. */
  readonly flashes: Flash[] = [];
  /** Light of the stroke just now, 0..1 (falls away within half a second). */
  flash = 0;
  private hours = 12;
  private lastT = NaN;
  private strike = 0;
  private rnd = 12345;

  constructor(o: Partial<ClimateSave> = {}) {
    this.doy0 = o.doy0 ?? 0;
    this.pace = o.pace ?? 7;
    this.day = o.day ?? 0;
    this.seed = o.seed ?? 1;
    this.forced = o.forced ?? null;
    if (o.ground) Object.assign(this.ground, o.ground);
    this.air = this.sample(this.day + 0.5);
    this.spun = !!o.ground;
  }
  private spun: boolean;

  /** Game time in days. */
  get t(): number {
    return this.day + this.hours / 24;
  }
  /** Day of the year today (whole: the date and the sun's path hold for the day). */
  get doy(): number {
    return (((this.doy0 + this.day * this.pace) % YEAR) + YEAR) % YEAR;
  }
  get date(): { month: number; day: number } {
    return dateOf(this.doy);
  }
  get season(): Season {
    return seasonOf(this.doy);
  }
  /** The year as a turn 0..1 (0 = 1 January), moving through the day too: for slow seasonal blends. */
  get yearT(): number {
    return ((this.doyAt(this.t) % YEAR) + YEAR) % YEAR / YEAR;
  }
  /** The (fractional) day of the year at game time `t`. */
  doyAt(t: number): number {
    return (((this.doy0 + t * this.pace) % YEAR) + YEAR) % YEAR;
  }
  /** The air at game time `t` without anything forced: the forecast. */
  sample(t: number): Air {
    return airAt(t, this.doyAt(t), this.seed);
  }
  /** The air `h` game hours from now (0 = now). What is forced now is not forecast. */
  ahead(h: number): Air {
    return this.sample(this.t + h / 24);
  }
  get kind(): WeatherKind {
    return kindOf(this.air);
  }
  get label(): string {
    return describe(this.air);
  }

  /** Jump to a date (month 1..12, day): the calendar is re-based so today is that day. */
  setDate(month: number, day: number) {
    this.doy0 = (((doyOf(month, day) - this.day * this.pace) % YEAR) + YEAR) % YEAR;
    this.respin();
  }
  /** Change how many calendar days go by each game day, keeping today's date (the settings screen). */
  setPace(n: number) {
    const today = this.doy;
    this.pace = Math.min(60, Math.max(0.1, n));
    this.doy0 = (((today - this.day * this.pace) % YEAR) + YEAR) % YEAR;
  }
  setDoy(doy: number) {
    const d = dateOf(doy);
    this.setDate(d.month, d.day);
  }
  /** Force a state, or `null` for the weather as it comes. */
  force(f: Forced | null) {
    this.forced = f;
    if (f === 'snow' || f === 'blizzard') {
      // asked for snow: let it lie at once rather than after a game hour
      this.ground.snow = Math.max(this.ground.snow, f === 'blizzard' ? 9 : 4);
      this.ground.roadSnow = Math.max(this.ground.roadSnow, f === 'blizzard' ? 3 : 1);
      this.ground.wet = 0;
      this.ground.puddle = 0;
    } else if (f === 'rain' || f === 'storm') {
      this.ground.wet = 1;
      this.ground.puddle = Math.max(this.ground.puddle, f === 'storm' ? 1 : 0.7);
      this.ground.snow = this.ground.roadSnow = 0;
    } else if (f === 'clear' || f === 'dust') {
      Object.assign(this.ground, DRY);
    }
  }
  /** The next game day has begun (the clock passed midnight). */
  nextDay() {
    this.day++;
  }

  /** What the ground holds now, from the weather of the last day and a half. */
  respin() {
    Object.assign(this.ground, DRY);
    const t1 = this.t, step = 0.25 / 24;
    for (let t = t1 - 1.5; t < t1; t += step) settle(this.ground, this.sample(t), 0.25);
    if (this.forced) this.force(this.forced);
    this.lastT = t1;
    this.spun = true;
  }

  /** Every frame: the clock hour and the real seconds since the last call. */
  tick(hours: number, dt: number) {
    this.hours = hours;
    const t = this.t;
    const real = this.sample(t);
    this.air = this.forced ? force(real, this.forced) : real;
    if (!this.spun) this.respin();
    const h = (t - this.lastT) * 24;
    if (!(h >= 0) || h > 1.5) {
      // the clock jumped (a load, the debug day/night key): work the ground out afresh
      if (Number.isFinite(this.lastT)) this.respin();
    } else if (h > 0) {
      for (let left = h; left > 1e-6; left -= 0.1) settle(this.ground, this.air, Math.min(0.1, left));
    }
    this.lastT = t;
    // Lightning: strokes come at random while a storm is overhead, each a double flicker.
    this.flashAge += dt;
    const fa = this.flashAge;
    this.flash = this.flashPeak * Math.min(1, Math.exp(-9 * fa) + (fa > 0.11 ? 0.75 * Math.exp(-12 * (fa - 0.11)) : 0));
    if (this.flash < 0.004) this.flash = 0;
    for (const f of this.flashes) f.age += dt;
    while (this.flashes.length && this.flashes[0].age > 30) this.flashes.shift();
    if (this.air.storm > 0.05) {
      this.strike -= dt * this.air.storm;
      if (this.strike <= 0) {
        this.strike = 5 + this.rand() * 22;
        this.strikeNow(400 + this.rand() * this.rand() * 9000);
      }
    } else this.strike = Math.min(this.strike, 3);
  }
  /** A stroke of lightning `dist` metres off (the storm's own, or the debug console's). */
  strikeNow(dist = 1200) {
    this.flashes.push({ t: this.t, dist, bearing: this.rand() * Math.PI * 2, age: 0 });
    this.flashPeak = 1 - sstep(1500, 9000, dist) * 0.7;
    this.flashAge = 0;
  }
  private flashPeak = 0;
  private flashAge = 99;
  private rand() {
    this.rnd = (Math.imul(this.rnd, 1664525) + 1013904223) | 0;
    return (this.rnd >>> 0) / 4294967296;
  }

  save(): ClimateSave {
    return { doy0: this.doy0, pace: this.pace, day: this.day, seed: this.seed, forced: this.forced, ground: { ...this.ground } };
  }
}
