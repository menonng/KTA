// The shops of 애겸타워's mall (render/aqmall.ts): what each trade stands on its floor, its front,
// its ceiling and lamps, what it puts out in the walkway. Each trade has fittings of its own, so
// that a bakery, a comic shop and a clothes shop are told apart from across the concourse:
// racks of loaves with trays and tongs, lit gondolas of bottles with a mirror, pens and spinners,
// comics face up and in tall cases, computers with lit fans, garments on rails, barrels of wine.
// After photographs of such malls (looked at only); every size is estimated.
import * as THREE from 'three';
import { Builder, type Room } from './interiors';
import { defineTex, mat, nameTex, pen } from './intex';
import { AQ, aqWorld } from './aqsite';
import { PACK_N } from './malltex';

const PI = Math.PI;
type Mid = 'bread' | 'cosme' | 'pens' | 'books' | 'pc' | 'albums' | 'living' | 'scent' | 'glasses' | 'wine' | 'mart' | 'models' | 'plush' | 'rack' | 'capsule' | 'art' | 'booth' | 'figure' | 'plant' | 'phone' | 'shoe';
/** What a shop sells and how it looks. */
export interface Goods {
  /** Its shelves' texture, floor and walls. */
  wall: string;
  floor: string;
  paint: string;
  mid: Mid;
  /** Glass either side of the way in; open across; open under a half-drawn shutter; a lit portal round it. */
  front: 'glass' | 'open' | 'half' | 'frame';
  ceil: string;
  lamp: 'light' | 'aqWarm' | 'aqRose' | 'aqCool';
  lamps: 'panels' | 'spots' | 'rows' | 'pendants';
  /** How far its ceiling hangs under the others', the share of the depth it takes. */
  drop: number;
  deep: number;
  /** The word on its blade sign. */
  word: string;
}
const T = (wall: string, floor: string, paint: string, mid: Mid, front: Goods['front'], ceil: string, lamp: Goods['lamp'], lamps: Goods['lamps'], drop: number, deep: number, word: string): Goods => ({ wall, floor, paint, mid, front, ceil, lamp, lamps, drop, deep, word });
export const GOODS = {
  cosme: T('aqCosme', 'floorWhite', 'wallWhite', 'cosme', 'open', 'ceiling', 'aqRose', 'rows', 0.3, 1, '화장품'),
  fan: T('aqAlbums', 'floorDark', 'wallDark', 'albums', 'frame', 'ceilingDark', 'aqCool', 'rows', 0, 0.85, '굿즈'),
  plush: T('aqPlushWall', 'aqOak', 'wallWhite', 'plush', 'glass', 'ceiling', 'aqWarm', 'panels', 0, 0.9, '인형'),
  stationery: T('aqStationery', 'aqOak', 'wallWhite', 'pens', 'open', 'ceiling', 'light', 'rows', 0, 0.9, '문구'),
  living: T('aqKitchen', 'aqOak', 'aqWood', 'living', 'open', 'aqSlat', 'aqWarm', 'pendants', 0.2, 1, '생활'),
  scent: T('aqScent', 'floorWood', 'wallConcrete', 'scent', 'frame', 'ceilingDark', 'aqWarm', 'spots', 0.6, 0.65, '향'),
  green: T('aqGreens', 'floorEpoxy', 'wallConcrete', 'plant', 'open', 'aqCeil5', 'light', 'spots', 0, 1, '화분'),
  glasses: T('aqGlasses', 'floorWhite', 'wallWhite', 'glasses', 'glass', 'ceiling', 'light', 'spots', 0.5, 0.7, '안경'),
  shoes: T('aqShoes', 'floorEpoxy', 'wallConcrete', 'shoe', 'frame', 'aqCeil5', 'light', 'spots', 0, 0.9, '신발'),
  fashion: T('clothesRack', 'aqOak', 'wallWhite', 'rack', 'glass', 'aqSlat', 'aqWarm', 'spots', 0.2, 1, '옷'),
  street: T('clothesRack', 'floorEpoxy', 'wallConcrete', 'rack', 'half', 'aqCeil5', 'light', 'rows', 0, 0.9, '편집샵'),
  books: T('aqBooks', 'floorWood', 'aqWood', 'books', 'open', 'aqSlat', 'aqWarm', 'rows', 0.3, 1, '만화'),
  figures: T('aqFigures', 'floorDark', 'wallDark', 'figure', 'glass', 'ceilingDark', 'aqCool', 'spots', 0.2, 0.85, '피규어'),
  models: T('aqModels', 'floorTile', 'wallWhite', 'models', 'half', 'ceiling', 'light', 'panels', 0, 1, '모형'),
  pc: T('aqParts', 'floorDark', 'wallDark', 'pc', 'open', 'ceilingDark', 'aqCool', 'rows', 0, 1, '컴퓨터'),
  capsule: T('aqCapsule', 'floorWhite', 'wallWhite', 'capsule', 'open', 'ceiling', 'light', 'panels', 0, 1, '뽑기'),
  gallery: T('aqArt', 'floorEpoxy', 'wallWhite', 'art', 'frame', 'ceilingDark', 'light', 'spots', 0, 1, '전시'),
  photo: T('aqBooth', 'floorWhite', 'wallWhite', 'booth', 'open', 'ceiling', 'aqRose', 'panels', 0.3, 0.85, '사진'),
  phone: T('aqPhones', 'floorWhite', 'wallWhite', 'phone', 'glass', 'ceiling', 'aqCool', 'rows', 0.3, 1, '휴대폰'),
  wine: T('aqWine', 'floorDark', 'aqWood', 'wine', 'glass', 'aqSlat', 'aqWarm', 'pendants', 0.3, 1, '와인'),
  bread: T('aqBread', 'aqOak', 'wallTile', 'bread', 'glass', 'aqSlat', 'aqWarm', 'pendants', 0.2, 1, '빵'),
  mart: T('shelfGoods', 'floorWhite', 'wallWhite', 'mart', 'open', 'ceiling', 'light', 'panels', 0, 1, '생활용품'),
} satisfies Record<string, Goods>;
export type Trade = keyof typeof GOODS;

