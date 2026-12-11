// Opening hours (tools/asset-pipeline/shop_hours.py → data/hours.json).
//
// Each shop takes the hours of one OpenStreetMap-tagged place of its category (the empirical
// spread of real hours in the area: some cafes open at 8, some at 12; some bars close at 2,
// some at 5), shifted by a seeded 0-30 minutes. Categories with few tagged places use the
// pooled samples of their group, then typical hours.
//
// Hours drive what the world looks like and who is there (shutters down, lights off, nobody
// inside), never where the player may go: a closed shop or a station after the last train is
// shut, not walled off. Breaking in at 3 am stays possible — it is a trespass the game reacts
// to (alarm, police), as in the GTA series, not a locked level.

import data from '../data/hours.json';
import type { DayType } from './regions';

type Iv = [number, number];
type Week = { wd: Iv[]; we: Iv[] };

const SAMPLES = data.samples as unknown as Record<string, Week[]>;
const DEFAULTS = data.defaults as unknown as Record<string, Week>;
const PARENT = data.parent as Record<string, string>;
const METRO = data.metro.line2_hongik;
const MIN_SAMPLES = 3;

// Fictional franchise names on the signs (see signgen design.mjs) -> category.
const BRAND: [RegExp, string][] = [
  [/^(GG24|CUZ|SIX-TEN|식스텐)/, 'convenience'],
  [/STARDUCKS|스타덕스|COFFEE|커피/i, 'cafe'],
  [/버거|BURGER/i, 'burger'],
  [/치킨|CHICKEN/i, 'chicken'],
  [/올리브|YOUNG|뷰티/i, 'cosmetics'],
];

const pooled = new Map<string, Week[]>();
function group(g: string): Week[] {
  let p = pooled.get(g);
  if (!p) {
    p = [];
    for (const [cat, list] of Object.entries(SAMPLES)) if ((PARENT[cat] ?? cat) === g) p.push(...list);
    pooled.set(g, p);
  }
  return p;
}

/** Category of a sign: its request category, franchises by name. */
export function shopCategory(cat: string, text: string): string {
  if (cat !== 'brand') return cat;
  for (const [re, c] of BRAND) if (re.test(text)) return c;
  return 'retail';
}

const shared = new Map<string, Week>();

/** Weekly hours of one shop (seed: any stable integer for the shop). The result is shared: read only. */
export function hoursFor(cat: string, seed: number): Week {
  const h = (k: number) => (Math.imul(seed + k * 7919, 2654435761) >>> 0) / 4294967296;
  const g = PARENT[cat] ?? cat;
  const own = SAMPLES[cat] ?? [];
  const list = own.length >= MIN_SAMPLES ? own : group(g).length >= MIN_SAMPLES ? group(g) : null;
  if (list) {
    const at = Math.floor(h(1) * list.length);
    const w = list[at];
    const sh = Math.round(h(2) * 2) * 15; // 0, 15 or 30 minutes later
    // One object per (sample, shift), shared by every shop that drew it: a week of its own for
    // each of the map's 200,000 shops was about 35 MB of small arrays.
    const key = `${list === own ? cat : `/${g}`}|${at}|${sh}`;
    let week = shared.get(key);
    if (!week) {
      const mv = (ivs: Iv[]) => ivs.map(([o, c]) => (c - o >= 1440 ? [o, c] : [o + sh, c + sh]) as Iv);
      shared.set(key, (week = { wd: mv(w.wd), we: mv(w.we) }));
    }
    return week;
  }
  return DEFAULTS[cat] ?? DEFAULTS[g] ?? DEFAULTS.shop;
}

const inIvs = (ivs: Iv[], m: number) => ivs.some(([o, c]) => m >= o && m < c);

/**
 * Open at `hour` (0-24) of a day of type `today`? Intervals of the previous day that run past
 * midnight count too (a bar open 18:00-03:00 on Friday is open at 01:00 on Saturday).
 */
export function isOpen(w: Week, hour: number, today: DayType, yesterday: DayType): boolean {
  const m = hour * 60;
  return inIvs(today === 'weekend' ? w.we : w.wd, m) || inIvs(yesterday === 'weekend' ? w.we : w.wd, m + 1440);
}

/** Subway (Line 2, Hongik Univ.): entrances open, trains running. */
export function metroState(hour: number, today: DayType, yesterday: DayType) {
  const m = hour * 60;
  const lateY = m + 1440; // still in the previous service day
  const closeY = METRO.close[yesterday === 'weekend' ? 'we' : 'wd'];
  const lastY = METRO.last[yesterday === 'weekend' ? 'we' : 'wd'];
  const open = m >= METRO.open || lateY < closeY;
  const trains = m >= METRO.first || lateY < lastY;
  return { open, trains, today };
}
