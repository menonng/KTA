// The kinds of shop front by trade: how it opens, what hangs on its walls, its light, its floor,
// what it puts out on the street. Trades of the whole city; nothing here names a street or a shop.
import { F, rng } from './tex';
import type { MB, P3 } from './geo';
import type { SignSheet, SignSpec } from './signs';
import type { Unit } from './data';

export interface Kind {
  /** Name of the trade, for the check page. */
  name: string;
  /** Opening: open the whole width, glass with an open door, a hatch counter, a door only, a shutter. */
  open: 'open' | 'glass' | 'hatch' | 'door' | 'shut';
  /** Walls of the room (texture layers), floor, tint of its light. */
  back: number;
  side: number;
  floor: number;
  light: string;
  /** Strength of the light (1: a shop). */
  glow?: number;
  frame: string;
  /** Tubes round the opening. */
  neon?: string;
  out: string[];
  /** Things inside, front to back. */
  inside?: string[];
  depth?: number;
  /** The room's furnishing (rooms.ts) and the makes of its glazing (joinery.ts). */
  set?: string;
  make?: string[];
}

export const KINDS: Record<string, Kind> = {
  phone: { name: '폰케이스·필름', open: 'open', back: F.CARDS, side: F.CARDS, floor: F.PANEL, light: '#ffffff', frame: '#8f1f55', neon: '#ffd7ec', out: ['spinner', 'cards', 'spinner'], inside: ['spinner', 'gondola'] },
  cosmetics: { name: '화장품', open: 'glass', back: F.BEAUTY, side: F.BEAUTY, floor: F.PANEL, light: '#ffffff', glow: 1.1, frame: '#e8e6e2', out: ['bin', 'banner', 'bin', 'banner'], inside: ['gondola', 'gondola'], depth: 3.4, make: ['bare', 'alu'] },
  clothes: { name: '옷', open: 'open', back: F.CLOTHES, side: F.CLOTHES, floor: F.FLOOR, light: '#ffe2b8', frame: '#5c4630', out: ['rail', 'dress', 'rail'], inside: ['rail', 'mannequin'] },
  accessory: { name: '액세서리·양말', open: 'open', back: F.PEGS, side: F.PEGS, floor: F.PANEL, light: '#fff2ea', frame: '#d98aa0', neon: '#ff7ab8', out: ['pegs', 'basket', 'pegs'], inside: ['pegs'] },
  shoes: { name: '신발', open: 'open', back: F.SHOES, side: F.SHOES, floor: F.FLOOR, light: '#fff0d8', frame: '#7a5a38', out: ['shoerack', 'shoerack'], inside: ['shoerack'] },
  bags: { name: '가방·모자', open: 'open', back: F.BAGS, side: F.BAGS, floor: F.FLOOR, light: '#ffe6c2', frame: '#4c3828', out: ['bagrail', 'basket'], inside: ['bagrail'] },
  claw: { name: '인형뽑기', open: 'open', back: F.PLUSH, side: F.LIT, floor: F.CHECK, light: '#b98cff', glow: 1.3, frame: '#3a1f63', neon: '#c86bff', out: [], inside: ['claw', 'claw', 'claw'] },
  photo: { name: '셀프사진관', open: 'open', back: F.STRIPS, side: F.LIT, floor: F.FLOOR, light: '#ff9ec0', glow: 1.2, frame: '#e2718f', out: [], inside: ['booth', 'mirror'], depth: 2.6 },
  estate: { name: '부동산', open: 'glass', back: F.PLASTER, side: F.PLASTER, floor: F.STONE, light: '#f4fbff', frame: '#a51e2a', out: [], inside: ['desk'], set: 'office', make: ['alu', 'bare'] },
  tarot: { name: '타로·사주', open: 'door', back: F.CURTAIN, side: F.CURTAIN, floor: F.CHECK, light: '#d9a0ff', glow: 0.7, frame: '#221a2a', out: ['fortune'] },
  stair: { name: '위층 계단', open: 'door', back: F.PLASTER, side: F.PLASTER, floor: F.GRANITE, light: '#fff0d0', glow: 0.6, frame: '#2d2d30', out: [], inside: ['stairs'], depth: 3 },
  basement: { name: '지하 계단', open: 'door', back: F.CLOTHES, side: F.PLASTER, floor: F.GRANITE, light: '#ffd9a0', glow: 0.8, frame: '#1f1d1b', out: ['rail'], inside: ['down'], depth: 3 },
  snack: { name: '분식·간식', open: 'hatch', back: F.MENU, side: F.PANEL, floor: F.CHECK, light: '#ffe9b8', glow: 1.2, frame: '#e0a81e', out: ['stool'], inside: ['cook'] },
  drink: { name: '음료 창구', open: 'hatch', back: F.DRINKS, side: F.PANEL, floor: F.CHECK, light: '#f4fbff', glow: 1.1, frame: '#f0ede6', out: ['board'], inside: ['cook'] },
  cafe: { name: '카페', open: 'glass', back: F.WINCAFE, side: F.PLANK, floor: F.FLOOR, light: '#ffd9a2', frame: '#3a2c20', out: ['table', 'board'], inside: ['table', 'desk'], depth: 3.4, set: 'cafe', make: ['timber', 'timber', 'steel', 'fold'] },
  food: { name: '음식점', open: 'glass', back: F.MENU, side: F.PLANK, floor: F.CHECK, light: '#ffe0b0', frame: '#6a3b22', out: ['board'], inside: ['table', 'table'], depth: 3.4, set: 'food', make: ['timber', 'steel', 'alu'] },
  bbq: { name: '고깃집', open: 'open', back: F.MENU, side: F.SHEET, floor: F.CONC, light: '#ffcf8e', frame: '#b5321f', neon: '#ff5a2a', out: ['drum', 'drum'], inside: ['drum', 'drum'], depth: 3.4 },
  pub: { name: '술집', open: 'glass', back: F.DRINKS, side: F.PLANK, floor: F.FLOOR, light: '#ffb765', glow: 0.8, frame: '#2b1b12', neon: '#ffb13b', out: ['board', 'stool'], inside: ['table', 'desk'], depth: 3.4, set: 'pub', make: ['timber', 'steel', 'fold'] },
  cvs: { name: '편의점', open: 'glass', back: F.DRINKS, side: F.BOXES, floor: F.PANEL, light: '#ffffff', glow: 1.3, frame: '#dfe4e6', out: ['table'], inside: ['gondola', 'gondola', 'desk'], depth: 3.6, set: 'cvs', make: ['alu'] },
  stationery: { name: '문구·팬시', open: 'open', back: F.BOXES, side: F.PEGS, floor: F.PANEL, light: '#ffffff', frame: '#3b8aa0', out: ['basket', 'plush', 'spinner'], inside: ['gondola'] },
  souvenir: { name: '기념품', open: 'open', back: F.BOXES, side: F.PEGS, floor: F.PANEL, light: '#ffffff', frame: '#b8862b', out: ['plush', 'basket', 'spinner'], inside: ['gondola'] },
  flowers: { name: '꽃집', open: 'open', back: F.CONC, side: F.PLANK, floor: F.CONC, light: '#fff3dc', frame: '#3c4d3a', out: ['bucket', 'bucket', 'bucket'], inside: ['bucket', 'desk'] },
  pet: { name: '반려동물', open: 'glass', back: F.BOXES, side: F.PLUSH, floor: F.PANEL, light: '#ffffff', frame: '#4c8f86', out: ['board'], inside: ['gondola', 'plush'] },
  piercing: { name: '피어싱', open: 'glass', back: F.PEGS, side: F.PANEL, floor: F.PANEL, light: '#ffffff', frame: '#1d1d20', neon: '#ffffff', out: ['board'], inside: ['desk'] },
  bakery: { name: '빵집', open: 'glass', back: F.TILE, side: F.TIMBER, floor: F.FLOOR, light: '#ffdca6', frame: '#6b4526', out: [], depth: 3.4, set: 'bakery', make: ['timber', 'timber', 'bare'] },
  wear: { name: '옷가게(유리)', open: 'glass', back: F.PLASTER, side: F.PLASTER, floor: F.FLOOR, light: '#ffecd0', frame: '#26272a', out: [], depth: 3.4, set: 'wear', make: ['steel', 'bare', 'timber'] },
  salon: { name: '미용실', open: 'glass', back: F.PLASTER, side: F.PLASTER, floor: F.PANEL, light: '#fff4e4', frame: '#e9e6df', out: [], depth: 3.4, set: 'salon', make: ['steel', 'alu', 'bare'] },
  pharmacy: { name: '약국', open: 'glass', back: F.BEAUTY, side: F.BEAUTY, floor: F.PANEL, light: '#ffffff', glow: 1.2, frame: '#e4e8e9', out: [], depth: 3.2, set: 'pharmacy', make: ['alu', 'bare'] },
  laundry: { name: '세탁소', open: 'glass', back: F.PANEL, side: F.PANEL, floor: F.CHECK, light: '#f6fbff', glow: 1.1, frame: '#dfe4e6', out: [], depth: 3.2, set: 'laundry', make: ['alu'] },
  books: { name: '책방·만화', open: 'glass', back: F.BOOKS, side: F.BOOKS, floor: F.FLOOR, light: '#ffe6bd', frame: '#3b4a3a', out: [], depth: 3.2, set: 'books', make: ['timber', 'steel'] },
  office: { name: '사무실·학원', open: 'glass', back: F.PLASTER, side: F.PLASTER, floor: F.PANEL, light: '#f6fbff', frame: '#9ea4a8', out: [], depth: 3.4, set: 'office', make: ['alu', 'bare', 'steel'] },
  grocer: { name: '채소·과일', open: 'glass', back: F.CVSGOODS, side: F.CVSGOODS, floor: F.CONC, light: '#ffffff', glow: 1.15, frame: '#d9dcdc', out: [], depth: 3.4, set: 'cvs', make: ['alu'] },
  shut: { name: '닫힌 가게', open: 'shut', back: F.CONC, side: F.CONC, floor: F.CONC, light: '#ffffff', frame: '#8d3a22', out: [] },
};