type Uv = THREE.BufferAttribute;
/** A pack: a box whose faces all show one design of the atlas. */
export function pack(B: Builder, u: number, y: number, v: number, w: number, h: number, d: number, a = 0, key = 'aqPack') {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as Uv, i = Math.floor(B.r() * PACK_N), j = Math.floor(B.r() * PACK_N);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.03 + uv.getX(k) * 0.94) / PACK_N, (j + 0.03 + uv.getY(k) * 0.94) / PACK_N);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y + h / 2, v));
  B.add(key, g);
}
function ball(B: Builder, key: string, u: number, y: number, v: number, r: number, sy = 1, seg = 8) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2));
  g.scale(1, sy, 1).translate(u, y, v);
  B.add(key, g);
}
/** A pot plant's crown: pointed leaves springing from a stem, about r across at height y. */
export function leaves(B: Builder, u: number, y: number, v: number, r: number, h: number, n = 46) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  B.cyl('aqWood', u, y - h * 0.62, v, 0.025, 0.04, h * 0.8, 6);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + B.r() * 0.7, t = i / n, l = r * (0.75 + B.r() * 0.5) * (1.05 - t * 0.45), w = l * 0.17, up = 0.25 + t * 0.95 + B.r() * 0.25;
    const y0 = y - h * 0.45 + t * h * 0.62, c = Math.cos(a), q = Math.sin(a), bx = -q * w, bz = c * w;
    // stem, the two sides at half its length, the drooping tip
    const m: V3 = [u + c * l * 0.5, y0 + l * up * 0.55, v + q * l * 0.5], tip: V3 = [u + c * l, y0 + l * up * 0.62, v + q * l], root: V3 = [u, y0, v];
    const L: V3 = [m[0] - bx, m[1], m[2] - bz], Q: V3 = [m[0] + bx, m[1], m[2] + bz], s0 = B.r(), s1 = B.r();
    for (const [A, C, D] of [[root, Q, L], [L, Q, tip], [root, L, Q], [L, tip, Q]]) {
      for (const k of [A, C, D]) (pos.push(...k), nor.push(c * 0.35, 0.93, q * 0.35), uv.push(s0 + (k === root ? 0 : k === tip ? 0.3 : 0.15), s1 + (k === L ? 0.1 : 0)));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  B.add('aqLeaf', g);
}
type V3 = [number, number, number];
/** A soft toy sitting on something. */
export function plush(B: Builder, u: number, y: number, v: number, s: number) {
  const k = ['aqFur', 'aqFurB', 'aqFurC'][Math.floor(B.r() * 3)], ears = B.r() < 0.4 ? 2.4 : 1;
  ball(B, k, u, y + s * 0.34, v, s * 0.36);
  ball(B, k, u, y + s * 0.82, v, s * 0.3);
  for (const q of [-1, 1]) ball(B, k, u + q * s * 0.2, y + s * (1.08 + (ears - 1) * 0.07), v, s * 0.11, ears, 6);
}
const CLOTH = ['aqKnit', 'aqDenim', 'aqCheck', 'aqClothA', 'aqClothB', 'aqClothC', 'aqClothD'];
/** A dressed mannequin on its plate. */
export function mannequin(B: Builder, u: number, v: number, y = 0) {
  const top = CLOTH[Math.floor(B.r() * CLOTH.length)], low = B.r() < 0.6 ? 'aqDenim' : 'vinylBlack';
  B.cyl('steel', u, y, v, 0.2, 0.2, 0.02, 14);
  for (const q of [-0.09, 0.09]) B.cyl(low, u + q, y + 0.06, v, 0.085, 0.06, 0.82, 8);
  B.cyl(top, u, y + 0.84, v, 0.19, 0.16, 0.56, 10);
  for (const q of [-1, 1]) B.cyl(top, u + q * 0.235, y + 0.78, v, 0.055, 0.045, 0.6, 7);
  B.cyl('aqDoll', u, y + 1.4, v, 0.05, 0.055, 0.1, 8);
  ball(B, 'aqDoll', u, y + 1.6, v, 0.1, 1.25);
}
/** A wall of shelves along the wall line at (u, v), w long, facing a: the goods' picture, real boards out of it. */
export function shelves(B: Builder, u: number, v: number, w: number, a: number, key: string, dep = 0.38, h = 2.35) {
  const side = Math.abs(Math.sin(a)) > 0.5, fu = Math.sin(a), fv = Math.cos(a);
  const n = Math.max(1, Math.round(w / 2)), step = w / n;
  B.box('laminate', u + fu * dep * 0.25, 0, v + fv * dep * 0.25, side ? dep * 0.5 : w, h + 0.05, side ? w : dep * 0.5, 0, 1.2);
  for (let k = 0; k < n; k++) {
    const t = -w / 2 + step * (k + 0.5);
    B.quad(key, u + fu * (dep * 0.5 + 0.004) + (side ? 0 : t), h / 2 + 0.03, v + fv * (dep * 0.5 + 0.004) + (side ? t : 0), step - 0.04, h - 0.06, a);
    // the back, seen through the street's glass: window posters
    B.quad('aqBack', u - fu * 0.004 + (side ? 0 : t), h / 2 + 0.03, v - fv * 0.004 + (side ? t : 0), step, h + 0.04, a + PI);
  }
  const boards = key === 'aqCapsule' || key === 'aqBooth' ? 0 : 5;
  for (let j = 0; j <= boards; j++) {
    const y = (h * j) / 5;
    if (boards) B.box('laminate', u + fu * dep * 0.72, y, v + fv * dep * 0.72, side ? dep * 0.46 : w, 0.03, side ? w : dep * 0.46);
  }
  B.solid(u + fu * dep * 0.5, v + fv * dep * 0.5, side ? dep * 0.5 : w / 2, side ? w / 2 : dep * 0.5, h);
}

// ------------------------------------------------------------------ small things
/** A price card standing at the front of a table, facing a. */
function price(B: Builder, u: number, y: number, v: number, a: number, s = 0.12) {
  B.quad('aqPrice', u + Math.sin(a) * 0.004, y + s * 0.4, v + Math.cos(a) * 0.004, s, s * 0.7, a);
}
/** A picture lying face up, one cell of an n x n atlas (or all of it). */
function lying(B: Builder, key: string, u: number, y: number, v: number, w: number, d: number, a = 0, n = 1, cell = 0) {
  const g = new THREE.PlaneGeometry(w, d), uv = g.getAttribute('uv') as Uv;
  if (n > 1) for (let k = 0; k < uv.count; k++) uv.setXY(k, ((cell % n) + uv.getX(k)) / n, (Math.floor(cell / n) + uv.getY(k)) / n);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(-PI / 2)).setPosition(u, y, v));
  B.add(key, g);
}
function loaf(B: Builder, u: number, y: number, v: number, r: number, long: number, a: number) {
  const g = new THREE.SphereGeometry(r, 8, 5);
  g.scale(long, 0.62, 1).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y + r * 0.5, v));
  B.add('aqCrust', g);
}
/** Baguettes standing in a basket. */
function baguettes(B: Builder, u: number, y: number, v: number) {
  B.cyl('aqBasket', u, y, v, 0.2, 0.16, 0.34, 10);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, g = new THREE.CapsuleGeometry(0.035, 0.5, 2, 6);
    g.applyMatrix4(new THREE.Matrix4().makeRotationZ((B.r() - 0.5) * 0.4).setPosition(u + Math.cos(a) * 0.09, y + 0.45, v + Math.sin(a) * 0.09));
    B.add('aqCrust', g);
  }
}
function bottle(B: Builder, key: string, u: number, y: number, v: number, r: number, h: number, seg = 6) {
  B.cyl(key, u, y, v, r, r, h * 0.7, seg);
  B.cyl('blackMetal', u, y + h * 0.7, v, r * 0.42, r * 0.5, h * 0.3, seg);
}
/** A garment on its hanger, its plane along v. */
function garment(B: Builder, u: number, v: number, top: number, long: number) {
  const k = CLOTH[Math.floor(B.r() * CLOTH.length)];
  B.box(k, u, top - long, v, 0.045, long, 0.4, 0, 0.7);
  B.box(k, u, top - 0.44, v, 0.06, 0.4, 0.54, 0, 0.7);
}
/** A rail of garments along u (or v: turned), w long, its bar at height y. */
function rail(B: Builder, u: number, v: number, w: number, y: number, along: 'u' | 'v') {
  if (along === 'u') {
    B.box('steel', u, y, v, w, 0.03, 0.03);
    for (let t = -w / 2 + 0.1; t < w / 2 - 0.06; t += 0.1 + B.r() * 0.06) garment(B, u + t, v, y - 0.03, 0.55 + B.r() * 0.45);
    return;
  }
  B.box('steel', u, y, v, 0.03, 0.03, w);
  for (let t = -w / 2 + 0.1; t < w / 2 - 0.06; t += 0.12 + B.r() * 0.07) {
    if (B.r() < 0.08) t += 0.3; // (a gap between two lines of clothes)
    const k = CLOTH[Math.floor(B.r() * CLOTH.length)], long = 0.55 + B.r() * 0.5;
    B.box(k, u, y - 0.03 - long, v + t, 0.4, long, 0.05, 0, 0.7);
    B.box(k, u, y - 0.45, v + t, 0.54, 0.4, 0.065, 0, 0.7);
  }
}
function shoe(B: Builder, u: number, y: number, v: number, a = 0) {
  const k = CLOTH[Math.floor(B.r() * CLOTH.length)], c = Math.cos(a), s = Math.sin(a);
  B.box('aqCream', u, y, v, 0.095, 0.03, 0.27, a);
  B.box(k, u - s * 0.05, y + 0.03, v - c * 0.05, 0.08, 0.085, 0.15, a, 0.4);
  const g = new THREE.SphereGeometry(0.05, 6, 4);
  g.scale(0.9, 0.95, 1.5).applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u + s * 0.06, y + 0.035, v + c * 0.06));
  B.add(k, g);
}
function figure(B: Builder, u: number, y: number, v: number, h: number) {
  B.cyl('blackMetal', u, y, v, 0.05, 0.055, 0.02, 8);
  for (const q of [-0.016, 0.016]) B.box('aqDoll', u + q, y + 0.02, v, 0.016, h * 0.45, 0.02);
  B.box(CLOTH[Math.floor(B.r() * CLOTH.length)], u, y + h * 0.38, v, 0.07, h * 0.34, 0.045, B.r(), 0.2);
  B.box('aqDoll', u, y + h * 0.62, v, 0.15, 0.014, 0.016, B.r() * 0.8);
  ball(B, 'aqDoll', u, y + h * 0.8, v, h * 0.1, 1.1, 6);
  ball(B, ['aqClothA', 'aqClothB', 'aqClothC', 'aqClothD'][Math.floor(B.r() * 4)], u, y + h * 0.85, v - h * 0.03, h * 0.12, 1.15, 6);
}
/** A cut-out character on its foot (the mall's own drawings), facing a. */
function standee(B: Builder, u: number, v: number, a: number, y = 0, h = 1.7) {
  const g = new THREE.PlaneGeometry(h * 0.5, h), uv = g.getAttribute('uv') as Uv, i = Math.floor(B.r() * 4);
  for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 4);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y + h / 2 + 0.02, v));
  B.add('aqStandee', g);
  B.box('blackMetal', u, y, v, 0.5, 0.02, 0.3, a);
}

