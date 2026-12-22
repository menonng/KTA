// The street convenience stores one walks into (play/stores.ts runs them): each GG24 / CUZ /
// SIX-TEN fascia sign on a ground floor gets the station's walk-in store (render/stationshops.ts,
// render/cvsstore.ts: the same counter, cigarette wall, coolers, gondola and hot-water corner)
// laid inside its building's outline behind the sign, with a real doorway in the building's wall
// (the core's wall gaps) and the inside seen through the glass front.
//
// Seeing in: the building's wall is drawn over the shop front, so while the camera is outside a
// quad over the glazed front resets the depth there (no colour; the black market's doorway does
// the same, render/blackmarket.ts) and the store is drawn after it. The building chunks are drawn
// first (renderOrder -10), the mask next (MASK_ORDER), the store (ROOM_ORDER), and everything else
// after (0), so the people, cars and furniture in front of the glass still hide it.
//
// Built only near the player (one store at a time, a few seconds apart) and dropped when far.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { buildShops, type Shop, type ShopClerk, type ShopPoint } from './stationshops';
import { cvsDoor, cvsKiosk } from './cvsstore';
import { brushedTex } from './entrance';
import { objTex, TEX } from './objtex';
import { polySurface, type Surface } from '../play/climb';

/** Draw order of a shop front's depth reset and of the room behind it: after the buildings (-10),
 * before the rest of the street. Set on the meshes, never on a THREE.Group: a group's own order
 * sorts it against every other group first, and the room would be drawn over the car in front. */
export const MASK_ORDER = -9, ROOM_ORDER = -8;

export interface StreetCvs { x: number; z: number; yaw: number; w: number; seed: number; name?: string }

/** Clear height inside (kta_core::subway::H_SHOP, the station bays'). */
const H = 2.6;
const PLAN_R = 70;
const BUILD_R = 38;
const DROP_R = 75;
const MAX_BUILT = 3;

export interface StoreSite {
  /** Index in the sign list. */
  i: number;
  name: string;
  shop: Shop;
  /** Front middle on the wall line, inward normal (+v), along the front (+u). */
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
  tx: number;
  tz: number;
  hw: number;
  d: number;
  du: number;
  door: number;
  group: THREE.Group | null;
  mask: THREE.Mesh | null;
  glass: THREE.Mesh[];
  solids: Surface[];
  /** The glazed front's solids (taken away where the glass is broken). */
  front: Surface[];
  point: ShopPoint | null;
  clerk: ShopClerk | null;
  /** Open spans of the front (u0, u1): the door, and broken panes. */
  open: [number, number][];
  /** The front glass was broken in. */
  broken: boolean;
}

const inPoly = (pts: Float32Array, x: number, z: number) => {
  let inside = false;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = pts[i * 2], zi = pts[i * 2 + 1], xj = pts[j * 2], zj = pts[j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi || 1e-9) + xi) inside = !inside;
  }
  return inside;
};

/** The depth reset over the glass (see the header): writes the far plane, no colour. */
function maskMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: '#include <kta_warp_vertex>\nvoid main() { gl_Position = projectionMatrix * ktaMV(position); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }',
    depthFunc: THREE.AlwaysDepth,
    depthWrite: true,
    colorWrite: false,
  });
}

export class Storefronts {
  readonly sites: StoreSite[] = [];
  /** Signs looked at already (planned or found unfit). */
  private seen = new Set<number>();
  private M: { steel: THREE.Material; dark: THREE.Material; glass: THREE.MeshStandardMaterial; mask: THREE.ShaderMaterial } | null = null;
  private buildT = 0;
  private gapT = 0;
  private orderT = 0;
  private masked = false;
  private planAt = [Infinity, Infinity];
  stats = { planned: 0, unfit: 0, built: 0, dropped: 0, buildMs: 0 };

  constructor(
    private scene: THREE.Scene,
    private game: Game,
    private list: readonly StreetCvs[],
    /** Where the doorways go (play/gaps.ts); without it straight to the core. */
    private send?: (g: number[]) => void,
  ) {}

  /** (x, z) in a site's frame: u along the front, v inwards from the wall line. */
  local(s: StoreSite, x: number, z: number): [number, number] {
    const dx = x - s.x, dz = z - s.z;
    return [dx * s.tx + dz * s.tz, dx * s.nx + dz * s.nz];
  }

  world(s: StoreSite, u: number, v: number): [number, number] {
    return [s.x + s.tx * u + s.nx * v, s.z + s.tz * u + s.nz * v];
  }

