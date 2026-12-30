// The west side of 세종대로 as seen from an upper window of no. 80, after a photograph: the small
// building of green glass to let, the grey stone house with a band of dark glass and a glass
// balustrade, the black frame of a stair hall between them, the pale tower with an open zigzag fire
// stair at its edge, and the white one in blue-grey stripes behind. Outlines are the map's; heights
// the map's for the two towers, estimated from the photograph's storeys for the low ones.
import { Kit, grain, hash, rand, roofOf, slabs, wallsOf, type Hole, type PlaceMats } from './placekit';
import type { Place } from './photoplaces';
import { pictures as common } from './placegwh';
import { padOf } from './terrain';

type P2 = [number, number];
const LET: P2[] = [[4456.7, -676.6], [4456.6, -685.8], [4467.7, -686.0], [4467.4, -695.5], [4476.7, -695.9], [4477.0, -687.4], [4480.3, -687.5], [4480.4, -677.0]];
const STONE: P2[] = [[4459.5, -646.2], [4453.0, -648.0], [4454.4, -653.7], [4457.0, -673.2], [4465.4, -672.3], [4465.5, -668.8], [4466.4, -668.5], [4467.0, -666.5], [4467.1, -658.9], [4464.0, -650.5], [4463.2, -650.5], [4462.0, -646.5], [4459.6, -646.8]];
const FRAME: P2[] = [[4473.1, -669.6], [4473.4, -672.6], [4480.0, -672.6], [4479.7, -669.6]];
const PALE: P2[] = [[4472.6, -697.3], [4472.6, -712.8], [4488.6, -720.5], [4498.0, -709.2], [4498.3, -708.3], [4491.9, -690.3], [4478.0, -689.0], [4477.5, -697.5]];
const STRIPE: P2[] = [[4415.4, -661.0], [4407.0, -680.2], [4420.8, -687.0], [4426.9, -674.2], [4424.9, -673.0], [4427.1, -662.2]];

function* let_(K: Kit): Generator<void> {
  const pad = padOf(LET.flat()), F = 3.5, n = 3, H = F * n + 0.6;
  for (const w of wallsOf(LET)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, street = -w.uz > 0.6 || w.ux < -0.9 && L > 3 || L > 20;
    if (!street) {
      K.face('irender2', 0, L, -1, H, 0, 4);
      continue;
    }
    // the glass, white columns before it, a strip of green over each storey
    for (let f = 0; f < n; f++) {
      const y = f * F, h: Hole = [0.12, L - 0.12, y + (f ? 0.75 : 0.15), y + F - 0.45], m = Math.max(1, Math.round(L / 1.6));
      K.face('sgreen', h[0], h[1], h[2], h[3], -0.18, 6.4, h[3] - h[2]);
      K.box('swhite', 0, L, y + F - 0.45, y + F - 0.12, -0.2, 0.05, 2);
      if (f) K.box('sstone', 0, L, y - 0.12, y + 0.75, -0.2, 0.02, 2);
      for (let q = 0; q <= m; q++) K.box('swhite', Math.max(0, (q * L) / m - 0.035), Math.min(L, (q * L) / m + 0.035), h[2], h[3], -0.18, -0.08, 1, 1, 'tu');
    }
    for (let q = 0, m = Math.max(1, Math.round(L / 4.6)); q <= m; q++) K.box('swhite', Math.max(0, (q * L) / m - 0.16), Math.min(L, (q * L) / m + 0.16), -1, H, -0.18, 0.14, 2, 1, 'tu');
    K.box('sband', -0.1, L + 0.1, H - 0.15, H + 0.7, -0.2, 0.22, 2);
    if (L > 9 && -w.uz > 0.6) {
      K.card('slet', L * 0.32, L * 0.32 + 2.5, F + 1.0, F + 2.75, 0.02);
      K.card('sshop', L * 0.42, L * 0.42 + 4.4, 2.72, 3.36, 0.16);
      K.card('scut', L * 0.62, L * 0.62 + 1.7, H, H + 0.5, 0.23);
    }
    yield;
  }
  roofOf(K, 'concrete', LET, H, pad);
  // the clutter of its roof: a hut, pipes in lagging, units, a railing
  K.frame(4471, -681.5, 0, -1, pad);
  K.box('irender2', -2.5, 1.2, H - 0.05, H + 2.2, -4, -0.5, 4);
  K.box('steel', 2.4, 3.7, H + 0.1, H + 1.4, -1, 0.1, 1, 0.8);
  K.box('steel', 0.8, 2.0, H + 0.1, H + 1.1, 3.2, 4.2, 1, 0.9);
  for (const [a, b] of [[3.2, 0.35], [3.6, 0.6]]) K.tube('swhite', [[-3.5, H + a - 2.6, 5], [-2.8, H + a - 1.6, 5], [0.6, H + a - 1.6, 5], [0.6, H + a - 1.6, 2], [2.6, H + a - 1.8, 0.2]], b * 0.28, 8);
  for (const w of wallsOf(LET)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    K.box('steel', 0, w.L, H + 1.55, H + 1.6, -0.12, -0.08, 1);
    K.box('steel', 0, w.L, H + 1.1, H + 1.13, -0.12, -0.08, 1);
    for (let x = 0.1; x < w.L; x += 1.4) K.box('steel', x - 0.02, x + 0.02, H + 0.6, H + 1.6, -0.12, -0.08, 1);
  }
  yield;
}

