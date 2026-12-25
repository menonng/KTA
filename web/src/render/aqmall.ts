// The inside of 애겸타워's mall (render/aqsite.ts, the outside: render/aqtower.ts), floor by floor:
// the shops along the concourse on the first to the fifth floor, the escalators up through the
// well, the offices' lobby behind the street escalator, the lounges at the ends, the hotel's
// lobby on the seventh floor. play/mall.ts builds a floor a slice at a time when it is near, moves
// the lifts and the escalators and puts the people in.
//
// After photographs of the mall's floors and the published floor guides (looked at only; the shops
// are fictional, docs/brand-bible.md 3.17): cosmetics first behind the front doors, cafes and a
// bakery along the forest trail and the convenience store at the south-east corner on the first
// floor; characters and fans' goods on the second beside the offices' lobby in white marble;
// living and hobbies on the third; fashion and the exhibition on the fourth; figures, comics,
// capsule toys and the food places under a black open ceiling on the fifth. White ceilings with
// panels of expanded metal and thin light lines set in triangles. Estimated: the shops' widths,
// which side each is on, the lifts' place, the well's.
//
// Frames: u along the tower to the south-east, v across it to the south-west (aqsite.ts). The first
// floor stands on the land and reaches up to the level soffit (`fitY`); the others are level, lifted
// with the tower (`aqPad`).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { polySurface, type Surface } from '../play/climb';
import { AQ, FLOORS, HOTEL_Y, STREET_ESC, WELLS, aqPad, aqWorld, fitY } from './aqsite';
import { Builder, furnish, type Kind, type Room, type Seat, type Spot } from './interiors';
import { glassMat, mat, nameTex } from './intex';
import { padGeometry, terrainT } from './terrain';
import { PACK_N } from './malltex';

export type Rect = [u0: number, u1: number, v0: number, v1: number];
const PI = Math.PI;

// ------------------------------------------------------------------ the plan
/** What a shop sells: its shelves' texture, floor, walls and what stands in the middle. */
interface Goods {
  wall: string;
  floor: string;
  paint: string;
  mid: 'pack' | 'plush' | 'rack' | 'capsule' | 'art' | 'booth' | 'figure' | 'plant' | 'phone' | 'shoe';
}
const GOODS = {
  cosme: { wall: 'aqCosme', floor: 'floorWhite', paint: 'wallWhite', mid: 'pack' },
  fan: { wall: 'aqAlbums', floor: 'floorDark', paint: 'wallDark', mid: 'pack' },
  plush: { wall: 'aqPlushWall', floor: 'aqOak', paint: 'wallWhite', mid: 'plush' },
  stationery: { wall: 'aqStationery', floor: 'aqOak', paint: 'wallWhite', mid: 'pack' },
  living: { wall: 'aqKitchen', floor: 'aqOak', paint: 'aqWood', mid: 'pack' },
  scent: { wall: 'aqScent', floor: 'floorWood', paint: 'wallConcrete', mid: 'pack' },
  green: { wall: 'aqGreens', floor: 'floorEpoxy', paint: 'wallConcrete', mid: 'plant' },
  glasses: { wall: 'aqGlasses', floor: 'floorWhite', paint: 'wallWhite', mid: 'pack' },
  shoes: { wall: 'aqShoes', floor: 'floorEpoxy', paint: 'wallConcrete', mid: 'shoe' },
  fashion: { wall: 'clothesRack', floor: 'aqOak', paint: 'wallWhite', mid: 'rack' },
  street: { wall: 'clothesRack', floor: 'floorEpoxy', paint: 'wallConcrete', mid: 'rack' },
  books: { wall: 'aqBooks', floor: 'floorWood', paint: 'aqWood', mid: 'pack' },
  figures: { wall: 'aqFigures', floor: 'floorDark', paint: 'wallDark', mid: 'figure' },
  models: { wall: 'aqModels', floor: 'floorTile', paint: 'wallWhite', mid: 'pack' },
  capsule: { wall: 'aqCapsule', floor: 'floorWhite', paint: 'wallWhite', mid: 'capsule' },
  gallery: { wall: 'aqArt', floor: 'floorEpoxy', paint: 'wallWhite', mid: 'art' },
  photo: { wall: 'aqBooth', floor: 'floorWhite', paint: 'wallWhite', mid: 'booth' },
  phone: { wall: 'aqPhones', floor: 'floorWhite', paint: 'wallWhite', mid: 'phone' },
  wine: { wall: 'aqWine', floor: 'floorDark', paint: 'aqWood', mid: 'pack' },
  bread: { wall: 'aqBread', floor: 'aqOak', paint: 'wallTile', mid: 'pack' },
  mart: { wall: 'shelfGoods', floor: 'floorWhite', paint: 'wallWhite', mid: 'pack' },
} satisfies Record<string, Goods>;
type Trade = keyof typeof GOODS;

export interface Unit {
  name: string;
  /** A trade of the mall's own, or one laid out like the street's shops (render/interiors.ts). */
  kind: Trade | `shop:${Kind}` | 'food';
  u0: number;
  u1: number;
  /** Front and back lines; the back higher than the front: on the south-west side. */
  front: number;
  back: number;
  bg: string;
  fg: string;
  /** Its back is the street's glass (the first floor). */
  open?: boolean;
}
const S = (name: string, kind: Unit['kind'], u0: number, u1: number, bg: string, fg: string, front = 3.2, back = 14): Unit => ({ name, kind, u0, u1, front, back, bg, fg });
const N = (name: string, kind: Unit['kind'], u0: number, u1: number, bg: string, fg: string, front = -3, back = -14.4): Unit => ({ name, kind, u0, u1, front, back, bg, fg });
const G = (q: Unit): Unit => ({ ...q, open: true, back: q.back > 0 ? 12.3 : -14.4 });