// ------------------------------------------------------------------ the trades' fittings
/** One fitting of a trade standing about (u, v), within 1.0 x 0.55 m either way; i tells them apart. */
const FIT: Record<Mid, (B: Builder, u: number, v: number, i: number) => void> = {
  bread(B, u, v, i) {
    if (i % 3 === 2) {
      // the loaves' tall rack: boards of loaves open to both sides
      for (const s of [-0.85, 0.85]) B.box('aqWood', u + s, 0, v, 0.06, 1.55, 0.6);
      for (const y of [0.3, 0.75, 1.2]) {
        B.box('woodTop', u, y, v, 1.7, 0.03, 0.62, 0, 0.8);
        for (const q of [-0.15, 0.15]) for (let k = 0; k < 6; k++) loaf(B, u - 0.68 + k * 0.27, y + 0.03, v + q, 0.095, k % 2 ? 1.0 : 1.3, PI / 2);
        for (const a of [0, PI]) price(B, u + 0.4 - (a ? 0.8 : 0), y - 0.06, v + (a ? -0.315 : 0.315), a, 0.16);
      }
      B.solid(u, v, 0.9, 0.32, 1.55);
      return;
    }
    B.box('woodTop', u, 0.7, v, 1.9, 0.05, 1.0, 0, 0.8);
    for (const p of [-0.86, 0.86]) for (const q of [-0.42, 0.42]) B.box('aqWood', u + p, 0, v + q, 0.07, 0.7, 0.07);
    for (const p of [-0.8, 0.8]) B.box('blackMetal', u + p, 0.75, v, 0.03, 0.42, 0.03);
    B.box('woodTop', u, 1.15, v, 1.75, 0.03, 0.4, 0, 0.8);
    for (const [y, q, n] of [[0.75, -0.3, 3], [0.75, 0.3, 3], [1.18, 0, 3]] as const)
      for (let k = 0; k < n; k++) {
        const c = u - 0.6 + k * 0.6, kind = Math.floor(B.r() * 3);
        B.box(kind === 1 ? 'aqBasket' : 'blackMetal', c, y, v + q, 0.5, 0.02, 0.32);
        for (let j = 0; j < 4; j++) loaf(B, c - 0.15 + (j % 2) * 0.28, y + 0.02, v + q + (j < 2 ? -0.08 : 0.08), kind === 2 ? 0.05 : 0.075, kind === 2 ? 2.2 : 1.25, B.r() * 0.6);
        price(B, c, y, v + q + (q < 0 ? -0.17 : 0.17), q < 0 ? PI : 0);
      }
    B.solid(u, v, 0.95, 0.5, 1.15);
  },
  cosme(B, u, v, i) {
    B.box('laminate', u, 0, v, 1.8, 0.62, 0.8, 0, 1);
    B.box('laminate', u, 0.62, v, 1.8, 0.94, 0.08, 0, 1);
    B.box('aqRose', u, 1.56, v, 1.84, 0.16, 0.14);
    for (const a of [0, PI]) {
      const s = a ? -1 : 1;
      B.quad('aqCosme', u, 1.1, v + s * 0.045, 1.76, 0.88, a);
      B.box('aqRose', u, 0.62, v + s * 0.385, 1.8, 0.02, 0.02);
      for (let k = 0; k < 9; k++) {
        const c = u - 0.72 + k * 0.17;
        if (k === 4 + (i % 3)) {
          B.cyl('steel', c, 0.62, v + s * 0.24, 0.05, 0.06, 0.02, 8);
          B.quad('mirror', c, 0.8, v + s * 0.23, 0.15, 0.24, a);
        } else bottle(B, ['aqBottle', 'aqCream', 'aqRose'][(k + i) % 3], c, 0.62, v + s * (0.18 + (k % 2) * 0.1), 0.026 + (k % 3) * 0.008, 0.13 + (k % 4) * 0.025);
      }
    }
    B.solid(u, v, 0.92, 0.42, 1.7);
  },
  pens(B, u, v, i) {
    if (i % 3 === 1) {
      // spinners of cards
      for (const s of [-0.5, 0.5]) {
        B.cyl('steel', u + s, 0, v, 0.03, 0.2, 0.3, 10);
        B.box('laminate', u + s, 0.4, v, 0.3, 1.3, 0.3, 0.5, 1);
        for (let k = 0; k < 4; k++) {
          const a = 0.5 + (k * PI) / 2;
          B.quad('aqComics', u + s + Math.sin(a) * 0.155, 1.05, v + Math.cos(a) * 0.155, 0.3, 1.28, a);
        }
        B.solid(u + s, v, 0.24, 0.24, 1.7);
      }
      return;
    }
    // a stepped table: pens in cups above, notebooks in piles round
    B.box('aqWood', u, 0, v, 1.8, 0.72, 1.0, 0, 0.9);
    B.box('laminate', u, 0.72, v, 1.5, 0.2, 0.44, 0, 1);
    for (let k = 0; k < 7; k++) {
      const c = u - 0.63 + k * 0.21;
      B.cyl(k % 2 ? 'steel' : 'aqCream', c, 0.92, v, 0.05, 0.045, 0.11, 8);
      for (let j = 0; j < 6; j++) {
        const g = new THREE.CylinderGeometry(0.006, 0.006, 0.17, 4);
        g.applyMatrix4(new THREE.Matrix4().makeRotationZ((B.r() - 0.5) * 0.5).setPosition(c + (B.r() - 0.5) * 0.05, 1.05, v + (B.r() - 0.5) * 0.05));
        B.add(CLOTH[(j + k) % CLOTH.length], g);
      }
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 7; k++) {
        const c = u - 0.75 + k * 0.25, n = 1 + Math.floor(B.r() * 5);
        for (let j = 0; j < n; j++) pack(B, c, 0.72 + j * 0.018, v + s * 0.37, 0.16, 0.017, 0.21, (B.r() - 0.5) * 0.1, 'aqComics');
        if (k % 2 === 0) price(B, c + 0.12, 0.72, v + s * 0.49, s < 0 ? PI : 0, 0.09);
      }
    B.solid(u, v, 0.9, 0.5, 0.9, true);
  },
  books(B, u, v, i) {
    if (i % 2) {
      // a tall case open to both sides
      B.box('aqWood', u, 0, v, 1.9, 1.9, 0.5, 0, 0.8);
      for (const a of [0, PI]) B.quad('aqBooks', u, 0.98, v + (a ? -0.255 : 0.255), 1.8, 1.7, a);
      B.solid(u, v, 0.95, 0.27, 1.9);
      return;
    }
    B.box('aqWood', u, 0, v, 1.8, 0.7, 1.0, 0, 0.8);
    for (let k = 0; k < 9; k++)
      for (let q = 0; q < 4; q++) {
        const h = 0.03 + Math.floor(B.r() * 7) * 0.022;
        pack(B, u - 0.8 + k * 0.2, 0.7, v - 0.36 + q * 0.24, 0.135, h, 0.19, (B.r() - 0.5) * 0.08, 'aqComics');
      }
    for (const a of [0, PI]) price(B, u, 0.7, v + (a ? -0.49 : 0.49), a, 0.2);
    B.solid(u, v, 0.9, 0.5, 0.8, true);
  },
  pc(B, u, v, i) {
    B.box('blackMetal', u, 0.7, v, 1.9, 0.04, 0.9);
    for (const p of [-0.9, 0.9]) B.box('blackMetal', u + p, 0, v, 0.05, 0.7, 0.8);
    for (const s of [-1, 1]) {
      const a = s < 0 ? PI : 0, c = u - s * 0.42;
      B.box('blackMetal', c, 0.74, v + s * 0.02, 0.24, 0.02, 0.16);
      B.box('blackMetal', c, 0.76, v + s * 0.03, 0.05, 0.12, 0.03);
      B.box('blackMetal', c, 0.86, v + s * 0.05, 0.64, 0.38, 0.035);
      B.quad(i % 2 ? 'aqScreen' : 'monitor', c, 1.05, v + s * 0.07, 0.61, 0.35, a);
      lying(B, 'aqKeys', c, 0.755, v + s * 0.3, 0.44, 0.15, a);
      // the case with its glass side, three lit fans in it
      const t = u + s * 0.32;
      B.box('blackMetal', t, 0.74, v + s * 0.18, 0.42, 0.46, 0.2);
      for (let k = 0; k < 3; k++) B.quad('aqFan', t - 0.12 + k * 0.12, 0.87 + (k % 2) * 0.17, v + s * 0.283, 0.13, 0.13, a);
      price(B, t + 0.3 * s, 0.74, v + s * 0.4, a);
    }
    B.solid(u, v, 0.95, 0.45, 1.2);
  },
  albums(B, u, v, i) {
    if (i % 3 === 2) {
      standee(B, u - 0.45, v, PI);
      standee(B, u + 0.45, v + 0.1, PI);
      B.solid(u, v, 0.8, 0.18, 1.7);
      return;
    }
    // bins of albums on edge, light sticks standing between
    B.box('blackMetal', u, 0, v, 1.8, 0.62, 0.9);
    for (const s of [-1, 1])
      for (let c = 0; c < 3; c++)
        for (let k = 0; k < 7; k++) pack(B, u - 0.6 + c * 0.6, 0.6, v + s * (0.14 + k * 0.042), 0.4, 0.3, 0.012, 0, 'aqComics');
    for (let k = 0; k < 5; k++) {
      const c = u - 0.72 + k * 0.36;
      B.cyl('aqCream', c, 0.62, v, 0.018, 0.018, 0.24, 6);
      ball(B, ['aqCool', 'aqRose', 'aqWarm'][(k + i) % 3], c, 0.92, v, 0.06, 1, 7);
    }
    for (const a of [0, PI]) price(B, u, 0.62, v + (a ? -0.455 : 0.455), a, 0.18);
    B.solid(u, v, 0.9, 0.45, 0.95);
  },
  living(B, u, v, i) {
    if (i % 3 === 2) {
      // baskets and folded linen on an open rack
      for (const s of [-0.85, 0.85]) for (const q of [-0.24, 0.24]) B.box('steel', u + s, 0, v + q, 0.03, 1.5, 0.03);
      for (const y of [0.15, 0.62, 1.1]) {
        B.box('woodTop', u, y, v, 1.74, 0.03, 0.52, 0, 0.8);
        for (let k = 0; k < 4; k++) k % 2 ? B.cyl('aqBasket', u - 0.62 + k * 0.42, y + 0.03, v, 0.18, 0.15, 0.26, 10) : B.box(CLOTH[(k + i + (y > 1 ? 2 : 0)) % CLOTH.length], u - 0.62 + k * 0.42, y + 0.03, v, 0.34, 0.2, 0.36, 0, 0.3);
      }
      B.solid(u, v, 0.9, 0.28, 1.5);
      return;
    }
    // a laid table
    B.table(u, v, 1.8, 0.95, 'woodTop', 0.74);
    B.box('aqClothB', u, 0.741, v, 0.4, 0.006, 0.96, 0, 0.6);
    for (let k = 0; k < 4; k++)
      for (const s of [-1, 1]) {
        const c = u - 0.66 + k * 0.44, n = 1 + Math.floor(B.r() * 4);
        for (let j = 0; j < n; j++) B.cyl('aqCream', c, 0.745 + j * 0.02, v + s * 0.28, 0.12, 0.075, 0.03, 12);
        k % 2 ? B.cyl('aqBottle', c + 0.17, 0.745, v + s * 0.2, 0.03, 0.025, 0.11, 8) : B.cyl('aqCrust', c, 0.745 + n * 0.02, v + s * 0.28, 0.075, 0.04, 0.07, 10);
      }
    price(B, u + 0.2, 0.745, v - 0.44, PI);
  },
  scent(B, u, v) {
    [[-0.55, 0.55, 0.5], [0.05, 0.8, 0.5], [0.6, 0.4, 0.45]].forEach(([p, h, w], k) => {
      B.box(k === 1 ? 'aqMarble' : 'wallConcrete', u + p, 0, v, w, h, 0.6, 0, 1);
      B.solid(u + p, v, w / 2, 0.3, h, true);
      for (let j = 0; j < 4; j++) {
        const c = u + p - 0.13 + (j % 2) * 0.26, e = v + (j < 2 ? -0.16 : 0.14);
        if (j === k) (B.cyl('aqCream', c, h, e, 0.045, 0.045, 0.09, 10), ball(B, 'aqWarm', c, h + 0.12, e, 0.014, 1.9, 5));
        else {
          bottle(B, 'aqBottle', c, h, e, 0.04, 0.15, 8);
          for (let q = 0; q < 4; q++) {
            const g = new THREE.CylinderGeometry(0.003, 0.003, 0.24, 3);
            g.applyMatrix4(new THREE.Matrix4().makeRotationZ((q - 1.5) * 0.17).setPosition(c + (q - 1.5) * 0.02, h + 0.24, e));
            B.add('aqWood', g);
          }
        }
      }
    });
  },
  glasses(B, u, v) {
    B.box('laminate', u, 0, v, 1.8, 0.9, 0.6, 0, 1);
    B.box('light', u, 0.9, v, 1.78, 0.015, 0.58);
    lying(B, 'aqGlasses', u, 0.918, v, 1.72, 0.54);
    B.cyl('steel', u + 0.6, 0.915, v, 0.09, 0.1, 0.02, 12);
    B.box('steel', u + 0.6, 0.93, v, 0.02, 0.16, 0.02);
    for (const a of [0, PI]) B.quad('mirror', u + 0.6, 1.24, v + (a ? -0.012 : 0.012), 0.24, 0.36, a);
    B.solid(u, v, 0.9, 0.3, 1.0, true);
  },
  wine(B, u, v, i) {
    for (const s of [-0.5, 0.5]) {
      if ((i + (s > 0 ? 1 : 0)) % 2) {
        B.cyl('aqBarrel', u + s, 0, v, 0.36, 0.29, 0.45, 14);
        B.cyl('aqBarrel', u + s, 0.45, v, 0.29, 0.36, 0.45, 14);
        for (let k = 0; k < 6; k++) bottle(B, 'aqBottle', u + s + Math.cos(k * 1.05) * 0.17, 0.9, v + Math.sin(k * 1.05) * 0.17, 0.038, 0.3, 8);
        B.solid(u + s, v, 0.34, 0.34, 0.95, true);
      } else {
        for (const y of [0, 0.42]) {
          B.box('aqWood', u + s, y, v, 0.8, 0.1, 0.55, 0, 0.6);
          for (const q of [-0.27, 0.27]) B.box('aqWood', u + s, y + 0.1, v + q, 0.8, 0.14, 0.02, 0, 0.6);
          for (let k = 0; k < 8; k++) bottle(B, 'aqBottle', u + s - 0.3 + (k % 4) * 0.2, y + 0.1, v + (k < 4 ? -0.12 : 0.12), 0.038, 0.3, 7);
        }
        B.solid(u + s, v, 0.42, 0.3, 0.9);
      }
    }
    price(B, u, 0.92, v - 0.3, PI, 0.16);
  },
  mart(B, u, v) {
    B.box('laminate', u, 0, v, 1.9, 1.5, 0.12, 0, 1);
    B.box('laminate', u, 0, v, 1.9, 0.14, 0.86, 0, 1);
    for (const s of [-1, 1]) {
      const a = s < 0 ? PI : 0;
      for (const [y, d] of [[0.14, 0.4], [0.56, 0.32], [0.98, 0.26]]) {
        B.box('laminate', u, y, v + s * d * 0.5 + s * 0.05, 1.86, 0.025, d);
        for (let t = -0.84; t < 0.8; ) {
          const w = 0.12 + B.r() * 0.12, h = 0.16 + B.r() * 0.16;
          pack(B, u + t + w / 2, y + 0.025, v + s * (d * 0.62), w - 0.012, h, 0.16);
          t += w;
        }
        B.quad('aqPriceRail', u, y + 0.005, v + s * (d + 0.052), 1.86, 0.045, a);
      }
    }
    B.solid(u, v, 0.95, 0.43, 1.5);
  },
  models(B, u, v, i) {
    if (i % 3 === 1) {
      // a diorama under glass
      B.box('laminate', u, 0, v, 1.7, 0.8, 0.9, 0, 1);
      B.box('aqClothC', u, 0.8, v, 1.6, 0.03, 0.8, 0, 0.6);
      for (let k = 0; k < 9; k++) B.box('wallConcrete', u - 0.66 + (k % 5) * 0.33, 0.83, v + (k < 5 ? -0.2 : 0.2), 0.12 + B.r() * 0.12, 0.08 + B.r() * 0.26, 0.14, B.r(), 0.4);
      B.box('glass', u, 0.8, v, 1.66, 0.5, 0.86);
      B.solid(u, v, 0.85, 0.45, 1.3);
      return;
    }
    // boxes of kits built up in a pile
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4 - k; j++) pack(B, u + (j - (3 - k) / 2) * 0.48, k * 0.3, v, 0.46, 0.29, 0.62, (B.r() - 0.5) * 0.08);
    B.solid(u, v, 0.95, 0.34, 1.1);
  },
  plush(B, u, v) {
    [[1.9, 0.38, 0.95], [1.5, 0.72, 0.5]].forEach(([w, h, d]) => B.box('woodTop', u, 0, v, w, h, d, 0, 0.8));
    for (const s of [-1, 1]) for (let k = 0; k < 6; k++) plush(B, u - 0.78 + k * 0.31, 0.38, v + s * 0.36, 0.2 + B.r() * 0.08);
    for (let k = 0; k < 4; k++) plush(B, u - 0.54 + k * 0.36, 0.72, v, 0.3 + B.r() * 0.12);
    for (const a of [0, PI]) price(B, u, 0.18, v + (a ? -0.48 : 0.48), a, 0.2);
    B.solid(u, v, 0.95, 0.48, 0.8);
  },
  rack(B, u, v, i) {
    if (i % 3 === 1) {
      // folded in piles on a low table
      B.table(u, v, 1.7, 0.95, 'woodTop', 0.62);
      for (let k = 0; k < 5; k++)
        for (const s of [-1, 1]) {
          let y = 0.62;
          for (let j = 0, n = 2 + Math.floor(B.r() * 5); j < n; j++, y += 0.035) B.box(CLOTH[Math.floor(B.r() * CLOTH.length)], u - 0.66 + k * 0.33, y, v + s * 0.23, 0.26, 0.033, 0.34, (B.r() - 0.5) * 0.05, 0.4);
        }
      price(B, u, 0.62, v - 0.47, PI, 0.16);
      return;
    }
    if (i % 3 === 2) {
      B.box('aqCream', u, 0, v, 1.8, 0.16, 0.95, 0, 1);
      for (const s of [-0.55, 0.05, 0.6]) mannequin(B, u + s, v + (s === 0.05 ? 0.16 : -0.1), 0.16);
      B.solid(u, v, 0.9, 0.48, 1.7);
      return;
    }
    for (const s of [-0.8, 0.8]) (B.box('steel', u + s, 0, v, 0.03, 1.5, 0.03), B.box('steel', u + s, 0, v, 0.03, 0.03, 0.5));
    rail(B, u, v, 1.6, 1.48, 'u');
    B.solid(u, v, 0.82, 0.27, 1.5);
  },
  capsule(B, u, v) {
    for (const q of [-1, 1]) for (let k = -1; k <= 1; k++) B.quad('aqCapsule', u + k * 0.62, 0.82, v + q * 0.28, 0.6, 1.5, q > 0 ? 0 : PI);
    B.box('laminate', u, 0, v, 1.9, 1.58, 0.54);
    B.solid(u, v, 0.95, 0.28, 1.6);
    B.spot(B.browse, u, v + 0.95, PI);
  },
  art(B, u, v) {
    B.box('wallWhite', u, 0, v, 0.6, 1.0, 0.6, 0, 1.2);
    B.solid(u, v, 0.3, 0.3, 1.0, true);
    if (B.r() < 0.5) mannequin(B, u, v, 1.0);
    else for (let k = 0; k < 3; k++) B.box(['aqMarble', 'steel', 'aqClothD'][k], u, 1.0 + k * 0.26, v, 0.34 - k * 0.06, 0.26, 0.34 - k * 0.06, k * 0.5, 0.6);
    B.box('glass', u, 1.0, v, 0.66, 1.1, 0.66);
    B.spot(B.browse, u + 1.0, v, -PI / 2);
  },
  booth(B, u, v) {
    B.box('laminate', u, 0, v + 0.5, 1.7, 2.2, 1.5, 0, 1);
    B.quad('aqBooth', u, 1.12, v - 0.255, 1.5, 2.1, PI);
    for (const q of [-1, 1]) B.quad('aqBooth', u + q * 0.855, 1.12, v + 0.5, 1.3, 2.1, (q * PI) / 2);
    B.solid(u, v + 0.5, 0.85, 0.75, 2.2);
    B.spot(B.browse, u + 0.3, v - 0.9, 0);
  },
  figure(B, u, v) {
    // a tall case lit from its top, three boards of figures
    B.box('blackMetal', u, 0, v, 1.7, 0.3, 0.5);
    B.box('blackMetal', u, 1.82, v, 1.7, 0.08, 0.5);
    B.box('aqCool', u, 1.8, v, 1.6, 0.02, 0.4);
    for (const y of [0.3, 0.8, 1.3]) {
      if (y > 0.3) B.box('laminate', u, y, v, 1.62, 0.015, 0.44);
      for (let k = 0; k < 6; k++) figure(B, u - 0.68 + k * 0.27 + (B.r() - 0.5) * 0.05, y + 0.015, v + (k % 2 ? 0.08 : -0.08), 0.22 + B.r() * 0.16);
    }
    B.box('glass', u, 0.3, v, 1.68, 1.52, 0.48);
    B.solid(u, v, 0.85, 0.26, 1.9);
  },
  plant(B, u, v, i) {
    if (i % 3 === 1) {
      B.box('woodTop', u, 0, v, 1.7, 0.4, 0.8, 0, 0.8);
      for (let k = 0; k < 8; k++) {
        const c = u - 0.66 + (k % 4) * 0.44, e = v + (k < 4 ? -0.2 : 0.2);
        B.cyl(k % 3 ? 'aqCream' : 'aqBarrel', c, 0.4, e, 0.1, 0.075, 0.16, 9);
        leaves(B, c, 0.72, e, 0.17, 0.3, 14);
      }
      B.solid(u, v, 0.85, 0.4, 0.8);
      return;
    }
    B.cyl('aqCream', u, 0, v, 0.34, 0.26, 0.5, 12);
    leaves(B, u, 1.05, v, 0.62, 1.1);
    B.solid(u, v, 0.4, 0.4, 1.7);
  },
  phone(B, u, v) {
    B.box('laminate', u, 0, v, 0.5, 0.86, 0.5, 0, 1);
    B.box('woodTop', u, 0.86, v, 1.9, 0.06, 0.8, 0, 0.8);
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const c = u - 0.7 + k * 0.46, g = new THREE.BoxGeometry(0.085, 0.17, 0.009);
        g.applyMatrix4(new THREE.Matrix4().makeRotationY(s < 0 ? PI : 0).multiply(new THREE.Matrix4().makeRotationX(-0.45)).setPosition(c, 1.02, v + s * 0.2));
        B.add('aqScreen', g);
        B.box('steel', c, 0.92, v + s * 0.17, 0.05, 0.05, 0.05);
        price(B, c + 0.13, 0.92, v + s * 0.3, s < 0 ? PI : 0, 0.09);
      }
    B.solid(u, v, 0.95, 0.4, 0.94, true);
  },
  shoe(B, u, v, i) {
    if (i % 3 === 2) {
      // to try them on
      for (const s of [-0.5, 0.5]) (B.cyl(s < 0 ? 'aqClothA' : 'aqClothD', u + s, 0, v, 0.34, 0.34, 0.44, 14), B.solid(u + s, v, 0.3, 0.3, 0.44, true), B.seat(u + s, v, 0, 0.5));
      return;
    }
    [[1.8, 0.28, 1.0], [1.8, 0.56, 0.62], [1.8, 0.84, 0.24]].forEach(([w, h, d]) => B.box('wallConcrete', u, h - 0.28, v, w, 0.28, d, 0, 1));
    for (const s of [-1, 1])
      for (const [y, q] of [[0.28, 0.4], [0.56, 0.21]])
        for (let k = 0; k < 5; k++) for (const p of [-0.06, 0.06]) shoe(B, u - 0.72 + k * 0.36 + p, y, v + s * q, s < 0 ? PI : 0);
    for (let k = 0; k < 4; k++) shoe(B, u - 0.6 + k * 0.4, 0.84, v, PI / 2);
    B.solid(u, v, 0.9, 0.5, 0.95);
  },
};