  /** Inside the store's room (margin m in from its walls). */
  inside(s: StoreSite, x: number, z: number, m = 0) {
    const [u, v] = this.local(s, x, z);
    return Math.abs(u) < s.hw - m && v > m && v < s.d - m;
  }

  /** The built store the point is in (or null). */
  at(x: number, z: number, m = 0) {
    for (const s of this.sites) if (s.group && this.inside(s, x, z, m)) return s;
    return null;
  }

  // ------------------------------------------------------------------ planning
  /**
   * Where the store goes behind sign i: the building wall nearest the sign (facing the way the
   * sign does), the room as wide as the sign plus a little and as deep as the building allows
   * (walk-in stores only: 4.8 m by 3.6 m at least).
   */
  private plan(i: number): StoreSite | null {
    const c = this.list[i];
    const onx = Math.sin(c.yaw), onz = Math.cos(c.yaw);
    const a = this.game.surfaces_near(c.x, c.z, 14, 400);
    let best: { pts: Float32Array; k: number; dist: number; top: number } | null = null;
    for (let o = 0; o < a.length; ) {
      const kind = a[o], top = a[o + 2], n = a[o + 3];
      const pts = a.slice(o + 4, o + 4 + n * 2);
      o += 4 + n * 2;
      if (kind !== 0 || top < 3.2) continue;
      for (let k = 0; k < n; k++) {
        const ax = pts[k * 2], az = pts[k * 2 + 1], bx = pts[((k + 1) % n) * 2], bz = pts[((k + 1) % n) * 2 + 1];
        const ex = bx - ax, ez = bz - az, len = Math.hypot(ex, ez);
        if (len < 4.9) continue;
        // the edge must face the way the sign does
        const px = ez / len, pz = -ex / len;
        if (Math.abs(px * onx + pz * onz) < 0.85) continue;
        const t = Math.max(0, Math.min(1, ((c.x - ax) * ex + (c.z - az) * ez) / (len * len)));
        const dist = Math.hypot(ax + ex * t - c.x, az + ez * t - c.z);
        if (dist < 2.2 && (!best || dist < best.dist)) best = { pts, k, dist, top };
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
    // +u to the left of someone facing in (the station bays' frame)
    const tx = nz, tz = -nx;
    let hw = Math.min((c.w + 0.8) / 2, 4.3, (len - 0.5) / 2);
    if (2 * hw < 4.8) return null;
    const ce = Math.max(hw + 0.25, Math.min(len - hw - 0.25, along));
    const ox = ax + ex * ce, oz = az + ez * ce;
    // how deep the building lets the room go
    let d = 0;
    for (let v = 0.4; v <= 8.6; v += 0.3) {
      let ok = true;
      for (const u of [-hw + 0.1, 0, hw - 0.1]) if (!inPoly(pts, ox + tx * u + nx * v, oz + tz * u + nz * v)) ok = false;
      if (!ok) break;
      d = v;
    }
    d = Math.min(7.2, d - 0.3);
    if (d < 3.6 || cvsKiosk(2 * hw, d)) return null;
    // nothing else of the core's in the room (another building's wall, a prop box)
    const y = this.game.ground_y(ox + nx * 1, oz + nz * 1);
    for (const [u, v] of [[0, d / 2], [-hw + 0.6, d - 0.6], [hw - 0.6, d - 0.6], [-hw + 0.6, 0.8], [hw - 0.6, 0.8]]) {
      const qx = ox + tx * u + nx * v, qz = oz + tz * u + nz * v;
      const r = this.game.resolve_circle(qx, qz, 0.3);
      if (Math.hypot(r[0] - qx, r[1] - qz) > 0.01) return null;
    }
    hw = Math.round(hw * 20) / 20;
    const door = Math.min(1.7, 2 * hw * 0.36);
    const du = cvsDoor(hw, door);
    const name = (c.name ?? 'GG24').trim() || 'GG24';
    const shop: Shop = { hall: i, trade: 'cvs', name, sub: '', x: ox, z: oz, y: y + 0.03, nx, nz, yaw: Math.atan2(nx, nz), w: 2 * hw, d, clear: H + 0.12, street: true };
    return { i, name, shop, x: ox, z: oz, y: y + 0.03, nx, nz, tx, tz, hw, d, du, door, group: null, mask: null, glass: [], solids: [], front: [], point: null, clerk: null, open: [[du - door / 2, du + door / 2]], broken: false };
  }

  // ------------------------------------------------------------------ building
  private mats() {
    if (this.M) return this.M;
    const glass = new THREE.MeshStandardMaterial({ color: 0xb4cbc8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false });
    this.M = {
      steel: new THREE.MeshStandardMaterial({ map: brushedTex(), roughness: 0.3, metalness: 0.85 }),
      dark: objTex(new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.6 }), { layer: TEX.PAINT, scale: 2, amount: 0.8 }),
      glass,
      mask: maskMaterial(),
    };
    return this.M;
  }