export const UNITS: Unit[][] = [
  [
    G(S('올리브올드', 'cosme', -35.8, -25.5, '#2c4a4e', '#f2efe4')),
    G(S('스타덕스', 'shop:cafe', -25.5, -13, '#3b2a22', '#f0e6d2')),
    G(S('이달의 팝업', 'plush', -13, 3.5, '#96493c', '#fbf1dc', 7.6)),
    G(S('빵굽는고래', 'bread', 3.5, 15.6, '#46606e', '#f8f1e2')),
    G(S('SQ텔레콤', 'phone', 20.4, 31.5, '#b0562e', '#fdf6ea')),
    G(S('포도창고', 'wine', 31.5, 42, '#542a34', '#f0dfc0')),
    G(S('GG24', 'mart', 42, 53.8, '#285478', '#f4f4ee')),
    G(N('한입도넛', 'bread', -35.8, -25, '#ba6c68', '#fff4e6')),
    G(N('기가커피', 'shop:cafe', -25, -12, '#3a3430', '#f2c860')),
    G(N('키링정거장', 'plush', -12, 3.8, '#c49646', '#34281a')),
    G(N('우산정류장', 'stationery', 34.2, 41, '#3e5854', '#eef0e2')),
  ],
  [
    S('위드뭉치', 'plush', -36, -24, '#d8a24a', '#3a2a1c'),
    S('최애상점', 'fan', -24, -10, '#3a3346', '#f2e8f0'),
    S('응원봉연구소', 'fan', -10, 3.5, '#23343c', '#cfe6e0', 7.6),
    S('인생여덟컷', 'photo', 3.5, 16, '#e8c9c2', '#5a2f33'),
    S('모서리안경', 'glasses', 16, 27, '#f0ebdf', '#33302c'),
    S('스티커공방', 'stationery', 27, 38, '#a65a3c', '#fdf2de'),
    S('젤리곰상회', 'plush', 38, 49, '#6e8f74', '#fbf6e6'),
    N('앨범다락', 'fan', -36, -24, '#2c2a30', '#e6c88a'),
    N('도트문구', 'stationery', -24, -12, '#e6dcc6', '#3c4a5e'),
    N('파도양말', 'shoes', -12, -1, '#4e7686', '#f2f0e4'),
    N('리본살롱', 'cosme', -1, 9, '#c88a86', '#fff6ee'),
    N('한끗스토어', 'street', 25, 36, '#2b2d30', '#ece8de'),
    N('구름모자', 'street', 36, 45, '#d9d2c2', '#3a3f48'),
  ],
  [
    S('무늬없는살림', 'living', -36, -24, '#7a2e2a', '#f6efe2'),
    S('다사소', 'mart', -24, -10, '#a63f34', '#fff6e8'),
    S('초록화분집', 'green', -10, 3.5, '#3c5a40', '#eef0dc', 7.6),
    S('나무숟가락', 'living', 3.5, 16, '#8a6844', '#fbf2e0'),
    S('향기서랍', 'scent', 16, 27, '#4a3e36', '#ead9bc'),
    S('종이비행기문구', 'stationery', 27, 38, '#e8e2d2', '#7a3e30'),
    S('상자찻집', 'shop:cafe', 38, 49, '#5e4c3a', '#f2e6cc'),
    N('밤산책잡화', 'living', -36, -24, '#26303e', '#e8d8a8'),
    N('그릇장', 'living', -24, -12, '#e4dccb', '#4c4238'),
    N('반짝공방', 'glasses', -12, -1, '#9c7c50', '#fdf6e4'),
    N('실타래', 'living', -1, 9, '#b46e5e', '#fdf2e4'),
    N('엽서도서관', 'books', 25, 36, '#5a4634', '#f2e6cc'),
    N('이불나라', 'living', 36, 45, '#8ca0ac', '#fbf8ee'),
  ],
  [
    S('MWOSINSA', 'street', -36, -24, '#1f1f20', '#f4f2ec'),
    S('데님공업사', 'street', -24, -10, '#3a4c64', '#f0ead8'),
    S('옷장구름', 'fashion', -10, 3.5, '#dfd8ca', '#474038', 7.6),
    S('모퉁이의류', 'fashion', 3.5, 16, '#8a5444', '#fbf0de'),
    S('발끝편집샵', 'shoes', 16, 27, '#2e2f31', '#e4c06a'),
    S('빈티지다락', 'fashion', 27, 38, '#6c5236', '#f2e2c0'),
    S('운동화골목', 'shoes', 38, 49, '#dcd8ce', '#2b2d30'),
    N('전시홀 사각', 'gallery', -36, -24, '#f2f0ea', '#2b2a28'),
    N('니트니트', 'fashion', -24, -12, '#b99a72', '#fff8ea'),
    N('가죽노트', 'scent', -12, -1, '#5a3c2a', '#efdcb8'),
    N('실버리본', 'glasses', -1, 9, '#c9cbcc', '#33363a'),
    N('하루한벌', 'fashion', 25, 36, '#4c5648', '#f0ecdc'),
    N('주말옷장', 'street', 36, 45, '#a86a3e', '#fdf4e2'),
  ],
  [
    S('피규어성', 'figures', -36, -24, '#2c2836', '#f0d68a'),
    S('만화섬', 'books', -24, -10, '#a8483a', '#fff4e0'),
    S('뽑기왕국', 'capsule', -10, 3.5, '#d2a03a', '#3a2814', 7.6),
    S('프라모델공방', 'models', 3.5, 16, '#4a5a66', '#f4f2e8'),
    S('토끼굴카페', 'shop:cafe', 16, 27, '#4e7046', '#fbf6e0'),
    S('카레번지', 'food', 27, 38, '#b4742c', '#fff6e2'),
    S('라멘등대', 'food', 38, 49, '#7c2f28', '#f8ead0'),
    N('카드마스터즈', 'figures', -36, -24, '#26343c', '#e6d8b0'),
    N('모니터속상점', 'fan', -24, -12, '#3c3050', '#e8def0'),
    N('돈까스연구회', 'food', -12, -1, '#5c3a22', '#fbe9c6'),
    N('솥밥상회', 'food', -1, 9, '#3a3a34', '#efe0b6'),
    N('철판열차', 'food', 25, 36, '#33363a', '#f0b25a'),
    N('마라기차', 'food', 36, 45, '#8a2f26', '#ffe9c4'),
  ],
];

/** The lifts: middle (u, v) of the car, its stops (floor index, 9 the hotel; the side it opens). */
export interface LiftPlan {
  u: number;
  v: number;
  stops: { f: number; side: 1 | -1; label: string }[];
}
export const HOTEL_F = 9;
const MALL_STOPS = [0, 1, 2, 3, 4].map((f) => ({ f, side: 1 as const, label: String(f + 1) }));
export const LIFTS: LiftPlan[] = [
  { u: 12.2, v: -4.25, stops: MALL_STOPS },
  { u: 15.2, v: -4.25, stops: MALL_STOPS },
  { u: 47.2, v: -5.0, stops: [{ f: 0, side: -1, label: '1' }, { f: HOTEL_F, side: 1, label: '7' }] },
];
/** The shafts through the floors. */
const SHAFTS: Rect[] = LIFTS.map((L) => [L.u - 0.97, L.u + 0.97, L.v - 0.9, L.v + 0.9]);
const shafted = (r: Rect[]) => SHAFTS.reduce((q, h) => minus(q, h), r);
/** Half the car's inside, its height, the door's width and height. */
export const CAR = { hw: 0.85, hd: 0.8, H: 2.35, door: 1.1, dh: 2.1 };

/** An escalator lane: foot and head (u, v), the floors it joins, which way it runs, its sides. */
export interface Lane {
  a: [number, number];
  b: [number, number];
  y0: number;
  y1: number;
  dir: 1 | -1;
  floor: number;
  side: 'aqSteelSide' | 'aqEscSide' | 'aqPortal';
}
/** Half a lane's width (the steps). */
export const LANE_W = 0.5;
export function lanes(): Lane[] {
  const pad = aqPad(), out: Lane[] = [];
  const onLand = ([u, v]: [number, number]) => terrainT(...aqWorld(u, v)) - pad;
  for (let k = 0; k < 4; k++)
    for (const [v, dir] of [[4.95, 1], [3.65, -1]] as const) {
      const a: [number, number] = [k ? -7.5 : -11, v];
      out.push({ a, b: [1.0, v], y0: k ? FLOORS[k] : onLand(a), y1: FLOORS[k + 1], dir, floor: k, side: 'aqSteelSide' });
    }
  const { office, mall } = STREET_ESC;
  out.push({ a: office.foot, b: office.head, y0: onLand(office.foot), y1: FLOORS[1], dir: 1, floor: 0, side: 'aqPortal' });
  out.push({ a: mall.foot, b: mall.head, y0: onLand(mall.foot), y1: FLOORS[1], dir: 1, floor: 0, side: 'aqEscSide' });
  return out;
}

/** The floor plates: rectangles less the wells (the first floor is the land). */
function minus(rs: Rect[], h: readonly number[]): Rect[] {
  return rs.flatMap(([a, b, c, d]) => {
    const [ha, hb, hc, hd] = h;
    if (ha >= b || hb <= a || hc >= d || hd <= c) return [[a, b, c, d] as Rect];
    const out: Rect[] = [];
    if (ha > a) out.push([a, ha, c, d]);
    if (hb < b) out.push([hb, b, c, d]);
    const x0 = Math.max(a, ha), x1 = Math.min(b, hb);
    if (hc > c) out.push([x0, x1, c, hc]);
    if (hd < d) out.push([x0, x1, hd, d]);
    return out;
  });
}
/** Inner edges of the upper floors. */
export const IN = { u0: -48.8, u1: 57.95, v0: -15.4, v1: 16.7, nv: -10.6, nu: -36 };
export function plates(k: number): Rect[] {
  let r: Rect[] = [[IN.nu, IN.u1, IN.v0, IN.v1], [IN.u0, IN.nu, IN.nv, IN.v1]];
  if (k === 1) for (const h of WELLS) r = minus(r, h);
  else r = minus(r, WELLS[2]);
  return shafted(r);
}
/** The ceiling across the mall's well over floor k, seen while the floor over it is not drawn. */
export function wellCap(k: number) {
  const [a, b, c, d] = WELLS[2], B = new Builder(frame(0, 1));
  B.flat('aqCeil', a, b, c, d, FLOORS[k + 1] - 0.02, false, 3.2);
  const g = B.finish().children[0] as THREE.Mesh;
  padGeometry(g.geometry, aqPad());
  return g;
}
/** The hotel lobby's rooms on the seventh floor. */
export const HOTEL: Rect[] = [[20, 45.6, -7.3, 6], [45.6, 49.2, -3.75, 0.8]];