function* stone(K: Kit): Generator<void> {
  const pad = padOf(STONE.flat()), H = 11.6;
  for (const w of wallsOf(STONE)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, out = -w.uz > 0.3 && L > 1.5;
    if (out) {
      const e = Math.min(0.5, L * 0.12), hs: Hole[] = [[e, L - e, 0.2, 3.1], [e, L - e, 7.3, 10.2]];
      K.holed('sstone', 0, L, -1, H, 0, hs, 2.4);
      for (const [q, h] of hs.entries()) (K.reveal('sstone', h, 0, 0.35, 2.4), K.face('sdark', h[0], h[1], h[2], h[3], -0.35, 5.2, h[3] - h[2]));
      K.box('black', 0, L, 4.0, 4.12, 0, 0.05, 1);
      if (L > 7 && w.z < -655) K.card('sname', L * 0.3, L * 0.3 + 3.8, 5.0, 5.9, 0.03);
    } else K.face('sstone', 0, L, -1, H, 0, 2.4);
    // the balustrade of glass round the terrace
    K.box('sglass', 0, L, H, H + 1.05, -0.1, -0.07, 2);
    K.box('steel', 0, L, H + 1.05, H + 1.09, -0.12, -0.05, 1);
    yield;
  }
  roofOf(K, 'concrete', STONE, H - 0.02, pad);
  yield;
  const p2 = padOf(FRAME.flat());
  for (const w of wallsOf(FRAME)) {
    K.frame(w.x, w.z, w.ux, w.uz, p2);
    const L = w.L;
    for (const x of [0, L / 2 - 0.1, L - 0.2]) K.box('black', x, x + 0.2, -0.5, 7.2, -0.2, 0, 1);
    for (const y of [3.4, 7.0]) K.box('black', 0, L, y, y + 0.28, -0.2, 0, 1);
    K.face('sdark', 0, L, 0, 7, -0.15, 5.2, 3.5);
  }
  roofOf(K, 'black', FRAME, 7.2, p2);
  yield;
}