/** What stands in the window or on the low cases against the street's glass: small, on something h high. */
export function shown(B: Builder, m: Mid, u: number, y: number, v: number, big: boolean) {
  const r = B.r;
  if (m === 'bread') big ? (baguettes(B, u - 0.25, y, v), baguettes(B, u + 0.28, y, v - 0.1)) : loaf(B, u, y, v, 0.11, 1.4, r());
  else if (m === 'plush') big ? (plush(B, u, y, v, 0.85), plush(B, u + 0.42, y, v - 0.2, 0.4)) : plush(B, u, y, v, 0.42);
  else if (m === 'rack' || m === 'shoe') big ? (mannequin(B, u - 0.28, v + 0.05, y), mannequin(B, u + 0.3, v - 0.05, y)) : shoe(B, u, y, v);
  else if (m === 'cosme' || m === 'scent') big ? (bottle(B, 'aqBottle', u - 0.15, y, v, 0.19, 0.95, 16), bottle(B, 'aqRose', u + 0.3, y, v - 0.1, 0.12, 0.6, 14)) : bottle(B, 'aqBottle', u, y, v, 0.05, 0.24, 8);
  else if (m === 'wine') for (let k = 0; k < (big ? 5 : 1); k++) bottle(B, 'aqBottle', u + (k - (big ? 2 : 0)) * 0.2, y, v, 0.045, 0.34, 8);
  else if (big && (m === 'albums' || m === 'figure' || m === 'art')) standee(B, u, v, PI, y, 1.6);
  else if (m === 'plant') (B.cyl('aqCream', u, y, v, 0.16, 0.12, 0.24, 10), leaves(B, u, y + 0.55, v, 0.34, 0.55, 24));
  else if (m === 'living') B.cyl('aqBasket', u, y, v, big ? 0.34 : 0.14, big ? 0.28 : 0.11, big ? 0.5 : 0.2, 12);
  else if (m === 'phone') pack(B, u, y, v, big ? 0.5 : 0.12, big ? 1.0 : 0.22, 0.05, 0, 'aqScreen');
  else if (m === 'books' || m === 'pens') for (let k = 0; k < (big ? 9 : 2); k++) pack(B, u + (big ? ((k % 3) - 1) * 0.32 : 0), y + Math.floor(big ? k / 3 : k) * 0.05, v, 0.2, 0.05, 0.28, r() * 0.3, 'aqComics');
  else for (let k = 0; k < (big ? 7 : 1); k++) pack(B, u + (big ? (r() - 0.5) * 0.7 : 0), y + (k % 3) * 0.24, v + (big ? (r() - 0.5) * 0.3 : 0), 0.26, 0.24, 0.24, r() * 0.6);
}

