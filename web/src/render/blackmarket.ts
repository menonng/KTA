// Underground black markets (one per 동): a rusted steel door in a back alley leads down a
// stair to a damp basement where a dealer behind a caged counter sells guns, ammunition, body
// armour and C4. Nothing like it exists in Korea; it is the game's Ammu-Nation, made musty and
// unpleasant: stained concrete, rusted sheet metal, flickering fluorescent tubes, a bare bulb.
//
// Every door leads to the same basement, built far outside the map (9 km east and south of the
// origin) so it never meets the city's collision grid: the player is teleported there through a
// short fade, kept inside the room by `clamp`, and returned to the door they came in by.
// Sites are chosen once, deterministically, from the building footprints: a wall 4-16 m long
// facing a narrow gap (an alley 3-10 m wide), away from the roads but reachable on foot.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Lane } from './traffic';
import type { Walker } from './humans';
import { DONGS } from '../sim/dongs';
import { bmMaterial, canvasTexture } from './bmtex';
import { weaponModel } from './handgun';

export interface MarketSite {
  dong: string;
  /** Door centre at the wall, ground height, and the wall's outward normal. */
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
}

/** Where the basement is (world), and its size (local: x -6..6, z -4.5..4.5, 3.6 m high). */
const RX = 9000, RZ = 9000;
const HW = 6, HD = 4.5, HH = 3.6;
const BODY = 0.35;
/** Solid boxes inside (local x0, z0, x1, z1): stair, desk, crates, barrels. The counter line is x = 2.25. */
const SOLID: [number, number, number, number][] = [
  [-6, 0.4, -4.7, 4.5],
  [-6, -4.5, -4.75, -2.9],
  [-3.4, -4.5, -1.0, -3.45],
  [-0.2, -4.5, 1.25, -3.3],
];
const COUNTER_X = 2.25;
const EXIT = { x: -5.3, z: -0.15 };
const SHOP = { x: 1.75, z: 0 };

// ------------------------------------------------------------------ sites