function* pale(K: Kit): Generator<void> {
  const pad = padOf(PALE.flat()), H = 40.2, F = 3.35, n = 12;
  for (const w of wallsOf(PALE)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L, east = -w.uz > 0.6 && L > 10, north = w.ux < -0.2 && L > 10, hs: Hole[] = [];
    // small dark windows: pairs, then single narrow ones; the wall towards the crossing in glossy tile
    if (east || north) for (let f = 1; f < n; f++) {
      const y = f * F + 1.1;
      hs.push([L * 0.24, L * 0.24 + 1.35, y, y + 1.15], [L * 0.36, L * 0.36 + 1.2, y, y + 1.15], [L * 0.52, L * 0.52 + 0.62, y, y + 1.15], [L * 0.86, L * 0.86 + 0.5, y, y + 0.8]);
    }
    const cut = L * 0.72;
    K.holed('spale', 0, east ? cut : L, -1, H, 0, east ? hs.filter((h) => h[1] < cut) : hs, 6, 6.7);
    if (east) K.holed('stile', cut, L, -1, H, 0.02, hs.filter((h) => h[0] > cut), 3);
    for (const h of hs) {
      K.reveal('spale', h, 0, 0.18, 6);
      K.pane('glass', h[0], h[1], h[2], h[3], -0.18, h[0] * 5 + h[2] * 3, 0.7);
      K.box('black', (h[0] + h[1]) / 2 - 0.025, (h[0] + h[1]) / 2 + 0.025, h[2], h[3], -0.18, -0.12);
      if (hash(h[0] * 9 + h[2]) < 0.35) K.quad('glass', [h[0] + 0.05, h[2] + 0.05, 0.28], [h[1] - 0.05, h[2] + 0.05, 0.28], [h[1] - 0.05, h[3] - 0.05, -0.05], [h[0] + 0.05, h[3] - 0.05, -0.05], [[0, 0], [0.25, 0], [0.25, 0.25], [0, 0.25]], 0.6);
    }
    yield;
    K.box('spale', 0, L, H, H + 1.0, -0.25, 0.02, 6);
    if (east) {
      // the fire stair on its near edge: a landing each storey, flights between with solid parapets
      K.frame(w.x, w.z, w.ux, w.uz, pad);
      const a = -3.35, W = 3.4;
      for (let f = 1; f < n; f++) {
        const y = f * F, up = f & 1;
        K.box('spale', a - 0.1, a + W, y - 0.16, y, -2.7, 0.1, 6, 0.9, '');
        for (const [z0, z1, s] of [[-1.3, -0.02, 1], [-2.6, -1.4, -1]] as const) {
          const [ya, yb] = s > 0 ? [y - F, y - F / 2] : [y - F / 2, y], [xa, xb] = (s > 0) === !!up ? [a + 0.5, a + W - 0.5] : [a + W - 0.5, a + 0.5], [l, r, yl, yr] = xa < xb ? [xa, xb, ya, yb] : [xb, xa, yb, ya];
          K.quad('spale', [l, yl, z1], [r, yr, z1], [r, yr, z0], [l, yl, z0], undefined, 0.8);
          if (s > 0) {
            // its parapet, the zigzag one sees from the street
            K.quad('spale', [l, yl - 0.2, 0.06], [r, yr - 0.2, 0.06], [r, yr + 1.0, 0.06], [l, yl + 1.0, 0.06], [[0, 0], [0.4, 0], [0.4, 0.2], [0, 0.2]]);
            K.quad('spale', [r, yr - 0.2, -0.04], [l, yl - 0.2, -0.04], [l, yl + 1.0, -0.04], [r, yr + 1.0, -0.04], [[0, 0], [0.4, 0], [0.4, 0.2], [0, 0.2]], 0.7);
          }
        }
        if (f % 4 === 3) yield;
      }
      K.box('spale', a - 0.1, a + 0.12, 0, H, -2.7, -2.4, 6);
      K.box('spale', a - 0.1, a + 0.12, 0, H, -0.14, 0.1, 6);
    }
  }
  roofOf(K, 'concrete', PALE, H, pad);
  K.frame(4485, -702, 0.3, -0.954, pad);
  K.box('spale', -6, 4, H - 0.1, H + 4.6, -5, 4, 6);
  yield;
}

