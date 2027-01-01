// Streets of one trade. The map's shops are drawn by district, so a street known for one thing had
// as many eating houses as any other. Here a street says what its ground floors sell, and that
// share of the other shops gets the fascia of such a shop instead: the nearest in make and
// proportion, chosen by place, before anything else reads the signs (the rooms, the goods outside,
// the opening hours and the crowd all follow the fascia).
//
// 어울마당로 77 (홍통거리, 레드로드 R3): "예쁘고 아담한 의류상점들이 즐비", 의류·액세서리 (Mapo-gu's
// description of 레드로드; cable news, 2024-06; photographs, docs (122)). The shares are estimates.

import { WORKSHOP_LANES, YEONNAM_LANES } from './tradelines';

interface Street {
  /** Its middle line (map m) and how far to each side its shops stand. */
  line?: [number, number][];
  lines?: [number, number][][];
  reach: number;
  /** Share of the ground floors that keep to the trade, and what they sell (running totals). */
  share: number;
  mix: [number, string[]][];
  /** Its shops keep the street's hours: all open by midday. */
  day?: true;
  /** Its bars are open through the evening. */
  late?: true;
  box?: [number, number, number, number];
}
/** Lanes of bars and grills. */
const EVENING: [number, string[]][] = [[0.24, ['bbq']], [0.44, ['pocha', 'hof']], [0.6, ['izakaya', 'bar']], [0.72, ['chicken']], [0.84, ['restaurant', 'korean', 'gukbap']], [0.93, ['karaoke', 'coinkaraoke']], [1, ['club', 'pizza']]];
/** The workshops of 을지로: printers, tools, lamps. */
const WORKSHOPS: [number, string[]][] = [[0.5, ['print']], [0.78, ['tools']], [0.86, ['lighting', 'fabric']], [0.93, ['kitchen', 'artshop']], [1, ['service']]];
/** 연남동's lanes: small cafes, bakeries, workshops, clothes in old houses. */
const HOUSES: [number, string[]][] = [[0.42, ['cafe']], [0.56, ['bakery', 'dessert']], [0.68, ['brunch', 'western', 'italian']], [0.78, ['books', 'gift', 'flower']], [0.9, ['clothes', 'vintage']], [1, ['bar', 'izakaya']]];
const STREETS: Street[] = [
  {
    line: [[-270, 343], [-292, 395], [-309, 432], [-339, 543]],
    reach: 11,
    day: true,
    share: 0.7,
    mix: [[0.5, ['clothes', 'vintage']], [0.62, ['shoes']], [0.74, ['bag']], [0.86, ['cosmetics']], [0.95, ['gift', 'souvenir', 'stationery']], [1, ['phone']]],
  },
  // The lanes east and south of it: the bars and clubs (클럽거리, 잔다리로), the grills and eating
  // houses between 홍익로 and 어울마당로. Named so in every guide of the quarter; the shares are
  // estimates (docs (127)).
  { line: [[-128, 515], [-234, 546], [-319, 541]], reach: 12, share: 0.55, mix: EVENING },
  { line: [[-265, 543], [-265, 570], [-282, 600], [-312, 595], [-308, 541]], reach: 12, share: 0.55, mix: EVENING },
  { line: [[-231, 480], [-234, 569], [-266, 644], [-268, 665]], reach: 11, share: 0.5, mix: EVENING },
  { line: [[-339, 541], [-419, 552], [-518, 579]], reach: 11, share: 0.5, mix: EVENING },
  { line: [[-302, 283], [-343, 330], [-449, 422]], reach: 11, share: 0.45, mix: EVENING },
  { line: [[-297, 375], [-343, 330]], reach: 11, share: 0.45, mix: EVENING },
  // 을지로3가 노가리골목 (을지로11길, 충무로9길, 충무로11길): beer houses among the tool shops; the
  // printers' lanes round 을지로12길, 마른내로2길 and 충무로 (city news 2023-04, 비즈한국: photographs,
  // docs (129)). The shares are estimates.
  { line: [[5771, -1000], [5768, -1053], [5767, -1102], [5771, -1142]], reach: 12, share: 0.6, mix: [[0.62, ['hof']], [0.76, ['pocha', 'bbq']], [0.86, ['chicken']], [1, ['tools']]], late: true },
  { line: [[5663, -1047], [5723, -1050], [5768, -1053], [5864, -1061]], reach: 12, share: 0.55, mix: [[0.55, ['hof']], [0.7, ['pocha', 'bbq']], [0.8, ['chicken']], [1, ['tools', 'print']]], late: true },
  { line: [[5658, -1139], [5718, -1141], [5771, -1142]], reach: 12, share: 0.5, mix: WORKSHOPS, day: true },
  { lines: WORKSHOP_LANES, reach: 11, share: 0.55, mix: WORKSHOPS, day: true },
  { lines: YEONNAM_LANES, reach: 11, share: 0.45, mix: HOUSES },
];

