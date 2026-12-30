// Parked two-wheelers: 또롱이 stations (Seoul's public bikes, in docks by the subway exits: four at 홍대입구, elsewhere by a draw)
// and delivery scooters left on the pavement. They join the car layer's parked list, so the
// player can take them like any parked vehicle. A 또롱이 taken from a station is rented (see
// play.ts) and goes back into a free dock when returned at any station.
import * as THREE from 'three';
import { TILE, TILE_OF, useAtlas } from './bikeTex';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { splitByCell } from './lean';
import type { Game } from '../wasm/kta_wasm';
import type { CarInst, Lane } from './traffic';
import { paintFor } from './cars';

type Entrance = { x: number; z: number; yaw: number; no: number };

/** Exits with a 또롱이 station, and how many docks each has. */
const STATIONS: [number, number][] = [[1, 7], [3, 6], [6, 5], [8, 8]];
/** Exits where a couple of delivery scooters wait. */
const SCOOTERS = [2, 4, 7, 9];

const T_SCOOTER = 10, T_TTAREUNGI = 13;

/** A 또롱이 station: the subway exit it stands at, its middle and its dock slots. */
export interface Station {
  no: number;
  x: number;
  z: number;
  slots: { x: number; z: number; yaw: number }[];
}
/** Filled by twoWheelSpots(). */
export const STATIONS_PLACED: Station[] = [];

/** Other exits get a station by their place: this share of them, no two nearer than this (m). */
const SHARE = 0.3, APART = 170;

/** A test for lanes within r (<= 8 m) of a place, over a 16 m grid of their pieces. */
function laneNear(lanes: Lane[]) {
  const G = 16, grid = new Map<number, number[]>(), key = (i: number, j: number) => i * 65536 + j;
  for (const L of lanes) {
    if (L.tunnel) continue;
    for (let i = 0; i + 3 < L.pts.length; i += 2) {
      const [ax, az, bx, bz] = [L.pts[i], L.pts[i + 1], L.pts[i + 2], L.pts[i + 3]];
      for (let gx = Math.floor((Math.min(ax, bx) - 8) / G); gx <= Math.floor((Math.max(ax, bx) + 8) / G); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - 8) / G); gz <= Math.floor((Math.max(az, bz) + 8) / G); gz++) {
          const k = key(gx, gz), l = grid.get(k);
          if (l) l.push(ax, az, bx, bz);
          else grid.set(k, [ax, az, bx, bz]);
        }
    }
  }
  return (x: number, z: number, r: number) => {
    const l = grid.get(key(Math.floor(x / G), Math.floor(z / G)));
    if (!l) return false;
    for (let i = 0; i < l.length; i += 4) {
      const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1];
      const u = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(l[i] + dx * u - x, l[i + 1] + dz * u - z) < r) return true;
    }
    return false;
  };
}

/** Dock geometry: keeps its UVs and picks its texture tile from the old flat colour (bikeTex.ts). */
function colored(g: THREE.BufferGeometry, hex: number) {
  const ng = g.index ? g.toNonIndexed() : g;
  const n = ng.getAttribute('position').count;
  const [ti, ru, rv] = TILE_OF[hex] ?? [TILE.steel, 1, 1];
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) at.set([ti, ru, rv], i * 3);
  ng.setAttribute('aTile', new THREE.BufferAttribute(at, 3));
  return ng;
}

