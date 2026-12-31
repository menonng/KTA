// The two big plazas of the city centre, laid at their real places over the map's own ground
// (which has only the footways and pedestrian ways that cross them):
//
//   - 서울광장 before the old city hall: a lawn filling most of the plaza (6,449 m² of about
//     13,207 m²), its granite ring walk, timber walks across the lawn and pines down both sides.
//   - 광화문광장 since its 2022 reopening: one-sided, on the west of 세종대로, 60 m wide, with
//     9,367 m² of green (about 5,000 trees and shrubs), the 212 m 역사물길 water channel from the
//     삼군부 site in front of the government complex down to the 한글분수, the floor fountain
//     before the 이순신 statue and the 육조마당 lawn at the north end. The statues are left out.
//   (Figures as given in the task brief from the city's published descriptions; not re-checked.)
//
// Outlines are OpenStreetMap's (ODbL, the map's own source), projected to the world frame
// (origin 홍대입구역, kta-datatool's projection) and written in here, because the region's map
// tiles were made without these areas and the full OSM extract is not at hand to remake them:
// 서울광장 lawn = the footway loop round it (the map's footways) scaled down about its centre to
// the official lawn area; 광화문광장 = its garden and grass ways (육조마당: way 1293019248) and the
// fountain way 259850108. Where the plan is not in OSM (the timber walks, the pines' spacing, the channel's
// exact line) the layout is an ESTIMATE from the descriptions above.
import * as THREE from 'three';
import { bmMaterial, type BmTexId } from './bmtex';
import { inPoly, obb } from './grounds';
import type { ModelInst } from './models';
import { canvasTexture } from './bmtex';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintStyle, ST } from './streetstyle';
import { snowFloor } from './snowtracks';

type Pt = [number, number];

/** Street-tree model ids (kta_core::props M_TREE + species). */
const TREE = { ginkgo: 7, zelkova: 9, pine: 13, maple: 14 } as const;

/** 서울광장: the footway loop round the lawn (world m). */
export const SEOUL_RING: Pt[] = [
  [4672, -886], [4663, -868], [4651, -859], [4637, -857], [4620, -860], [4605, -873], [4597, -893], [4591, -908], [4588, -925],
  [4590, -952], [4591, -964], [4629, -966], [4643, -961], [4658, -947], [4664, -940], [4670, -932], [4676, -903],
];

/** Raised garden beds (OSM leisure=garden / landuse=grass ways along the west side). */
const GWH_BEDS: Pt[][] = [
  [[4510.6, -1530.0], [4511.9, -1469.6], [4522.1, -1469.5], [4521.2, -1530.1]],
  [[4497.2, -1529.9], [4497.5, -1482.5], [4506.7, -1482.6], [4506.4, -1530.0]],
  [[4514.5, -1614.5], [4513.9, -1583.2], [4513.8, -1579.3], [4514.8, -1560.4], [4498.3, -1559.9], [4498.1, -1583.3], [4498.2, -1589.5], [4498.2, -1614.5]],
  [[4496.6, -1676.9], [4497.0, -1654.3], [4515.5, -1654.7], [4515.0, -1677.3]],
  [[4495.6, -1729.6], [4496.0, -1707.1], [4514.5, -1707.4], [4514.1, -1730.0]],
  [[4495.6, -1791.2], [4496.0, -1768.7], [4514.5, -1769.0], [4514.0, -1791.6]],
  [[4494.4, -1864.3], [4494.8, -1841.8], [4513.3, -1842.2], [4512.7, -1868.7], [4507.6, -1870.3], [4498.7, -1869.5]],
];
/** 육조마당: the lawn at the north end (OSM 1293019248), level with the paving. */
const GWH_LAWN: Pt[] = [[4515.3, -1932.6], [4513.2, -1880.5], [4528.7, -1879.8], [4531.6, -1931.7]];
/** The floor fountain before the 이순신 statue (OSM 259850108, 명량분수 / 12.23 분수). */
const GWH_FOUNTAIN: Pt[] = [[4533.0, -1527.6], [4548.3, -1527.3], [4542.6, -1473.1], [4538.0, -1473.3]];
/**
 * 광화문광장's open paving (style 6 in render/streetstyle.ts): OSM's 광화문광장 way 759569676 on
 * the east (the 세종대로 side), carried west to the garden beds' line (x 4490, ESTIMATE: the plaza
 * is 60 m wide since 2022 and the old west carriageway is paved over).
 */