function inPoly(x: number, z: number, b: Float32Array, i0: number, n: number) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = b[i0 + i * 2], zi = b[i0 + i * 2 + 1], xj = b[i0 + j * 2], zj = b[i0 + j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** One door per 동 (near the first centroid listed for it), the same in every game. */
export function findSites(game: Game, buildings: Float32Array, lanes: Lane[], avoid: { x: number; z: number }[]): MarketSite[] {
  // Lane points every ~4 m in a 16 m hash, for the distance to the nearest road.
  const CELL = 16;
  const hash = new Map<number, number[]>();
  const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
  for (const L of lanes) {
    const p = L.pts;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const x0 = p[k], z0 = p[k + 1], x1 = p[k + 2], z1 = p[k + 3];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4));
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
        const kk = key(Math.floor(x / CELL), Math.floor(z / CELL));
        let a = hash.get(kk);
        if (!a) hash.set(kk, (a = []));
        a.push(x, z);
      }
    }
  }
  const laneDist = (x: number, z: number) => {
    let best = 99;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let dz = -3; dz <= 3; dz++)
      for (let dx = -3; dx <= 3; dx++) {
        const a = hash.get(key(cx + dx, cz + dz));
        if (a) for (let i = 0; i < a.length; i += 2) best = Math.min(best, Math.hypot(a[i] - x, a[i + 1] - z));
      }
    return best;
  };
  const free = (x: number, z: number, r: number) => {
    const p = game.resolve_circle(x, z, r);
    return Math.abs(p[0] - x) + Math.abs(p[1] - z) < 1e-3;
  };
  const sites: MarketSite[] = [];
  const seen = new Set<string>();
  // Footprint centroids once, by 240 m cell (every 동 looks only at the cells round its centre;
  // footprints are still taken in list order, so the same door wins as with a walk over all).
  const R = 240;
  const foot: { i0: number; n: number; bx: number; bz: number }[] = [];
  const byCell = new Map<number, number[]>();
  for (let i = 0; i < buildings.length; ) {
    const n = buildings[i++];
    const i0 = i;
    i += n * 2;
    if (n < 3) continue;
    let bx = 0, bz = 0;
    for (let k = 0; k < n; k++) (bx += buildings[i0 + k * 2]), (bz += buildings[i0 + k * 2 + 1]);
    bx /= n;
    bz /= n;
    const kk = key(Math.floor(bx / R), Math.floor(bz / R));
    let a = byCell.get(kk);
    if (!a) byCell.set(kk, (a = []));
    a.push(foot.length);
    foot.push({ i0, n, bx, bz });
  }
  for (const [dong, cx, cz] of DONGS) {
    if (seen.has(dong)) continue;
    seen.add(dong);
    let best: MarketSite | null = null, bestS = -Infinity;
    const near: number[] = [];
    const gx = Math.floor(cx / R), gz = Math.floor(cz / R);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) near.push(...(byCell.get(key(gx + dx, gz + dz)) ?? []));
    near.sort((a, b) => a - b);
    for (const f of near) {
      const { i0, n, bx, bz } = foot[f];
      const dc = Math.hypot(bx - cx, bz - cz);
      if (dc > R) continue;
      for (let k = 0; k < n; k++) {
        const ax = buildings[i0 + k * 2], az = buildings[i0 + k * 2 + 1];
        const k2 = (k + 1) % n;
        const ex = buildings[i0 + k2 * 2] - ax, ez = buildings[i0 + k2 * 2 + 1] - az;
        const len = Math.hypot(ex, ez);
        if (len < 4 || len > 16) continue;
        const mx = ax + ex / 2, mz = az + ez / 2;
        let nx = ez / len, nz = -ex / len;
        if (inPoly(mx + nx * 0.6, mz + nz * 0.6, buildings, i0, n)) (nx = -nx), (nz = -nz);
        const qx = mx + nx * 1.0, qz = mz + nz * 1.0;
        if (!free(qx, qz, 0.45) || !free(mx + nx * 2.2, mz + nz * 2.2, 0.7)) continue;
        if (avoid.some((a) => Math.hypot(a.x - qx, a.z - qz) < 40)) continue;
        const gy = game.ground_y(qx, qz);
        if (gy < -0.5 || Math.abs(gy - game.ground_y(mx + nx * 2.5, mz + nz * 2.5)) > 0.25) continue;
        const ld = laneDist(qx, qz);
        if (ld < 7 || ld > 45) continue;
        // The wall itself (collision), right behind the door point.
        const back = game.camera_clear(qx, gy + 1.2, qz, qx - nx * 1.8, gy + 1.2, qz - nz * 1.8) * 1.8;
        if (back > 1.4) continue;
        const width = game.camera_clear(qx, gy + 1.5, qz, qx + nx * 14, gy + 1.5, qz + nz * 14) * 14 + 1;
        let s = -Math.abs(width - 5.5) - Math.abs(ld - 15) * 0.12 - dc * 0.008 + (len > 6 ? 0.5 : 0);
        if (width > 11) s -= 4;
        if (s > bestS) {
          bestS = s;
          best = { dong, x: qx - nx * (back - 0.02), z: qz - nz * (back - 0.02), y: gy, nx, nz };
        }
      }
    }
    if (best) sites.push(best);
  }
  return sites;
}

// ------------------------------------------------------------------ meshes

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material, g?: THREE.Object3D) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
  me.position.set(x, y, z);
  me.castShadow = me.receiveShadow = true;
  g?.add(me);
  return me;
};
const cylX = (r: number, l: number, x: number, y: number, z: number, m: THREE.Material, g: THREE.Object3D, axis: 'x' | 'z' | 'y' = 'x') => {
  const geo = new THREE.CylinderGeometry(r, r, l, 12);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  if (axis === 'z') geo.rotateX(Math.PI / 2);
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  me.castShadow = me.receiveShadow = true;
  g.add(me);
  return me;
};

/** A handwritten note on paper (taped up crooked). */
function noteTex(lines: string[], ink = '#1d1b18', paper = '#d9d2bd') {
  return canvasTexture(256, 192, (g) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, 256, 192);
    // Damp stains and creases.
    for (let i = 0; i < 6; i++) {
      const r = g.createRadialGradient(Math.random() * 256, Math.random() * 192, 4, Math.random() * 256, Math.random() * 192, 60 + Math.random() * 60);
      r.addColorStop(0, 'rgba(120,96,40,0.18)');
      r.addColorStop(1, 'rgba(120,96,40,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 256, 192);
    }
    g.fillStyle = ink;
    g.font = 'bold 40px "Nanum Pen Script", "Pretendard", sans-serif';
    g.textAlign = 'center';
    lines.forEach((t, i) => {
      g.save();
      g.translate(128, 70 + i * 52 - (lines.length - 1) * 18);
      g.rotate((Math.random() - 0.5) * 0.06);
      g.fillText(t, 0, 0);
      g.restore();
    });
    g.fillStyle = 'rgba(230,226,200,0.55)';
    g.fillRect(100, 0, 56, 14);
  });
}

