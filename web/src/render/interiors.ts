// The insides of the street's ground-floor shops (play/walkin.ts runs them): one layout per trade,
// laid out in the room behind the shop's fascia sign (the room's frame: u along the front, left of
// someone facing in; v inwards from the glass front; y up from the shop floor).
//
// The layouts follow what the reference photos of Seoul shops of each trade show (see
// docs/implementation-plan.md for which trades were seen in photos and which are guessed):
//   분식 (snack)   a counter by the window with the long tteokbokki pan and the fryer's glass case,
//                  a few small square tables with stools, white tile, the yellow menu board.
//   식당 (diner)   the kitchen's pass at the back, wooden four-seat tables, the menu over the pass,
//                  a wall TV, a water purifier.
//   고깃집 (bbq)    drum tables with a charcoal well and a silver hood on a duct over each, low
//                  stools, the soju fridge, wood panelled walls.
//   카페 (cafe)     the counter with the espresso machine and the cake case, the dark menu board,
//                  small round tables, a bench seat along the wall, concrete walls, wood floor.
//   호프 (pub)      dark tiles and brick, booths, the bar with taps and the beer fridge, a neon sign.
//   미용실 (salon)  styling chairs facing lit mirrors along a wall, the wash basins at the back, the
//                  reception desk and the waiting sofa by the door.
//   PC방 (pc)       the counter by the door, rows of desks with two monitors and gaming chairs,
//                  dark walls with an LED strip, carpet.
//   노래방 (karaoke) a counter, a corridor and small rooms with a sofa round a table and the screen.
//   약국 (pharmacy) the dispensing counter across the back, shelves of medicines, low shelves.
//   옷가게 (clothes) rails along the walls, a table of folded tees, the fitting curtain, a mirror.
//   아웃도어 (outdoor) the clothes shop with a shelf of packs and boots, and the canopy packs.
//   부동산 (office) the agents' desks facing the door, the visitors' chairs, the district map and
//                  the listings, a sofa.
//
// Everything is merged per material into a few meshes per shop; the walls, counters and tables
// are solids for play/climb.ts; the chairs are seats (E sits). Built only for a shop near the
// player and thrown away when he is far (play/walkin.ts).
import * as THREE from 'three';
import { atOnce } from './slices';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { polySurface, type Surface } from '../play/climb';
import { mat, glassMat, menuTex, nameTex, rng } from './intex';

export type Kind = 'snack' | 'diner' | 'bbq' | 'cafe' | 'pub' | 'salon' | 'pc' | 'karaoke' | 'pharmacy' | 'clothes' | 'outdoor' | 'office';

export const KIND_NAME: Record<Kind, string> = {
  snack: '분식', diner: '식당', bbq: '고깃집', cafe: '카페', pub: '호프·술집', salon: '미용실', pc: 'PC방', karaoke: '노래방',
  pharmacy: '약국', clothes: '옷가게', outdoor: '등산·레저용품', office: '부동산·사무실',
};

export interface Room {
  kind: Kind;
  name: string;
  /** Half width along the front, depth in, ceiling height (m). */
  hw: number;
  d: number;
  H: number;
  /** The door's middle (u) and width. */
  du: number;
  door: number;
  seed: number;
  /** Front middle on the wall line (world), floor height, inward normal and the u axis. */
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
}

export interface Seat {
  /** The seat (world) and the hip height above the shop floor, the heading sat facing. */
  x: number;
  z: number;
  hip: number;
  yaw: number;
  /** Where one stands to sit on it (in front of it). */
  sx: number;
  sz: number;
  /** A seat at a PC / in a karaoke room / at a styling chair (what sitting there means). */
  use?: 'pc' | 'room' | 'salon' | 'wash';
}

export interface Spot {
  x: number;
  z: number;
  yaw: number;
}

export interface Interior {
  group: THREE.Group;
  solids: Surface[];
  /** The glazed front's solids (none: the building's own wall is the front). */
  glass: THREE.Mesh[];
  seats: Seat[];
  /** Where the customer stands to be served (E). */
  counter: { x: number; z: number } | null;
  /** Staff behind the counter (or at a chair), and where standing customers browse. */
  staff: Spot[];
  browse: Spot[];
  tris: number;
}

/** Interior rooms smaller than this are not fitted (m). */
export const MIN_W = 4.2, MIN_D = 3.6;

const FLOORS: Record<Kind, string> = {
  snack: 'floorEpoxy', diner: 'floorTile', bbq: 'floorEpoxy', cafe: 'floorWood', pub: 'floorDark', salon: 'floorWhite', pc: 'floorCarpet',
  karaoke: 'floorCarpet', pharmacy: 'floorWhite', clothes: 'floorWood', outdoor: 'floorWood', office: 'floorTile',
};
const WALLS: Record<Kind, string> = {
  snack: 'wallTile', diner: 'wallPaper', bbq: 'wallWood', cafe: 'wallConcrete', pub: 'wallBrick', salon: 'wallWhite', pc: 'wallDark',
  karaoke: 'wallParty', pharmacy: 'wallWhite', clothes: 'wallWhite', outdoor: 'wallWood', office: 'wallPaper',
};
const CEIL: Partial<Record<Kind, string>> = { pc: 'ceilingDark', karaoke: 'ceilingDark', pub: 'ceilingDark', cafe: 'ceilingDark' };

/** Box UVs in metres (local coordinates), so the textures keep their scale on long parts. */
function metreUV(g: THREE.BufferGeometry, per = 1) {
  const p = g.getAttribute('position'), n = g.getAttribute('normal'), uv = g.getAttribute('uv');
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay > 0.7) uv.setXY(i, x / per, z / per);
    else if (ax > 0.7) uv.setXY(i, z / per, y / per);
    else uv.setXY(i, x / per, y / per);
  }
  uv.needsUpdate = true;
  return g;
}