const COLS = ['#ece6da', '#d9c2a0', '#2c2f36', '#7090b0', '#f3f1ec', '#b9a08a', '#5a6a58', '#caa2a6', '#7a5c48', '#b8c2cc', '#3f4f6a', '#e0b06a', '#8e4a44', '#a8b89c'];
const BRIGHT = ['#7a5bb0', '#e4713a', '#3f8fc4', '#dfe3e8', '#2f3036', '#78b04c', '#d64a5a', '#f0eee8'];

export interface Out {
  mb: MB;
  sg: MB;
  gl: MB;
  sheet: SignSheet;
  r: () => number;
  /** Height of the ground at (u, o) of the frame. */
  ground: (u: number, o: number) => number;
  /** A solid thing the player walks round or steps on: u, o, half width, half depth, top. */
  solid: (u: number, o: number, hw: number, hd: number, top: number) => void;
}
const pick = <T,>(r: () => number, a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];

export function sign(o: Out, s: SignSpec, u0: number, y0: number, at: number, glow: number, dir = 1) {
  const q = o.sheet.get(s);
  o.sg.m({ l: q.l, glow }).face(u0, y0, u0 + s.w, y0 + s.h, at, q.t, dir);
}
/** Letters standing off a band: the picture cut out, stacked 5 cm deep. */
export function letters(o: Out, t: string, u: number, y: number, at: number, w: number, h: number, ink: string, glow: number, t2?: string) {
  const wide = Math.min(w, h * (t.length * (/[가-힣]/.test(t) ? 0.95 : 0.66)));
  const q = o.sheet.get({ t, t2, w: wide, h, bg: ink, ink, k: 'letters' });
  for (let i = 0; i < 4; i++) o.sg.m({ l: q.l, glow: i === 3 ? glow : glow * 0.4, ao: i === 3 ? 1 : 0.5 }).face(u - wide / 2, y - h / 2, u + wide / 2, y + h / 2, at + 0.015 + i * 0.014, q.t);
}