export const GWH_PLAZA: Pt[] = [
  [4540.7, -1451.5], [4543.6, -1456.0], [4551.2, -1531.0], [4551.8, -1563.7], [4551.5, -1574.2], [4550.2, -1629.8],
  [4546.8, -1730.2], [4538.6, -1759.2], [4536.6, -1780.0], [4536.8, -1861.9], [4537.0, -1932.1], [4523.9, -1944.8],
  [4490.0, -1944.8], [4489.0, -1452.0],
];
/** 역사물길: 212 m from the 삼군부 site (north-west) south to the 한글분수 (ESTIMATE of its line). */
const GWH_CHANNEL: [Pt, Pt] = [[4492.0, -1900], [4492.0, -1688]];

/** Planted beds before 생명보험빌딩 (pines) and 종각타워 (a lawn with ginkgoes), as the street photographs show
 *  them; their exact lines are ESTIMATES. */
const COURTS: { bed: Pt[]; tree: 'pine' | 'ginkgo' }[] = [
  { bed: [[4596.5, -1500], [4601, -1500], [4601, -1472], [4596.5, -1472]], tree: 'pine' },
  { bed: [[5106, -1466], [5117, -1456], [5113, -1451], [5101, -1461]], tree: 'ginkgo' },
];

const TURF: [number, number, number] = [0.8, 1.55, 1.5];

const hash = (x: number, z: number, s: number) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + s * 37.719) * 43758.5453;
  return v - Math.floor(v);
};

function polyArea(p: Pt[]) {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(a / 2);
}

function centre(p: Pt[]): Pt {
  let x = 0, z = 0;
  for (const q of p) (x += q[0]), (z += q[1]);
  return [x / p.length, z / p.length];
}

/** The outline scaled about its centre by k. */
function scaled(p: Pt[], k: number): Pt[] {
  const [cx, cz] = centre(p);
  return p.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
}

function flat(p: number[], q: Pt[]) {
  p.length = 0;
  for (const [x, z] of q) p.push(x, z);
  return p;
}

/**
 * A flat shape at height y, textured in metres (tile m a repeat). Laid as the other ground patches
 * are (grounds.ts flat): outline in (x, z), turned down and drawn double-sided.
 */
function patch(pts: Pt[], mat: THREE.Material, y: number, tile: number) {
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
  const geo = new THREE.ShapeGeometry(shape);
  // UVs near zero (whole tiles off the outline's first point): world-sized UVs lose precision
  // in the shader's derivative-based normal mapping.
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const u0 = Math.floor(pts[0][0] / tile), v0 = Math.floor(pts[0][1] / tile);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile - u0, uv.getY(i) / tile - v0);
  geo.rotateX(Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = y;
  mesh.receiveShadow = true;
  mesh.name = 'plaza';
  return mesh;
}

/** A raised bed: granite kerb walls h high round the outline, the top lawn inset 0.3 m. */
function bed(pts: Pt[], kerb: THREE.Material, turf: THREE.Material, h: number) {
  const g = new THREE.Group();
  const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
  geo.rotateX(-Math.PI / 2);
  const walls = new THREE.Mesh(geo, kerb);
  walls.castShadow = walls.receiveShadow = true;
  g.add(walls);
  g.add(patch(scaled(pts, 1 - 0.6 / Math.max(4, Math.sqrt(polyArea(pts)))), turf, h + 0.01, 5));
  return g;
}

function stoneMat(tex: BmTexId, tile: number, rgb: [number, number, number], offset = -2, trod = 0.6) {
  // (patch() already writes its UVs in tiles)
  void tile;
  const m = bmMaterial(tex, 1, 1, 0xffffff, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset });
  m.color.setRGB(...rgb);
  return snowFloor(m, trod);
}

/**
 * The silver pipe fence along 광화문광장's road edge (street photographs): stainless posts 2 m
 * apart, two rails, 0.9 m high, 0.4 m in from the kerb, open at the crossings.
 */