/** A shop of the mall's own trades: shelves round it, the trade's fittings in the middle, the till at the back. */
export function* goods(B: Builder, R: Room, g: Goods, open: boolean): Generator<void> {
  const { hw, d } = R, r = B.r;
  const rack = g.mid === 'rack', side0 = 1.5, len = d - (open ? 0.9 : 0.5) - side0;
  for (const q of [-1, 1]) {
    const a = q < 0 ? PI / 2 : -PI / 2;
    if (rack) {
      rail(B, q * (hw - 0.36), side0 + len / 2, len, 1.72, 'v');
      B.box('laminate', q * (hw - 0.2), 1.95, side0 + len / 2, 0.36, 0.04, len);
      for (let v = side0 + 0.3; v < side0 + len - 0.2; v += 0.62) r() < 0.5 ? B.box(CLOTH[Math.floor(r() * CLOTH.length)], q * (hw - 0.2), 1.99, v, 0.28, 0.1 + r() * 0.14, 0.34, 0, 0.4) : shoe(B, q * (hw - 0.2), 1.99, v, a);
      B.solid(q * (hw - 0.35), side0 + len / 2, 0.3, len / 2, 2.1);
    } else if (g.wall === 'aqArt') {
      const n = Math.max(1, Math.round(len / 5));
      for (let k = 0; k < n; k++) B.quad('aqArt', q * (hw - 0.02), 1.65, side0 + (len * (k + 0.5)) / n, len / n - 0.3, 1.25, a);
    } else {
      shelves(B, q * hw, side0 + len / 2, len, a, g.wall);
      // its lamp along the shelves' head
      if (g.lamp !== 'light') B.box(g.lamp, q * (hw - 0.34), 2.38, side0 + len / 2, 0.05, 0.03, len);
    }
    B.spot(B.browse, q * (hw - 1.15), side0 + len * (0.25 + r() * 0.5), -a);
  }
  yield;
  const bv = d - 0.04;
  if (!open) {
    if (rack) {
      B.quad('mirror', -hw + 1.2, 1.25, d - 0.03, 0.9, 2.0, PI);
      B.box('fabric', hw - 1.0, 0, d - 0.55, 1.4, 2.15, 0.05);
      B.box('laminate', hw - 1.0, 2.15, d - 0.5, 1.6, 0.06, 1.0);
      B.solid(hw - 1.0, d - 0.3, 0.7, 0.3, 2.1);
    } else if (g.wall === 'aqArt') B.quad('aqArt', 0, 1.65, d - 0.03, 2 * hw - 1.6, 1.4, PI);
    else shelves(B, 0, bv, 2 * hw - 0.9, PI, g.wall);
  } else {
    // against the street's glass: low cases, their backs to it
    for (const q of [-1, 1]) B.box('laminate', q * hw * 0.55, 0, d - 0.45, hw * 0.75, 0.8, 0.5, 0, 1), B.solid(q * hw * 0.55, d - 0.45, hw * 0.375, 0.25, 0.8, true);
    for (let u = -hw + 0.7, i = 0; u < hw - 0.5; u += 0.5) {
      if (Math.abs(u) < hw * 0.2) continue;
      shown(B, g.mid, u, 0.8, d - 0.45, false);
      if (++i % 5 === 0) yield;
    }
  }
  yield;
  // the till
  const tu = hw - 2.2, tv = d - (open ? 2.3 : 2.2);
  B.counterBlock(tu - 0.95, tu + 0.95, tv, tv + 0.55, 1.0, 'aqWood', 'laminate');
  B.box('blackMetal', tu + 0.4, 1.0, tv + 0.3, 0.32, 0.26, 0.05);
  B.quad('monitor', tu + 0.4, 1.14, tv + 0.327, 0.29, 0.2, 0);
  shown(B, g.mid, tu - 0.45, 1.0, tv + 0.25, false);
  B.spot(B.staff, tu, tv + 0.95, PI);
  // the middle of the floor
  const cols = hw > 5.6 ? [-hw * 0.42, 0, hw * 0.42] : hw > 3.6 ? [-hw * 0.3, hw * 0.3] : [0];
  let i = 0;
  for (let v = 2.5; v < tv - 1.0; v += 2.4, i++)
    for (const [c, u] of cols.entries()) {
      FIT[g.mid](B, u, v, i + c * 2);
      if (r() < 0.4 && g.mid !== 'capsule' && g.mid !== 'art' && g.mid !== 'booth') B.spot(B.browse, u, v + 1.0, PI);
      yield;
    }
  // the window either side of the way in
  for (const q of [-1, 1]) {
    const u = q * (hw - 0.8);
    if (g.mid === 'bread' && q > 0) {
      // the trays and the tongs one takes first
      B.box('aqWood', u, 0, 0.75, 1.0, 0.85, 0.5, 0, 0.9);
      for (let k = 0; k < 8; k++) B.box('blackMetal', u - 0.2, 0.85 + k * 0.022, 0.75, 0.42, 0.015, 0.32);
      B.box('steel', u + 0.28, 1.25, 0.75, 0.34, 0.02, 0.02);
      for (const e of [-0.15, 0.17]) B.box('steel', u + 0.28 + e, 0.85, 0.75, 0.02, 0.4, 0.02);
      for (let k = 0; k < 5; k++) for (const e of [-0.008, 0.008]) B.box('steel', u + 0.17 + k * 0.055 + e, 0.98, 0.75, 0.008, 0.26, 0.02);
      B.solid(u, 0.75, 0.5, 0.25, 1.2);
      continue;
    }
    B.box('laminate', u, 0, 0.75, 1.2, 0.14, 0.8);
    B.solid(u, 0.75, 0.6, 0.4, 1.7);
    shown(B, g.mid, u, 0.14, 0.75, true);
    yield;
  }
}

