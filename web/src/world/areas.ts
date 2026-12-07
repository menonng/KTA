// Areas of the one world. The whole playable map is a single frame (origin 홍대입구역); an area
// is a part of it with its own character: trade mix, place names, population figures. Nothing is
// loaded or unloaded by area. Tables that were written in an area's own frame (stations, 동
// centroids) are shifted by the area's offset when the world is set up.

export interface Area {
  id: string;
  name: string;
  /** Centre of the area in world metres (x east, z south). */
  x: number;
  z: number;
}

let AREAS: Area[] = [{ id: 'hongdae', name: '홍대', x: 0, z: 0 }];

/** Same projection as kta-datatool (Proj). */
export function setAreas(origin: [number, number], list: { id: string; name: string; origin: [number, number] }[] | undefined, fallbackId: string) {
  const kx = 111320 * Math.cos((origin[0] * Math.PI) / 180);
  AREAS = list?.length
    ? list.map((a) => ({ id: a.id, name: a.name, x: (a.origin[1] - origin[1]) * kx, z: -(a.origin[0] - origin[0]) * 110574 }))
    : [{ id: fallbackId, name: '', x: 0, z: 0 }];
}

export const areas = (): readonly Area[] => AREAS;

/** The area a place belongs to: nearest centre by square distance (the rule kta-datatool uses). */
export function areaAt(x: number, z: number): Area {
  let best = AREAS[0], bd = Infinity;
  for (const a of AREAS) {
    const d = Math.max(Math.abs(x - a.x), Math.abs(z - a.z));
    if (d < bd) (bd = d), (best = a);
  }
  return best;
}

/** Offset of an area's own frame in the world (0, 0 for an area that is not part of it). */
export function areaOffset(id: string): [number, number] {
  const a = AREAS.find((q) => q.id === id);
  return a ? [a.x, a.z] : [0, 0];
}

export const hasArea = (id: string) => AREAS.some((a) => a.id === id);