// ------------------------------------------------------------------ building
export interface Built {
  k: number;
  group: THREE.Group;
  solids: Surface[];
  floors: Surface[];
  seats: Seat[];
  staff: (Spot & { unit: string })[];
  browse: Spot[];
  /** Height of the floor over the pad. */
  y: number;
  tris: number;
}

/**
 * A builder that only notes its boxes down, and makes them a few at a time (`flush`): a street
 * shop's layout (render/interiors.ts `furnish`) runs in one go, a cafe's hundred chairs with it.
 */
class Slow extends Builder {
  private ops: (() => void)[] = [];
  override box(...a: Parameters<Builder['box']>) {
    this.ops.push(() => super.box(...a));
  }
  override cyl(...a: Parameters<Builder['cyl']>) {
    this.ops.push(() => super.cyl(...a));
  }
  override quad(...a: Parameters<Builder['quad']>) {
    this.ops.push(() => super.quad(...a));
  }
  override sheet(...a: Parameters<Builder['sheet']>) {
    this.ops.push(() => super.sheet(...a));
  }
  override flat(...a: Parameters<Builder['flat']>) {
    this.ops.push(() => super.flat(...a));
  }
  *flush(): Generator<void> {
    for (let i = 0; i < this.ops.length; i++) {
      this.ops[i]();
      if (i % 24 === 23) yield;
    }
    this.ops.length = 0;
    yield;
  }
}

/** A room whose own axes are the tower's (u, v), its floor at y. */
export const frame = (y: number, seed: number): Room => {
  const [x, z] = [AQ.x, AQ.z], [ux, uz] = aqWorld(1, 0), [vx, vz] = aqWorld(0, 1);
  return { kind: 'office', name: '', hw: 0, d: 0, H: 4, du: 0, door: 0, seed, x, y, z, nx: vx - x, nz: vz - z, tx: ux - x, tz: uz - z };
};
/** A shop's room: v inwards from its front, u to the left of someone facing in. */
function unitRoom(q: Unit, y: number, H: number, seed: number): Room {
  const s = q.back > q.front ? 1 : -1, [x, z] = aqWorld((q.u0 + q.u1) / 2, q.front), [ux, uz] = aqWorld(1, 0), [vx, vz] = aqWorld(0, 1);
  const kind = q.kind.startsWith('shop:') ? (q.kind.slice(5) as Kind) : 'clothes';
  return { kind, name: q.name, hw: (q.u1 - q.u0) / 2 - 0.08, d: Math.abs(q.back - q.front), H, du: 0, door: 2.6, seed, x, y, z, nx: (vx - AQ.x) * s, nz: (vz - AQ.z) * s, tx: (ux - AQ.x) * s, tz: (uz - AQ.z) * s };
}

type Uv = THREE.BufferAttribute;
/** A pack: a box whose faces all show one design of the atlas. */
function pack(B: Builder, u: number, y: number, v: number, w: number, h: number, d: number, a = 0) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.getAttribute('uv') as Uv, i = Math.floor(B.r() * PACK_N), j = Math.floor(B.r() * PACK_N);
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + 0.03 + uv.getX(k) * 0.94) / PACK_N, (j + 0.03 + uv.getY(k) * 0.94) / PACK_N);
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y + h / 2, v));
  B.add('aqPack', g);
}
function ball(B: Builder, key: string, u: number, y: number, v: number, r: number, sy = 1, seg = 8) {
  const g = new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2));
  g.scale(1, sy, 1).translate(u, y, v);
  B.add(key, g);
}
/** A pot plant's crown: pointed leaves springing from a stem, about r across at height y. */
function leaves(B: Builder, u: number, y: number, v: number, r: number, h: number) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], n = 46;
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
function plush(B: Builder, u: number, y: number, v: number, s: number) {
  ball(B, 'aqFur', u, y + s * 0.34, v, s * 0.36);
  ball(B, 'aqFur', u, y + s * 0.82, v, s * 0.3);
  for (const q of [-1, 1]) ball(B, 'aqFur', u + q * s * 0.2, y + s * 1.08, v, s * 0.11, 1, 6);
}
const CLOTH = ['aqKnit', 'aqDenim', 'aqCheck', 'fabric'];
/** A dressed mannequin on its plate. */
function mannequin(B: Builder, u: number, v: number, y = 0) {
  const top = CLOTH[Math.floor(B.r() * 4)], low = B.r() < 0.6 ? 'aqDenim' : 'vinylBlack';
  B.cyl('steel', u, y, v, 0.2, 0.2, 0.02, 14);
  for (const q of [-0.09, 0.09]) B.cyl(low, u + q, y + 0.06, v, 0.085, 0.06, 0.82, 8);
  B.cyl(top, u, y + 0.84, v, 0.19, 0.16, 0.56, 10);
  for (const q of [-1, 1]) B.cyl(top, u + q * 0.235, y + 0.78, v, 0.055, 0.045, 0.6, 7);
  B.cyl('aqDoll', u, y + 1.4, v, 0.05, 0.055, 0.1, 8);
  ball(B, 'aqDoll', u, y + 1.6, v, 0.1, 1.25);
}
/** A wall of shelves along the wall line at (u, v), w long, facing a: the goods' picture, real boards out of it. */
function shelves(B: Builder, u: number, v: number, w: number, a: number, key: string, dep = 0.38, h = 2.35) {
  const side = Math.abs(Math.sin(a)) > 0.5, fu = Math.sin(a), fv = Math.cos(a);
  const n = Math.max(1, Math.round(w / 2)), step = w / n;
  B.box('laminate', u + fu * dep * 0.25, 0, v + fv * dep * 0.25, side ? dep * 0.5 : w, h + 0.05, side ? w : dep * 0.5, 0, 1.2);
  for (let k = 0; k < n; k++) {
    const t = -w / 2 + step * (k + 0.5);
    B.quad(key, u + fu * (dep * 0.5 + 0.004) + (side ? 0 : t), h / 2 + 0.03, v + fv * (dep * 0.5 + 0.004) + (side ? t : 0), step - 0.04, h - 0.06, a);
  }
  const boards = key === 'aqCapsule' || key === 'aqBooth' ? 0 : 5;
  for (let j = 0; j <= boards; j++) {
    const y = (h * j) / 5;
    if (boards) B.box('laminate', u + fu * dep * 0.72, y, v + fv * dep * 0.72, side ? dep * 0.46 : w, 0.03, side ? w : dep * 0.46);
  }
  B.solid(u + fu * dep * 0.5, v + fv * dep * 0.5, side ? dep * 0.5 : w / 2, side ? w / 2 : dep * 0.5, h);
}