function* stripe(K: Kit): Generator<void> {
  const pad = padOf(STRIPE.flat()), H = 43.5, F = 3.35, n = 13;
  for (const w of wallsOf(STRIPE)) {
    K.frame(w.x, w.z, w.ux, w.uz, pad);
    const L = w.L;
    K.face('sstripe', 0, L, -1, H, 0, 6, F * 2);
    if (L > 6) for (let f = 1; f < n; f++) for (const s of [0.42, 0.5]) {
      // units of the air conditioning on the wall between the windows
      const x = L * s + 0.2, y = f * F + 0.3;
      if (hash(f * 7 + s * 50 + L) < 0.85) (K.box('swhite', x, x + 0.8, y, y + 0.62, 0.05, 0.4, 1, 0.95), K.box('black', x + 0.1, x + 0.55, y + 0.08, y + 0.54, 0.4, 0.41, 1, 1.6));
    }
    K.box('swhite', 0, L, H, H + 0.9, -0.25, 0.05, 2);
    yield;
  }
  roofOf(K, 'concrete', STRIPE, H, pad);
  K.frame(4417, -674, 0.4, -0.916, pad);
  K.box('sband', -7, 3, H - 0.1, H + 3.2, -4, 3, 2);
  yield;
}

const FONT = '"Pretendard", "Noto Sans KR", sans-serif';
type D = [number, number, (g: CanvasRenderingContext2D, w: number, h: number) => void];
const plain = (c: string, seed: number, n = 1500): D => [128, 128, (g, w, h) => ((g.fillStyle = c), g.fillRect(0, 0, w, h), grain(g, w, h, n, 0.6, rand(seed), 4))];
/** A row of panes: `c` from top to bottom colour, frame `fr`. */
const panes = (a: number[], b: number[], n: number, fr: string, seed: number): D => [512, 256, (g, w, h) => {
  const r = rand(seed);
  for (let i = 0; i < n; i++) {
    const k = 0.82 + r() * 0.34, f = g.createLinearGradient(0, 0, 30, h);
    f.addColorStop(0, `rgb(${a.map((v) => v * k).join()})`);
    f.addColorStop(1, `rgb(${b.map((v) => v * k).join()})`);
    g.fillStyle = f;
    g.fillRect((i * w) / n, 0, w / n, h);
    if (r() < 0.45) ((g.fillStyle = 'rgba(226,230,222,0.2)'), g.fillRect((i * w) / n + 4, 0, w / n - 8, h * (0.15 + r() * 0.5)));
    for (let q = 0; q < 3; q++) ((g.fillStyle = `rgba(250,246,226,${r() * 0.3})`), g.fillRect((i * w) / n + r() * 60, h * r() * 0.4, 20, 5));
    g.fillStyle = fr;
    g.fillRect((i * w) / n - 3, 0, 6, h);
  }
}];

