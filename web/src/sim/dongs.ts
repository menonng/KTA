// Which 행정동 a world position lies in (game metres from the region's origin station; x east,
// z south). The table is Hongdae's until setDongRegion() swaps in another region's.
// Nearest of each 동's approximate centroid (a Voronoi split): close to the real boundaries at
// street scale, and enough for place names on the HUD and in apps.

import { areaAt, areas } from '../world/areas';
import west from '../data/west_areas.json';

/** [name, x, z] — centroids from lat/lon (x = Δlon·88 200, z = −Δlat·110 950). */
export const DONGS: [string, number, number][] = [
  ['서교동', -485, 475],
  ['서교동', -560, 60],
  ['동교동', -40, -300],
  ['연남동', -390, -750],
  ['연남동', -700, -1150],
  ['합정동', -1095, 920],
  ['상수동', -215, 1020],
  ['망원동', -1805, 140],
  ['망원동', -1600, 900],
  ['성산동', -1270, -750],
  ['창전동', 660, 1020],
  ['서강동', 660, 475],
  ['신수동', 1010, 1300],
  ['연희동', 400, -1200],
  ['신촌동', 1010, -300],
];

export function dongAt(x: number, z: number): string {
  const r = ringAt(x, z);
  if (r) return r.n;
  let best = DONGS[0][0];
  let bd = Infinity;
  for (const [n, cx, cz] of DONGS) {
    const d = (x - cx) ** 2 + (z - cz) ** 2;
    if (d < bd) {
      bd = d;
      best = n;
    }
  }
  return best;
}

/** 구 of a 동 (for the area line). */
export const guOf = (dong: string) => ringGu.get(dong) ?? gu(dong);

