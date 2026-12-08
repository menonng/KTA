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
  /** The 구 the area stands for. */
  gu: string;
  /** Built as a square LIMIT out from its centre (the first areas); else part of its 구 outline. */
  square: boolean;
}

/** A 구 outline in world metres (world.json `districts`, from tools/world/extent.json). */
interface District {
  gu: string;
  ring: [number, number][];
  box: [number, number, number, number];
}

/** Half side of an area square (kta-datatool LIMIT). */
const LIMIT = 1400;

let AREAS: Area[] = [{ id: 'hongdae', name: '홍대', x: 0, z: 0, gu: '마포구', square: true }];
let DISTRICTS: District[] = [];

type AreaDef = { id: string; name: string; origin: [number, number]; gu?: string; square?: boolean };
type DistrictDef = { gu: string; ring: [number, number][] };

/** Same projection as kta-datatool (Proj). */
export function setAreas(origin: [number, number], list: AreaDef[] | undefined, fallbackId: string, districts?: DistrictDef[]) {
  const kx = 111320 * Math.cos((origin[0] * Math.PI) / 180);
  const p = (ll: [number, number]): [number, number] => [(ll[1] - origin[1]) * kx, -(ll[0] - origin[0]) * 110574];
  AREAS = list?.length
    ? list.map((a, i) => {
        const [x, z] = p(a.origin);
        return { id: a.id, name: a.name, x, z, gu: a.gu ?? '', square: a.square ?? i < 3 };
      })
    : [{ id: fallbackId, name: '', x: 0, z: 0, gu: '', square: true }];
  DISTRICTS = (districts ?? [])
    .filter((d) => AREAS.some((a) => a.gu === d.gu))
    .map((d) => {
      const ring = d.ring.map(p);
      const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, z] of ring) (box[0] = Math.min(box[0], x)), (box[1] = Math.min(box[1], z)), (box[2] = Math.max(box[2], x)), (box[3] = Math.max(box[3], z));
      return { gu: d.gu, ring, box };
    });
}

export const areas = (): readonly Area[] => AREAS;

function inRing(x: number, z: number, r: [number, number][]) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** The 구 whose outline holds the point ('' outside them all). */
export function districtAt(x: number, z: number): string {
  for (const d of DISTRICTS) if (x >= d.box[0] && x <= d.box[2] && z >= d.box[1] && z <= d.box[3] && inRing(x, z, d.ring)) return d.gu;
  return '';
}

/**
 * The area a place belongs to (the rule kta-datatool uses, area_ix): inside a 구 outline, the
 * nearest of that 구's areas; else inside an area square, the nearest square area; else the
 * nearest area. Distances are square (Chebyshev) distances to the centres.
 */
export function areaAt(x: number, z: number): Area {
  const d = (a: Area) => Math.max(Math.abs(x - a.x), Math.abs(z - a.z));
  const best = (ok: (a: Area) => boolean) => {
    let b: Area | null = null, bd = Infinity;
    for (const a of AREAS) if (ok(a) && d(a) < bd) (bd = d(a)), (b = a);
    return b;
  };
  const gu = districtAt(x, z);
  const inSquare = AREAS.some((a) => a.square && Math.abs(x - a.x) < LIMIT && Math.abs(z - a.z) < LIMIT);
  return (gu ? best((a) => a.gu === gu) : null) ?? (inSquare ? best((a) => a.square) : null) ?? best(() => true) ?? AREAS[0];
}

/** Offset of an area's own frame in the world (0, 0 for an area that is not part of it). */
export function areaOffset(id: string): [number, number] {
  const a = AREAS.find((q) => q.id === id);
  return a ? [a.x, a.z] : [0, 0];
}

export const hasArea = (id: string) => AREAS.some((a) => a.id === id);