function pipeFence(group: THREE.Group, obstacles: number[], crossings: ArrayLike<number>) {
  const edge = GWH_PLAZA.slice(0, 12);
  const ends: Pt[] = [];
  for (let i = 0; i + 4 < crossings.length; i += 5) {
    const [x, z, yaw, w] = [crossings[i], crossings[i + 1], crossings[i + 2], crossings[i + 3]];
    const ax = Math.cos(yaw), az = -Math.sin(yaw);
    ends.push([x + (ax * w) / 2, z + (az * w) / 2], [x - (ax * w) / 2, z - (az * w) / 2]);
  }
  const open = (x: number, z: number) => ends.some(([ex, ez]) => Math.hypot(x - ex, z - ez) < 4.2);
  // Points every 2 m along the edge, 0.4 m inside (west of) it.
  const pts: (Pt | null)[] = [];
  for (let i = 0; i + 1 < edge.length; i++) {
    const [ax, az] = edge[i], [bx, bz] = edge[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    for (let t = 0; t < len; t += 2) {
      // (the edge runs roughly north-south; the plaza is to its west)
      const x = ax + ((bx - ax) * t) / len - 0.4, z = az + ((bz - az) * t) / len;
      pts.push(open(x, z) ? null : [x, z]);
    }
  }
  const post = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8).translate(0, 0.45, 0);
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!p) continue;
    parts.push(post.clone().translate(p[0], 0.15, p[1]));
    const q = pts[i + 1];
    if (!q) continue;
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    for (const y of [0.45, 0.88]) {
      const r = new THREE.CylinderGeometry(0.024, 0.024, len, 8).rotateX(Math.PI / 2).rotateY(yaw);
      parts.push(r.translate((p[0] + q[0]) / 2, 0.15 + y, (p[1] + q[1]) / 2));
    }
    obstacles.push((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, yaw, 0.06, len / 2, 1.0);
  }
  if (!parts.length) return;
  const brushed = canvasTexture(16, 128, (g) => {
    for (let y = 0; y < 128; y++) {
      const v = 185 + Math.floor(Math.random() * 50);
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect(0, y, 16, 1);
    }
  });
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  const m = new THREE.MeshStandardMaterial({ color: 0xd2d6da, metalness: 0.9, roughness: 0.28, map: brushed });
  const mesh = new THREE.Mesh(mergeGeometries(parts), m);
  for (const g of parts) g.dispose();
  mesh.castShadow = true;
  mesh.name = 'gwh-fence';
  group.add(mesh);
}

export interface Plazas {
  trees: ModelInst[];
  /** Collision boxes: x, z, yaw, half x, half z, height each (Game.add_obstacles). */
  obstacles: number[];
}

/**
 * Lay the plazas of `region` into `group`. `free(x, z, r)`: is a circle clear of the map's walls
 * and obstacles (trees are only planted there).
 */