// ------------------------------------------------------------------ ceilings and fronts
/** A shop's lamps under its ceiling at height H. */
export function lamps(B: Builder, g: Pick<Goods, 'lamp' | 'lamps'>, d: number, H: number) {
  const { hw } = B.room, k = g.lamp;
  if (g.lamps === 'panels') {
    const nu = Math.max(1, Math.round((2 * hw - 1) / 2.4)), nv = Math.max(1, Math.round((d - 1) / 2.4));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) B.box(k, -hw + 0.5 + ((i + 0.5) * (2 * hw - 1)) / nu, H - 0.02, 0.5 + ((j + 0.5) * (d - 1)) / nv, 0.58, 0.015, 0.58);
  } else if (g.lamps === 'rows') {
    for (let u = -hw + 1.2; u < hw - 0.8; u += 2.1) B.box(k, u, H - 0.03, d / 2, 0.09, 0.025, d - 1.4);
  } else if (g.lamps === 'spots') {
    for (let u = -hw + 1.3; u < hw - 0.9; u += 2.4) {
      B.box('blackMetal', u, H - 0.06, d / 2, 0.04, 0.04, d - 1.2);
      for (let v = 1.1; v < d - 0.8; v += 1.5) (B.cyl('blackMetal', u, H - 0.24, v, 0.045, 0.06, 0.18, 8), B.cyl(k, u, H - 0.246, v, 0.05, 0.05, 0.008, 8));
    }
  } else {
    for (let u = -hw + 1.4; u < hw - 0.9; u += 2.2)
      for (let v = 2.5; v < d - 1.2; v += 2.4) {
        B.box('blackMetal', u, 2.45, v, 0.012, H - 2.45, 0.012);
        B.cyl('blackMetal', u, 2.27, v, 0.05, 0.2, 0.2, 14);
        B.cyl(k, u, 2.255, v, 0.17, 0.17, 0.012, 14);
      }
  }
}

