// How crowded a street gets by what kind of street it is: a shopping street, the front of a
// station, a market, a palace, offices at lunch. The region's living population (sim/regions.ts)
// says how many are out in the district at an hour; this says how many of them are here, and how
// close together. Any other street keeps the plain numbers.
//
// The figures are estimates tuned by eye against street photographs, not counts.
import type { DayType } from './regions';

export type StreetKind = 'shopping' | 'station' | 'market' | 'palace' | 'office' | 'plain';

/** By the hour: how many times the ordinary number are out, and how crowded round the player. */
type Hours = [hour: number, crowd: number, press: number][];
const TABLE: Record<StreetKind, { weekday: Hours; weekend?: Hours }> = {
  plain: { weekday: [[0, 1, 1]] },
  // (shops to 22:00, bars and singing rooms after them)
  shopping: {
    weekday: [[0, 1.6, 2.2], [3, 1, 1.4], [7, 0.8, 1], [10, 1.2, 1.5], [12, 2, 2.6], [17, 2, 2.6], [19, 2.2, 3], [22, 2.2, 3], [24, 1.6, 2.2]],
  },
  station: {
    weekday: [[0, 1, 1.2], [6, 1, 1.2], [8, 2, 2.4], [10, 1.4, 1.7], [17, 1.5, 1.8], [18.5, 2.1, 2.6], [21, 1.6, 2], [24, 1, 1.2]],
    weekend: [[0, 1, 1.2], [9, 1.1, 1.3], [13, 1.8, 2.2], [20, 1.8, 2.2], [24, 1, 1.2]],
  },
  market: { weekday: [[0, 0.5, 1], [6, 0.8, 1.2], [10, 1.7, 2.2], [18, 1.9, 2.6], [21, 0.9, 1.2], [24, 0.5, 1]] },
  // (open 09:00-17:00 in winter, 18:30 in summer; shut at night)
  palace: { weekday: [[0, 0.3, 1], [8.5, 0.3, 1], [10, 1.6, 1.8], [16, 1.7, 1.9], [18, 0.4, 1], [24, 0.3, 1]] },
  office: {
    weekday: [[0, 1, 1], [7, 1, 1], [8.5, 1.8, 2], [9.5, 1, 1], [11.5, 1.1, 1.2], [12.1, 2.2, 2.8], [13, 2.1, 2.6], [13.6, 1.1, 1.2], [17.7, 1.1, 1.2], [18.3, 1.8, 2], [20, 1, 1], [24, 1, 1]],
    weekend: [[0, 1, 1]],
  },
};
/** The crowd made room for: no kind of street asks for more than this many times the plain one. */
export const MOST = Math.max(...Object.values(TABLE).flatMap((t) => [...t.weekday, ...(t.weekend ?? [])].map((h) => h[1])));

export function streetCrowd(kind: StreetKind, hour: number, day: DayType): { crowd: number; press: number } {
  const t = (day === 'weekend' && TABLE[kind].weekend) || TABLE[kind].weekday;
  let i = t.length - 1;
  while (i > 0 && t[i][0] > hour) i--;
  const a = t[i], b = t[i + 1] ?? a;
  const k = b === a ? 0 : (hour - a[0]) / (b[0] - a[0]);
  return { crowd: a[1] + (b[1] - a[1]) * k, press: a[2] + (b[2] - a[2]) * k };
}

const CELL = 32;
/** Open shops within about 48 m that make a shopping street, metres from a station exit or a market's lane. */
const SHOPS = 16, EXIT = 45, LANE = 30;

const inside = (x: number, z: number, ring: ArrayLike<number>) => {
  let on = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [ring[i], ring[i + 1], ring[j], ring[j + 1]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) on = !on;
  }
  return on;
};

/** Which kind of street a place is, from what the game knows of it. */
export class StreetKinds {
  private shops = new Map<number, number>();
  private exits: [number, number][] = [];
  private lanes: ArrayLike<number>[] = [];
  private palaces: ArrayLike<number>[] = [];

  /** `offices(x, z)`: tall office blocks beside a place. */
  constructor(private offices: (x: number, z: number) => number) {}

  private key = (x: number, z: number) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL);

  /** The doors open now ([x, z, kind] triples as the core takes them: 0 a shop, 1 a station's stair). */
  setDoors(d: ArrayLike<number>) {
    this.shops.clear();
    this.exits = [];
    for (let i = 0; i + 2 < d.length; i += 3) {
      if (d[i + 2] === 1) this.exits.push([d[i], d[i + 1]]);
      else {
        const k = this.key(d[i], d[i + 1]);
        this.shops.set(k, (this.shops.get(k) ?? 0) + 1);
      }
    }
  }
  /** A covered market's lane (x, z pairs). */
  addMarket(line: ArrayLike<number>) {
    this.lanes.push(line);
  }
  addPalace(ring: ArrayLike<number>) {
    this.palaces.push(ring);
  }
  inPalace(x: number, z: number) {
    return this.palaces.some((r) => inside(x, z, r));
  }

  /** What share of the young and grown-up are in rented hanbok: in a palace, and in the streets round it (an estimate; shops hire them out 09:00-19:00). */
  hanbok(x: number, z: number, hour: number): number {
    if (hour < 9.5 || hour > 19) return 0;
    if (this.inPalace(x, z)) return 0.4;
    let d = Infinity;
    for (const r of this.palaces) for (let i = 0; i < r.length; i += 2) d = Math.min(d, Math.hypot(r[i] - x, r[i + 1] - z));
    return 0.18 * Math.max(0, 1 - d / 350);
  }

  at(x: number, z: number): StreetKind {
    if (this.inPalace(x, z)) return 'palace';
    for (const l of this.lanes) for (let i = 0; i + 1 < l.length; i += 2) if (Math.abs(l[i] - x) < LANE && Math.abs(l[i + 1] - z) < LANE) return 'market';
    let n = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += this.shops.get(this.key(x + i * CELL, z + j * CELL)) ?? 0;
    // (offices over their ground-floor shops are an office street)
    if (this.offices(x, z) >= 3) return 'office';
    if (n >= SHOPS) return 'shopping';
    if (this.exits.some(([a, b]) => Math.hypot(a - x, b - z) < EXIT)) return 'station';
    return 'plain';
  }
}