// ---- garments --------------------------------------------------------------------------------
/** A garment seen from the front, hung at (0, y): shoulders, sleeves, body, a little belly. */
export function garment(m: MB, y: number, len: number, c: string, dress: boolean) {
  m.m({ l: F.CLOTH, c });
  const s = 0.2, hem = dress ? 0.27 : 0.21, z = 0.06;
  m.quad([-s, y - 0.05, 0], [0, y - 0.12, z], [0, y, z * 0.6], [-0.07, y, 0]).quad([0, y - 0.12, z], [s, y - 0.05, 0], [0.07, y, 0], [0, y, z * 0.6]);
  const w = y - 0.36;
  m.quad([-s * 0.86, w, 0], [0, w, z * 1.2], [0, y - 0.12, z], [-s, y - 0.05, 0]).quad([0, w, z * 1.2], [s * 0.86, w, 0], [s, y - 0.05, 0], [0, y - 0.12, z]);
  // the skirt or the body's fall, in four folds
  for (let i = 0; i < 4; i++) {
    const a = -1 + i / 2, b = a + 0.5, za = i % 2 ? 0.02 : z, zb = i % 2 ? z : 0.02;
    m.quad([a * hem, y - len, za], [b * hem, y - len, zb], [b * s * 0.86, w, zb], [a * s * 0.86, w, za], undefined, [0.7, 0.75, 1, 1]);
  }
  for (const d of [-1, 1]) {
    const q: P3[] = [[d * (s + 0.09), y - 0.42, 0.01], [d * (s - 0.02), y - 0.44, 0.02], [d * (s - 0.03), y - 0.12, 0.03], [d * s, y - 0.05, 0]];
    if (d > 0) q.reverse();
    m.quad(q[0], q[1], q[2], q[3]);
  }
}
/** Garments side on along a rail from u0 to u1 at height y. */
function row(m: MB, r: () => number, u0: number, u1: number, y: number, bright: boolean, o = 0) {
  let c = '#ffffff', left = 0, len = 0.7;
  for (let u = u0; u < u1; u += 0.055 + r() * 0.02) {
    if (left-- <= 0) (c = pick(r, bright ? BRIGHT : COLS)), (left = Math.floor(r() * 3)), (len = 0.62 + r() * 0.42);
    const t = 0.026, b = o + 0.2 + r() * 0.03, k = o - 0.2;
    m.m({ l: F.CLOTH, c });
    // edge towards the street: sloping shoulder, sleeve, side seam
    m.quad([u - t, y - 0.1, b], [u + t, y - 0.1, b], [u + 0.01, y, o], [u - 0.01, y, o]);
    m.quad([u - t * 1.4, y - 0.48, b + 0.05], [u + t * 1.4, y - 0.48, b + 0.05], [u + t, y - 0.1, b], [u - t, y - 0.1, b]);
    m.quad([u - t, y - len, b], [u + t, y - len, b], [u + t, y - 0.48, b + 0.01], [u - t, y - 0.48, b + 0.01], undefined, [0.6, 0.6, 0.9, 0.9]);
    for (const d of [-1, 1]) {
      const x = u + d * t;
      m.side(x, y - len, y - 0.1, k, b, d, undefined, [0.5, 0.85]);
    }
  }
}