/** Lays out a room's parts in its frame and merges them per material (play/towers.ts builds its lobbies with it too). */
export class Builder {
  readonly parts = new Map<string, THREE.BufferGeometry[]>();
  readonly solids: Surface[] = [];
  readonly seats: Seat[] = [];
  readonly staff: Spot[] = [];
  readonly browse: Spot[] = [];
  counter: { x: number; z: number } | null = null;
  readonly r: () => number;
  readonly M = new THREE.Matrix4();

  constructor(readonly room: Room) {
    this.r = rng(room.seed);
    const { tx, tz, nx, nz } = room;
    this.M.makeBasis(new THREE.Vector3(tx, 0, tz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(nx, 0, nz)).setPosition(room.x, room.y, room.z);
  }

  world(u: number, v: number): [number, number] {
    const R = this.room;
    return [R.x + R.tx * u + R.nx * v, R.z + R.tz * u + R.nz * v];
  }

  /** World heading of the local heading a (direction (sin a, cos a) in u, v). */
  yaw(a: number) {
    const R = this.room;
    return Math.atan2(R.tx * Math.sin(a) + R.nx * Math.cos(a), R.tz * Math.sin(a) + R.nz * Math.cos(a));
  }

  add(key: string, g: THREE.BufferGeometry) {
    let l = this.parts.get(key);
    if (!l) this.parts.set(key, (l = []));
    l.push(g.index ? g.toNonIndexed() : g);
  }

  /** A box from y0 up, centred at (u, v), sizes along u, y, v, turned by a about the vertical. */
  box(key: string, u: number, y0: number, v: number, su: number, sy: number, sv: number, a = 0, per = 1) {
    const g = metreUV(new THREE.BoxGeometry(su, sy, sv), per);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y0 + sy / 2, v));
    this.add(key, g);
  }

  cyl(key: string, u: number, y0: number, v: number, rt: number, rb: number, h: number, seg = 14) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * Math.max(rt, rb), uv.getY(i) * h);
    g.translate(u, y0 + h / 2, v);
    this.add(key, g);
  }

  /** A flat picture (board, screen, mirror) facing local heading a, its own 0..1 UVs. */
  quad(key: string, u: number, y: number, v: number, w: number, h: number, a: number) {
    const g = new THREE.PlaneGeometry(w, h);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y, v));
    this.add(key, g);
  }

  /** A repeating surface (walls, floor) facing a, UVs in metres. */
  sheet(key: string, u: number, y: number, v: number, w: number, h: number, a: number, per = 1) {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / per, (uv.getY(i) * h) / per);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).setPosition(u, y, v));
    this.add(key, g);
  }

  /** Floor or ceiling (up: facing up). */
  flat(key: string, u0: number, u1: number, v0: number, v1: number, y: number, up: boolean, per = 1) {
    // in ~1 m cells: the floor bends with the land (render/terrain.ts) as closely as the
    // pavement does, so the ground under the building does not show through it on a slope
    const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0, Math.max(1, Math.ceil((u1 - u0) / 1.2)), Math.max(1, Math.ceil((v1 - v0) / 1.2)));
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * (u1 - u0)) / per, (uv.getY(i) * (v1 - v0)) / per);
    g.applyMatrix4(new THREE.Matrix4().makeRotationX(up ? -Math.PI / 2 : Math.PI / 2).setPosition((u0 + u1) / 2, y, (v0 + v1) / 2));
    this.add(key, g);
  }

  /** A solid box for the climb layer (centre u, v, half sizes, turned a; top above the floor). */
  solid(u: number, v: number, hu: number, hv: number, top: number, stand = false, a = 0) {
    const pts = new Float32Array(8);
    const c = Math.cos(a), s = Math.sin(a);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], k) => {
      const lu = u + c * hu * p + s * hv * q, lv = v - s * hu * p + c * hv * q;
      const [x, z] = this.world(lu, lv);
      pts[k * 2] = x;
      pts[k * 2 + 1] = z;
    });
    this.solids.push(polySurface('prop', pts, top, { solid: top, tag: -3, stand }));
  }

  /** A seat at (u, v) facing a (hip height above the floor). */
  seat(u: number, v: number, a: number, hip = 0.5, use?: Seat['use']) {
    const [x, z] = this.world(u, v);
    const [sx, sz] = this.world(u + Math.sin(a) * 0.45, v + Math.cos(a) * 0.45);
    this.seats.push({ x, z, hip, yaw: this.yaw(a), sx, sz, use });
  }

  spot(list: Spot[], u: number, v: number, a: number) {
    const [x, z] = this.world(u, v);
    list.push({ x, z, yaw: this.yaw(a) });
  }

  setCounter(u: number, v: number) {
    const [x, z] = this.world(u, v);
    this.counter = { x, z };
  }

  // ---------------------------------------------------------------- furniture
  table(u: number, v: number, w: number, d: number, top = 'woodTop', h = 0.72, a = 0) {
    this.box(top, u, h - 0.04, v, w, 0.04, d, a, 0.8);
    const c = Math.cos(a), s = Math.sin(a);
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lu = (w / 2 - 0.05) * p, lv = (d / 2 - 0.05) * q;
      this.box('blackMetal', u + c * lu + s * lv, 0, v - s * lu + c * lv, 0.04, h - 0.04, 0.04);
    }
    this.solid(u, v, w / 2, d / 2, h, true, a);
  }

  chair(u: number, v: number, a: number, cushion = 'vinylBlack', frame = 'blackMetal', use?: Seat['use']) {
    const c = Math.cos(a), s = Math.sin(a);
    const at = (lu: number, lv: number): [number, number] => [u + c * lu + s * lv, v - s * lu + c * lv];
    this.box(cushion, u, 0.42, v, 0.42, 0.05, 0.42, a, 0.5);
    const [bu, bv] = at(0, -0.2);
    this.box(cushion, bu, 0.5, bv, 0.42, 0.42, 0.04, a, 0.5);
    for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const [lu, lv] = at(0.18 * p, 0.18 * q);
      this.box(frame, lu, 0, lv, 0.03, 0.42, 0.03);
    }
    this.seat(u, v, a, 0.5, use);
  }

  stool(u: number, v: number, a: number, top = 'vinylRed', h = 0.45) {
    this.cyl(top, u, h - 0.06, v, 0.17, 0.17, 0.06);
    this.cyl('steel', u, 0, v, 0.03, 0.12, h - 0.06, 8);
    this.seat(u, v, a, h + 0.05);
  }

  /** A counter from u0 to u1, v0 to v1, front face (towards -v... any side) textured. */
  counterBlock(u0: number, u1: number, v0: number, v1: number, h = 1.0, front = 'counterFront', top = 'laminate') {
    const u = (u0 + u1) / 2, v = (v0 + v1) / 2, su = u1 - u0, sv = v1 - v0;
    this.box(front, u, 0, v, su, h - 0.04, sv, 0, 1);
    this.box(top, u, h - 0.04, v, su + 0.06, 0.04, sv + 0.06, 0, 0.8);
    this.solid(u, v, su / 2, sv / 2, h, true);
  }

  /** A wall shelf: a frame and the goods on its face (facing a). */
  shelf(u: number, v: number, w: number, dep: number, h: number, a: number, goods: string) {
    this.box('blackMetal', u, 0, v, a === 0 || Math.abs(a) === Math.PI ? w : dep, h, a === 0 || Math.abs(a) === Math.PI ? dep : w);
    const fu = u + Math.sin(a) * (dep / 2 + 0.005), fv = v + Math.cos(a) * (dep / 2 + 0.005);
    this.quad(goods, fu, h / 2 + 0.05, fv, w - 0.04, h - 0.12, a);
    this.solid(u, v, a === 0 || Math.abs(a) === Math.PI ? w / 2 : dep / 2, a === 0 || Math.abs(a) === Math.PI ? dep / 2 : w / 2, h);
  }

  /** Ceiling light panels, about one per 4 m². */
  lights(u0: number, u1: number, v0: number, v1: number, H: number, size = 0.58) {
    const nu = Math.max(1, Math.round((u1 - u0) / 2.2)), nv = Math.max(1, Math.round((v1 - v0) / 2.2));
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const u = u0 + ((i + 0.5) * (u1 - u0)) / nu, v = v0 + ((j + 0.5) * (v1 - v0)) / nv;
        this.flat('light', u - size / 2, u + size / 2, v - size / 2, v + size / 2, H - 0.012, false);
      }
  }

  finish(): THREE.Group {
    return atOnce(this.finishSteps());
  }

  /** `finish`, yielding between the materials (the first use of one paints its texture). */
  *finishSteps(): Generator<void, THREE.Group> {
    const g = new THREE.Group();
    for (const [key, list] of this.parts) {
      const geo = mergeGeometries(list)!;
      geo.applyMatrix4(this.M);
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, key === 'glass' ? glassMat() : mat(key));
      m.castShadow = false;
      m.receiveShadow = false;
      m.userData.key = key;
      g.add(m);
      for (const q of list) q.dispose();
      yield;
    }
    return g;
  }
}

