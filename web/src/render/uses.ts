// Buildings dressed for what they are used for (건물 쓰임새): churches, hospitals and clinics,
// district offices, community centres, post offices, libraries, hotels and motels, and the
// arcade roofs over the traditional markets. Where they are comes from OSM (amenity, building
// and tourism tags, tools/world/uses_osm.py); crates/kta-core/examples/uses_geo.rs finds each
// one's building, its street front and the clear depth in front of it, and the market alleys
// (data/<region>.uses.json `restyle`, `sites`, `arcades`). Loaded after the first frames.
//
// Handing `restyle` to the core (Game.set_uses) gives the buildings the cladding the street
// photographs show (red or dark brick for churches standing on their own, pale tile and ribbon
// windows for hospitals, granite for the district office ...); the chunks are meshed again in
// place. Near the player each site is dressed here, after the photographs (Mapillary and
// Wikimedia Commons, looked at only):
//   - a church inside a mixed building: a steel lattice tower on the roof with a lit name board
//     and a red neon cross (the skyline of every Seoul neighbourhood at night)
//   - a church on its own: a brick bell tower with a louvred belfry and a copper or slate
//     spire, or a tall brick pylon with the name down it, a cross on top; the entrance canopy,
//     the name board, the glass notice case
//   - a Catholic church: a slender slate spire, a cross on the gable, the white statue in its
//     bed by the door
//   - a hospital: the name board on the roof (lit at night), the entrance canopy on columns,
//     a helicopter deck on the big ones; a clinic building: a sign per floor, the pharmacy's
//     blade sign
//   - the district office and the community centre: three flagpoles (the national flag in the
//     middle, two plain district flags), the name board, the notice case; the post office's
//     red band and its post box; the library's book-return box
//   - a hotel: the roof sign, the canopy, flags; a motel: the neon blade sign down the corner,
//     the crown sign, the strip curtain of the car park
//   - a market alley: posts, a translucent barrel-vault roof on steel ribs, the name board over
//     each end, stalls of produce along the sides
// Names are the game's own (docs/brand-bible.md 3.11); public buildings take the place name and
// a generic word. Every object has its own procedural texture, drawn the first time a site is
// built. Sites are thrown away again once the player is far: nothing here covers the whole map.
import { HELIPADS } from '../sim/helipads';
import * as THREE from 'three';
import { heroNear } from './heroes/places';
import { atOnce, slice } from './slices';
import type { Game } from '../wasm/kta_wasm.js';
import { lazyCanvasTexture } from './bmtex';
import { padGeometry, padOf } from './terrain';
import { markSurface } from './viewcull';
import { dongAt, loadDongs } from '../sim/dongs';
import { districtAt } from '../world/areas';
import { BLD_HEAD, storeysAt } from './storey';
import { packed } from '../net';

/** Site codes (crates/kta-core/examples/uses_geo.rs `code`). */
export const CODE = { CHURCH_ROOF: 1, CHURCH: 2, CATHOLIC: 3, HOSPITAL: 4, CLINIC: 5, GU: 6, DONG: 7, POST: 8, LIBRARY: 9, HOTEL: 10, MOTEL: 11 } as const;
const KIND_NAME: Record<number, string> = { 1: '교회(옥상 십자가)', 2: '교회', 3: '성당', 4: '병원', 5: '의원 건물', 6: '구청', 7: '주민센터', 8: '우체국', 9: '도서관', 10: '호텔', 11: '모텔', 12: '시장 아케이드' };

// Fictional names (docs/brand-bible.md 3.11). Append only: the data picks them by number.
export const CHURCHES = ['새벽별교회', '은혜뜰교회', '늘푸른숲교회', '소망둥지교회', '빛누리교회', '열매맺는교회', '다사랑샘교회', '푸른언덕교회', '생명나무숲교회', '기쁨동산교회', '참빛길교회', '한우리샘교회'];
export const CATHOLIC = ['가온누리성당', '별누리성당', '새암골성당', '하늘뜰성당'];
export const HOSPITALS = ['한결병원', '새움병원', '다온병원', '푸른결병원'];
export const HOTELS = ['리버하임', '윤슬', '소요', '다올'];
export const MOTELS = ['달무리', '별채', '쉼표', '라온'];
export const MARKETS = ['너른마당시장', '두레골목시장', '새터길시장', '한마당시장', '모듬골시장', '장터마루시장', '바지런시장', '소쿠리시장', '푸짐골시장', '알뜰마당시장', '정겨운시장', '도란도란시장'];
export const CLINICS = ['바른내과의원', '맑은치과의원', '튼튼정형외과', '고운피부과의원', '소리이비인후과', '밝은눈안과의원', '해맑은소아청소년과', '숲속한의원', '편한마취통증의학과', '새솔영상의학과', '든든재활의학과', '가람가정의학과'];

/** Sites are dressed within BUILD m of the player (nearest first) and dropped beyond DROP. */
const BUILD = 300, DROP = 430;
/** Market arcades: by their nearest point. */
const ARC_BUILD = 260, ARC_DROP = 380;

interface Site {
  code: number;
  v: number;
  x: number;
  z: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  room: number;
  group: THREE.Group | null;
  solid: boolean;
  /** Not to be dressed (no building found, or a pitched roof for a roof sign). */
  skip: boolean;
  own: THREE.Material[];
  /** A public office's own name (data/<region>.names.json, tools/world/public_names.py). */
  name?: string;
}

interface Arcade {
  pts: number[];
  hw: number;
  name: number;
  strip: boolean;
  group: THREE.Group | null;
  solid: boolean;
}

export interface UsesDeps {
  game: Game;
  scene: THREE.Scene;
  /** Mesh these building chunks again (ChunkStream.refresh). */
  refresh: (ids: Uint32Array) => void;
  /** The facade kit and the glass read the buildings again. */
  reload: () => void;
  /** Compile a group's programs for the light combinations before it is shown. */
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}

// ------------------------------------------------------------------------------ small helpers

const rnd = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
};

function inPoly(pts: number[], x: number, z: number) {
  let c = false;
  const n = pts.length >> 1;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) c = !c;
  }
  return c;
}

function polyArea(pts: number[]) {
  let a = 0;
  const n = pts.length >> 1;
  for (let i = 0; i < n; i++) a += pts[i * 2] * pts[((i + 1) % n) * 2 + 1] - pts[((i + 1) % n) * 2] * pts[i * 2 + 1];
  return Math.abs(a) / 2;
}

const FONT = `Pretendard, 'Noto Sans KR', sans-serif`;
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, px: number, weight = 800) {
  let s = px;
  do {
    g.font = `${weight} ${s}px ${FONT}`;
    s -= 2;
  } while (g.measureText(text).width > maxW && s > 10);
  g.fillText(text, x, y);
}

function speckle(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, col: string, a: number, s = 2) {
  g.fillStyle = col;
  for (let i = 0; i < n; i++) {
    g.globalAlpha = r() * a;
    g.fillRect(r() * w, r() * h, 1 + r() * s, 1 + r() * s);
  }
  g.globalAlpha = 1;
}

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = true) {
  const t = lazyCanvasTexture(w, h, draw);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ------------------------------------------------------------------------------ geometry

/** Triangles with positions, normals, uvs and vertex colours, uvs either given or in metres. */
class Geo {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  private c = [1, 1, 1];
  color(hex: number) {
    this.c = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    return this;
  }
  /** A quad a b c d, counter-clockwise from its front; uv rect [u0, v0, u1, v1] over it. */
  quad(a: number[], b: number[], c: number[], d: number[], uv: [number, number, number, number]) {
    const o = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    (nx /= l), (ny /= l), (nz /= l);
    this.pos.push(...a, ...b, ...c, ...d);
    for (let k = 0; k < 4; k++) this.nrm.push(nx, ny, nz), this.col.push(this.c[0], this.c[1], this.c[2]);
    this.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]);
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** A quad with uvs in metres / `size` along a->b and a->d (from offsets ou, ov). */
  quadM(a: number[], b: number[], c: number[], d: number[], size: number, ou = 0, ov = 0) {
    const lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lv = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    this.quad(a, b, c, d, [ou / size, ov / size, (ou + lu) / size, (ov + lv) / size]);
  }
  tri(a: number[], b: number[], c: number[], uv: number[]) {
    const o = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    (nx /= l), (ny /= l), (nz /= l);
    this.pos.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) this.nrm.push(nx, ny, nz), this.col.push(this.c[0], this.c[1], this.c[2]);
    this.uv.push(...uv);
    this.idx.push(o, o + 1, o + 2);
  }
  get empty() {
    return this.idx.length === 0;
  }
  mesh(mat: THREE.Material, cast = false, pad: number | null = null) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.pos.length / 3 > 65000 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    // (things on a building go up with it on sloping land: render/terrain.ts)
    if (pad !== null) padGeometry(g, pad);
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    m.updateMatrix();
    return m;
  }
}

/**
 * A frame on the ground: origin (x, z), u along a wall, n out of it (to the street). Points are
 * (along u, up, out along n).
 */
class Frame {
  constructor(public x: number, public z: number, public ux: number, public uz: number, public nx: number, public nz: number) {}
  p(u: number, y: number, n: number): number[] {
    return [this.x + this.ux * u + this.nx * n, y, this.z + this.uz * u + this.nz * n];
  }
  xz(u: number, n: number): [number, number] {
    return [this.x + this.ux * u + this.nx * n, this.z + this.uz * u + this.nz * n];
  }
  /** The heading Game.add_obstacles takes for a box lined up with this frame (local x along u). */
  get yaw() {
    return Math.atan2(-this.uz, this.ux);
  }
}