/** A shop of the mall's own trades: shelves round it, tables in the middle, the till at the back. */
function* goods(B: Builder, R: Room, g: Goods, open: boolean): Generator<void> {
  const { hw, d } = R, r = B.r;
  const rack = g.wall === 'clothesRack', side0 = 1.5, len = d - (open ? 0.9 : 0.5) - side0;
  for (const q of [-1, 1]) {
    const a = q < 0 ? PI / 2 : -PI / 2;
    if (rack) {
      B.box('steel', q * (hw - 0.4), 1.62, side0 + len / 2, 0.03, 0.03, len);
      B.quad('clothesRack', q * (hw - 0.38), 1.05, side0 + len / 2, len, 1.2, a);
      B.quad('clothesRack', q * (hw - 0.44), 1.05, side0 + len / 2, len, 1.2, a);
      B.box('laminate', q * (hw - 0.2), 1.9, side0 + len / 2, 0.36, 0.04, len);
      for (let v = side0 + 0.3; v < side0 + len - 0.2; v += 0.55) pack(B, q * (hw - 0.2), 1.94, v, 0.26, 0.16 + r() * 0.16, 0.36);
      B.solid(q * (hw - 0.35), side0 + len / 2, 0.3, len / 2, 2.1);
    } else if (g.wall === 'aqArt') {
      const n = Math.max(1, Math.round(len / 5));
      for (let k = 0; k < n; k++) B.quad('aqArt', q * (hw - 0.02), 1.65, side0 + (len * (k + 0.5)) / n, len / n - 0.3, 1.25, a);
    } else shelves(B, q * hw, side0 + len / 2, len, a, g.wall);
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
    for (let u = -hw + 0.7, i = 0; u < hw - 0.5; u += 0.62) {
      if (Math.abs(u) < hw * 0.2) continue;
      if (g.mid === 'plush') plush(B, u, 0.8, d - 0.45, 0.42);
      else pack(B, u, 0.8, d - 0.45, 0.3, 0.22 + r() * 0.24, 0.26);
      if (++i % 5 === 0) yield;
    }
  }
  yield;
  // the till
  const tu = hw - 2.2, tv = d - (open ? 2.3 : 2.2);
  B.counterBlock(tu - 0.95, tu + 0.95, tv, tv + 0.55, 1.0, 'aqWood', 'laminate');
  B.box('blackMetal', tu + 0.4, 1.0, tv + 0.3, 0.32, 0.26, 0.05);
  B.quad('monitor', tu + 0.4, 1.14, tv + 0.327, 0.29, 0.2, 0);
  pack(B, tu - 0.45, 1.0, tv + 0.25, 0.3, 0.12, 0.22);
  B.spot(B.staff, tu, tv + 0.95, PI);
  // the middle of the floor: rows of tables, or the trade's own pieces
  const vs: number[] = [];
  for (let v = 2.5; v < tv - 1.0; v += 2.4) vs.push(v);
  const cols = hw > 5.6 ? [-hw * 0.42, 0, hw * 0.42] : hw > 3.6 ? [-hw * 0.3, hw * 0.3] : [0];
  for (const v of vs) {
    for (const u of cols) {
      if (g.mid === 'capsule') {
        for (const q of [-1, 1]) for (let k = -1; k <= 1; k++) B.quad('aqCapsule', u + k * 0.62, 0.82, v + q * 0.28, 0.6, 1.5, q > 0 ? 0 : PI);
        B.box('laminate', u, 0, v, 1.9, 1.58, 0.54);
        B.solid(u, v, 0.95, 0.28, 1.6);
        B.spot(B.browse, u, v + 0.95, PI);
        continue;
      }
      if (g.mid === 'booth') {
        B.box('laminate', u, 0, v + 0.5, 1.7, 2.2, 1.5, 0, 1);
        B.quad('aqBooth', u, 1.12, v - 0.255, 1.5, 2.1, PI);
        for (const q of [-1, 1]) B.quad('aqBooth', u + q * 0.855, 1.12, v + 0.5, 1.3, 2.1, (q * PI) / 2);
        B.solid(u, v + 0.5, 0.85, 0.75, 2.2);
        B.spot(B.browse, u + 0.3, v - 0.9, 0);
        continue;
      }
      if (g.mid === 'art') {
        B.box('wallWhite', u, 0, v, 0.6, 1.0, 0.6, 0, 1.2);
        B.solid(u, v, 0.3, 0.3, 1.0, true);
        if (r() < 0.5) mannequin(B, u, v, 1.0);
        else for (let k = 0; k < 3; k++) pack(B, u, 1.0 + k * 0.26, v, 0.34 - k * 0.06, 0.26, 0.34 - k * 0.06, k * 0.5);
        B.box('glass', u, 1.0, v, 0.66, 1.1, 0.66);
        B.spot(B.browse, u + 1.0, v, -PI / 2);
        continue;
      }
      if (g.mid === 'rack' && (cols.indexOf(u) + vs.indexOf(v)) % 2 === 0) {
        B.box('steel', u, 1.45, v, 1.5, 0.03, 0.03);
        for (const q of [-0.72, 0.72]) B.box('steel', u + q, 0, v, 0.03, 1.45, 0.4);
        for (const a of [0, PI]) B.quad('clothesRack', u, 0.9, v + (a ? -0.03 : 0.03), 1.4, 1.1, a);
        B.solid(u, v, 0.75, 0.2, 1.45);
        continue;
      }
      if (g.mid === 'plant') {
        B.cyl('aqCream', u, 0, v, 0.34, 0.26, 0.5, 12);
        leaves(B, u, 1.05, v, 0.62, 1.1);
        B.solid(u, v, 0.4, 0.4, 1.7);
        continue;
      }
      // a table (glass case for figures and phones), its packs
      const tw = 1.7, td = 0.95, th = g.mid === 'figure' ? 0.95 : 0.78;
      B.box(g.wall === 'aqAlbums' || g.mid === 'figure' ? 'blackMetal' : 'woodTop', u, 0, v, tw, th, td, 0, 0.8);
      B.solid(u, v, tw / 2, td / 2, th, true);
      if (g.mid === 'figure') B.box('glass', u, th, v, tw - 0.04, 0.55, td - 0.04);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) {
          const pu = u - tw / 2 + (tw * (i + 0.5)) / 6, pv = v - td / 2 + (td * (j + 0.5)) / 3;
          if (r() < 0.16) continue;
          if (g.mid === 'plush' && r() < 0.6) plush(B, pu, th, pv, 0.2 + r() * 0.12);
          else if (g.mid === 'figure') (B.cyl('blackMetal', pu, th, pv, 0.05, 0.05, 0.015, 8), pack(B, pu, th + 0.015, pv, 0.05, 0.14 + r() * 0.12, 0.04, r()), ball(B, 'aqDoll', pu, th + 0.24 + r() * 0.06, pv, 0.035, 1, 6));
          else if (g.mid === 'phone') pack(B, pu, th, pv, 0.09, 0.02, 0.17);
          else if (g.mid === 'shoe') (pack(B, pu - 0.05, th, pv, 0.09, 0.1, 0.24), pack(B, pu + 0.06, th, pv, 0.09, 0.1, 0.24));
          else pack(B, pu, th, pv, 0.14 + r() * 0.08, 0.06 + r() * 0.2, 0.14 + r() * 0.08, r() * 0.3);
        }
      if (r() < 0.4) B.spot(B.browse, u, v + 1.0, PI);
      yield;
    }
  }
  // the window: mannequins or a stack of the trade's packs either side of the way in
  for (const q of [-1, 1]) {
    const u = q * (hw - 0.8);
    B.box('laminate', u, 0, 0.75, 1.2, 0.14, 0.8);
    B.solid(u, 0.75, 0.6, 0.4, 1.7);
    if (rack || g.mid === 'shoe') (mannequin(B, u - 0.28, 0.8, 0.14), mannequin(B, u + 0.3, 0.7, 0.14));
    else if (g.mid === 'plush') (plush(B, u, 0.14, 0.75, 0.85), plush(B, u + 0.42, 0.14, 0.55, 0.4));
    else for (let k = 0; k < 7; k++) pack(B, u + (r() - 0.5) * 0.7, 0.14 + (k % 3) * 0.24, 0.75 + (r() - 0.5) * 0.3, 0.26, 0.24, 0.24, r() * 0.6);
  }
}

