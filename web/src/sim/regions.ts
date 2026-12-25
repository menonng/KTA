// Region statistics from open data (tools/asset-pipeline/region_stats.py → data/regions.json).
//
// Each region is a group of 행정동. For every 행정동 there is the average living population
// (생활인구) per hour on weekdays and weekends. Two derived numbers link regions:
//   night: the lowest hourly figure (around 04:00), close to the resident population (상주인구)
//   day:   the highest hourly figure, close to the daytime population (주간인구)
// Their difference is the visitors a place draws. The game reads three things from this:
//   - street activity: the share of the crowd out walking at a given hour
//   - crowd mix: age and sex shares of people out and about
//   - traffic: hourly vehicle volume (Seoul arterial roads survey), scaled by how much the
//     surrounding regions swap people at that hour (commuting between residential and busy areas)
// New regions only need entries in REGIONS in the tool; the functions below take any mix.

import data from '../data/regions.json';

export type DayType = 'weekday' | 'weekend';
type Dong = { name: string; weekday: number[]; weekend: number[]; night: number; day: number };
type Region = { name: string; gu: string; center: [number, number]; core: string; dongs: Record<string, Dong>; ageSex: Record<string, number> };

const KNOWN = data.regions as unknown as Record<string, Region>;
/** Regions without their own figures yet borrow a neighbour's (신촌·아현: 홍대's, until its
 * 행정동 are run through tools/asset-pipeline/region_stats.py). */
const BORROW: Record<string, string> = { sinchon: 'hongdae', seoul: 'hongdae' };
const REGIONS = new Proxy(KNOWN, { get: (t, k: string) => t[k] ?? t[BORROW[k] ?? 'hongdae'] });
const ARTERIAL = data.traffic.arterial as { weekday: number[]; weekend: number[] };
const ARTERIAL_PEAK = Math.max(...ARTERIAL.weekday, ...ARTERIAL.weekend);

export const dayType = (dayIndex: number): DayType => (dayIndex % 7 === 0 || dayIndex % 7 === 6 ? 'weekend' : 'weekday');

/** Linear interpolation of an hourly table at a fractional hour (wraps at midnight). */
function at(table: number[], hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const i = Math.floor(h);
  const f = h - i;
  return table[i] * (1 - f) + table[(i + 1) % 24] * f;
}

function sums(id: string) {
  const r = REGIONS[id];
  let night = 0;
  let day = 0;
  for (const d of Object.values(r.dongs)) {
    night += d.night;
    day += d.day;
  }
  return { night, day };
}

/** Living population of a region (all its 행정동) at an hour. */
export function population(id: string, hour: number, dt: DayType) {
  let s = 0;
  for (const d of Object.values(REGIONS[id].dongs)) s += at(d[dt], hour);
  return s;
}

/** Resident (night) and daytime population of a region. */
export const residentsAndDaytime = (id: string) => sums(id);

/** People present above the resident base: visitors, workers, shoppers. */
export function visitors(id: string, hour: number, dt: DayType) {
  return Math.max(0, population(id, hour, dt) - sums(id).night);
}

/**
 * Share of the street crowd present (0..1) in the region's core 행정동. Residents asleep at home
 * do not walk the streets, so the share comes from people above 90% of the night floor; a small
 * floor stays for late-night walkers.
 */
export function streetActivity(id: string, hour: number, dt: DayType) {
  const d = REGIONS[id].dongs[REGIONS[id].core];
  const base = 0.9 * d.night;
  const v = (at(d[dt], hour) - base) / (d.day - base);
  return Math.min(1, Math.max(0.06, v));
}

/**
 * Exchange of people between two regions at an hour (relative, for future inter-region roads and
 * transit): a gravity model where visitors in one region come from the residents of the other.
 */
export function linkDemand(a: string, b: string, hour: number, dt: DayType) {
  const A = sums(a);
  const B = sums(b);
  return Math.sqrt(visitors(a, hour, dt) * B.night + visitors(b, hour, dt) * A.night);
}

/**
 * Moving traffic on the region's roads, 0..1 of the busiest hour: the Seoul arterial-roads hourly
 * profile, nudged by how far the region is from its own daily pattern (a nightlife district keeps
 * more cars after midnight than the city average).
 */
export function trafficLevel(id: string, hour: number, dt: DayType) {
  const city = at(ARTERIAL[dt], hour) / ARTERIAL_PEAK;
  const act = streetActivity(id, hour, dt);
  return Math.min(1, Math.max(0.08, city * 0.8 + act * 0.2));
}

export type Style = 'adult' | 'young' | 'heavy' | 'old' | 'child';

/** Ten-year age groups of the living-population data (child = under 10). */
export const DECADES = ['child', '10s', '20s', '30s', '40s', '50s', '60s', '70up'] as const;
export type Decade = (typeof DECADES)[number];

