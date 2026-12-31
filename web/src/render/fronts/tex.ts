// Code-drawn textures of the surveyed shop fronts (render/fronts/): one array texture, a layer per
// material or per wall of goods. RGB albedo (sRGB; the pale ones are tinted per vertex), A the
// roughness, cut out where the picture is empty. Painted a layer at a time after the first frames;
// nothing is downloaded, no photograph is used.
import * as THREE from 'three';

export const F = {
  PLASTER: 0, // rough render, rain streaks (tinted)
  BRICK: 1, // painted brick, 1.6 m (tinted)
  TILE: 2, // 100 x 200 mm tile (tinted)
  STONE: 3, // 600 x 400 mm stone slabs (tinted)
  SHEET: 4, // ribbed steel sheet, ribs upright, 1 m (tinted)
  PLANK: 5, // upright boards (tinted)
  PANEL: 6, // flat composite panel with joints, 2.4 m (tinted)
  CONC: 7, // cast concrete, stained
  ROOF: 8, // roof membrane or old sheet, patched (tinted)
  WINDOW: 9, // window with blinds and a dim room behind
  WINCAFE: 10, // window of a lit upstairs place: lamps, backs of chairs
  CLOTH: 11, // weave (tinted): garments, awnings
  CARDS: 12, // wall of phone cases and films hung on hooks, 2 m
  BEAUTY: 13, // shelves of bottles and tubes, 2 m
  CLOTHES: 14, // garments hung on a wall in two rows, 2 m
  SHOES: 15, // shelves of shoes, 2 m
  PEGS: 16, // socks, hair ties, earrings on pegs, 2 m
  BAGS: 17, // bags and caps on hooks, 2 m
  PLUSH: 18, // soft toys heaped behind glass, 1 m
  FOOD: 19, // trays of food from above, 1 m
  PAPERS: 20, // flat listings on glass (cut out), 1.5 x 1 m
  MENU: 21, // menu pictures with prices, 2 x 1 m
  CHECK: 22, // chequered floor tiles (tinted light)
  FLOOR: 23, // wood floor
  CEIL: 24, // ceiling boards with a light panel, 1.2 m
  ACFRONT: 25, // outdoor unit
  SHUTTER: 26, // roller shutter
  DRINKS: 27, // cooler of bottles, 1 m
  FLOWERS: 28, // bunches of flowers (cut out), 1 m
  GRANITE: 29, // granite
  BOXES: 30, // small boxed goods from the front, 1 m
  CURTAIN: 31, // pleats (tinted)
  BOOKS: 32, // book shelves, 2 m
  LIT: 33, // diffuser, plain (tinted)
  STRIPS: 34, // photo-booth strips and sample pictures, 1 m
  FORTUNE: 35, // stacked fortune-teller boards, 1 x 2 m
  METAL: 36, // coated steel (tinted)
  COOLHAIR: 37, // salon / clinic frosted glass band
  WINLIT: 38, // an upstairs room with its lamps on behind the glass, 5.2 m
  POSTER: 39, // sixteen posters, 8 x 2
  NOTICE: 40, // sixty-four notices and price cards, 8 x 8
  SCRAWL: 41, // paint on a wall (cut out)
  TIMBER: 42, // varnished wood, grain along u, 1.4 m (tinted)
  CHALK: 43, // a blackboard of drinks and prices, 1.6 x 1 m
  WORDS: 44, // thirty-two words for glass (cut out), 2 x 16
  WASHERS: 45, // washing machines two high, 2 x 2 m
  CVSGOODS: 46, // shelves packed with packets, 2 m
  MIRRORS: 47, // salon mirrors with their lamps, 1.3 m a bay
  LINEN: 48, // folded clothes and boxes on shelves, 2 m
  BANNERS: 49, // eight printed cloths, one over the other, the whole width
  COUNT: 50,
} as const;

/** Metres of one repeat, for faces mapped in metres. */
export const SCALE: Record<number, number> = {
  [F.PLASTER]: 3, [F.BRICK]: 1.6, [F.TILE]: 1.6, [F.STONE]: 2.4, [F.SHEET]: 1, [F.PLANK]: 1.2, [F.PANEL]: 2.4, [F.CONC]: 3, [F.ROOF]: 3,
  [F.CLOTH]: 0.6, [F.CHECK]: 1.2, [F.FLOOR]: 2, [F.CEIL]: 1.2, [F.SHUTTER]: 1.2, [F.GRANITE]: 1, [F.CURTAIN]: 1, [F.METAL]: 1, [F.LIT]: 1,
  [F.CARDS]: 2, [F.BEAUTY]: 2, [F.CLOTHES]: 2, [F.SHOES]: 2, [F.PEGS]: 2, [F.BAGS]: 2, [F.BOOKS]: 2, [F.PLUSH]: 1, [F.FOOD]: 1, [F.BOXES]: 1, [F.DRINKS]: 1,
  [F.STRIPS]: 1, [F.TIMBER]: 1.4, [F.WASHERS]: 2, [F.CVSGOODS]: 2, [F.MIRRORS]: 2.6, [F.LINEN]: 2,
};

