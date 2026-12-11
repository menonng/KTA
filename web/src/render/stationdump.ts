// Debug: the stations' data and the geometry of every hall, to compare two builds of them
// (`__kta.stationDump()`): what the game logic reads (stops, holes, solid boxes, platform boxes,
// shops, breakable panes) and, per hall, the vertices drawn by material with a position checksum.
import * as THREE from 'three';
import type { Station } from './station';
import { STATION_GLASS } from '../play/glass';

/** FNV-1a over values rounded to the millimetre. */
export function numHash(a: ArrayLike<number>) {
  let h = 2166136261;
  for (let i = 0; i < a.length; i++) h = Math.imul(h ^ (Math.round(a[i] * 1000) | 0), 16777619) >>> 0;
  return h;
}

const hex = (c?: THREE.Color) => (c ? c.getHexString() : '-');
function sig(m: THREE.Material) {
  const s = m as THREE.MeshStandardMaterial;
  const img = s.map?.image as { width?: number; height?: number } | undefined;
  return `${m.type}|${hex(s.color)}|${hex(s.emissive)}|${img ? `${img.width}x${img.height}` : '-'}|${m.transparent ? 't' : ''}`;
}

export interface MeshStats {
  meshes: number;
  verts: number;
  /** Sum over every vertex of x + 3y + 7z (world). */
  sum: number;
  by: Record<string, { n: number; v: number; s: number }>;
}

/** Plain meshes under `root` (instanced ones and the fare gates' number plates left out). */
export function meshStats(root: THREE.Object3D): MeshStats {
  const out: MeshStats = { meshes: 0, verts: 0, sum: 0, by: {} };
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.name === 'fare gate numbers') return;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const pos = m.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    if (!pos) return;
    let key = sig(mat);
    if (!pos.array.length && pos.count) key += ' (dropped)';
    let s = 0;
    for (let i = 0; i < pos.array.length / 3; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      s += v.x + 3 * v.y + 7 * v.z;
    }
    const e = (out.by[key] ??= { n: 0, v: 0, s: 0 });
    e.n++;
    e.v += pos.count;
    e.s += s;
    out.meshes++;
    out.verts += pos.count;
    out.sum += s;
  });
  return out;
}

/** Everything the game reads from the stations, and the meshes of every hall (`halls`). */
export function stationDump(station: Station, halls = true) {
  const P = STATION_GLASS.panels;
  const glass = P.flatMap((p) => [p.c.x, p.c.y, p.c.z, p.hw, p.hh, p.U.x, p.U.z, p.kind]);
  const data = {
    stops: station.stops,
    holes: station.holes.map((h) => [h.cx, h.cz, h.yaw, h.hx, h.hz]),
    solids: station.solids.length,
    solidsHash: numHash(station.solids),
    boxes: station.boxes,
    shops: station.shops.list,
    points: station.shops.points.map((q) => [q.x, q.z, q.shop, q.hall, q.name, q.item, q.price]),
    clerks: station.shops.clerks.map((c) => [c.x, c.y, c.z, c.yaw, c.u, c.seed, c.scale, c.shop]),
    glass: P.length,
    glassHash: numHash(glass),
    lanes: station.fareGates ? station.fareGates.lanes.size : 0,
  };
  if (!halls) return { data };
  const lazy = (station as { hallStats?: (h: number) => MeshStats }).hallStats;
  if (lazy) return { data, halls: station.boxes.map((_, h) => lazy(h)), common: null };
  const hs = station.group.children.filter((o) => o.name.startsWith('hall '));
  const common = new THREE.Group();
  const rest = station.group.children.filter((o) => !o.name.startsWith('hall '));
  const stats = hs.map((g) => meshStats(g));
  for (const o of rest) common.add(o.clone(false));
  const cs = meshStats(common);
  return { data, halls: stats, common: cs };
}