/** A box in a frame: centre (u, n), y0 to y0 + h, su along u, sn along n; uv in metres / size or one rect. */
function box(G: Geo, f: Frame, u: number, n: number, y0: number, su: number, h: number, sn: number, size: number | [number, number, number, number], top = true, bottom = false) {
  const hu = su / 2, hn = sn / 2;
  const P = (a: number, y: number, b: number) => f.p(u + a, y0 + y, n + b);
  const q = (a: number[], b: number[], c: number[], d: number[]) => (typeof size === 'number' ? G.quadM(a, b, c, d, size) : G.quad(a, b, c, d, size));
  // the frame's (u, n) is left-handed seen from above when n = u turned clockwise: wind by the sign
  const s = f.ux * f.nz - f.uz * f.nx > 0;
  const face = (a: number[], b: number[], c: number[], d: number[]) => (s ? q(a, b, c, d) : q(b, a, d, c));
  face(P(-hu, 0, hn), P(hu, 0, hn), P(hu, h, hn), P(-hu, h, hn));
  face(P(hu, 0, -hn), P(-hu, 0, -hn), P(-hu, h, -hn), P(hu, h, -hn));
  face(P(hu, 0, hn), P(hu, 0, -hn), P(hu, h, -hn), P(hu, h, hn));
  face(P(-hu, 0, -hn), P(-hu, 0, hn), P(-hu, h, hn), P(-hu, h, -hn));
  if (top) face(P(-hu, h, hn), P(hu, h, hn), P(hu, h, -hn), P(-hu, h, -hn));
  if (bottom) face(P(-hu, 0, -hn), P(hu, 0, -hn), P(hu, 0, hn), P(-hu, 0, hn));
}

/** A four-sided pyramid on the box (u, n, su, sn) at y0, apex `h` above. */
function pyramid(G: Geo, f: Frame, u: number, n: number, y0: number, su: number, sn: number, h: number, size: number) {
  const hu = su / 2, hn = sn / 2;
  const P = (a: number, b: number, y = y0) => f.p(u + a, y, n + b);
  const top = f.p(u, y0 + h, n);
  const s = f.ux * f.nz - f.uz * f.nx > 0;
  const side = (a: number[], b: number[], w: number) => {
    const sl = Math.hypot(h, w);
    const uv = [0, 0, (2 * w) / size, 0, w / size, sl / size];
    if (s) G.tri(a, b, top, uv);
    else G.tri(b, a, top, [uv[2], uv[3], uv[0], uv[1], uv[4], uv[5]]);
  };
  side(P(-hu, hn), P(hu, hn), hn);
  side(P(hu, -hn), P(-hu, -hn), hn);
  side(P(hu, hn), P(hu, -hn), hu);
  side(P(-hu, -hn), P(-hu, hn), hu);
}

/** A cylinder (n sides) tapering from r0 to r1, standing at (x, y0, z). */
function cone(G: Geo, x: number, y0: number, z: number, r0: number, r1: number, h: number, t: [number, number, number, number], n = 10, cap = true) {
  // the whole cone is spread over one atlas tile
  const [u0, v0, u1, v1] = t, du = (u1 - u0) / n;
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    const p = (a: number, r: number, y: number) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    G.quad(p(a0, r0, y0), p(a1, r0, y0), p(a1, r1, y0 + h), p(a0, r1, y0 + h), [u0 + k * du, v0, u0 + (k + 1) * du, v1]);
    if (cap && r1 > 0.01) G.tri(p(a0, r1, y0 + h), p(a1, r1, y0 + h), [x, y0 + h, z], [u0, v1, u0 + du, v1, u0, v1]);
  }
}

/** A board facing out along n, its text reading left to right from the street; uv rect on a sign sheet. */
function board(G: Geo, f: Frame, u: number, n: number, y0: number, w: number, h: number, uv: [number, number, number, number]) {
  const a = f.p(u - w / 2, y0, n), b = f.p(u + w / 2, y0, n), c = f.p(u + w / 2, y0 + h, n), d = f.p(u - w / 2, y0 + h, n);
  const s = f.ux * f.nz - f.uz * f.nx > 0;
  // (for a frame of the other hand +u is on the viewer's left: the text then starts at b)
  if (s) G.quad(a, b, c, d, uv);
  else G.quad(b, a, d, c, uv);
}

/** The same frame turned round (u and n reversed): what is at (u, n) in f is at (-u, -n) here. */
const flip = (f: Frame) => new Frame(f.x, f.z, -f.ux, -f.uz, -f.nx, -f.nz);

// ------------------------------------------------------------------------------ textures

/** Rows of a sign sheet (1024 x 2048, 32 rows of 64 px): uv rect of row r. */
const SHEET_ROWS = 32;
const rowUV = (r: number): [number, number, number, number] => [0.002, 1 - (r + 1) / SHEET_ROWS + 0.001, 0.998, 1 - r / SHEET_ROWS - 0.001];
const ROW = { CHURCH: 0, CATHOLIC: 12, HOSPITAL: 16, HOTEL: 20, MOTEL: 24, MARKET: 28 };
/** The market names take rows 28-31 and the second sheet column... (12 names: 3 per row). */

function drawSigns(g: CanvasRenderingContext2D) {
  const W = 1024, H = 64;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const row = (r: number, bg: string, ink: string, text: string, edge?: string, emblem?: (x: number, y: number) => void) => {
    const y = r * H;
    g.fillStyle = bg;
    g.fillRect(0, y, W, H);
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 5;
      g.strokeRect(4, y + 4, W - 8, H - 8);
    }
    g.fillStyle = ink;
    fitText(g, text, emblem ? W / 2 + 32 : W / 2, y + H / 2 + 2, emblem ? W - 150 : W - 60, 50);
    if (emblem) emblem(64, y + H / 2);
  };
  // churches: white or deep blue boards, a small cross before the name
  const crossAt = (col: string) => (x: number, y: number) => {
    g.fillStyle = col;
    g.fillRect(x - 4, y - 24, 8, 48);
    g.fillRect(x - 16, y - 12, 32, 8);
  };
  CHURCHES.forEach((n, i) => {
    const dark = i % 3 === 1;
    row(ROW.CHURCH + i, dark ? '#1d3354' : '#f3f1ea', dark ? '#f6f4ee' : '#23314f', n, dark ? '#c9b46a' : '#8a2330', crossAt(dark ? '#e8d27a' : '#b0272f'));
  });
  CATHOLIC.forEach((n, i) => row(ROW.CATHOLIC + i, '#efe9dc', '#3b2a1e', `천주교 ${n}`, '#6c5534', crossAt('#6c5534')));
  // hospitals: white board, deep green name with a green cross mark
  HOSPITALS.forEach((n, i) =>
    row(ROW.HOSPITAL + i, '#fbfbf8', i % 2 ? '#14604a' : '#1b4f7a', n, undefined, (x, y) => {
      g.fillStyle = '#1f8a5c';
      g.fillRect(x - 8, y - 24, 16, 48);
      g.fillRect(x - 24, y - 8, 48, 16);
    }),
  );
  HOTELS.forEach((n, i) => row(ROW.HOTEL + i, i % 2 ? '#1c1c1e' : '#2a2320', '#e9d7a8', `HOTEL ${n}`, '#9c8550'));
  MOTELS.forEach((n, i) => row(ROW.MOTEL + i, '#16121c', ['#ff9ad0', '#9fe0ff', '#ffe08a', '#b8ff9a'][i], `${n} MOTEL`, '#6c3a8c'));
  // market name boards: three names a row, each a third of it
  MARKETS.forEach((n, i) => {
    const r = ROW.MARKET + Math.floor(i / 3), x0 = (i % 3) * (W / 3), y = r * H;
    g.fillStyle = ['#8c1f24', '#1e4f8c', '#2d6a3e'][i % 3];
    g.fillRect(x0, y, W / 3, H);
    g.strokeStyle = '#f2d36b';
    g.lineWidth = 4;
    g.strokeRect(x0 + 4, y + 4, W / 3 - 8, H - 8);
    g.fillStyle = '#fbf6e6';
    fitText(g, n, x0 + W / 6, y + H / 2 + 2, W / 3 - 30, 46);
  });
}
const marketUV = (i: number): [number, number, number, number] => {
  const r = ROW.MARKET + Math.floor(i / 3), c = i % 3;
  return [c / 3 + 0.003, 1 - (r + 1) / SHEET_ROWS + 0.001, (c + 1) / 3 - 0.003, 1 - r / SHEET_ROWS - 0.001];
};

/** Vertical names (1024 x 1024, 8 columns of 128 x 1024): churches 0-3, motels 4-7. */
function drawVertical(g: CanvasRenderingContext2D) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let c = 0; c < 8; c++) {
    const x = c * 128;
    const church = c < 4;
    g.fillStyle = church ? (c % 2 ? '#f2efe6' : '#1d3354') : '#120e18';
    g.fillRect(x, 0, 128, 1024);
    const text = church ? CHURCHES[c * 3 % CHURCHES.length] : `모텔${MOTELS[c - 4]}`;
    const chars = [...text];
    const step = Math.min(118, 940 / chars.length);
    g.font = `900 ${Math.floor(step * 0.82)}px ${FONT}`;
    const ink = church ? (c % 2 ? '#7a1f27' : '#f4f0e2') : ['#ff8fcf', '#8fe3ff', '#ffe27a', '#b2ff8c'][c - 4];
    if (!church) {
      // the neon's glow round the letters
      g.shadowColor = ink;
      g.shadowBlur = 18;
    }
    g.fillStyle = ink;
    chars.forEach((ch, k) => g.fillText(ch, x + 64, 42 + step * (k + 0.5)));
    g.shadowBlur = 0;
    if (!church) {
      g.strokeStyle = ink;
      g.lineWidth = 6;
      g.strokeRect(x + 10, 8, 108, 1008);
    }
  }
}
const vertUV = (c: number): [number, number, number, number] => [c / 8 + 0.002, 0, (c + 1) / 8 - 0.002, 1];

/** Clinic signs (512 x 1024, 16 rows of 64 px): the 12 clinics, the pharmacy, 본관 입구, 주차장. */
function drawClinic(g: CanvasRenderingContext2D) {
  const W = 512, H = 64;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const cols = ['#1f5f8b', '#20704f', '#7a2a6a', '#8a3b1d', '#26507a', '#3a6b2a'];
  CLINICS.forEach((n, i) => {
    const y = i * H;
    g.fillStyle = i % 2 ? '#f7f7f2' : cols[i % cols.length];
    g.fillRect(0, y, W, H);
    g.fillStyle = i % 2 ? cols[i % cols.length] : '#ffffff';
    fitText(g, n, W / 2, y + H / 2 + 2, W - 40, 44);
  });
  const rows: [string, string, string][] = [['초록약국', '#1f7a46', '#ffffff'], ['본관 입구', '#3c4a55', '#ffffff'], ['주차장 P', '#1d3c78', '#ffffff'], ['우편센터', '#c3262b', '#ffffff']];
  rows.forEach(([t, bg, ink], k) => {
    const y = (12 + k) * H;
    g.fillStyle = bg;
    g.fillRect(0, y, W, H);
    g.fillStyle = ink;
    fitText(g, t, W / 2, y + H / 2 + 2, W - 40, 44);
  });
}
const clinicUV = (r: number): [number, number, number, number] => [0.004, 1 - (r + 1) / 16 + 0.002, 0.996, 1 - r / 16 - 0.002];

