// Station furniture and print: what makes a Seoul Metro station read as one beyond its floors and
// walls. Lightbox adverts on the columns (all invented brands, or this game's own parodies), the
// Line 2 route map and the station-area map, arrival indicators hanging over the platform, door
// position numbers on the screen-door headers and boarding marks on the floor, direction boards,
// stainless benches, recycling bins, fire hose cabinets, LED strips under the stair handrails and
// CCTV domes. Every surface has its own texture (canvas-drawn here, or the shared steel/plastic).
import * as THREE from 'three';
import { edgeOf, inOf, sidePlat } from '../sim/platform';
import { LINES, directions, type LineDef, type StationDef, type StationLine } from '../sim/stations';

const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const LINE2 = '#00a84d';
/** Line being furnished: its identity colour and badge (set at the start of furnish()). */
let LC = LINE2;
let BADGE = '2';
/** AREX (공항철도) blue and Gyeongui-Jungang teal: the lines' own identity colours. */
export const AREX = '#0065b3';
export const GJ = '#77c4a3';

/** While set, faces are made blank and their drawing queued here (render/station.ts paints them a slice at a time). */
let paintLater: (() => void)[] | null = null;
export function kitPaintLater(q: (() => void)[] | null) {
  paintLater = q;
}

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  if (paintLater) {
    paintLater.push(() => {
      draw(c.getContext('2d')!, w, h);
      t.needsUpdate = true;
    });
  } else draw(c.getContext('2d')!, w, h);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const grain = (g: CanvasRenderingContext2D, w: number, h: number, n: number, a: number) => {
  for (let i = 0; i < n; i++) {
    const v = Math.random() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${a * Math.random()})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5);
  }
};

const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, weight = 'bold', align: CanvasTextAlign = 'left') => {
  g.fillStyle = color;
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
};

