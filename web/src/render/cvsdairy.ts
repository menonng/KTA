// The open chilled case (오픈 쇼케이스) of a convenience store stocked as photographs of Seoul
// stores show it (news and Commons photographs, viewed only): from the top shelf down, litre
// cartons of milk and flavoured milk with gable tops; the squat jars of banana-flavoured milk and
// their strawberry and melon cousins beside drinking yoghurt; small cartons, juice packs and
// little yoghurt bottles; then PET bottles of juice, water and sports drinks at the bottom. Each
// product is a few quads (a gable carton: front, roof slope, fin, top; a round bottle: three
// facets in two or three bands and a cap), grouped in facings of two to five, a price-tag rail
// under each shelf and a light strip under the canopy and each shelf's lip.
//
// Every pack is drawn on one canvas atlas with invented names (docs/brand-bible.md 2, food and
// drink), in the same material kind as the rest of the store's goods (map and emissive map, no
// program of its own). Built with the store (near the player only).
import * as THREE from 'three';
import type { CvsCtx } from './cvsstore';

const W = 1024, H = 512;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

/** Product kinds: what shape, its size (m) and which label cell. */
type Shape = 'gable' | 'jar' | 'bottle' | 'pet' | 'brick';
interface Kind {
  shape: Shape;
  /** width, height (body without cap/roof), depth */
  w: number;
  h: number;
  d: number;
  /** label cell: row A (0-7, 128 x 256), row B (8-23, 64 x 128) */
  label: number;
  /** cap cell (row C, 0-15) */
  cap: number;
}

// label cells 0-7: litre cartons; 8-11 jars; 12-23 bottles
const K: Record<string, Kind> = {
  milkA: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 0, cap: 0 },
  milkB: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 1, cap: 0 },
  lowfat: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 2, cap: 0 },
  berry: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 3, cap: 0 },
  choco: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 4, cap: 0 },
  coffee: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 5, cap: 0 },
  ojCarton: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 6, cap: 0 },
  soy: { shape: 'gable', w: 0.072, h: 0.19, d: 0.072, label: 7, cap: 0 },
  smallMilk: { shape: 'gable', w: 0.055, h: 0.095, d: 0.055, label: 0, cap: 0 },
  smallChoco: { shape: 'gable', w: 0.055, h: 0.095, d: 0.055, label: 4, cap: 0 },
  smallBerry: { shape: 'gable', w: 0.055, h: 0.095, d: 0.055, label: 3, cap: 0 },
  pack: { shape: 'brick', w: 0.062, h: 0.11, d: 0.04, label: 6, cap: 0 },
  packSoy: { shape: 'brick', w: 0.062, h: 0.11, d: 0.04, label: 7, cap: 0 },
  jarBanana: { shape: 'jar', w: 0.068, h: 0.112, d: 0.068, label: 8, cap: 1 },
  jarBerry: { shape: 'jar', w: 0.068, h: 0.112, d: 0.068, label: 9, cap: 1 },
  jarMelon: { shape: 'jar', w: 0.068, h: 0.112, d: 0.068, label: 10, cap: 1 },
  jarCoffee: { shape: 'jar', w: 0.068, h: 0.112, d: 0.068, label: 11, cap: 1 },
  yakult: { shape: 'bottle', w: 0.036, h: 0.085, d: 0.036, label: 12, cap: 6 },
  yakultPink: { shape: 'bottle', w: 0.036, h: 0.085, d: 0.036, label: 13, cap: 10 },
  yogBlue: { shape: 'bottle', w: 0.05, h: 0.13, d: 0.05, label: 14, cap: 4 },
  yogPurple: { shape: 'bottle', w: 0.05, h: 0.13, d: 0.05, label: 15, cap: 9 },
  yogGreen: { shape: 'bottle', w: 0.05, h: 0.13, d: 0.05, label: 16, cap: 3 },
  petOrange: { shape: 'pet', w: 0.066, h: 0.2, d: 0.066, label: 17, cap: 6 },
  petApple: { shape: 'pet', w: 0.066, h: 0.2, d: 0.066, label: 18, cap: 3 },
  petGrape: { shape: 'pet', w: 0.066, h: 0.2, d: 0.066, label: 19, cap: 9 },
  water: { shape: 'pet', w: 0.064, h: 0.19, d: 0.064, label: 20, cap: 4 },
  ion: { shape: 'pet', w: 0.066, h: 0.2, d: 0.066, label: 21, cap: 4 },
  flavour: { shape: 'pet', w: 0.064, h: 0.2, d: 0.064, label: 22, cap: 5 },
  barley: { shape: 'pet', w: 0.066, h: 0.2, d: 0.066, label: 23, cap: 7 },
};