/** The atlas of small things (8 x 8 tiles of 128 px). */
const A = { STEEL: 0, WHITE: 1, SIGNBACK: 2, LOUVRE: 3, GLASSCASE: 4, MARBLE: 5, STONE: 6, POSTRED: 7, CRATES: 8, TABLE: 9, DARKSTEEL: 10, PHARMA: 11, BOOKBOX: 12, CURTAIN_FRAME: 13, HPAD: 14, BLUE: 15 };
const tileUV = (t: number): [number, number, number, number] => {
  const u0 = (t % 8) / 8, v0 = Math.floor(t / 8) / 8, e = 1 / 1024;
  return [u0 + e, 1 - v0 - 1 / 8 + e, u0 + 1 / 8 - e, 1 - v0 - e];
};

function drawAtlas(g: CanvasRenderingContext2D) {
  const S = 128;
  const at = (t: number): [number, number] => [(t % 8) * S, Math.floor(t / 8) * S];
  const r = rnd(4242);
  const base = (t: number, col: string, n = 600, dark = '#000', a = 0.12) => {
    const [x, y] = at(t);
    g.fillStyle = col;
    g.fillRect(x, y, S, S);
    g.save();
    g.translate(x, y);
    speckle(g, r, S, S, n, dark, a);
    speckle(g, r, S, S, n / 2, '#fff', a);
    g.restore();
    return [x, y];
  };
  base(A.STEEL, '#c9cbcc');
  base(A.WHITE, '#eeede8', 300);
  let [x, y] = base(A.SIGNBACK, '#3a3d42', 300);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let k = 0; k < S; k += 16) g.fillRect(x + k, y, 2, S);
  [x, y] = base(A.LOUVRE, '#2c2a28', 100);
  for (let k = 0; k < S; k += 12) {
    g.fillStyle = '#6a6660';
    g.fillRect(x, y + k, S, 5);
    g.fillStyle = '#1a1918';
    g.fillRect(x, y + k + 5, S, 2);
  }
  // glass notice case: a frame, papers pinned behind the glass
  [x, y] = base(A.GLASSCASE, '#3d4448', 80);
  g.fillStyle = '#d8d4c8';
  g.fillRect(x + 8, y + 8, S - 16, S - 16);
  for (let k = 0; k < 7; k++) {
    g.fillStyle = ['#ffffff', '#f4eed0', '#e8f0f8', '#ffe6e0'][k % 4];
    const w = 24 + r() * 20, h = 30 + r() * 20;
    const px = x + 12 + r() * (S - 24 - w), py = y + 12 + r() * (S - 24 - h);
    g.fillRect(px, py, w, h);
    g.fillStyle = 'rgba(40,40,60,0.6)';
    for (let l = 6; l < h - 4; l += 5) g.fillRect(px + 3, py + l, w - 6 - r() * 8, 1.5);
  }
  g.fillStyle = 'rgba(200,220,235,0.18)';
  g.fillRect(x + 8, y + 8, S / 2, S - 16);
  base(A.MARBLE, '#f2f0ea', 400, '#7a7670', 0.08);
  [x, y] = base(A.STONE, '#8e8a84', 2200, '#000', 0.25);
  base(A.POSTRED, '#c42a2a', 300);
  // produce crates: rows of fruit and greens in plastic crates
  [x, y] = at(A.CRATES);
  g.fillStyle = '#2f2b26';
  g.fillRect(x, y, S, S);
  for (let cy = 0; cy < 2; cy++)
    for (let cx = 0; cx < 2; cx++) {
      const px = x + cx * 64, py = y + cy * 64;
      g.fillStyle = ['#2f6ea8', '#c8402a', '#3a8a44', '#d8b23a'][(cx + cy * 2) % 4];
      g.fillRect(px + 2, py + 2, 60, 60);
      const fruit = [['#e2462a', '#c6301c'], ['#f0a030', '#e08a18'], ['#6aa83a', '#4c8a26'], ['#7a3a6a', '#5a2450'], ['#e8d24a', '#d2b830']][(cx * 3 + cy * 2) % 5];
      for (let k = 0; k < 26; k++) {
        g.fillStyle = fruit[k % 2];
        g.beginPath();
        g.arc(px + 8 + r() * 48, py + 8 + r() * 48, 5 + r() * 4, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(px + 14, py + 40, 34, 16);
      g.fillStyle = '#111';
      g.font = `700 12px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(['3,000', '5,000', '2,000', '만원'][(cx + cy) % 4], px + 31, py + 52);
    }
  [x, y] = base(A.TABLE, '#b8bcbf', 200);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  g.fillRect(x, y + 50, S, 4);
  base(A.DARKSTEEL, '#3b3f44', 400);
  // the pharmacy's blade: green cross on white, 약 below
  [x, y] = at(A.PHARMA);
  g.fillStyle = '#f7f7f2';
  g.fillRect(x, y, S, S);
  g.fillStyle = '#1f8a4c';
  g.fillRect(x + 52, y + 10, 24, 64);
  g.fillRect(x + 32, y + 30, 64, 24);
  g.font = `900 40px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('약', x + 64, y + 102);
  // book return box: dark green with a slot and a label
  [x, y] = base(A.BOOKBOX, '#2f5a44', 200);
  g.fillStyle = '#111';
  g.fillRect(x + 20, y + 30, 88, 10);
  g.fillStyle = '#f0f0e8';
  g.font = `800 18px ${FONT}`;
  g.fillText('도서 반납함', x + 64, y + 80);
  [x, y] = base(A.CURTAIN_FRAME, '#26232a', 200);
  // helicopter deck: H in a circle
  [x, y] = at(A.HPAD);
  g.fillStyle = '#4c5054';
  g.fillRect(x, y, S, S);
  g.strokeStyle = '#f2f2ee';
  g.lineWidth = 6;
  g.beginPath();
  g.arc(x + 64, y + 64, 54, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#f2f2ee';
  g.fillRect(x + 40, y + 34, 10, 60);
  g.fillRect(x + 78, y + 34, 10, 60);
  g.fillRect(x + 40, y + 59, 48, 10);
  base(A.BLUE, '#5a86b8', 200);
}

/** Red brick with pale mortar, 1.2 m a repeat (vertex colour tints it darker or browner). */
function drawBrick(g: CanvasRenderingContext2D) {
  const r = rnd(77);
  g.fillStyle = '#cfc8bb';
  g.fillRect(0, 0, 256, 256);
  const rows = 16, bh = 256 / rows, bw = 256 / 5;
  for (let k = 0; k < rows; k++)
    for (let j = -1; j < 6; j++) {
      const x = j * bw + (k % 2 ? bw / 2 : 0);
      const l = 0.75 + r() * 0.35;
      g.fillStyle = `rgb(${Math.round(150 * l)},${Math.round(62 * l)},${Math.round(44 * l)})`;
      g.fillRect(x + 1.5, k * bh + 1.5, bw - 3, bh - 3);
    }
  speckle(g, r, 256, 256, 3000, '#000', 0.18);
}

/** Roof cladding: standing seams (copper, tinted by vertex colour) with weathering. */
function drawSeams(g: CanvasRenderingContext2D) {
  const r = rnd(91);
  g.fillStyle = '#b8bcbc';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x, 0, 3, 256);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(x + 3, 0, 2, 256);
  }
  for (let i = 0; i < 60; i++) {
    const x = r() * 256, y = r() * 256, h = 10 + r() * 60;
    const gr = g.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, 'rgba(40,50,48,0.35)');
    gr.addColorStop(1, 'rgba(40,50,48,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + r() * 6, h);
  }
  speckle(g, r, 256, 256, 2000, '#000', 0.12);
}

/** Lattice of a roof cross tower: angle-iron legs and X bracing, clear between (alpha). */
function drawLattice(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, 128, 256);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 14;
  g.strokeRect(7, -10, 114, 280);
  g.lineWidth = 9;
  for (let y = 0; y < 256; y += 64) {
    g.beginPath();
    g.moveTo(4, y);
    g.lineTo(124, y + 64);
    g.moveTo(124, y);
    g.lineTo(4, y + 64);
    g.moveTo(0, y + 2);
    g.lineTo(128, y + 2);
    g.stroke();
  }
}

