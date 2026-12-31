// The subway's day: first and last trains, and how full the cars are hour by hour.
//
// First and last trains come from data/hours.json (Line 2, Hongik Univ.); the other lines keep
// the same service day, which is within some twenty minutes of theirs.
//
// Fullness is in percent of a car's rated load, the way the operators publish it: 160 people to a
// car of 54 seats is 100 %. The peak of each line follows the city's published figures for the
// busiest stretch (110-180 % by line); the shape over the day is an estimate: two sharp peaks on
// a working day, one broad afternoon hump at the weekend, the last trains filling up again on a
// night out (docs/implementation-plan.md (125) says which numbers are measured and which are not).

import { metroState } from './hours';
import type { DayType } from './regions';

/** People in a car at 100 %. */
export const RATED = 160;

const WD = [28, 10, 0, 0, 0, 22, 48, 104, 152, 122, 78, 66, 68, 70, 72, 78, 90, 122, 156, 126, 94, 86, 92, 74];
const WE = [30, 0, 0, 0, 0, 20, 22, 28, 38, 48, 60, 70, 80, 90, 97, 103, 108, 110, 106, 98, 92, 92, 88, 62];

/** Peak of each line against Line 2's (31: the airport railway and Gyeongui-Jungang, one box). */
const LINE: Record<number, number> = { 1: 0.86, 2: 1, 3: 0.98, 4: 1, 5: 0.92, 6: 0.74, 7: 0.98, 8: 0.92, 9: 1.18, 31: 0.95 };

/** How full the line's trains are, percent of the rated load. */
export function congestion(line: number, hour: number, day: DayType): number {
  const c = day === 'weekend' ? WE : WD;
  const h = ((hour % 24) + 24) % 24, i = Math.floor(h), f = h - i;
  // (the figure of an hour stands at its middle)
  const a = f < 0.5 ? c[(i + 23) % 24] : c[i], b = f < 0.5 ? c[i] : c[(i + 1) % 24], k = f < 0.5 ? f + 0.5 : f - 0.5;
  return (a + (b - a) * k) * (LINE[line] ?? 0.9);
}

/** A car against its train's mean: the cars by the stairs fill first, the ends stay thinner. */
export function carShare(car: number, ncar: number, salt: number): number {
  const u = ncar > 1 ? car / (ncar - 1) : 0.5;
  const h = Math.sin((car + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return 0.84 + 0.24 * Math.sin(Math.PI * u) + 0.2 * (h - Math.floor(h) - 0.35);
}

/** Seated and standing for a car at `pct`, of `seats` seats and room for `room` standing. */
export function load(pct: number, seats: number, room: number): { seated: number; standing: number } {
  const n = (Math.max(0, pct) / 100) * RATED;
  // Some stand by the doors long before the seats run out.
  const standing = Math.min(room, Math.round(n <= seats ? 0.12 * n : 0.12 * seats + (n - seats)));
  return { seated: Math.min(seats, Math.max(0, Math.round(n - standing))), standing };
}

/** People about in a watched station: on the platforms, the stairs and at the gates. */
export function stationCrowd(hour: number, today: DayType, yesterday: DayType, scale: number): number {
  const s = metroState(hour, today, yesterday);
  if (!s.open || !s.trains) return 0;
  return Math.round((22 + 4.5 * congestion(2, hour, hour < 4 ? yesterday : today)) * scale);
}

/** What the arrival boards say outside the service day. */
export const FIRST_TRAIN = (() => {
  for (let m = 240; m < 480; m++) if (metroState(m / 60, 'weekday', 'weekday').trains) return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return '05:30';
})();