// ------------------------------------------------------------------ adverts (portrait lightboxes)
type Ad = (g: CanvasRenderingContext2D, w: number, h: number) => void;
const ADS: Ad[] = [
  // This game's second-hand market app.
  (g, w, h) => {
    g.fillStyle = '#f6f1ea';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#5b2a6e';
    g.beginPath();
    g.ellipse(w / 2, h * 0.32, w * 0.2, w * 0.28, -0.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3f7a3a';
    g.fillRect(w / 2 + w * 0.06, h * 0.14, w * 0.06, h * 0.07);
    text(g, '가지마켓', w / 2, h * 0.6, 64, '#2a2a2a', 'bold', 'center');
    text(g, '우리 동네 중고 직거래', w / 2, h * 0.68, 30, '#555', 'normal', 'center');
    text(g, '가지런한 거래, 가지마켓', w / 2, h * 0.86, 26, '#5b2a6e', 'bold', 'center');
  },
  // Coffee chain (invented).
  (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2b1d14');
    gr.addColorStop(1, '#6b4a33');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#efe6d8';
    g.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.3);
    g.fillStyle = '#d9c7ad';
    g.fillRect(w * 0.3, h * 0.2, w * 0.4, h * 0.05);
    g.strokeStyle = '#efe6d8';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(w * 0.72, h * 0.34, w * 0.07, -1.2, 1.2);
    g.stroke();
    text(g, '새벽커피', w / 2, h * 0.62, 62, '#f3e8d6', 'bold', 'center');
    text(g, 'SAEBYEOK COFFEE', w / 2, h * 0.69, 26, '#d8c3a5', 'normal', 'center');
    text(g, '아메리카노 1,900원', w / 2, h * 0.82, 34, '#ffd27a', 'bold', 'center');
  },
  // Language academy (invented).
  (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1d3f8a';
    g.fillRect(0, 0, w, h * 0.42);
    text(g, '3개월이면', w * 0.1, h * 0.14, 46, '#fff');
    text(g, '입이 트인다', w * 0.1, h * 0.25, 58, '#ffe14d');
    text(g, `${STN.adArea} 영어회화`, w * 0.1, h * 0.52, 44, '#1d3f8a');
    text(g, '직장인 저녁반 · 주말반', w * 0.1, h * 0.6, 28, '#333', 'normal');
    text(g, STN.adNear, w * 0.1, h * 0.84, 28, '#666', 'normal');
  },
  // Eye clinic (invented, dummy phone number).
  (g, w, h) => {
    g.fillStyle = '#eaf4f7';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2a7f99';
    g.lineWidth = 14;
    g.beginPath();
    g.ellipse(w / 2, h * 0.3, w * 0.3, h * 0.11, 0, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#2a7f99';
    g.beginPath();
    g.arc(w / 2, h * 0.3, h * 0.07, 0, Math.PI * 2);
    g.fill();
    text(g, '밝은눈 안과', w / 2, h * 0.55, 56, '#16465a', 'bold', 'center');
    text(g, '라식 · 라섹 · 렌즈삽입', w / 2, h * 0.63, 30, '#2a7f99', 'normal', 'center');
    text(g, '상담 02-000-0000', w / 2, h * 0.84, 30, '#16465a', 'bold', 'center');
  },
  // Street festival poster (invented).
  (g, w, h) => {
    g.fillStyle = '#141414';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `hsla(${(i * 40) % 360}, 80%, 60%, 0.7)`;
      g.beginPath();
      g.arc(w * (0.2 + 0.6 * Math.random()), h * (0.1 + 0.4 * Math.random()), 30 + 60 * Math.random(), 0, Math.PI * 2);
      g.fill();
    }
    text(g, '와우산 거리공연', w / 2, h * 0.64, 50, '#fff', 'bold', 'center');
    text(g, 'WOWSAN BUSKING WEEK', w / 2, h * 0.71, 24, '#ccc', 'normal', 'center');
    text(g, '12.18 — 12.24 · 무료', w / 2, h * 0.84, 32, '#ffe14d', 'bold', 'center');
  },
  // This game's bike share.
  (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#2e8b57';
    g.lineWidth = 12;
    for (const cx of [0.32, 0.68]) {
      g.beginPath();
      g.arc(w * cx, h * 0.34, w * 0.14, 0, Math.PI * 2);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(w * 0.32, h * 0.34);
    g.lineTo(w * 0.47, h * 0.22);
    g.lineTo(w * 0.68, h * 0.34);
    g.moveTo(w * 0.47, h * 0.22);
    g.lineTo(w * 0.5, h * 0.34);
    g.stroke();
    text(g, '또롱이', w / 2, h * 0.58, 64, '#2e8b57', 'bold', 'center');
    text(g, '서울 공공자전거', w / 2, h * 0.66, 30, '#444', 'normal', 'center');
    text(g, '1시간 1,000원', w / 2, h * 0.82, 36, '#2e8b57', 'bold', 'center');
  },
];
let adTexs: THREE.Texture[] | null = null;
// (drawn once, kept: halls are built and let go as the player moves, render/station.ts)
const adTex = (i: number) => (adTexs ??= ADS.map((d) => keep(tex(384, 640, (g, w, h) => (d(g, w, h), grain(g, w, h, 600, 0.04))))))[i % ADS.length];
function keep<T extends THREE.Texture>(t: T) {
  t.userData.keep = true;
  return t;
}

// ------------------------------------------------------------------ maps
/** Local wording of the adverts (set once by setStationRegion). */
export const STN = { adArea: '마포', adNear: '홍대입구역 9번 출구 앞' };

/** Adverts for the region (call before the station is built). */
export function setStationRegion(id: string) {
  if (id === 'junggu') Object.assign(STN, { adArea: '시청', adNear: '시청역 9번 출구 앞' });
  if (id === 'sinchon') Object.assign(STN, { adArea: '신촌', adNear: '신촌역 3번 출구 앞' });
}

/** A line as a straight strip: stops in order, this station highlighted. */
function stripRow(g: CanvasRenderingContext2D, w: number, col: string, names: string[], y: number, here: string) {
  g.strokeStyle = col;
  g.lineWidth = 14;
  g.beginPath();
  g.moveTo(60, y);
  g.lineTo(w - 60, y);
  g.stroke();
  names.forEach((n, i) => {
    const x = 60 + (i / (names.length - 1)) * (w - 120);
    const at = n === here;
    g.fillStyle = at ? '#e63b2e' : '#fff';
    g.strokeStyle = at ? '#e63b2e' : '#333';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, at ? 13 : 8, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.save();
    g.translate(x, y - 22);
    g.rotate(-0.6);
    text(g, n, 0, 0, at ? 24 : 18, at ? '#e63b2e' : '#333', at ? 'bold' : 'normal');
    g.restore();
  });
}

/** One line's route map (any line but the Line 2 loop). */
function lineStripTex(L: LineDef, here: string) {
  return tex(1024, 640, (g, w, h) => {
    g.fillStyle = '#fafaf8';
    g.fillRect(0, 0, w, h);
    text(g, `${L.ko} 노선도`, 40, 50, 44, '#1b1c1d');
    text(g, `${L.en} Route Map`, 40, 104, 26, '#666', 'normal');
    stripRow(g, w, L.color, L.stops, 380, here);
    text(g, `${L.ends[0]} 방면`, 60, 470, 26, '#444', 'normal');
    text(g, `${L.ends[1]} 방면`, w - 60, 470, 26, '#444', 'normal', 'right');
    text(g, '현위치  You are here', w / 2, 560, 24, '#e63b2e', 'bold', 'center');
    grain(g, w, h, 1500, 0.03);
  });
}

/** AREX and Gyeongui-Jungang: two straight strip maps, this station highlighted. */
function stripMapTex(here: string) {
  return tex(1024, 640, (g, w, h) => {
    g.fillStyle = '#fafaf8';
    g.fillRect(0, 0, w, h);
    text(g, '공항철도 · 경의중앙선 노선도', 40, 50, 40, '#1b1c1d');
    text(g, 'AREX · Gyeongui-Jungang Line', 600, 54, 24, '#666', 'normal');
    stripRow(g, w, AREX, LINES[31].stops, 230, here);
    stripRow(g, w, GJ, LINES[30].stops, 470, here);
    grain(g, w, h, 1500, 0.03);
  });
}

/** Line 2 as a schematic loop, this station highlighted. */
function routeMapTex(hereName: string) {
  return tex(1024, 640, (g, w, h) => {
    g.fillStyle = '#fafaf8';
    g.fillRect(0, 0, w, h);
    text(g, '2호선 노선도', 40, 50, 44, '#1b1c1d');
    text(g, 'Line 2 Route Map', 330, 54, 26, '#666', 'normal');
    const cx = w / 2, cy = h / 2 + 30, rx = w * 0.38, ry = h * 0.32;
    g.strokeStyle = LINE2;
    g.lineWidth = 14;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    g.stroke();
    // Clockwise from the west: the real order of the major stops around the loop.
    const names = LINES[2].stops;
    names.forEach((n, i) => {
      const a = Math.PI + (i / names.length) * Math.PI * 2;
      const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      const here = n === hereName;
      g.fillStyle = here ? '#e63b2e' : '#fff';
      g.strokeStyle = here ? '#e63b2e' : '#333';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, y, here ? 13 : 8, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      const out = 1.12;
      const tx = cx + Math.cos(a) * rx * out, ty = cy + Math.sin(a) * ry * (out + 0.06);
      text(g, n, tx, ty, here ? 26 : 19, here ? '#e63b2e' : '#333', here ? 'bold' : 'normal', Math.cos(a) > 0.3 ? 'left' : Math.cos(a) < -0.3 ? 'right' : 'center');
    });
    text(g, '현위치  You are here', cx, cy, 24, '#e63b2e', 'bold', 'center');
    grain(g, w, h, 1500, 0.03);
  });
}

/** Station-area map: street blocks, the station box and its numbered exits. */
function areaMapTex(def: StationDef, col: string) {
  return tex(1024, 640, (g, w, h) => {
    g.fillStyle = '#f2f0ea';
    g.fillRect(0, 0, w, h);
    text(g, '역 주변 안내도', 40, 50, 44, '#1b1c1d');
    text(g, 'Station Area Map', 360, 54, 26, '#666', 'normal');
    g.fillStyle = '#dcd8cc';
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) g.fillRect(60 + i * 155, 100 + j * 130, 130 - (i * j) % 3 * 10, 105);
    // Main roads.
    g.fillStyle = '#ffffff';
    g.fillRect(40, 350, w - 80, 34);
    g.fillRect(500, 90, 34, h - 120);
    // Station box under the junction.
    g.globalAlpha = 0.25;
    g.fillStyle = col;
    g.fillRect(380, 330, 280, 74);
    g.globalAlpha = 1;
    g.strokeStyle = col;
    g.lineWidth = 3;
    g.strokeRect(380, 330, 280, 74);
    const exits: [number, number][] = [[390, 320], [470, 316], [560, 316], [650, 320], [670, 414], [590, 420], [500, 420], [410, 420], [360, 368]];
    exits.forEach(([x, y], i) => {
      g.fillStyle = '#ffd23f';
      g.beginPath();
      g.arc(x, y, 17, 0, Math.PI * 2);
      g.fill();
      text(g, String(i + 1), x, y + 1, 22, '#1b1c1d', 'bold', 'center');
    });
    const labels: [string, number, number][] = [[def.around[0], 140, 160], [def.around[1], 760, 150], [def.around[2], 160, 480], [def.around[3], 760, 500]];
    text(g, `${def.name}역`, 520, 300, 26, '#1b1c1d', 'bold', 'center');
    for (const [s, x, y] of labels) text(g, s, x, y, 22, '#444', 'normal', 'center');
    grain(g, w, h, 1500, 0.03);
  });
}