export function pictures(M: PlaceMats) {
  common(M);
  M.add({
    swhite: plain('#c4c4bf', 101),
    sband: plain('#6f8a7c', 102),
    irender2: plain('#8f8b83', 103, 3000),
    sstone: [512, 512, (g, w, h) => slabs(g, w, h, 4, 2, '#8e8f8e', '#646564', 0.05, 104, 0.5, 2, 20000)],
    sgreen: panes([112, 142, 134], [62, 88, 84], 4, '#dfe3df', 105),
    sdark: panes([40, 46, 54], [22, 26, 32], 5, '#101214', 106),
    spale: [512, 512, (g, w, h) => {
      g.fillStyle = '#9c9d98';
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 30000, 0.6, rand(107), 30);
      g.fillStyle = 'rgba(82,84,80,0.6)';
      for (let j = 0; j < 4; j++) g.fillRect(0, (j * h) / 4, w, 2);
      for (let i = 0; i < 3; i++) g.fillRect((i * w) / 3, 0, 2, h);
      // rain under the joints
      const r = rand(108);
      for (let i = 0; i < 60; i++) ((g.fillStyle = `rgba(70,68,60,${r() * 0.09})`), g.fillRect(r() * w, Math.floor(r() * 4) * (h / 4), 2 + r() * 7, 30 + r() * 90));
    }],
    stile: [256, 256, (g, w, h) => slabs(g, w, h, 6, 3, '#aeb4b6', '#868c8e', 0.05, 109, 0, 2, 4000)],
    sstripe: [512, 512, (g, w, h) => {
      g.fillStyle = '#b4b5b2';
      g.fillRect(0, 0, w, h);
      grain(g, w, h, 14000, 0.6, rand(110), 10);
      const r = rand(111);
      for (let f = 0; f < 2; f++) {
        const y = (f * h) / 2;
        g.fillStyle = '#7c8a99';
        for (const q of [0.0, 0.12, 0.24, 0.8, 0.92]) g.fillRect(0, y + (q * h) / 2, w, 7);
        for (let i = 0; i < 4; i++) {
          g.fillStyle = r() < 0.5 ? '#36414c' : '#4c5963';
          g.fillRect((i + 0.18) * (w / 4), y + h * 0.17, w * 0.16, h * 0.2);
          g.strokeStyle = '#d4d5d2';
          g.lineWidth = 4;
          g.strokeRect((i + 0.18) * (w / 4), y + h * 0.17, w * 0.16, h * 0.2);
        }
      }
    }],
    slet: [384, 256, (g, w, h) => {
      g.fillStyle = '#2c5f9c';
      g.fillRect(0, 0, w, h);
      g.textAlign = 'center';
      g.fillStyle = '#eceae2';
      g.font = `800 86px ${FONT}`;
      g.fillText('임대문의', w / 2, 110);
      g.font = `700 40px ${FONT}`;
      g.fillText('2층 · 3층 전체', w / 2, 176);
      g.font = `600 30px ${FONT}`;
      g.fillText('1층 관리실로 오세요', w / 2, 226);
    }],
    sshop: [512, 72, (g, w, h) => {
      g.fillStyle = '#d9d6ca';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b2a28';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 48px ${FONT}`;
      g.fillText('칼국수 손만두', w / 2, h / 2 + 2);
    }],
    scut: [256, 72, (g, w, h) => {
      g.fillStyle = '#6f8a7c';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#2d4238';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 46px ${FONT}`;
      g.fillText('초록빌딩', w / 2, h / 2 + 2);
    }],
    sname: [512, 120, (g, w, h) => {
      const r = rand(112);
      g.fillStyle = '#8e8f8e';
      g.fillRect(0, 0, w, h);
      void r;
      g.fillStyle = '#e8e6e0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `600 74px ${FONT}`;
      g.fillText('돌담 화랑', w / 2, h / 2 + 3);
    }],
  }, {
    swhite: { pict: 'swhite', rough: 0.6, snow: true },
    sband: { pict: 'sband', rough: 0.6, snow: true },
    irender2: { pict: 'irender2', snow: true },
    sstone: { pict: 'sstone' },
    sgreen: { pict: 'sgreen', rough: 0.1, metal: 0.2, env: 1.1, lit: 0.8 },
    sdark: { pict: 'sdark', rough: 0.08, metal: 0.3, env: 1.1, lit: 0.9 },
    sglass: { pict: 'sdark', color: 0xffffff, rough: 0.08, metal: 0.2, env: 1.2 },
    spale: { pict: 'spale' },
    stile: { pict: 'stile', rough: 0.35, env: 0.8 },
    sstripe: { pict: 'sstripe' },
    slet: { pict: 'slet', lit: 0.4 },
    sshop: { pict: 'sshop', lit: 1.4 },
    scut: { pict: 'scut' },
    sname: { pict: 'sname', lit: 0.5 },
  });
}

export const PLACES: Place[] = [
  {
    id: 'sejong80', x: 4465, z: -680, show: 700,
    *build(K, M) {
      pictures(M);
      yield* let_(K);
      yield* stone(K);
      yield* pale(K);
      yield* stripe(K);
    },
  },
];
