// 서울역·숭례문·남대문시장·회현: where its hand-built buildings stand (docs/districts/seoulstn.md: photographs and measures).
import type { HeroPlace } from '../../places';

export const HEROES: HeroPlace[] = [
  { id: 'seoulstn_square', at: [[4255, 200]], on: [4218, 198], show: 700 },
  { id: 'seoulstn_police', at: [[4240, 280], [4224, 280]], on: [4216, 278] },
  { id: 'seoulstn_hospital', at: [[4250, 22]], on: [4226, 44], show: 700 },
  { id: 'seoulstn_folded', at: [[4248, 420]], on: [4222, 424], show: 700 },
  { id: 'seoulstn_city', at: [[4290, 328]], on: [4275, 303], show: 700 },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [];