// ------------------------------------------------------------------ platform signage
/** Arrival indicator: black LED panel, amber dot-matrix text. */
/** Arrival boards by text: every box of a line shows the same ones (drawn once, shared). */
const pidsTexs = new Map<string, THREE.CanvasTexture>();
function pidsTex(line: string, dest: string, state: string) {
  const key = `${line}|${dest}|${state}`;
  let t = pidsTexs.get(key);
  if (!t) pidsTexs.set(key, (t = keep(pidsDraw(line, dest, state))));
  return t;
}
function pidsDraw(line: string, dest: string, state: string) {
  return tex(512, 128, (g, w, h) => {
    g.fillStyle = '#0b0b0c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ff9d1c';
    g.font = `bold 34px ${FONT}`;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText(`${line}  ${dest}`, 18, h * 0.3);
    g.fillStyle = '#ff5a1c';
    g.fillText(state, 18, h * 0.72);
    // Dot-matrix screen: dark grid over the text.
    g.fillStyle = 'rgba(0,0,0,0.55)';
    for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    g.strokeStyle = '#333';
    g.lineWidth = 6;
    g.strokeRect(3, 3, w - 6, h - 6);
  });
}

/** Direction board on the screen-door header ("… 방면"). */
function directionTex(towards: string, sub: string) {
  return tex(768, 128, (g, w, h) => {
    g.fillStyle = '#2b2d2f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = LC;
    g.beginPath();
    g.arc(64, h / 2, 40, 0, Math.PI * 2);
    g.fill();
    text(g, BADGE, 64, h / 2 + 2, 48, '#fff', 'bold', 'center');
    text(g, `${towards} 방면`, 130, h / 2 - 14, 46, '#fff');
    text(g, sub, 132, h / 2 + 34, 24, '#c8c8c8', 'normal');
  });
}