/** Polycarbonate of a market roof: ribbed, milky, with grime along the ribs. */
function drawPoly(g: CanvasRenderingContext2D) {
  const r = rnd(5);
  g.fillStyle = '#e8ece6';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.fillRect(x, 0, 2, 256);
    g.fillStyle = 'rgba(120,128,118,0.25)';
    g.fillRect(x + 2, 0, 3, 256);
  }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(90,96,84,${0.05 + r() * 0.12})`;
    g.fillRect(r() * 256, r() * 256, 20 + r() * 80, 4 + r() * 20);
  }
}

/** The strip curtain of a motel car park: heavy vinyl strips (alpha between them). */
function drawCurtain(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, 256, 256);
  const cols = ['#2a2632', '#3a2a40', '#2d3a44'];
  for (let k = 0; k < 16; k++) {
    g.fillStyle = cols[k % 3];
    g.fillRect(k * 16 + 1, 0, 14, 256);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.fillRect(k * 16 + 3, 0, 2, 256);
  }
  g.fillStyle = '#d6b84a';
  g.font = `800 28px ${FONT}`;
  g.textAlign = 'center';
  g.fillText('P  주차장', 128, 120);
}

/** Flags: 0 the national flag (태극기), 1-2 plain district flags with a wave mark, 3 a hotel flag. */
export function drawFlags(g: CanvasRenderingContext2D) {
  const W = 256, H = 170;
  const at = (k: number): [number, number] => [(k % 2) * W, Math.floor(k / 2) * H];
  // the national flag, after the statutory proportions (3:2; the circle half the height)
  {
    const [x0, y0] = at(0);
    g.fillStyle = '#ffffff';
    g.fillRect(x0, y0, W, H);
    const cx = x0 + W / 2, cy = y0 + H / 2, R = H / 4;
    const ang = Math.atan2(2, 3); // the diagonal of the flag
    g.save();
    g.translate(cx, cy);
    g.rotate(ang);
    g.fillStyle = '#cd2e3a';
    g.beginPath();
    g.arc(0, 0, R, Math.PI, 0);
    g.fill();
    g.fillStyle = '#0047a0';
    g.beginPath();
    g.arc(0, 0, R, 0, Math.PI);
    g.fill();
    g.fillStyle = '#cd2e3a';
    g.beginPath();
    g.arc(-R / 2, 0, R / 2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0047a0';
    g.beginPath();
    g.arc(R / 2, 0, R / 2, 0, Math.PI * 2);
    g.fill();
    g.restore();
    // the four trigrams, bars across the diagonals: 건 (upper left), 곤 (lower right), 감 (upper right), 리 (lower left)
    const tri = (dx: number, dy: number, bars: boolean[]) => {
      g.save();
      g.translate(cx + dx, cy + dy);
      g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      const bw = R * 1.0, bh = R / 6, gap = R / 12;
      bars.forEach((broken, i) => {
        const y = (i - 1) * (bh + gap) - bh / 2;
        g.fillStyle = '#000';
        if (broken) {
          g.fillRect(-bw / 2, y, bw / 2 - gap / 2, bh);
          g.fillRect(gap / 2, y, bw / 2 - gap / 2, bh);
        } else g.fillRect(-bw / 2, y, bw, bh);
      });
      g.restore();
    };
    const d = R * 1.75;
    const ux = Math.cos(ang), uy = Math.sin(ang);
    tri(-ux * d, -uy * d, [false, false, false]); // 건
    tri(ux * d, uy * d, [true, true, true]); // 곤
    tri(ux * d, -uy * d, [true, false, true]); // 감
    tri(-ux * d, uy * d, [false, true, false]); // 리
  }
  // plain district flags: a field with a white three-wave mark (no real emblem)
  const plain = (k: number, bg: string, mark: string) => {
    const [x0, y0] = at(k);
    g.fillStyle = bg;
    g.fillRect(x0, y0, W, H);
    g.strokeStyle = mark;
    g.lineWidth = 9;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      for (let t = 0; t <= 1.001; t += 0.05) {
        const x = x0 + 70 + t * 116, y = y0 + 62 + i * 24 + Math.sin(t * Math.PI * 2) * 8;
        if (t === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  };
  plain(1, '#1d6b5a', '#ffffff');
  plain(2, '#2a4f8f', '#f4f0e0');
  {
    const [x0, y0] = at(3);
    g.fillStyle = '#1e1b18';
    g.fillRect(x0, y0, W, H);
    g.strokeStyle = '#c8aa62';
    g.lineWidth = 6;
    g.strokeRect(x0 + 14, y0 + 14, W - 28, H - 28);
    g.fillStyle = '#c8aa62';
    g.font = `800 40px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('HOTEL', x0 + W / 2, y0 + H / 2);
  }
}
const flagUV = (k: number): [number, number, number, number] => [(k % 2) / 2 + 0.002, 1 - (Math.floor(k / 2) + 1) / 2 + 0.002, (k % 2 + 1) / 2 - 0.002, 1 - Math.floor(k / 2) / 2 - 0.002];

// ------------------------------------------------------------------------------ materials

interface Mats {
  atlas: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  seams: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  lattice: THREE.MeshStandardMaterial;
  poly: THREE.MeshStandardMaterial;
  curtain: THREE.MeshStandardMaterial;
  flags: THREE.MeshStandardMaterial;
  /** Lit at night: sign sheets, vertical names, clinic signs, neon tubes. */
  signs: THREE.MeshStandardMaterial;
  vert: THREE.MeshStandardMaterial;
  clinic: THREE.MeshStandardMaterial;
  neon: THREE.MeshStandardMaterial;
  lit: { m: THREE.MeshStandardMaterial; day: number; night: number }[];
}

let shared: Mats | null = null;
function mats(): Mats {
  if (shared) return shared;
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o });
  const signs = tex(1024, 2048, drawSigns, false);
  const vert = tex(1024, 1024, drawVertical, false);
  const clinic = tex(512, 1024, drawClinic, false);
  const lit: Mats['lit'] = [];
  const glow = (map: THREE.Texture, day: number, night: number, o: THREE.MeshStandardMaterialParameters = {}) => {
    const m = std({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: day, roughness: 0.45, ...o });
    lit.push({ m, day, night });
    return m;
  };
  const neon = std({ color: 0xd9d2d0, emissive: 0xff2a22, emissiveIntensity: 0.25, roughness: 0.3, map: tex(64, 64, (g) => {
    // a glass tube: brighter along its core
    const gr = g.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, '#9a9a9a');
    gr.addColorStop(0.5, '#ffffff');
    gr.addColorStop(1, '#9a9a9a');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }) });
  lit.push({ m: neon, day: 0.25, night: 3.2 });
  shared = {
    atlas: std({ map: tex(1024, 1024, drawAtlas, false), roughness: 0.7 }),
    brick: std({ map: tex(256, 256, drawBrick), roughness: 0.92 }),
    seams: std({ map: tex(256, 256, drawSeams), roughness: 0.55, metalness: 0.35 }),
    steel: std({ map: tex(128, 128, (g) => {
      const r = rnd(3);
      g.fillStyle = '#d6d6d2';
      g.fillRect(0, 0, 128, 128);
      speckle(g, r, 128, 128, 900, '#6e6a64', 0.25);
      for (let i = 0; i < 18; i++) {
        g.fillStyle = 'rgba(120,60,30,0.35)';
        g.fillRect(r() * 128, r() * 128, 1 + r() * 2, 6 + r() * 20);
      }
    }), roughness: 0.5, metalness: 0.45 }),
    lattice: std({ map: tex(128, 256, drawLattice), alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 }),
    poly: std({ map: tex(256, 256, drawPoly), transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false, roughness: 0.35 }),
    curtain: std({ map: tex(256, 256, drawCurtain), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }),
    flags: std({ map: tex(512, 340, drawFlags, false), side: THREE.DoubleSide, roughness: 0.9 }),
    signs: glow(signs, 0.0, 0.9),
    vert: glow(vert, 0.05, 1.6),
    clinic: glow(clinic, 0.0, 0.7),
    neon,
    lit,
  };
  return shared;
}

// ------------------------------------------------------------------------------ the layer

interface Bld {
  id: number;
  pts: number[];
  h: number;
  roof: number;
  levels: number;
  /** Its storeys (render/storey.ts), m. */
  ground: number;
  storey: number;
}

/** The name on a public office's board and on the maps. */
const officeName = (s: Site) =>
  s.name ?? (s.code === CODE.GU ? `${districtAt(s.x, s.z) || '구'} 종합청사` : `${dongAt(s.x, s.z)} ${s.code === CODE.DONG ? '주민센터' : s.code === CODE.POST ? '우편센터' : '책마루도서관'}`);

export class Uses {
  sites: Site[] = [];
  arcades: Arcade[] = [];
  private t = 0;
  private wait = 0;
  private night = -1;
  private cells = new Map<string, Bld[]>();
  built = 0;
  lastMs = 0;
  setMs = 0;
  restyled = 0;

  constructor(private d: UsesDeps) {}

  static async load(region: string, d: UsesDeps): Promise<Uses | null> {
    const r = await fetch(packed(`data/${region}.uses.json`)).catch(() => null);
    if (!r || !r.ok) return null;
    const doc = (await r.json()) as { restyle?: number[]; sites?: number[]; arcades?: number[] };
    const [names] = await Promise.all([
      fetch(`data/${region}.names.json`).then((q) => (q.ok ? (q.json() as Promise<{ names: [number, number, string][] }>) : null)).catch(() => null),
      loadDongs(region),
    ]);
    const u = new Uses(d);
    const s = doc.sites ?? [];
    for (let k = 0; k + 8 < s.length; k += 9)
      u.sites.push({ code: s[k], v: s[k + 1], x: s[k + 2], z: s[k + 3], ax: s[k + 4], az: s[k + 5], bx: s[k + 6], bz: s[k + 7], room: s[k + 8], group: null, solid: false, skip: false, own: [] });
    // (a hotel built by hand has its own name and door: render/heroes)
    for (const q of u.sites) q.skip = heroNear(q.x, q.z, 14);
    // (by place: rounded, so the nearest within a few metres)
    for (const [x, z, name] of names?.names ?? []) {
      let best: Site | null = null, bd = 9;
      for (const q of u.sites) if (!q.name && q.code >= CODE.GU && q.code <= CODE.LIBRARY) { const e = (q.x - x) ** 2 + (q.z - z) ** 2; if (e < bd) (bd = e), (best = q); }
      if (best) best.name = name;
    }
    const a = doc.arcades ?? [];
    for (let k = 0; k < a.length; ) {
      const n = a[k];
      u.arcades.push({ pts: a.slice(k + 3, k + 3 + n * 2), hw: a[k + 1], name: a[k + 2] % 100, strip: a[k + 2] >= 100, group: null, solid: false });
      k += 3 + n * 2;
    }
    if (doc.restyle?.length) {
      const t0 = performance.now();
      const dirty = d.game.set_uses(new Float32Array(doc.restyle));
      u.setMs = performance.now() - t0;
      u.restyled = doc.restyle.length / 4;
      d.refresh(dirty);
      d.reload();
    }
    return u;
  }

  /** The site or arcade being built, a slice a frame. */
  private job: Generator<void, void> | null = null;

