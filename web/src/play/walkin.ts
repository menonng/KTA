// Walking into the street's shops (besides the convenience stores of play/stores.ts): every
// ground-floor shop with a fascia sign may be gone into, by its real doorway (a gap in the core's
// building wall, play/gaps.ts), with no fade and no loading: the room behind the sign is fitted
// out for its trade (render/interiors.ts) when the player comes near and thrown away when he is
// gone (at most a few at a time, one built per half second).
//
// Opening hours (sim/hours.ts) decide whether the door is open: a shut shop has its roller
// shutter down (main.ts draws it) and no doorway. Its glass can still be broken (play/glass.ts):
// the broken width is a way in, and being found inside a shut shop is a break-in (wanted level).
//
// Inside: the staff greet him, E at the counter opens the goods panel (play/shopping.ts: a meal
// is eaten there and then, a haircut is had, the outdoor shop's canopy goes into the bag), E by
// a free chair sits him down (moving gets him up), customers sit at the tables (drawn as seated
// riders, render/humans.ts). A gun on the staff is a hold-up, as in the convenience stores.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Walker } from '../render/humans';
import type { Play } from './play';
import type { Shopping } from './shopping';
import { polySurface, type Climb, type Surface } from './climb';
import type { Victim } from './victims';
import type { DayType } from '../sim/regions';
import { isOpen } from '../sim/hours';
import { won } from './goods';
import { buildInteriorSteps, KIND_NAME, MIN_D, MIN_W, type Interior, type Kind, type Room, type Seat } from '../render/interiors';
import { setInteriorGlow } from '../render/intex';
import { MASK_ORDER, ROOM_ORDER } from '../render/storefront';
import { riderPose, ACT } from '../render/acts';

type Iv = [number, number];
export interface ShopSign {
  g: { x: number; z: number; yaw: number; w: number; label: number };
  cat: string;
  week: { wd: Iv[]; we: Iv[] };
}

export interface WalkinDeps {
  game: Game;
  scene: THREE.Scene;
  play: Play;
  shopping: Shopping;
  climb: Climb;
  /** The ground-floor shops with their hours (main.ts `shops`). */
  list: readonly ShopSign[];
  /** A sign's text (atlas). */
  text: (label: number) => string;
  /** The convenience stores' signs (play/stores.ts has those). */
  cvs: readonly { x: number; z: number }[];
  clock: () => { hour: number; today: DayType; yesterday: DayType };
  aiming(): boolean;
  panes(): { key: string; broken: boolean; x: number; y: number; z: number; hw: number }[];
  gaps(g: number[]): void;
  /** Somewhere else's room already there (play/towers.ts lobbies). */
  taken?(x: number, z: number, r: number): boolean;
  toast(text: string, ms?: number): void;
  sound(name: string, vol?: number): void;
}

const PLAN_R = 60, BUILD_R = 34, DROP_R = 70, MAX_BUILT = 4;
/** A shop is built over several frames, this many ms of work a frame (at least one part). */
const STEP_MS = 1.5;

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};
const pick = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (n: number) => {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
};

/** The trade a sign's shop is fitted out as (its text first: the generator's categories wander). */
export function kindOf(cat: string, text: string, seed: number): Kind | null {
  const t = text;
  if (/노래|코인노래/.test(t) || cat === 'karaoke' || cat === 'coinkaraoke') return 'karaoke';
  if (/PC/i.test(t) || cat === 'pc') return 'pc';
  if (/약국/.test(t) || cat === 'pharmacy') return 'pharmacy';
  if (/부동산|공인중개|여행|투어|TOUR/i.test(t) || cat === 'realestate' || cat === 'travel') return 'office';
  if (/미용|헤어|hair|네일/i.test(t) || cat === 'hair' || cat === 'nail') return 'salon';
  if (/김밥|분식|떡볶이|튀김|순대/.test(t) || cat === 'snack' || cat === 'tteokbokki') return 'snack';
  if (/고기|구이|갈비|곱창|삼겹|갈매기|껍데기|치킨|CHICKEN/i.test(t) || cat === 'bbq' || cat === 'chicken') return 'bbq';
  if (/호프|맥주|비어|BEER|PUB|BAR|포차|이자카야/i.test(t) || ['bar', 'hof', 'pocha', 'izakaya', 'club'].includes(cat)) return 'pub';
  if (/카페|커피|COFFEE|CAFE|DESSERT|베이커리|제과/i.test(t) || ['cafe', 'dessert', 'bakery', 'icecream', 'roomcafe'].includes(cat)) return 'cafe';
  if (/식당|한식|국밥|반점|백반|냉면|칼국수|찌개|면옥/.test(t) || ['restaurant', 'baekban', 'korean', 'chinese', 'western', 'sushi', 'mala', 'food', 'pizza', 'italian', 'gukbap', 'vietnamese', 'ramen', 'japanese', 'mexican', 'kitchen', 'thai', 'burger'].includes(cat)) return 'diner';
  if (['clothes', 'vintage', 'shoes', 'bag'].includes(cat) || /구제|VINTAGE|Shoes|Sneakers|가방/i.test(t)) return /Field|Yard|Trail|Peak|Ridge|Camp/i.test(t) || seed % 7 === 0 ? 'outdoor' : 'clothes';
  return null;
}