/** Where tables may go: the room less the door's way in and other keep-outs. */
type Rect = [number, number, number, number];
const hit = (a: Rect, b: Rect) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];

function fill(B: Builder, area: Rect, cw: number, cd: number, keep: Rect[], put: (u: number, v: number) => void, max = 99) {
  const nu = Math.floor((area[1] - area[0]) / cw), nv = Math.floor((area[3] - area[2]) / cd);
  let n = 0;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const u = area[0] + cw * (i + 0.5) + ((area[1] - area[0]) - nu * cw) / 2, v = area[2] + cd * (j + 0.5);
      const cell: Rect = [u - cw / 2 + 0.05, u + cw / 2 - 0.05, v - cd / 2 + 0.05, v + cd / 2 - 0.05];
      if (keep.some((k) => hit(k, cell)) || n >= max) continue;
      put(u, v);
      n++;
    }
  void B;
}

// ------------------------------------------------------------------ the layouts
type Layout = (B: Builder, R: Room, door: Rect) => void;

/** Which side wall the counter goes on: away from the door. */
const farSide = (R: Room) => (R.du > 0 ? -1 : 1);

const LAYOUTS: Record<Kind, Layout> = {
  snack(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // the counter along the window side away from the door: the pan, the fryer case
    const cu0 = s < 0 ? -hw + 0.05 : hw - 0.75, cu1 = cu0 + 0.7;
    B.counterBlock(cu0, cu1, 0.35, Math.min(R.d - 0.8, 3.2), 0.92, 'wallTile', 'steel');
    const cu = (cu0 + cu1) / 2;
    B.box('sauce', cu, 0.92, 0.95, 0.5, 0.06, 0.9, 0, 0.5);
    B.box('steel', cu, 0.9, 0.95, 0.56, 0.1, 0.96);
    B.box('glassCase', cu, 0.92, 2.05, 0.55, 0.4, 0.8, 0, 0.5);
    B.box('steel', cu - s * 0.0, 0.92, 2.6, 0.5, 0.25, 0.4);
    B.spot(B.staff, cu - s * 0.0 + (s < 0 ? -0.05 : 0.05), 1.5, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    B.staff[B.staff.length - 1].x = B.world(s < 0 ? cu0 - 0.0 + 0.0 : cu1, 1.5)[0];
    // (the clerk stands behind it, between the counter and the wall: the counter is against the
    // wall here, so they stand at its inner end)
    B.staff.length = 0;
    B.spot(B.staff, cu, Math.min(R.d - 0.5, 3.6), Math.PI);
    B.setCounter(cu - s * 0.8, 1.6);
    B.quad(menuTex('snack'), s < 0 ? -hw + 0.02 : hw - 0.02, 2.0, 1.8, 2.4, 1.0, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    const keep: Rect[] = [door, [Math.min(cu0, cu1) - 0.9, Math.max(cu0, cu1) + 0.9, 0, 3.4]];
    fill(B, [-hw + 0.1, hw - 0.1, 0.4, R.d - 0.2], 1.5, 1.6, keep, (u, v) => {
      B.table(u, v, 0.7, 0.6, 'laminate', 0.72);
      B.stool(u, v - 0.5, 0, 'vinylRed');
      B.stool(u, v + 0.5, Math.PI, 'vinylRed');
    });
    B.box('fridge', -s * (hw - 0.4), 0, R.d - 0.4, 0.7, 1.9, 0.6);
    B.solid(-s * (hw - 0.4), R.d - 0.4, 0.35, 0.3, 1.9);
  },

  diner(B, R, door) {
    const hw = R.hw;
    // the kitchen's pass along the back wall
    const pd = R.d - 0.7;
    B.counterBlock(-hw + 0.1, hw - 0.1, pd, R.d - 0.05, 1.05, 'wallTile', 'steel');
    B.quad(menuTex('diner'), 0, 2.15, R.d - 0.02, Math.min(2 * hw - 0.6, 3.2), 0.9, Math.PI);
    B.spot(B.staff, 0, R.d - 0.3, Math.PI);
    B.setCounter(0, pd - 0.55);
    B.box('tv', hw - 0.35, 2.0, 0.8, 0.9, 0.55, 0.06, -Math.PI / 2 - 0.5);
    const keep: Rect[] = [door, [-0.6, 0.6, pd - 1.0, R.d]];
    fill(B, [-hw + 0.05, hw - 0.05, 0.3, pd - 0.25], 1.9, 1.75, keep, (u, v) => {
      B.table(u, v, 1.1, 0.7, 'woodTop');
      for (const su of [-0.28, 0.28]) {
        B.chair(u + su, v - 0.58, 0, 'vinylBlack');
        B.chair(u + su, v + 0.58, Math.PI, 'vinylBlack');
      }
    });
    B.box('plastic', -hw + 0.3, 0, pd - 0.6, 0.35, 1.25, 0.35);
    B.solid(-hw + 0.3, pd - 0.6, 0.18, 0.18, 1.25);
  },

  bbq(B, R, door) {
    const hw = R.hw;
    B.quad(menuTex('bbq'), 0, 2.05, R.d - 0.02, Math.min(2 * hw - 0.6, 2.8), 0.9, Math.PI);
    const keep: Rect[] = [door, [-0.7, 0.7, R.d - 1.0, R.d]];
    fill(B, [-hw + 0.05, hw - 0.05, 0.3, R.d - 0.15], 1.85, 1.85, keep, (u, v) => {
      // the drum table, its grill and the hood on its duct to the ceiling
      B.cyl('drum', u, 0, v, 0.36, 0.36, 0.7, 18);
      B.cyl('grillTop', u, 0.7, v, 0.4, 0.4, 0.03, 20);
      B.solid(u, v, 0.4, 0.4, 0.73, true);
      B.cyl('steel', u, 1.45, v, 0.12, 0.3, 0.32, 16);
      B.cyl('steel', u, 1.77, v, 0.09, 0.09, R.H - 1.77, 10);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        B.stool(u + Math.sin(a) * 0.68, v + Math.cos(a) * 0.68, a + Math.PI, 'vinylRed', 0.42);
      }
    });
    B.box('fridge', hw - 0.45, 0, R.d - 0.45, 0.8, 1.9, 0.65);
    B.solid(hw - 0.45, R.d - 0.45, 0.4, 0.33, 1.9);
    B.counterBlock(-hw + 0.1, -hw + 1.3, R.d - 0.75, R.d - 0.1, 1.0);
    B.spot(B.staff, -hw + 0.7, R.d - 0.95, 0);
    B.staff.length = 0;
    B.spot(B.staff, -hw + 0.7, R.d - 1.2, 0);
    B.setCounter(-hw + 0.7, R.d - 1.6);
  },

  cafe(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // the counter along the back, the espresso machine, the cake case, the menu board above
    const cv0 = R.d - 1.35, cv1 = R.d - 0.75;
    const cu0 = s < 0 ? -hw + 0.1 : -hw + 0.1 + Math.max(0, 2 * hw - 3.6), cu1 = Math.min(hw - 0.1, cu0 + 3.4);
    B.counterBlock(cu0, cu1, cv0, cv1, 1.0, 'woodTop', 'laminate');
    B.box('steel', cu0 + 0.5, 1.0, (cv0 + cv1) / 2, 0.6, 0.45, 0.45);
    B.box('glassCase', cu1 - 0.6, 1.0, (cv0 + cv1) / 2, 0.9, 0.35, 0.5, 0, 0.6);
    B.box('wallWood', (cu0 + cu1) / 2, 0, R.d - 0.25, cu1 - cu0, 0.9, 0.4);
    B.quad(menuTex('cafe'), (cu0 + cu1) / 2, 2.1, R.d - 0.02, Math.min(cu1 - cu0, 2.6), 0.85, Math.PI);
    B.spot(B.staff, (cu0 + cu1) / 2, R.d - 0.55, Math.PI);
    B.setCounter((cu0 + cu1) / 2, cv0 - 0.5);
    // the bench along the side wall with tables in front
    const side = -s, bu = side * (hw - 0.25);
    const bench0 = 0.6, bench1 = Math.max(bench0, cv0 - 0.6);
    if (bench1 - bench0 > 1.4) {
      B.box('fabric', bu, 0, (bench0 + bench1) / 2, 0.45, 0.45, bench1 - bench0);
      B.box('fabric', side * (hw - 0.06), 0.45, (bench0 + bench1) / 2, 0.08, 0.45, bench1 - bench0);
      for (let v = bench0 + 0.5; v < bench1 - 0.3; v += 1.25) {
        B.seat(bu, v, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0.5);
        B.cyl('woodTop', bu - side * 0.75, 0.7, v, 0.32, 0.32, 0.03, 16);
        B.cyl('blackMetal', bu - side * 0.75, 0, v, 0.03, 0.2, 0.7, 8);
        B.solid(bu - side * 0.75, v, 0.3, 0.3, 0.73, true);
        B.chair(bu - side * 1.3, v, side < 0 ? -Math.PI / 2 : Math.PI / 2, 'woodTop', 'blackMetal');
      }
    }
    const keep: Rect[] = [door, [cu0 - 0.2, cu1 + 0.2, cv0 - 1.1, R.d], side < 0 ? [-hw, -hw + 1.9, 0, R.d] : [hw - 1.9, hw, 0, R.d]];
    fill(B, [-hw + 0.1, hw - 0.1, 0.4, R.d - 0.2], 1.5, 1.5, keep, (u, v) => {
      B.cyl('woodTop', u, 0.7, v, 0.32, 0.32, 0.03, 16);
      B.cyl('blackMetal', u, 0, v, 0.03, 0.2, 0.7, 8);
      B.solid(u, v, 0.3, 0.3, 0.73, true);
      B.chair(u - 0.55, v, Math.PI / 2, 'woodTop');
      B.chair(u + 0.55, v, -Math.PI / 2, 'woodTop');
    });
    // pendant lights over the counter
    for (let u = cu0 + 0.6; u < cu1 - 0.3; u += 1.0) {
      B.cyl('blackMetal', u, R.H - 0.8, cv0 - 0.15, 0.03, 0.16, 0.2, 12);
      B.cyl('light', u, R.H - 0.82, cv0 - 0.15, 0.12, 0.12, 0.02, 12);
      B.box('blackMetal', u, R.H - 0.6, cv0 - 0.15, 0.01, 0.6, 0.01);
    }
  },

  pub(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // the bar along the back with taps, the fridge, the neon sign over it
    const cv0 = R.d - 1.3, cv1 = R.d - 0.75;
    B.counterBlock(-hw + 0.1, Math.min(hw - 0.1, -hw + 3.0), cv0, cv1, 1.05, 'wallWood', 'woodTop');
    for (let k = 0; k < 4; k++) B.cyl('steel', -hw + 0.6 + k * 0.18, 1.05, (cv0 + cv1) / 2, 0.02, 0.02, 0.35, 6);
    B.box('fridge', hw - 0.5, 0, R.d - 0.4, 0.9, 1.95, 0.65);
    B.solid(hw - 0.5, R.d - 0.4, 0.45, 0.33, 1.95);
    B.quad('neon', -hw + 1.5, 2.15, R.d - 0.02, 1.5, 0.56, Math.PI);
    B.quad(menuTex('pub'), s * (hw - 0.02), 1.9, R.d * 0.45, Math.min(2.4, R.d * 0.6), 0.85, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    B.spot(B.staff, -hw + 1.4, R.d - 0.45, Math.PI);
    B.setCounter(-hw + 1.4, cv0 - 0.5);
    B.box('tv', -s * (hw - 0.3), 2.0, 0.9, 1.0, 0.6, 0.06, s < 0 ? -Math.PI / 2 + 0.4 : Math.PI / 2 - 0.4);
    const keep: Rect[] = [door, [-hw, -hw + 3.2, cv0 - 1.0, R.d], [hw - 1.2, hw, R.d - 1.2, R.d]];
    fill(B, [-hw + 0.05, hw - 0.05, 0.3, R.d - 0.15], 2.0, 1.9, keep, (u, v) => {
      // a booth: the table and two benches with high backs
      B.table(u, v, 1.0, 0.75, 'woodTop');
      for (const q of [-1, 1]) {
        B.box('wallWood', u, 0, v + q * 0.72, 1.1, 0.45, 0.45);
        B.box('wallWood', u, 0.45, v + q * 0.92, 1.1, 0.7, 0.08);
        B.solid(u, v + q * 0.93, 0.55, 0.05, 1.15);
        for (const su of [-0.27, 0.27]) B.seat(u + su, v + q * 0.72, q < 0 ? 0 : Math.PI, 0.5);
      }
    });
  },

  salon(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // styling chairs along the far wall facing lit mirrors
    const wu = s * (hw - 0.02);
    const n = Math.max(1, Math.min(4, Math.floor((R.d - 1.8) / 1.25)));
    for (let k = 0; k < n; k++) {
      const v = 0.9 + k * 1.25;
      B.quad('mirror', wu, 1.5, v, 0.8, 1.3, s < 0 ? Math.PI / 2 : -Math.PI / 2);
      B.box('laminate', s * (hw - 0.2), 0.78, v, 0.36, 0.05, 0.9);
      B.solid(s * (hw - 0.2), v, 0.18, 0.45, 0.83);
      // the hydraulic chair
      const cu = s * (hw - 0.95);
      B.cyl('steel', cu, 0, v, 0.25, 0.28, 0.08, 16);
      B.cyl('steel', cu, 0.08, v, 0.05, 0.05, 0.3, 8);
      B.box('vinylBlack', cu, 0.38, v, 0.5, 0.12, 0.5);
      B.box('vinylBlack', cu - s * 0.27, 0.5, v, 0.06, 0.65, 0.48);
      B.seat(cu, v, s < 0 ? -Math.PI / 2 : Math.PI / 2, 0.55, 'salon');
      if (k === 0) B.spot(B.staff, cu - s * 0.15, v + 0.55, s < 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    // the wash basin at the back
    B.box('vinylBlack', -s * 0.3, 0, R.d - 0.9, 0.6, 0.5, 1.1);
    B.box('wallWhite', -s * 0.3, 0.5, R.d - 0.3, 0.6, 0.45, 0.5);
    B.solid(-s * 0.3, R.d - 0.75, 0.3, 0.7, 0.95);
    B.seat(-s * 0.3, R.d - 1.05, Math.PI, 0.55, 'wash');
    // reception by the door, and the waiting sofa
    B.counterBlock(-s * (hw - 1.3), -s * (hw - 0.2), 1.2, 1.7, 1.05);
    B.setCounter(-s * (hw - 0.75), 0.75);
    B.spot(B.staff, -s * (hw - 0.75), 2.05, Math.PI);
    B.shelf(-s * (hw - 0.2), 2.9, 1.2, 0.35, 1.7, s < 0 ? -Math.PI / 2 : Math.PI / 2, 'shelfGoods');
    B.quad(menuTex('salon'), 0, 2.0, R.d - 0.02, 1.8, 1.0, Math.PI);
    void door;
  },

  pc(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // the counter and the snack shelf by the door
    const cu0 = -s * hw + -s * -0.1, cu1 = cu0 - s * 1.6;
    const ua = Math.min(cu0, cu1), ub = Math.max(cu0, cu1);
    B.counterBlock(ua, ub, 1.2, 1.75, 1.05, 'blackMetal', 'laminate');
    B.shelf((ua + ub) / 2, 2.4, ub - ua, 0.35, 1.6, Math.PI, 'shelfGoods');
    B.setCounter((ua + ub) / 2, 0.7);
    B.spot(B.staff, (ua + ub) / 2, 2.0, Math.PI);
    B.quad(menuTex('pc'), -s * (hw - 0.02), 2.1, 1.0, 1.6, 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    // rows of desks facing the side walls, two monitors each
    const keep: Rect[] = [door, [ua - 0.6, ub + 0.6, 0, 2.8]];
    fill(B, [-hw + 0.05, hw - 0.05, 0.5, R.d - 0.1], 0.95, 1.5, keep, (u, v) => {
      B.box('blackMetal', u, 0.72, v + 0.3, 0.86, 0.03, 0.6);
      B.box('blackMetal', u - 0.4, 0, v + 0.3, 0.04, 0.72, 0.58);
      B.solid(u, v + 0.3, 0.43, 0.3, 0.75, true);
      B.box('blackMetal', u, 0.75, v + 0.52, 0.6, 0.38, 0.04);
      B.quad('monitor', u, 0.94, v + 0.495, 0.58, 0.34, Math.PI);
      B.box('blackMetal', u, 0.75, v + 0.3, 0.42, 0.02, 0.14);
      // the gaming chair
      B.box('vinylBlack', u, 0.42, v - 0.25, 0.5, 0.1, 0.5);
      B.box('vinylBlack', u, 0.5, v - 0.48, 0.5, 0.75, 0.08);
      B.cyl('blackMetal', u, 0, v - 0.25, 0.25, 0.28, 0.06, 10);
      B.cyl('blackMetal', u, 0.06, v - 0.25, 0.03, 0.03, 0.36, 6);
      B.seat(u, v - 0.25, 0, 0.55, 'pc');
    });
  },

  karaoke(B, R, door) {
    const s = farSide(R), hw = R.hw;
    // the counter by the door; a corridor along one wall; rooms off it
    const cor = 1.25;
    const cu = -s * (hw - cor / 2);
    B.counterBlock(Math.min(-s * hw + -s * -0.05, -s * (hw - 1.1)), Math.max(-s * hw + -s * -0.05, -s * (hw - 1.1)), 0.4, 0.9, 1.05, 'blackMetal', 'laminate');
    B.setCounter(cu, 1.45);
    B.staff.length = 0;
    B.spot(B.staff, -s * (hw - 0.5), 0.25, 0);
    // the counter sits between the door and the corridor: the clerk faces the corridor
    B.quad(menuTex('karaoke'), -s * (hw - 0.02), 2.0, 2.2, 1.6, 0.8, s > 0 ? Math.PI / 2 : -Math.PI / 2);
    // rooms on the rest of the width
    const ru0 = s < 0 ? -hw : -hw + cor, ru1 = s < 0 ? hw - cor : hw;
    const rw = ru1 - ru0;
    const wallU = s < 0 ? ru1 : ru0; // the rooms' corridor-side wall
    const n = Math.max(1, Math.floor((R.d - 0.8) / 2.6));
    const len = (R.d - 0.8) / n;
    for (let k = 0; k < n; k++) {
      const v0 = 0.8 + k * len, v1 = v0 + len;
      // walls: between rooms, and on the corridor side with a doorway of 0.9 m
      B.box('wallParty', (ru0 + ru1) / 2, 0, v0, rw, R.H, 0.1);
      B.solid((ru0 + ru1) / 2, v0, rw / 2, 0.06, R.H);
      const dv0 = v0 + 0.35, dv1 = dv0 + 0.9;
      B.box('wallParty', wallU, 0, (v0 + dv0) / 2, 0.1, R.H, dv0 - v0);
      B.solid(wallU, (v0 + dv0) / 2, 0.06, (dv0 - v0) / 2, R.H);
      B.box('wallParty', wallU, 0, (dv1 + v1) / 2, 0.1, R.H, v1 - dv1);
      B.solid(wallU, (dv1 + v1) / 2, 0.06, (v1 - dv1) / 2, R.H);
      B.box('wallParty', wallU, 2.1, (dv0 + dv1) / 2, 0.1, R.H - 2.1, 0.9);
      B.box('steel', wallU, 0, dv0 + 0.03, 0.12, 2.1, 0.05);
      // inside: the screen on the far wall, a U of sofa, a low table
      const far = s < 0 ? ru0 : ru1;
      const ra = s < 0 ? Math.PI / 2 : -Math.PI / 2;
      B.quad('karaokeScreen', far + (s < 0 ? 0.03 : -0.03), 1.4, (v0 + v1) / 2, Math.min(1.5, len - 0.6), 0.9, ra);
      const mu = (ru0 + ru1) / 2;
      B.box('vinylRed', mu, 0, v1 - 0.35, rw - 0.4, 0.42, 0.5);
      B.box('vinylRed', mu, 0.42, v1 - 0.12, rw - 0.4, 0.5, 0.12);
      B.solid(mu, v1 - 0.3, (rw - 0.4) / 2, 0.3, 0.92, true);
      for (let u = ru0 + 0.6; u < ru1 - 0.4; u += 0.7) B.seat(u, v1 - 0.38, Math.PI, 0.5, 'room');
      B.box('blackMetal', mu, 0, v1 - 1.05, Math.min(1.2, rw - 1.2), 0.45, 0.55);
      B.solid(mu, v1 - 1.05, Math.min(0.6, rw / 2 - 0.6), 0.28, 0.45, true);
    }
    B.box('wallParty', (ru0 + ru1) / 2, 0, R.d - 0.02, rw, 0.01, 0.01);
    void door;
  },

  pharmacy(B, R, door) {
    const hw = R.hw;
    // the dispensing counter across the back, the medicine wall behind it
    const cv0 = R.d - 1.5, cv1 = R.d - 0.95;
    B.counterBlock(-hw + 0.1, hw - 0.1, cv0, cv1, 1.0, 'counterFront', 'laminate');
    B.shelf(0, R.d - 0.22, 2 * hw - 0.3, 0.4, 2.2, Math.PI, 'meds');
    B.spot(B.staff, 0, R.d - 0.65, Math.PI);
    B.setCounter(0, cv0 - 0.5);
    B.quad(nameTex('약', '#2a6a4a', '#f4f2e8'), 0, 2.45, R.d - 0.44, 0.9, 0.3, Math.PI);
    // shelves along the side walls and a low gondola in the middle
    for (const q of [-1, 1]) if (cv0 > 1.6) B.shelf(q * (hw - 0.22), (cv0 - 0.4) / 2 + 0.4, cv0 - 1.0, 0.4, 1.8, q < 0 ? Math.PI / 2 : -Math.PI / 2, 'meds');
    if (2 * hw > 4.6 && cv0 > 2.6) {
      B.shelf(0, (cv0 + 0.6) / 2, 1.6, 0.6, 1.2, 0, 'shelfGoods');
    }
    void door;
  },

  clothes(B, R, door) {
    const hw = R.hw;
    // rails along both side walls, a table of folded tees in the middle
    for (const q of [-1, 1]) {
      const u = q * (hw - 0.35);
      const v0 = 0.8, v1 = R.d - 1.0;
      if (v1 - v0 < 1) continue;
      B.box('steel', u, 1.55, (v0 + v1) / 2, 0.03, 0.03, v1 - v0);
      B.quad('clothesRack', u, 1.0, (v0 + v1) / 2, v1 - v0, 1.2, q < 0 ? Math.PI / 2 : -Math.PI / 2);
      B.quad('clothesRack', u - q * 0.02, 1.0, (v0 + v1) / 2, v1 - v0, 1.2, q < 0 ? -Math.PI / 2 : Math.PI / 2);
      B.solid(u, (v0 + v1) / 2, 0.3, (v1 - v0) / 2, 1.6);
      B.spot(B.browse, u - q * 0.7, (v0 + v1) / 2, q < 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    if (2 * hw > 4.4) {
      B.box('woodTop', 0, 0, R.d / 2, 1.2, 0.8, 0.8);
      B.quad('folded', 0, 0.86, R.d / 2, 1.1, 0.12, 0);
      B.box('folded', 0, 0.8, R.d / 2, 1.1, 0.14, 0.7, 0, 1.1);
      B.solid(0, R.d / 2, 0.6, 0.4, 0.94, true);
    }
    // the counter and the fitting curtain at the back
    B.counterBlock(-hw + 0.3, -hw + 1.6, R.d - 0.8, R.d - 0.3, 1.0);
    B.spot(B.staff, -hw + 0.95, R.d - 0.12, Math.PI);
    B.setCounter(-hw + 0.95, R.d - 1.3);
    B.box('fabric', hw - 0.6, 0, R.d - 0.55, 1.0, 2.1, 0.05);
    B.quad('mirror', hw - 0.02, 1.2, R.d - 1.6, 0.5, 1.6, -Math.PI / 2);
    void door;
  },

  outdoor(B, R, door) {
    LAYOUTS.clothes(B, R, door);
    // a shelf of packs, boots and the canopy packs on the back wall
    B.shelf(R.hw - 1.2 > 0 ? 0.6 : 0, R.d - 0.22, Math.min(2.4, 2 * R.hw - 2.2), 0.4, 2.0, Math.PI, 'boxes');
  },

  office(B, R, door) {
    const hw = R.hw;
    // the agents' desks facing the door, the visitors' chairs in front
    const n = Math.max(1, Math.min(3, Math.floor((2 * hw - 1.0) / 1.8)));
    for (let k = 0; k < n; k++) {
      const u = -hw + 0.5 + ((2 * hw - 1.0) * (k + 0.5)) / n;
      const v = R.d - 1.3;
      B.table(u, v, 1.4, 0.7, 'laminate', 0.74);
      B.box('blackMetal', u + 0.3, 0.74, v + 0.15, 0.5, 0.32, 0.04);
      B.quad('monitor', u + 0.3, 0.91, v + 0.125, 0.48, 0.28, Math.PI);
      B.chair(u, v + 0.6, Math.PI, 'vinylBlack');
      B.spot(B.staff, u, v + 0.62, Math.PI);
      B.seats.pop(); // the agent's chair is the agent's
      B.chair(u - 0.3, v - 0.65, 0, 'fabric');
      B.chair(u + 0.3, v - 0.65, 0, 'fabric');
      if (k === 0) B.setCounter(u, v - 1.1);
    }
    B.quad('map', 0, 1.75, R.d - 0.02, Math.min(2.2, 2 * hw - 1), 1.3, Math.PI);
    B.quad('listings', -hw + 0.02, 1.4, R.d * 0.45, Math.min(2.4, R.d * 0.6), 1.5, Math.PI / 2);
    B.quad(menuTex('office'), hw - 0.02, 1.6, R.d * 0.45, Math.min(1.8, R.d * 0.5), 1.1, -Math.PI / 2);
    if (R.d > 4.6) {
      B.box('fabric', hw - 0.4, 0, 1.4, 0.6, 0.42, 1.6);
      B.box('fabric', hw - 0.12, 0.42, 1.4, 0.12, 0.45, 1.6);
      B.solid(hw - 0.4, 1.4, 0.3, 0.8, 0.87, true);
      B.seat(hw - 0.4, 1.0, -Math.PI / 2, 0.48);
      B.seat(hw - 0.4, 1.8, -Math.PI / 2, 0.48);
    }
    B.box('plastic', -hw + 0.3, 0, 0.7, 0.35, 1.25, 0.35);
    B.solid(-hw + 0.3, 0.7, 0.18, 0.18, 1.25);
    void door;
  },
};

/** One trade's furniture alone, in a room someone else builds (render/aqmall.ts). */
export function furnish(kind: Kind, B: Builder, R: Room, door: Rect) {
  LAYOUTS[kind](B, R, door);
}

/** Build a shop's inside. */
export function buildInterior(R: Room): Interior {
  return atOnce(buildInteriorSteps(R));
}

/** buildInterior a part at a time: yields between the shell, the front, the furniture, the name and the merge. */
export function* buildInteriorSteps(R: Room): Generator<void, Interior> {
  const B = new Builder(R);
  const { hw, d, H } = R;
  // the shell: floor, ceiling, the three walls, a skirting
  B.flat(FLOORS[R.kind], -hw, hw, 0, d, 0.003, true, 1);
  B.flat(CEIL[R.kind] ?? 'ceiling', -hw, hw, 0, d, H, false, 1.2);
  const wall = WALLS[R.kind];
  B.sheet(wall, 0, H / 2, d, 2 * hw, H, Math.PI, 1.2);
  B.sheet(wall, -hw, H / 2, d / 2, d, H, Math.PI / 2, 1.2);
  B.sheet(wall, hw, H / 2, d / 2, d, H, -Math.PI / 2, 1.2);
  B.box('blackMetal', 0, 0, d - 0.01, 2 * hw, 0.08, 0.02);
  B.box('blackMetal', -hw + 0.01, 0, d / 2, 0.02, 0.08, d);
  B.box('blackMetal', hw - 0.01, 0, d / 2, 0.02, 0.08, d);
  B.solid(0, d + 0.06, hw + 0.1, 0.1, H);
  B.solid(-hw - 0.06, d / 2, 0.1, d / 2 + 0.1, H);
  B.solid(hw + 0.06, d / 2, 0.1, d / 2 + 0.1, H);
  yield;
  // the glazed front: aluminium mullions, the glass, the door's frame
  const d0 = R.du - R.door / 2, d1 = R.du + R.door / 2;
  const panes: [number, number][] = [];
  for (const [a, b] of [[-hw, d0], [d1, hw]] as [number, number][]) {
    if (b - a < 0.15) continue;
    const n = Math.max(1, Math.round((b - a) / 1.3));
    for (let k = 0; k < n; k++) panes.push([a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n]);
  }
  for (const [a, b] of panes) {
    B.box('blackMetal', a, 0, 0.05, 0.06, H, 0.08);
    B.box('glass', (a + b) / 2, 0.1, 0.05, b - a - 0.04, H - 0.2, 0.01);
  }
  B.box('blackMetal', hw, 0, 0.05, 0.06, H, 0.08);
  B.box('blackMetal', 0, 0, 0.05, 2 * hw, 0.1, 0.1);
  B.box('blackMetal', 0, H - 0.1, 0.05, 2 * hw, 0.1, 0.1);
  B.box('blackMetal', d0, 0, 0.05, 0.07, H, 0.1);
  B.box('blackMetal', d1, 0, 0.05, 0.07, H, 0.1);
  B.box('blackMetal', R.du, 2.15, 0.05, R.door, 0.08, 0.1);
  B.lights(-hw + 0.3, hw - 0.3, 0.4, d - 0.3, H);
  // the door's way in stays clear of furniture
  const door: Rect = [d0 - 0.25, d1 + 0.25, -1, 1.5];
  yield;
  LAYOUTS[R.kind](B, R, door);
  yield;
  // the name over the counter inside (the trade's colours)
  const nb: Partial<Record<Kind, [string, string]>> = { snack: ['#f0d36a', '#5a1f12'], diner: ['#3e2a1e', '#f2e6cc'], bbq: ['#2a1f18', '#f0c060'], cafe: ['#2a2e2c', '#e9e2cc'], salon: ['#f4f1ea', '#3a3530'], clothes: ['#efece4', '#2a2a2a'], outdoor: ['#33493a', '#efe9d6'], office: ['#22406a', '#f4f2ea'] };
  const nc = nb[R.kind];
  if (nc && B.counter) {
    B.quad(nameTex(R.name, nc[0], nc[1]), 0, H - 0.3, d - 0.03, Math.min(2.4, 2 * hw - 0.6), 0.42, Math.PI);
    yield;
  }
  const group = yield* B.finishSteps();
  group.name = `shop:${R.kind}`;
  const glass = group.children.filter((m) => m.userData.key === 'glass') as THREE.Mesh[];
  let tris = 0;
  group.traverse((o) => {
    const g = (o as THREE.Mesh).geometry;
    if (g) tris += g.getAttribute('position').count / 3;
  });
  return { group, solids: B.solids, glass, seats: B.seats, counter: B.counter, staff: B.staff, browse: B.browse, tris };
}