/** The square sign at right angles to the walk: the trade's word in the shop's colours. */
function bladeTex(word: string, name: string, bg: string, fg: string) {
  const key = `name:blade:${name}`;
  if (!made.has(key)) {
    made.add(key);
    defineTex(key, 128, 128, (g, r, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      pen.speckle(g, r, w, h, 120, '#000', 0.05);
      g.strokeStyle = fg;
      g.lineWidth = 4;
      g.strokeRect(9, 9, w - 18, h - 18);
      pen.text(g, word, w / 2, h * 0.43, word.length > 2 ? 34 : 52, fg, 900, 'center', w - 30);
      pen.text(g, name, w / 2, h * 0.79, 17, fg, 700, 'center', w - 30);
    });
  }
  return key;
}
const made = new Set<string>();
/** A plain coat in the shop's own colour. */
function paintTex(bg: string) {
  const key = `name:paint:${bg}`;
  if (!made.has(key)) {
    made.add(key);
    defineTex(key, 64, 64, (g, r, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      pen.speckle(g, r, w, h, 160, '#000', 0.05);
      pen.speckle(g, r, w, h, 120, '#fff', 0.05);
    }, true);
  }
  return key;
}
const MENU: Record<string, [string, string][]> = {
  cafe: [['아메리카노', '3,000'], ['카페라떼', '4,000'], ['딸기라떼', '5,500'], ['크로플', '4,800']],
  bread: [['소금빵', '2,800'], ['앙버터', '4,200'], ['바게트', '3,900'], ['단팥빵', '2,500']],
  food: [['정식', '11,000'], ['덮밥', '9,500'], ['세트', '14,000'], ['사이드', '4,000']],
  cosme: [['립 2개', '9,900'], ['마스크팩', '1,000'], ['선크림', '12,000'], ['향수', '15,000']],
};
function menuTex(kind: string, head: string, bg: string, fg: string) {
  const key = `name:stand:${kind}:${bg}`;
  if (!made.has(key)) {
    made.add(key);
    defineTex(key, 160, 256, (g, r, w, h) => {
      g.fillStyle = '#26282a';
      g.fillRect(0, 0, w, h);
      pen.speckle(g, r, w, h, 260, '#fff', 0.05);
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h * 0.24);
      pen.text(g, head, w / 2, h * 0.12, 24, fg, 900, 'center', w - 18);
      (MENU[kind] ?? MENU.food).forEach(([a, b], i) => {
        const y = h * (0.35 + i * 0.15);
        pen.text(g, a, 12, y, 17, '#f1ead8', 700, 'left', w * 0.55);
        pen.text(g, b, w - 12, y, 17, '#e6c987', 700, 'right', w * 0.4);
      });
    });
  }
  return key;
}

/** What a shop puts out in the walkway by its door, about (u, v), at most 0.6 m deep. */
function outside(B: Builder, kind: string, g: Goods | null, name: string, bg: string, fg: string, u: number, v: number) {
  const m = g?.mid;
  if (!m || m === 'bread' || m === 'cosme') {
    // a folding board with what there is and its price
    const t = menuTex(m === 'bread' ? 'bread' : m === 'cosme' ? 'cosme' : kind.includes('cafe') ? 'cafe' : 'food', m === 'cosme' ? '오늘의 특가' : '추천 메뉴', bg, fg);
    for (const s of [-1, 1]) {
      const geo = new THREE.BoxGeometry(0.03, 1.0, 0.56);
      geo.applyMatrix4(new THREE.Matrix4().makeRotationZ(s * 0.17).setPosition(u + s * 0.13, 0.5, v));
      B.add('blackMetal', geo);
      const p = new THREE.PlaneGeometry(0.52, 0.92);
      p.applyMatrix4(new THREE.Matrix4().makeRotationZ(s * 0.17).multiply(new THREE.Matrix4().makeRotationY((s * PI) / 2)).setPosition(u + s * 0.148, 0.505, v));
      B.add(t, p);
    }
    B.solid(u, v, 0.24, 0.28, 1.0);
  } else if (m === 'rack') {
    for (const s of [-0.55, 0.55]) (B.box('steel', u + s, 0, v, 0.03, 1.4, 0.03), B.box('steel', u + s, 0, v, 0.04, 0.03, 0.46));
    rail(B, u, v, 1.1, 1.38, 'u');
    B.quad('aqSale', u, 1.55, v - 0.01, 0.42, 0.26, PI);
    B.solid(u, v, 0.58, 0.27, 1.4);
  } else if (m === 'plush' || m === 'albums' || m === 'figure' || m === 'models') {
    standee(B, u, v, PI);
    B.solid(u, v, 0.3, 0.14, 1.7);
  } else if (m === 'capsule') {
    B.box('laminate', u, 0, v + 0.05, 1.24, 1.58, 0.46);
    for (const s of [-0.31, 0.31]) B.quad('aqCapsule', u + s, 0.82, v - 0.19, 0.6, 1.5, PI);
    B.solid(u, v + 0.05, 0.62, 0.23, 1.6);
  } else if (m === 'plant') {
    B.cyl('aqCream', u, 0, v, 0.24, 0.18, 0.42, 12);
    leaves(B, u, 0.95, v, 0.45, 0.95);
    B.solid(u, v, 0.26, 0.26, 1.5);
  } else if (m !== 'art' && m !== 'booth') {
    // a bin of the trade's small things at one price
    B.box('aqBasket', u, 0, v, 0.95, 0.62, 0.52, 0, 0.5);
    for (let k = 0; k < 14; k++) shown(B, m === 'scent' || m === 'living' || m === 'phone' || m === 'glasses' ? 'mart' : m, u - 0.36 + (k % 5) * 0.18, 0.5, v - 0.15 + Math.floor(k / 5) * 0.15, false);
    B.box('steel', u + 0.42, 0.6, v, 0.02, 0.6, 0.02);
    B.quad('aqSale', u + 0.22, 1.12, v - 0.02, 0.42, 0.26, PI);
    B.solid(u, v, 0.48, 0.27, 0.85);
  }
  void name;
}

/**
 * A shop's front to the walkway (v = 0, the walk towards -v) up to the ceiling at `top`: its piers,
 * the board with its name, the glass, shutter or portal, the blade sign, a sticker on the floor.
 */
