// 어울마당로 between 홍익로 and 와우산로21길, what its photographs show and no rule of the city makes:
// the gabled house at its head, the silver ducts up the ends of the narrow row, the concrete poles
// with their cross-arms and the black cables over the street, the screens on the blue corner.
// And further south the arts centre at the crossing with 잔다리로: its web of white ribs (docs (127)).
// (The walls themselves are rows of data/seoul.facades.json, the awnings and goods the kit's.)
//
// Read off three photographs, looked at only (docs (122)): the street from its head southwards
// (2022), from its south end northwards (2023-06), the lane behind the row (winter 2023). The
// house, the poles' looks, the ducts and the blue corner are seen there; how many there are and
// where each pole stands beyond the first is an estimate. `?noredroad` leaves it all out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from '../wasm/kta_wasm.js';
import { BLD_HEAD } from './storey';
import { padGeometry, padOf, terrainT } from './terrain';

/** Do a part of the work, then let the frame go on. */
const step = async (f: () => void) => {
  f();
  await new Promise((r) => setTimeout(r));
};

type V2 = [number, number];
interface House { pts: number[]; shop: boolean[]; h: number; pad: number }

const HOUSE: V2 = [-267, 375];
const BLUE: V2 = [-287, 417];
/** The narrow row's buildings (map m). */
const ROW: V2[] = [[-276, 345], [-287, 367], [-297, 384], [-306, 404], [-313, 420], [-324, 448], [-333, 478], [-341, 495], [-345, 510], [-347, 527]];
/** The low shop at the south end the map gives no shop wall. */
const HATCHES: V2[] = [[-357, 558]];
/** The poles, north to south, along the east side; every other one carries transformers. */
const POLES: V2[] = [[-272, 389], [-290, 407], [-300, 447], [-313, 453], [-316, 487], [-325, 521], [-331, 546]];
/** The arts centre, 어울마당로 65. */
const ARTS: V2 = [-391, 700];
const UPY = new THREE.Vector3(0, 1, 0);