/** Door numbers 1-1 … 10-4 in one atlas: 10 columns (cars) × 4 rows (doors). */
function doorNumberAtlas() {
  return tex(1280, 256, (g, w, h) => {
    const cw = w / 10, ch = h / 4;
    for (let c = 0; c < 10; c++)
      for (let d = 0; d < 4; d++) {
        const x = c * cw, y = d * ch;
        g.fillStyle = '#fbfbf8';
        g.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        g.fillStyle = LC;
        g.fillRect(x + 2, y + 2, 14, ch - 4);
        text(g, `${c + 1}-${d + 1}`, x + cw / 2 + 6, y + ch / 2 + 1, 40, '#1b1c1d', 'bold', 'center');
      }
  });
}

/** Floor boarding mark beside a door: green chevrons towards the door, a keep-clear stripe. */
function boardMarkTex() {
  return tex(256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.globalAlpha = 0.92;
    g.fillStyle = LC;
    for (let i = 0; i < 3; i++) {
      const y = 40 + i * 62;
      g.beginPath();
      g.moveTo(w * 0.2, y + 40);
      g.lineTo(w * 0.5, y);
      g.lineTo(w * 0.8, y + 40);
      g.lineTo(w * 0.68, y + 40);
      g.lineTo(w * 0.5, y + 16);
      g.lineTo(w * 0.32, y + 40);
      g.closePath();
      g.fill();
    }
    g.globalAlpha = 1;
    grain(g, w, h, 400, 0.15);
  });
}

// ------------------------------------------------------------------ furniture faces
function binTex() {
  return tex(512, 256, (g, w, h) => {
    g.fillStyle = '#8e9296';
    g.fillRect(0, 0, w, h);
    const labels: [string, string][] = [['일반', '#5a5d60'], ['캔·병', '#2f6fb0'], ['종이', '#3f8f4a']];
    labels.forEach(([s, c], i) => {
      const x = 16 + i * ((w - 32) / 3);
      const cw = (w - 32) / 3 - 12;
      g.fillStyle = c;
      g.fillRect(x, 20, cw, 60);
      text(g, s, x + cw / 2, 50, 32, '#fff', 'bold', 'center');
      g.fillStyle = '#16181a';
      g.beginPath();
      g.ellipse(x + cw / 2, 140, cw * 0.32, 26, 0, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = 'rgba(255,255,255,0.15)';
    for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h);
    grain(g, w, h, 800, 0.08);
  });
}

function hoseTex() {
  return tex(256, 384, (g, w, h) => {
    g.fillStyle = '#c3221b';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7d120e';
    g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = '#e9e9e4';
    g.fillRect(30, 40, w - 60, 80);
    text(g, '소화전', w / 2, 80, 48, '#c3221b', 'bold', 'center');
    text(g, '소화기', w / 2, 200, 40, '#fff', 'bold', 'center');
    text(g, '비상시 문을 여십시오', w / 2, 250, 20, '#ffe0dc', 'normal', 'center');
    g.fillStyle = '#d8d8d8';
    g.fillRect(w - 50, h / 2 - 30, 14, 60);
    grain(g, w, h, 600, 0.08);
  });
}

function stripTex() {
  return tex(256, 16, (g, w, h) => {
    g.fillStyle = '#1a1a1a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff8ea';
    for (let x = 4; x < w; x += 16) g.fillRect(x, 4, 10, h - 8);
  });
}

// ------------------------------------------------------------------ assembly
interface Rect { cx: number; cz: number; yaw: number; hx: number; hz: number }
interface SpaceLike extends Rect { kind: number; y0: number; y1: number; clear: number }
type ToWorld = (s: Rect, lx: number, lz: number) => [number, number];
interface BuilderLike { box(x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, uvScale?: number): void; extra: THREE.BufferGeometry[] }

export interface KitCtx {
  plat: SpaceLike;
  conc: SpaceLike;
  stairs: SpaceLike[];
  wells: Rect[];
  toWorld: ToWorld;
  yPlatform: number;
  hPlatform: number;
  yConcourse: number;
  steel: BuilderLike;
  dark: BuilderLike;
  /** Make a box solid: space, level (0 concourse, 1 platform), centre, half sizes, top height. */
  solid?: (s: Rect, level: number, lx: number, lz: number, hx: number, hz: number, top: number) => void;
  /** The station and the line of this platform; `pair` = the AREX / Gyeongui-Jungang hall (one line per track). */
  info: { def: StationDef; ln: StationLine; L: LineDef; pair: boolean; run?: [number, number]; toNext?: [boolean, boolean] };
  /** Concourse column rows (local x); default ±5.5. */
  colRows?: number[];
  /** Half width of the platform and concourse columns (their claddings differ by station). */
  platColR?: number;
  concColR?: number;
  /** Points where no column stands (gate lines). */
  skip?: (x: number, z: number) => boolean;
  /**
   * Lay out only: the solid boxes and the shared steel / dark builders, no faces (no canvas, no
   * materials, no meshes of its own). The stations' data run, and a hall's neighbours.
   */
  bare?: boolean;
}

/** Textured planes merged per material (`none`: kept nowhere, for a bare layout). */
class Planes {
  constructor(private none = false) {}
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, yaw: number, opts: { flat?: boolean; uv?: [number, number, number, number]; tilt?: number } = {}) {
    if (this.none) return;
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed();
    if (opts.uv) {
      const [u0, v0, u1, v1] = opts.uv;
      const a = g.getAttribute('uv') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) a.setXY(i, u0 + a.getX(i) * (u1 - u0), v0 + a.getY(i) * (v1 - v0));
    }
    if (opts.flat) g.rotateX(-Math.PI / 2);
    if (opts.tilt) g.rotateX(opts.tilt);
    g.rotateY(yaw).translate(x, y, z);
    this.addGeo(mat, g);
  }
  addGeo(mat: THREE.Material, g: THREE.BufferGeometry) {
    if (this.none) return;
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
  }
  meshes(): THREE.Mesh[] {
    const out: THREE.Mesh[] = [];
    for (const [m, gs] of this.parts) {
      const g = gs.length === 1 ? gs[0] : mergeNonIndexed(gs);
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m);
      mesh.matrixAutoUpdate = false;
      out.push(mesh);
    }
    return out;
  }
}