export function buildPlazas(region: string, group: THREE.Group, free: (x: number, z: number, r: number) => boolean, crossings: ArrayLike<number> = []): Plazas {
  const out: Plazas = { trees: [], obstacles: [] };
  if (region !== 'seoul') return out;
  paintStyle(GWH_PLAZA, ST.GWANGHWAMUN);
  const turf = stoneMat('sparse_grass', 5, TURF, -3, 0.35);
  // Matte: full sky reflection paints the dark zenith into lawns seen from above.
  turf.envMapIntensity = 0.25;
  const tree = (m: number, x: number, z: number, y: number, k: number) => {
    out.trees.push({ m, x, y, z, yaw: hash(x, z, 1) * Math.PI * 2, sx: k, sy: k * (0.92 + 0.16 * hash(x, z, 2)), sz: k });
  };

  // 서울광장 ------------------------------------------------------------------------------------
  {
    const ring = SEOUL_RING;
    // The lawn: the ring brought in to the official 6,449 m².
    const lawn = scaled(ring, Math.min(1, Math.sqrt(6449 / polyArea(ring))));
    group.add(patch(lawn, turf, 0.06, 5));
    // Timber walks across the lawn (2025): one down its length, one across, 2.4 m wide.
    const wood = stoneMat('wood_planks_grey', 2.4, [1.45, 1.12, 0.8], -4);
    const [cx, cz] = centre(lawn);
    const lp = flat([], lawn);
    const reach = (dx: number, dz: number) => {
      let d = 0;
      while (d < 120 && inPoly(cx + dx * (d + 0.5), cz + dz * (d + 0.5), lp)) d += 0.5;
      return d;
    };
    for (const [dx, dz] of [[0, 1], [1, 0]] as Pt[]) {
      const a = reach(dx, dz), b = reach(-dx, -dz);
      const nx = -dz * 1.2, nz = dx * 1.2;
      const p0: Pt = [cx - dx * b, cz - dz * b], p1: Pt = [cx + dx * a, cz + dz * a];
      group.add(patch([[p0[0] + nx, p0[1] + nz], [p1[0] + nx, p1[1] + nz], [p1[0] - nx, p1[1] - nz], [p0[0] - nx, p0[1] - nz]], wood, 0.075, 2.4));
    }
    // 24 pines, 12 down each side (west and east), 5 m out from the ring walk.
    const [rx, rz] = centre(ring);
    const per: { x: number; z: number; side: number }[] = [];
    for (let i = 0; i < ring.length; i++) {
      const [ax, az] = ring[i], [bx, bz] = ring[(i + 1) % ring.length];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az));
      for (let s = 0; s < n; s++) {
        const x = ax + ((bx - ax) * s) / n, z = az + ((bz - az) * s) / n;
        const dx = x - rx, dz = z - rz, d = Math.hypot(dx, dz) || 1;
        const c = dx / d;
        if (Math.abs(c) > 0.62) per.push({ x: x + (dx / d) * 5, z: z + (dz / d) * 5, side: Math.sign(c) });
      }
    }
    for (const side of [-1, 1]) {
      const run = per.filter((p) => p.side === side);
      for (let i = 0; i < 12 && run.length; i++) {
        const p = run[Math.floor(((i + 0.5) / 12) * run.length)];
        if (free(p.x, p.z, 0.9)) {
          tree(TREE.pine, p.x, p.z, 0, 1.65 + 0.3 * hash(p.x, p.z, 3)); // (13 to 16 m in the street photographs, taller than those along the roads)
          out.obstacles.push(p.x, p.z, 0, 0.2, 0.2, 3);
        }
      }
    }
  }

  // 광화문광장 ----------------------------------------------------------------------------------
  {
    // (the open paving is the map's own ground: the city centre's light granite slabs, world.ts)
    const kerb = stoneMat('granite_wall', 1.6, [1.2, 1.26, 1.32], 0); // cooled: the photo is beige, the beds grey granite
    for (const b of GWH_BEDS) {
      group.add(bed(b, kerb, turf, 0.45));
      const o = obb(flat([], b));
      out.obstacles.push(o.cx, o.cz, Math.atan2(o.ux, o.uz), o.hw, o.hl, 0.45);
      // Trees on a 5.5 m grid inside the bed, 2 m in from its kerb: zelkova, pine, maple.
      const bp = flat([], b);
      for (let u = -o.hl + 2; u <= o.hl - 2 + 1e-3; u += 5.5) {
        for (let v = -o.hw + 2; v <= o.hw - 2 + 1e-3; v += 5.5) {
          const x = o.cx + o.ux * u - o.uz * v, z = o.cz + o.uz * u + o.ux * v;
          if (!inPoly(x, z, bp)) continue;
          const h = hash(x, z, 7);
          // Mostly pines in clumps, with ginkgoes (the west edge in the street photographs).
          tree(h < 0.55 ? TREE.pine : h < 0.8 ? TREE.ginkgo : TREE.zelkova, x, z, 0.45, 0.9 + 0.25 * hash(x, z, 8));
        }
      }
    }
    // the row of trees by the tunnel fountain (OSM's own points; its bed: render/placegwh.ts)
    for (const z of [-1567.8, -1572.8, -1575.8, -1582, -1588, -1592.7, -1597.6, -1601.6, -1608]) tree(TREE.zelkova, 4524.4, z, 0.2, 0.85 + 0.2 * hash(z, 1, 8));
    // (and the tall ones over the fountain's west side)
    for (const z of [-1566.5, -1573.6, -1581, -1590.4, -1599, -1607.2]) tree(TREE.zelkova, 4512.7, z, 0.2, 1.12 + 0.24 * hash(z, 3, 8));
    group.add(patch(GWH_LAWN, turf, 0.09, 5));
    // The floor fountain: wet, darker granite with a film of water.
    const wet = new THREE.MeshStandardMaterial({ color: 0x4d5a61, roughness: 0.1, metalness: 0.15, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    snowFloor(wet);
    group.add(patch(GWH_FOUNTAIN, wet, 0.08, 4));
    // 역사물길: a shallow channel 1.2 m wide between granite lips.
    const [[x0, z0], [x1, z1]] = GWH_CHANNEL;
    const len = Math.hypot(x1 - x0, z1 - z0), yaw = Math.atan2(x1 - x0, z1 - z0);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, len), kerb);
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, len).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x2f4650, roughness: 0.05, metalness: 0.25 }),
    );
    for (const s of [-0.725, 0.725]) {
      const l = lip.clone();
      l.position.set((x0 + x1) / 2 + Math.cos(yaw) * s, 0.135, (z0 + z1) / 2 - Math.sin(yaw) * s);
      l.rotation.y = yaw;
      l.receiveShadow = true;
      group.add(l);
    }
    water.position.set((x0 + x1) / 2, 0.1, (z0 + z1) / 2);
    water.rotation.y = yaw;
    group.add(water);
    pipeFence(group, out.obstacles, crossings);
    for (const c of COURTS) {
      group.add(bed(c.bed, kerb, turf, 0.4));
      const p = flat([], c.bed), o = obb(p);
      out.obstacles.push(o.cx, o.cz, Math.atan2(o.ux, o.uz), o.hw, o.hl, 0.4);
      for (let u = -o.hl + 2; u <= o.hl - 2 + 1e-3; u += 4.8) {
        const v = (hash(u, o.cx, 5) - 0.5) * (o.hw - 1.2), x = o.cx + o.ux * u - o.uz * v, z = o.cz + o.uz * u + o.ux * v;
        if (inPoly(x, z, p)) tree(TREE[c.tree], x, z, 0.4, 0.95 + 0.3 * hash(x, z, 8));
      }
    }
  }
  return out;
}