type G = CanvasRenderingContext2D;
const U = 512;
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}
type R = () => number;
export const FONT = 'Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif';
const pick = <T,>(r: R, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
const fill = (g: G, c: string, x = 0, y = 0, w = U, h = U) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const hsl = (h: number, s: number, l: number) => `hsl(${h},${s}%,${l}%)`;
function round(g: G, x: number, y: number, w: number, h: number, q: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, q);
  g.fill();
}
function txt(g: G, s: string, x: number, y: number, px: number, c: string, bold = true, align: CanvasTextAlign = 'center', maxW?: number) {
  g.fillStyle = c;
  g.font = `${bold ? 'bold ' : ''}${px}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y, maxW);
}
function noise(g: G, r: R, n: number, a: number, max = 3) {
  for (let i = 0; i < n; i++) {
    const v = (r() - 0.5) * 2 * a;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(20,16,10,${-v})`;
    g.fillRect(r() * U, r() * U, 1 + r() * max, 1 + r() * max);
  }
}
function stains(g: G, r: R, n: number, a: number, col = '70,62,50') {
  for (let i = 0; i < n; i++) {
    const x = r() * U, y = r() * U, q = 20 + r() * 80;
    for (const dx of [-U, 0, U]) {
      const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, q);
      gr.addColorStop(0, `rgba(${col},${a * r()})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = gr;
      g.fillRect(x + dx - q, y - q, 2 * q, 2 * q);
    }
  }
}
function streaks(g: G, r: R, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * U, y = r() * U * 0.6, h = 60 + r() * 300, w = 2 + r() * 12;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, `rgba(60,55,45,${a * r()})`);
    gr.addColorStop(1, 'rgba(60,55,45,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, w, h);
  }
}
/** What hangs behind one bay of an upstairs window: blind, curtain, paper, things on the sill. */
function bay(g: G, r: R, x: number, k: number) {
  const q = (v: number) => Math.min(255, Math.round(v * (0.45 + 0.4 * k)));
  const what = r(), c = pick(r, [[206, 200, 186], [188, 194, 196], [214, 206, 190], [170, 160, 146]]);
  const rgb = (f: number) => `rgb(${q(c[0] * f)},${q(c[1] * f)},${q(c[2] * f)})`;
  if (what < 0.42) {
    const d = 60 + r() * 260;
    for (let y = 0; y < d; y += 9) fill(g, rgb(0.96), x, y, 128, 6), fill(g, rgb(0.72), x, y + 6, 128, 3);
    fill(g, rgb(0.6), x, d, 128, 6);
  } else if (what < 0.68) {
    const w = 26 + r() * 50;
    for (let i = 0; i < w; i += 6) fill(g, rgb(0.72 + 0.28 * Math.abs(Math.sin(i * 0.35 + x))), x + i, 0, 6, U), r() < 2 && fill(g, rgb(0.72 + 0.28 * Math.abs(Math.cos(i * 0.31 + x))), x + 122 - i, 0, 6, U);
  } else if (what < 0.78) fill(g, rgb(0.9), x + 8, 150, 112, 260);
  if (r() < 0.6) for (let i = 0; i < 4; i++) {
    const h = 24 + r() * 60;
    fill(g, `hsl(${pick(r, [28, 110, 205])},${10 + r() * 18}%,${(12 + r() * 20) * (0.7 + 0.5 * k)}%)`, x + 10 + i * 28, U - h, 20 + r() * 8, h);
  }
}
/** Shade under a shelf or a row of hung goods. */
function under(g: G, y: number, h: number, a = 0.5) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, `rgba(0,0,0,${a})`);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, y, U, h);
}
function blocks(g: G, r: R, bw: number, bh: number, gap: string, vary: number, stagger = true) {
  fill(g, gap);
  for (let j = 0; j * bh < U; j++)
    for (let i = -1; i * bw < U; i++) {
      const x = i * bw + (stagger && j & 1 ? bw / 2 : 0), v = 246 - r() * vary;
      g.fillStyle = `rgb(${v},${v - 1},${v - 3})`;
      g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3);
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, 1.5);
      g.fillStyle = 'rgba(0,0,0,0.14)';
      g.fillRect(x + 1.5, (j + 1) * bh - 3, bw - 3, 1.5);
    }
}
const GARMENT = ['#e9e4da', '#d8c5a8', '#b89a78', '#2d3037', '#6e88a8', '#f2f0ec', '#a7a9a2', '#7b5c4a', '#c9a0a4', '#44574a', '#c7ced6', '#8a7fa0'];
/** A garment on a hanger, seen from the front; h its length. */
function garment(g: G, r: R, x: number, y: number, w: number, h: number, c: string) {
  g.strokeStyle = '#8b8f94';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - 12);
  g.lineTo(x, y);
  g.stroke();
  const dress = r() < 0.4, flare = dress ? 0.62 : 0.46;
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x - w * 0.12, y + 2);
  g.lineTo(x - w * 0.5, y + h * 0.1);
  g.lineTo(x - w * 0.62, y + h * 0.42);
  g.lineTo(x - w * 0.42, y + h * 0.44);
  g.lineTo(x - w * 0.38, y + h * 0.25);
  g.lineTo(x - w * flare, y + h);
  g.lineTo(x + w * flare, y + h);
  g.lineTo(x + w * 0.38, y + h * 0.25);
  g.lineTo(x + w * 0.42, y + h * 0.44);
  g.lineTo(x + w * 0.62, y + h * 0.42);
  g.lineTo(x + w * 0.5, y + h * 0.1);
  g.lineTo(x + w * 0.12, y + 2);
  g.quadraticCurveTo(x, y + h * 0.1, x - w * 0.12, y + 2);
  g.fill();
  g.save();
  g.clip();
  for (let i = 0; i < 7; i++) {
    const q = x + (r() - 0.5) * w;
    const gr = g.createLinearGradient(q - 5, 0, q + 7, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(0.5, `rgba(0,0,0,${0.08 + r() * 0.16})`);
    gr.addColorStop(1, 'rgba(255,255,255,0.1)');
    g.fillStyle = gr;
    g.fillRect(q - 5, y + h * 0.2, 12, h);
  }
  if (r() < 0.25) for (let i = 0; i < 40; i++) fill(g, 'rgba(255,255,255,0.5)', x + (r() - 0.5) * w * 1.2, y + r() * h, 4, 4);
  if (r() < 0.2) round(g, x - w * 0.18, y + h * 0.3, w * 0.36, h * 0.18, 4);
  g.restore();
}
function bottle(g: G, r: R, x: number, y: number, w: number, h: number) {
  const c = pick(r, ['#f4efe9', '#f7d9dc', '#dfeadb', '#cfe3ec', '#f5e7c4', '#e9b9c2', '#ffffff', '#c6a07a', '#7fa894', '#c94d55']);
  g.fillStyle = c;
  round(g, x, y - h * 0.8, w, h * 0.8, w * 0.2);
  fill(g, pick(r, ['#ffffff', '#d9c08a', '#303338', c]), x + w * 0.25, y - h, w * 0.5, h * 0.22);
  fill(g, 'rgba(255,255,255,0.5)', x + w * 0.15, y - h * 0.72, w * 0.12, h * 0.6);
  fill(g, 'rgba(40,40,50,0.55)', x + w * 0.3, y - h * 0.5, w * 0.45, 2);
  fill(g, 'rgba(40,40,50,0.35)', x + w * 0.3, y - h * 0.42, w * 0.35, 1.5);
}
function shelves(g: G, back: string, board: string, n: number, put: (y: number, h: number) => void) {
  fill(g, back);
  const h = U / n;
  for (let i = 0; i < n; i++) {
    under(g, i * h, h * 0.35, 0.28);
    put((i + 1) * h - 10, h);
    fill(g, board, 0, (i + 1) * h - 10, U, 10);
    fill(g, 'rgba(255,255,255,0.6)', 0, (i + 1) * h - 10, U, 2);
  }
}

type Painter = (g: G, r: R) => number;
/** Each paints 512 x 512 units and returns the roughness. */
const PAINT: Record<number, Painter> = {
  [F.PLASTER]: (g, r) => {
    fill(g, '#f3f1ec');
    noise(g, r, 5000, 0.06);
    stains(g, r, 14, 0.12);
    streaks(g, r, 22, 0.16);
    g.strokeStyle = 'rgba(60,55,48,0.28)';
    g.lineWidth = 1;
    for (let i = 0; i < 4; i++) {
      let x = r() * U, y = r() * U;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.5) * 30), (y += r() * 26));
      g.stroke();
    }
    return 0.92;
  },
  [F.BRICK]: (g, r) => (blocks(g, r, 512 / 7, 512 / 24, '#cfcbc2', 26), stains(g, r, 8, 0.12), streaks(g, r, 14, 0.14), 0.85),
  [F.TILE]: (g, r) => (blocks(g, r, 64, 32, '#a9a59c', 34, false), streaks(g, r, 16, 0.12), 0.5),
  [F.STONE]: (g, r) => (blocks(g, r, 128, 85.33, '#8d8a84', 26), noise(g, r, 9000, 0.09, 2), streaks(g, r, 14, 0.12), 0.7),
  [F.SHEET]: (g, r) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 64, gr = g.createLinearGradient(x, 0, x + 64, 0);
      gr.addColorStop(0, '#b9b9b9');
      gr.addColorStop(0.12, '#ffffff');
      gr.addColorStop(0.42, '#f1f1f1');
      gr.addColorStop(0.55, '#a4a4a4');
      gr.addColorStop(0.62, '#8f8f8f');
      gr.addColorStop(0.9, '#d2d2d2');
      gr.addColorStop(1, '#b9b9b9');
      fill(g, '#fff', x, 0, 64, U);
      g.fillStyle = gr;
      g.fillRect(x, 0, 64, U);
      for (let k = 0; k < 2; k++) fill(g, 'rgba(60,50,40,0.6)', x + 14, 120 + k * 256, 5, 5);
    }
    stains(g, r, 12, 0.18, '110,74,44');
    streaks(g, r, 20, 0.2);
    return 0.55;
  },
  [F.PLANK]: (g, r) => {
    for (let i = 0; i < 6; i++) {
      const x = (i * U) / 6, v = 250 - r() * 46;
      fill(g, `rgb(${v},${v - 5},${v - 12})`, x, 0, U / 6, U);
      for (let k = 0; k < 24; k++) fill(g, `rgba(70,45,20,${r() * 0.13})`, x + (r() * U) / 6, 0, 1 + r() * 2, U);
      fill(g, 'rgba(0,0,0,0.6)', x, 0, 3, U);
    }
    return 0.75;
  },
  [F.PANEL]: (g, r) => {
    fill(g, '#f6f5f3');
    noise(g, r, 1500, 0.03);
    for (const p of [0, 256]) {
      fill(g, 'rgba(0,0,0,0.45)', p, 0, 3, U);
      fill(g, 'rgba(0,0,0,0.45)', 0, p, U, 3);
    }
    streaks(g, r, 16, 0.12);
    return 0.45;
  },
  [F.CONC]: (g, r) => (fill(g, '#a9a69f'), noise(g, r, 7000, 0.1), stains(g, r, 18, 0.25), streaks(g, r, 18, 0.25), 0.93),
  [F.ROOF]: (g, r) => {
    fill(g, '#ece9e1');
    noise(g, r, 5000, 0.08);
    stains(g, r, 26, 0.32);
    for (let i = 0; i < 5; i++) {
      const v = 200 + r() * 55;
      fill(g, `rgba(${v},${v},${v - 6},0.75)`, r() * U, r() * U, 40 + r() * 120, 30 + r() * 90);
    }
    for (let i = 0; i < 4; i++) fill(g, 'rgba(70,65,58,0.45)', 0, i * 128, U, 3);
    return 0.9;
  },
  [F.WINDOW]: (g, r) => {
    // a room without its lamps on, four bays wide: dark, blinds and curtains drawn to different
    // heights, the sky and the roofs over the way lying soft on the glass
    fill(g, '#1f262b');
    for (let i = 0; i < 4; i++) bay(g, r, i * 128, 0.5);
    const gr = g.createLinearGradient(0, 0, 0, U);
    gr.addColorStop(0, 'rgba(120,146,164,0.46)');
    gr.addColorStop(0.55, 'rgba(104,128,144,0.26)');
    gr.addColorStop(1, 'rgba(120,140,152,0.06)');
    g.save();
    g.filter = 'blur(5px)';
    g.beginPath();
    g.moveTo(-20, -20);
    g.lineTo(U + 20, -20);
    for (let x = U + 20, y = 230; x > -40; ) {
      g.lineTo(x, y);
      x -= 40 + r() * 70;
      g.lineTo(x, y);
      y = 170 + r() * 150;
    }
    g.closePath();
    g.fillStyle = gr;
    g.fill();
    g.restore();
    return 0.12;
  },
  [F.WINLIT]: (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, U);
    gr.addColorStop(0, '#d8c4a0');
    gr.addColorStop(0.3, '#b79f7a');
    gr.addColorStop(1, '#5a4a38');
    g.fillStyle = gr;
    g.fillRect(0, 0, U, U);
    // rows of ceiling lamps running back, furniture out of focus
    g.save();
    g.filter = 'blur(3px)';
    for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) fill(g, '#fffaf0', 256 + (i - 2.5) * (120 - k * 22) - 26 + k * 4, 34 + k * 26, 52 - k * 9, 7 - k);
    for (let i = 0; i < 11; i++) {
      const h = 60 + r() * 150;
      fill(g, `hsl(${20 + r() * 30},${14 + r() * 26}%,${18 + r() * 34}%)`, r() * U, U - h, 26 + r() * 70, h);
    }
    g.restore();
    for (let i = 0; i < 4; i++) if (r() < 0.8) bay(g, r, i * 128, 1.5);
    return 0.12;
  },
  [F.WINCAFE]: (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, U);
    gr.addColorStop(0, '#6d4a2c');
    gr.addColorStop(0.6, '#a87646');
    gr.addColorStop(1, '#3d2a1c');
    g.fillStyle = gr;
    g.fillRect(0, 0, U, U);
    for (let i = 0; i < 5; i++) {
      const x = 50 + i * 104, y = 90 + r() * 50;
      const l = g.createRadialGradient(x, y, 0, x, y, 80);
      l.addColorStop(0, 'rgba(255,236,190,0.95)');
      l.addColorStop(0.15, 'rgba(255,214,140,0.6)');
      l.addColorStop(1, 'rgba(255,190,110,0)');
      g.fillStyle = l;
      g.fillRect(x - 80, y - 80, 160, 160);
      fill(g, '#1e1610', x - 1, 0, 2, y - 14);
    }
    for (let i = 0; i < 5; i++) {
      const x = 20 + i * 104;
      g.fillStyle = '#241911';
      round(g, x, 360 + r() * 20, 62, 160, 14);
    }
    fill(g, '#2a1d13', 0, 430, U, 12);
    fill(g, 'rgba(235,242,250,0.10)', 60, 0, 70, U);
    return 0.12;
  },
  [F.CLOTH]: (g, r) => {
    fill(g, '#f2f0ec');
    for (let i = 0; i < U; i += 4) {
      fill(g, `rgba(0,0,0,${0.03 + r() * 0.05})`, i, 0, 2, U);
      fill(g, `rgba(0,0,0,${0.03 + r() * 0.05})`, 0, i, U, 2);
    }
    stains(g, r, 6, 0.08);
    return 0.95;
  },
  [F.CARDS]: (g, r) => {
    fill(g, '#dfe0de');
    // hooks in rows: cards of clear film and of a coloured case each, five rows
    for (let j = 0; j < 5; j++) {
      const y = j * 102.4;
      fill(g, 'rgba(0,0,0,0.25)', 0, y, U, 14);
      for (let i = 0; i < 16; i++) {
        const x = i * 32 + 2;
        fill(g, 'rgba(0,0,0,0.35)', x + 3, y + 12, 28, 88);
        fill(g, pick(r, ['#ffffff', '#f4f4f0', '#ffe9ee', '#eaf4ff', '#fff6d5']), x, y + 8, 28, 88);
        fill(g, pick(r, ['#d9586f', '#4a77b8', '#3f9d8a', '#e39a3b', '#454850', '#c9b9e2', '#8fbf6a']), x, y + 8, 28, 13);
        g.fillStyle = pick(r, ['#23262b', '#e8a7b6', '#9cc6e8', '#bfe0c5', '#f3e2a6', '#d4c1ea', '#f5f5f5', '#a46f4c', '#7a8794']);
        round(g, x + 5, y + 27, 18, 60, 5);
        g.fillStyle = 'rgba(20,20,24,0.8)';
        round(g, x + 7, y + 29, 8, 12, 2);
        fill(g, 'rgba(255,255,255,0.45)', x + 2, y + 10, 4, 84);
        if (r() < 0.4) {
          g.fillStyle = pick(r, ['#f7c948', '#ef7c8e', '#ffffff', '#5aa9c4']);
          g.beginPath();
          g.arc(x + 14, y + 62, 6, 0, 7);
          g.fill();
        }
      }
    }
    return 0.4;
  },
  [F.BEAUTY]: (g, r) => (shelves(g, '#f7f3f0', '#ffffff', 6, (y, h) => {
    for (let x = 4; x < U - 10; ) {
      const w = 12 + r() * 12, n = 2 + Math.floor(r() * 4), hh = h * (0.45 + r() * 0.3), save = Math.floor(r() * 1e9) + 1;
      for (let k = 0; k < n && x < U - 10; k++, x += w + 2) bottle(g, rng(save), x, y, w, hh);
      x += 5;
    }
    for (let x = 0; x < U; x += 40) fill(g, pick(r, ['#fff2b8', '#ffd9de', '#ffffff']), x + 4, y + 2, 22, 7);
  }), 0.4),
  [F.CLOTHES]: (g, r) => {
    fill(g, '#cdb591');
    for (let i = 0; i < 6; i++) fill(g, 'rgba(70,40,15,0.25)', i * 86, 0, 3, U);
    for (let j = 0; j < 2; j++) {
      const y = 20 + j * 256;
      under(g, y, 70, 0.35);
      fill(g, '#3a3c40', 0, y - 4, U, 6);
      for (let i = 0; i < 9; i++) garment(g, r, 28 + i * 57 + (r() - 0.5) * 8, y + 12, 62, 180 + r() * 40, pick(r, GARMENT));
    }
    return 0.9;
  },
  [F.SHOES]: (g, r) => (shelves(g, '#d8bd97', '#b98f5f', 6, (y) => {
    for (let i = 0; i < 9; i++) {
      const x = i * 57 + 4, c = pick(r, ['#f4f2ee', '#26282c', '#c98f5e', '#e5dccb', '#b0404a', '#5f7fa6', '#ece9e4', '#7a5a45', '#d8b7bd']);
      for (const d of [0, 7]) {
        g.fillStyle = '#efece6';
        round(g, x + d, y - 11 - d, 46, 9, 4);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(x + d + 1, y - 10 - d);
        g.lineTo(x + d + 2, y - 36 - d);
        g.quadraticCurveTo(x + d + 14, y - 34 - d, x + d + 20, y - 24 - d);
        g.quadraticCurveTo(x + d + 44, y - 22 - d, x + d + 45, y - 10 - d);
        g.fill();
        fill(g, 'rgba(255,255,255,0.7)', x + d + 18, y - 23 - d, 9, 2);
        fill(g, 'rgba(255,255,255,0.7)', x + d + 21, y - 19 - d, 9, 2);
      }
    }
  }), 0.7),
  [F.PEGS]: (g, r) => {
    fill(g, '#f2e6e8');
    for (let y = 8; y < U; y += 16) for (let x = 8; x < U; x += 16) fill(g, 'rgba(120,80,90,0.35)', x, y, 3, 3);
    const rows: [number, string][] = [[0, 'sock'], [120, 'hair'], [220, 'ear'], [310, 'sock'], [420, 'hair']];
    for (const [y, k] of rows) {
      const step = k === 'ear' ? 26 : 34;
      for (let i = 0; i * step < U; i++) {
        const x = i * step + 4, c = pick(r, ['#f3b8c4', '#f6e3a1', '#9fd0c8', '#c3b3e0', '#3a3d44', '#ffffff', '#e4795f', '#7fa6d8', '#8a6b56', '#b8d58a']);
        if (k === 'ear') {
          fill(g, '#fbf9f4', x, y + 8, 21, 70);
          fill(g, '#c9a24a', x + 6, y + 30, 4, 4);
          fill(g, '#c9a24a', x + 13, y + 30, 4, 4);
          g.fillStyle = c;
          for (const q of [8, 15]) {
            g.beginPath();
            g.arc(x + q, y + 44, 4, 0, 7);
            g.fill();
          }
        } else if (k === 'sock') {
          fill(g, 'rgba(0,0,0,0.25)', x + 3, y + 8, 26, 98);
          fill(g, '#fff', x, y + 4, 26, 16);
          g.fillStyle = c;
          round(g, x + 2, y + 18, 13, 82, 5);
          round(g, x + 2, y + 82, 24, 18, 7);
          fill(g, 'rgba(255,255,255,0.65)', x + 2, y + 26, 13, 4);
          fill(g, 'rgba(255,255,255,0.65)', x + 2, y + 36, 13, 4);
        } else {
          fill(g, '#fff', x, y + 6, 26, 18);
          g.strokeStyle = c;
          g.lineWidth = 8;
          g.beginPath();
          g.ellipse(x + 13, y + 50, 9, 22, 0, 0, 7);
          g.stroke();
          g.lineWidth = 2;
          g.strokeStyle = 'rgba(0,0,0,0.18)';
          g.stroke();
        }
      }
    }
    return 0.7;
  },
  [F.BAGS]: (g, r) => {
    fill(g, '#8d6f50');
    for (let i = 0; i < 6; i++) fill(g, 'rgba(30,15,5,0.4)', 0, i * 86, U, 3);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 64 + 6 + r() * 6, y = j * 128 + 34, c = pick(r, ['#efe7d8', '#2b2d31', '#a8793f', '#5a6b4c', '#c8b089', '#8c3f3b', '#3d4f6d', '#d9d5cc', '#d48c94']);
        fill(g, 'rgba(0,0,0,0.3)', x + 4, y + 10, 50, 78);
        g.strokeStyle = c;
        g.lineWidth = 4;
        g.beginPath();
        g.ellipse(x + 25, y + 8, 14, 30, 0, Math.PI, 0);
        g.stroke();
        g.fillStyle = c;
        round(g, x, y + 6, 50, r() < 0.5 ? 74 : 52, 8);
        fill(g, 'rgba(0,0,0,0.22)', x, y + 26, 50, 2);
        fill(g, '#d9b45a', x + 22, y + 24, 6, 6);
        if (r() < 0.4) fill(g, 'rgba(255,255,255,0.75)', x + 12, y + 40, 26, 7);
      }
    return 0.75;
  },
  [F.PLUSH]: (g, r) => {
    fill(g, '#2b1d3c');
    for (let i = 0; i < 60; i++) {
      const y = 60 + (i / 60) * 430, x = r() * U, q = 34 + r() * 26, c = pick(r, ['#f6c453', '#f08aa5', '#8fd0e8', '#ffffff', '#b98a62', '#a9dca0', '#c5a6ee', '#f2efe6', '#e8674f']);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath();
      g.arc(x + 3, y + 6, q, 0, 7);
      g.fill();
      g.fillStyle = c;
      for (const [dx, dy, s] of [[-0.62, -0.7, 0.36], [0.62, -0.7, 0.36], [0, 0, 1]]) {
        g.beginPath();
        g.arc(x + dx * q, y + dy * q, q * s, 0, 7);
        g.fill();
      }
      g.fillStyle = '#26211f';
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(x + s * q * 0.3, y - q * 0.1, q * 0.08 + 1, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.beginPath();
      g.ellipse(x, y + q * 0.28, q * 0.3, q * 0.2, 0, 0, 7);
      g.fill();
    }
    return 0.85;
  },
  [F.FOOD]: (g, r) => {
    fill(g, '#b9bcbf');
    const kinds = [['#c23a22', '#e8dcc0', '#8a1f12'], ['#d79a3c', '#eac16a', '#a9661f'], ['#e7dfd0', '#2c3b2a', '#f0b73a'], ['#8b4a2a', '#5c2d19', '#c47b45']];
    for (let q = 0; q < 4; q++) {
      const x = (q % 2) * 256 + 12, y = Math.floor(q / 2) * 256 + 12, k = kinds[q];
      fill(g, '#5f6366', x, y, 232, 232);
      g.save();
      g.beginPath();
      g.rect(x + 8, y + 8, 216, 216);
      g.clip();
      fill(g, k[0], x, y, 232, 232);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = pick(r, k);
        g.save();
        g.translate(x + r() * 232, y + r() * 232);
        g.rotate(r() * 3);
        round(g, -20, -7, 34 + r() * 14, 13, 6);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        round(g, -16, -5, 20, 3, 1.5);
        g.restore();
      }
      g.restore();
    }
    return 0.35;
  },
  [F.PAPERS]: (g, r) => {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 85 + 6, y = j * 168 + 8;
        fill(g, '#fdfcf6', x, y, 74, 152);
        fill(g, pick(r, ['#c8202c', '#20528f', '#d86d1a']), x, y, 74, 24);
        txt(g, pick(r, ['월세', '전세', '매매', '상가', '원룸', '투룸']), x + 37, y + 13, 17, '#fff');
        fill(g, `hsl(${r() * 60 + 20},20%,62%)`, x + 6, y + 30, 62, 38);
        fill(g, '#5b6a75', x + 14, y + 42, 14, 16);
        fill(g, '#5b6a75', x + 38, y + 42, 18, 16);
        txt(g, `${pick(r, ['500', '1000', '2000', '3000'])}/${40 + Math.floor(r() * 90)}`, x + 37, y + 84, 17, '#c1121f');
        for (let k = 0; k < 4; k++) fill(g, '#6b6f75', x + 8, y + 100 + k * 12, 30 + r() * 28, 4);
      }
    return 0.7;
  },
  [F.POSTER]: (g, r) => {
    const W = [['SALE', '전품목'], ['1+1', '이번 주'], ['NEW', '신상 입고'], ['50%', '시즌오프'], ['5000', '균일가'], ['OPEN', '새로 열음'], ['2F', '올라오세요'], ['공연', '금 · 토 8시'], ['타로', '궁합 · 연애'], ['MASK', '5+5'], ['커피', '2500'], ['구인', '주말 직원'], ['강습', '첫 달 반값'], ['임대', '문의 환영'], ['LIVE', '언플러그드'], ['필름', '3분 부착']];
    const B = ['#c8343a', '#f1cf45', '#24272c', '#e9e4da', '#2d6c8c', '#d9728c', '#e07b35', '#33584a'];
    for (let i = 0; i < 16; i++) {
      const x = (i % 8) * 64, y = i < 8 ? 0 : 256, b = B[(i * 3 + (i >> 3)) % 8], dark = !['#f1cf45', '#e9e4da'].includes(b), ink = dark ? '#ffffff' : '#25211d';
      fill(g, b, x, y, 64, 256);
      g.save();
      g.beginPath();
      g.rect(x, y, 64, 256);
      g.clip();
      // a figure of plain shapes: bottles, a shirt, a sun, stripes
      g.globalAlpha = 0.9;
      for (let k = 0; k < 4; k++) {
        g.fillStyle = hsl(r() * 360, 30 + r() * 25, 45 + r() * 35);
        if (i % 4 === 0) round(g, x + 6 + k * 14, y + 120 - r() * 30, 11, 90, 4);
        else if (i % 4 === 1) g.fillRect(x + 6, y + 88 + k * 26, 52, 18);
        else if (i % 4 === 2) (g.beginPath(), g.arc(x + 32, y + 140, 34 - k * 8, 0, 7), g.fill());
        else (g.beginPath(), g.moveTo(x + 8 + k * 8, y + 200), g.lineTo(x + 32, y + 90 + k * 24), g.lineTo(x + 56 - k * 8, y + 200), g.fill());
      }
      g.globalAlpha = 1;
      g.restore();
      txt(g, W[i][0], x + 32, y + 34, W[i][0].length > 3 ? 23 : 29, ink, true, 'center', 58);
      txt(g, W[i][1], x + 32, y + 62, 13, ink, true, 'center', 58);
      for (let k = 0; k < 4; k++) fill(g, ink, x + 10, y + 214 + k * 9, 20 + r() * 26, 2);
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.strokeRect(x + 0.5, y + 0.5, 63, 255);
    }
    return 0.45;
  },
  [F.NOTICE]: (g, r) => {
    const P = ['5,000', '9,900', '14,900', '1,000', '19,000', '29,000', '3,000', '12,000'], T = ['금연', '영업중', '카드', '와이파이', 'CCTV', '세일', '당기세요', '미세요', 'NO', '교환', '입구', '2층', '예약', '택배', '무료', '주의'];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const x = i * 64, y = j * 64, price = (i + j) % 2 === 0;
      const b = price ? pick(r, ['#f6d33c', '#ffffff', '#d2323a', '#f6d33c']) : pick(r, ['#ffffff', '#f4f1e8', '#2a5ea8', '#e9e4d6', '#cf3a34', '#3a7d55']);
      const ink = ['#d2323a', '#2a5ea8', '#cf3a34', '#3a7d55'].includes(b) ? '#ffffff' : price ? '#b01f28' : '#26282c';
      fill(g, b, x, y, 64, 64);
      txt(g, price ? P[(i * 3 + j) % 8] : T[(i + j * 3) % 16], x + 32, y + 24, price ? 21 : 19, ink, true, 'center', 58);
      for (let k = 0; k < 3; k++) fill(g, ink, x + 9, y + 42 + k * 6, 18 + r() * 28, 2);
      g.strokeStyle = 'rgba(0,0,0,0.3)';
      g.strokeRect(x + 0.5, y + 0.5, 63, 63);
    }
    return 0.5;
  },
  [F.SCRAWL]: (g, r) => {
    g.clearRect(0, 0, U, U);
    g.lineCap = 'round';
    g.strokeStyle = '#ffffff';
    for (let k = 0; k < 5; k++) {
      g.lineWidth = 9 + r() * 10;
      g.beginPath();
      let x = 20 + k * 90, y = 160 + r() * 200;
      g.moveTo(x, y);
      for (let i = 0; i < 6; i++) g.quadraticCurveTo(x + r() * 90 - 20, y + r() * 240 - 120, (x = Math.min(500, x + 6 + r() * 34)), (y = 110 + r() * 300));
      g.stroke();
    }
    return 0.9;
  },
  [F.MENU]: (g, r) => {
    fill(g, '#f8f1e2');
    const n = [['떡볶이', '4.5'], ['김밥', '3.5'], ['라면', '4.0'], ['돈까스', '9.0'], ['비빔밥', '8.5'], ['순대', '5.0'], ['마라탕', '9.9'], ['꿔바로우', '14.0']];
    for (let q = 0; q < 8; q++) {
      const x = (q % 4) * 128 + 5, y = Math.floor(q / 4) * 256 + 6;
      fill(g, q % 3 ? '#ffffff' : '#ffe08a', x, y, 118, 244);
      g.fillStyle = q % 2 ? '#2d2a28' : '#ece7dc';
      g.beginPath();
      g.arc(x + 59, y + 84, 50, 0, 7);
      g.fill();
      const c = pick(r, [['#c9341c', '#ef7a43', '#f7dfae'], ['#e0a83d', '#f3d99a', '#b26a22'], ['#7e9a3b', '#e9e2c8', '#c4502d']]);
      for (let i = 0; i < 70; i++) {
        const a = r() * 6.3, d = Math.sqrt(r()) * 38;
        g.fillStyle = pick(r, c);
        g.beginPath();
        g.ellipse(x + 59 + Math.cos(a) * d, y + 84 + Math.sin(a) * d, 4 + r() * 8, 3 + r() * 4, r() * 3, 0, 7);
        g.fill();
      }
      txt(g, n[q][0], x + 59, y + 166, 27, '#2a211b');
      txt(g, n[q][1], x + 59, y + 206, 32, '#c0271c');
    }
    return 0.6;
  },
  [F.CHECK]: (g, r) => {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) fill(g, (i + j) & 1 ? '#3a3835' : '#f3efe6', i * 128, j * 128, 128, 128);
    for (let i = 0; i < 5; i++) (fill(g, 'rgba(120,115,105,0.8)', i * 128 - 1, 0, 2, U), fill(g, 'rgba(120,115,105,0.8)', 0, i * 128 - 1, U, 2));
    stains(g, r, 8, 0.2);
    return 0.4;
  },
  [F.FLOOR]: (g, r) => {
    for (let j = 0; j < 8; j++) {
      const v = r() * 26;
      fill(g, `rgb(${188 - v},${146 - v},${100 - v})`, 0, j * 64, U, 64);
      for (let k = 0; k < 20; k++) fill(g, `rgba(70,40,15,${r() * 0.14})`, 0, j * 64 + r() * 64, U, 1 + r() * 2);
      fill(g, 'rgba(40,20,5,0.55)', 0, j * 64, U, 2);
      fill(g, 'rgba(40,20,5,0.5)', r() * U, j * 64, 2, 64);
    }
    return 0.55;
  },
  [F.CEIL]: (g) => {
    fill(g, '#8f8a83');
    fill(g, '#767069', 0, 0, U, 4);
    fill(g, '#767069', 0, 0, 4, U);
    fill(g, '#5d5852', 100, 206, 312, 100);
    fill(g, '#fffdf4', 108, 214, 296, 84);
    return 0.8;
  },
  [F.ACFRONT]: (g, r) => {
    fill(g, '#e4e3dd');
    g.fillStyle = '#4b4e50';
    g.beginPath();
    g.arc(300, 256, 190, 0, 7);
    g.fill();
    g.strokeStyle = '#d9d8d2';
    g.lineWidth = 5;
    for (let q = 30; q < 195; q += 20) {
      g.beginPath();
      g.arc(300, 256, q, 0, 7);
      g.stroke();
    }
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      g.moveTo(300, 256);
      g.lineTo(300 + Math.cos(k * 0.785) * 190, 256 + Math.sin(k * 0.785) * 190);
      g.stroke();
    }
    fill(g, '#6a7a90', 30, 60, 60, 16);
    stains(g, r, 8, 0.25, '110,80,50');
    return 0.6;
  },
  [F.SHUTTER]: (g, r) => {
    for (let j = 0; j < 14; j++) {
      const y = (j * U) / 14, gr = g.createLinearGradient(0, y, 0, y + U / 14);
      gr.addColorStop(0, '#8d8d8b');
      gr.addColorStop(0.3, '#f4f4f2');
      gr.addColorStop(0.8, '#c9c9c6');
      gr.addColorStop(1, '#7e7e7b');
      g.fillStyle = gr;
      g.fillRect(0, y, U, U / 14 + 1);
    }
    stains(g, r, 10, 0.2);
    return 0.5;
  },
  [F.DRINKS]: (g, r) => (shelves(g, '#eaf2f6', '#c9d4da', 5, (y) => {
    for (let x = 6; x < U; ) {
      const c = pick(r, ['#2f7d4a', '#c92b2b', '#e6a02c', '#3c78b5', '#f1efe8', '#6f4a2c', '#e87f9d']);
      for (let k = 0; k < 3; k++, x += 26) {
        g.fillStyle = c;
        round(g, x, y - 66, 21, 66, 5);
        fill(g, '#f6f6f2', x, y - 44, 21, 20);
        fill(g, '#ffffff', x + 6, y - 74, 9, 9);
        fill(g, 'rgba(255,255,255,0.5)', x + 3, y - 62, 3, 58);
      }
    }
  }), 0.25),
  [F.FLOWERS]: (g, r) => {
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = pick(r, ['#3f6b33', '#56843f', '#2f5429']);
      g.lineWidth = 6;
      g.beginPath();
      const x = 60 + r() * 392;
      g.moveTo(180 + r() * 150, U);
      g.quadraticCurveTo(x, 330, x + (r() - 0.5) * 90, 110 + r() * 180);
      g.stroke();
    }
    for (let i = 0; i < 80; i++) {
      const x = 40 + r() * 432, y = 40 + r() * 250, c = pick(r, ['#e2566b', '#f5c1cf', '#fff6ea', '#f2b63c', '#b06fc4', '#f08a4b']), q = 14 + r() * 16;
      for (let k = 0; k < 6; k++) {
        g.fillStyle = c;
        g.beginPath();
        g.ellipse(x + Math.cos(k) * q * 0.6, y + Math.sin(k) * q * 0.6, q * 0.62, q * 0.5, k, 0, 7);
        g.fill();
      }
      g.fillStyle = 'rgba(120,40,30,0.4)';
      g.beginPath();
      g.arc(x, y, q * 0.25, 0, 7);
      g.fill();
    }
    return 0.8;
  },
  [F.GRANITE]: (g, r) => (fill(g, '#aeaaa4'), noise(g, r, 16000, 0.22, 3), stains(g, r, 10, 0.2), 0.75),
  [F.BOXES]: (g, r) => {
    fill(g, '#6b6660');
    for (let j = 0; j < 5; j++)
      for (let x = 0; x < U; ) {
        const w = 34 + r() * 40, c = hsl(pick(r, [350, 28, 46, 165, 205, 330, 90, 12]), 45 + r() * 30, 55 + r() * 30), y = j * 102;
        const n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n && x < U; k++, x += w + 2) {
          fill(g, c, x, y + 8, w, 92);
          fill(g, 'rgba(255,255,255,0.75)', x + 5, y + 24, w - 10, 22);
          fill(g, 'rgba(30,30,40,0.6)', x + 8, y + 30, w - 20, 4);
          fill(g, 'rgba(0,0,0,0.25)', x + w - 4, y + 8, 4, 92);
          fill(g, 'rgba(255,255,255,0.35)', x, y + 8, w, 5);
        }
      }
    return 0.6;
  },
  [F.CURTAIN]: (g) => {
    for (let i = 0; i < 12; i++) {
      const x = (i * U) / 12, gr = g.createLinearGradient(x, 0, x + U / 12, 0);
      gr.addColorStop(0, '#8d8a86');
      gr.addColorStop(0.45, '#ffffff');
      gr.addColorStop(1, '#8d8a86');
      g.fillStyle = gr;
      g.fillRect(x, 0, U / 12 + 1, U);
    }
    return 0.95;
  },
  [F.BOOKS]: (g, r) => (shelves(g, '#4a3524', '#8a6540', 6, (y) => {
    for (let x = 2; x < U; ) {
      const w = 7 + r() * 8, h = 52 + r() * 18;
      fill(g, hsl(r() * 360, 30 + r() * 35, 35 + r() * 45), x, y - h, w, h);
      fill(g, 'rgba(255,255,255,0.7)', x + 1, y - h + 8, w - 2, 10);
      x += w + 0.8;
    }
  }), 0.8),
  [F.LIT]: (g) => (fill(g, '#ffffff'), 0.5),
  [F.STRIPS]: (g, r) => {
    fill(g, '#f3a9bd');
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        const x = 10 + i * 84, y = 10 + j * 252;
        fill(g, pick(r, ['#ffffff', '#26262b', '#ffe07a', '#d8ecff']), x, y, 72, 236);
        for (let k = 0; k < 4; k++) {
          const yy = y + 6 + k * 52;
          fill(g, pick(r, ['#cfe0ee', '#f1d7de', '#e8e2d0', '#d7e6d2']), x + 6, yy, 60, 46);
          // two plain figures: heads and shoulders, no faces
          for (const q of [20, 42]) {
            g.fillStyle = pick(r, ['#3a2b25', '#5b4334', '#20201f']);
            g.beginPath();
            g.arc(x + 4 + q, yy + 18, 11, 0, 7);
            g.fill();
            g.fillStyle = '#e8c3a6';
            g.beginPath();
            g.arc(x + 4 + q, yy + 21, 8, 0, 7);
            g.fill();
            g.fillStyle = pick(r, ['#ffffff', '#4c6a92', '#d2606f', '#2f2f34']);
            round(g, x + q - 8, yy + 31, 25, 15, 6);
          }
        }
      }
    return 0.4;
  },
  [F.FORTUNE]: (g, r) => {
    fill(g, '#151216');
    const rows: [string, string, string, number][] = [['타로·사주', '#ffd23e', '#5b1a63', 96], ['연애  직장  궁합', '#ffffff', '#b3245e', 64], ['5,000원', '#c4122a', '#ffd23e', 84], ['2층 →', '#ffffff', '#22408f', 78], ['신년운세', '#ffe9b0', '#74131c', 78]];
    let y = 10;
    for (const [t, ink, bg, h] of rows) {
      fill(g, bg, 14, y, U - 28, h);
      g.strokeStyle = ink;
      g.lineWidth = 3;
      g.strokeRect(20, y + 6, U - 40, h - 12);
      txt(g, t, 256, y + h / 2, h * 0.5, ink, true, 'center', 430);
      y += h + 12;
    }
    for (let i = 0; i < 14; i++) fill(g, '#ffd23e', 24 + r() * 460, 12 + r() * 480, 4, 4);
    return 0.35;
  },
  [F.METAL]: (g, r) => (fill(g, '#f0efec'), noise(g, r, 1800, 0.07), stains(g, r, 5, 0.12, '110,80,50'), 0.45),
  [F.COOLHAIR]: (g, r) => {
    fill(g, '#dfe8ea');
    fill(g, '#bccbd0', 0, 0, U, 150);
    fill(g, '#bccbd0', 0, 380, U, 132);
    noise(g, r, 2500, 0.04);
    return 0.35;
  },
  [F.TIMBER]: (g, r) => {
    fill(g, '#e2ddd6');
    for (let i = 0; i < 260; i++) {
      const y = r() * U, h = 0.6 + r() * 2.4, a = 0.05 + r() * 0.16;
      g.strokeStyle = r() < 0.72 ? `rgba(58,34,16,${a})` : `rgba(255,250,240,${a})`;
      g.lineWidth = h;
      g.beginPath();
      g.moveTo(-4, y);
      for (let x = 0; x <= U; x += 64) g.lineTo(x, y + Math.sin((x / U) * 6.283 + i) * 3);
      g.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = r() * U, y = r() * U;
      for (let q = 5; q > 0; q--) (g.fillStyle = `rgba(66,38,18,${0.1})`), g.beginPath(), g.ellipse(x, y, q * 3.2, q * 1.5, 0, 0, 7), g.fill();
    }
    noise(g, r, 1200, 0.05);
    return 0.42;
  },
  [F.CHALK]: (g, r) => {
    fill(g, '#23282a');
    stains(g, r, 12, 0.12, '170,180,180');
    const n = ['아메리카노', '카페라떼', '바닐라라떼', '유자차', '생강차', '치즈케이크', '크루아상', '레몬에이드'];
    txt(g, '오늘의 메뉴', U / 2, 52, 44, '#f3ead2');
    g.strokeStyle = '#d9c78e';
    g.lineWidth = 3;
    g.strokeRect(12, 12, U - 24, U - 24);
    g.beginPath();
    g.moveTo(90, 86);
    g.quadraticCurveTo(256, 100, 422, 84);
    g.stroke();
    n.forEach((t, i) => {
      const y = 128 + i * 45;
      txt(g, t, 44, y, 29, i % 3 ? '#efeee8' : '#f1c98d', false, 'left');
      txt(g, `${(3.5 + Math.floor(r() * 8) / 2).toFixed(1)}`, 466, y, 29, '#efeee8', false, 'right');
      for (let x = 250; x < 390; x += 12) fill(g, 'rgba(239,238,232,0.4)', x, y + 6, 3, 3);
    });
    return 0.8;
  },
  [F.WORDS]: (g) => {
    const w = ['당기세요', 'OPEN 11:00', '영업중', '어서오세요', '매일 11:00 – 22:00', '연중무휴', '미세요', 'WELCOME',
      '직접 볶은 커피', '핸드드립 · 라떼', '매일 굽는 빵', '포장 할인', '생크림 케이크', '점심 특선', '포장 · 배달', '단체 예약 환영',
      '수제맥주 · 하이볼', '심야 영업', '커트 · 펌 · 염색', '두피 관리', '신상품 입고', 'SALE 30%', '24시간 영업', '택배 접수',
      '예약 문의 환영', '와이파이 무료', '처방 조제', '건강 상담', '셀프 빨래방', '운동화 세탁', '매매 · 전세 · 월세', '무료 상담'];
    w.forEach((t, k) => txt(g, t, (k % 2) * 256 + 128, Math.floor(k / 2) * 32 + 17, 26, '#ffffff', true, 'center', 248));
    return 0.4;
  },
  [F.WASHERS]: (g, r) => {
    fill(g, '#d9dcdd');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
      const x = i * 170.67, y = j * 256;
      fill(g, '#c4c9cb', x + 4, y + 4, 162, 248);
      fill(g, '#eef0f0', x + 8, y + 8, 154, 240);
      fill(g, '#2f5f7a', x + 18, y + 18, 134, 34);
      txt(g, `${i * 2 + j + 1}`, x + 38, y + 36, 24, '#ffffff');
      fill(g, '#9ff0c0', x + 96, y + 28, 44, 14);
      for (const [q, c] of [[66, '#9aa2a6'], [56, '#f4f6f6'], [47, '#1d2428']] as const) (g.fillStyle = c), g.beginPath(), g.arc(x + 85, y + 146, q, 0, 7), g.fill();
      for (let k = 0; k < 6; k++) (g.fillStyle = `hsl(${r() * 360},${20 + r() * 25}%,${35 + r() * 30}%)`), g.beginPath(), g.ellipse(x + 68 + r() * 34, y + 150 + r() * 26, 16, 9, r() * 3, 0, 7), g.fill();
      (g.fillStyle = 'rgba(255,255,255,0.22)'), g.beginPath(), g.ellipse(x + 70, y + 126, 20, 9, -0.6, 0, 7), g.fill();
    }
    return 0.35;
  },
  [F.CVSGOODS]: (g, r) => {
    fill(g, '#eceeee');
    const C = ['#d8443c', '#f0b52e', '#2f73b8', '#3f9a57', '#f2efe6', '#e8863c', '#7a4a8c', '#e7a9bd', '#7a4a30', '#30353c', '#8cc3d6'];
    for (let j = 0; j < 6; j++) {
      const y = j * 85.33, base = y + 74;
      for (let x = 0; x < U; ) {
        const w = 13 + r() * 21, n = 2 + Math.floor(r() * 4), h = 34 + r() * 32, c = pick(r, C), d = pick(r, C);
        for (let k = 0; k < n && x < U; k++, x += w + 1) {
          fill(g, c, x, base - h, w, h);
          fill(g, d, x + 2, base - h * 0.72, w - 4, h * 0.3);
          fill(g, 'rgba(255,255,255,0.75)', x + 3, base - h * 0.32, w - 6, 3);
          fill(g, 'rgba(0,0,0,0.22)', x + w - 2, base - h, 2, h);
          fill(g, 'rgba(255,255,255,0.3)', x, base - h, w, 2);
        }
      }
      fill(g, '#ffffff', 0, base, U, 11);
      for (let x = 6; x < U; x += 34) fill(g, r() < 0.3 ? '#f4cf3a' : '#dfe6ea', x, base + 2, 22, 7);
      under(g, y, 16, 0.35);
    }
    return 0.4;
  },
  [F.MIRRORS]: (g, r) => {
    fill(g, '#e9e4dc');
    noise(g, r, 1500, 0.04);
    for (let i = 0; i < 2; i++) {
      const x = i * 256;
      fill(g, '#ffffff', x + 34, 74, 188, 262);
      const q = g.createLinearGradient(x + 42, 82, x + 214, 328);
      q.addColorStop(0, '#aebfc4');
      q.addColorStop(0.5, '#d9e1e1');
      q.addColorStop(1, '#8d9ca2');
      g.fillStyle = q;
      g.fillRect(x + 44, 84, 168, 242);
      fill(g, 'rgba(60,54,48,0.5)', x + 92, 170, 72, 156);
      fill(g, '#7b5a40', x + 20, 356, 216, 14);
      for (let k = 0; k < 9; k++) fill(g, pick(r, ['#2b2c30', '#d6c2a0', '#f2f2ee', '#a3444a', '#4a7a86']), x + 34 + k * 21, 356 - 22 - r() * 26, 11, 60), fill(g, '#7b5a40', x + 20, 356, 216, 14);
      fill(g, '#cfc8bc', x + 20, 370, 216, 142);
    }
    return 0.3;
  },
  [F.BANNERS]: (g, r) => {
    const T = [['주말 벼룩시장', '토 · 일 11시  숲길 광장', '#ffffff', '#1f5f8a', '#d2452f'], ['무료 건강검진', '주민센터 2층  예약 접수 중', '#1f6d5a', '#ffffff', '#f4d35e'], ['겨울 학기 수강생 모집', '기타 · 드럼 · 보컬', '#f7d64a', '#2a2523', '#b3261e'], ['골목 음악회', '이번 달 넷째 토요일 저녁 7시', '#2c2f5c', '#f3e6c4', '#f08a5d'],
      ['김장 나눔 행사', '도와주신 분들께 감사드립니다', '#fdf3e3', '#b3261e', '#3d7a4a'], ['책 바꿔 보기', '작은도서관  매주 수요일', '#dfeaf2', '#22456b', '#22456b'], ['불법 주정차 단속 구간', '24시간 무인 단속', '#ffffff', '#c22a22', '#222222'], ['헬스 · 필라테스 새로 열었습니다', '첫 달 할인  3층', '#262a30', '#ffffff', '#8fd3c1']];
    T.forEach(([a, b, bg, ink, two], i) => {
      const y = i * 64;
      fill(g, bg, 0, y, U, 64);
      fill(g, two, 0, y, 9, 64), fill(g, two, U - 9, y, 9, 64);
      txt(g, a, 24, y + 33, a.length > 11 ? 25 : 33, ink, true, 'left', 285);
      txt(g, b, 496, y + 34, 16, two === bg ? ink : two, true, 'right', 178);
      for (let x = 0; x < U; x += 6) fill(g, `rgba(0,0,0,${0.05 * r()})`, x, y, 6, 64);
    });
    noise(g, r, 1500, 0.04);
    return 0.75;
  },
  [F.LINEN]: (g, r) => {
    fill(g, '#cbb89c');
    for (let j = 0; j < 5; j++) {
      const y = j * 102.4;
      for (let i = 0; i < 6; i++) {
        const x = i * 85.3 + 6;
        if (r() < 0.24) { fill(g, pick(r, ['#b88e5c', '#8a6a4a', '#e9e4da']), x + 6, y + 34, 60, 54), fill(g, 'rgba(255,255,255,0.7)', x + 22, y + 52, 28, 14); continue; }
        for (let k = 0; k < 4 + r() * 4; k++) {
          const v = y + 82 - k * 10;
          if (v < y + 12) break;
          fill(g, pick(r, GARMENT), x, v, 72, 9), fill(g, 'rgba(0,0,0,0.25)', x, v + 8, 72, 1.5);
        }
      }
      fill(g, '#6b4a30', 0, y + 90, U, 12);
      under(g, y, 18, 0.4);
    }
    return 0.7;
  },
};

interface Shared { tex: THREE.DataArrayTexture; ready: boolean; steps(): Generator<void> }
let one: Shared | null = null;
/** The one texture of all the fronts; `steps` paints what is left (nothing once it is ready). */
export function frontTexture(N: number): Shared {
  if (one) return one;
  const t = startTexture(N), g = t.run();
  const q: Shared = {
    tex: t.tex, ready: false,
    *steps() {
      while (!q.ready) {
        if (g.next().done) q.ready = true;
        yield;
      }
    },
  };
  return (one = q);
}

/** The texture, painted a few milliseconds at a time by `step` (true: done). */
export function startTexture(N: number) {
  const layers = F.COUNT;
  const data = new Uint8Array(N * N * 4 * layers);
  const t = new THREE.DataArrayTexture(data, N, N, layers);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  function* run(): Generator<void> {
    const cv = Object.assign(document.createElement('canvas'), { width: N, height: N });
    const g = cv.getContext('2d', { willReadFrequently: true })!;
    for (let li = 0; li < layers; li++) {
      g.save();
      g.clearRect(0, 0, N, N);
      g.scale(N / U, N / U);
      const rough = PAINT[li](g, rng(700 + li * 13));
      g.restore();
      yield;
      copyUp(g, N, N, data, li * N * N * 4, rough);
      yield;
    }
    t.needsUpdate = true;
    release(t);
  }
  return { tex: t, run };
}

/** The canvas's pixels into `data` at `o`, rows bottom up (v = 1 the picture's top), A the roughness. */
export function copyUp(g: G, w: number, h: number, data: Uint8Array, o: number, rough: number) {
  const px = g.getImageData(0, 0, w, h).data, q = Math.max(50, Math.round(rough * 255)); // (under 0.16 the shader cuts the picture out)
  for (let y = 0; y < h; y++) {
    let a = y * w * 4, b = o + (h - 1 - y) * w * 4;
    for (let x = 0; x < w; x++, a += 4, b += 4) {
      data[b] = px[a];
      data[b + 1] = px[a + 1];
      data[b + 2] = px[a + 2];
      data[b + 3] = px[a + 3] < 110 ? 0 : q;
    }
  }
}
export function release(t: THREE.DataArrayTexture) {
  t.onUpdate = () => {
    t.onUpdate = null as unknown as () => void;
    (t.image as { data: Uint8Array | null }).data = null;
  };
}