export function twoWheelSpots(game: Game, entrances: Entrance[], lanes: Lane[], scene: THREE.Scene): CarInst[] {
  const out: CarInst[] = [];
  const nearLane = laneNear(lanes);
  const docks: THREE.BufferGeometry[] = [];
  const free = (x: number, z: number, r: number) => {
    const p = game.resolve_circle(x, z, r);
    return Math.abs(p[0] - Math.fround(x)) + Math.abs(p[1] - Math.fround(z)) < 1e-3 && !nearLane(x, z, 3.2);
  };
  // Out from the exit (fx, fz) and along the pavement (sx, sz).
  const frame = (e: Entrance) => ({ fx: Math.cos(e.yaw), fz: -Math.sin(e.yaw), sx: Math.sin(e.yaw), sz: Math.cos(e.yaw) });
  const at: [Entrance, number, number][] = [];
  for (const [no, n] of STATIONS) {
    const e = entrances.find((q) => q.no === no);
    if (e) at.push([e, no, n]);
  }
  const h = (e: Entrance, k: number) => { const v = Math.sin(Math.round(e.x) * 12.9898 + Math.round(e.z) * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
  for (const e of entrances) if (h(e, 1) < SHARE && at.every(([q]) => Math.hypot(q.x - e.x, q.z - e.z) > APART)) at.push([e, at.length + 11, 5 + Math.floor(h(e, 2) * 6)]);
  for (const [e, no, n] of at) {
    const { fx, fz, sx, sz } = frame(e);
    // Find a clear strip for the row: try a few distances out and to either side.
    let placed = false;
    for (const out0 of [5, 7, 4, 9, 11]) {
      for (const side of [3, -3 - n * 0.8, 6, -6 - n * 0.8]) {
        const pts: [number, number][] = [];
        for (let k = 0; k < n; k++) pts.push([e.x + fx * out0 + sx * (side + k * 0.8), e.z + fz * out0 + sz * (side + k * 0.8)]);
        if (!pts.every(([x, z]) => free(x, z, 0.5) && free(x + fx * 0.9, z + fz * 0.9, 0.3) && free(x - fx * 0.9, z - fz * 0.9, 0.3))) continue;
        // Bikes stand side by side, front wheel in the dock (docks on the exit side).
        const yaw = Math.atan2(-fx, -fz);
        STATIONS_PLACED.push({ no, x: pts.reduce((a, p) => a + p[0], 0) / n, z: pts.reduce((a, p) => a + p[1], 0) / n, slots: pts.map(([x, z]) => ({ x, z, yaw })) });
        pts.forEach(([x, z], k) => {
          // About a third of the docks stand empty (room to return a bike).
          if ((no * 7 + k) % 3 !== 0) out.push({ t: T_TTAREUNGI, x, z, yaw, color: paintFor('ttareungi', k), seed: (no * 13 + k) * 0.071 });
          // a cast foot, a round post with a sloped head, and the hoop that holds the wheel
          const g = mergeGeometries([new THREE.CylinderGeometry(0.045, 0.055, 0.66, 9).translate(0, 0.33, 0), new THREE.BoxGeometry(0.2, 0.03, 0.34).translate(0, 0.015, 0.05), new THREE.TorusGeometry(0.17, 0.014, 5, 10, Math.PI).rotateY(Math.PI / 2).translate(0, 0.24, 0.2)])!;
          g.rotateY(yaw).translate(x - fx * 1.05, 0, z - fz * 1.05);
          docks.push(colored(g, 0x3d4a40));
          const lock = new THREE.BoxGeometry(0.12, 0.12, 0.16).translate(0, 0.62, 0.08).rotateY(yaw).translate(x - fx * 1.05, 0, z - fz * 1.05);
          docks.push(colored(lock, 0x5dbb4a));
        });
        // Rail along the docks and the station kiosk at the end.
        const [x0, z0] = pts[0], [x1, z1] = pts[n - 1];
        const len = Math.hypot(x1 - x0, z1 - z0) + 0.6;
        const ry = Math.atan2(sx, sz);
        docks.push(colored(new THREE.BoxGeometry(0.06, 0.06, len).rotateY(ry).translate((x0 + x1) / 2 - fx * 1.05, 0.12, (z0 + z1) / 2 - fz * 1.05), 0x3d4a40));
        const kx = x1 + sx * 0.9 - fx * 1.05, kz = z1 + sz * 0.9 - fz * 1.05;
        // the pillar: plinth, white panel with the map and the reader, a green cap
        const P = (g: THREE.BufferGeometry, hex: number) => docks.push(colored(g.rotateY(yaw).translate(kx, 0, kz), hex));
        P(new THREE.BoxGeometry(0.62, 0.08, 0.34).translate(0, 0.04, 0), 0x3d4a40);
        P(new THREE.BoxGeometry(0.52, 1.72, 0.18).translate(0, 0.94, 0), 0xeef1ee);
        P(new THREE.BoxGeometry(0.56, 0.22, 0.22).translate(0, 1.91, 0), 0x5dbb4a);
        P(new THREE.BoxGeometry(0.36, 0.46, 0.02).translate(0, 1.42, -0.1), 0x22262a);
        P(new THREE.BoxGeometry(0.2, 0.14, 0.03).translate(0, 1.02, -0.1), 0x22262a);
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  for (const no of SCOOTERS) {
    const e = entrances.find((q) => q.no === no);
    if (!e) continue;
    const { fx, fz, sx, sz } = frame(e);
    let k = 0;
    for (const side of [-4, -5, 4, 5, -7, 7]) {
      if (k >= 2) break;
      const x = e.x + fx * 3.5 + sx * side, z = e.z + fz * 3.5 + sz * side;
      if (!free(x, z, 0.5) || !free(x + sx, z + sz, 0.4) || !free(x - sx, z - sz, 0.4)) continue;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.2)) continue;
      const yaw = Math.atan2(sx, sz) + (k % 2 ? Math.PI : 0) + (Math.sin(no * 7 + k) * 0.2);
      out.push({ t: T_SCOOTER, x, z, yaw, color: paintFor('scooter', no * 3.7 + k), seed: no * 0.13 + k * 0.31 });
      k++;
    }
  }
  if (docks.length) {
    const mat = useAtlas(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 }), 'docks');
    for (const g of splitByCell(mergeGeometries(docks)!)) {
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.name = 'surface:docks';
      scene.add(mesh);
    }
  }
  return out;
}