function mergeNonIndexed(gs: THREE.BufferGeometry[]) {
  let n = 0;
  for (const g of gs) n += g.getAttribute('position').count;
  const pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of gs) {
    const c = g.getAttribute('position').count;
    pos.set(g.getAttribute('position').array as Float32Array, o * 3);
    nrm.set(g.getAttribute('normal').array as Float32Array, o * 3);
    uv.set(g.getAttribute('uv').array as Float32Array, o * 2);
    o += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const lit = (map: THREE.Texture, glow: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(glow, glow, glow), roughness: 0.45, ...extra });

/**
 * Lay the furniture out. Returns meshes to add to the station group and a per-frame update
 * (the arrival boards change as trains come and go).
 */
export function furnish(k: KitCtx): { meshes: THREE.Object3D[]; update(dt: number, arriving?: boolean[]): void } {
  const bare = !!k.bare;
  if (!bare) initKitFaces();
  const P = new Planes(bare);
  // (a bare layout makes no faces: one placeholder stands for every texture and material)
  const face = <T,>(make: () => T, none: T): T => (bare ? none : make());
  const { plat, conc, toWorld, steel, dark } = k;
  const { def, ln, L } = k.info;
  const arex = k.info.pair;
  LC = arex ? AREX : L.color;
  BADGE = arex ? 'A' : L.badge;
  const coming = '열차 진입 중 · 한 걸음 물러서 주세요';
  // Arrival indicators: two messages per side, swapped as trains come and go.
  const pids = bare ? [[NOTEX, NOTEX], [NOTEX, NOTEX]] : arex ? [
    [pidsTex('공항철도', '인천공항2터미널행', '전역 출발'), pidsTex('공항철도', '인천공항2터미널행', '열차 진입 중 · 한 걸음 물러서 주세요')],
    [pidsTex('경의중앙', '용산행', '3분 후 도착'), pidsTex('경의중앙', '용산행', '열차 진입 중 · 한 걸음 물러서 주세요')],
  ] : ln.n === 2 ? [
    [pidsTex('내선순환', '성수행', '전역 출발'), pidsTex('내선순환', '성수행', coming)],
    [pidsTex('외선순환', '신도림행', '2분 후 도착'), pidsTex('외선순환', '신도림행', coming)],
  ] : [
    [pidsTex(L.ko, L.dest[1], '전역 출발'), pidsTex(L.ko, L.dest[1], coming)],
    [pidsTex(L.ko, L.dest[0], '3분 후 도착'), pidsTex(L.ko, L.dest[0], coming)],
  ];
  // Which track's trains run towards `next` (from where the next station really lies).
  const toNext = k.info.toNext ?? [true, false];
  const run = k.info.run ?? [1, -1];
  if (!arex && toNext[0] === toNext[1]) toNext[1] = !toNext[0];
  if (!arex && !toNext[0]) pids.reverse();
  const pidsMats = pids.map((p) => face(() => lit(p[0], 1.0, { roughness: 0.3 }), NOMAT));
  const yP = k.yPlatform, yC = k.yConcourse;
  const nearWell = (s: Rect, lz: number, pad: number) =>
    k.wells.some((w) => {
      const dx = w.cx - s.cx, dz = w.cz - s.cz;
      const wl = dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw);
      return Math.abs(lz - wl) < w.hz + pad;
    });
  const ads = face(() => ADS.map((_, i) => lit(adTex(i), 0.9)), [NOMAT]);
  const route = face(() => lit(arex ? stripMapTex(def.name) : ln.n === 2 ? routeMapTex(def.name) : lineStripTex(L, def.name), 0.75), NOMAT);
  const area = face(() => lit(areaMapTex(def, LC), 0.75), NOMAT);
  const frame = steel;
  let adN = 0;
  // A lightbox: steel frame box and the glowing print just in front of it, facing `yaw`.
  const lightbox = (mat: THREE.Material, w: number, h: number, x: number, y: number, z: number, yaw: number) => {
    frame.box(x, y, z, yaw, w + 0.08, h + 0.08, 0.06);
    P.add(mat, w, h, x + Math.sin(yaw) * 0.032, y, z + Math.cos(yaw) * 0.032, yaw);
  };

  // ---- concourse columns (±5.5 m, every 8 m): adverts towards the hall, maps / hose cabinets outside
  {
    const s = conc;
    for (let lz = -s.hz + 8; lz < s.hz - 4; lz += 8) {
      for (const sx of k.colRows ?? [-5.5, 5.5]) {
        const [x, z] = toWorld(s, sx, lz);
        if (k.wells.some((w) => Math.abs((x - w.cx) * Math.cos(w.yaw) - (z - w.cz) * Math.sin(w.yaw)) < w.hx + 1.0 && Math.abs((x - w.cx) * Math.sin(w.yaw) + (z - w.cz) * Math.cos(w.yaw)) < w.hz + 1.0)) continue;
        if (k.skip?.(x, z)) continue;
        // Facing the hall axis (towards local x = 0); a middle row alternates its faces.
        const dir = sx !== 0 ? Math.sign(sx) : (adN & 1 ? 1 : -1);
        const inward = s.yaw + (dir > 0 ? -Math.PI / 2 : Math.PI / 2);
        const [fx, fz] = toWorld(s, sx - dir * ((k.concColR ?? 0.35) + 0.01), lz);
        lightbox(ads[adN++ % ads.length], 0.6, 1.0, fx, yC + 1.55, fz, inward);
        const [ox, oz] = toWorld(s, sx + dir * ((k.concColR ?? 0.35) + 0.01), lz);
        const out = inward + Math.PI;
        if ((adN & 3) === 1) lightbox(area, 0.62, 0.4, ox, yC + 1.5, oz, out);
        else if ((adN & 3) === 3) {
          frame.box(ox, yC + 0.85, oz, out, 0.5, 0.74, 0.16);
          P.add(hose, 0.46, 0.7, ox + Math.sin(out) * 0.082, yC + 0.85, oz + Math.cos(out) * 0.082, out);
        }
      }
    }
    // Recycling bins against the columns' hall faces, every other bay.
    for (let lz = -s.hz + 12; lz < s.hz - 4; lz += 16) {
      for (const sx of k.colRows ? [] : [-1, 1].map((d) => d * (5.5 - (k.concColR ?? 0.35) - 0.45))) {
        const [x, z] = toWorld(s, sx, lz);
        if (k.wells.some((w) => Math.hypot(x - w.cx, z - w.cz) < Math.max(w.hx, w.hz) + 0.8)) continue;
        const face = s.yaw + (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
        steel.box(x, yC + 0.5, z, face, 0.9, 1.0, 0.42);
        k.solid?.(s, 0, sx, lz, 0.24, 0.48, yC + 1.0);
        P.add(bin, 0.86, 0.43, x + Math.sin(face) * 0.212, yC + 0.75, z + Math.cos(face) * 0.212, face);
      }
    }
    // Route map and area map on the concourse ends (free-standing boards).
    for (const end of [-1, 1]) {
      const lz = end * (s.hz - 2.5);
      const [x, z] = toWorld(s, 0, lz);
      const yaw = s.yaw + (end > 0 ? Math.PI : 0);
      lightbox(end > 0 ? route : area, 1.6, 1.0, x, yC + 1.5, z, yaw);
      steel.box(x, yC + 0.5, z, yaw, 0.08, 1.0, 0.08);
      k.solid?.(s, 0, 0, lz, 0.85, 0.1, yC + 2.0);
    }
  }

  // ---- platform
  {
    const s = plat;
    const len = 2 * s.hz;
    const ncar = Math.floor(len / 20);
    const atlas = face(() => lit(doorNumberAtlas(), 0.6), NOMAT);
    const mark = face(() => new THREE.MeshStandardMaterial({ map: boardMarkTex(), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }), NOMAT);
    // Which way each track runs comes from the line's running side (toNext: track 0 runs towards
    // the next station); the pair hall has AREX on one side, Gyeongui-Jungang on the other.
    const D = directions(def, ln);
    const dirs = (arex
      ? [['디지털미디어시티 · 인천공항', "공항철도  AREX  ·  Incheon Int'l Airport"], ['서강대 · 용산', '경의중앙선  Gyeongui-Jungang  ·  Sogang Univ. · Yongsan']]
      : toNext[0] ? [D[1], D[0]] : [D[0], D[1]]
    ).map(([a, b]) => face(() => lit(directionTex(a, b), 0.7), NOMAT));
    for (const side of [-1, 1]) {
      const ex = side * edgeOf(s), IN = inOf(s);
      const face = s.yaw + (side * IN > 0 ? -Math.PI / 2 : Math.PI / 2); // towards the platform
      for (let c = 0; c < ncar; c++) {
        // Cars and doors numbered from the front of the train (the way it runs on this side).
        const fwd = run[side > 0 ? 0 : 1] > 0;
        const carNo = fwd ? ncar - 1 - c : c;
        for (let d = 0; d < 4; d++) {
          const doorNo = fwd ? 3 - d : d;
          const lz = -s.hz + c * 20 + (d + 0.5) * 5;
          // Number plate on the header band.
          const [nx, nz] = toWorld(s, ex - side * IN * 0.112, lz);
          P.add(atlas, 0.42, 0.21, nx, yP + 2.75, nz, face, { uv: [carNo / 10, 1 - (doorNo + 1) / 4, (carNo + 1) / 10, 1 - doorNo / 4] });
          // Boarding marks either side of the door, chevrons pointing at it.
          for (const off of [-0.75, 0.75]) {
            const [mx, mz] = toWorld(s, ex - side * IN * 1.1, lz + off);
            P.add(mark, 0.5, 0.7, mx, yP + 0.012, mz, face + Math.PI, { flat: true });
          }
        }
      }
      // Direction boards on the header between the name boards.
      for (let lz = -s.hz + 20; lz < s.hz - 2; lz += 20) {
        const [dx, dz] = toWorld(s, ex - side * IN * 0.112, lz);
        P.add(dirs[side > 0 ? 0 : 1], 2.1, 0.35, dx, yP + 3.25, dz, face);
      }
    }
    // Arrival indicators hanging over each platform edge, two-sided, along the platform.
    for (let lz = -s.hz + 15; lz < s.hz - 5; lz += 40) {
      for (const side of [-1, 1]) {
        const [x, z] = toWorld(s, side * (edgeOf(s) - inOf(s) * 1.8), lz);
        const m = pidsMats[side > 0 ? 0 : 1];
        dark.box(x, yP + 3.0, z, s.yaw, 1.7, 0.46, 0.12);
        for (const flip of [0, Math.PI]) P.add(m, 1.6, 0.4, x + Math.sin(s.yaw + flip) * 0.062, yP + 3.0, z + Math.cos(s.yaw + flip) * 0.062, s.yaw + flip);
        for (const r of [-0.6, 0.6]) {
          const [rx, rz] = toWorld(s, side * (edgeOf(s) - inOf(s) * 1.8) + r, lz);
          steel.box(rx, yP + (3.23 + k.hPlatform) / 2, rz, s.yaw, 0.03, k.hPlatform - 3.23, 0.03);
        }
      }
    }
    // Benches between the columns, back to back on the platform axis, and adverts / route maps on
    // the columns facing the doors.
    for (let lz = -s.hz + 6; lz < s.hz - 4; lz += 10) {
      if (sidePlat(s)) {
        // side platforms: adverts and route maps on the outer walls, benches along them
        for (const sx of [-1, 1]) {
          const inw = s.yaw + (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
          if (nearWell(s, lz, 1.5)) continue;
          const [ox, oz] = toWorld(s, sx * (s.hx - 0.03), lz);
          if ((Math.round((lz + s.hz) / 10) & 1) === 0) lightbox(ads[adN++ % ads.length], 1.6, 1.1, ox, yP + 1.7, oz, inw);
          else lightbox(route, 1.2, 0.76, ox, yP + 1.6, oz, inw);
          if (nearWell(s, lz + 5, 2.5) || lz + 5 > s.hz - 4) continue;
          const bxl = sx * (s.hx - 0.3);
          k.solid?.(s, 1, bxl, lz + 5, 0.26, 0.97, yP + 0.85);
          for (let j = 0; j < 4; j++) {
            const [bx, bz] = toWorld(s, bxl - sx * (j * 0.11 - 0.16), lz + 5);
            steel.box(bx, yP + 0.44, bz, inw, 1.9, 0.03, 0.09);
          }
          for (const e of [-0.8, 0.8]) {
            const [lx, lzz] = toWorld(s, bxl, lz + 5 + e);
            dark.box(lx, yP + 0.21, lzz, inw, 0.06, 0.42, 0.42);
          }
        }
        continue;
      }
      if (nearWell(s, lz, 1.2)) continue;
      for (const sx of [-2.6, 2.6]) {
        const out = s.yaw + (sx > 0 ? Math.PI / 2 : -Math.PI / 2);
        const [ox, oz] = toWorld(s, sx + Math.sign(sx) * ((k.platColR ?? 0.3) + 0.01), lz);
        if ((Math.round((lz + s.hz) / 10) & 1) === 0) lightbox(ads[adN++ % ads.length], 0.5, 0.9, ox, yP + 1.6, oz, out);
        else lightbox(route, 0.56, 0.36, ox, yP + 1.55, oz, out);
      }
      if (nearWell(s, lz + 5, 2.5) || lz + 5 > s.hz - 4) continue;
      for (const sx of [-1, 1]) {
        const face = s.yaw + (sx > 0 ? Math.PI / 2 : -Math.PI / 2);
        k.solid?.(s, 1, sx * 0.52, lz + 5, 0.24, 0.97, yP + 0.85);
        // Stainless seat of four slats, a low two-rail back, two dark cast legs.
        for (let j = 0; j < 4; j++) {
          const [bx, bz] = toWorld(s, sx * (0.38 + j * 0.11), lz + 5);
          steel.box(bx, yP + 0.44, bz, face, 1.9, 0.03, 0.09);
        }
        for (const ry of [0.62, 0.78]) {
          const [kx, kz] = toWorld(s, sx * 0.33, lz + 5);
          steel.box(kx, yP + ry, kz, face, 1.9, 0.05, 0.03);
        }
        for (const e of [-0.8, 0.8]) {
          const [lx, lzz] = toWorld(s, sx * 0.52, lz + 5 + e);
          dark.box(lx, yP + 0.21, lzz, face, 0.06, 0.42, 0.42);
          const [px2, pz2] = toWorld(s, sx * 0.33, lz + 5 + e);
          dark.box(px2, yP + 0.6, pz2, face, 0.05, 0.36, 0.04);
        }
      }
    }
  }

  // ---- stairs: LED strip under each handrail (the flights are lit at night), and CCTV domes
  const strip = face(() => {
    const stripT = stripTex();
    return new THREE.MeshStandardMaterial({ map: stripT, emissiveMap: stripT, emissive: new THREE.Color(1.6, 1.5, 1.35), roughness: 0.4 });
  }, NOMAT);
  for (const s of bare ? [] : k.stairs) {
    for (const sx of [-1, 1]) {
      const a = toWorld(s, sx * (s.hx - 0.1), -s.hz), b = toWorld(s, sx * (s.hx - 0.1), s.hz);
      const ya = s.y0 + 0.82, yb = s.y1 + 0.82;
      const L = Math.hypot(b[0] - a[0], b[1] - a[1], yb - ya);
      const yaw = s.yaw + (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const slope = Math.atan2(yb - ya, 2 * s.hz);
      const g = new THREE.PlaneGeometry(L, 0.04).toNonIndexed();
      // Along the stair (local z) after the yaw turn, tilted with the flight.
      g.rotateZ(sx > 0 ? slope : -slope);
      g.rotateY(yaw).translate((a[0] + b[0]) / 2 - Math.sin(yaw) * -0.005, (ya + yb) / 2, (a[1] + b[1]) / 2);
      P.addGeo(strip, g);
    }
  }
  for (const [s, y, step] of [[conc, yC + conc.clear - 0.08, 16], [plat, yP + k.hPlatform - 0.08, 24]] as [SpaceLike, number, number][]) {
    for (let lz = -s.hz + step / 2; lz < s.hz; lz += step) {
      const [x, z] = toWorld(s, 0, lz);
      dark.box(x, y, z, s.yaw, 0.16, 0.1, 0.16);
    }
  }

  if (bare) return { meshes: [], update: () => {} };
  const meshes = P.meshes();
  // Arrival boards: cycle each side's message.
  let t = 0;
  const update = (dt: number, arriving: boolean[] = [false, false]) => {
    t += dt;
    for (let i = 0; i < 2; i++) {
      const phase = arriving[i] ? 1 : 0;
      const want = pids[i][phase];
      if (pidsMats[i].map !== want) {
        pidsMats[i].map = want;
        pidsMats[i].emissiveMap = want;
      }
    }
  };
  return { meshes, update };
}

let binT: THREE.Texture | null = null;
let hoseT: THREE.Texture | null = null;
const bin = new THREE.MeshStandardMaterial({ roughness: 0.4, metalness: 0.5 });
const hose = new THREE.MeshStandardMaterial({ roughness: 0.5 });
// (shared by every hall: a hall let go keeps them, render/station.ts disposeTree)
bin.userData.keep = hose.userData.keep = true;
/** Placeholders of a bare layout (never drawn). */
const NOTEX = new THREE.Texture();
const NOMAT = new THREE.MeshStandardMaterial();
/** Faces drawn lazily (canvas work only when a station is built). */
export function initKitFaces() {
  bin.map = binT ??= binTex();
  hose.map = hoseT ??= hoseTex();
  bin.needsUpdate = hose.needsUpdate = true;
}