export function front(B: Builder, q: { name: string; kind: string; bg: string; fg: string }, g: Goods | null, top: number, i: number, y0: number) {
  const { hw } = B.room, kind = g?.front ?? (q.kind === 'food' || i % 2 ? 'open' : 'glass'), look = i % 3;
  const paint = paintTex(q.bg), coat = look === 0 ? 'aqPortal' : look === 1 ? 'aqWood' : 'aqSteelSide';
  const way = kind === 'glass' ? Math.min(2.2, hw * 0.45) : hw - 0.3;
  B.box(coat, 0, 2.75, 0.02, 2 * hw + 0.16, top - 2.75, 0.22, 0, 1.2);
  if (look === 1) B.box(paint, 0, 2.86, -0.1, 2 * hw + 0.1, 0.96, 0.05, 0, 0.8);
  for (const s of [-1, 1]) {
    B.box(coat, s * hw, 0, 0.02, 0.18, 2.75, 0.24, 0, 1.2);
    if (kind === 'frame') {
      B.box(paint, s * (hw - 0.21), 0, -0.02, 0.24, 2.75, 0.42, 0, 0.8);
      B.box(g?.lamp ?? 'light', s * (hw - 0.335), 0.02, 0.1, 0.012, 2.66, 0.05);
      B.solid(s * (hw - 0.21), -0.02, 0.13, 0.21, 2.75);
      continue;
    }
    B.box('blackMetal', s * way, 0, 0, 0.05, 2.75, 0.08);
    const m = (hw + way) / 2;
    if (hw - way > 0.4) {
      B.box('glass', s * m, 0.08, 0, hw - way - 0.1, 2.66, 0.012);
      B.box('blackMetal', s * m, 0, 0, hw - way, 0.08, 0.08);
      B.solid(s * m, 0, (hw - way) / 2, 0.06, 2.75);
    }
  }
  if (kind === 'frame') (B.box(paint, 0, 2.51, -0.02, 2 * hw - 0.2, 0.24, 0.42, 0, 0.8), B.box(g?.lamp ?? 'light', 0, 2.5, 0.1, 2 * hw - 0.7, 0.012, 0.05));
  if (kind === 'half') (B.box('aqShutter', 0, 2.2, 0.1, 2 * hw - 0.3, 0.56, 0.04), B.box('steel', 0, 2.16, 0.1, 2 * hw - 0.3, 0.05, 0.06));
  // the name: on a board in the middle, along the painted band, or towards one side
  const nw = Math.min(look === 1 ? 5 : 4.4, 2 * hw - 1), at = look === 2 ? (i % 2 ? 1 : -1) * Math.max(0, hw - nw / 2 - 0.5) : 0;
  if (look !== 1) B.box('blackMetal', at, 2.99, -0.12, nw + 0.08, nw * 0.1875 + 0.06, 0.08);
  B.quad(nameTex(q.name, q.bg, q.fg), at, (look === 1 ? 2.87 : 3.02) + nw * 0.09375, -0.17, nw, nw * 0.1875, PI);
  // the blade sign over the walkway
  const e = (look === 2 ? -Math.sign(at || 1) : i % 2 ? 1 : -1) * (hw - 0.12), t = bladeTex(g?.word ?? (q.kind === 'food' ? '식당' : '커피'), q.name, q.bg, q.fg);
  B.box('blackMetal', e, 3.08, -0.52, 0.09, 0.62, 0.62);
  B.box('blackMetal', e, 3.55, -0.16, 0.04, 0.04, 0.2);
  for (const s of [-1, 1]) B.quad(t, e + s * 0.048, 3.39, -0.52, 0.56, 0.56, (s * PI) / 2);
  // what it puts out, a sticker on the floor before the door
  if (i % 4 !== 3) outside(B, q.kind, g, q.name, q.bg, q.fg, (i % 2 ? -1 : 1) * (hw - 0.95), -0.62);
  if (i % 3 !== 1) lying(B, 'aqSticker', (i % 2 ? 1 : -1) * Math.min(1.1, hw * 0.3), y0 + 0.014, -0.95, 0.8, 0.8, PI + (B.r() - 0.5) * 0.5, 2, (i * 5 + q.name.length) % 4);
}

// ------------------------------------------------------------------ light on the floor and the ceiling
let shadeM: THREE.MeshBasicMaterial | null = null;
/** The soft dark under furniture and feet. */
export function shadeMat() {
  if (shadeM) return shadeM;
  const n = 64, a = new Uint8Array(n * n * 4);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const e = (x: number) => Math.min(1, Math.min(x + 0.5, n - x - 0.5) / (n * 0.24)), f = (t: number) => t * t * (3 - 2 * t);
      a[(i * n + j) * 4 + 3] = 150 * f(e(i)) * f(e(j));
    }
  const t = new THREE.DataTexture(a, n, n);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return (shadeM = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
}

const lit = new WeakSet<THREE.Material>();
/**
 * The concourse's light lines seen in the polished floor and washing the ceiling they hang from:
 * the lines are known (render/aqmall.ts: triangles 6 m long between v -2.4 and 2.4), so the shader
 * works out where the mirrored view meets the ceiling and how near a line that is.
 */
export function underLamps(key: string) {
  const m = mat(key) as THREE.MeshStandardMaterial;
  if (lit.has(m)) return m;
  lit.add(m);
  const [ux, uz] = aqWorld(1, 0), [vx, vz] = aqWorld(0, 1);
  const f = (x: number) => x.toFixed(6);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMall;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMall = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vMall;
float mallLine(vec2 p) {
  float t = abs(fract((p.x + 34.0) / 6.0) * 2.0 - 1.0), d = abs(p.y - 2.4 + 4.8 * t) * 0.53;
  if (p.x > -4.0 && p.x < 2.0) d = min(abs(p.y + 2.6), abs(p.y - 0.1));
  return d + max(0.0, max(-34.0 - p.x, p.x - 50.0));
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec2 mq = vMall.xz - vec2(${f(AQ.x)}, ${f(AQ.z)});
  vec2 mp = vec2(dot(mq, vec2(${f(ux - AQ.x)}, ${f(uz - AQ.z)})), dot(mq, vec2(${f(vx - AQ.x)}, ${f(vz - AQ.z)})));
  vec3 mr = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  vec3 mn = inverseTransformDirection(normal, viewMatrix);
  if (mn.y > 0.5) {
    float mh = (vMall.y < 3.0 ? 6.2 : 4.1) / max(mr.y, 0.04);
    float mw = 0.07 + 0.03 * mh, md = mallLine(mp + mh * vec2(dot(mr.xz, vec2(${f(ux - AQ.x)}, ${f(uz - AQ.z)})), dot(mr.xz, vec2(${f(vx - AQ.x)}, ${f(vz - AQ.z)}))));
    float fr = 0.05 + 0.42 * pow(1.0 - clamp(mr.y, 0.0, 1.0), 4.0);
    // (the joints do not shine; a wide glow round each line's sharp image)
    float js = smoothstep(0.18, 0.42, diffuseColor.g);
    totalEmissiveRadiance += vec3(1.0, 0.94, 0.83) * js * fr * (0.75 * exp(-md * md / (mw * mw)) + 0.18 * exp(-md / 0.9)) * step(abs(mp.y), 3.6);
  } else if (mn.y < -0.5) {
    float md = mallLine(mp);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.94, 0.83) * (0.55 * exp(-md / 0.22) + 0.25 * exp(-md / 0.9)) * step(abs(mp.y), 3.6);
  }
}`);
  };
  m.customProgramCacheKey = () => 'aqmall-light';
  return m;
}

/** A food place: the open kitchen across the back, tables before it. */
export function food(B: Builder, R: Room) {
  const { hw, d } = R, kv = d - 3.0;
  B.counterBlock(-hw + 0.15, hw - 1.3, kv, kv + 0.6, 1.05, 'aqWood', 'steel');
  B.quad('aqKitchenPass', 0, 1.75, d - 0.03, 2 * hw - 0.2, 2.4, PI);
  B.box('steel', -0.5, 0, d - 0.55, 2 * hw - 2, 0.9, 0.7, 0, 1);
  B.solid(-0.5, d - 0.55, hw - 1, 0.35, 0.9);
  for (let u = -hw + 0.8; u < hw - 1.6; u += 1.5) {
    B.cyl('blackMetal', u, 2.2, kv + 0.1, 0.05, 0.17, 0.2, 12);
    B.cyl('light', u, 2.19, kv + 0.1, 0.13, 0.13, 0.012, 12);
    B.box('blackMetal', u, 2.4, kv + 0.1, 0.012, 1.1, 0.012);
    B.cyl('aqDoll', u + 0.4, 1.05, kv + 0.3, 0.13, 0.07, 0.07, 12);
  }
  B.spot(B.staff, -hw * 0.3, kv + 1.1, PI);
  B.spot(B.staff, hw * 0.35, kv + 1.4, PI * 0.8);
  for (let u = -hw + 1.3; u < hw - 0.9; u += 2.3)
    for (let v = 1.7; v < kv - 1.4; v += 2.1) {
      if (Math.abs(u) < 0.8) continue;
      B.table(u, v, 1.1, 0.7, 'woodTop');
      for (const q of [-0.28, 0.28]) (B.chair(u + q, v - 0.6, 0, 'woodTop'), B.chair(u + q, v + 0.6, PI, 'woodTop'));
      B.cyl('aqDoll', u - 0.25, 0.72, v - 0.12, 0.1, 0.06, 0.06, 12);
      B.cyl('steel', u + 0.1, 0.72, v, 0.035, 0.035, 0.12, 8);
    }
}