/** The alley door: rusted steel in a plate frame, a stencilled warning, a caged bulb, a step. */
function doorMesh(mats: Record<string, THREE.Material>) {
  const g = new THREE.Group();
  box(1.3, 2.4, 0.1, 0, 1.2, 0.05, mats.frame, g);
  box(1.04, 2.14, 0.06, 0, 1.1, 0.11, mats.door, g);
  // Lever handle and a padlock hasp.
  box(0.14, 0.025, 0.03, -0.38, 1.05, 0.16, mats.frame, g);
  box(0.05, 0.08, 0.03, -0.43, 1.2, 0.15, mats.frame, g);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), mats.sign);
  sign.position.set(0.05, 1.55, 0.145);
  g.add(sign);
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), mats.note);
  note.position.set(-0.2, 1.22, 0.146);
  note.rotation.z = 0.08;
  g.add(note);
  // Caged bulb over the door.
  box(0.18, 0.04, 0.14, 0, 2.55, 0.12, mats.frame, g);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.bulb);
  bulb.position.set(0, 2.49, 0.15);
  g.add(bulb);
  for (const a of [0, 1, 2, 3]) {
    const bar = box(0.006, 0.1, 0.006, Math.cos(a * 1.57) * 0.06, 2.48, 0.15 + Math.sin(a * 1.57) * 0.06, mats.frame, g);
    bar.castShadow = false;
  }
  box(1.5, 0.14, 0.7, 0, 0.07, 0.35, mats.step, g);
  return g;
}

export class BlackMarket {
  readonly sites: MarketSite[];
  /** The site the player came in by (null: outside). */
  inside: MarketSite | null = null;
  /** Fading in or out: seconds into it (controls are locked). */
  private trans: { t: number; dir: 'in' | 'out'; site: MarketSite; done: boolean } | null = null;
  readonly room = new THREE.Group();
  private doors: THREE.Group[] = [];
  private fy = 0;
  private tubes: { light: THREE.PointLight; mesh: THREE.Mesh; base: number; flick: boolean; t: number; on: boolean }[] = [];
  private bulb!: THREE.PointLight;
  private tv!: { tex: THREE.CanvasTexture; g: CanvasRenderingContext2D; t: number };
  private dealer: Walker;
  private fade: HTMLDivElement;
  private help: HTMLDivElement;
  private helpText = '';
  private greeted = 0;
  /** The player is at the counter (the shop panel may open). */
  near: 'door' | 'exit' | 'shop' | null = null;
  /** Called when a fade has finished the teleport: 'in' or 'out'. */
  onMove: ((dir: 'in' | 'out', x: number, z: number, yaw: number) => void) | null = null;