/** What each trade sells at its counter (play/goods.ts), and whether it is eaten there. */
const MENU: Record<Kind, string[]> = {
  snack: ['s_tteok', 's_sundae', 's_twigim', 'gimbap', 's_ramen', 'eomuk'],
  diner: ['s_kimchijjigae', 's_jeyuk', 's_gukbap', 's_bibim', 's_soju', 'water'],
  bbq: ['s_samgyeop', 's_moksal', 's_naengmyeon', 's_soju', 's_beer'],
  cafe: ['s_americano', 's_latte', 's_cake', 'americano', 'icedcoffee', 'croissant'],
  pub: ['s_beer', 's_soju', 's_chicken', 's_nogari'],
  salon: ['s_cut', 's_perm', 's_scalp', 'handcream'],
  pc: ['s_pc1', 's_pcramen', 'cancoffee', 'chocobar'],
  karaoke: ['s_room1', 's_coin', 'water', 'cider'],
  pharmacy: ['tonic', 'digest', 'painkiller', 'bandage', 'hotpack'],
  clothes: [],
  outdoor: ['parachute', 'longpad', 'track', 'cap', 'sneakers', 'water'],
  office: ['s_consult'],
};

const SERVED_LINE: Record<string, string> = {
  s_cut: '머리를 다듬었습니다 · 한결 가벼워졌습니다',
  s_perm: '펌을 했습니다 · 거울 속 머리가 낯섭니다',
  s_scalp: '두피가 시원해졌습니다',
  s_pc1: 'PC 1시간 · 빈자리에 앉으면 됩니다',
  s_room1: '노래방 1시간 · 빈 방에 들어가 앉으세요',
  s_coin: '코인 4곡 · 빈 방에 들어가 앉으세요',
  s_consult: '중개사: "이 동네 원룸은 보증금 500에 55 정도예요. 천천히 보세요."',
};

const HELLO: Record<Kind, string[]> = {
  snack: ['어서 오세요~', '네, 앉으세요~'],
  diner: ['어서 오세요! 몇 분이세요?', '어서 오세요~ 편한 데 앉으세요.'],
  bbq: ['어서 오세요! 몇 분이세요?', '어서 오세요~ 불 넣어 드릴게요.'],
  cafe: ['안녕하세요~ 주문 도와드릴게요.', '어서 오세요~'],
  pub: ['어서 오세요~', '어서 오세요! 자리 아무 데나요.'],
  salon: ['어서 오세요~ 예약하셨어요?', '안녕하세요~ 잠깐만 앉아 계세요.'],
  pc: ['어서 오세요. 자리 아무 데나 앉으시면 돼요.', '회원이세요?'],
  karaoke: ['어서 오세요~ 몇 분이세요?', '방 바로 돼요~'],
  pharmacy: ['어서 오세요. 어디가 불편하세요?', '네, 말씀하세요.'],
  clothes: ['어서 오세요~ 천천히 보세요.', '편하게 보세요~'],
  outdoor: ['어서 오세요~ 찾으시는 거 있으세요?', '편하게 보세요~'],
  office: ['어서 오세요. 집 보러 오셨어요?', '앉으세요, 차 한잔 드릴까요?'],
};

interface Site {
  i: number;
  /** The floor (level over the core's pavement under it), while built. */
  floor?: Surface;
  kind: Kind;
  name: string;
  room: Room;
  week: ShopSign['week'];
  open: boolean;
  /** Spans of the front open (the door when open; broken glass any time). */
  broken: [number, number][];
  built: Interior | null;
  mask: THREE.Mesh | null;
  staff: Clerk[];
  browse: Walker[];
  /** Seats taken by customers this visit (indices), with their packed pose. */
  taken: Map<number, number>;
  trespass: boolean;
  closedT: number;
  greetT: number;
}

interface Clerk {
  w: Walker;
  gone: boolean;
  robT: number;
  robbed: boolean;
  bowT: number;
}

/** Two rooms' floor rectangles (front middle, inward normal, half width, depth) overlap, with a margin. */
function roomsOverlap(a: { x: number; z: number; nx: number; nz: number; hw: number; d: number }, b: typeof a, m = 0.4) {
  const box = (r: typeof a) => ({ cx: r.x + r.nx * (r.d / 2), cz: r.z + r.nz * (r.d / 2), ax: [[r.nz, -r.nx], [r.nx, r.nz]], h: [r.hw + m / 2, r.d / 2 + m / 2] });
  const A = box(a), B = box(b);
  const dx = B.cx - A.cx, dz = B.cz - A.cz;
  for (const [P, Q] of [[A, B], [B, A]])
    for (let i = 0; i < 2; i++) {
      const [ux, uz] = P.ax[i];
      const reach = (R: typeof A) => Math.abs(R.ax[0][0] * ux + R.ax[0][1] * uz) * R.h[0] + Math.abs(R.ax[1][0] * ux + R.ax[1][1] * uz) * R.h[1];
      if (Math.abs(dx * ux + dz * uz) > reach(P) + reach(Q)) return false;
    }
  return true;
}

function maskMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: '#include <kta_warp_vertex>\nvoid main() { gl_Position = projectionMatrix * ktaMV(position); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }',
    depthFunc: THREE.AlwaysDepth,
    depthWrite: true,
    colorWrite: false,
  });
}