/** A food place: the open kitchen across the back, tables before it. */
function food(B: Builder, R: Room) {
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

/** The parts of each material in lots of at most `max` vertices. */
function lots(parts: Map<string, THREE.BufferGeometry[]>, max: number) {
  const out: [string, THREE.BufferGeometry[]][] = [];
  for (const [key, list] of parts) {
    let n = Infinity;
    for (const g of list) {
      const c = g.getAttribute('position').count;
      if (n + c > max) out.push([key, []]), (n = 0);
      out[out.length - 1][1].push(g);
      n += c;
    }
  }
  return out;
}

/** One floor of the mall (0..4), or the hotel's lobby (HOTEL_F): yields between its parts. */
export function* buildFloor(k: number): Generator<void, Built> {
  const hotel = k === HOTEL_F, ground = k === 0;
  const y = hotel ? HOTEL_Y : FLOORS[k], pad = aqPad();
  const parts = new Map<string, THREE.BufferGeometry[]>();
  const solids: Surface[] = [], seats: Seat[] = [], staff: Built['staff'] = [], browse: Spot[] = [];
  /** A room's parts into the floor's lists, its solids up to the floor's height. */
  const take = function* (B: Slow, unit: string): Generator<void> {
    yield* B.flush();
    let made = 0;
    for (const [key, list] of lots(B.parts, 3000)) {
      const g = list.length > 1 ? mergeGeometries(list)! : list[0];
      if (list.length > 1) for (const q of list) q.dispose();
      g.applyMatrix4(B.M);
      let l = parts.get(key);
      if (!l) parts.set(key, (l = []));
      l.push(g);
      if ((made += g.getAttribute('position').count) > 2500) (made = 0), yield;
    }
    for (const s of B.solids) {
      if (!ground) (s.top += y), (s.pad = pad);
      solids.push(s);
    }
    seats.push(...B.seats);
    for (const s of B.staff) staff.push({ ...s, unit });
    browse.push(...B.browse);
  };
  const B = new Slow(frame(y, 4000 + k * 97));
  const flat = (key: string, a: number, b: number, c: number, d: number, h: number, up: boolean, per: number) => {
    if (ground) return B.flat(key, a, b, c, d, h, up, per);
    const g = new THREE.PlaneGeometry(b - a, d - c), uv = g.getAttribute('uv') as Uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (a + uv.getX(i) * (b - a)) / per, (c + uv.getY(i) * (d - c)) / per);
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(up ? -PI / 2 : PI / 2).setPosition((a + b) / 2, h, (c + d) / 2));
    B.add(key, g);
  };
  /** A wall from (ua, va) to (ub, vb), axis-aligned, y0..y1, solid from the floor. */
  const wall = (key: string, ua: number, ub: number, va: number, vb: number, y0: number, y1: number, per = 1.2, solid = true) => {
    B.box(key, (ua + ub) / 2, y0, (va + vb) / 2, Math.max(0.12, ub - ua), y1 - y0, Math.max(0.12, vb - va), 0, per);
    if (solid && y0 < 1.8) B.solid((ua + ub) / 2, (va + vb) / 2, Math.max(0.06, (ub - ua) / 2), Math.max(0.06, (vb - va) / 2), y1);
  };
  const HC = hotel ? 4.6 : ground ? 6.2 : k === 4 ? 4.5 : 4.1; // the concourse's ceiling
  const HS = ground ? 4.3 : 3.5; // the shops'

  if (hotel) {
    yield* hotelLobby(B, flat, wall, HC);
    yield* take(B, 'hotel');
  } else {
    // ---- the floor and the ceiling
    const key = ground ? 'aqTile' : k === 4 ? 'aqTile5' : 'aqTile';
    if (ground) {
      for (const [a, b, c, d] of [[-36, 54, -6, 12.5], [-36, 4, -14.6, -6], [34, 54, -14.6, -6]]) flat(key, a, b, c, d, 0.05, true, 2.4), yield;
      for (const [a, b, c, d] of shafted(minus([[-36, 54, -6, 12.5], [-36, 4, -14.6, -6], [34, 54, -14.6, -6]], WELLS[2]))) flat('aqCeil', a, b, c, d, HC, false, 3.2), yield;
    } else {
      for (const [a, b, c, d] of plates(k)) {
        const lobby = k === 1 && b <= IN.nu + 0.01;
        flat(lobby ? 'aqMarble' : key, a, b, c, d, 0.0, true, lobby ? 2.6 : 2.4);
      }
      const up = k < 4 ? plates(2) : shafted([[IN.nu, IN.u1, IN.v0, IN.v1], [IN.u0, IN.nu, IN.nv, IN.v1]]);
      for (const [a, b, c, d] of up) flat(k === 4 ? 'aqCeil5' : 'aqCeil', a, b, c, d, HC, false, k === 4 ? 4 : 3.2);
    }
    yield;
    // light lines in triangles along the concourse, over the lounges
    const line = (ua: number, va: number, ub: number, vb: number) => {
      const l = Math.hypot(ub - ua, vb - va), a = -Math.atan2(vb - va, ub - ua);
      B.box('aqLine', (ua + ub) / 2, HC - 0.07, (va + vb) / 2, l, 0.05, 0.07, a, 1);
    };
    for (let u = -34; u < 50; u += 6) {
      if (u > -9 && u < 0) (line(u, -2.6, u + 6, -2.6), line(u, 0.1, u + 6, 0.1));
      else (line(u, -2.4, u + 3, 2.4), line(u + 3, 2.4, u + 6, -2.4));
      if (k === 4) line(u + 1.5, -2.4, u + 4.5, -2.4);
    }
    if (!ground) for (const [u0, u1] of [[-47, -38], [50.5, 57]]) for (let v = -9; v < 15; v += 4) (line(u0, v, u1, v + 2), line(u1, v + 2, u0, v + 4));
    yield;
    // the slab's edge and glass rails round the wells
    if (!ground)
      for (const [i, [a, b, c, d]] of WELLS.entries()) {
        if (i < 2 && k !== 1) continue;
        const e = 0.05;
        for (const [ua, ub, va, vb] of [[a, b, c - e, c], [a, b, d, d + e], [a - e, a, c, d], [b, b + e, c, d]]) wall('aqWall', ua, ub, va, vb, i < 2 ? -0.4 : -0.75, -0.005, 1.2, false);
        const rail = (ua: number, ub: number, va: number, vb: number) => {
          B.box('glass', (ua + ub) / 2, 0.02, (va + vb) / 2, Math.max(0.02, ub - ua), 1.05, Math.max(0.02, vb - va));
          B.box('steel', (ua + ub) / 2, 1.06, (va + vb) / 2, Math.max(0.06, ub - ua), 0.05, Math.max(0.06, vb - va));
          B.solid((ua + ub) / 2, (va + vb) / 2, Math.max(0.05, (ub - ua) / 2), Math.max(0.05, (vb - va) / 2), 1.15);
        };
        if (i === 2) {
          // open where the lanes arrive (the head end) and, on the floors that go on up, leave
          rail(a, b, c, c);
          rail(a, b, d, d);
          rail(b, b, c, 2.95);
          k < 4 ? rail(a, a, c, 2.95) : rail(a, a, c, d);
        } else if (i === 0) (rail(a, b, c, c), rail(a, b, d, d), rail(a, a, c, d));
        else (rail(a, a, c, d), rail(b, b, c, d), rail(a, b, d, d));
      }
    yield;
    // ---- the shops
    for (const [i, q] of UNITS[k].entries()) {
      const R = unitRoom(q, y, HS, 9100 + k * 131 + i * 17), U = new Slow(R), { hw, d } = R;
      const own = q.kind.startsWith('shop:') || q.kind === 'food' ? null : (GOODS[q.kind as Trade] as Goods);
      const fl = own?.floor ?? (q.kind === 'food' ? 'aqOak' : 'floorWood'), paint = own?.paint ?? (q.kind === 'food' ? 'aqWood' : 'wallConcrete');
      if (ground) U.flat(fl, -hw, hw, 0.05, d - 0.05, 0.075, true, 1);
      else U.add(fl, scaled(new THREE.PlaneGeometry(2 * hw, d - 0.1), 2 * hw, d - 0.1, 0.02, d / 2, true));
      U.add(k === 4 ? 'ceilingDark' : 'ceiling', scaled(new THREE.PlaneGeometry(2 * hw, d), 2 * hw, d, HS, d / 2, false));
      U.lights(-hw + 0.6, hw - 0.6, 0.6, d - 0.6, HS, 0.5);
      // walls: the party walls, the back (none at the street's glass)
      for (const s of [-1, 1]) {
        U.sheet(paint, s * (hw + 0.005), HS / 2, d / 2, d, HS, s < 0 ? PI / 2 : -PI / 2, 1.2);
        U.solid(s * (hw + 0.08), d / 2, 0.08, d / 2, HS);
      }
      if (!q.open) (U.sheet(paint, 0, HS / 2, d, 2 * hw, HS, PI, 1.2), U.solid(0, d + 0.08, hw, 0.1, HS));
      // the front: piers, the name's board, glass either side of the way in
      const top = HC, way = q.kind === 'food' ? hw - 0.3 : Math.min(2.2, hw * 0.45);
      U.box('aqPortal', 0, 2.75, 0.02, 2 * hw + 0.16, top - 2.75, 0.22);
      for (const s of [-1, 1]) {
        U.box('aqPortal', s * hw, 0, 0.02, 0.18, 2.75, 0.24);
        U.box('blackMetal', s * way, 0, 0, 0.05, 2.75, 0.08);
        const m = (hw + way) / 2;
        if (hw - way > 0.4) {
          U.box('glass', s * m, 0.08, 0, hw - way - 0.1, 2.66, 0.012);
          U.box('blackMetal', s * m, 0, 0, hw - way, 0.08, 0.08);
          U.solid(s * m, 0, (hw - way) / 2, 0.06, 2.75);
        }
      }
      const nw = Math.min(4.4, 2 * hw - 1), nk = nameTex(q.name, q.bg, q.fg);
      U.box('blackMetal', 0, 3.02 - 0.03, -0.12, nw + 0.08, nw * 0.1875 + 0.06, 0.08);
      U.quad(nk, 0, 3.02 + nw * 0.09375, -0.17, nw, nw * 0.1875, PI);
      yield;
      if (own) yield* goods(U, R, own, !!q.open);
      else if (q.kind === 'food') food(U, R);
      else furnish(R.kind, U, R, [-1.6, 1.6, -1, 2]);
      yield;
      yield* take(U, q.name);
      yield;
    }
    // ---- the core: the lifts' wall, the toilets, the hotel's shaft
    const Hw = HC;
    if (ground) {
      for (const [a, b] of [[4, 11.65], [12.75, 14.65], [15.75, 34.2]]) wall('aqWall', a, b, -3.12, -3, 0, Hw);
      wall('aqWall', 11.65, 15.75, -3.12, -3, 2.12, Hw, 1.2, false);
      // the hotel's hall by its street door, wood and navy, its lift at the end
      wall('aqWood', 44.9, 45.02, -14.4, -6.2, 0, Hw);
      wall('aqWood', 45, 46.65, -6.12, -6, 0, Hw);
      wall('aqWood', 47.75, 53.9, -6.12, -6, 0, Hw);
      wall('aqWood', 46.65, 47.75, -6.12, -6, 2.12, Hw, 1.2, false);
      wall('aqWall', 41, 41.12, -14.4, -3, 0, Hw);
      wall('aqWall', 45, 53.9, -3.12, -3, 0, Hw);
      wall('aqWall', 44.9, 45.02, -6.2, -3, 0, Hw);
      flat('aqNavy', 45.05, 53.9, -14.5, -6.15, 0.08, true, 2);
      B.box('aqLattice', 49.6, 0.6, -6.2, 2.6, 2.2, 0.1, 0, 1.6);
      B.quad(nameTex('WEEKDAY INN 로비 7F', '#2c3f58', '#f2e8d2'), 49.6, 3.25, -6.27, 2.8, 0.52, PI);
      sofa(B, 51.6, -7.1, PI);
      // the information desk, the directory beside it
      B.counterBlock(-30.4, -28.2, -0.5, 0.5, 1.05, 'aqWood', 'aqCream');
      B.spot(B.staff, -29.3, 0.95, PI);
      B.quad(nameTex('안내 INFORMATION', '#33302c', '#f0dca8'), -29.3, 0.6, -0.515, 1.9, 0.35, PI);
    } else {
      for (const [a, b] of [[9, 11.65], [12.75, 14.65], [15.75, 25]]) wall('aqWall', a, b, -3.12, -3, 0, Hw);
      wall('aqWall', 11.65, 15.75, -3.12, -3, 2.12, Hw, 1.2, false);
      wall('aqWood', 45, 49, -3.12, -3, 0, Hw);
      wall('aqWood', 48.9, 49.02, IN.v0, -3, 0, Hw);
      wall('aqWood', 48.9, 49.02, 3.2, IN.v1, 0, Hw);
      // the blind strips behind the shops and over their ceilings
      wall('aqWall', IN.nu - 0.02, IN.nu + 0.1, 3.2, IN.v1, 0, Hw);
      wall('aqWall', IN.nu - 0.02, IN.nu + 0.1, IN.v0, -3, 0, Hw);
      // the outer walls of the lounges at both ends
      wall('aqWall', IN.u0 - 0.1, IN.u0, IN.nv, IN.v1, 0, Hw);
      wall('aqWall', IN.u0, IN.nu, IN.v1, IN.v1 + 0.1, 0, Hw);
      wall('aqWall', IN.u0, IN.nu, IN.nv - 0.1, IN.nv, 0, Hw);
      wall('aqWall', 49, IN.u1, IN.v1, IN.v1 + 0.1, 0, Hw);
      wall('aqWall', 49, IN.u1, IN.v0 - 0.1, IN.v0, 0, Hw);
      const win = k < 4;
      wall('aqWall', IN.u1, IN.u1 + 0.1, IN.v0, win ? 1.4 : IN.v1, 0, Hw);
      if (win) {
        wall('aqWall', IN.u1, IN.u1 + 0.1, 13.6, IN.v1, 0, Hw);
        wall('aqSteelSide', IN.u1 - 0.06, IN.u1 - 0.02, 1.4, 13.6, 0.95, 1.05, 1, false);
        B.solid(IN.u1 + 0.05, 7.5, 0.06, 6.1, Hw);
      }
    }
    // the lifts' surrounds, the toilets' way
    for (const L of LIFTS.slice(0, 2)) {
      for (const s of [-1, 1]) B.box('aqPortal', L.u + s * 0.62, 0, -2.98, 0.12, 2.24, 0.08);
      B.box('aqPortal', L.u, 2.12, -2.98, 1.36, 0.14, 0.08);
    }
    const tu = ground ? 24.5 : 20.5;
    B.quad('aqToilet', tu, 1.75, -2.985, 1.1, 1.1, 0);
    for (const s of [-1, 1]) {
      B.box('aqPortal', tu + s * 1.55, 0, -2.97, 1.0, 2.15, 0.06);
      B.quad('elevator', tu + s * 1.55, 1.05, -2.935, 0.86, 2.02, 0);
    }
    B.quad(directory(), 18, 1.35, -2.985, 1.0, 2.0, 0);
    // benches and planters down the concourse
    for (const u of ground ? [-20, 26, 38] : [-30, -16, 8, 22, 32, 42]) {
      B.cyl('aqCream', u - 1.25, 0, 0, 0.3, 0.24, 0.55, 14);
      leaves(B, u - 1.25, 1.05, 0, 0.55, 1.0);
      B.solid(u - 1.25, 0, 0.3, 0.3, 1.4);
      B.box('woodTop', u, 0.36, 0, 1.7, 0.08, 0.5, 0, 0.8);
      for (const s of [-0.7, 0.7]) B.box('blackMetal', u + s, 0, 0, 0.06, 0.36, 0.44);
      B.solid(u, 0, 0.85, 0.25, 0.44, true);
      B.seat(u - 0.4, 0, 0, 0.5);
      B.seat(u + 0.4, 0, PI, 0.5);
    }
    yield;
    if (!ground) lounges(B, k, flat);
    yield* take(B, 'mall');
  }
  yield;
  // ---- merged by material
  const group = new THREE.Group();
  group.name = `aqmall:${k}`;
  let tris = 0;
  // (a big material in several meshes, so that none takes long to merge)
  for (const [key, list] of lots(parts, ground ? 5000 : 9000)) {
    const g = list.length > 1 ? mergeGeometries(list)! : list[0];
    if (list.length > 1) for (const q of list) q.dispose();
    if (ground) {
      const p = g.getAttribute('position') as Uv;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 3) p.setY(i, fitY(p.getX(i), p.getY(i), p.getZ(i)));
    } else padGeometry(g, pad);
    g.computeBoundingSphere();
    if (!ground && g.boundingSphere) g.boundingSphere.radius += 8;
    tris += g.getAttribute('position').count / 3;
    const m = new THREE.Mesh(g, key === 'glass' ? glassMat() : mat(key));
    m.userData.key = key;
    m.matrixAutoUpdate = false;
    group.add(m);
    yield;
  }
  // ---- what one stands on
  const floors: Surface[] = [];
  if (!ground) for (const r of hotel ? HOTEL : plates(k)) floors.push(rectSurface(r, y, pad));
  return { k, group, solids, floors, seats, staff, browse, y, tris: Math.round(tris) };
}

