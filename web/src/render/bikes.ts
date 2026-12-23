// Parked two-wheelers: 또롱이 stations (Seoul's public bikes, in docks by the subway exits)
// and delivery scooters left on the pavement. They join the car layer's parked list, so the
// player can take them like any parked vehicle. A 또롱이 taken from a station is rented (see
// play.ts) and goes back into a free dock when returned at any station.
import * as THREE from 'three';
import { TILE, TILE_OF, useAtlas } from './bikeTex';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

function nearLane(lanes: Lane[], x: number, z: number, r: number) {
  for (const L of lanes) {
    if (L.tunnel) continue;
    for (let i = 0; i + 3 < L.pts.length; i += 2) {
      const ax = L.pts[i], az = L.pts[i + 1];
      if (Math.abs(ax - x) > 40 && Math.abs(az - z) > 40) continue;
      const dx = L.pts[i + 2] - ax, dz = L.pts[i + 3] - az;
      const l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      if (Math.hypot(ax + dx * u - x, az + dz * u - z) < r) return true;
    }
  }
  return false;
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
  const docks: THREE.BufferGeometry[] = [];
  const free = (x: number, z: number, r: number) => {
    const p = game.resolve_circle(x, z, r);
    return Math.abs(p[0] - Math.fround(x)) + Math.abs(p[1] - Math.fround(z)) < 1e-3 && !nearLane(lanes, x, z, 3.2);
  };
  // Out from the exit (fx, fz) and along the pavement (sx, sz).
  const frame = (e: Entrance) => ({ fx: Math.cos(e.yaw), fz: -Math.sin(e.yaw), sx: Math.sin(e.yaw), sz: Math.cos(e.yaw) });
  for (const [no, n] of STATIONS) {
    const e = entrances.find((q) => q.no === no);
    if (!e) continue;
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
          const g = new THREE.BoxGeometry(0.08, 0.7, 0.12).translate(0, 0.35, 0);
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
        docks.push(colored(new THREE.BoxGeometry(0.42, 1.45, 0.3).translate(0, 0.725, 0).rotateY(yaw).translate(kx, 0, kz), 0xeef1ee));
        docks.push(colored(new THREE.BoxGeometry(0.44, 0.32, 0.32).translate(0, 1.52, 0).rotateY(yaw).translate(kx, 0, kz), 0x5dbb4a));
        docks.push(colored(new THREE.BoxGeometry(0.3, 0.22, 0.02).translate(0, 1.05, -0.16).rotateY(yaw).translate(kx, 0, kz), 0x22262a));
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
    const mesh = new THREE.Mesh(mergeGeometries(docks)!, useAtlas(new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.3 }), 'docks'));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return out;
}