export class Walkin {
  readonly sites: Site[] = [];
  private seen = new Set<number>();
  private planAt = [Infinity, Infinity];
  private buildT = 0;
  private hourT = 0;
  private paneT = 0;
  private maskM: THREE.ShaderMaterial | null = null;
  private orderT = 0;
  private inside: Site | null = null;
  private atCounter: Site | null = null;
  private stars = 0;
  private forceAim = 0;
  /** The seat the player sits on (and its shop). */
  seat: { s: Site; k: number; seat: Seat } | null = null;
  private seatHintT = 0;
  stats = { planned: 0, unfit: 0, built: 0, dropped: 0, entered: 0, served: 0, sat: 0, robbed: 0, brokenIn: 0, buildMs: 0, kinds: {} as Record<string, number> };

  constructor(private d: WalkinDeps) {
    d.climb.providers.push((x, z) => this.solidsNear(x, z));
  }

  local(s: Site, x: number, z: number): [number, number] {
    const R = s.room, dx = x - R.x, dz = z - R.z;
    return [dx * R.tx + dz * R.tz, dx * R.nx + dz * R.nz];
  }

  world(s: Site, u: number, v: number): [number, number] {
    const R = s.room;
    return [R.x + R.tx * u + R.nx * v, R.z + R.tz * u + R.nz * v];
  }

  insideOf(s: Site, x: number, z: number, m = 0) {
    const [u, v] = this.local(s, x, z);
    return Math.abs(u) < s.room.hw - m && v > m && v < s.room.d - m;
  }

  /** A shop's room is within r of (x, z) (play/towers.ts keeps its lobbies off them). */
  blocks(x: number, z: number, r: number) {
    for (const s of this.sites) {
      const [u, v] = this.local(s, x, z);
      if (Math.abs(u) < s.room.hw + r && v > -r && v < s.room.d + r) return true;
    }
    return false;
  }

  at(x: number, z: number, m = 0) {
    for (const s of this.sites) if (s.built && this.insideOf(s, x, z, m)) return s;
    return null;
  }

