// Where helicopters stand: landing places that are really there (OpenStreetMap's helipads), moved
// only as far as the game's own ground needs. Kept apart from the flying (play/helifly.ts) so the
// layers that would grow trees or put tanks there can leave them clear from the start.
import type { HeliKind } from '../render/helimodel';

export interface Helipad {
  name: string;
  x: number;
  z: number;
  /** Radius of the marked circle's deck (m). */
  r: number;
  /** On a building's roof (a raised deck), else on the ground. */
  roof?: boolean;
  /** Heading of the H and of the machine on it. */
  yaw: number;
  /** What stands here (none: an empty pad). */
  heli?: HeliKind;
  /** Its pilot sits in it with the rotor turning. */
  pilot?: boolean;
}

export const HELIPADS: Helipad[] = [
  // the flying club's strip by the marina at 여의도's west end
  { name: '여의 마리나 헬기장', x: -1322.9, z: 2426, r: 9.5, yaw: 2.2, heli: 'light', pilot: true },
  // 여의도 한강공원 below the 63-storey tower (26 m clear of the road the map draws through it)
  { name: '여의도 한강공원 헬기장', x: 1320.8, z: 4087.6, r: 12, yaw: 2.44, heli: 'light' },
  // 노들섬's east end: where patients from the provinces are handed over
  { name: '노들섬 헬기장', x: 3172.9, z: 4477.3, r: 13, yaw: 1.9, heli: 'fire', pilot: true },
  { name: '노들섬 헬기장', x: 3192, z: 4513, r: 12, yaw: 1.9 },
  // (roof pads: the core's list massing.rs ROOF_PADS keeps their plant away)
  // a university hospital's roof, and three office towers with a circle on top
  { name: '무악대병원 옥상 헬기장', x: 1353.5, z: -527.5, r: 10, roof: true, yaw: 0.75, heli: 'fire' },
  { name: '시청 앞 빌딩 옥상 헬기장', x: 4366.5, z: -479, r: 11, roof: true, yaw: 1.95, heli: 'light' },
  { name: '용산 빌딩 옥상 헬기장', x: 4182.5, z: 2213.6, r: 9, roof: true, yaw: 0.2, heli: 'light' },
  { name: '소공동 빌딩 옥상 헬기장', x: 4424, z: -564, r: 11, roof: true, yaw: 1.3 },
];
