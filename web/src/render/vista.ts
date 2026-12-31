// What closes the first street the player sees. Out of 홍대입구역 exit 9 the avenue runs north-east
// between its trees for 500 m to a block across the bend, and that block was one more grey slab. An
// LED advert stands on its roof now, as they do on the blocks that face down a Seoul avenue: the same
// yellow board as the tower's by the station (render/aqtex.ts), so the light at the end of the street
// is also the name of the place it stands for. The advert is made up; the block and its height are
// the map's. `?novista` leaves it out.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { LED_YELLOW } from './aqtex';
import { BLD_HEAD } from './storey';
import { padOf, terrainT } from './terrain';

/** Where the board stands, inside the block's outline (map m), and its size and foot over the roof. */
export const VISTA = { x: 132, z: -214, w: 25, h: 10.5, foot: 2.6 };

/** A new game begins on the pavement at the head of exit 9's stairs, clear of the canopy (m from the exit). */
export const VISTA_START = [11.2, -11.4] as const;

const inside = (x: number, z: number, p: ArrayLike<number>) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};

/** The camera's yaw that looks from (x, z) down the avenue at the board (Input.yaw: behind the view). */
export const vistaYaw = (x: number, z: number) => Math.atan2(VISTA.x - x, VISTA.z - z) + Math.PI;

function roofAt(game: Game, x: number, z: number) {
  const cs = game.ground_cell_size(), cx = Math.floor(x / cs), cz = Math.floor(z / cs);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const d = game.facade_cell(cx + i, cz + j);
      for (let o = 0; o < d.length; ) {
        const n = d[o + 1], h = d[o + 2], pts: number[] = [];
        o += BLD_HEAD;
        for (let k = 0; k < n; k++, o += 3) pts.push(d[o], d[o + 1]);
        if (inside(x, z, pts)) return h + padOf(pts) - terrainT(x, z);
      }
    }
  return null;
}

function picture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * VISTA.h) / VISTA.w);
  const g = c.getContext('2d')!, [R, G, B] = LED_YELLOW;
  g.fillStyle = `rgb(${R},${G},${B})`;
  g.fillRect(0, 0, c.width, c.height);
  // a lighter sun behind the letters, the LED tiles showing
  const s = g.createRadialGradient(370, 60, 10, 370, 60, 260);
  s.addColorStop(0, 'rgba(255,246,214,0.95)');
  s.addColorStop(1, 'rgba(255,246,214,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(120,80,20,0.12)';
  for (let x = 0; x < c.width; x += 32) g.fillRect(x, 0, 1, c.height);
  for (let y = 0; y < c.height; y += 32) g.fillRect(0, y, c.width, 1);
  g.fillStyle = 'rgb(58,44,30)';
  g.textBaseline = 'middle';
  g.font = '800 118px Pretendard, sans-serif';
  g.fillText('AQ', 34, 84);
  g.font = '700 44px Pretendard, sans-serif';
  g.fillText('PLAZA', 220, 100);
  g.font = '600 32px Pretendard, sans-serif';
  g.fillText('애겸타워 · 홍대입구역', 36, 174);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Put the board up. `night` is the scene's 0..1. */
export function installVista(scene: THREE.Scene, game: Game, night: { value: number }) {
  if (new URLSearchParams(location.search).has('novista')) return null;
  const roof = roofAt(game, VISTA.x, VISTA.z);
  if (roof === null) return null;
  const t = picture(), { w, h, foot } = VISTA;
  const face = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5, metalness: 0.1 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3d40, roughness: 0.6, metalness: 0.6 });
  const group = new THREE.Group();
  group.name = 'surface:vista';
  const add = (sx: number, sy: number, sz: number, x: number, y: number, z: number, tilt = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), steel);
    m.position.set(x, y, z);
    m.rotation.x = tilt;
    m.castShadow = true;
    group.add(m);
  };
  add(w + 0.6, h + 0.6, 0.7, 0, foot + h / 2, -0.4);
  for (let i = 0; i <= 5; i++) {
    const x = (i / 5 - 0.5) * (w - 1);
    add(0.28, foot + h, 0.28, x, (foot + h) / 2, -0.95);
    add(0.2, h * 0.95, 0.2, x, h * 0.42, -2.6, 0.42); // the raking struts behind
  }
  const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
  board.position.set(0, foot + h / 2, 0);
  board.onBeforeRender = () => {
    face.emissiveIntensity = 0.55 + 0.35 * night.value;
  };
  group.add(board);
  group.position.set(VISTA.x, roof, VISTA.z);
  group.rotation.y = vistaYaw(-228, 132);
  group.updateMatrixWorld(true);
  group.traverse((o) => (o.matrixAutoUpdate = false));
  scene.add(group);
  return group;
}