// The outlines of the 행정동 (data/<region>.dongs.json, tools/world/public_names.py), once they have
// come; until then, and outside them all, the nearest centre above.
interface Ring { n: string; gu: string; r: number[]; box: [number, number, number, number] }
let RINGS: Ring[] = [];
const ringGu = new Map<string, string>();
let last: Ring | null = null;
const holds = (d: Ring, x: number, z: number) => {
  if (x < d.box[0] || x > d.box[2] || z < d.box[1] || z > d.box[3]) return false;
  let c = false;
  const r = d.r;
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
    if (r[i + 1] > z !== r[j + 1] > z && x < ((r[j] - r[i]) * (z - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};
function ringAt(x: number, z: number): Ring | null {
  if (last && holds(last, x, z)) return last;
  for (const d of RINGS) if (holds(d, x, z)) return (last = d);
  return null;
}
let coming: Promise<void> | null = null;
/** Fetch the outlines (once). */
export function loadDongs(region: string): Promise<void> {
  return (coming ??= fetch(`data/${region}.dongs.json`)
    .then((r) => (r.ok ? (r.json() as Promise<{ dongs: { n: string; gu: string; r: number[] }[] }>) : null))
    .then((d) => {
      for (const q of d?.dongs ?? []) {
        const b: Ring['box'] = [Infinity, Infinity, -Infinity, -Infinity];
        for (let k = 0; k < q.r.length; k += 2) (b[0] = Math.min(b[0], q.r[k])), (b[1] = Math.min(b[1], q.r[k + 1])), (b[2] = Math.max(b[2], q.r[k])), (b[3] = Math.max(b[3], q.r[k + 1]));
        RINGS.push({ ...q, box: b });
        if (!ringGu.has(q.n)) ringGu.set(q.n, q.gu);
      }
    })
    .catch(() => undefined));
}

/** 중구 around 시청역 (the map's origin): 행정동 of 중구 and the neighbours along its edges. */
const JUNGGU: [string, number, number][] = [
  ['소공동', 268, 45],
  ['소공동', -350, -121],
  ['명동', 868, 376],
  ['명동', 400, -398],
  ['회현동', 268, 763],
  ['회현동', 136, 575],
  ['회현동', -382, 939],
  ['을지로동', 1370, -232],
  ['필동', 1590, 487],
  ['중림동', -790, 597],
  ['사직동', -526, -895],
  ['종로1·2·3·4가동', 797, -785],
  ['충현동', -1143, -66],
  ['후암동', 180, 1371],
  ['남영동', -438, 1482],
];
/** 신촌·이대·아현 (origin midway between 홍대입구 and 시청): centres placed by hand, approximate. */
const SINCHON: typeof DONGS = [
  ['신촌동', -728, -145],
  ['연희동', -1522, -1058],
  ['북아현동', 463, -167],
  ['충현동', 1037, -668],
  ['천연동', 905, -1169],
  ['아현동', 507, 445],
  ['염리동', -331, 946],
  ['대흥동', -816, 779],
  ['노고산동', -1213, 412],
  ['공덕동', 552, 1169],
  ['중림동', 1390, -56],
  ['서교동', -1743, 356],
];
const HONGDAE = [...DONGS];
let gu: (dong: string) => string = (dong) => (dong === '연희동' || dong === '신촌동' ? '서대문구' : '마포구');
/** The fire station's district name in this region (마포소방서, 중부소방서). */
export let fireName = '마포';
const FIRE: Record<string, string> = { hongdae: '마포', sinchon: '서대문', junggu: '중부' };
/** 영등포구·용산구·은평구 (tools/world/areas.py): 행정동 centroids of the store register's rows, in
 * the world frame, and their 구; each 구 has its own fire station (영등포·용산·은평소방서). */
const WEST: typeof DONGS = west.dongs.map((d) => [d.name, d.x, d.z]);
const WEST_GU = new Map(west.dongs.map((d) => [d.name, d.gu]));
for (const a of west.areas) FIRE[a.id] = a.gu.replace('구', '');
/** The fire station's district name at a place (the one world spans several). */
export const fireNameAt = (x: number, z: number) => (areas().length > 1 ? FIRE[areaAt(x, z).id] ?? fireName : fireName);

/** Switch the 동 table to a region's (before anything reads it). */
export function setDongRegion(id: string) {
  if (areas().length > 1) {
    // The one world: every area's table, shifted from the area's own frame into the world's.
    const tables: Record<string, typeof DONGS> = { hongdae: HONGDAE, sinchon: SINCHON, junggu: JUNGGU };
    const all: typeof DONGS = [];
    for (const a of areas()) for (const [n, x, z] of tables[a.id] ?? []) all.push([n, x + a.x, z + a.z]);
    // The western 구 come in the world frame already; the old tables keep 후암·남영 (용산구) where
    // the 중구 square reaches into them.
    if (areas().some((a) => WEST.length && west.areas.some((w) => w.id === a.id))) for (const d of WEST) if (!all.some((q) => q[0] === d[0])) all.push(d);
    DONGS.splice(0, DONGS.length, ...all);
    gu = (dong) =>
      WEST_GU.get(dong) ??
      (/사직|종로/.test(dong) ? '종로구' : /후암|남영/.test(dong) ? '용산구' : /신촌|연희|북아현|충현|천연/.test(dong) ? '서대문구' : /소공|명동|회현|을지로|필동|중림/.test(dong) ? '중구' : '마포구');
  } else if (id === 'junggu') {
    DONGS.splice(0, DONGS.length, ...JUNGGU);
    gu = (dong) => (/사직|종로/.test(dong) ? '종로구' : dong === '충현동' ? '서대문구' : /후암|남영/.test(dong) ? '용산구' : '중구');
    fireName = '중부';
  } else if (id === 'sinchon') {
    DONGS.splice(0, DONGS.length, ...SINCHON);
    gu = (dong) => (/신촌|연희|북아현|충현|천연/.test(dong) ? '서대문구' : dong === '중림동' ? '중구' : '마포구');
    fireName = '서대문';
  } else {
    DONGS.splice(0, DONGS.length, ...HONGDAE);
    gu = (dong) => (dong === '연희동' || dong === '신촌동' ? '서대문구' : '마포구');
    fireName = '마포';
  }
}