interface Artwork { c?: string; st?: string; g?: string; iw: number }

const hash = (x: number, z: number, s: number) => {
  let h = (Math.imul(Math.round(x * 4) | 0, 73856093) ^ Math.imul(Math.round(z * 4) | 0, 19349663) ^ Math.imul(s, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** Is (x, z) on a street whose shops are all open by midday? */
export const onTradeStreet = (x: number, z: number) => STREETS.some((S) => S.day && beside(S, x, z));

/** Is (x, z) in a lane of bars and grills? Its shops are open through the evening. */
export const onLateStreet = (x: number, z: number) => STREETS.some((S) => (S.late || S.mix === EVENING) && beside(S, x, z));

function beside(S: Street, x: number, z: number) {
  const all = S.lines ?? [S.line!];
  if (!S.box) {
    const p = all.flat(), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    S.box = [Math.min(...xs) - S.reach, Math.min(...zs) - S.reach, Math.max(...xs) + S.reach, Math.max(...zs) + S.reach];
  }
  if (x < S.box[0] || z < S.box[1] || x > S.box[2] || z > S.box[3]) return false;
  return all.some((line) => line.some(([ax, az], i) => {
    if (!i) return false;
    const [bx, bz] = line[i - 1], dx = ax - bx, dz = az - bz;
    const t = Math.min(1, Math.max(0, ((x - bx) * dx + (z - bz) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(bx + dx * t - x, bz + dz * t - z) < S.reach;
  }));
}

/** Change the fascias in the core's sign list (8 floats a sign, render/signs.ts SignView). */
export function streetTrades(data: Float32Array, art: Artwork[]) {
  let n = 0;
  // (the signs that are on any of these streets at all: of 300,000, some thousands)
  const near: number[] = [], all = [Infinity, Infinity, -Infinity, -Infinity];
  for (const S of STREETS) {
    beside(S, 0, 0); // (its box)
    for (let k = 0; k < 4; k++) all[k] = k < 2 ? Math.min(all[k], S.box![k]) : Math.max(all[k], S.box![k]);
  }
  for (let o = 0; o + 7 < data.length; o += 8) {
    const x = data[o], z = data[o + 2];
    if (x < all[0] || x > all[2] || z < all[1] || z > all[3] || Math.round(data[o + 7]) !== 0) continue;
    for (const S of STREETS) if (x >= S.box![0] && x <= S.box![2] && z >= S.box![1] && z <= S.box![3]) {
      near.push(o);
      break;
    }
  }
  for (const S of STREETS) {
    const by = new Map<string, number[]>();
    const kinds = new Set(S.mix.flatMap((m) => m[1]));
    const [bx0, bz0, bx1, bz1] = S.box!;
    for (const o of near) {
      const x = data[o], z = data[o + 2];
      if (x < bx0 || x > bx1 || z < bz0 || z > bz1) continue;
      const on = beside(S, x, z);
      // (a shop's own fascia: flat on the wall over the ground floor, as main.ts takes the shops)
      if (!on || Math.round(data[o + 7]) !== 0 || data[o + 1] > 5.5 || data[o + 1] - data[o + 5] / 2 < 2 || data[o + 4] < 1.5) continue;
      const was = art[data[o + 6]];
      if (!was || kinds.has(was.c ?? '') || ['exit', 'rent', 'stack', 'church'].includes(was.c ?? '') || hash(x, z, 1) > S.share) continue;
      if (!by.size) art.forEach((a, i) => a.iw > 1.6 && a.c && kinds.has(a.c) && a.g !== 'none' && (by.get(a.c) ?? by.set(a.c, []).get(a.c)!).push(i));
      const r = hash(x, z, 2), set = S.mix.find((m) => r < m[0])![1];
      let best = -1, score = 1e9;
      for (const c of set)
        for (const i of by.get(c) ?? []) {
          const a = art[i], q = Math.abs(Math.log(a.iw / Math.max(0.5, was.iw))) + (a.g === 'face' ? 0 : a.g === was.g ? 0.45 : 0.7) + 0.5 * hash(x + i, z, 3);
          if (q < score) (score = q), (best = i);
        }
      if (best >= 0) (data[o + 6] = best), n++;
    }
  }
  return n;
}
