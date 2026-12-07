// Which 행정동 a world position lies in (game metres from the region's origin station; x east,
// z south). The table is Hongdae's until setDongRegion() swaps in another region's.
// Nearest of each 동's approximate centroid (a Voronoi split): close to the real boundaries at
// street scale, and enough for place names on the HUD and in apps.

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
export const guOf = (dong: string) => gu(dong);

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

/** Switch the 동 table to a region's (before anything reads it). */
export function setDongRegion(id: string) {
  if (id === 'junggu') {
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