  update(dt: number, px: number, pz: number, night: number) {
    if (Math.abs(night - this.night) > 0.02 && shared) {
      this.night = night;
      for (const l of shared.lit) l.m.emissiveIntensity = l.day + (l.night - l.day) * night;
    }
    this.t += dt;
    if (this.job) {
      const t0 = performance.now();
      if (slice(this.job)) this.job = null;
      this.lastMs = performance.now() - t0;
      return;
    }
    if (this.t < this.wait) return;
    this.wait = this.t + 0.35;
    for (const s of this.sites) if (s.group && Math.hypot(s.x - px, s.z - pz) > DROP) this.drop(s);
    for (const a of this.arcades) if (a.group && arcDist(a, px, pz) > ARC_DROP) this.dropArc(a);
    // one site (or arcade) a tick, the nearest first
    let best: Site | null = null, bd = BUILD;
    for (const s of this.sites) {
      if (s.group || s.skip) continue;
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < bd) (bd = d), (best = s);
    }
    let bestA: Arcade | null = null, ba = ARC_BUILD;
    for (const a of this.arcades) {
      if (a.group) continue;
      const d = arcDist(a, px, pz);
      if (d < ba) (ba = d), (bestA = a);
    }
    if (bestA && (!best || ba < bd)) this.job = this.arcSteps(bestA);
    else if (best) this.job = this.siteSteps(best);
  }

  private show(g: THREE.Group) {
    markSurface(g, 'uses');
    for (const m of g.children) m.matrixAutoUpdate = false;
    g.updateMatrixWorld(true);
    if (this.d.compile) {
      this.d.compile(g).catch(() => undefined).then(() => {
        if (g.userData.live) this.d.scene.add(g);
      });
    } else this.d.scene.add(g);
    g.userData.live = true;
  }

  private drop(s: Site) {
    if (!s.group) return;
    s.group.userData.live = false;
    this.d.scene.remove(s.group);
    s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    for (const m of s.own) {
      (m as THREE.MeshStandardMaterial).map?.dispose();
      m.dispose();
    }
    s.own = [];
    s.group = null;
  }

  private dropArc(a: Arcade) {
    if (!a.group) return;
    a.group.userData.live = false;
    this.d.scene.remove(a.group);
    a.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    a.group = null;
  }

  /** The building holding (x, z), from the core's facade lists (cached per 512 m cell). */
  private *building(x: number, z: number): Generator<void, Bld | null> {
    const cs = this.d.game.ground_cell_size();
    const cx = Math.floor(x / cs), cz = Math.floor(z / cs);
    if (this.cells.size > 24) this.cells.clear();
    for (let i = cx - 1; i <= cx + 1; i++)
      for (let k = cz - 1; k <= cz + 1; k++) {
        const key = `${i},${k}`;
        let list = this.cells.get(key);
        if (!list) {
          list = [];
          const d = this.d.game.facade_cell(i, k);
          for (let o = 0; o < d.length; ) {
            const id = d[o], n = d[o + 1], h = d[o + 2], roof = d[o + 5], levels = d[o + 6], { ground, storey } = storeysAt(d, o);
            o += BLD_HEAD;
            const pts: number[] = [];
            for (let j = 0; j < n; j++, o += 3) pts.push(d[o], d[o + 1]);
            list.push({ id, pts, h, roof, levels, ground, storey });
          }
          this.cells.set(key, list);
          yield;
        }
        for (const b of list) if (inPoly(b.pts, x, z)) return b;
      }
    return null;
  }

  /** Dress one site now. */
  build(s: Site) {
    atOnce(this.siteSteps(s));
  }

  /** Dress one site, yielding between its parts (it goes into the scene in the last one). */
  private *siteSteps(s: Site): Generator<void, void> {
    const b = yield* this.building(s.x, s.z);
    if (!b) {
      s.skip = true;
      return;
    }
    const M = mats();
    yield;
    const L = Math.hypot(s.bx - s.ax, s.bz - s.az);
    const ux = (s.bx - s.ax) / (L || 1), uz = (s.bz - s.az) / (L || 1);
    let nx = uz, nz = -ux;
    const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
    if (inPoly(b.pts, mx + nx * 0.4, mz + nz * 0.4)) (nx = -nx), (nz = -nz);
    // the frame: origin at the middle of the street front, u along it, n out to the street
    const f = new Frame(mx, mz, ux, uz, nx, nz);
    const pad = padOf(b.pts);
    const r = rnd(s.v * 7919 + 13);
    const P = { obj: new Geo(), brick: new Geo(), seams: new Geo(), steel: new Geo(), lattice: new Geo(), curtain: new Geo(), flags: new Geo(), signs: new Geo(), vert: new Geo(), clinic: new Geo(), neon: new Geo() };
    /** Ground things (on the street side): bend with the land; the rest goes up with the building. */
    const G = { obj: new Geo(), steel: new Geo(), flags: new Geo(), signs: new Geo() };
    const solid: number[] = [];
    const solidBox = (u: number, n: number, su: number, sn: number, h: number) => {
      const [x, z] = f.xz(u, n);
      solid.push(x, z, f.yaw, su / 2, sn / 2, h);
    };
    const own: THREE.Material[] = [];
    const named = (text: string, bg: string, ink: string, edge?: string) => {
      const m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: lazyCanvasTexture(768, 96, (g) => {
          g.fillStyle = bg;
          g.fillRect(0, 0, 768, 96);
          if (edge) {
            g.strokeStyle = edge;
            g.lineWidth = 6;
            g.strokeRect(5, 5, 758, 86);
          }
          g.fillStyle = ink;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          fitText(g, text, 384, 50, 700, 60);
        }),
        roughness: 0.75,
      });
      own.push(m);
      return m;
    };
    const extra: THREE.Mesh[] = [];
    const H = b.h;
    const flat = b.roof !== 2;
    const end = s.v % 2 ? 1 : -1;
    const room = s.room;

    // ------------------------------------------------ pieces shared by several kinds
    /** A cross: white steel frame with neon tubes on both faces (facing ±n), foot at y. */
    const cross = (u: number, n: number, y: number, h: number, steelG: Geo = P.steel, neonG: Geo = P.neon) => {
      const w = h * 0.56, t = Math.max(0.12, h * 0.07);
      box(steelG, f, u, n, y, t, h, t, 1);
      box(steelG, f, u, n, y + h * 0.62, w, t, t, 1);
      for (const sn of [-1, 1]) {
        const o = n + sn * (t / 2 + 0.03);
        box(neonG, f, u, o, y + 0.08, 0.06, h - 0.16, 0.05, 1);
        box(neonG, f, u, o, y + h * 0.62 + t / 2 - 0.03, w - 0.16, 0.06, 0.05, 1);
      }
    };
    /** A canopy over the door: slab out from the wall, posts at its outer corners when deep. */
    const canopy = (u: number, w: number, dep: number, y: number, mat: 'obj' | 'steel', tile: number, posts: boolean) => {
      const geo = mat === 'obj' ? P.obj : P.steel;
      box(geo, f, u, dep / 2, y, w, 0.28, dep, mat === 'obj' ? tileUV(tile) : 1, true, true);
      if (posts) {
        for (const su of [-1, 1]) {
          const pu = u + su * (w / 2 - 0.3);
          box(G.steel, f, pu, dep - 0.3, 0, 0.26, y, 0.26, 1);
          solidBox(pu, dep - 0.3, 0.3, 0.3, y);
        }
      }
    };
    /** The glass notice case on two legs, standing out in front. */
    const notice = (u: number, n: number) => {
      box(G.steel, f, u - 0.6, n, 0, 0.08, 1.0, 0.08, 1);
      box(G.steel, f, u + 0.6, n, 0, 0.08, 1.0, 0.08, 1);
      box(G.obj, f, u, n, 1.0, 1.4, 1.0, 0.12, tileUV(A.GLASSCASE));
      solidBox(u, n, 1.4, 0.2, 2.0);
    };
    /** Flagpoles in a row along the front, flags in `kinds` (A flag sheet numbers). */
    const flags = (n: number, h: number, kinds: number[]) => {
      const gap = 2.1;
      kinds.forEach((k, i) => {
        const u = (i - (kinds.length - 1) / 2) * gap;
        box(G.steel, f, u, n, 0, 0.09, h, 0.09, 1);
        box(G.steel, f, u, n, h, 0.16, 0.16, 0.16, 1);
        box(G.obj, f, u, n, 0, 0.5, 0.25, 0.5, tileUV(A.STONE));
        solidBox(u, n, 0.5, 0.5, h);
        // the flag: hanging off the pole, a gentle wave (both faces from one quad strip)
        const fw = h * 0.2, fh = fw * 0.66, y1 = h - 0.15, y0 = y1 - fh;
        const uv = flagUV(k);
        const cols = 6;
        for (let c = 0; c < cols; c++) {
          const t0 = c / cols, t1 = (c + 1) / cols;
          const w0 = Math.sin(t0 * Math.PI * 1.6) * 0.12 * t0, w1 = Math.sin(t1 * Math.PI * 1.6) * 0.12 * t1;
          // the flag streams across u (as if a breeze along the street)
          const a = f.p(u + 0.05 + t0 * fw, y0 - t0 * 0.1, n + w0), bb = f.p(u + 0.05 + t1 * fw, y0 - t1 * 0.1, n + w1);
          const c2 = f.p(u + 0.05 + t1 * fw, y1 - t1 * 0.05, n + w1), d2 = f.p(u + 0.05 + t0 * fw, y1 - t0 * 0.05, n + w0);
          const su = uv[0] + (uv[2] - uv[0]) * t0, su2 = uv[0] + (uv[2] - uv[0]) * t1;
          G.flags.quad(a, bb, c2, d2, [su, uv[1], su2, uv[3]]);
        }
      });
    };
    /** A roof sign: a board on steel legs along the street front, set back from the parapet. */
    const roofSign = (len: number, hgt: number, uv: [number, number, number, number]) => {
      const n = -1.2, y0 = H + 0.6;
      const legs = Math.max(2, Math.round(len / 4));
      for (let k = 0; k <= legs; k++) {
        const u = -len / 2 + (k * len) / legs;
        box(P.steel, f, u, n - 0.4, H, 0.14, 0.6 + hgt, 0.14, 1);
        box(P.steel, f, u, n - 1.2, H, 0.12, 0.6 + hgt * 0.7, 0.12, 1);
      }
      box(P.steel, f, 0, n - 0.4, y0 + hgt * 0.5, len, 0.12, 0.12, 1);
      box(P.obj, f, 0, n - 0.18, y0, len + 0.2, hgt + 0.2, 0.2, tileUV(A.SIGNBACK));
      board(P.signs, f, 0, n - 0.07, y0 + 0.1, len, hgt, uv);
    };

    // ------------------------------------------------ by kind
    const end0 = (L / 2 - 1.2) * end;
    switch (s.code) {
      case CODE.CHURCH_ROOF: {
        if (!flat || H < 5) break;
        // the tower near one end of the front, set in from the parapet
        let tu = end * Math.max(0, Math.min(L / 2 - 2.2, 4 + r() * 3)), tn = -1.8;
        const [tx, tz] = f.xz(tu, tn);
        if (!inPoly(b.pts, tx, tz)) (tu = 0), (tn = -2.2);
        const th = 5.5 + (s.v % 4) * 1.2;
        const bw = 1.5;
        const y0 = H;
        for (const a of [-1, 1])
          for (const c of [-1, 1]) box(P.steel, f, tu + (a * bw) / 2, tn + (c * bw) / 2, y0, 0.09, th, 0.09, 1);
        // lattice faces
        for (const c of [-1, 1]) {
          const nn = tn + (c * bw) / 2;
          const a = f.p(tu - bw / 2, y0, nn), bb = f.p(tu + bw / 2, y0, nn), cc = f.p(tu + bw / 2, y0 + th, nn), dd = f.p(tu - bw / 2, y0 + th, nn);
          P.lattice.quadM(a, bb, cc, dd, bw);
          const uu = tu + (c * bw) / 2;
          const e = f.p(uu, y0, tn - bw / 2), g2 = f.p(uu, y0, tn + bw / 2), h2 = f.p(uu, y0 + th, tn + bw / 2), i2 = f.p(uu, y0 + th, tn - bw / 2);
          P.lattice.quadM(e, g2, h2, i2, bw);
        }
        // the name board at the head of the tower, then the cross
        const sw = 3.4, sh = 0.95, sy = y0 + th - sh - 0.1;
        box(P.obj, f, tu, tn, sy - 0.05, sw + 0.1, sh + 0.1, 0.24, tileUV(A.SIGNBACK));
        board(P.signs, f, tu, tn + 0.125, sy, sw, sh, rowUV(ROW.CHURCH + (s.v % CHURCHES.length)));
        board(P.signs, flip(f), -tu, -tn + 0.125, sy, sw, sh, rowUV(ROW.CHURCH + (s.v % CHURCHES.length)));
        box(P.steel, f, tu, tn, y0 + th, bw + 0.1, 0.12, bw + 0.1, 1);
        cross(tu, tn, y0 + th + 0.12, 3.8 + (s.v % 3) * 0.6);
        break;
      }
      case CODE.CHURCH:
      case CODE.CATHOLIC: {
        const cat = s.code === CODE.CATHOLIC;
        const pylon = !cat && s.v % 3 === 0;
        const tw = Math.max(2.6, Math.min(4.2, L * 0.22));
        const prot = Math.max(0, Math.min(0.8, room - 0.3));
        const tu = end * (L / 2 - tw / 2 - 0.2);
        const tn = prot - tw / 2;
        const brick = s.v % 4 === 3 ? 0x8a7a70 : 0xffffff;
        if (pylon) {
          // a tall slab with the name down its face and a big cross on top
          const pw = Math.min(tw, 2.4), pd = 1.4, ph = H + 6 + (s.v % 5);
          box(P.brick.color(brick), f, tu, prot - pd / 2, 0, pw, ph, pd, 1.2);
          const col = s.v % 4;
          board(P.vert, f, tu, prot + 0.02, Math.max(3, ph - 1 - (pw - 0.5) * 7.5), pw - 0.5, (pw - 0.5) * 7.5, vertUV(col));
          cross(tu, prot - pd / 2, ph, 4.2);
          if (prot > 0) solidBox(tu, prot - pd / 2, pw, pd, ph);
        } else {
          const shaft = H + (cat ? 2.5 : 1.5);
          box(P.brick.color(brick), f, tu, tn, 0, tw, shaft, tw, 1.2, false);
          // belfry: louvred openings, brick piers, a white cornice
          const by = shaft, bh = 3.2;
          box(P.brick, f, tu, tn, by, tw, bh, tw, 1.2, false);
          for (const side of [0, 1, 2, 3]) {
            const lu = side < 2 ? 0 : (side === 2 ? 1 : -1) * (tw / 2 + 0.01), ln = side < 2 ? (side === 0 ? 1 : -1) * (tw / 2 + 0.01) : 0;
            const w = tw * 0.5;
            if (side < 2) board(P.obj, new Frame(...f.xz(tu, tn + ln), f.ux * (side === 0 ? 1 : -1), f.uz * (side === 0 ? 1 : -1), f.nx * (side === 0 ? 1 : -1), f.nz * (side === 0 ? 1 : -1)), 0, 0, by + 0.5, w, bh - 1.0, tileUV(A.LOUVRE));
            else board(P.obj, new Frame(...f.xz(tu + lu, tn), f.nx * (side === 2 ? -1 : 1), f.nz * (side === 2 ? -1 : 1), f.ux * (side === 2 ? 1 : -1), f.uz * (side === 2 ? 1 : -1)), 0, 0, by + 0.5, w, bh - 1.0, tileUV(A.LOUVRE));
          }
          box(P.obj, f, tu, tn, by + bh, tw + 0.3, 0.3, tw + 0.3, tileUV(A.WHITE), true, true);
          const sh = cat ? tw * 3.2 : tw * (1.4 + (s.v % 3) * 0.3);
          const copper = !cat && s.v % 5 < 3;
          pyramid(P.seams.color(copper ? 0x7fb8a0 : 0x4a4e56), f, tu, tn, by + bh + 0.3, tw + 0.1, tw + 0.1, sh, 1.0);
          cross(tu, tn, by + bh + 0.3 + sh - 0.1, cat ? 2.0 : 2.4);
          if (prot > 0) solidBox(tu, tn, tw, tw, shaft);
        }
        // the name board over the door, the door canopy
        const du = -end * Math.min(L / 4, 3);
        const nb = cat ? rowUV(ROW.CATHOLIC + (s.v % CATHOLIC.length)) : rowUV(ROW.CHURCH + (s.v % CHURCHES.length));
        const bw = Math.min(L * 0.45, 6);
        box(P.obj, f, du, 0.06, 3.5, bw + 0.2, bw / 7 + 0.2, 0.12, tileUV(A.SIGNBACK));
        board(P.signs, f, du, 0.125, 3.6, bw, bw / 7, nb);
        if (room >= 1.0) canopy(du, 4, Math.min(room - 0.2, 2.6), 3.0, 'obj', A.WHITE, room > 2.2);
        // Catholic: a cross on the gable, the statue in its bed
        if (cat) {
          cross(-end * (L / 4), -0.3, H, 2.2);
          if (room >= 2.4) {
            const su = du + end * 3.2, sn = Math.min(room - 1.0, 2.0);
            box(G.obj, f, su, sn, 0, 1.6, 0.45, 1.6, tileUV(A.STONE));
            box(G.obj, f, su, sn, 0.45, 0.7, 0.9, 0.7, tileUV(A.STONE));
            const [x, z] = f.xz(su, sn);
            G.obj.color(0xffffff);
            cone(G.obj, x, 1.35, z, 0.32, 0.17, 1.25, tileUV(A.WHITE));
            G.obj.color(0xc8daf0);
            cone(G.obj, x, 2.0, z, 0.2, 0.19, 0.12, tileUV(A.WHITE), 10, false);
            G.obj.color(0xffffff);
            cone(G.obj, x, 2.6, z, 0.17, 0.11, 0.18, tileUV(A.WHITE));
            cone(G.obj, x, 2.78, z, 0.11, 0.0, 0.2, tileUV(A.WHITE), 8, false);
            G.obj.color(0xffffff);
            solidBox(su, sn, 1.6, 1.6, 2.9);
          }
        } else if (room >= 2.6) notice(du + end * 3.4, Math.min(room - 0.6, 2.2));
        break;
      }
      case CODE.HOSPITAL: {
        const area = polyArea(b.pts);
        if (flat && H >= 9) {
          const len = Math.min(L * 0.8, 8 + H * 0.4, 28);
          roofSign(len, Math.max(2, Math.min(4.2, len * 0.2)), rowUV(ROW.HOSPITAL + (s.v % HOSPITALS.length)));
          if (area >= 1800 && H >= 35) {
            // the helicopter deck: a raised square in the middle of the roof
            let cx = 0, cz = 0;
            const n = b.pts.length / 2;
            for (let i = 0; i < n; i++) (cx += b.pts[i * 2] / n), (cz += b.pts[i * 2 + 1] / n);
            // (not where a real one stands: sim/helipads.ts)
            if (inPoly(b.pts, cx, cz) && !HELIPADS.some((p) => p.roof && inPoly(b.pts, p.x, p.z))) {
              const df = new Frame(cx, cz, f.ux, f.uz, f.nx, f.nz);
              box(P.steel, df, 0, 0, H, 13, 1.1, 13, 1);
              const e = 0.02;
              P.obj.quad(df.p(-6.5, H + 1.1 + e, 6.5), df.p(6.5, H + 1.1 + e, 6.5), df.p(6.5, H + 1.1 + e, -6.5), df.p(-6.5, H + 1.1 + e, -6.5), tileUV(A.HPAD));
            }
          }
        }
        // the entrance: a deep canopy on columns where there is room, else a short one
        if (room >= 3.5) {
          const dep = Math.min(room - 0.3, 6);
          canopy(0, 9, dep, 4.2, 'obj', A.WHITE, true);
          board(P.clinic, f, 0, dep + 0.01, 4.22, 3.2, 0.4, clinicUV(13));
        } else if (room >= 1.0) canopy(0, 6, Math.min(room - 0.2, 2), 3.4, 'obj', A.WHITE, false);
        break;
      }
      case CODE.CLINIC: {
        // a sign a floor on the front, the pharmacy's blade at the ground
        const floors = Math.min(Math.max(2, b.levels || Math.round(H / 3.3)), 7);
        const w = Math.min(L * 0.62, 7);
        for (let k = 1; k < floors; k++) {
          const y = b.ground + (k - 1) * b.storey + 0.7;
          if (y + 0.9 > H) break;
          box(P.obj, f, 0, 0.08, y - 0.05, w + 0.1, 1.0, 0.16, tileUV(A.SIGNBACK));
          board(P.clinic, f, 0, 0.165, y, w, 0.9, clinicUV((s.v + k * 5) % CLINICS.length));
        }
        const bu = end * (L / 2 - 0.6);
        box(P.steel, f, bu, 0.35, 2.9, 0.06, 0.06, 0.7, 1);
        const bf = new Frame(...f.xz(bu, 0.95), f.nx, f.nz, -f.ux, -f.uz);
        box(P.obj, bf, 0, 0, 2.5, 0.8, 0.8, 0.2, tileUV(A.PHARMA));
        board(P.clinic, f, -end * (L / 4), 0.08, 2.75, Math.min(L * 0.4, 4), 0.5, clinicUV(12));
        break;
      }
      case CODE.GU:
      case CODE.DONG: {
        const gu = s.code === CODE.GU;
        const name = officeName(s);
        const w = Math.min(L * 0.55, gu ? 10 : 6);
        const bm = named(name, gu ? '#2c3a48' : '#f4f2ec', gu ? '#f1ede2' : '#1f3d5c', gu ? '#a99868' : '#2e6c9a');
        const nbG = new Geo();
        box(P.obj, f, 0, 0.06, gu ? 4.2 : 3.4, w + 0.2, w / 8 + 0.2, 0.12, tileUV(A.SIGNBACK));
        board(nbG, f, 0, 0.125, gu ? 4.3 : 3.5, w, w / 8, [0, 0, 1, 1]);
        extra.push(nbG.mesh(bm, false, pad));
        if (room >= 1.2) canopy(0, gu ? 8 : 4.5, Math.min(room - 0.2, gu ? 4 : 2), gu ? 4.0 : 3.1, 'obj', A.WHITE, gu && room > 3);
        if (room >= 2.6) flags(Math.min(room - 0.8, 4.5), gu ? 9 : 7, [1, 0, 2]);
        else if (room >= 1.6) notice(end * (L / 2 - 1.5), room - 0.6);
        if (!gu && room >= 4.2) notice(end * (L / 2 - 1.2), 1.0);
        break;
      }
      case CODE.POST: {
        // the red band across the front with the name, the post box by the door
        const name = officeName(s);
        const w = Math.min(L * 0.8, 12);
        box(P.obj, f, 0, 0.1, 3.0, w, 0.85, 0.2, tileUV(A.POSTRED));
        const bm = named(name, '#c3262b', '#ffffff');
        const nbG = new Geo();
        board(nbG, f, 0, 0.205, 3.08, Math.min(w * 0.6, 6), 0.7, [0, 0, 1, 1]);
        extra.push(nbG.mesh(bm, false, pad));
        if (room >= 1.4) {
          const pu = end * Math.min(L / 2 - 1, 3), pn = Math.min(room - 0.6, 1.2);
          box(G.obj, f, pu, pn, 0, 0.55, 1.15, 0.45, tileUV(A.POSTRED));
          box(G.obj, f, pu, pn, 1.15, 0.62, 0.08, 0.52, tileUV(A.POSTRED));
          solidBox(pu, pn, 0.6, 0.5, 1.25);
        }
        break;
      }
      case CODE.LIBRARY: {
        const name = officeName(s);
        const w = Math.min(L * 0.5, 7);
        const bm = named(name, '#2f3a32', '#eef0e6', '#8aa07a');
        const nbG = new Geo();
        box(P.obj, f, 0, 0.06, 3.6, w + 0.2, w / 8 + 0.2, 0.12, tileUV(A.SIGNBACK));
        board(nbG, f, 0, 0.125, 3.7, w, w / 8, [0, 0, 1, 1]);
        extra.push(nbG.mesh(bm, false, pad));
        if (room >= 1.4) {
          const pu = end * Math.min(L / 2 - 1, 3), pn = Math.min(room - 0.6, 1.0);
          box(G.obj, f, pu, pn, 0, 0.8, 1.1, 0.6, tileUV(A.BOOKBOX));
          solidBox(pu, pn, 0.8, 0.6, 1.1);
        }
        if (room >= 1.0) canopy(0, 5, Math.min(room - 0.2, 2.2), 3.2, 'steel', 0, false);
        break;
      }
      case CODE.HOTEL: {
        const row = rowUV(ROW.HOTEL + (s.v % HOTELS.length));
        if (flat && H >= 15) roofSign(Math.min(L * 0.7, 4 + H * 0.3, 18), Math.max(1.2, Math.min(3, L * 0.1)), row);
        // a blade down the corner, the canopy and the flags
        const bu = end * (L / 2 - 0.3);
        const bh = Math.min(H - 5, 12);
        if (bh > 3) {
          const bf = new Frame(...f.xz(bu, 0.55), f.nx, f.nz, -f.ux, -f.uz);
          box(P.obj, bf, 0, 0, 4, 0.9, bh, 0.35, tileUV(A.SIGNBACK));
          board(P.vert, bf, 0, 0.18, 4.2, 0.7, bh - 0.4, vertUV(s.v % 4 + 4));
          board(P.vert, flip(bf), 0, 0.18, 4.2, 0.7, bh - 0.4, vertUV(s.v % 4 + 4));
        }
        if (room >= 1.4) {
          canopy(0, 7, Math.min(room - 0.2, 4), 3.6, 'steel', 0, room > 2.5);
          board(P.signs, f, 0, Math.min(room - 0.2, 4) + 0.01, 3.62, 3.4, 0.24, row);
        }
        if (room >= 3.0) flags(Math.min(room - 0.6, 4.5), 7, [3, 3, 3]);
        break;
      }
      case CODE.MOTEL: {
        // the neon blade down the corner, the crown sign, the car park's strip curtain
        const bu = end * (L / 2 - 0.3);
        const bh = Math.min(H - 4.5, 14);
        if (bh > 2.5) {
          const bf = new Frame(...f.xz(bu, 0.65), f.nx, f.nz, -f.ux, -f.uz);
          box(P.obj, bf, 0, 0, 3.6, 1.1, bh, 0.4, tileUV(A.CURTAIN_FRAME));
          const col = 4 + (s.v % 4);
          board(P.vert, bf, 0, 0.205, 3.8, 0.85, bh - 0.4, vertUV(col));
          board(P.vert, flip(bf), 0, 0.205, 3.8, 0.85, bh - 0.4, vertUV(col));
          // neon edge facing the street
          box(P.neon, f, bu, 1.22, 3.7, 0.05, bh - 0.2, 0.04, 1);
        }
        if (flat && H >= 8) roofSign(Math.min(L * 0.65, 12), 1.3, rowUV(ROW.MOTEL + (s.v % MOTELS.length)));
        // the car park under the building, behind its curtain
        const cu = -end * Math.max(0, L / 2 - 2.4);
        if (L >= 6) {
          box(P.obj, f, cu, 0.08, 2.4, 3.6, 0.5, 0.18, tileUV(A.CURTAIN_FRAME));
          board(P.clinic, f, cu, 0.175, 2.45, 2.2, 0.4, clinicUV(14));
          const a = f.p(cu - 1.6, 0.05, 0.06), bb = f.p(cu + 1.6, 0.05, 0.06), cc = f.p(cu + 1.6, 2.4, 0.06), dd = f.p(cu - 1.6, 2.4, 0.06);
          P.curtain.quadM(a, bb, cc, dd, 3.2);
        }
        break;
      }
    }

    yield;
    // ------------------------------------------------ meshes
    const g = new THREE.Group();
    g.name = `surface:uses ${KIND_NAME[s.code] ?? ''}`;
    const add = function* (geo: Geo, mat: THREE.Material, cast: boolean, padded: boolean) {
      if (geo.empty) return;
      g.add(geo.mesh(mat, cast, padded ? pad : null));
      yield;
    };
    yield* add(P.obj, M.atlas, true, true);
    yield* add(P.brick, M.brick, true, true);
    yield* add(P.seams, M.seams, true, true);
    yield* add(P.steel, M.steel, true, true);
    yield* add(P.lattice, M.lattice, false, true);
    yield* add(P.curtain, M.curtain, false, true);
    yield* add(P.signs, M.signs, false, true);
    yield* add(P.vert, M.vert, false, true);
    yield* add(P.clinic, M.clinic, false, true);
    yield* add(P.neon, M.neon, false, true);
    yield* add(G.obj, M.atlas, true, false);
    yield* add(G.steel, M.steel, true, false);
    yield* add(G.flags, M.flags, true, false);
    yield* add(G.signs, M.signs, false, false);
    for (const m of extra) g.add(m);
    s.own = own;
    if (!g.children.length) {
      s.skip = true;
      for (const m of own) m.dispose();
      return;
    }
    s.group = g;
    this.show(g);
    this.built++;
    if (!s.solid && solid.length) {
      this.d.game.add_obstacles(new Float32Array(solid));
    }
    s.solid = true;
  }

  /** Lay one arcade now. */
  buildArc(a: Arcade) {
    atOnce(this.arcSteps(a));
  }

  /** Lay the arcade roof over one market alley, its end boards and the stalls along it, yielding between the parts. */
  private *arcSteps(a: Arcade): Generator<void, void> {
    const M = mats();
    yield;
    const pts = a.pts, n = pts.length / 2;
    const half = a.strip ? a.hw - 0.15 : a.hw + 0.5;
    const W = half + 0.6, hp = 5.2, rise = Math.min(2.4, W * 0.32);
    const steel = new Geo(), poly = new Geo(), signs = new Geo(), stall = new Geo();
    // the perpendicular at each point (mean of its segments')
    const nrm: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
      const dx = pts[i1 * 2] - pts[i0 * 2], dz = pts[i1 * 2 + 1] - pts[i0 * 2 + 1];
      const l = Math.hypot(dx, dz) || 1;
      nrm.push([-dz / l, dx / l]);
    }
    const AC = 8;
    const arcY = (t: number) => hp + rise * (1 - t * t);
    const at = (i: number, t: number, y: number, out = 0): number[] => [pts[i * 2] + nrm[i][0] * (t * W + out), y, pts[i * 2 + 1] + nrm[i][1] * (t * W + out)];
    const solid: number[] = [];
    const r = rnd(a.name * 31 + n);
    for (let i = 0; i < n; i++) {
      // the rib: a flat steel bar along the arch, the posts at its feet
      const dir = i < n - 1 ? [pts[i * 2 + 2] - pts[i * 2], pts[i * 2 + 3] - pts[i * 2 + 1]] : [pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]];
      const dl = Math.hypot(dir[0], dir[1]) || 1;
      const tx = (dir[0] / dl) * 0.06, tz = (dir[1] / dl) * 0.06;
      for (let k = 0; k < AC; k++) {
        const t0 = -1 + (2 * k) / AC, t1 = -1 + (2 * (k + 1)) / AC;
        const p0 = at(i, t0, arcY(t0) - 0.02), p1 = at(i, t1, arcY(t1) - 0.02);
        const q0 = [p0[0], p0[1] - 0.22, p0[2]], q1 = [p1[0], p1[1] - 0.22, p1[2]];
        const off = (p: number[], s: number) => [p[0] + tx * s, p[1], p[2] + tz * s];
        // (both windings: the arch runs either way round)
        for (const [a2, b2, c2, d2] of [[off(q0, 1), off(q1, 1), off(p1, 1), off(p0, 1)], [off(q1, -1), off(q0, -1), off(p0, -1), off(p1, -1)], [off(q0, -1), off(q1, -1), off(q1, 1), off(q0, 1)]]) {
          steel.quadM(a2, b2, c2, d2, 1);
          steel.quadM(b2, a2, d2, c2, 1);
        }
      }
      for (const side of [-1, 1]) {
        const [x, , z] = at(i, side, 0, side * -0.6);
        const f = new Frame(x, z, nrm[i][0], nrm[i][1], dir[0] / dl, dir[1] / dl);
        box(steel, f, 0, 0, 0, 0.2, hp + 0.05, 0.2, 1);
        solid.push(x, z, f.yaw, 0.12, 0.12, hp);
      }
      yield;
    }
    // the roof between the ribs and the side beams
    for (let i = 0; i + 1 < n; i++) {
      for (let k = 0; k < AC; k++) {
        const t0 = -1 + (2 * k) / AC, t1 = -1 + (2 * (k + 1)) / AC;
        const a0 = at(i, t0, arcY(t0)), a1 = at(i, t1, arcY(t1)), b0 = at(i + 1, t0, arcY(t0)), b1 = at(i + 1, t1, arcY(t1));
        const seg = Math.hypot(b0[0] - a0[0], b0[2] - a0[2]);
        poly.quad(a0, b0, b1, a1, [0, (k * 2 * W) / AC / 2.4, seg / 2.4, ((k + 1) * 2 * W) / AC / 2.4]);
      }
      for (const side of [-1, 1]) {
        const p0 = at(i, side, hp - 0.25, side * -0.6), p1 = at(i + 1, side, hp - 0.25, side * -0.6);
        const f = new Frame(p0[0], p0[2], p1[0] - p0[0], p1[2] - p0[2], 0, 0);
        const l = Math.hypot(f.ux, f.uz) || 1;
        const ff = new Frame(p0[0], p0[2], f.ux / l, f.uz / l, -f.uz / l, f.ux / l);
        box(steel, ff, l / 2, 0, hp - 0.3, l, 0.3, 0.18, 1, true, true);
      }
    }
    yield;
    // name boards over both ends
    for (const i of [0, n - 1]) {
      const [x, , z] = at(i, 0, 0);
      const dir = i === 0 ? -1 : 1;
      const f = new Frame(x, z, nrm[i][0] * dir, nrm[i][1] * dir, -nrm[i][1] * dir, nrm[i][0] * dir);
      // (n of the board's frame points out of the alley)
      const bw = Math.min(2 * half - 0.6, 9);
      box(steel, f, 0, 0, hp - 1.35, 2 * W - 1.2, 0.1, 0.12, 1);
      board(signs, f, 0, 0.07, hp - 1.2, bw, Math.min(1.1, bw / 6), marketUV(a.name));
      board(signs, flip(f), 0, 0.07, hp - 1.2, bw, Math.min(1.1, bw / 6), marketUV(a.name));
    }
    // stalls along both sides where the ground is clear
    if (half >= 2.4) {
      let acc = 0;
      for (let i = 0; i + 1 < n; i++) {
        const ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[i * 2 + 2], bz = pts[i * 2 + 3];
        const l = Math.hypot(bx - ax, bz - az);
        const ux = (bx - ax) / (l || 1), uz = (bz - az) / (l || 1);
        for (let d = 2; d < l - 1; d += 2.6) {
          acc++;
          for (const side of [-1, 1]) {
            if (r() < 0.25) continue;
            const off = a.strip ? half - 0.75 : half + 0.9;
            const x = ax + ux * d - uz * side * off, z = az + uz * d + ux * side * off;
            const q = this.d.game.resolve_circle(x, z, 0.75);
            if (Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) > 1e-3) continue;
            const f = new Frame(x, z, ux, uz, -uz * side, ux * side);
            box(stall, f, 0, 0, 0, 1.7, 0.78, 0.85, tileUV(A.TABLE), false);
            box(stall, f, 0, 0, 0.78, 1.7, 0.18, 0.85, tileUV(A.CRATES));
            if ((acc + side) % 3 === 0) box(stall, f, 0.2, -0.1, 0.96, 0.9, 0.22, 0.5, tileUV(A.CRATES));
            solid.push(x, z, f.yaw, 0.85, 0.43, 1.0);
          }
          yield;
        }
      }
    }
    const g = new THREE.Group();
    g.name = 'surface:uses 시장 아케이드';
    yield;
    if (!steel.empty) g.add(steel.mesh(M.steel, true));
    yield;
    if (!poly.empty) g.add(poly.mesh(M.poly, false));
    if (!signs.empty) g.add(signs.mesh(M.signs, false));
    yield;
    if (!stall.empty) g.add(stall.mesh(M.atlas, true));
    a.group = g;
    this.show(g);
    this.built++;
    if (!a.solid && solid.length) this.d.game.add_obstacles(new Float32Array(solid));
    a.solid = true;
  }

  /** Build everything within r of (x, z) now (debug, screenshots). */
  buildNear(x: number, z: number, r = BUILD) {
    if (this.job) atOnce(this.job);
    this.job = null;
    let k = 0;
    for (const s of this.sites) if (!s.group && !s.skip && Math.hypot(s.x - x, s.z - z) < r) this.build(s), k++;
    for (const a of this.arcades) if (!a.group && arcDist(a, x, z) < r) this.buildArc(a), k++;
    return k;
  }

  /** Debug (window.__kta.uses). */
  /** Groups built but still compiling (not yet in the scene). */
  pending() {
    return [...this.sites, ...this.arcades].filter((s) => s.group && !s.group.parent).length;
  }
  stats() {
    const by: Record<string, number> = {};
    for (const s of this.sites) by[KIND_NAME[s.code]] = (by[KIND_NAME[s.code]] ?? 0) + 1;
    by[KIND_NAME[12]] = this.arcades.length;
    return { restyled: this.restyled, setMs: +this.setMs.toFixed(1), sites: by, built: this.sites.filter((s) => s.group).length + this.arcades.filter((a) => a.group).length, lastMs: +this.lastMs.toFixed(1) };
  }
  /** Public places and markets for the maps. */
  pins() {
    const o: { x: number; z: number; k: string; name: string }[] = [];
    for (const s of this.sites) {
      if (s.skip) continue;
      if (s.code === CODE.GU) o.push({ x: s.x, z: s.z, k: 'gu', name: officeName(s) });
      else if (s.code === CODE.DONG) o.push({ x: s.x, z: s.z, k: 'dong', name: officeName(s) });
      else if (s.code === CODE.LIBRARY) o.push({ x: s.x, z: s.z, k: 'library', name: officeName(s) });
    }
    const seen = new Set<number>();
    for (const a of this.arcades) {
      if (seen.has(a.name)) continue; // one market has many covered lanes
      seen.add(a.name);
      const m = (a.pts.length >> 2) * 2;
      o.push({ x: a.pts[m], z: a.pts[m + 1], k: 'market', name: MARKETS[a.name] });
    }
    return o;
  }
  /** The nearest sites of a kind (code, or all), with where to stand to look at them. */
  near(x: number, z: number, code = 0, k = 5) {
    const list = this.sites.filter((s) => !code || s.code === code).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    return list.slice(0, k).map((s) => {
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
      return { kind: KIND_NAME[s.code], x: Math.round(s.x), z: Math.round(s.z), front: [+mx.toFixed(1), +mz.toFixed(1)], room: s.room, built: !!s.group, skip: s.skip };
    });
  }
  /**
   * Where to look at the nearest sites of a kind from (screenshots): an eye `dist` m out in front
   * of the street front, `up` m high, looking at the front's middle `look` m up.
   */
  views(x: number, z: number, code: number, k = 3, dist = 26, up = 6, look = 8) {
    // Look at the 4k nearest, keep the k that can be seen from furthest away (wider streets).
    const list = this.sites.filter((s) => s.code === code && !s.skip).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, k * 4);
    const out = list.map((s) => {
      const b = atOnce(this.building(s.x, s.z));
      const L = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
      let nx = (s.bz - s.az) / L, nz = -(s.bx - s.ax) / L;
      const mx = (s.ax + s.bx) / 2, mz = (s.az + s.bz) / 2;
      if (b && inPoly(b.pts, mx + nx * 0.4, mz + nz * 0.4)) (nx = -nx), (nz = -nz);
      const h = b?.h ?? 10;
      const ty = Math.min(look, h * 0.75);
      const target = [mx, ty, mz];
      let eye = [mx + nx * dist, up, mz + nz * dist];
      let best = -9;
      for (const k of [1, 0.8, 0.62, 0.48, 0.36, 0.26])
        for (const lift of [0, 6, 14, 24])
          for (const side of [0.35, -0.35, 0]) {
            const d = dist * k;
            const e = [mx + nx * d - nz * d * side, up + lift, mz + nz * d + nx * d * side];
            const c = this.d.game.camera_clear(mx + nx * 0.6, ty, mz + nz * 0.6, e[0], e[1], e[2]);
            const score = c > 0.995 ? k - lift * 0.01 : c - 2;
            if (score > best) (best = score), (eye = e);
          }
      return { x: s.x, z: s.z, h, eye, target, score: best };
    });
    return out.sort((a, b) => b.score - a.score).slice(0, k);
  }
  arcs(x: number, z: number, k = 5) {
    return [...this.arcades].sort((a, b) => arcDist(a, x, z) - arcDist(b, x, z)).slice(0, k).map((a) => ({ name: MARKETS[a.name], x: Math.round(a.pts[0]), z: Math.round(a.pts[1]), x1: Math.round(a.pts[a.pts.length - 2]), z1: Math.round(a.pts[a.pts.length - 1]), hw: a.hw, strip: a.strip, built: !!a.group }));
  }
}

function arcDist(a: Arcade, x: number, z: number) {
  let d = Infinity;
  for (let i = 0; i < a.pts.length; i += 2) d = Math.min(d, Math.hypot(a.pts[i] - x, a.pts[i + 1] - z));
  return d;
}