const hash = (a: number, b: number) => {
  let h = (Math.imul(Math.round(a * 4) | 0, 73856093) ^ Math.imul(Math.round(b * 4) | 0, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const inside = (x: number, z: number, p: number[]) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};

/** The one picture of it all, 1024 square: tile rectangles x, y, w, h. */
const R = {
  roof: [0, 0, 512, 256],
  duct: [0, 256, 256, 128],
  pole: [256, 256, 128, 256],
  cream: [0, 384, 256, 128],
  dark: [384, 256, 128, 128],
  screenA: [512, 0, 256, 512],
  screenB: [768, 0, 256, 512],
  steel: [384, 384, 128, 128],
  sweets: [0, 512, 512, 80],
  counter: [0, 592, 512, 176],
  stripes: [512, 512, 256, 128],
  white: [768, 512, 64, 64],
  rib: [832, 512, 192, 192],
} as const;
type Tile = keyof typeof R;
const SIZE = 1024;

async function paint() {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d')!;
  let s = 7;
  const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const tile = (t: Tile, f: (w: number, h: number) => void) => step(() => {
    const [x, y, w, h] = R[t];
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    f(w, h);
    g.restore();
  });
  const grime = (w: number, h: number, n: number, rgb: string, a: number) => {
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 26, q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, `rgba(${rgb},${a * rnd()})`);
      q.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = q;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  };
  await tile('roof', (w, h) => {
    // brown-red painted sheet, a standing seam every 32 px
    g.fillStyle = 'rgb(112,66,60)';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = 'rgba(40,20,18,0.55)';
      g.fillRect(x + 4, 0, 3, h);
      g.fillStyle = 'rgba(210,160,150,0.5)';
      g.fillRect(x, 0, 3, h);
    }
    grime(w, h, 60, '60,40,34', 0.35);
    grime(w, h, 30, '170,140,128', 0.25);
  });
  await tile('duct', (w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, 'rgb(176,180,182)');
    q.addColorStop(1, 'rgb(150,154,156)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(70,74,78,0.5)';
      g.fillRect(x, 0, 2, h);
      g.fillStyle = 'rgba(235,238,240,0.6)';
      g.fillRect(x + 2, 0, 2, h);
    }
    grime(w, h, 26, '90,72,52', 0.4);
  });
  await tile('pole', (w, h) => {
    g.fillStyle = 'rgb(150,148,142)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const v = 110 + rnd() * 80;
      g.fillStyle = `rgba(${v},${v},${v - 6},0.5)`;
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    grime(w, h, 24, '70,66,60', 0.4);
  });
  await tile('cream', (w, h) => {
    g.fillStyle = 'rgb(214,204,184)';
    g.fillRect(0, 0, w, h);
    grime(w, h, 40, '150,138,116', 0.35);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(120,108,90,${0.06 + rnd() * 0.12})`;
      g.fillRect(rnd() * w, 0, 1 + rnd() * 3, h * (0.3 + rnd() * 0.7));
    }
  });
  await tile('dark', (w, h) => {
    g.fillStyle = 'rgb(28,28,30)';
    g.fillRect(0, 0, w, h);
    grime(w, h, 20, '70,70,74', 0.3);
  });
  await tile('steel', (w, h) => {
    g.fillStyle = 'rgb(120,124,126)';
    g.fillRect(0, 0, w, h);
    grime(w, h, 24, '80,70,58', 0.4);
  });
  // the low shops at the south end: a yellow fascia, their hatch with its cases, a striped cloth
  await tile('sweets', (w, h) => {
    g.fillStyle = 'rgb(222,172,34)';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgb(52,34,24)';
    g.font = '800 44px Pretendard, sans-serif';
    g.textBaseline = 'middle';
    g.fillText('와플 · 아이스크림', 86, h / 2 + 2, w - 110);
    g.beginPath();
    g.arc(44, h / 2, 26, 0, 7);
    g.fillStyle = 'rgb(250,244,230)';
    g.fill();
    g.strokeStyle = 'rgb(52,34,24)';
    g.lineWidth = 4;
    g.stroke();
    grime(w, h, 12, '120,90,30', 0.2);
  });
  await tile('counter', (w, h) => {
    g.fillStyle = 'rgb(58,48,42)';
    g.fillRect(0, 0, w, h);
    const lamp = g.createLinearGradient(0, 0, 0, h);
    lamp.addColorStop(0, 'rgba(255,226,170,0.85)');
    lamp.addColorStop(0.6, 'rgba(255,214,150,0.18)');
    g.fillStyle = lamp;
    g.fillRect(0, 0, w, h);
    const hues = ['196,84,96', '232,190,96', '120,168,160', '240,222,200', '150,96,120', '214,140,80'];
    for (let r = 0; r < 3; r++)
      for (let x = 6; x < w - 20; ) {
        const q = 12 + rnd() * 16, t = 18 + rnd() * 20;
        g.fillStyle = `rgb(${hues[Math.floor(rnd() * hues.length)]})`;
        g.fillRect(x, 62 + r * 46 - t, q, t);
        x += q + 3;
      }
    g.fillStyle = 'rgb(226,220,208)';
    for (let r = 0; r < 3; r++) g.fillRect(0, 62 + r * 46, w, 5);
    for (let k = 0; k < 6; k++) {
      g.fillStyle = `rgb(${hues[k]})`;
      g.fillRect(10 + k * 84, 6, 74, 24);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(16 + k * 84, 12, 40, 4);
      g.fillRect(16 + k * 84, 20, 28, 4);
    }
  });
  await tile('stripes', (w, h) => {
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = (x / 32) & 1 ? 'rgb(236,230,216)' : 'rgb(176,58,62)';
      g.fillRect(x, 0, 32, h);
    }
    grime(w, h, 18, '80,64,50', 0.3);
  });
  await tile('white', (w, h) => {
    g.fillStyle = 'rgb(250,248,242)';
    g.fillRect(0, 0, w, h);
  });
  await tile('rib', (w, h) => {
    g.fillStyle = 'rgb(206,200,190)';
    g.fillRect(0, 0, w, h);
    grime(w, h, 40, '122,114,102', 0.3);
    grime(w, h, 20, '236,232,224', 0.4);
  });
  // two upright LED screens: slow colour fields and a word (made up, no brand)
  const screen = (t: Tile, a: string, b: string, d: string, word: string) =>
    tile(t, (w, h) => {
      const q = g.createLinearGradient(0, 0, w, h);
      q.addColorStop(0, a);
      q.addColorStop(0.55, b);
      q.addColorStop(1, d);
      g.fillStyle = q;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 5; i++) {
        g.strokeStyle = `rgba(255,255,255,${0.12 + 0.07 * i})`;
        g.lineWidth = 16 - i * 2;
        g.beginPath();
        for (let y = 0; y <= h; y += 8) g.lineTo(w * (0.22 + i * 0.13) + Math.sin(y * 0.016 + i) * 34, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.94)';
      g.font = '800 62px Pretendard, sans-serif';
      g.textAlign = 'center';
      g.fillText(word, w / 2, h * 0.86, w * 0.88);
      g.fillStyle = 'rgba(0,0,0,0.14)';
      for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 1);
    });
  await screen('screenA', 'rgb(40,66,140)', 'rgb(120,86,170)', 'rgb(214,120,150)', '홍대 라이브');
  await screen('screenB', 'rgb(196,84,70)', 'rgb(228,158,92)', 'rgb(70,120,140)', '오늘 공연');
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** Geometry with its uv put on a tile (`rep` metres of the tile's repeat are cut to one tile). */
function on(g: THREE.BufferGeometry, t: Tile): THREE.BufferGeometry {
  const q = g.index ? g.toNonIndexed() : g;
  const [x, y, w, h] = R[t], uv = q.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + 1 + uv.getX(i) * (w - 2)) / SIZE, 1 - (y + 1 + (1 - uv.getY(i)) * (h - 2)) / SIZE);
  return q;
}
const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z);
const rod = (r: number, a: THREE.Vector3, b: THREE.Vector3, seg = 8, r1 = r) => {
  const d = b.clone().sub(a), l = d.length();
  return new THREE.CylinderGeometry(r1, r, l, seg, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UPY, d.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class RedRoad {
  readonly group = new THREE.Group();
  readonly stats = { poles: 0, ducts: 0, cables: 0, tris: 0 };
  private solid: THREE.BufferGeometry[] = [];
  private lit: THREE.BufferGeometry[] = [];

  constructor(private game: Game, private night: { value: number }) {
    this.group.name = 'surface:redroad';
  }

  private house(p: V2): House | null {
    const cs = this.game.ground_cell_size(), cx = Math.floor(p[0] / cs), cz = Math.floor(p[1] / cs);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const d = this.game.facade_cell(cx + i, cz + j);
        for (let o = 0; o < d.length; ) {
          const n = d[o + 1], h = d[o + 2], pts: number[] = [], shop: boolean[] = [];
          o += BLD_HEAD;
          for (let k = 0; k < n; k++, o += 3) pts.push(d[o], d[o + 1]), shop.push(d[o + 2] === 1);
          if (inside(p[0], p[1], pts)) return { pts, shop, h, pad: padOf(pts) };
        }
      }
    return null;
  }

  /** `pad`: metres the whole piece stands over the datum (a building's own, or the land's at its
   * foot); null: it bends with the land. */
  private add(g: THREE.BufferGeometry, t: Tile, pad: number | null, lit = false) {
    const q = on(g, t);
    padGeometry(q, pad ?? 0, pad !== null);
    (lit ? this.lit : this.solid).push(q);
  }

  /** Build it all, a little at a time; then it stays. */
  async build(scene: THREE.Scene) {
    await step(() => this.gable());
    for (const b of ROW) await step(() => this.ducts(b));
    await step(() => this.screens());
    for (const p of HATCHES) await step(() => this.hatch(p));
    await step(() => this.ribs());
    await this.wires();
    const map = await paint();
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.12 });
    const glow = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.4 });
    for (const [list, m] of [[this.solid, mat], [this.lit, glow]] as const) {
      if (!list.length) continue;
      const g = mergeGeometries(list, false)!;
      list.forEach((q) => q.dispose());
      const mesh = new THREE.Mesh(g, m);
      mesh.castShadow = mesh.receiveShadow = m === mat;
      mesh.matrixAutoUpdate = false;
      if (m === glow) mesh.onBeforeRender = () => void (glow.emissiveIntensity = 0.5 + 0.4 * this.night.value);
      this.stats.tris += g.getAttribute('position').count / 3;
      this.group.add(mesh);
    }
    this.group.matrixAutoUpdate = false;
    scene.add(this.group);
  }

  /** The two-storey house with the brown-red pitched roof, its cream gable to the street. */
  private gable() {
    const b = this.house(HOUSE);
    if (!b) return;
    // the box round it along its longest wall; the ridge runs back from the street
    let best = 0, ax = 1, az = 0;
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) {
      const dx = b.pts[i] - b.pts[j], dz = b.pts[i + 1] - b.pts[j + 1], l = Math.hypot(dx, dz);
      if (l > best) (best = l), (ax = dx / l), (az = dz / l);
    }
    if (Math.abs(ax * 0.88 - az * 0.47) < Math.abs(-az * 0.88 - ax * 0.47)) [ax, az] = [-az, ax]; // (across the street: about (0.88, -0.47))
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
    for (let i = 0; i < b.pts.length; i += 2) {
      const u = b.pts[i] * ax + b.pts[i + 1] * az, v = -b.pts[i] * az + b.pts[i + 1] * ax;
      (u0 = Math.min(u0, u)), (u1 = Math.max(u1, u)), (v0 = Math.min(v0, v)), (v1 = Math.max(v1, v));
    }
    const at = (u: number, y: number, v: number) => V(u * ax - v * az, y, u * az + v * ax);
    const y0 = b.h + 0.02, half = (v1 - v0) / 2, vm = (v0 + v1) / 2, rise = Math.min(3, half * 0.52), over = 0.55;
    const quad = (p: THREE.Vector3[]) => {
      const g = new THREE.BufferGeometry().setFromPoints([p[0], p[1], p[2], p[0], p[2], p[3]]);
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      g.computeVertexNormals();
      return g;
    };
    const eave = y0 - (over * rise) / half;
    for (const s of [-1, 1]) {
      const e0 = at(u0 - over, eave, vm + s * (half + over)), e1 = at(u1 + over, eave, vm + s * (half + over));
      const r0 = at(u0 - over, y0 + rise, vm), r1 = at(u1 + over, y0 + rise, vm);
      const top = s > 0 ? [e0, e1, r1, r0] : [e1, e0, r0, r1];
      this.add(quad(top), 'roof', b.pad);
      this.add(quad(top.map((p) => p.clone().setY(p.y - 0.14)).reverse()), 'dark', b.pad);
      // the edge boards along the gables and the eaves
      for (const [p, q] of [[e0, r0], [e1, r1], [e0, e1]]) this.add(rod(0.09, p.clone().setY(p.y - 0.06), q.clone().setY(q.y - 0.06), 4), 'roof', b.pad);
    }
    for (const u of [u0, u1]) {
      const tri = [at(u, y0 - 0.3, vm - half), at(u, y0 - 0.3, vm + half), at(u, y0 + rise - 0.1, vm)];
      for (const o of [tri, [tri[1], tri[0], tri[2]]]) {
        const g = new THREE.BufferGeometry().setFromPoints(o);
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
        g.computeVertexNormals();
        this.add(g, 'cream', b.pad);
      }
    }
  }

  /** Kitchen ducts up the ends of a building's long walls: an elbow out of the wall, the pipe with
   * its bands, a bent cowl over the roof. */
  private ducts(p: V2) {
    const b = this.house(p);
    if (!b) return;
    let area = 0;
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) area += b.pts[j] * b.pts[i + 1] - b.pts[i] * b.pts[j + 1];
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) {
      const x0 = b.pts[j], z0 = b.pts[j + 1], dx = b.pts[i] - x0, dz = b.pts[i + 1] - z0, l = Math.hypot(dx, dz);
      if (l < 9) continue;
      const tx = dx / l, tz = dz / l, s = area > 0 ? 1 : -1, nx = tz * s, nz = -tx * s;
      for (const [u, k] of [[0.42, 0], [l - 0.42, 1], [l * 0.5, 2]] as const) {
        const q = hash(x0 + tx * u + k, z0 + tz * u);
        if (q > (k === 2 ? 0.3 : 0.72)) continue;
        const r = 0.15 + 0.09 * hash(z0 + u, x0), off = r + 0.09;
        const at = (y: number, o = off, a = 0) => V(x0 + tx * (u + a) + nx * o, y, z0 + tz * (u + a) + nz * o);
        if (this.game.contact_at(at(0).x + nx * 0.4, at(0).z + nz * 0.4, 0.2)[0] === 1) continue; // (a neighbour's wall)
        const foot = 3.25 + 0.6 * q, top = b.h + 0.7 + 0.8 * hash(u, z0);
        this.add(rod(r, at(foot, -0.1), at(foot), 12), 'duct', b.pad);
        this.add(rod(r, at(foot - r * 0.9), at(top), 14), 'duct', b.pad);
        this.add(rod(r, at(top - 0.02), at(top + 0.28, off, 0.34), 12), 'duct', b.pad);
        this.add(rod(r * 1.12, at(top + 0.2, off, 0.26), at(top + 0.24, off, 0.62), 12), 'duct', b.pad);
        for (let y = foot + 1.1; y < b.h; y += 2.2) this.add(rod(r * 1.08, at(y), at(y + 0.07), 14), 'steel', b.pad);
        this.stats.ducts++;
      }
    }
  }

  /** A hatch to the street on each blank wall that looks east onto it. */
  private hatch(p: V2) {
    const b = this.house(p);
    if (!b) return;
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) {
      const dx = b.pts[i] - b.pts[j], dz = b.pts[i + 1] - b.pts[j + 1], l = Math.hypot(dx, dz);
      if (l < 2.6 || b.shop[j / 2]) continue;
      const mx = (b.pts[i] + b.pts[j]) / 2, mz = (b.pts[i + 1] + b.pts[j + 1]) / 2;
      const s = inside(mx + (dz / l) * 0.2, mz - (dx / l) * 0.2, b.pts) ? -1 : 1, nx = (dz / l) * s, nz = (-dx / l) * s;
      if (nx < 0.75 || this.game.contact_at(mx + nx * 1.2, mz + nz * 1.2, 0.2)[0] === 1) continue;
      const yaw = Math.atan2(nx, nz), w = l - 0.3;
      // (what stands on the ground keeps to it: the building's own lift is the plinth's)
      const y0 = terrainT(mx + nx, mz + nz) + Math.max(0, this.game.ground_y(mx + nx, mz + nz)) - b.pad;
      const put = (g: THREE.BufferGeometry, t: Tile, y: number, out: number, lit = false) => this.add(g.rotateY(yaw).translate(mx + nx * out, y, mz + nz * out), t, b.pad, lit);
      put(new THREE.BoxGeometry(w, 0.95, 0.22), 'dark', y0 + 3.15, 0.11);
      put(new THREE.PlaneGeometry(w - 0.04, 0.9), 'sweets', y0 + 3.15, 0.23, true);
      put(new THREE.PlaneGeometry(w - 0.5, 1.45), 'counter', y0 + 1.85, 0.03, true);
      put(new THREE.BoxGeometry(w - 0.4, 1.05, 0.55), 'steel', y0 + 0.52, 0.3);
      put(new THREE.BoxGeometry(w, 0.03, 1.7).rotateX(0.24), 'stripes', y0 + 2.42, 0.9);
      put(new THREE.PlaneGeometry(w, 0.22), 'stripes', y0 + 2.11, 1.73);
    }
  }

  /** Two upright screens on the rounded end of the blue building. */
  private screens() {
    const b = this.house(BLUE);
    if (!b) return;
    // (on the stretch of the curve that faces up the street: the middle of the wall whose outward
    // side comes nearest to the way the photograph looks from)
    let best = -2, x = 0, z = 0, nx = 0, nz = 0;
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) {
      const dx = b.pts[i] - b.pts[j], dz = b.pts[i + 1] - b.pts[j + 1], l = Math.hypot(dx, dz);
      const mx = (b.pts[i] + b.pts[j]) / 2, mz = (b.pts[i + 1] + b.pts[j + 1]) / 2;
      if (l < 1.6 || mx > -291) continue;
      for (const s of [1, -1]) {
        const q = (dz / l) * s, r = (-dx / l) * s;
        if (!inside(mx + q * 0.3, mz + r * 0.3, b.pts) && q * -0.56 + r * -0.83 > best) (best = q * -0.56 + r * -0.83), (x = mx), (z = mz), (nx = q), (nz = r);
      }
    }
    if (best < 0.5) return;
    const yaw = Math.atan2(nx, nz);
    for (const [y, t] of [[8.6, 'screenA'], [13.4, 'screenB']] as const) {
      const g = new THREE.PlaneGeometry(2.1, 4.2).rotateY(yaw).translate(x + nx * 0.47, y, z + nz * 0.47);
      this.add(box(2.3, 4.4, 0.22, x + nx * 0.35, y, z + nz * 0.35, yaw), 'dark', b.pad);
      this.add(g, t, b.pad, true);
    }
  }

  /** The web of pale ribs before the arts centre's black glass: one slab from the ground to the
   * stepped top with three arches cut in its foot and pointed openings in slanting rows above. The
   * openings are laid out by rule (rows set half an opening off each other, leaning with the
   * height), not traced from the building. A line of light along the top. */
  private ribs() {
    const b = this.house(ARTS);
    if (!b) return;
    let W = 0, x = 0, z = 0;
    for (let i = 0, j = b.pts.length - 2; i < b.pts.length; j = i, i += 2) {
      const dx = b.pts[i] - b.pts[j], dz = b.pts[i + 1] - b.pts[j + 1], l = Math.hypot(dx, dz);
      const mx = (b.pts[i] + b.pts[j]) / 2;
      // (the wall to the street, east; its left end as one faces it is the southern one)
      if (Math.abs(dx) / l > 0.3 || mx < ARTS[0]) continue;
      if (l > W) (W = l), ([x, z] = b.pts[i + 1] > b.pts[j + 1] ? [b.pts[i], b.pts[i + 1]] : [b.pts[j], b.pts[j + 1]]);
    }
    if (W < 15) return;
    const top = (u: number) => (W - u < 4.5 ? 15.9 : W - u < 9 ? 19.9 : W - u < 13.5 ? 24.4 : b.h + 0.4);
    const out: V2[] = [[0, 0]];
    for (const [a, e, h] of [[0.6, 3.6, 3.2], [4.8, 13, 5.2], [14, W - 0.6, 3.6]])
      for (let k = 0; k <= 16; k++) out.push([a + ((e - a) * (1 - Math.cos((Math.PI * k) / 16))) / 2, k === 0 || k === 16 ? 0 : 0.5 + (h - 0.5) * Math.sin((Math.PI * k) / 16)]);
    out.push([W, 0], [W, top(W)], [W - 4.5, top(W)], [W - 4.5, top(W - 5)], [W - 9, top(W - 5)], [W - 9, top(W - 10)], [W - 13.5, top(W - 10)], [W - 13.5, top(0)], [0, top(0)]);
    const shape = new THREE.Shape(out.map(([u, y]) => new THREE.Vector2(u, y)));
    const keep = (p: V2[], f: (q: V2) => number) => {
      const o: V2[] = [];
      p.forEach((q, i) => {
        const r = p[(i + 1) % p.length], a = f(q), c = f(r);
        if (a >= 0) o.push(q);
        if (a >= 0 !== c >= 0) o.push([q[0] + ((r[0] - q[0]) * a) / (a - c), q[1] + ((r[1] - q[1]) * a) / (a - c)]);
      });
      return o;
    };
    const ROW_H = 4.7, COL = 4.6;
    for (let j = 0; j < 6; j++)
      for (let i = -3; i < 6; i++) {
        const s0 = (i + (j % 2) / 2) * COL + 1.4, y0 = 7.6 + j * ROW_H, q = 0.84 + 0.16 * hash(i + 9, j + 3), p: V2[] = [];
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2, v = Math.sin(a), y = y0 + v * ROW_H * 0.94 * q;
          p.push([s0 + Math.sign(Math.cos(a)) * (1 - v * v) * COL * 0.292 * q + 0.42 * (y - 5) + 0.9 * Math.sin(y * 0.24), y]);
        }
        let c = keep(keep(p, (t) => t[0] - 0.5), (t) => W - 0.5 - t[0]);
        if (c.length < 3) continue;
        const roof = Math.min(...c.map((t) => top(t[0]))) - 0.6;
        c = keep(keep(c, (t) => t[1] - 5.8), (t) => roof - t[1]);
        let area = 0;
        c.forEach((t, k) => (area += t[0] * c[(k + 1) % c.length][1] - c[(k + 1) % c.length][0] * t[1]));
        if (c.length < 3 || Math.abs(area) / 2 < 1.2) continue;
        // (the great arch reaches up to 5.2 m: nothing opens within 0.6 m of it)
        shape.holes.push(new THREE.Path(c.map((t) => new THREE.Vector2(t[0], t[1]))));
      }
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 1 });
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.min(1, Math.max(0, uv.getX(i) / 40)), Math.min(1, Math.max(0, uv.getY(i) / 40)));
    const yaw = Math.PI / 2, lift = Math.max(0, this.game.ground_y(x + 1, z - W / 2));
    this.add(g.rotateY(yaw).translate(x + 0.14, lift, z), 'rib', b.pad);
    for (const [u0, u1, y] of [[0, W - 13.5, top(0)], [W - 13.5, W - 9, top(W - 10)], [W - 9, W - 4.5, top(W - 5)], [W - 4.5, W, top(W)]])
      this.add(box(0.07, 0.07, u1 - u0, x + 0.62, y + lift + 0.05, z - (u0 + u1) / 2), 'white', b.pad, true);
  }

  /** The poles and what hangs between them and the houses. */
  private async wires() {
    const at: { x: number; z: number; g: number }[] = [];
    for (const [px, pz] of POLES) {
      // (moved along by a step or two where something of the map's stands)
      let hit: V2 | null = null;
      for (let q = 0; q < 24 && !hit; q++) {
        const a = q * 2.4, r = 0.45 * Math.sqrt(q) * 1.2, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        if (this.game.contact_at(x, z, 0.4)[0] === 0) hit = [x, z];
      }
      if (hit) at.push({ x: hit[0], z: hit[1], g: Math.max(0, this.game.ground_y(hit[0], hit[1])) });
    }
    for (const [i, p] of at.entries())
      await step(() => {
        const g = p.g + terrainT(p.x, p.z), P = (x: number, y: number, z: number) => V(p.x + x, y, p.z + z);
        this.add(rod(0.17, P(0, 0, 0), P(0, 10.4, 0), 14, 0.11), 'pole', g);
        const a = Math.atan2(-0.95, 0.3), c = Math.cos(a), s = Math.sin(a);
        for (const y of [9.9, 9.1]) {
          this.add(box(1.9, 0.09, 0.09, p.x, y, p.z, -a), 'steel', g);
          for (const u of [-0.85, -0.35, 0.35, 0.85]) this.add(rod(0.045, P(u * c, y + 0.04, u * s), P(u * c, y + 0.24, u * s), 7), 'cream', g);
        }
        if (i % 2 === 1)
          for (const u of [-0.36, 0.36]) {
            this.add(rod(0.25, P(u * c, 6.9, u * s), P(u * c, 7.75, u * s), 14), 'steel', g);
            this.add(rod(0.05, P(u * c, 7.75, u * s), P(u * c, 7.95, u * s), 6), 'cream', g);
          }
        // the telephone company's boxes and the coil of slack
        this.add(box(0.34, 0.5, 0.2, p.x + 0.2, 5.6, p.z, 0.4), 'steel', g);
        this.add(new THREE.TorusGeometry(0.3, 0.035, 5, 16).rotateY(a).translate(p.x - 0.1, 6.2, p.z), 'dark', g);
        this.game.add_obstacles(new Float32Array([p.x, p.z, 0, 0.17, 0.17, 10]));
        this.stats.poles++;
      });
    // from pole to pole, and from each pole to the fronts on both sides
    const cable = (a: THREE.Vector3, b: THREE.Vector3, sag: number, r: number) => {
      const n = 10, at2 = (k: number) => a.clone().lerp(b, k / n).setY(a.y + ((b.y - a.y) * k) / n - sag * 4 * (k / n) * (1 - k / n));
      this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, k) => at2(k))), n, r, 4), 'dark', null);
      this.stats.cables++;
    };
    for (let i = 0; i < at.length; i++)
      await step(() => {
        const p = at[i], q = at[i + 1];
        const a = Math.atan2(-0.95, 0.3), c = Math.cos(a), s = Math.sin(a);
        if (q) {
          for (const u of [-0.85, 0.35, 0.85]) cable(V(p.x + u * c, p.g + 10.1, p.z + u * s), V(q.x + u * c, q.g + 10.1, q.z + u * s), 0.35 + 0.1 * Math.abs(u), 0.012);
          for (const [y, r, sg] of [[6.5, 0.034, 0.5], [6.25, 0.026, 0.75], [6.05, 0.018, 0.6]]) cable(V(p.x, p.g + y, p.z), V(q.x, q.g + y, q.z), sg, r);
        }
        // (straight out to the first wall met within 22 m; from its bracket under the eaves)
        for (let k = 0; k < 7; k++) {
          const t = (k / 7) * Math.PI * 2 + hash(p.x + k, p.z) * 0.7, dx = Math.cos(t), dz = Math.sin(t);
          let d = 2.5;
          while (d < 22 && this.game.contact_at(p.x + dx * d, p.z + dz * d, 0.05)[0] !== 1) d += 0.25;
          if (d >= 22) continue;
          const y = 5.6 + 1.6 * hash(p.z + k, p.x);
          cable(V(p.x, p.g + 6.6, p.z), V(p.x + dx * d, p.g + y, p.z + dz * d), 0.02 * d + 0.12, 0.011 + 0.01 * hash(k, p.x));
        }
      });
  }
}