/** How each age group shows up among the crowd models (shares per style; each row sums to 1). */
const GROUP_STYLE: Record<Decade, Partial<Record<Style, number>>> = {
  child: { child: 1 },
  '10s': { young: 0.85, adult: 0.15 },
  '20s': { young: 0.7, adult: 0.3 },
  '30s': { adult: 0.85, heavy: 0.15 },
  '40s': { adult: 0.8, heavy: 0.2 },
  '50s': { adult: 0.75, heavy: 0.25 },
  '60s': { adult: 0.35, heavy: 0.2, old: 0.45 },
  '70up': { old: 1 },
};

/**
 * Age group of one pedestrian, given the look (sex, style) of the model they were drawn with:
 * chosen in proportion to the region's share of that sex and age among people out, times how
 * often that age group looks like this style. `u` is a uniform random number.
 */
export function pickDecade(id: string, sex: 'm' | 'f', style: string, u: number): Decade {
  const mix = REGIONS[id].ageSex;
  const w = DECADES.map((d) => (mix[`${sex}_${d}`] ?? 0) * ((GROUP_STYLE[d] as Record<string, number>)[style] ?? 0));
  const sum = w.reduce((a, b) => a + b, 0);
  if (sum <= 0) return style === 'child' ? 'child' : style === 'old' ? '70up' : '30s';
  let x = u * sum;
  for (let i = 0; i < w.length; i++) {
    if (x < w[i]) return DECADES[i];
    x -= w[i];
  }
  return DECADES[w.length - 1];
}

/**
 * Relative weight per crowd model from the region's age and sex mix (people out between 10:00 and
 * 22:00). Models of the same sex and style split their group's share; a missing combination falls
 * back to adults of that sex.
 */
/**
 * Share of the street crowd that is visibly foreign (tourists, foreign residents). Hongdae has
 * foreign visitors, but the crowd here is Korean / East Asian by design; districts such as
 * Itaewon or Myeongdong set `foreign` in their region entry when they are added.
 */
export const foreignShare = (id: string) => (REGIONS[id] as Region & { foreign?: number }).foreign ?? 0;

/** Places with visitors from abroad among the crowd: centre, radius (m) and share. Estimates. */
const VISITORS: [x: number, z: number, r: number, share: number][] = [
  [-150, 250, 750, 0.08], // Hongdae: 걷고싶은거리, 레드로드
];
/** The share round (x, z); a person or two in a hundred elsewhere. */
export function visitorShare(x: number, z: number) {
  for (const [cx, cz, r, s] of VISITORS) if (Math.hypot(x - cx, z - cz) < r) return s;
  return 0.015;
}

/** Whether someone of this age group goes about in a body of this style. */
export const styleFits = (d: Decade, style: string) => ((GROUP_STYLE[d] as Record<string, number>)[style] ?? 0) > 0;

/**
 * Pick weight of each model: age and sex shares of the region, split evenly among the models
 * of each group; East Asian models take (1 - foreign share), the others the foreign share.
 */
export function crowdWeights(id: string, kinds: readonly { sex: 'm' | 'f'; style: string; eth?: string }[]) {
  const f = foreignShare(id);
  const ea = kinds.map((k) => (k.eth ?? 'ea') === 'ea');
  const wE = groupWeights(id, kinds.filter((_, i) => ea[i]));
  const wO = f > 0 ? groupWeights(id, kinds.filter((_, i) => !ea[i])) : [];
  let iE = 0;
  let iO = 0;
  return kinds.map((_, i) => (ea[i] ? wE[iE++] * (1 - f) : f > 0 ? wO[iO++] * f : 0));
}

function groupWeights(id: string, kinds: readonly { sex: 'm' | 'f'; style: string }[]) {
  if (!kinds.length) return [];
  const mix = REGIONS[id].ageSex;
  const want = new Map<string, number>();
  for (const [key, share] of Object.entries(mix)) {
    const [sex, ...g] = key.split('_');
    for (const [style, f] of Object.entries(GROUP_STYLE[g.join('_') as Decade] ?? {})) {
      const k = `${sex}_${style}`;
      want.set(k, (want.get(k) ?? 0) + share * (f ?? 0));
    }
  }
  const count = new Map<string, number>();
  for (const k of kinds) count.set(`${k.sex}_${k.style}`, (count.get(`${k.sex}_${k.style}`) ?? 0) + 1);
  for (const [k, w] of [...want]) {
    if (count.has(k)) continue;
    const fb = `${k[0]}_adult`;
    want.set(fb, (want.get(fb) ?? 0) + w);
    want.delete(k);
  }
  return kinds.map((k) => {
    const key = `${k.sex}_${k.style}`;
    return (want.get(key) ?? 0) / (count.get(key) ?? 1);
  });
}