/** A plane laid flat in a shop's own frame, its texture in metres. */
function scaled(g: THREE.PlaneGeometry, w: number, d: number, y: number, v: number, up: boolean) {
  const uv = g.getAttribute('uv') as Uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d);
  return g.applyMatrix4(new THREE.Matrix4().makeRotationX(up ? -PI / 2 : PI / 2).setPosition(0, y, v));
}

export function rectSurface([a, b, c, d]: Rect, top: number, pad: number | undefined, extra: Partial<Surface> = {}): Surface {
  return polySurface('box', new Float32Array([...aqWorld(a, c), ...aqWorld(b, c), ...aqWorld(b, d), ...aqWorld(a, d)]), top, { tag: -61, pad, ...extra });
}

/** The floors' list on the wall by the lifts. */
let dirKey = '';
function directory() {
  return (dirKey ||= directoryTexOf());
}
import { directoryTex } from './intex';
function directoryTexOf() {
  return directoryTex('AQ&홍대 층별 안내', [['7F', '위크데이 인 로비'], ['5F', '만화·피규어·식당가'], ['4F', '패션·전시홀 사각'], ['3F', '생활·취미'], ['2F', '캐릭터·팬 굿즈'], ['', '사무동 로비'], ['1F', '뷰티·카페·편의점'], ['B2', '홍대입구역']]);
}