  constructor(private scene: THREE.Scene, private game: Game, sites: MarketSite[]) {
    this.sites = sites;
    const sign = canvasTexture(256, 128, (g) => {
      g.fillStyle = '#7d2a22';
      g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#e7dfcc';
      g.font = 'bold 34px Pretendard, sans-serif';
      g.textAlign = 'center';
      g.fillText('관계자 외', 128, 52);
      g.fillText('출입금지', 128, 96);
      // Weathered: rust bleeding through, scratches.
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(${60 + Math.random() * 60},${30 + Math.random() * 20},10,${Math.random() * 0.35})`;
        g.fillRect(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 2);
      }
    });
    const doorMats: Record<string, THREE.Material> = {
      frame: bmMaterial('metal_plate', 1, 1, 0x4a4743, { metalness: 0.6 }),
      door: bmMaterial('green_metal_rust', 1, 2, 0x8a9184, { metalness: 0.4 }),
      sign: new THREE.MeshStandardMaterial({ map: sign, roughness: 0.8 }),
      note: new THREE.MeshStandardMaterial({ map: noteTex(['노크 세 번']), roughness: 0.9 }),
      bulb: new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffa54d, emissiveIntensity: 4 }),
      step: bmMaterial('damaged_concrete_floor', 1, 0.5, 0x8c8a84),
    };
    for (const s of sites) {
      const d = doorMesh(doorMats);
      d.position.set(s.x, s.y, s.z);
      d.rotation.y = Math.atan2(s.nx, s.nz);
      d.visible = false;
      scene.add(d);
      this.doors.push(d);
    }
    this.fy = game.ground_y(RX, RZ);
    this.room.position.set(RX, this.fy, RZ);
    this.room.visible = false;
    scene.add(this.room);
    this.build();
    this.dealer = { x: RX + 3.5, y: this.fy, z: RZ, yaw: -Math.PI / 2, v: 0, u: 0, seed: 90417, scale: 1.04, civ: true };
    const hud = document.getElementById('hud') ?? document.body;
    this.fade = document.createElement('div');
    this.fade.className = 'bm-fade';
    document.body.appendChild(this.fade);
    this.help = document.createElement('div');
    this.help.className = 'bm-help';
    hud.appendChild(this.help);
  }

  /** Controls locked (fading). */
  get busy() {
    return this.trans !== null;
  }

  private build() {
    const g = this.room;
    const wall = bmMaterial('concrete_wall_006', 12 / 2.6, HH / 2.6, 0x9a978c);
    const wallS = bmMaterial('concrete_wall_006', 9 / 2.6, HH / 2.6, 0x8f8d83);
    const floor = bmMaterial('damaged_concrete_floor', 12 / 3, 9 / 3, 0x7d7a70);
    const ceil = bmMaterial('concrete_wall_006', 4, 3, 0x5b5953);
    const sheet = bmMaterial('corrugated_iron_02', 4, 0.6, 0x9a8e7c, { metalness: 0.45 });
    const panel = bmMaterial('green_metal_rust', 2, 0.7, 0x7d8a6f, { metalness: 0.35 });
    const rust = bmMaterial('green_metal_rust', 1, 1, 0x8a6a4c, { metalness: 0.5 });
    const plate = bmMaterial('metal_plate', 1, 1, 0x6c6a66, { metalness: 0.65 });
    const plank = bmMaterial('old_planks_02', 1, 1, 0x9a8a72);
    // Chain-link: a diamond wire mesh (cut out by an alpha map) coloured with the rusty grate photo.
    const link = canvasTexture(64, 64, (q) => {
      q.fillStyle = '#000';
      q.fillRect(0, 0, 64, 64);
      q.strokeStyle = '#fff';
      q.lineWidth = 3.2;
      q.beginPath();
      q.moveTo(0, 32);
      q.lineTo(32, 0);
      q.lineTo(64, 32);
      q.lineTo(32, 64);
      q.closePath();
      q.stroke();
    });
    link.colorSpace = THREE.NoColorSpace;
    link.wrapS = link.wrapT = THREE.RepeatWrapping;
    link.repeat.set(1 / 0.07, 1 / 0.07);
    const grate = bmMaterial('metal_grate_rusty', 3, 3, 0x9a8c7a, { alphaMap: link, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.6 });
    // Each cage panel sets its own repeat (5 cm diamonds whatever its size).
    const linkFor = (w: number, h: number) => {
      const m = grate.clone();
      const a = link.clone();
      a.repeat.set(w / 0.07, h / 0.07);
      a.needsUpdate = true;
      m.alphaMap = a;
      return m;
    };
    const grateBoard = bmMaterial('metal_grate_rusty', 3, 1.2, 0x8b8070, { metalness: 0.4 });
    const conc = bmMaterial('concrete_wall_006', 0.5, 0.5, 0x8a877e);
    const add = (m: THREE.Mesh) => ((m.receiveShadow = true), g.add(m), m);

    // Shell: floor, ceiling, four walls (facing in).
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx: number, ry: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z);
      p.rotation.set(rx, ry, 0, 'YXZ');
      return add(p);
    };
    plane(12, 9, floor, 0, 0, 0, -Math.PI / 2, 0);
    plane(12, 9, ceil, 0, HH, 0, Math.PI / 2, 0);
    plane(12, HH, wall, 0, HH / 2, -HD, 0, 0);
    plane(12, HH, wall, 0, HH / 2, HD, 0, Math.PI);
    plane(9, HH, wallS, -HW, HH / 2, 0, 0, Math.PI / 2);
    plane(9, HH, wallS, HW, HH / 2, 0, 0, -Math.PI / 2);
    // Rusted sheet wainscot on the long walls, sickly green panels on the stair wall.
    plane(11.8, 1.3, sheet, 0, 0.65, -HD + 0.03, 0, 0);
    plane(8.4, 1.3, sheet, -1.6, 0.65, HD - 0.03, 0, Math.PI);
    plane(4.9, 1.2, panel, -HW + 0.03, 0.6, -2.0, 0, Math.PI / 2);
    // Water stain streaks and a dark puddle under a dripping pipe.
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshStandardMaterial({ color: 0x1b1c18, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.4, depthWrite: false }));
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(1.3, 0.8, 1);
    puddle.position.set(-1.2, 0.006, 1.6);
    g.add(puddle);

    // Stair down from the street door: landing at 1.5 m, nine steps towards -z, pipe rail.
    const steps = 9, run = (3.0 - 0.4) / steps;
    for (let k = 0; k < steps; k++) {
      const top = ((k + 1) * 1.5) / (steps + 1);
      box(1.3, top, run, -5.35, top / 2, 0.4 + run * (k + 0.5), conc, g);
      box(1.3, 0.02, 0.05, -5.35, top + 0.01, 0.4 + run * k + 0.025, plate, g);
    }
    box(1.3, 1.5, 1.5, -5.35, 0.75, 3.75, conc, g);
    box(0.95, 2.0, 0.06, -HW + 0.04, 2.5, 3.75, rust, g).rotation.y = Math.PI / 2;
    box(1.1, 2.15, 0.04, -HW + 0.01, 2.55, 3.75, plate, g).rotation.y = Math.PI / 2;
    const railM = rust;
    cylX(0.025, Math.hypot(2.6, 1.5), -4.72, 1.65, 1.7, railM, g, 'z').rotation.x = Math.atan2(1.5, 2.6);
    cylX(0.025, 1.5, -4.72, 2.4, 3.75, railM, g, 'z');
    for (const z of [0.45, 1.7, 3.0, 4.45]) cylX(0.022, 0.95, -4.72, (z < 3 ? 0.15 + ((z - 0.4) / 2.6) * 1.5 : 1.5) + 0.47, z, railM, g, 'y');

    // Counter with a chain-link cage up to the ceiling; a serving hatch in the middle.
    box(0.65, 1.05, 5.4, COUNTER_X + 0.35, 0.525, -0.5, plank, g);
    box(0.75, 0.04, 5.5, COUNTER_X + 0.35, 1.07, -0.5, plate, g);
    const cage = (z0: number, z1: number, y0: number, y1: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), linkFor(z1 - z0, y1 - y0));
      p.position.set(COUNTER_X + 0.35, (y0 + y1) / 2, (z0 + z1) / 2);
      p.rotation.y = Math.PI / 2;
      g.add(p);
    };
    cage(-4.5, -0.55, 1.09, HH);
    cage(0.55, 4.5, 1.09, HH);
    cage(-0.55, 0.55, 1.55, HH);
    box(0.06, 0.06, 1.2, COUNTER_X + 0.35, 1.55, 0, plate, g);
    for (const z of [-4.45, -2.4, -0.55, 0.55, 2.2, 4.45]) box(0.05, HH - 1.09, 0.05, COUNTER_X + 0.35, (HH + 1.09) / 2, z, plate, g);
    // Gate beyond the counter (z 2.2..4.5) down to the floor.
    cage(2.2, 4.5, 0, 1.09);

    // Back wall: a grating board with the guns, shelves of ammunition and C4.
    box(0.04, 1.4, 4.2, HW - 0.04, 1.85, 0, grateBoard, g);
    const guns: [Parameters<typeof weaponModel>[0], number, number][] = [
      ['rifle', 2.3, -1.2],
      ['shotgun', 1.85, -1.1],
      ['smg', 1.45, -1.5],
      ['pistol', 1.45, -0.55],
      ['pistol', 2.3, 0.75],
      ['smg', 1.85, 0.9],
    ];
    for (const [w, y, z] of guns) {
      const m = weaponModel(w)!;
      m.scale.setScalar(1.35);
      m.position.set(HW - 0.1, y, z);
      g.add(m);
    }
    const shelfAt = (y: number) => box(0.4, 0.04, 1.6, HW - 0.22, y, 1.4 + 0.3, plank, g);
    shelfAt(1.15);
    shelfAt(1.65);
    const ammoTex = canvasTexture(128, 64, (q) => {
      q.fillStyle = '#6b5a3a';
      q.fillRect(0, 0, 128, 64);
      q.fillStyle = '#1c1a14';
      q.font = 'bold 20px Pretendard, sans-serif';
      q.fillText('실탄 50', 18, 40);
      q.fillStyle = 'rgba(0,0,0,0.25)';
      q.fillRect(0, 50, 128, 14);
    });
    const ammo = new THREE.MeshStandardMaterial({ map: ammoTex, roughness: 0.9 });
    for (let i = 0; i < 6; i++) box(0.12, 0.09, 0.2, HW - 0.24, 1.215, 1.0 + i * 0.24, ammo, g).rotation.y = (Math.random() - 0.5) * 0.2;
    const c4 = weaponModel('c4')!;
    for (let i = 0; i < 4; i++) {
      const b = c4.clone();
      b.scale.setScalar(1.3);
      b.position.set(HW - 0.24, 1.7 + (i % 2) * 0.045, 1.35 + Math.floor(i / 2) * 0.2);
      b.rotation.y = Math.PI / 2;
      g.add(b);
    }

    // Junk: crates, rusted drums, a steel desk with a dead-channel television and notes.
    const crate = (x: number, y: number, z: number, s: number, r: number) => (box(s, s, s, x, y + s / 2, z, plank, g).rotation.y = r);
    crate(-2.9, 0, -3.95, 0.9, 0.05);
    crate(-1.9, 0, -4.0, 0.8, -0.1);
    crate(-2.5, 0.9, -3.98, 0.7, 0.2);
    crate(-1.5, 0, -3.95, 0.5, 0.3);
    for (const [x, z] of [[0.2, -3.9], [0.85, -3.75]]) cylX(0.3, 0.88, x, 0.44, z, rust, g, 'y');
    box(1.2, 0.05, 1.5, -5.35, 0.76, -3.7, plate, g);
    for (const [x, z] of [[-5.85, -4.35], [-4.85, -4.35], [-5.85, -3.05], [-4.85, -3.05]]) box(0.05, 0.74, 0.05, x, 0.37, z, plate, g);
    box(0.45, 0.38, 0.42, -5.45, 0.97, -4.0, new THREE.MeshStandardMaterial({ color: 0x2a2a28, roughness: 0.6 }), g);
    const tvC = document.createElement('canvas');
    tvC.width = 64;
    tvC.height = 48;
    const tvTex = new THREE.CanvasTexture(tvC);
    tvTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.25), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.9 }));
    screen.position.set(-5.45 + 0.226, 0.99, -4.0);
    screen.rotation.y = Math.PI / 2;
    g.add(screen);
    this.tv = { tex: tvTex, g: tvC.getContext('2d')!, t: 0 };
    const note = (lines: string[], x: number, y: number, z: number, ry: number, w = 0.42) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.75), new THREE.MeshStandardMaterial({ map: noteTex(lines), roughness: 0.95 }));
      m.position.set(x, y, z);
      m.rotation.set(0, ry, (Math.random() - 0.5) * 0.12);
      g.add(m);
    };
    note(['외상 사절'], COUNTER_X - 0.01, 0.75, -1.4, -Math.PI / 2);
    note(['시험 사격', '금지'], HW - 0.07, 2.75, 1.5, -Math.PI / 2, 0.5);
    note(['물건 보고', '바로 계산'], 0.5, 2.0, -HD + 0.04, 0);
    note(['짭새 오면', '뒷문'], -3.6, 1.9, HD - 0.04, Math.PI, 0.38);

    // Pipes and a duct along the ceiling; one drips over the puddle.
    cylX(0.07, 12, 0, HH - 0.25, -3.9, rust, g);
    cylX(0.045, 12, 0, HH - 0.18, -3.55, plate, g);
    cylX(0.06, 9, -1.2, HH - 0.3, 0, rust, g, 'z');
    box(12, 0.35, 0.5, 0, HH - 0.2, 3.4, plate, g);

    // Lights: two fluorescent battens (one flickering) and a bare bulb over the hatch.
    const tube = (x: number, z: number, base: number, flick: boolean) => {
      box(1.3, 0.06, 0.16, x, HH - 0.05, z, plate, g);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.2, 8).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xdfe8c4, emissiveIntensity: 2.2 }));
      mesh.position.set(x, HH - 0.11, z);
      g.add(mesh);
      const light = new THREE.PointLight(0xc8d4a2, base, 11, 1.7);
      light.position.set(x, HH - 0.25, z);
      g.add(light);
      this.tubes.push({ light, mesh, base, flick, t: 0, on: true });
    };
    tube(-2.4, 0.6, 9, true);
    tube(0.6, -2.4, 7, false);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4), plate);
    cord.position.set(1.7, HH - 0.45, 0);
    g.add(cord);
    const bulbM = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffb066, emissiveIntensity: 6 }));
    bulbM.position.set(1.7, HH - 0.95, 0);
    g.add(bulbM);
    this.bulb = new THREE.PointLight(0xff9c55, 7, 7, 1.8);
    this.bulb.position.set(1.7, HH - 1.05, 0);
    this.bulb.castShadow = true;
    this.bulb.shadow.mapSize.set(512, 512);
    this.bulb.shadow.bias = -0.002;
    g.add(this.bulb);
  }

  /** People to draw: the dealer, while the player is inside. */
  walkers(): Walker[] {
    return this.inside ? [this.dealer] : [];
  }

  /** Room bounds in world space, for the camera (inset a little from the walls). */
  cameraClamp(p: THREE.Vector3, target: THREE.Vector3) {
    if (!this.inside) return;
    // Pull the camera in along its line to the target until it is inside the walls.
    const lo = [RX - HW + 0.25, this.fy + 0.3, RZ - HD + 0.25], hi = [RX + HW - 0.25, this.fy + HH - 0.3, RZ + HD - 0.25];
    const a = [target.x, target.y, target.z], b = [p.x, p.y, p.z];
    let t = 1;
    for (let i = 0; i < 3; i++) {
      const d = b[i] - a[i];
      if (b[i] > hi[i] && d > 1e-6) t = Math.min(t, (hi[i] - a[i]) / d);
      if (b[i] < lo[i] && d < -1e-6) t = Math.min(t, (lo[i] - a[i]) / d);
    }
    t = Math.max(0, t);
    p.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  }

  /** Keep the player inside the room and off the furniture. Returns the corrected x, z (or null). */
  clamp(x: number, z: number): [number, number] | null {
    if (!this.inside) return null;
    let lx = x - RX, lz = z - RZ;
    const ox = lx, oz = lz;
    lx = Math.min(COUNTER_X - BODY, Math.max(-HW + BODY, lx));
    lz = Math.min(HD - BODY, Math.max(-HD + BODY, lz));
    for (const [x0, z0, x1, z1] of SOLID) {
      const a = x0 - BODY, b = z0 - BODY, c = x1 + BODY, d = z1 + BODY;
      if (lx <= a || lx >= c || lz <= b || lz >= d) continue;
      // Out along the shallowest side.
      const pen = [lx - a, c - lx, lz - b, d - lz];
      const k = pen.indexOf(Math.min(...pen));
      if (k === 0) lx = a;
      else if (k === 1) lx = c;
      else if (k === 2) lz = b;
      else lz = d;
    }
    return lx !== ox || lz !== oz ? [RX + lx, RZ + lz] : null;
  }

  /** E pressed on foot. Returns what happened ('shop' asks main to open the shop panel). */
  key(stars: number): 'enter' | 'exit' | 'shop' | 'refused' | null {
    if (this.trans) return null;
    if (this.near === 'shop') return 'shop';
    if (this.near === 'exit' && this.inside) {
      this.trans = { t: 0, dir: 'out', site: this.inside, done: false };
      return 'exit';
    }
    if (this.near === 'door' && !this.inside) {
      if (stars > 0) return 'refused';
      const s = this.nearest;
      if (!s) return null;
      this.trans = { t: 0, dir: 'in', site: s, done: false };
      return 'enter';
    }
    return null;
  }
  private nearest: MarketSite | null = null;
  /** Doors the player knows of (told by a tip-off, or found by walking up to one): on the map. */
  readonly known = new Set<MarketSite>();
  onKnown: (() => void) | null = null;

  learn(s: MarketSite) {
    if (this.known.has(s)) return false;
    this.known.add(s);
    this.onKnown?.();
    return true;
  }

  /** A tip-off: the `n` nearest doors to (x, z) not yet known. Returns their 동 names. */
  reveal(x: number, z: number, n: number) {
    const left = this.sites.filter((s) => !this.known.has(s)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    return left.slice(0, n).map((s) => (this.learn(s), s.dong));
  }

  /** The door within `r` metres of (x, z), if any (a fence takes cars at the door). */
  siteNear(x: number, z: number, r: number) {
    const s = this.sites.find((q) => Math.hypot(q.x - x, q.z - z) < r) ?? null;
    if (s) this.learn(s);
    return s;
  }

  /** Debug / tests: go straight in through the site of `dong` (or the first). */
  debugEnter(dong?: string) {
    const s = this.sites.find((q) => q.dong === dong) ?? this.sites[0];
    if (s) this.trans = { t: 0.35, dir: 'in', site: s, done: false };
  }

  update(dt: number, px: number, pz: number, now: number) {
    // Doors: drawn only near the player.
    for (let i = 0; i < this.sites.length; i++) {
      const s = this.sites[i];
      this.doors[i].visible = !this.inside && Math.abs(s.x - px) < 140 && Math.abs(s.z - pz) < 140;
    }
    // Fade: 0.35 s to black, move, 0.45 s back.
    if (this.trans) {
      const tr = this.trans;
      tr.t += dt;
      if (!tr.done && tr.t >= 0.35) {
        tr.done = true;
        if (tr.dir === 'in') {
          this.inside = tr.site;
          this.room.visible = true;
          this.onMove?.('in', RX - 4.3, RZ - 0.6, Math.PI / 2);
          this.greeted = now;
        } else {
          const s = tr.site;
          this.inside = null;
          this.room.visible = false;
          this.onMove?.('out', s.x + s.nx * 1.1, s.z + s.nz * 1.1, Math.atan2(s.nx, s.nz));
        }
      }
      const k = tr.t < 0.35 ? tr.t / 0.35 : Math.max(0, 1 - (tr.t - 0.35) / 0.45);
      this.fade.style.opacity = String(k);
      if (tr.t > 0.8) {
        this.trans = null;
        this.fade.style.opacity = '0';
      }
    }
    // What E would do here.
    this.near = null;
    this.nearest = null;
    if (this.inside) {
      const lx = px - RX, lz = pz - RZ;
      // Walking onto the foot of the stair takes the player up and out (no key needed).
      if (!this.trans && lx < -4.55 && lz > 0.0) this.trans = { t: 0, dir: 'out', site: this.inside, done: false };
      if (Math.hypot(lx - EXIT.x, lz - EXIT.z) < 1.3) this.near = 'exit';
      else if (Math.hypot(lx - SHOP.x, lz - SHOP.z) < 1.5) this.near = 'shop';
      // The dealer keeps an eye on the customer.
      const want = Math.atan2(px - this.dealer.x, pz - this.dealer.z);
      let e = want - this.dealer.yaw;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      this.dealer.yaw += Math.max(-1, Math.min(1, e)) * Math.min(1, dt * 2);
      this.animate(dt, now);
    } else {
      for (const s of this.sites) {
        const fx = s.x + s.nx * 0.8, fz = s.z + s.nz * 0.8;
        if (Math.abs(fx - px) < 2 && Math.abs(fz - pz) < 2 && Math.hypot(fx - px, fz - pz) < 1.4) {
          this.near = 'door';
          this.nearest = s;
          this.learn(s);
        }
      }
    }
    const help = this.near === 'door' ? '<kbd>E</kbd> 철문 두드리기' : this.near === 'exit' ? '<kbd>E</kbd> 계단으로 나가기' : this.near === 'shop' ? '<kbd>E</kbd> 물건 보기' : '';
    if (help !== this.helpText) {
      this.helpText = help;
      this.help.innerHTML = help;
      this.help.classList.toggle('on', !!help);
    }
  }

  private animate(dt: number, now: number) {
    // The bad tube: mostly on, with bursts of stuttering and a dead second now and then.
    for (const t of this.tubes) {
      if (!t.flick) continue;
      t.t -= dt;
      if (t.t <= 0) {
        const r = Math.random();
        t.on = !t.on || r < 0.2;
        t.t = t.on ? (r < 0.3 ? 0.04 + Math.random() * 0.08 : 0.6 + Math.random() * 3.5) : r < 0.1 ? 0.8 : 0.03 + Math.random() * 0.1;
      }
      const k = t.on ? 1 : 0.06;
      t.light.intensity = t.base * k;
      (t.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 * k;
    }
    // The bulb sways a touch on its cord.
    this.bulb.intensity = 7 * (0.93 + 0.07 * Math.sin(now * 0.0021) * Math.sin(now * 0.0057));
    // Dead channel on the television.
    this.tv.t -= dt;
    if (this.tv.t <= 0) {
      this.tv.t = 0.06;
      const g = this.tv.g, img = g.createImageData(64, 48);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 200;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      this.tv.tex.needsUpdate = true;
    }
  }

  /** Seconds since the player came in (for the greeting). */
  sinceEntered(now: number) {
    return (now - this.greeted) / 1000;
  }
}