  private build(s: StoreSite) {
    const t0 = performance.now();
    const M = this.mats();
    const solids: Surface[] = [];
    const front: Surface[] = [];
    const ground = s.y - 0.03;
    const box = (u: number, v: number, hu: number, hv: number, top: number, out: Surface[]) => {
      const pts = new Float32Array(8);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], k) => {
        const [x, z] = this.world(s, u + a * hu, v + b * hv);
        pts[k * 2] = x;
        pts[k * 2 + 1] = z;
      });
      // low fittings (the counter, the window ledge, the ice-cream chest) can be got up onto
      out.push(polySurface('prop', pts, top, { solid: top, tag: -2, stand: top < 1.15 }));
    };
    const set = buildShops([s.shop], {
      steel: M.steel,
      dark: M.dark,
      glass: M.glass,
      solid: (_f, _level, lu, lv, hu, hv, top) => box(lu, lv, hu, hv, top - ground, Math.abs(lv - 0.02) < 0.01 && hv < 0.08 ? front : solids),
    });
    // the back wall (the bays stand against the hall's wall, which is the core's there)
    box(0, s.d + 0.05, s.hw + 0.1, 0.1, H, solids);
    const g = new THREE.Group();
    g.name = 'street store';
    for (const m of set.meshes.get(s.i) ?? []) {
      m.castShadow = false;
      m.receiveShadow = false;
      g.add(m);
      if (m.material === M.glass) s.glass.push(m);
    }
    // the building is drawn first, the reset next, the store after (see the header)
    for (const m of g.children) m.renderOrder = ROOM_ORDER;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2 * s.hw, H), M.mask);
    const [mx, mz] = this.world(s, 0, -0.012);
    q.position.set(mx, s.y + H / 2 - 0.03, mz);
    q.rotation.y = s.shop.yaw + Math.PI;
    q.renderOrder = MASK_ORDER;
    q.visible = false;
    q.frustumCulled = false;
    this.scene.add(q);
    this.scene.add(g);
    s.group = g;
    s.mask = q;
    s.solids = solids;
    s.front = front;
    s.point = set.points[0] ?? null;
    s.clerk = set.clerks[0] ?? null;
    this.stats.built++;
    this.stats.buildMs = Math.round(performance.now() - t0);
  }

  /** Build store s now (debug: walked into from afar). */
  ensure(s: StoreSite) {
    if (s.group) return;
    this.build(s);
    this.gapT = 99;
  }

  private drop(s: StoreSite) {
    if (s.group) {
      this.scene.remove(s.group);
      s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    }
    if (s.mask) {
      this.scene.remove(s.mask);
      s.mask.geometry.dispose();
    }
    s.group = null;
    s.mask = null;
    s.glass = [];
    s.solids = [];
    s.front = [];
    s.point = null;
    s.clerk = null;
    this.stats.dropped++;
  }

  /** The front's glass broken over (u0, u1): open there, and its glass gone. */
  breakFront(s: StoreSite, u0: number, u1: number) {
    u0 = Math.max(-s.hw + 0.08, u0);
    u1 = Math.min(s.hw - 0.08, u1);
    if (u1 - u0 < 0.3) return false;
    if (s.open.some(([a, b]) => a <= u0 + 0.05 && b >= u1 - 0.05)) return false;
    s.open.push([u0, u1]);
    s.broken = true;
    for (const m of s.glass) m.visible = false;
    s.front = s.front.filter((f) => {
      const [fu] = this.local(s, (f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2);
      const half = Math.hypot(f.x1 - f.x0, f.z1 - f.z0) / 2;
      return fu + half < u0 || fu - half > u1;
    });
    this.gapT = 99;
    return true;
  }

  /** Solids near (x, z): the room's walls and fittings (play/climb.ts pushes the player out of them). */
  solidsNear(x: number, z: number): Surface[] {
    const out: Surface[] = [];
    for (const s of this.sites) {
      if (!s.group || Math.abs(s.x - x) > 16 || Math.abs(s.z - z) > 16) continue;
      for (const f of s.solids) out.push(f);
      for (const f of s.front) out.push(f);
    }
    return out;
  }

  // ------------------------------------------------------------------ each frame
  update(dt: number, px: number, pz: number, camera: THREE.Camera) {
    if (Math.hypot(px - this.planAt[0], pz - this.planAt[1]) > 15) {
      this.planAt = [px, pz];
      for (let i = 0; i < this.list.length; i++) {
        const c = this.list[i];
        if (this.seen.has(i) || Math.abs(c.x - px) > PLAN_R || Math.abs(c.z - pz) > PLAN_R) continue;
        this.seen.add(i);
        const s = this.plan(i);
        if (s) {
          this.sites.push(s);
          this.stats.planned++;
        } else this.stats.unfit++;
      }
    }
    // build the nearest unbuilt one in reach now and then; drop far ones
    this.buildT -= dt;
    let built = 0;
    let want: StoreSite | null = null, wd = BUILD_R;
    for (const s of this.sites) {
      const dist = Math.hypot(s.x - px, s.z - pz);
      if (s.group && dist > DROP_R) this.drop(s);
      if (s.group) built++;
      else if (dist < wd) (want = s), (wd = dist);
    }
    if (want && this.buildT <= 0 && built < MAX_BUILT) {
      this.build(want);
      this.buildT = 0.6;
      this.gapT = 99;
    }
    // the doorways (and broken fronts) in the core's walls, sent again now and then: the
    // collision grid is rebuilt by other things (kit density, added obstacles) without them
    this.gapT += dt;
    if (this.gapT > 1) {
      this.gapT = 0;
      const g: number[] = [];
      for (const s of this.sites) {
        if (!s.group) continue;
        for (const [u0, u1] of s.open) g.push(...this.world(s, u0, 0), ...this.world(s, u1, 0), s.y + H - 0.25);
      }
      if (this.send) this.send(g);
      else this.game.set_wall_gaps(new Float32Array(g));
    }
    // the depth reset while the camera is outside in front of a store, near enough to see in
    let any = false;
    const cx = camera.position.x, cz = camera.position.z;
    for (const s of this.sites) {
      if (!s.mask) continue;
      const [cu, cv] = this.local(s, cx, cz);
      const on = cv < -0.02 && cv > -45 && Math.abs(cu) < 45 && camera.position.y < s.y + 30;
      s.mask.visible = on;
      any ||= on;
    }
    // the building chunks drawn first (only the chunks streamed in since are set each time)
    this.orderT -= dt;
    if (any && (!this.masked || this.orderT <= 0)) {
      this.orderT = 0.5;
      for (const o of this.scene.children) if ((o.userData as { buildings?: number }).buildings !== undefined) o.renderOrder = -10;
    }
    this.masked = any;
  }

  /**
   * The camera kept in the room while the player is in it (its walls are not the core's).
   * Returns the distance from the target to the camera.
   */
  cameraClamp(cam: THREE.Vector3, target: THREE.Vector3) {
    const s = this.at(target.x, target.z, -0.1);
    if (!s) return Infinity;
    const m = 0.22;
    let k = 1;
    const [tu, tv] = this.local(s, target.x, target.z);
    const [cu, cv] = this.local(s, cam.x, cam.z);
    const du = cu - tu, dv = cv - tv, dy = cam.y - target.y;
    const lim = (a: number, d: number, lo: number, hi: number) => {
      if (d > 1e-6 && a + d * k > hi) k = Math.max(0, (hi - a) / d);
      if (d < -1e-6 && a + d * k < lo) k = Math.max(0, (lo - a) / d);
    };
    lim(tu, du, -s.hw + m, s.hw - m);
    // out of the room only through the open front (the camera may look in from the pavement)
    if (!s.open.some(([a, b]) => tu + du * k > a + 0.2 && tu + du * k < b - 0.2)) lim(tv, dv, m, s.d - m);
    else lim(tv, dv, -30, s.d - m);
    lim(target.y, dy, -10, s.y + H - 0.2);
    if (k < 1) cam.set(target.x + (cam.x - target.x) * k, target.y + dy * k, target.z + (cam.z - target.z) * k);
    return Math.hypot(cam.x - target.x, cam.y - target.y, cam.z - target.z);
  }

  /** Debug: the stores planned near (x, z). */
  near(x: number, z: number, r = 120) {
    return this.sites
      .map((s, k) => ({ k, name: s.name, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: +s.y.toFixed(2), nx: +s.nx.toFixed(3), nz: +s.nz.toFixed(3), w: +(2 * s.hw).toFixed(2), d: +s.d.toFixed(2), du: +s.du.toFixed(2), door: +s.door.toFixed(2), built: !!s.group, broken: s.broken, dist: Math.round(Math.hypot(s.x - x, s.z - z)) }))
      .filter((q) => q.dist < r)
      .sort((a, b) => a.dist - b.dist);
  }
}