function sofa(B: Builder, u: number, v: number, a: number, key = 'aqLounge') {
  const fu = Math.sin(a), fv = Math.cos(a), side = Math.abs(fu) > 0.5;
  B.box(key, u, 0.12, v, side ? 0.8 : 1.9, 0.3, side ? 1.9 : 0.8, 0, 0.8);
  B.box(key, u - fu * 0.34, 0.42, v - fv * 0.34, side ? 0.16 : 1.9, 0.4, side ? 1.9 : 0.16, 0, 0.8);
  B.solid(u, v, side ? 0.4 : 0.95, side ? 0.95 : 0.4, 0.44, true);
  for (const s of [-0.5, 0.5]) B.seat(u + (side ? 0 : s), v + (side ? s : 0), a, 0.48);
}

type Flat = (key: string, a: number, b: number, c: number, d: number, h: number, up: boolean, per: number) => void;
type Wall = (key: string, ua: number, ub: number, va: number, vb: number, y0: number, y1: number, per?: number, solid?: boolean) => void;

/** The ends of the upper floors: the offices' lobby on the second, seats, the exhibition, the food court. */
function lounges(B: Builder, k: number, flat: Flat) {
  // the south-east end, behind the big window
  for (const v of [9, 12.4]) sofa(B, 55.4, v + (k === 1 ? 3 : 0), PI / 2);
  if (k > 1) {
    sofa(B, 55.4, 5, PI / 2);
    B.cyl('woodTop', 53.4, 0.4, 7, 0.45, 0.45, 0.04, 16);
    B.cyl('blackMetal', 53.4, 0, 7, 0.04, 0.24, 0.4, 8);
    B.solid(53.4, 7, 0.45, 0.45, 0.44, true);
  }
  for (const v of [-13.5, -7, 15.4]) {
    B.cyl('aqCream', 56.6, 0, v, 0.42, 0.34, 0.6, 14);
    leaves(B, 56.6, 1.35, v, 0.85, 1.5);
    B.solid(56.6, v, 0.42, 0.42, 1.8);
  }
  B.quad('aqArt', 53.4, 1.8, IN.v0 + 0.02, 6.4, 1.6, 0);
  if (k === 1) {
    // the offices' lobby: the wooden wall with its reception, the gates before the offices' lifts
    B.box('aqWood', -43, 0, 13.4, 9.4, 4.0, 0.16, 0, 1.6);
    B.solid(-43, 13.4, 4.7, 0.1, 4);
    B.counterBlock(-45.4, -41, 11.2, 11.9, 1.08, 'aqMarble', 'aqMarble');
    B.spot(B.staff, -43.2, 12.5, PI);
    B.quad(nameTex('애겸타워 OFFICE LOBBY', '#6a4c32', '#f6ecd6'), -43, 2.75, 13.31, 4.4, 0.82, PI);
    for (let u = -47.6; u <= -38.4; u += 1.15) {
      B.box('aqSteelSide', u, 0, 6.4, 0.24, 1.0, 1.5);
      B.quad('aqGate', u, 1.004, 5.66, 0.2, 0.2, PI);
      B.box('aqGate', u, 0.86, 5.64, 0.2, 0.16, 0.02);
      B.solid(u, 6.4, 0.12, 0.75, 1.02, true);
      if (u < -38.6) for (const s of [0.28, 0.86]) B.box('glass', u + s, 0.25, 6.4, 0.52, 0.62, 0.02);
    }
    B.solid(-43, 6.4, 4.7, 0.05, 1.02);
    for (const v of [8.4, 10.2]) (B.box('aqPortal', IN.u0 + 0.05, 0, v, 0.08, 2.3, 1.3), B.quad('elevator', IN.u0 + 0.1, 1.08, v, 1.1, 2.1, PI / 2));
    sofa(B, -47.6, -2, PI / 2);
    sofa(B, -47.6, 1.4, PI / 2);
    sofa(B, -40, 3.8, PI);
  } else if (k === 2) {
    // tables to try the crafts at, the shelves of a pop-up
    for (const v of [6.4, 9.6]) for (const u of [-45, -41]) {
      B.table(u, v, 1.9, 0.9, 'woodTop');
      for (const s of [-0.5, 0.5]) (B.stool(u + s, v - 0.75, 0, 'woodTop'), B.stool(u + s, v + 0.75, PI, 'woodTop'));
      for (let i = 0; i < 5; i++) pack(B, u - 0.7 + i * 0.35, 0.72, v, 0.18, 0.07 + B.r() * 0.1, 0.2);
    }
    shelves(B, -42.4, IN.nv + 0.02, 11, 0, 'aqKitchen');
    shelves(B, -42.4, IN.v1 - 0.02, 11, PI, 'aqStationery');
    shelves(B, IN.u0 + 0.02, 3, 12, PI / 2, 'aqGreens');
  } else if (k === 3) {
    // the exhibition's anteroom
    for (const v of [-6, -1, 4, 9]) B.quad('aqArt', IN.u0 + 0.02, 1.75, v + 2, 4.4, 1.3, PI / 2);
    for (const [u, v] of [[-42, -6], [-42, 0.5], [-42, 7], [-42, 13]]) {
      B.box('wallWhite', u, 0, v, 1.5, 0.35, 1.5);
      plush(B, u, 0.35, v, 1.5);
      B.solid(u, v, 0.75, 0.75, 2.2);
    }
    B.quad(nameTex('전시 · 뭉치의 하루', '#2b2a28', '#f2ead8'), -42.4, 2.6, IN.v1 - 0.03, 5, 0.94, PI);
  } else {
    // the food court: long tables on islands of green, the snack counter
    flat('aqGrass', -47.6, -37.2, -9.4, 15.6, 0.012, true, 2);
    for (let v = -7.4; v < 14; v += 3.6) for (const u of [-45, -40.4]) {
      B.table(u, v, 2.6, 0.9, 'aqWood');
      for (const s of [-0.85, 0, 0.85]) (B.chair(u + s, v - 0.7, 0, 'woodTop'), B.chair(u + s, v + 0.7, PI, 'woodTop'));
      B.cyl('aqDoll', u - 0.5, 0.72, v, 0.11, 0.07, 0.06, 12);
    }
    for (let v = -7; v < 15; v += 7) {
      B.cyl('aqWood', -42.7, 0, v, 0.32, 0.32, 4.4, 14);
      B.solid(-42.7, v, 0.3, 0.3, 4.4);
    }
  }
}