/** Shelves from the bottom up: what stands on each (picked in facings). */
const SHELVES: { y: number; kinds: string[] }[] = [
  { y: 0.62, kinds: ['petOrange', 'petApple', 'petGrape', 'water', 'water', 'ion', 'flavour', 'barley'] },
  { y: 0.9, kinds: ['yakult', 'yakultPink', 'yogBlue', 'yogPurple', 'yogGreen', 'yogBlue'] },
  { y: 1.13, kinds: ['smallMilk', 'smallChoco', 'smallBerry', 'pack', 'packSoy', 'pack'] },
  { y: 1.37, kinds: ['jarBanana', 'jarBanana', 'jarBerry', 'jarMelon', 'jarCoffee', 'yogBlue', 'yogPurple'] },
  { y: 1.61, kinds: ['milkA', 'milkA', 'milkB', 'lowfat', 'berry', 'choco', 'coffee', 'ojCarton', 'soy'] },
];

let MAT: THREE.MeshStandardMaterial | null = null;

function drawAtlas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const g = cv.getContext('2d')!;
  const txt = (s: string, x: number, y: number, size: number, col: string, w = 0, weight = 800) => {
    g.fillStyle = col;
    g.font = `${weight} ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (w) g.fillText(s, x, y, w);
    else g.fillText(s, x, y);
  };
  // ---- row A: litre cartons, 128 x 256 (the lower 200 px the body, the top 56 px the roof slope)
  const cartons: [string, string, string, string, string][] = [
    // body, band, text, name, small print
    ['#f6f7f4', '#1f4f9e', '#1f4f9e', '구름목장', '우유 1000mL'],
    ['#f5f6f0', '#2c7a3c', '#2c7a3c', '푸른들', '목장우유 900mL'],
    ['#eef4fa', '#62a6dc', '#2f6fb0', '가벼운', '저지방우유'],
    ['#fde3ea', '#e0507a', '#c22a58', '딸기', '딸기우유'],
    ['#6a3e24', '#3a2112', '#f3dcc0', '초코몽몽', '초코우유'],
    ['#e9d6b8', '#8a5a2c', '#5a3818', '커피포유', '커피우유'],
    ['#ffb12a', '#e2711a', '#ffffff', '과즙가득', '오렌지 100%'],
    ['#efe6d2', '#3a3328', '#3a3328', '검은콩', '두유 950mL'],
  ];
  cartons.forEach(([body, band, ink, name, small], i) => {
    const x = i * 128;
    g.fillStyle = body;
    g.fillRect(x, 0, 128, 256);
    // roof slope (top 56): a lighter wash and the spout's crease
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fillRect(x, 0, 128, 56);
    g.fillStyle = band;
    g.fillRect(x, 50, 128, 10);
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    g.beginPath();
    g.moveTo(x + 64, 6);
    g.lineTo(x + 64, 50);
    g.stroke();
    // body: band, name, picture, small print
    g.fillStyle = band;
    g.fillRect(x, 72, 128, 30);
    txt(name, x + 64, 87, 22, body === '#6a3e24' ? '#f3dcc0' : '#ffffff', 118);
    txt(small, x + 64, 128, 17, ink, 118, 700);
    // a simple picture: a hill and a glass (milk), fruit (juice), beans (soy)
    if (i === 6) {
      g.fillStyle = '#ff8a00';
      g.beginPath();
      g.arc(x + 64, 180, 30, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2f8a3a';
      g.fillRect(x + 60, 146, 10, 8);
    } else if (i === 7) {
      g.fillStyle = '#1c1a18';
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        g.ellipse(x + 30 + (k % 4) * 22, 168 + Math.floor(k / 4) * 22, 9, 7, 0.4, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      g.fillStyle = band;
      g.globalAlpha = 0.35;
      g.beginPath();
      g.moveTo(x, 230);
      g.quadraticCurveTo(x + 50, 150, x + 128, 200);
      g.lineTo(x + 128, 256);
      g.lineTo(x, 256);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = '#ffffff';
      g.fillRect(x + 44, 156, 40, 60);
      g.strokeStyle = ink;
      g.lineWidth = 2;
      g.strokeRect(x + 44, 156, 40, 60);
    }
    // expiry print and the price sticker's shadow
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x + 8, 240, 50, 6);
  });
  // ---- row B: 16 labels of 64 x 128 (wrapped round the bottles)
  const yB = 256;
  const lab = (k: number, f: (x: number, y: number) => void) => f(k * 64, yB);
  // jars: the translucent body, the drink's colour showing, the brand on the belly
  const jars: [string, string, string][] = [
    ['#f7e27a', '#e4b51c', '바나나'],
    ['#f9b9c8', '#e2628a', '딸기'],
    ['#cdeaa2', '#7fb84a', '메론'],
    ['#d8b48a', '#8a5a2c', '커피'],
  ];
  jars.forEach(([body, deep, name], i) => lab(i, (x, y) => {
    const gr = g.createLinearGradient(x, 0, x + 64, 0);
    gr.addColorStop(0, deep);
    gr.addColorStop(0.35, body);
    gr.addColorStop(0.65, body);
    gr.addColorStop(1, deep);
    g.fillStyle = gr;
    g.fillRect(x, y, 64, 128);
    // moulded ribs on the shoulder
    g.fillStyle = 'rgba(255,255,255,0.35)';
    for (let k = 0; k < 6; k++) g.fillRect(x + 4 + k * 10, y + 2, 3, 26);
    // label oval
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.ellipse(x + 32, y + 80, 27, 26, 0, 0, Math.PI * 2);
    g.fill();
    txt('빙글레', x + 32, y + 66, 11, '#1d6a3a', 50);
    txt(name, x + 32, y + 84, 15, deep, 52);
    txt('맛우유', x + 32, y + 99, 11, '#5a4a32', 50, 700);
  }));
  // bottles: 4-5 small yoghurt, 6-8 drinking yoghurt, 9-15 PET
  const bottles: [string, string, string, string][] = [
    ['#f4f1e8', '#e8432a', '하이쿠르트', ''],
    ['#f7eef0', '#e07a9a', '꼬마', '요구르트'],
    ['#f7f8fa', '#2a62b8', '장건강', '요거트'],
    ['#f7f6fa', '#7a4aa8', '장건강', '블루베리'],
    ['#f6f8f2', '#4a9a3a', '장건강', '알로에'],
    ['#ffb22e', '#e26a0a', '과즙가득', '오렌지'],
    ['#d8ec9a', '#4f8a2a', '사과농장', '사과'],
    ['#b48ad0', '#5a2a7a', '포도농장', '포도'],
    ['#dff0fa', '#2a7ac8', '삼다물', '2L·500mL'],
    ['#e6f0fa', '#1f5fb8', '포칼스웨트', '이온음료'],
    ['#f2f4ee', '#a8c43a', '2%모자랄때', '복숭아'],
    ['#c98c4a', '#6a3a14', '구수한', '보리차'],
  ];
  bottles.forEach(([body, ink, a, b], j) => lab(4 + j, (x, y) => {
    g.fillStyle = body;
    g.fillRect(x, y, 64, 128);
    const pet = j >= 5;
    if (pet) {
      // clear plastic over the drink: a highlight down one side, the label band in the middle
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.fillRect(x + 10, y, 6, 128);
      g.fillStyle = '#ffffff';
      g.fillRect(x, y + 50, 64, 50);
      g.fillStyle = ink;
      g.fillRect(x, y + 50, 64, 8);
      g.fillRect(x, y + 94, 64, 6);
      txt(a, x + 32, y + 70, 12, ink, 60);
      txt(b, x + 32, y + 86, 11, '#333', 60, 700);
    } else {
      g.fillStyle = ink;
      g.fillRect(x, y + 34, 64, 54);
      if (b) {
        txt(a, x + 32, y + 52, 12, '#fff', 60);
        txt(b, x + 32, y + 70, 11, '#fff', 60, 700);
      } else txt(a, x + 32, y + 61, 11, '#fff', 60);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x, y + 100, 64, 3);
    }
  }));
  // ---- row C: caps and tops, 16 cells of 64 x 64
  const yC = 384;
  const caps = ['#f6f7f4', '#f2f2ea', '#d8301e', '#2f8a3a', '#2a62b8', '#f4f4f0', '#ef7a12', '#e8c21c', '#202224', '#6a3a9a', '#e9789a'];
  caps.forEach((c, i) => {
    const x = i * 64;
    g.fillStyle = c;
    g.fillRect(x, yC, 64, 64);
    if (i === 1) {
      // the jars' foil lid: white with a green ring
      g.strokeStyle = '#2f8a3a';
      g.lineWidth = 6;
      g.strokeRect(x + 6, yC + 6, 52, 52);
    } else if (i >= 2) {
      // ribbed cap: vertical grooves
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let k = 0; k < 64; k += 6) g.fillRect(x + k, yC, 2, 64);
    }
  });
  // ---- row D: a white light cell (x 0-63) and the shelves' strip of price tags (x 64-1023)
  const yD = 448;
  // (a cool white a little under full: the strips seen from below are lit, not blinding)
  g.fillStyle = '#d9e1e6';
  g.fillRect(0, yD, 64, 64);
  g.fillStyle = '#f3f3f0';
  g.fillRect(64, yD, W - 64, 64);
  let seed = 77;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = 70; x < W - 60; x += 58 + Math.floor(r() * 30)) {
    const sale = r() < 0.25;
    g.fillStyle = sale ? '#e23a2a' : r() < 0.5 ? '#ffe04a' : '#ffffff';
    g.fillRect(x, yD + 8, 52, 46);
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.strokeRect(x, yD + 8, 52, 46);
    const price = [1200, 1500, 1700, 1800, 2100, 2400, 2800, 3200][Math.floor(r() * 8)];
    txt(price.toLocaleString('ko-KR'), x + 26, yD + 34, 15, sale ? '#fff' : '#1d1d1f', 48);
    if (sale) txt('1+1', x + 26, yD + 17, 10, '#fff', 40);
    else {
      g.fillStyle = '#555';
      g.fillRect(x + 6, yD + 14, 40, 3);
    }
  }
  return cv;
}

function material() {
  if (MAT) return MAT;
  const t = new THREE.CanvasTexture(drawAtlas());
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  // (the store's lit goods: map and emissive map, double-sided; the same program)
  MAT = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(0.8, 0.8, 0.8), roughness: 0.6, side: THREE.DoubleSide });
  MAT.userData.keep = true;
  return MAT;
}

/** uv rectangle (u0, v0, u1, v1; v up) of a pixel rectangle of the atlas. */
const px = (x0: number, y0: number, x1: number, y1: number): [number, number, number, number] => [x0 / W, 1 - y1 / H, x1 / W, 1 - y0 / H];
const labelUV = (k: number, part: 'body' | 'roof' = 'body') => (k < 8 ? (part === 'roof' ? px(k * 128 + 2, 2, k * 128 + 126, 56) : px(k * 128 + 1, 60, k * 128 + 127, 255)) : px((k - 8) * 64 + 1, 257, (k - 8) * 64 + 63, 383));
const capUV = (k: number) => px(k * 64 + 2, 386, k * 64 + 62, 446);
const LIGHT = px(8, 456, 56, 504);
/** A metre of the price-tag strip (tags 5-6 cm wide, as on real shelf rails), from offset o. */
const TAGS = (o: number) => px(64 + o, 450, 64 + o + 600, 510);

/**
 * The open chilled case against the side wall at u = e·hw (its front facing -e), from v0 to v1:
 * base, canopy with its light, the end panels, stepped shelves and the goods.
 */
export function dairyCase(c: CvsCtx, e: number, v0: number, v1: number) {
  const { M, hw, R } = c;
  const P = material();
  const len = v1 - v0, v = (v0 + v1) / 2, uw = e * hw, n = e < 0 ? '+u' : '-u';
  const depth = 0.74;
  c.box(M.white, uw - (e * depth) / 2, v, 0.3, depth, 0.6, len); // base with the grille
  c.face(M.dark, n, uw - e * (depth + 0.002), v, len - 0.06, 0.06, 0.24);
  c.box(M.fascia, uw - e * 0.24, v, 2.05, 0.48, 0.3, len); // canopy
  // the canopy's light tube, seen from below and in front
  c.quad(P, [uw - e * 0.46, 1.895, v - len / 2 + 0.06], [uw - e * 0.46, 1.895, v + len / 2 - 0.06], [uw - e * 0.4, 1.895, v + len / 2 - 0.06], [uw - e * 0.4, 1.895, v - len / 2 + 0.06], [LIGHT[0], LIGHT[1]], [LIGHT[2], LIGHT[1]], [LIGHT[2], LIGHT[3]], [LIGHT[0], LIGHT[3]]);
  for (const vv of [v0, v1]) c.box(M.white, uw - (e * depth) / 2, vv, 1.1, depth, 2.2, 0.03);
  c.box(M.white, uw - e * 0.03, v, 1.1, 0.06, 2.2, len); // back panel
  // the night curtain's roll under the canopy
  c.box(M.dark, uw - e * 0.47, v, 1.9, 0.05, 0.05, len - 0.04);

  // Facing direction along v: the viewer's right is +e·v (see the store's face()).
  const rs = e;
  const q = (a: number[], b: number[], cc: number[], d: number[], uv: [number, number, number, number]) => c.quad(P, a, b, cc, d, [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
  SHELVES.forEach((sh, i) => {
    const dep = 0.64 - i * 0.07;
    const uf = uw - e * dep; // shelf front edge
    c.box(M.steel, uw - (e * dep) / 2, v, sh.y - 0.012, dep, 0.024, len - 0.06);
    // the price-tag rail on the lip, a light strip under it
    for (let a0 = -len / 2; a0 < len / 2 - 0.01; a0 += 0.6) {
      const a1 = Math.min(len / 2, a0 + 0.6), f = (a1 - a0) / 0.6;
      const tg = TAGS(Math.floor(R() * 60) * 4);
      const uv: [number, number, number, number] = [tg[0], tg[1], tg[0] + (tg[2] - tg[0]) * f, tg[3]];
      q([uf - e * 0.004, sh.y - 0.05, v + rs * a0], [uf - e * 0.004, sh.y - 0.05, v + rs * a1], [uf - e * 0.004, sh.y - 0.002, v + rs * a1], [uf - e * 0.004, sh.y - 0.002, v + rs * a0], uv);
    }
    if (i > 0) q([uf + e * 0.02, sh.y - 0.026, v - len / 2 + 0.04], [uf + e * 0.02, sh.y - 0.026, v + len / 2 - 0.04], [uf + e * 0.06, sh.y - 0.026, v + len / 2 - 0.04], [uf + e * 0.06, sh.y - 0.026, v - len / 2 + 0.04], LIGHT);
    // goods, in facings of 2-5, from one end to the other
    let a = -len / 2 + 0.05;
    const end = len / 2 - 0.05;
    while (a < end) {
      const kind = K[sh.kinds[Math.floor(R() * sh.kinds.length)]];
      const nf = 2 + Math.floor(R() * 4);
      for (let f = 0; f < nf && a + kind.w <= end; f++) {
        // a few are missing (sold), a few pulled forward
        if (R() < 0.06) {
          a += kind.w + 0.006;
          continue;
        }
        const fwd = R() < 0.3 ? 0.01 : 0.025;
        product(kind, uf + e * fwd, sh.y, v + rs * (a + kind.w / 2), dep - fwd - 0.03);
        a += kind.w + 0.006;
      }
      a += 0.012;
    }
  });
  c.solid(uw - (e * depth) / 2, v, depth, len, 2.2);

  /**
   * One product, its front at u = uf, standing on y, its middle at v = pv along the shelf; the
   * row behind it (`back` m deep) is the same product, shown by its tops.
   */
  function product(k: Kind, uf: number, y: number, pv: number, back: number) {
    const L = labelUV(k.label);
    const hw2 = k.w / 2;
    // corner at depth dd, height yy, along aa (viewer's right +)
    const p = (dd: number, yy: number, aa: number) => [uf + e * dd, yy, pv + rs * aa];
    if (k.shape === 'gable' || k.shape === 'brick') {
      const h = k.h;
      q(p(0, y, -hw2), p(0, y, hw2), p(0, y + h, hw2), p(0, y + h, -hw2), L);
      // the row behind: its tops as one strip
      const rows = Math.max(1, Math.floor(back / (k.d + 0.004)));
      if (k.shape === 'brick') {
        // the tops of the row: the pack's own colour, one per pack (not one long lid)
        const T = labelUV(k.label, 'roof');
        for (let r = 0; r < Math.min(rows, 4); r++) q(p(r * (k.d + 0.003), y + h, -hw2), p(r * (k.d + 0.003), y + h, hw2), p(r * (k.d + 0.003) + k.d, y + h, hw2), p(r * (k.d + 0.003) + k.d, y + h, -hw2), T);
        return;
      }
      const roof = k.w * 0.42, fin = 0.014;
      const Rf = labelUV(k.label, 'roof');
      for (let r = 0; r < Math.min(rows, 3); r++) {
        const d0 = r * (k.d + 0.004);
        // front slope up to the ridge (across the width), the fin on the ridge
        q(p(d0, y + h, -hw2), p(d0, y + h, hw2), p(d0 + k.d / 2, y + h + roof, hw2), p(d0 + k.d / 2, y + h + roof, -hw2), Rf);
        q(p(d0 + k.d / 2, y + h + roof, -hw2), p(d0 + k.d / 2, y + h + roof, hw2), p(d0 + k.d / 2, y + h + roof + fin, hw2), p(d0 + k.d / 2, y + h + roof + fin, -hw2), capUV(0));
        // the gable end seen beside a gap
        if (r === 0) q(p(0, y + h, hw2), p(k.d / 2, y + h + roof, hw2), p(k.d / 2, y + h + roof, hw2), p(k.d, y + h, hw2), Rf);
      }
      return;
    }
    // round: three facets over the front half (angles -90..90 degrees), in bands
    const Rr = k.w / 2;
    const ang = [-Math.PI / 2, -Math.PI / 6, Math.PI / 6, Math.PI / 2];
    const ring = (r: number, yy: number, i: number) => p(Rr - Math.cos(ang[i]) * r, yy, Math.sin(ang[i]) * r);
    const band = (r0: number, y0: number, r1: number, y1: number, uv: [number, number, number, number], v0f: number, v1f: number) => {
      for (let i = 0; i < 3; i++) {
        const ua = uv[0] + ((uv[2] - uv[0]) * i) / 3, ub = uv[0] + ((uv[2] - uv[0]) * (i + 1)) / 3;
        const va = uv[1] + (uv[3] - uv[1]) * v0f, vb = uv[1] + (uv[3] - uv[1]) * v1f;
        c.quad(P, ring(r0, y0, i), ring(r0, y0, i + 1), ring(r1, y1, i + 1), ring(r1, y1, i), [ua, va], [ub, va], [ub, vb], [ua, vb]);
      }
    };
    const h = k.h;
    const C = capUV(k.cap);
    let top: number, rTop: number;
    if (k.shape === 'jar') {
      // squat belly, a waist, the wide mouth with the foil lid
      band(Rr * 0.86, y, Rr, y + h * 0.35, L, 0, 0.35);
      band(Rr, y + h * 0.35, Rr * 0.92, y + h * 0.72, L, 0.35, 0.72);
      band(Rr * 0.92, y + h * 0.72, Rr * 0.62, y + h * 0.95, L, 0.72, 0.95);
      top = y + h * 0.95;
      rTop = Rr * 0.62;
    } else if (k.shape === 'bottle') {
      band(Rr, y, Rr, y + h * 0.62, L, 0, 0.62);
      band(Rr, y + h * 0.62, Rr * 0.7, y + h * 0.85, L, 0.62, 0.85);
      band(Rr * 0.7, y + h * 0.85, Rr * 0.7, y + h, C, 0, 1);
      top = y + h;
      rTop = Rr * 0.7;
    } else {
      // PET: body, shoulder, neck, the cap
      band(Rr * 0.95, y, Rr, y + h * 0.08, L, 0, 0.08);
      band(Rr, y + h * 0.08, Rr, y + h * 0.7, L, 0.08, 0.7);
      band(Rr, y + h * 0.7, Rr * 0.36, y + h * 0.9, L, 0.7, 0.98);
      band(Rr * 0.4, y + h * 0.9, Rr * 0.4, y + h, C, 0, 1);
      top = y + h;
      rTop = Rr * 0.4;
    }
    // the cap or lid seen from above (a square over the round: small enough not to show)
    const t = rTop * 0.9;
    q(p(Rr - t, top, -t), p(Rr - t, top, t), p(Rr + t, top, t), p(Rr + t, top, -t), C);
  }
}
