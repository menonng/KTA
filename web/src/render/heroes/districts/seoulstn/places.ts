// 서울역·숭례문·남대문시장·회현: where its hand-built buildings stand (docs/districts/seoulstn.md: photographs and measures).
import { boxAt, type HeroPlace } from '../../places';

/** The pavements the parts of 서울역 stand on. */
export const KTX_ON: [number, number] = [4099, 262];
export const TAXI_ON: [number, number] = [4119, 255], BUS_ON: [number, number] = [4161, 205];
export const HEROES: HeroPlace[] = [
  { id: 'seoulstn_square', at: [[4255, 200]], on: [4218, 198], show: 700 },
  { id: 'seoulstn_police', at: [[4240, 280], [4224, 280]], on: [4216, 278] },
  { id: 'seoulstn_hospital', at: [[4250, 22]], on: [4226, 44], show: 700 },
  { id: 'seoulstn_folded', at: [[4248, 420]], on: [4222, 424], show: 700 },
  { id: 'seoulstn_city', at: [[4290, 328]], on: [4275, 303], show: 700 },
  { id: 'seoulstn_shell', at: [[4186, 624]], on: [4163, 650], show: 700 },
  { id: 'seoulstn_twin', at: [[4180, 692]], on: [4140, 750], show: 700 },
  { id: 'seoulstn_gold', at: [[4218, -146]], on: [4212, -122], show: 700 },
  {
    id: 'seoulstn_offices',
    at: [[4311.9, -56.8], [4304, -51.9], [4307.6, -81.6], [4302.2, -46], [4293.9, -58.8], [4313.2, -34], [4311.8, -92.2], [4305.4, -35.1], [4321.3, -29.8], [4328, -25.5], [4299.1, -40], [4292.4, -92], [4341.6, -30.3], [4348.4, -38.1]],
    on: [4306, -38],
    show: 700,
  },
  { id: 'seoulstn_frames', at: [[4329, 30], [4324, 21]], on: [4318, 40] },
  { id: 'seoulstn_chamber', at: [[4240, -390]], on: [4290, -360], show: 700 },
  { id: 'seoulstn_bank', at: [[4333, -423]], on: [4330, -403], show: 700 },
  { id: 'seoulstn_piers', at: [[4477, -230]], on: [4480, -264], show: 700 },
  { id: 'seoulstn_bow', at: [[4480, -400]], on: [4460, -412] },
  { id: 'seoulstn_market', at: [[4475.3, -303.7], [4468.2, -298.2], [4479.3, -312.1], [4488.3, -309.1]], on: [4464, -306] },
  { id: 'seoulstn_ktx', at: [[4034, 313]], on: KTX_ON, show: 900 },
  // (the map has one outline for the hall, the shops and the deck: the others have their points just outside it)
  { id: 'seoulstn_ktx_mall', at: [[4067, 232]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_ktx_north', at: [[4064, 210]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_ktx_deck', at: [[4089, 292]], on: KTX_ON, show: 900 },
  { id: 'seoulstn_plaza', at: [[4077, 249.5]], on: KTX_ON },
  { id: 'seoulstn_tracks', at: [[3999, 466]], on: [4066, 470], show: 800 },
  { id: 'seoulstn_ktx_east', at: [[4109, 346]], on: KTX_ON },
  { id: 'seoulstn_ktx_west', at: [[3899, 400]], on: [3880, 405] },
  { id: 'seoulstn_mart', at: [[3951, 155], [3879, 157], [3879, 204]], on: [3868, 150], show: 800 },
  { id: 'seoulstn_railoffice', at: [[3886, 300]], on: [3864, 290], show: 800 },
  { id: 'seoulstn_busisland', at: [[4161, 205]], on: BUS_ON },
  { id: 'seoulstn_taxiisland', at: [[4135.4, 258], [4135.3, 219.7], [4133.7, 204.2], [4133.7, 194.3]], on: TAXI_ON },
];
/** What of them stands outside the map's outlines at street level (../../places.ts boxAt). */
export const OUTSIDE: number[] = [
  // the police station: the second glass box, east of the map's outlines
  ...boxAt([4249.5, 296.6], [4258, 296.6], 0, 8.5, -28.5, 0, 8),
  // the shell: its two round posts before the entrance
  ...boxAt([4164.05, 641.05], [4173.7, 646.8], -0.15, 1.35, -0.55, 0.95, 12.2),
  ...boxAt([4164.05, 641.05], [4173.7, 646.8], 7.85, 9.35, -0.15, 1.35, 12.2),
  // the hospital foundation's tower: the steel wall of the arcade's terrace
  ...boxAt([4219.7, 15.15], [4251.05, 53.05], 3, 19, 5.1, 7.1, 1.5),
  // the twin offices: the map has only slivers of them
  ...boxAt([4278.6, -62.5], [4334.7, -22.4], -0.5, 68, -44, 0, 13.4),
];
