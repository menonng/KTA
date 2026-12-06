// Which 행정동 a world position lies in (game metres from 홍대입구역; x east, z south).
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
export const guOf = (dong: string) => (dong === '연희동' || dong === '신촌동' ? '서대문구' : '마포구');