type Put = (o: Out, w: number) => void;
/** What stands about: each drawn about u = 0, its back at o = 0, on y = 0. [width, put, depth, top] */
export const GOODS: Record<string, [number, Put, number, number]> = {
  rail: [1.3, (o) => {
    const { mb: m, r } = o, y = 1.5;
    m.m({ l: F.METAL, c: '#c9ccd0' });
    for (const s of [-0.62, 0.62]) m.bar([s, 0.05, 0.25], [s, y, 0.25], 0.012).bar([s, 0.05, 0.02], [s, 0.05, 0.48], 0.013);
    m.bar([-0.62, y, 0.25], [0.62, y, 0.25], 0.013);
    row(m, r, -0.56, 0.56, y, r() < 0.35, 0.25);
    m.sub(r() < 0.5 ? -0.45 : 0.42, 0, 0.5, 0, () => garment(m, y - 0.02, 0.66, pick(r, COLS), false));
    // the price card
    m.sub(0, 0, 0.5, 0, () => m.m({ l: F.LIT, c: '#fff6d8', glow: 0.4 }).box(-0.13, y + 0.02, -0.01, 0.13, y + 0.2, 0));
    m.m({ l: F.LIT, c: '#c2202c' }).face(-0.08, y + 0.08, 0.08, y + 0.14, 0.505);
  }, 0.55, 1.55],
  dress: [0.62, (o) => {
    const { mb: m, r } = o, y = 1.62;
    m.m({ l: F.METAL, c: '#efeeea' }).bar([0, 0.02, 0.2], [0, y, 0.2], 0.014).rings(0, 0.2, [[0, 0.17, 0.17], [0.025, 0.17, 0.17], [0.03, 0.01, 0.01]], 10);
    m.sub(0, 0, 0.22, 0, () => garment(m, y, 1.1 + r() * 0.15, pick(r, COLS), true));
  }, 0.4, 1.6],
  mannequin: [0.6, (o) => {
    const { mb: m, r } = o, c = pick(r, COLS);
    m.m({ l: F.METAL, c: '#3a3a3c' }).bar([0, 0, 0.2], [0, 0.85, 0.2], 0.016).rings(0, 0.2, [[0, 0.16, 0.16], [0.02, 0.16, 0.16], [0.03, 0.01, 0.01]], 10);
    m.m({ l: F.CLOTH, c }).rings(0, 0.2, [[0.72, 0.23, 0.17], [0.95, 0.17, 0.12], [1.12, 0.14, 0.1], [1.33, 0.18, 0.13], [1.45, 0.19, 0.1], [1.52, 0.08, 0.06]], 10);
    m.m({ l: F.CLOTH, c: '#e9dcc8' }).rings(0, 0.2, [[1.52, 0.07, 0.055], [1.6, 0.055, 0.05], [1.605, 0.001, 0.001]], 8);
  }, 0.4, 1.6],
  spinner: [0.62, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#d6d8da' }).bar([0, 0, 0.3], [0, 1.72, 0.3], 0.02).rings(0, 0.3, [[0, 0.24, 0.24], [0.03, 0.24, 0.24], [0.04, 0.02, 0.02]], 8);
    const turn = r() * 1;
    for (let t = 0; t < 5; t++)
      for (let i = 0; i < 6; i++)
        m.sub(0, 0, 0.3, turn + (i * Math.PI) / 3, () => {
          for (const x of [-0.075, 0.075]) {
            const u = Math.floor(r() * 16) / 16, v = 1 - (Math.floor(r() * 5) + 1) * 0.2;
            m.m({ l: F.CARDS, ao: 0.9 }).quad([x - 0.065, 0.28 + t * 0.29, 0.25], [x + 0.065, 0.28 + t * 0.29, 0.25], [x + 0.065, 0.54 + t * 0.29, 0.19], [x - 0.065, 0.54 + t * 0.29, 0.19], [[u, v], [u + 0.0625, v], [u + 0.0625, v + 0.19], [u, v + 0.19]]);
          }
          m.m({ l: F.METAL, c: '#7e8286', ao: 0.5 }).face(-0.13, 0.28 + t * 0.29, 0.13, 0.55 + t * 0.29, 0.12);
        });
    m.m({ l: F.LIT, c: '#f7d44c', glow: 0.5 }).box(-0.2, 1.74, 0.28, 0.2, 1.92, 0.31);
    m.m({ l: F.LIT, c: '#27272b' }).face(-0.15, 1.79, 0.15, 1.87, 0.315);
  }, 0.6, 1.8],
  cards: [1.1, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#e6e6e4' });
    for (const s of [-0.52, 0.52]) m.bar([s, 0, 0.12], [s, 1.85, 0.12], 0.014).bar([s, 0.02, -0.02], [s, 0.02, 0.4], 0.014);
    m.m({ l: F.METAL, c: '#bfc3c6', ao: 0.7 }).face(-0.52, 0.3, 0.52, 1.82, 0.1);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 9; i++) {
        const u = (Math.floor(r() * 16) + 0.03) / 16, v = 1 - (Math.floor(r() * 5) + 1) * 0.2, x = -0.5 + i * 0.112, z = 0.17 + r() * 0.09;
        m.m({ l: F.CARDS }).face(x, 0.34 + j * 0.3, x + 0.104, 0.61 + j * 0.3, z, [u, v, u + 0.056, v + 0.18]);
        m.m({ l: F.CARDS, ao: 0.6 }).side(x + 0.104, 0.34 + j * 0.3, 0.61 + j * 0.3, 0.1, z, 1, [u, v, u + 0.056, v + 0.18]).side(x, 0.34 + j * 0.3, 0.61 + j * 0.3, 0.1, z, -1, [u, v, u + 0.056, v + 0.18]);
      }
  }, 0.4, 1.8],
  pegs: [1.0, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#f4f0ec' }).box(-0.5, 0, 0, 0.5, 0.12, 0.36).box(-0.5, 0.12, 0, 0.5, 1.7, 0.05, '', { m: { l: F.PEGS }, t: [0, 0.1, 0.5, 0.9] });
    const u = r();
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 12; i++) {
        const x = -0.48 + i * 0.08, a = Math.floor(r() * 14) / 15.06 + 0.006, v = j % 2 ? 0.79 : 0.18, z = 0.14 + r() * 0.12;
        m.m({ l: F.PEGS }).face(x, 0.16 + j * 0.39, x + 0.072, 0.5 + j * 0.39, z, [a, v, a + 0.055, v + 0.19]);
        m.m({ l: F.CLOTH, c: pick(r, ['#f3b8c4', '#f6e3a1', '#9fd0c8', '#c3b3e0', '#ffffff']), ao: 0.75 }).side(x + 0.072, 0.18 + j * 0.39, 0.48 + j * 0.39, 0.05, z, 1);
      }
    void u;
  }, 0.4, 1.7],
  bin: [0.86, (o) => {
    const { mb: m, r } = o, c = pick(r, ['#c8343f', '#f4f1ec', '#f2b8c6', '#e9c04a']);
    m.m({ l: F.METAL, c: '#26262a' });
    for (const s of [-0.36, 0.36]) m.box(s - 0.03, 0, 0.1, s + 0.03, 0.08, 0.45);
    m.m({ l: F.PANEL, c }).box(-0.41, 0.08, 0.05, 0.41, 0.78, 0.52);
    m.m({ l: F.LIT, c: c === '#f4f1ec' || c === '#f2b8c6' ? '#c8343f' : '#ffffff', glow: 0.2 }).face(-0.28, 0.34, 0.28, 0.58, 0.525).face(-0.2, 0.2, 0.2, 0.25, 0.525);
    // boxes and tubes standing in the tray, higher behind
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 7; i++) {
        const x = -0.38 + i * 0.11, z = 0.12 + j * 0.13, h = 0.1 + r() * 0.07 + (2 - j) * 0.07, q = Math.floor(r() * 5) / 5;
        m.m({ l: F.BOXES }).box(x, 0.78, z, x + 0.095, 0.78 + h, z + 0.09, 'db', { m: { l: F.BOXES }, t: [r() * 0.8, q + 0.02, r() * 0.8 + 0.12, q + 0.18] });
      }
    m.m({ l: F.PANEL, c }).box(-0.41, 0.78, 0.02, 0.41, 1.28, 0.05);
    m.m({ l: F.LIT, c: '#ffffff', glow: 0.5 }).face(-0.34, 1.02, 0.34, 1.22, 0.055);
    m.m({ l: F.LIT, c: '#c2202c', glow: 0.3 }).face(-0.24, 1.07, 0.24, 1.17, 0.058);
  }, 0.55, 0.95],
  basket: [0.8, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.PLANK, c: '#c79a62' }).box(-0.38, 0, 0.02, 0.38, 0.62, 0.5);
    for (let i = 0; i < 26; i++) {
      const x = -0.32 + r() * 0.6, z = 0.08 + r() * 0.34, h = 0.62 + r() * 0.1, c = pick(r, ['#f3b8c4', '#f6e3a1', '#9fd0c8', '#c3b3e0', '#ffffff', '#3a3d44', '#e4795f', '#7fa6d8']);
      m.sub(x, h, z, r() * 3, () => m.m({ l: F.CLOTH, c }).box(-0.07, -0.05, -0.05, 0.07, 0.035, 0.05, 'd'));
    }
    m.m({ l: F.LIT, c: '#fff3c4', glow: 0.4 }).box(-0.16, 0.74, 0.03, 0.16, 0.98, 0.045);
    m.m({ l: F.LIT, c: '#c2202c' }).face(-0.12, 0.82, 0.12, 0.91, 0.05);
  }, 0.5, 0.8],
  shoerack: [1.1, (o) => {
    const { mb: m, r } = o;
    for (let j = 0; j < 4; j++) {
      const y = 0.22 + j * 0.34, z = 0.42 - j * 0.1;
      m.m({ l: F.PLANK, c: '#d3a368' }).box(-0.54, y - 0.025, z - 0.3, 0.54, y, z);
      for (let i = 0; i < 6; i++) {
        const c = pick(r, ['#f4f2ee', '#26282c', '#c98f5e', '#e5dccb', '#b0404a', '#5f7fa6', '#7a5a45']);
        for (const d of [-0.045, 0.045]) {
          const x = -0.45 + i * 0.18 + d;
          m.m({ l: F.METAL, c: '#efece6' }).box(x - 0.036, y, z - 0.27, x + 0.036, y + 0.025, z - 0.01, 'd');
          m.m({ l: F.CLOTH, c }).quad([x - 0.034, y + 0.025, z - 0.012], [x + 0.034, y + 0.025, z - 0.012], [x + 0.03, y + 0.075, z - 0.09], [x - 0.03, y + 0.075, z - 0.09]);
          m.quad([x - 0.03, y + 0.075, z - 0.09], [x + 0.03, y + 0.075, z - 0.09], [x + 0.03, y + 0.12, z - 0.18], [x - 0.03, y + 0.12, z - 0.18]);
          m.side(x + 0.035, y + 0.025, y + 0.09, z - 0.26, z - 0.06, 1).side(x - 0.035, y + 0.025, y + 0.09, z - 0.26, z - 0.06, -1);
        }
      }
    }
    m.m({ l: F.PLANK, c: '#b9854e' });
    for (const s of [-0.55, 0.55]) m.box(s - 0.015, 0, 0.0, s + 0.015, 1.35, 0.14).box(s - 0.015, 0, 0.14, s + 0.015, 0.6, 0.42);
  }, 0.45, 1.3],
  bagrail: [1.2, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#2b2b2d' });
    for (const s of [-0.58, 0.58]) m.bar([s, 0.03, 0.22], [s, 1.62, 0.22], 0.014).bar([s, 0.03, 0], [s, 0.03, 0.46], 0.014);
    for (const [y, z] of [[1.6, 0.22], [0.9, 0.3]]) {
      m.m({ l: F.METAL, c: '#2b2b2d' }).bar([-0.58, y, z], [0.58, y, z], 0.012);
      for (let i = 0; i < 6; i++) {
        const x = -0.47 + i * 0.19, c = pick(r, ['#efe7d8', '#2b2d31', '#a8793f', '#5a6b4c', '#c8b089', '#8c3f3b', '#3d4f6d', '#d48c94']), h = 0.24 + r() * 0.1;
        m.m({ l: F.CLOTH, c }).bar([x - 0.05, y - 0.22, z], [x, y, z], 0.007).bar([x + 0.05, y - 0.22, z], [x, y, z], 0.007);
        m.sub(x, y - 0.22, z, (r() - 0.5) * 0.9, () => m.m({ l: F.CLOTH, c }).box(-0.12, -h, -0.05, 0.12, 0, 0.05).m({ l: F.CLOTH, c, ao: 0.75 }).box(-0.08, -h * 0.85, 0.05, 0.08, -h * 0.45, 0.075, 'b'));
      }
    }
  }, 0.45, 1.6],
  gondola: [1.2, (o) => {
    const { mb: m, r } = o, l = pick(r, [F.BEAUTY, F.BOXES]);
    m.m({ l: F.PANEL, c: '#f3f1ee', glow: 0.35 }).box(-0.55, 0, 0, 0.55, 0.2, 0.5);
    for (let j = 0; j < 3; j++) {
      const z = 0.5 - j * 0.14, y = 0.2 + j * 0.34, k = l === F.BEAUTY ? 6 : 5, v = Math.floor(r() * k) / k;
      m.m({ l, glow: 0.8 }).face(-0.55, y, 0.55, y + 0.3, z, [0, v + 0.01, 0.55, v + 1 / k - 0.01]);
      m.m({ l: F.PANEL, glow: 0.35 }).flat(-0.55, 0.55, z - 0.14, z, y + 0.3).side(-0.55, y, y + 0.3, 0, z, -1).side(0.55, y, y + 0.3, 0, z, 1);
    }
  }, 0.55, 1.3],
  claw: [0.92, (o) => {
    const { mb: m, r } = o, c = pick(r, ['#e2598b', '#6a4fc0', '#f0c23c', '#46b0c8']);
    m.m({ l: F.PANEL, c, glow: 0.5 }).box(-0.42, 0, 0, 0.42, 0.72, 0.8);
    m.m({ l: F.METAL, c: '#1d1b22' }).box(-0.3, 0.12, 0.8, 0.05, 0.42, 0.82, 'b').box(-0.36, 0.72, 0.8, 0.36, 0.8, 0.94);
    m.m({ l: F.LIT, c: '#ff4a4a', glow: 1.5 }).box(0.12, 0.8, 0.85, 0.2, 0.84, 0.91).m({ l: F.METAL, c: '#111111' }).bar([-0.15, 0.8, 0.88], [-0.15, 0.95, 0.88], 0.014);
    m.m({ l: F.PLUSH, glow: 1.3 }).face(-0.4, 0.8, 0.4, 1.25, 0.72, [0.1, 0, 0.9, 0.45]).face(-0.4, 1.0, 0.4, 1.7, 0.05, [0, 0.4, 0.8, 1]);
    m.m({ l: F.PLUSH, glow: 1.1 }).flat(-0.4, 0.4, 0.05, 0.72, 1.18);
    m.m({ l: F.METAL, c: '#e6e6ea', glow: 0.4 });
    for (const s of [-0.4, 0.4]) for (const z of [0.03, 0.77]) m.bar([s, 0.72, z], [s, 1.72, z], 0.02);
    m.bar([0, 1.72, 0.4], [0, 1.5, 0.4], 0.012).rings(0, 0.4, [[1.42, 0.05, 0.05], [1.5, 0.03, 0.03]], 6);
    for (let i = 0; i < 3; i++) m.bar([0, 1.43, 0.4], [Math.sin(i * 2.1) * 0.09, 1.33, 0.4 + Math.cos(i * 2.1) * 0.09], 0.007);
    m.m({ l: F.LIT, c, glow: 1.6 }).box(-0.42, 1.72, 0, 0.42, 1.96, 0.8);
    const a = m.at;
    o.gl.frame(a.ox, a.oz, a.nx, a.nz, a.y0).m({ l: F.LIT }).face(-0.4, 0.72, 0.4, 1.72, 0.79);
  }, 0.95, 1.9],
  booth: [1.5, (o) => {
    const { mb: m } = o;
    m.m({ l: F.PANEL, c: '#f7a8c0', glow: 0.7 }).box(-0.72, 0, 0, 0.72, 2.05, 0.9);
    m.m({ l: F.STRIPS, glow: 1.2 }).face(-0.68, 0.6, -0.06, 1.95, 0.905, [0, 0, 0.5, 1]);
    m.m({ l: F.METAL, c: '#17161a' }).face(0.02, 0.25, 0.68, 1.95, 0.904);
    m.m({ l: F.CURTAIN, c: '#d3486f', glow: 0.5 }).face(0.3, 0.45, 0.7, 1.95, 0.93, [0, 0, 0.6, 1]);
    m.m({ l: F.LIT, c: '#fff4e0', glow: 2 }).face(0.04, 1.2, 0.28, 1.9, 0.906);
    m.m({ l: F.LIT, c: '#ff5f9a', glow: 2 }).box(-0.72, 2.05, 0.02, 0.72, 2.25, 0.92);
  }, 0.95, 2.2],
  mirror: [0.7, (o) => {
    const { mb: m } = o;
    m.m({ l: F.PANEL, c: '#cf2f66', glow: 0.4 }).box(-0.3, 0, 0, 0.3, 1.1, 0.35);
    m.m({ l: F.METAL, c: '#101014' }).face(-0.18, 0.75, 0.18, 1.0, 0.355).m({ l: F.LIT, c: '#bfe6ff', glow: 1 }).face(-0.15, 0.78, 0.15, 0.97, 0.36);
    m.m({ l: F.WINDOW, glow: 0.4 }).face(-0.28, 1.2, 0.28, 1.9, 0.03, [0.2, 0.1, 0.5, 0.5]);
    for (let i = 0; i < 8; i++) m.m({ l: F.LIT, c: '#fff0c8', glow: 4 }).box(-0.31 + (i % 2) * 0.59, 1.22 + Math.floor(i / 2) * 0.2, 0.03, -0.28 + (i % 2) * 0.59, 1.26 + Math.floor(i / 2) * 0.2, 0.06);
  }, 0.4, 1.1],
  desk: [1.5, (o) => {
    const { mb: m } = o;
    m.m({ l: F.PLANK, c: '#b98d5c', glow: 0.35 }).box(-0.7, 0, 0.1, 0.7, 0.98, 0.6);
    m.m({ l: F.PANEL, c: '#f5f3ef', glow: 0.35 }).box(-0.74, 0.98, 0.06, 0.74, 1.02, 0.64);
    m.m({ l: F.METAL, c: '#1c1d20' }).box(-0.5, 1.02, 0.3, -0.18, 1.3, 0.34).m({ l: F.LIT, c: '#cfe4f4', glow: 0.8 }).face(-0.48, 1.06, -0.2, 1.28, 0.345);
    m.m({ l: F.BOXES, glow: 0.7 }).box(0.1, 1.02, 0.35, 0.55, 1.22, 0.55, 'd');
  }, 0.65, 1.02],
  table: [1.0, (o) => {
    const { mb: m } = o;
    m.m({ l: F.PLANK, c: '#c39a66' }).rings(0, 0.45, [[0.7, 0.34, 0.34], [0.735, 0.34, 0.34], [0.736, 0.001, 0.001]], 12);
    m.m({ l: F.METAL, c: '#2b2b2d' }).bar([0, 0, 0.45], [0, 0.7, 0.45], 0.03).rings(0, 0.45, [[0, 0.22, 0.22], [0.025, 0.22, 0.22], [0.03, 0.02, 0.02]], 10);
    for (const s of [-0.62, 0.62]) {
      for (const [a, b] of [[-0.15, 0.3], [0.15, 0.3], [-0.15, 0.6], [0.15, 0.6]]) m.bar([s + a, 0, b], [s + a * 0.8, 0.45, b], 0.012);
      m.m({ l: F.PLANK, c: '#8c6238' }).box(s - 0.17, 0.44, 0.28, s + 0.17, 0.47, 0.62);
      m.m({ l: F.METAL, c: '#2b2b2d' }).box(s * 1.24 - 0.015, 0.62, 0.3, s * 1.24 + 0.015, 0.84, 0.6);
    }
  }, 0.8, 0.74],
  drum: [0.9, (o) => {
    const { mb: m } = o;
    m.m({ l: F.METAL, c: '#a9adb0' }).rings(0, 0.45, [[0, 0.27, 0.27], [0.24, 0.27, 0.27], [0.25, 0.285, 0.285], [0.27, 0.27, 0.27], [0.5, 0.27, 0.27], [0.51, 0.285, 0.285], [0.53, 0.27, 0.27], [0.74, 0.27, 0.27]], 14);
    m.m({ l: F.METAL, c: '#d9dbdc' }).rings(0, 0.45, [[0.74, 0.4, 0.4], [0.77, 0.4, 0.4], [0.771, 0.16, 0.16]], 16);
    m.m({ l: F.LIT, c: '#ff6a24', glow: 1.6 }).rings(0, 0.45, [[0.76, 0.16, 0.16], [0.765, 0.001, 0.001]], 12);
    m.m({ l: F.METAL, c: '#b8bcc0' }).tube([[0, 2.4, 0.45], [0, 1.6, 0.45]], 0.055, 8).rings(0, 0.45, [[1.44, 0.15, 0.15], [1.6, 0.055, 0.055]], 10);
    for (const s of [-0.55, 0.55]) m.m({ l: F.METAL, c: '#c8342a' }).rings(s, 0.45, [[0, 0.15, 0.15], [0.42, 0.13, 0.13], [0.45, 0.15, 0.15], [0.451, 0.001, 0.001]], 9);
  }, 0.9, 0.78],
  stool: [0.8, (o) => {
    const { mb: m, r } = o, c = pick(r, ['#c8342a', '#2f6fae', '#3a3a3c']);
    for (const s of [-0.22, 0.22]) m.m({ l: F.METAL, c }).rings(s, 0.3, [[0, 0.16, 0.16], [0.4, 0.12, 0.12], [0.43, 0.15, 0.15], [0.45, 0.15, 0.15], [0.451, 0.001, 0.001]], 9);
  }, 0.5, 0.45],
  banner: [0.62, (o) => {
    // a poster standing on two feet
    const { mb: m, r } = o, w = 0.56, h = 1.62, [bg, ink, t, t2] = pick(r, [['#e8604a', '#ffffff', '1+1', '이번 주만'], ['#f3e4ea', '#c22a52', 'SALE', '50%'], ['#5f9ad0', '#ffffff', 'NEW', '수분 크림'], ['#f4efe6', '#c2202c', '1+1', '전 품목'], ['#2f6b57', '#fdf6e4', '10%', '회원 할인']]);
    m.m({ l: F.METAL, c: '#26262a' }).box(-w / 2 - 0.02, 0.1, 0.2, w / 2 + 0.02, 0.1 + h, 0.225);
    for (const s of [-0.22, 0.22]) m.box(s - 0.02, 0, 0, s + 0.02, 0.05, 0.45).bar([s, 0.04, 0.02], [s, 1.0, 0.2], 0.01);
    const q = o.sheet.get({ t, t2, w, h, bg, ink, k: 'ad' }), x = m.xz(-w / 2, 0.23), at = m.at;
    const s = o.sg.at;
    o.sg.frame(x[0], x[1], at.nx, at.nz, at.y0).m({ l: q.l, glow: 0.45 }).face(0, 0.1, w, 0.1 + h, 0, q.t);
    o.sg.frame(s.ox, s.oz, s.nx, s.nz, s.y0);
  }, 0.45, 1.75],
  board: [0.7, (o) => {
    const { mb: m, r } = o, u = Math.floor(r() * 4) * 0.25;
    m.m({ l: F.METAL, c: '#1f1f22' });
    m.quad([-0.29, 0, 0.5], [0.29, 0, 0.5], [0.29, 1.12, 0.3], [-0.29, 1.12, 0.3]).quad([0.29, 0, 0.06], [-0.29, 0, 0.06], [-0.29, 1.12, 0.29], [0.29, 1.12, 0.29]);
    m.m({ l: F.MENU, glow: 0.4 }).quad([-0.25, 0.1, 0.489], [0.25, 0.1, 0.489], [0.25, 1.07, 0.316], [-0.25, 1.07, 0.316], [[u, 0], [u + 0.25, 0], [u + 0.25, 1], [u, 1]]);
  }, 0.5, 1.1],
  fortune: [1.1, (o) => {
    const { mb: m } = o;
    m.m({ l: F.METAL, c: '#151216' }).box(-0.52, 0, 0.05, 0.52, 2.1, 0.25, '', { m: { l: F.FORTUNE, glow: 1 } });
    m.m({ l: F.LIT, c: '#ff4fd0', glow: 3 });
    for (const s of [-0.53, 0.53]) m.box(s - 0.012, 0.05, 0.22, s + 0.012, 2.1, 0.26);
    m.m({ l: F.METAL, c: '#8c2a2a' }).rings(0.35, 0.55, [[0, 0.11, 0.11], [0.26, 0.14, 0.14], [0.262, 0.001, 0.001]], 9);
    m.m({ l: F.FLOWERS }).face(0.13, 0.2, 0.57, 0.78, 0.55).side(0.35, 0.2, 0.78, 0.35, 0.78, 1, [0, 0, 1, 1]).side(0.35, 0.2, 0.78, 0.35, 0.78, -1, [0, 0, 1, 1]);
  }, 0.7, 2],
  bucket: [0.8, (o) => {
    const { mb: m, r } = o;
    for (const [x, z, y] of [[-0.22, 0.15, 0.25], [0.2, 0.15, 0.25], [0, 0.45, 0]]) {
      if (y) m.m({ l: F.PLANK, c: '#a98252' }).box(x - 0.18, 0, z - 0.14, x + 0.18, y, z + 0.14);
      m.m({ l: F.METAL, c: pick(r, ['#cfd3d5', '#5e7f6a', '#e9e4da']) }).rings(x, z, [[y, 0.1, 0.1], [y + 0.3, 0.135, 0.135]], 9);
      const q = m.m({ l: F.FLOWERS });
      for (const a of [0.2, 1.25, 2.3]) q.sub(x, y + 0.2, z, a, () => q.face(-0.24, 0, 0.24, 0.62, 0, [0, 0, 1, 1]).face(-0.24, 0, 0.24, 0.62, 0, [1, 0, 0, 1], -1));
    }
  }, 0.65, 0.6],
  plant: [0.42, (o) => {
    const { mb: m, r } = o, h = 0.26 + r() * 0.12;
    m.m({ l: F.CLOTH, c: pick(r, ['#8a4a32', '#2f3033', '#4c7a5a', '#d8d4ca']) }).rings(0, 0.2, [[0, 0.11, 0.11], [h, 0.16, 0.16], [h + 0.01, 0.13, 0.13], [h + 0.012, 0.001, 0.001]], 8);
    const f = r() < 0.55;
    for (let i = 0; i < 4; i++) m.sub(0, 0, 0.2, (i * Math.PI) / 4, () => m.m({ l: F.FLOWERS, c: f ? '#ffffff' : '#7fa36a' }).face(-0.27, h - 0.06, 0.27, h + 0.5 + r() * 0.2, 0, [0, 0, 0.5, 0.5]).face(-0.27, h - 0.06, 0.27, h + 0.5, 0, [0, 0, 0.5, 0.5], -1));
  }, 0.4, 0.8],
  crate: [0.55, (o) => {
    const { mb: m, r } = o, n = 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const c = pick(r, ['#2f6fb4', '#c43a2c', '#b98d5a', '#3f8a5a']), y = i * 0.3, box = c === '#b98d5a';
      m.sub(0, y, 0.2, (r() - 0.5) * 0.25, () => m.m({ l: box ? F.PANEL : F.CLOTH, c }).box(-0.25, 0, -0.18, 0.25, 0.28, 0.18, box ? 'd' : 'dt').m({ l: F.METAL, c: '#1d1e20' }).flat(-0.24, 0.24, -0.17, 0.17, box ? 0.285 : 0.2));
    }
  }, 0.4, 0.6],
  umbrellas: [0.4, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#3c3e42' }).rings(0, 0.2, [[0, 0.14, 0.14], [0.45, 0.17, 0.17], [0.44, 0.15, 0.15]], 8);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, q = 0.09, c = pick(r, ['#1c1c1f', '#dfe3e6', '#dfe3e6', '#7a2f3a']);
      m.m({ l: F.CLOTH, c }).bar([Math.cos(a) * q * 0.4, 0.05, 0.2 + Math.sin(a) * q * 0.4], [Math.cos(a) * q, 0.72, 0.2 + Math.sin(a) * q], 0.018).m({ l: F.METAL, c: '#c9ccd0' }).bar([Math.cos(a) * q, 0.72, 0.2 + Math.sin(a) * q], [Math.cos(a) * q * 1.3, 0.84, 0.2 + Math.sin(a) * q * 1.3], 0.008);
    }
  }, 0.4, 0.8],
  aframe: [0.62, (o) => {
    const { mb: m, r } = o, i = Math.floor(r() * 8) / 8, j = Math.floor(r() * 2) / 2, t: [number, number][] = [[i, j], [i + 0.125, j], [i + 0.125, j + 0.5], [i, j + 0.5]];
    m.m({ l: F.METAL, c: '#2a2b2e' }).quad([-0.29, 0.02, 0.44], [0.29, 0.02, 0.44], [0.29, 1.12, 0.22], [-0.29, 1.12, 0.22]).quad([0.29, 0.02, 0], [-0.29, 0.02, 0], [-0.29, 1.12, 0.2], [0.29, 1.12, 0.2]);
    m.m({ l: F.POSTER, glow: 0.15 }).quad([-0.26, 0.1, 0.432], [0.26, 0.1, 0.432], [0.26, 1.08, 0.236], [-0.26, 1.08, 0.236], t);
  }, 0.45, 1.1],
  plush: [0.9, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#e4e2dd' }).box(-0.42, 0, 0, 0.42, 0.35, 0.5);
    for (let i = 0; i < 12; i++) {
      const x = -0.32 + (i % 4) * 0.21, y = 0.35 + Math.floor(i / 4) * 0.27, z = 0.36 - Math.floor(i / 4) * 0.11, c = pick(r, ['#f6c453', '#f08aa5', '#8fd0e8', '#fbfaf6', '#b98a62', '#a9dca0', '#c5a6ee']), q = m.m({ l: F.CLOTH, c });
      q.rings(x, z, [[y, 0.06, 0.05], [y + 0.05, 0.1, 0.08], [y + 0.13, 0.06, 0.05], [y + 0.16, 0.09, 0.075], [y + 0.22, 0.085, 0.07], [y + 0.265, 0.02, 0.02]], 7);
      for (const s of [-0.055, 0.055]) q.box(x + s - 0.025, y + 0.23, z - 0.015, x + s + 0.025, y + 0.3, z + 0.015);
      m.m({ l: F.METAL, c: '#201d1c' });
      for (const s of [-0.03, 0.03]) m.box(x + s - 0.008, y + 0.19, z + 0.068, x + s + 0.008, y + 0.206, z + 0.078);
    }
  }, 0.55, 1.1],
  cook: [1.6, (o) => {
    const { mb: m, r } = o;
    m.m({ l: F.METAL, c: '#c9cccf', glow: 0.4 }).box(-0.75, 0, 0, 0.75, 0.9, 0.5);
    for (let i = 0; i < 4; i++) {
      const u = (i % 2) * 0.5, v = Math.floor(i / 2) * 0.5, x = -0.72 + i * 0.37;
      m.m({ l: F.FOOD, glow: 1 }).flat(x, x + 0.34, 0.04, 0.46, 0.93 + r() * 0.02, 1, [u, v, u + 0.5, v + 0.5]);
      m.m({ l: F.METAL, c: '#dfe2e4', glow: 0.4 }).bar([x, 0.95, 0.47], [x + 0.34, 0.95, 0.47], 0.012);
    }
  }, 0.5, 0.95],
};

/** Steam-and-lamp details of the hatch counters, lamps under the ceilings. */
export function ceilingLamps(m: MB, w: number, H: number, d: number, light: string, glow: number) {
  const n = Math.max(1, Math.round(w / 1.4));
  for (let i = 0; i < n; i++)
    for (const z of d > 2.6 ? [0.3, 0.7] : [0.45]) {
      const u = (w * (i + 0.5)) / n, o = -d * z;
      m.m({ l: F.LIT, c: light, glow: 2.6 * glow }).flat(u - 0.3, u + 0.3, o - 0.07, o + 0.07, H - 0.03, -1);
      m.m({ l: F.METAL, c: '#dddddd', glow: 0.3 }).side(u - 0.3, H - 0.03, H, o - 0.07, o + 0.07, -1).side(u + 0.3, H - 0.03, H, o - 0.07, o + 0.07, 1).face(u - 0.3, H - 0.03, u + 0.3, H, o + 0.07);
    }
}
export const seedOf = (x: number, z: number) => (Math.imul(Math.round(x * 10) + 70000, 0x8da6b343) ^ Math.imul(Math.round(z * 10) + 70000, 0xd8163841)) >>> 0;
export { rng };
export type { Unit };