  // ------------------------------------------------------------------ planning
  private plan(i: number): Site | null {
    const sg = this.d.list[i], c = sg.g;
    const text = this.d.text(c.label);
    const seed = hash(i * 7919 + c.label);
    const kind = kindOf(sg.cat, text, seed);
    if (!kind) return null;
    // not where a convenience store already is
    for (const q of this.d.cvs) if (Math.abs(q.x - c.x) < 5 && Math.abs(q.z - c.z) < 5) return null;
    for (const s of this.sites) if (Math.hypot(s.room.x - c.x, s.room.z - c.z) < Math.max(3.5, s.room.hw + 1)) return null;
    const onx = Math.sin(c.yaw), onz = Math.cos(c.yaw);
    const a = this.d.game.surfaces_near(c.x, c.z, 14, 400);
    let best: { pts: Float32Array; k: number; dist: number } | null = null;
    for (let o = 0; o < a.length; ) {
      const kd = a[o], top = a[o + 2], n = a[o + 3];
      const pts = a.slice(o + 4, o + 4 + n * 2);
      o += 4 + n * 2;
      if (kd !== 0 || top < 3.2) continue;
      for (let k = 0; k < n; k++) {
        const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
        const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez);
        if (len < MIN_W + 0.5) continue;
        const px = ez / len, pz = -ex / len;
        if (Math.abs(px * onx + pz * onz) < 0.85) continue;
        const t = Math.max(0, Math.min(1, ((c.x - ax) * ex + (c.z - az) * ez) / (len * len)));
        const dist = Math.hypot(ax + ex * t - c.x, az + ez * t - c.z);
        if (dist < 2.2 && (!best || dist < best.dist)) best = { pts, k, dist };
      }
    }
    if (!best) return null;
    const { pts, k } = best, n = pts.length / 2;
    const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const ex = (bx - ax) / len, ez = (bz - az) / len;
    const along = (c.x - ax) * ex + (c.z - az) * ez;
    let nx = -ez, nz = ex;
    if (!inPoly(pts, ax + ex * along + nx * 0.6, az + ez * along + nz * 0.6)) (nx = -nx), (nz = -nz);
    const tx = nz, tz = -nx;
    const wantW = kind === 'karaoke' || kind === 'pc' ? 7.2 : kind === 'bbq' || kind === 'diner' || kind === 'pub' ? 6.4 : 5.4;
    let hw = Math.min(Math.max((c.w + 1.2) / 2, wantW / 2), 4.6, (len - 0.5) / 2);
    if (2 * hw < MIN_W) return null;
    const ce = Math.max(hw + 0.25, Math.min(len - hw - 0.25, along));
    const ox = ax + ex * ce, oz = az + ez * ce;
    let d = 0;
    const maxD = kind === 'karaoke' ? 9.5 : 8.6;
    for (let v = 0.4; v <= maxD + 0.3; v += 0.3) {
      let ok = true;
      for (const u of [-hw + 0.1, 0, hw - 0.1]) if (!inPoly(pts, ox + tx * u + nx * v, oz + tz * u + nz * v)) ok = false;
      if (!ok) break;
      d = v;
    }
    d = Math.min(maxD, d - 0.3);
    if (d < MIN_D || (kind === 'karaoke' && d < 4.2)) return null;
    // nothing else of the core's in the room (another building's wall, a prop box)
    for (const [u, v] of [[0, d / 2], [-hw + 0.6, d - 0.6], [hw - 0.6, d - 0.6], [-hw + 0.6, 0.8], [hw - 0.6, 0.8]]) {
      const qx = ox + tx * u + nx * v, qz = oz + tz * u + nz * v;
      const r = this.d.game.resolve_circle(qx, qz, 0.3);
      if (Math.hypot(r[0] - qx, r[1] - qz) > 0.01) return null;
    }
    hw = Math.round(hw * 20) / 20;
    // two signs on one front can clamp to the same stretch of wall
    const me = { x: ox, z: oz, nx, nz, hw, d };
    for (const s of this.sites) if (roomsOverlap(me, s.room)) return null;
    if (this.d.taken?.(ox + nx * (d / 2), oz + nz * (d / 2), Math.max(hw, d / 2) + 0.3)) return null;
    const door = Math.min(1.5, 2 * hw * 0.3);
    // the door at the sign's end nearest the middle of the front, not hard on a corner
    const du = (seed % 2 ? 1 : -1) * Math.max(0, Math.min(hw * 0.45, hw - door / 2 - 0.4));
    // over the highest walking surface under the room (a kerb reaching in would show through)
    let y = -1e9;
    for (const u of [-hw + 0.3, 0, hw - 0.3]) for (const v of [0.6, d / 2, d - 0.4]) y = Math.max(y, this.d.game.ground_y(ox + tx * u + nx * v, oz + tz * u + nz * v));
    const name = (text || KIND_NAME[kind]).replace(/\s+/g, ' ').trim().slice(0, 16) || KIND_NAME[kind];
    const room: Room = { kind, name: kind === 'outdoor' && !/아웃도어|OUTDOOR/i.test(name) ? `${name} 아웃도어` : name, hw, d, H: 2.75, du, door, seed, x: ox, z: oz, y: y + 0.06, nx, nz, tx, tz };
    return { i, kind, name: room.name, room, week: sg.week, open: true, broken: [], built: null, mask: null, staff: [], browse: [], taken: new Map(), trespass: false, closedT: 0, greetT: 0 };
  }

  // ------------------------------------------------------------------ build / drop
  /** The shop being built a part at a time (update), and its work so far (ms). */
  private job: { s: Site; g: Generator<void, Interior>; ms: number } | null = null;

  /** Build the next part of the shop under way, within STEP_MS (at least one part). True while one is under way. */
  private stepJob(px: number, pz: number) {
    const j = this.job;
    if (!j) return false;
    // walked away before it was done: let it go
    if (Math.hypot(j.s.room.x - px, j.s.room.z - pz) > DROP_R) {
      this.job = null;
      return false;
    }
    const t0 = performance.now();
    for (;;) {
      const r = j.g.next();
      if (r.done) {
        this.job = null;
        j.ms += performance.now() - t0;
        this.place(j.s, r.value, j.ms);
        return false;
      }
      if (performance.now() - t0 > STEP_MS) break;
    }
    j.ms += performance.now() - t0;
    return true;
  }

  private build(s: Site) {
    this.job = { s, g: buildInteriorSteps(s.room), ms: 0 };
  }

  private place(s: Site, I: Interior, workMs: number) {
    const t0 = performance.now();
    for (const m of I.group.children) m.renderOrder = ROOM_ORDER;
    this.d.scene.add(I.group);
    s.built = I;
    {
      const R = s.room, c = (u: number, v: number) => [R.x + R.tx * u + R.nx * v, R.z + R.tz * u + R.nz * v];
      s.floor = polySurface('prop', new Float32Array([...c(-R.hw, -0.05), ...c(R.hw, -0.05), ...c(R.hw, R.d), ...c(-R.hw, R.d)]), 0.03, { tag: -7, level: R.y });
    }
    if (s.broken.length) for (const m of I.glass) m.visible = false;
    // the depth reset over the glazed front (render/storefront.ts does the same)
    this.maskM ??= maskMaterial();
    const R = s.room;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2 * R.hw, R.H), this.maskM);
    const [mx, mz] = this.world(s, 0, -0.012);
    q.position.set(mx, R.y + R.H / 2 - 0.03, mz);
    q.rotation.y = Math.atan2(R.nx, R.nz) + Math.PI;
    q.renderOrder = MASK_ORDER;
    q.visible = false;
    q.frustumCulled = false;
    this.d.scene.add(q);
    s.mask = q;
    this.people(s);
    this.stats.built++;
    this.stats.kinds[s.kind] = (this.stats.kinds[s.kind] ?? 0) + 1;
    this.stats.buildMs = Math.round(workMs + performance.now() - t0);
  }

  private drop(s: Site) {
    if (s.built) {
      this.d.scene.remove(s.built.group);
      s.built.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    if (s.mask) {
      this.d.scene.remove(s.mask);
      s.mask.geometry.dispose();
    }
    if (this.seat?.s === s) this.stand();
    s.built = null;
    s.mask = null;
    s.staff = [];
    s.browse = [];
    s.taken.clear();
    this.stats.dropped++;
  }

  /** The staff and the customers of a shop just built (none while it is shut). */
  private people(s: Site) {
    s.staff = [];
    s.browse = [];
    s.taken.clear();
    const I = s.built!;
    if (!s.open) return;
    const r = (k: number) => (hash(s.room.seed + k * 977) % 1000) / 1000;
    I.staff.forEach((p, k) => {
      if (k > 1) return;
      const w: Walker = { x: p.x, y: s.room.y, z: p.z, yaw: p.yaw, v: 0, u: r(k), seed: r(k + 10), scale: 0.95 + r(k + 20) * 0.1, civ: true, role: 'clerk' };
      s.staff.push({ w, gone: false, robT: 0, robbed: false, bowT: 0 });
    });
    // how busy: lunch and evening for food, evenings for pubs, afternoons for the rest
    const h = this.d.clock().hour;
    const food = s.kind === 'snack' || s.kind === 'diner' || s.kind === 'bbq';
    const busy = s.kind === 'pub' ? (h >= 19 || h < 2 ? 0.55 : 0.15) : food ? ((h >= 11.5 && h < 13.5) || (h >= 18 && h < 21) ? 0.5 : 0.2) : s.kind === 'pc' ? 0.45 : 0.3;
    I.seats.forEach((q, k) => {
      if (q.use === 'salon' && k > 0 && r(k + 40) < 0.5) return;
      if (r(k + 50) < busy) {
        const acts = s.kind === 'pc' ? [ACT.none] : s.kind === 'pub' ? [ACT.talk, ACT.none, ACT.text] : s.kind === 'cafe' ? [ACT.text, ACT.read, ACT.talk, ACT.coffee] : [ACT.talk, ACT.text, ACT.none];
        s.taken.set(k, riderPose(1, acts[Math.floor(r(k + 60) * acts.length)], r(k + 70) < 0.7 ? 0 : 4));
      }
    });
    I.browse.forEach((p, k) => {
      if (r(k + 90) < 0.5) s.browse.push({ x: p.x, y: s.room.y, z: p.z, yaw: p.yaw, v: 0, u: r(k + 91), seed: r(k + 92), scale: 0.95 + r(k + 93) * 0.1, civ: true, role: 'passenger' });
    });
  }

  private release(c: Clerk) {
    if (c.gone) return;
    c.gone = true;
    c.w.act = undefined;
    c.w.upper = undefined;
    const v = this.d.play.victims.adopt(c.w as unknown as Victim, false);
    v.stay = true;
    v.st = 'cower';
    v.t = 0;
    v.life = 60;
  }

  solidsNear(x: number, z: number): Surface[] {
    const out: Surface[] = [];
    for (const s of this.sites) {
      if (!s.built || Math.abs(s.room.x - x) > 16 || Math.abs(s.room.z - z) > 16) continue;
      for (const f of s.built.solids) out.push(f);
      if (s.floor) out.push(s.floor);
    }
    return out;
  }

  private openNow(s: Site) {
    const c = this.d.clock();
    return isOpen(s.week, c.hour, c.today, c.yesterday);
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, pv: Float32Array, camera: THREE.Camera) {
    const px = pv[0], pz = pv[2];
    if (Math.hypot(px - this.planAt[0], pz - this.planAt[1]) > 15) {
      this.planAt = [px, pz];
      const L = this.d.list;
      for (let i = 0; i < L.length; i++) {
        const c = L[i].g;
        if (this.seen.has(i) || Math.abs(c.x - px) > PLAN_R || Math.abs(c.z - pz) > PLAN_R) continue;
        this.seen.add(i);
        const s = this.plan(i);
        if (s) {
          s.open = this.openNow(s);
          this.sites.push(s);
          this.stats.planned++;
        } else this.stats.unfit++;
      }
    }
    // opening and shutting with the hours; the lights with the night
    this.hourT -= dt;
    if (this.hourT <= 0) {
      this.hourT = 5;
      const h = this.d.clock().hour;
      setInteriorGlow(h < 6 || h > 19.5 ? 1 : h < 7 || h > 18 ? 0.5 : 0);
      for (const s of this.sites) {
        const o = this.openNow(s);
        if (o !== s.open) {
          s.open = o;
          if (s.built) this.people(s);
        }
      }
    }
    // build the nearest in reach, drop the far
    this.buildT -= dt;
    let built = 0, want: Site | null = null, wd = BUILD_R;
    for (const s of this.sites) {
      const dist = Math.hypot(s.room.x - px, s.room.z - pz);
      if (s.built && dist > DROP_R) this.drop(s);
      if (s.built) built++;
      else if (dist < wd) (want = s), (wd = dist);
    }
    if (!this.stepJob(px, pz) && !this.job && want && this.buildT <= 0) {
      if (built >= MAX_BUILT) {
        // make room: the farthest built one goes
        let far: Site | null = null, fd = wd;
        for (const s of this.sites) if (s.built && s !== this.inside && Math.hypot(s.room.x - px, s.room.z - pz) > fd) (far = s), (fd = Math.hypot(s.room.x - px, s.room.z - pz));
        if (far) this.drop(far), built--;
      }
      if (built < MAX_BUILT) {
        this.build(want);
        this.buildT = 0.5;
      }
    }
    // the doorways
    const g: number[] = [];
    for (const s of this.sites) {
      if (!s.built) continue;
      const R = s.room;
      const spans: [number, number][] = s.open ? [[R.du - R.door / 2, R.du + R.door / 2], ...s.broken] : s.broken;
      for (const [u0, u1] of spans) g.push(...this.world(s, u0, 0), ...this.world(s, u1, 0), R.y + 2.2);
    }
    this.d.gaps(g);
    this.frontMask(camera, dt);
    this.inShop(dt, pv);
    this.brokenPanes(dt, px, pz);
  }

  /** The depth reset while the camera is outside in front of a shop. */
  private frontMask(camera: THREE.Camera, dt: number) {
    let any = false;
    const cx = camera.position.x, cz = camera.position.z;
    for (const s of this.sites) {
      if (!s.mask) continue;
      const [cu, cv] = this.local(s, cx, cz);
      const on = s.open || s.broken.length ? cv < -0.02 && cv > -45 && Math.abs(cu) < 45 && camera.position.y < s.room.y + 30 : false;
      s.mask.visible = on;
      s.built!.group.visible = on || cv > -0.02;
      any ||= on;
    }
    this.orderT -= dt;
    if (any && this.orderT <= 0) {
      this.orderT = 0.5;
      for (const o of this.d.scene.children) if ((o.userData as { buildings?: number }).buildings !== undefined) o.renderOrder = -10;
    }
  }

  private inShop(dt: number, pv: Float32Array) {
    const { play } = this.d;
    const px = pv[0], pz = pv[2], yaw = pv[3];
    const inside = this.at(px, pz, 0.05);
    if (inside && inside !== this.inside) {
      this.stats.entered++;
      if (!inside.open && !inside.trespass) {
        inside.trespass = true;
        play.report(1, '무단 침입');
        this.d.toast(`${inside.name} · 문 닫은 가게에 들어왔습니다 (무단 침입)`, 2600);
      }
    }
    this.inside = inside;
    // shut: said at the door
    for (const s of this.sites) {
      s.closedT -= dt;
      if (!s.built || s.open) continue;
      const [u, v] = this.local(s, px, pz);
      if (v < 0 && v > -1.6 && Math.abs(u - s.room.du) < s.room.door && s.closedT <= 0) {
        s.closedT = 20;
        const w = this.d.clock().today === 'weekend' ? s.week.we : s.week.wd;
        const hrs = w.length ? w.map(([o, c]) => `${fmt(o)}–${fmt(c)}`).join(', ') : '오늘 휴무';
        this.d.toast(`${s.name} · 영업 종료 (영업시간 ${hrs})`, 2600);
      }
    }
    // violence near: the staff duck
    if (play.stars > this.stars) for (const s of this.sites) for (const c of s.staff) if (!c.gone && !c.robbed && Math.hypot(s.room.x - px, s.room.z - pz) < 25) this.release(c);
    this.stars = play.stars;
    this.forceAim = Math.max(0, this.forceAim - dt);
    for (const s of this.sites) {
      if (!s.built) continue;
      s.greetT -= dt;
      if (inside === s && s.greetT <= 0 && s.open && s.staff.some((c) => !c.gone)) {
        s.greetT = 30;
        const c = s.staff.find((q) => !q.gone)!;
        c.bowT = 1.6;
        this.d.toast(`${KIND_NAME[s.kind]} · "${pick(HELLO[s.kind])}"`, 2000);
      }
      for (const c of s.staff) {
        if (c.gone) continue;
        const w = c.w;
        const dx = px - w.x, dz = pz - w.z, dist = Math.hypot(dx, dz);
        const toClerk = Math.atan2(-dx, -dz);
        const aimed = inside === s && dist < 9 && (this.forceAim > 0 || (this.d.aiming() && Math.abs(wrap(yaw - toClerk)) < 0.45));
        if (aimed && !c.robbed) {
          if (c.robT === 0) this.d.toast(`직원: ${pick(['사, 살려 주세요! 다 드릴게요!', '자, 잠깐만요! 쏘지 마세요!', '드릴게요, 드릴게요…!'])}`, 2600);
          c.robT += dt;
          if (c.robT > 2.2) {
            c.robbed = true;
            const cash = Math.round((20000 + Math.random() * 100000) / 1000) * 1000;
            play.money += cash;
            this.stats.robbed++;
            this.d.sound('cash', 0.7);
            this.d.toast(`계산대 현금 ${won(cash)}을 받았습니다`, 2800);
            play.report(2, '상점 강도');
            this.stars = play.stars;
          }
        } else if (!c.robbed) c.robT = Math.max(0, c.robT - dt * 0.5);
        if (c.robbed && !aimed) {
          c.robT += dt;
          if (c.robT > 3.4) this.release(c);
        }
        let want = w.yaw;
        if (c.robT > 0) {
          w.upper = { clip: 'guard', u: 0.5, w: Math.min(1, c.robT * 3) };
          want = toClerk + Math.PI;
        } else {
          w.upper = undefined;
          if (c.bowT > 0) {
            c.bowT -= dt;
            w.act = { clip: 'bow', u: 1 - Math.max(0, c.bowT) / 1.6, w: 1, once: true };
            if (c.bowT <= 0) w.act = undefined;
            want = toClerk + Math.PI;
          } else if (inside === s && dist < 5) want = toClerk + Math.PI;
        }
        w.yaw += Math.max(-3 * dt, Math.min(3 * dt, wrap(want - w.yaw)));
      }
    }
    // at a counter
    let at: Site | null = null;
    for (const s of this.sites) {
      const c = s.built?.counter;
      if (!c || !s.open) continue;
      if (Math.hypot(c.x - px, c.z - pz) < 1.3) at = s;
    }
    if (at && at !== this.atCounter && !this.seat) this.d.toast(`${at.name} · E: ${MENU[at.kind].length ? '주문하기' : '둘러보기'}`, 2200);
    if (!at && this.atCounter) this.d.shopping.closeAt();
    this.atCounter = at;
    // sitting: moving gets him up
    if (this.seat) {
      const q = this.seat.seat;
      if (Math.hypot(px - q.x, pz - q.z) > 0.3) this.stand();
    } else if (inside) {
      this.seatHintT -= dt;
      if (this.seatHintT <= 0 && this.freeSeat(inside, px, pz) >= 0 && !at) {
        this.seatHintT = 12;
        this.d.toast('빈자리 앞에서 E: 앉기', 1600);
      }
    }
  }

  private brokenPanes(dt: number, px: number, pz: number) {
    this.paneT -= dt;
    if (this.paneT > 0) return;
    this.paneT = 0.4;
    const near = this.sites.filter((s) => s.built && Math.hypot(s.room.x - px, s.room.z - pz) < 30);
    if (!near.length) return;
    for (const p of this.d.panes()) {
      if (!p.broken) continue;
      for (const s of near) {
        const [u, v] = this.local(s, p.x, p.z);
        const R = s.room;
        if (Math.abs(v) > 0.6 || Math.abs(u) > R.hw + 0.6 || p.y - R.y > 3.2) continue;
        const u0 = Math.max(-R.hw + 0.08, u - p.hw), u1 = Math.min(R.hw - 0.08, u + p.hw);
        if (u1 - u0 < 0.3 || s.broken.some(([a, b]) => a <= u0 + 0.05 && b >= u1 - 0.05)) continue;
        s.broken.push([u0, u1]);
        for (const m of s.built!.glass) m.visible = false;
        this.stats.brokenIn++;
        for (const c of s.staff) if (!c.gone) this.release(c);
      }
    }
  }

  private freeSeat(s: Site, px: number, pz: number) {
    const I = s.built;
    if (!I) return -1;
    let best = -1, bd = 0.85;
    I.seats.forEach((q, k) => {
      if (s.taken.has(k)) return;
      const d = Math.min(Math.hypot(q.sx - px, q.sz - pz), Math.hypot(q.x - px, q.z - pz) + 0.1);
      if (d < bd) (bd = d), (best = k);
    });
    return best;
  }

  // ------------------------------------------------------------------ E
  /** E on foot: sit / stand, or a shop's counter. False when nothing of this is here. */
  interact(px: number, pz: number): boolean {
    if (this.seat) {
      this.stand();
      return true;
    }
    const s = this.atCounter;
    if (s) return this.counter(s);
    const inside = this.at(px, pz, 0.05);
    if (inside) {
      const k = this.freeSeat(inside, px, pz);
      if (k >= 0) {
        this.sit(inside, k);
        return true;
      }
    }
    return false;
  }

  private counter(s: Site): boolean {
    const c = s.staff.find((q) => !q.gone && !q.robbed);
    if (!c) {
      this.d.toast(`${s.name} · 계산대에 아무도 없습니다`, 2000);
      return true;
    }
    const goods = MENU[s.kind];
    if (!goods.length) {
      this.d.toast(`직원: "${pick(['천천히 둘러보세요~', '입어 보셔도 돼요~', '사이즈 말씀하시면 찾아 드릴게요.'])}"`, 2200);
      // the clothes shop's rails: the station shops' clothes table
      this.d.shopping.openAt(s.name, 'fashion', KIND_NAME[s.kind], () => this.thank(s, c));
      return true;
    }
    this.d.shopping.openAt(s.name, s.kind, `${KIND_NAME[s.kind]}`, () => this.thank(s, c), () => (c.gone || c.robbed ? '계산대에 아무도 없습니다' : ''), {
      goods,
      hello: pick(HELLO[s.kind]),
      served: (id) => {
        if (id === 'parachute' || ['americano', 'icedcoffee', 'croissant', 'gimbap', 'eomuk', 'water', 'cider', 'cancoffee', 'chocobar', 'handcream', 'longpad', 'track', 'cap', 'sneakers'].includes(id) || s.kind === 'pharmacy') return null;
        this.stats.served++;
        const line = SERVED_LINE[id];
        if (line) return line;
        return s.kind === 'cafe' || s.kind === 'pub' ? '자리에서 마셨습니다 · 체력이 조금 올랐습니다' : '자리에서 먹었습니다 · 체력이 올랐습니다';
      },
    });
    return true;
  }

  private thank(s: Site, c: Clerk) {
    c.bowT = 1.6;
    this.d.toast(`직원: "${pick(['감사합니다~', '맛있게 드세요!', '감사합니다, 또 오세요~', '네, 감사합니다!'])}"`, 1800);
    void s;
  }

  private sit(s: Site, k: number) {
    const q = s.built!.seats[k];
    // (on the chair itself: its front is under the table)
    this.d.game.place_player(q.x, q.z, q.yaw, 0);
    this.seat = { s, k, seat: q };
    this.stats.sat++;
    const say: Partial<Record<NonNullable<Seat['use']>, string>> = {
      pc: '자리에 앉았습니다 · 모니터 속 게임이 돌아갑니다 (움직이면 일어남)',
      room: '노래방 소파에 앉았습니다 · 반주가 흘러나옵니다 (움직이면 일어남)',
      salon: '미용 의자에 앉았습니다 · 계산대에서 커트를 주문하세요 (움직이면 일어남)',
      wash: '샴푸 의자에 앉았습니다 (움직이면 일어남)',
    };
    this.d.toast(say[q.use as NonNullable<Seat['use']>] ?? '앉았습니다 · 움직이면 일어납니다', 1800);
  }

  stand() {
    this.seat = null;
  }

  /** The player's seated pose (hip and heading), or null. */
  seatPose() {
    const q = this.seat?.seat;
    if (!q) return null;
    return { x: q.x, y: this.seat!.s.room.y + q.hip, z: q.z, yaw: q.yaw };
  }

  /** The customers seated in the shops near (riders' buffer, render/traffic.ts layout). */
  riders(out: Float32Array, n: number, px: number, pz: number) {
    const cap = out.length / 6;
    for (const s of this.sites) {
      if (!s.built || !s.taken.size || Math.abs(s.room.x - px) > 40 || Math.abs(s.room.z - pz) > 40) continue;
      for (const [k, pose] of s.taken) {
        if (n >= cap) return n;
        const q = s.built.seats[k];
        out.set([q.x, s.room.y + q.hip, q.z, q.yaw, ((s.room.seed + k * 131) % 997) / 997, pose], n * 6);
        n++;
      }
    }
    return n;
  }

  walkers(px: number, pz: number): Walker[] {
    const out: Walker[] = [];
    for (const s of this.sites) {
      if (!s.built || Math.abs(s.room.x - px) > 50 || Math.abs(s.room.z - pz) > 50) continue;
      for (const c of s.staff) if (!c.gone) out.push(c.w);
      for (const w of s.browse) out.push(w);
    }
    return out;
  }

  /** The camera kept in the room while the player is in it (returns target-camera distance). */
  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3) {
    const s = this.at(target.x, target.z, -0.1);
    if (!s) return Infinity;
    const R = s.room, m = 0.22;
    let k = 1;
    const [tu, tv] = this.local(s, target.x, target.z);
    const [cu, cv] = this.local(s, cam.x, cam.z);
    const du = cu - tu, dv = cv - tv, dy = cam.y - target.y;
    const lim = (a: number, d: number, lo: number, hi: number) => {
      if (d > 1e-6 && a + d * k > hi) k = Math.max(0, (hi - a) / d);
      if (d < -1e-6 && a + d * k < lo) k = Math.max(0, (lo - a) / d);
    };
    lim(tu, du, -R.hw + m, R.hw - m);
    lim(tv, dv, m, R.d - m);
    lim(target.y, dy, -10, R.y + R.H - 0.2);
    if (k < 1) cam.set(target.x + (cam.x - target.x) * k, target.y + dy * k, target.z + (cam.z - target.z) * k);
    return Math.hypot(cam.x - target.x, cam.y - target.y, cam.z - target.z);
  }

  // ------------------------------------------------------------------ debug
  list(px: number, pz: number, r = 120) {
    return this.sites
      .map((s, k) => ({ k, kind: s.kind, name: s.name, open: s.open, built: !!s.built, w: +(2 * s.room.hw).toFixed(1), d: +s.room.d.toFixed(1), seats: s.built?.seats.length ?? null, tris: s.built?.tris ?? null, dist: Math.round(Math.hypot(s.room.x - px, s.room.z - pz)) }))
      .filter((q) => q.dist < r)
      .sort((a, b) => a.dist - b.dist);
  }

  /** Debug: plan every sign now (how many shops of each trade could be walked into). */
  planAll() {
    const L = this.d.list;
    const kinds: Record<string, number> = {};
    let fit = 0, tried = 0;
    for (let i = 0; i < L.length; i++) {
      if (this.seen.has(i)) continue;
      this.seen.add(i);
      tried++;
      const s = this.plan(i);
      if (!s) {
        this.stats.unfit++;
        continue;
      }
      s.open = this.openNow(s);
      this.sites.push(s);
      this.stats.planned++;
    }
    for (const s of this.sites) {
      kinds[s.kind] = (kinds[s.kind] ?? 0) + 1;
      fit++;
    }
    return { signs: L.length, tried, sites: fit, kinds };
  }

  /** Debug: into shop k (built at once), standing inside the door facing in. */
  enter(k: number) {
    const s = this.sites[k];
    if (!s) return null;
    if (!s.built) this.build(s);
    const [x, z] = this.world(s, s.room.du, 1.0);
    this.d.game.place_player(x, z, Math.atan2(s.room.nx, s.room.nz), 0);
    return { k, kind: s.kind, name: s.name, open: s.open, x: +x.toFixed(2), z: +z.toFixed(2), door: this.world(s, s.room.du, -1.4).map((v) => +v.toFixed(2)), counter: s.built?.counter ? [+s.built.counter.x.toFixed(2), +s.built.counter.z.toFixed(2)] : null, seats: s.built!.seats.length, taken: s.taken.size };
  }

  /** Debug: the nearest shop of a trade. */
  find(kind: Kind, px: number, pz: number) {
    let best = -1, bd = Infinity;
    this.sites.forEach((s, k) => {
      const d = Math.hypot(s.room.x - px, s.room.z - pz);
      if (s.kind === kind && d < bd) (bd = d), (best = k);
    });
    return best;
  }

  rob() {
    this.forceAim = 3;
    return true;
  }

  state() {
    return { inside: this.inside?.name ?? null, kind: this.inside?.kind ?? null, open: this.inside?.open ?? null, counter: this.atCounter?.name ?? null, seat: this.seat ? { k: this.seat.k, use: this.seat.seat.use ?? null } : null, ...this.stats };
  }
}

const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