/** The hotel's lobby on the seventh floor: lattice shelves, the desk, blue chairs under pendant lamps. */
function* hotelLobby(B: Builder, flat: Flat, wall: Wall, HC: number): Generator<void> {
  for (const [a, b, c, d] of HOTEL) (flat('aqNavy', a, b, c, d, 0.0, true, 2), flat('ceiling', a, b, c, d, HC, false, 1.2));
  flat('aqOak', 20, 45.6, -1.6, 1.2, 0.012, true, 1.6);
  flat('aqOak', 45.6, 49.2, -3.7, 0.8, 0.012, true, 1.6);
  wall('aqWall', 19.9, 20, -7.3, 6, 0, HC);
  wall('aqWood', 20, 45.6, 6, 6.12, 0, HC);
  wall('aqWood', 45.6, 45.72, 0.8, 6, 0, HC);
  wall('aqWood', 45.6, 45.72, -7.3, -3.75, 0, HC);
  wall('aqWood', 45.6, 49.2, 0.8, 0.92, 0, HC);
  wall('aqWood', 49.2, 49.32, -3.75, 0.8, 0, HC);
  wall('aqWood', 45.6, 46.65, -3.9, -3.78, 0, HC);
  wall('aqWood', 47.75, 49.2, -3.9, -3.78, 0, HC);
  wall('aqWood', 46.65, 47.75, -3.9, -3.78, 2.12, HC, 1.2, false);
  // the windows towards 신촌: a sill, mullions, the city through the glass
  wall('aqWall', 20, 45.6, -7.36, -7.24, 0, 0.45);
  wall('aqWall', 20, 45.6, -7.36, -7.24, 3.6, HC, 1.2, false);
  B.box('glass', 32.8, 0.45, -7.3, 25.6, 3.15, 0.02);
  for (let u = 20; u <= 45.7; u += 1.6) B.box('aqPortal', u, 0.45, -7.3, 0.06, 3.15, 0.1);
  B.solid(32.8, -7.3, 12.8, 0.06, HC);
  yield;
  // the desk before the lattice
  B.box('aqLattice', 28, 0.9, 5.9, 9, 2.9, 0.16, 0, 2.2);
  B.counterBlock(24.6, 31.4, 3.6, 4.3, 1.08, 'aqWood', 'aqMarble');
  B.quad(nameTex('WEEKDAY INN EXPRESS', '#f2ead8', '#2c3f58'), 28, 3.3, 5.8, 4.4, 0.82, PI);
  for (const u of [26.4, 29.6]) (B.spot(B.staff, u, 4.9, PI), B.box('blackMetal', u, 1.08, 4.05, 0.42, 0.28, 0.04));
  // shelves with books and pots between the seats
  for (const u of [35.4, 41.2]) {
    B.box('aqLattice', u, 0, 3.4, 0.36, 2.4, 2.6, 0, 1.3);
    B.solid(u, 3.4, 0.18, 1.3, 2.4);
    for (let i = 0; i < 4; i++) pack(B, u, 2.4, 2.4 + i * 0.6, 0.2, 0.2 + B.r() * 0.14, 0.3);
  }
  for (const [u, v, a] of [[38.4, 4.9, PI], [38.4, 2.2, 0], [24, -5.8, 0], [29, -5.8, 0], [34, -5.8, 0], [39, -5.8, 0]]) sofa(B, u, v, a, a === 0 && v < 0 ? 'aqLounge' : 'aqNavy');
  for (const u of [24, 29, 34, 39]) {
    B.cyl('woodTop', u, 0.42, -4.5, 0.42, 0.42, 0.04, 18);
    B.cyl('blackMetal', u, 0, -4.5, 0.04, 0.24, 0.42, 8);
    B.solid(u, -4.5, 0.42, 0.42, 0.46, true);
    B.chair(u - 0.55, -3.6, PI, 'aqNavy');
    B.chair(u + 0.55, -3.6, PI, 'aqNavy');
    B.box('blackMetal', u, 2.5, -4.5, 0.014, HC - 2.5, 0.014);
    B.cyl('aqLine', u, 2.25, -4.5, 0.1, 0.28, 0.25, 18);
  }
  for (let u = 22; u < 45; u += 2.6) B.box('aqLine', u, HC - 0.05, -0.2, 1.8, 0.04, 0.06, 0, 1);
}

// ------------------------------------------------------------------ escalators
/** The run and rise of a lane's step along its flight. */
const TREAD = 0.4;
/** A lane's fixed parts (its sides, glass, handrails, the comb plates) and its steps, over the pad. */
export function buildLane(l: Lane): { fixed: THREE.Group; steps: THREE.Mesh; pitch: [number, number, number]; surf: Surface; sides: Surface[] } {
  const pad = aqPad(), du = l.b[0] - l.a[0], dv = l.b[1] - l.a[1], run = Math.hypot(du, dv), rise = l.y1 - l.y0;
  const [x, z] = aqWorld(l.a[0], l.a[1]), [bx, bz] = aqWorld(l.b[0], l.b[1]), nx = (bx - x) / run, nz = (bz - z) / run;
  // (v along the flight from its foot, u across it)
  const R: Room = { ...frame(l.y0, 7), x, z, nx, nz, tx: nz, tz: -nx };
  const B = new Builder(R), g = rise / run, ang = Math.atan2(rise, run), len = Math.hypot(rise, run);
  const slant = (key: string, u: number, off: number, w: number, h: number) => {
    const q = new THREE.BoxGeometry(w, h, len), uv = q.getAttribute('uv') as Uv, p = q.getAttribute('position');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getZ(i) / 1.2, p.getY(i) / 0.9 + 0.5);
    q.rotateX(-ang).translate(u, rise / 2 + off, run / 2);
    B.add(key, q);
  };
  for (const s of [-1, 1]) {
    const u = s * (LANE_W + 0.1);
    slant(l.side, u, -0.08, 0.16, 0.62);
    slant('glass', u, 0.62, 0.02, 0.74);
    slant('blackMetal', u, 1.0, 0.09, 0.07);
    // the newels at both ends
    for (const [v, y] of [[-0.45, 0], [run + 0.45, rise]]) {
      B.box(l.side, u, v < 0 ? y - 0.3 : y, v, 0.16, v < 0 ? 0.64 : 0.34, 0.9);
      B.box('glass', u, y + 0.34, v, 0.02, 0.62, 0.8);
      B.box('blackMetal', u, y + 0.96, v, 0.09, 0.07, 0.95);
    }
  }
  slant(l.side, 0, -0.62, 2 * LANE_W + 0.36, 0.3); // the truss's underside
  for (const [v, y] of [[-0.35, 0.012], [run + 0.35, rise + 0.012]]) B.box('steel', 0, y - 0.03, v, 2 * LANE_W, 0.035, 0.75, 0, 0.5);
  const n = Math.round(run / TREAD), tr = run / n, ri = rise / n;
  // (the last step stands still under the comb, where the moving ones come up to it)
  B.box('aqStep', 0, rise - ri * 1.5, run - tr / 2, 2 * LANE_W, ri, tr, 0, 0.5);
  const fixed = atOnceGroup(B);
  // the steps: one more than fit, moved by up to a tread's length (play/mall.ts)
  const st: THREE.BufferGeometry[] = [];
  for (let i = -1; i < n - 1; i++) {
    const q = new THREE.BoxGeometry(2 * LANE_W, ri + 0.02, tr + 0.02), uv = q.getAttribute('uv') as Uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2, uv.getY(j));
    // (its tread in the middle of its height on the flight's line; flat by the combs)
    q.translate(0, i * ri, (i + 0.5) * tr);
    st.push(q);
  }
  const sg = mergeGeometries(st)!;
  sg.applyMatrix4(B.M);
  padGeometry(sg, pad);
  sg.computeBoundingSphere();
  sg.boundingSphere!.radius += 8;
  const steps = new THREE.Mesh(sg, mat('aqStep'));
  steps.matrixAutoUpdate = false;
  const corner = (u: number, v: number) => B.world(u, v);
  const pts = new Float32Array([...corner(-LANE_W - 0.02, -0.02), ...corner(LANE_W + 0.02, -0.02), ...corner(LANE_W + 0.02, run + 0.02), ...corner(-LANE_W - 0.02, run + 0.02)]);
  const surf = polySurface('stair', pts, l.y0, { pad, tag: -62, rails: [false, true, false, true], slope: { ox: x, oz: z, ux: nx, uz: nz, len: run, rise } });
  // the sides, in lengths each as high as its handrail
  const sides: Surface[] = [];
  for (const s of [-1, 1])
    for (let v = -0.8; v < run + 0.8; v += 1.2) {
      const v1 = Math.min(run + 0.85, v + 1.2), a = s * (LANE_W + 0.04), b = s * (LANE_W + 0.16), top = l.y0 + Math.max(0, Math.min(rise, v1 * g)) + 0.95;
      sides.push(polySurface('prop', new Float32Array([...corner(a, v), ...corner(b, v), ...corner(b, v1), ...corner(a, v1)]), top, { pad, solid: Math.min(top - l.y0 + 0.2, 2.9), tag: -63 }));
    }
  return { fixed, steps, pitch: [nx * tr, ri, nz * tr], surf, sides };
  function atOnceGroup(b: Builder) {
    const grp = b.finish();
    grp.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        padGeometry(m.geometry, pad);
        if (m.geometry.boundingSphere) m.geometry.boundingSphere.radius += 8;
        m.matrixAutoUpdate = false;
      }
    });
    return grp;
  }
}
