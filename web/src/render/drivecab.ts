// The driver's cab at the front of the train the player rides (sim/drivecab.ts): seen through the
// door at the front end of the first car once it stands open, and sat in when he drives. Built the
// first time it is wanted, in the car's frame, ahead of the passengers' end wall.
//
// As photographs of Seoul's trains show it (the 2022 Line 3 stock, the 2017 Line 2 stock and a
// Line 7 train's cab on the operator's open days): one windscreen across the whole width with a
// dark roller blind, the driver on the left on a teal moquette seat, a black desk across the cab
// with round pressure gauges on the far left, a speed display in front of him, a row of buttons,
// the master controller standing in its slot on the desk, and to the right the train's status
// screen and the four pictures of the platform cameras under a hood of their own; white walls with
// a windowed door either side, white cupboards behind. Everything is drawn here.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, rng } from './subwaytrain';
import { CAR_HL } from './traininterior';
import { GANG_H, GANG_HALF, GANG_HW } from './gangway';

/** Back wall and desk edge (car frame z), half width, height. */
export const CAB_Z0 = CAR_HL + GANG_HALF, CAB_DESK = CAB_Z0 + 1.42, CAB_HW = 1.4;
const CAB_H = 2.15, Z1 = CAB_Z0 + 2.3;
/** The driver's hip (car frame). */
export const CAB_SEAT: [number, number, number] = [0.42, 0.6, CAB_Z0 + 0.98];

const ink = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col = '#e6e8e6', bold = true) => {
  g.fillStyle = col;
  g.font = `${bold ? 'bold ' : ''}${px}px Pretendard, sans-serif`;
  g.fillText(s, x, y);
};
const disc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) => {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};

/** A panel's painted face: black crackle, plates outlined in white with their labels. */
function plate(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, label = '') {
  g.fillStyle = '#17191b';
  g.fillRect(x, y, w, h);
  g.strokeStyle = 'rgba(205,210,210,0.55)';
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  for (const [a, b] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) disc(g, x + a, y + b, 3, '#8d9294');
  if (label) ink(g, label, x + 14, y + h - 9, 12, '#c9cdcc', false);
}

function gauge(g: CanvasRenderingContext2D, x: number, y: number, r: number, unit: string, at: number) {
  disc(g, x, y, r + 7, '#5d6265');
  disc(g, x, y, r + 3, '#0f1011');
  disc(g, x, y, r, '#eef0ea');
  g.strokeStyle = '#23282a';
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI * (0.75 + (1.5 * i) / 24), k = i % 4 ? 0.88 : 0.78;
    g.lineWidth = i % 4 ? 1.5 : 3;
    g.beginPath();
    g.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
    g.lineTo(x + Math.cos(a) * r * 0.96, y + Math.sin(a) * r * 0.96);
    g.stroke();
    if (i % 4 === 0) ink(g, String(i / 2), x + Math.cos(a) * r * 0.6 - 5, y + Math.sin(a) * r * 0.6 + 5, 12, '#23282a');
  }
  ink(g, unit, x - 11, y + r * 0.62, 12, '#23282a');
  for (const [a, c] of [[at, '#b3271f'], [at - 0.12, '#1b1e20']] as const) {
    const t = Math.PI * (0.75 + 1.5 * a);
    g.strokeStyle = c;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x - Math.cos(t) * 9, y - Math.sin(t) * 9);
    g.lineTo(x + Math.cos(t) * r * 0.8, y + Math.sin(t) * r * 0.8);
    g.stroke();
  }
  disc(g, x, y, 5, '#2a2d2f');
}

const PW = 2048, PH = 288; // 2.8 m x 0.394 m: 731 px a metre
/** The sloping panel; x from the cab's left wall (the driver's left) to its right. `lit`: what shines. */
function panelTex(lit: boolean) {
  return canvasTex(PW, PH, (g) => {
    g.fillStyle = lit ? '#000' : '#141618';
    g.fillRect(0, 0, PW, PH);
    if (!lit) {
      const r = rng(5);
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = `rgba(255,255,255,${r() * 0.05})`;
        g.fillRect(r() * PW, r() * PH, 2, 2);
      }
      plate(g, 60, 26, 330, 236);
      gauge(g, 150, 118, 62, 'bar', 0.72);
      gauge(g, 300, 118, 62, 'kPa', 0.58);
      ink(g, '공기압력계', 92, 214, 14);
      ink(g, '제동통', 276, 214, 14);
      plate(g, 402, 26, 120, 236, '객실방송');
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) disc(g, 422 + i * 10, 56 + j * 10, 2.6, '#3b3f41');
      plate(g, 800, 26, 330, 236, '출입문 · 제동');
      plate(g, 1150, 8, 408, 272);
      plate(g, 1580, 8, 408, 272);
      g.fillStyle = '#cfd8b8';
      g.fillRect(414, 140, 96, 26);
      ink(g, '편성 207', 420, 160, 19, '#1d2420');
    }
    // clock
    g.fillStyle = lit ? '#2a0503' : '#1a0b0a';
    g.fillRect(414, 178, 96, 36);
    ink(g, '15:51', 424, 206, 28, lit ? '#ff5038' : '#7a2018');
    // the train's status screen
    {
      const x = 1178, y = 32, w = 352, h = 222;
      g.fillStyle = '#0d2430';
      g.fillRect(x, y, w, h);
      g.fillStyle = '#1f4c63';
      g.fillRect(x, y, w, 26);
      ink(g, '운전 상태', x + 10, y + 19, 17, '#dfeef2');
      ink(g, 'AC/DC 1500V', x + 226, y + 19, 15, '#dfeef2');
      for (let c = 0; c < 10; c++) {
        g.fillStyle = '#9fd0a0';
        g.fillRect(x + 12 + c * 33, y + 40, 29, 20);
        ink(g, String(c), x + 22 + c * 33, y + 55, 14, '#0d2430');
        for (let k = 0; k < 4; k++) {
          g.fillStyle = k === 3 && c % 3 ? '#c9b45a' : '#5fae72';
          g.fillRect(x + 12 + c * 33, y + 66 + k * 23, 29, 18);
        }
      }
      ['주행', '출입문', '냉방', '방송', '고장'].forEach((s, i) => {
        g.fillStyle = i === 0 ? '#3f86a6' : '#28566c';
        g.fillRect(x + 10 + i * 68, y + 178, 62, 34);
        ink(g, s, x + 18 + i * 68, y + 201, 17, '#e8f3f5');
      });
    }
    // the platform cameras, four pictures
    {
      const x0 = 1606, y0 = 32, w = 174, h = 109, r = rng(12);
      for (let q = 0; q < 4; q++) {
        const x = x0 + (q % 2) * (w + 4), y = y0 + (q >> 1) * (h + 4);
        const sky = g.createLinearGradient(x, y, x, y + h);
        sky.addColorStop(0, '#aeb7ba');
        sky.addColorStop(1, '#6d7679');
        g.fillStyle = sky;
        g.fillRect(x, y, w, h);
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        const f = q % 2 ? 1 : -1, vx = x + w / 2 + f * 34, vy = y + 34;
        const wedge = (a: number, b: number, col: string) => {
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(vx, vy);
          g.lineTo(a, y + h + 30);
          g.lineTo(b, y + h + 30);
          g.fill();
        };
        wedge(vx - f * 20, vx - f * 260, '#c4c6bd');
        wedge(vx - f * 20, vx - f * 42, '#c9a63e');
        g.fillStyle = '#8b979c';
        g.beginPath();
        g.moveTo(vx, vy - 14);
        g.lineTo(vx + f * 190, y - 40);
        g.lineTo(vx + f * 190, y + h + 40);
        g.lineTo(vx, vy + 8);
        g.fill();
        for (let i = 0; i < 9; i++) {
          const k = 0.12 + r() * 0.8, px = vx - f * (12 + k * 95 * r()), py = vy + 8 + k * 52;
          g.fillStyle = ['#2b2f36', '#5a4b45', '#3b4a5e', '#7a7468'][Math.floor(r() * 4)];
          g.fillRect(px, py - 34 * k, 10 * k, 32 * k);
          disc(g, px + 5 * k, py - 37 * k, 4.4 * k, '#caa58d');
        }
        g.restore();
        ink(g, `승강장 ${q + 1}`, x + 6, y + 16, 12, '#f3f4ee');
      }
    }
    if (lit) {
      g.globalAlpha = 0.35;
      g.fillStyle = '#000';
      g.fillRect(1150, 0, 900, PH);
      g.globalAlpha = 1;
    }
  }, !lit);
}

/** The desk's top (2.8 m x 0.37 m): the controller's slot plate before the driver, small plates, a worn edge. */
function deskTex() {
  return canvasTex(2048, 272, (g) => {
    g.fillStyle = '#1b1d1f';
    g.fillRect(0, 0, 2048, 272);
    const r = rng(8);
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`;
      g.fillRect(r() * 2048, r() * 272, 3, 2);
    }
    plate(g, 560, 20, 150, 210, '방송 · 비상');
    plate(g, 800, 14, 260, 226);
    g.fillStyle = '#050606';
    g.fillRect(880, 34, 26, 170);
    [['P4', 44], ['P3', 66], ['P2', 88], ['P1', 110], ['N', 134], ['B', 160], ['EB', 200]].forEach(([s, y]) => ink(g, s as string, 916, y as number, 15, s === 'EB' ? '#d8553f' : '#d6dad8'));
    ink(g, '전', 1000, 52, 16);
    ink(g, '중', 1000, 92, 16);
    ink(g, '후', 1000, 132, 16);
    plate(g, 1080, 20, 190, 210, '출입문');
    g.fillStyle = 'rgba(150,154,156,0.75)';
    g.fillRect(0, 258, 2048, 14);
    g.fillStyle = '#efeee6';
    g.fillRect(1420, 40, 150, 200);
    g.fillStyle = '#41464a';
    for (let y = 60; y < 225; y += 13) g.fillRect(1434, y, 70 + r() * 50, 4);
    ink(g, '운행표', 1460, 56, 14, '#222');
  }, true);
}

/** The side wall, 2.3 m x 2.15 m, its door towards the back. */
function wallTex() {
  return canvasTex(768, 720, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 720);
    grd.addColorStop(0, '#dcdedb');
    grd.addColorStop(1, '#c3c6c3');
    g.fillStyle = grd;
    g.fillRect(0, 0, 768, 720);
    const r = rng(3);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = `rgba(60,62,60,${r() * 0.05})`;
      g.fillRect(r() * 768, r() * 720, 20 + r() * 60, 2);
    }
    // the door: a stainless frame, a grab rail, its lock
    g.strokeStyle = '#8f9698';
    g.lineWidth = 12;
    g.strokeRect(108, 40, 252, 676);
    g.strokeStyle = 'rgba(70,74,76,0.7)';
    g.lineWidth = 3;
    g.strokeRect(124, 56, 220, 660);
    g.fillStyle = '#7f8688';
    g.fillRect(306, 440, 16, 90);
    g.fillStyle = '#2c3032';
    g.fillRect(298, 410, 34, 26);
    // a box of switches and the intercom ahead of it
    g.fillStyle = '#b9bdba';
    g.fillRect(390, 300, 74, 120);
    g.strokeStyle = 'rgba(70,74,76,0.6)';
    g.strokeRect(390, 300, 74, 120);
    disc(g, 412, 330, 11, '#a8362b');
    disc(g, 442, 330, 11, '#3d7f4c');
    disc(g, 412, 364, 11, '#c7a23a');
    disc(g, 442, 364, 11, '#d6d8d4');
    ink(g, '출입문', 400, 408, 16, '#333');
    g.fillStyle = 'rgba(60,64,66,0.4)';
    g.fillRect(0, 640, 768, 3);
  }, true);
}

/** Cupboards on the back wall, their louvres, warning plates and papers. */
function boardTex() {
  return canvasTex(512, 1024, (g) => {
    g.fillStyle = '#d3d5d2';
    g.fillRect(0, 0, 512, 1024);
    g.strokeStyle = 'rgba(70,74,76,0.75)';
    g.lineWidth = 4;
    for (const [x, y, w, h] of [[14, 14, 484, 250], [14, 278, 236, 420], [262, 278, 236, 420], [14, 712, 484, 298]]) {
      g.strokeRect(x, y, w, h);
      disc(g, x + w - 22, y + h / 2, 8, '#7d8486');
    }
    g.fillStyle = 'rgba(60,64,66,0.55)';
    for (let y = 860; y < 980; y += 14) g.fillRect(60, y, 392, 5);
    g.fillStyle = '#e0b83c';
    g.fillRect(60, 330, 130, 44);
    ink(g, '고압주의', 74, 361, 24, '#22241f');
    g.fillStyle = '#f3f2ec';
    g.fillRect(292, 320, 150, 210);
    g.fillStyle = '#50575b';
    for (let y = 352; y < 515; y += 15) g.fillRect(306, y, 60 + ((y * 37) % 62), 5);
    ink(g, '운전 취급', 312, 342, 17, '#28434f');
    ink(g, '배전반', 60, 60, 24, '#3a4043');
  }, true);
}

function moquette() {
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = '#1f5e69';
    g.fillRect(0, 0, 128, 128);
    const r = rng(17);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '12,40,48' : '58,128,136'},0.5)`;
      g.fillRect(r() * 128, r() * 128, 2, 3);
    }
    for (let y = 8; y < 128; y += 16) for (let x = 8 + ((y >> 4) % 2) * 8; x < 128; x += 16) disc(g, x, y, 2.2, '#a9c8bd');
  }, true);
  t.repeat.set(3, 3);
  return t;
}

/** Ribbed grey rubber. */
function floorTex() {
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = '#6a7072';
    g.fillRect(0, 0, 128, 128);
    const r = rng(29);
    for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) disc(g, x + 8, y + 8, 4.5, r() < 0.5 ? '#7b8284' : '#747b7d');
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(30,32,33,${r() * 0.18})`;
      g.fillRect(r() * 128, r() * 128, 4, 3);
    }
  }, true);
  t.repeat.set(7, 6);
  return t;
}

export class CabRoom {
  readonly group = new THREE.Group();
  private lever = new THREE.Group();
  private dmi: THREE.CanvasTexture;
  private shown = '';

  constructor() {
    this.group.name = 'driver cab';
    this.group.visible = false;
    const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    const wall = std({ map: wallTex(), roughness: 0.55 });
    const board = std({ map: boardTex(), roughness: 0.55 });
    const floor = std({ map: floorTex(), roughness: 0.9 });
    const black = std({ map: deskTex(), roughness: 0.55 });
    const panel = std({ map: panelTex(false), emissiveMap: panelTex(true), emissive: 0xffffff, emissiveIntensity: 0.75, roughness: 0.5 });
    const cloth = std({ map: moquette(), roughness: 0.95 });
    const steel = std({ map: board.map, color: 0x9aa0a2, roughness: 0.35, metalness: 0.7 });
    const glass = std({ color: 0x93a6a6, roughness: 0.04, transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
    const lamp = std({ color: 0xffffff, emissive: 0xfff6e6, emissiveIntensity: 0.9 });
    const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (m: THREE.Material, g: THREE.BufferGeometry) => {
      const h = g.index ? g.toNonIndexed() : g;
      parts.set(m, [...(parts.get(m) ?? []), h]);
    };
    const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, l: number, rx = 0) => {
      const g = new THREE.BoxGeometry(w, h, l);
      if (rx) g.rotateX(rx);
      g.translate(x, y, z);
      add(m, g);
    };
    /** Four corners seen from the front: top left, top right, bottom left, bottom right; texture box. */
    const quad = (m: THREE.Material, c: number[][], uv = [0, 0, 1, 1]) => {
      const g = new THREE.BufferGeometry();
      const [a, b, d, e] = c;
      g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...d, ...b, ...d, ...e, ...b], 3));
      const [u0, v0, u1, v1] = uv;
      g.setAttribute('uv', new THREE.Float32BufferAttribute([u0, v1, u0, v0, u1, v1, u0, v0, u1, v0, u1, v1], 2));
      g.computeVertexNormals();
      add(m, g);
    };
    const W = CAB_HW, z0 = CAB_Z0, D = Z1 - z0;

    // floor, ceiling with its lamp, the passage from the car lined in the wall's white
    box(floor, 0, -0.02, (z0 - 0.4 + Z1) / 2, 2 * W, 0.045, D + 0.4);
    quad(wall, [[W, CAB_H, z0], [-W, CAB_H, z0], [W, CAB_H, Z1], [-W, CAB_H, Z1]], [0.62, 0.92, 0.98, 0.99]);
    box(lamp, -0.35, CAB_H - 0.012, z0 + 0.75, 0.62, 0.02, 0.16);
    for (const s of [-1, 1]) box(steel, s * (GANG_HW + 0.012), GANG_H / 2, z0 - 0.18, 0.03, GANG_H, 0.42);
    box(steel, 0, GANG_H + 0.012, z0 - 0.18, 2 * GANG_HW + 0.05, 0.03, 0.42);

    // back wall: cupboards behind the driver standing out into the cab, a flat board by the door
    const back = (x0: number, x1: number, y0: number, y1: number, z: number, uv: number[]) => quad(board, [[x0, y1, z], [x1, y1, z], [x0, y0, z], [x1, y0, z]], uv);
    back(GANG_HW, W, 0, CAB_H, z0 + 0.24, [0, 0, 1, 1]);
    quad(board, [[GANG_HW, CAB_H, z0], [GANG_HW, CAB_H, z0 + 0.24], [GANG_HW, 0, z0], [GANG_HW, 0, z0 + 0.24]], [0.05, 0.02, 0.2, 0.98]);
    back(-W, -GANG_HW, 0, CAB_H, z0 + 0.02, [0, 0, 1, 1]);
    back(-GANG_HW, GANG_HW, GANG_H, CAB_H, z0 + 0.02, [0.05, 0.76, 0.95, 0.98]);
    // (the instructor's folding seat and the extinguisher on that side)
    box(cloth, -1.0, 0.86, z0 + 0.07, 0.4, 0.36, 0.05);
    const ext = std({ map: board.map, color: 0xb03328, roughness: 0.4 });
    {
      const g = new THREE.CylinderGeometry(0.075, 0.075, 0.4, 14);
      g.translate(-1.28, 0.22, z0 + 0.14);
      add(ext, g);
      const n = new THREE.CylinderGeometry(0.02, 0.035, 0.1, 8);
      n.translate(-1.28, 0.47, z0 + 0.14);
      add(steel, n);
    }

    // side walls round the door's window and the quarter light ahead of it
    const wins: [number, number, number, number][] = [[0.42, 0.98, 0.98, 1.88], [1.42, 1.9, 1.02, 1.86]];
    for (const s of [-1, 1]) {
      const x = s * W;
      const piece = (a: number, b: number, y0: number, y1: number) => {
        const P = (q: number, y: number) => [x, y, z0 + q];
        const uv = (q: number) => q / D;
        if (s > 0) quad(wall, [P(a, y1), P(b, y1), P(a, y0), P(b, y0)], [uv(a), y0 / CAB_H, uv(b), y1 / CAB_H]);
        else quad(wall, [P(b, y1), P(a, y1), P(b, y0), P(a, y0)], [uv(b), y0 / CAB_H, uv(a), y1 / CAB_H]);
      };
      const ys = [0, 0.98, 1.02, 1.86, 1.88, CAB_H];
      for (let i = 0; i < ys.length - 1; i++) {
        let a = 0;
        for (const [wa, wb, y0, y1] of wins) {
          if (ys[i] < y0 - 1e-3 || ys[i + 1] > y1 + 1e-3) continue;
          piece(a, wa, ys[i], ys[i + 1]);
          a = wb;
        }
        piece(a, D, ys[i], ys[i + 1]);
      }
      for (const [a, b, y0, y1] of wins) {
        const m = (a + b) / 2, h = (y0 + y1) / 2;
        for (const y of [y0, y1]) box(steel, x + s * 0.01, y, z0 + m, 0.05, 0.025, b - a + 0.03);
        for (const q of [a, b]) box(steel, x + s * 0.01, h, z0 + q, 0.05, y1 - y0, 0.025);
        const g = new THREE.PlaneGeometry(b - a, y1 - y0);
        g.rotateY(s > 0 ? -Math.PI / 2 : Math.PI / 2);
        g.translate(x + s * 0.02, h, z0 + m);
        add(glass, g);
      }
      // a grab rail beside the door
      const rail = new THREE.CylinderGeometry(0.014, 0.014, 0.75, 8);
      rail.translate(x - s * 0.06, 1.25, z0 + 1.2);
      add(steel, rail);
    }

    // the windscreen: raked, from wall to wall; pillars, header, the blind's roll, the wiper outside
    const yS = 1.03, yT = 1.93, zS = Z1 - 0.03, zT = Z1 - 0.3, WX = W - 0.1;
    quad(glass, [[WX, yT, zT], [-WX, yT, zT], [WX, yS, zS], [-WX, yS, zS]]);
    const tilt = Math.atan2(zS - zT, yT - yS), len = Math.hypot(zS - zT, yT - yS);
    for (const s of [-1, 1]) box(wall, s * (W - 0.05), (yS + yT) / 2, (zS + zT) / 2, 0.13, len + 0.04, 0.12, -tilt);
    box(wall, 0, (yT + CAB_H) / 2 + 0.02, zT - 0.02, 2 * W, CAB_H - yT + 0.06, 0.2);
    {
      const roll = new THREE.CylinderGeometry(0.045, 0.045, 2 * WX - 0.1, 12);
      roll.rotateZ(Math.PI / 2);
      roll.translate(0, yT - 0.02, zT - 0.13);
      add(black, roll);
      box(black, 0, yT - 0.12, zT - 0.07, 2 * WX - 0.12, 0.16, 0.006, -tilt);
      const wiper = new THREE.BoxGeometry(0.02, 0.62, 0.012);
      wiper.rotateZ(0.95);
      wiper.rotateX(-tilt);
      wiper.translate(-0.42, yS + 0.24, zS - 0.02);
      add(black, wiper);
      // the hung screen of the public address over the driver's left, cupboards over the right
      box(steel, 1.08, 1.86, zT - 0.36, 0.42, 0.24, 0.26);
      box(wall, -0.72, 2.02, zT - 0.34, 1.1, 0.24, 0.42);
    }

    // the desk: body with a knee hole before the seat, the top, the sloping panel, the hood
    const e0 = CAB_DESK, e1 = e0 + 0.36, p1 = e1 + 0.24, yD = 0.76, yB = 0.82, yP = 1.06;
    const kx0 = CAB_SEAT[0] - 0.42, kx1 = CAB_SEAT[0] + 0.42;
    for (const [a, b] of [[-W, kx0], [kx1, W]]) quad(black, [[b, yD, e0 + 0.03], [a, yD, e0 + 0.03], [b, 0, e0 + 0.06], [a, 0, e0 + 0.06]], [0.1, 0.05, 0.25, 0.6]);
    quad(black, [[kx1, yD, e0 + 0.52], [kx0, yD, e0 + 0.52], [kx1, 0, e0 + 0.52], [kx0, 0, e0 + 0.52]], [0.1, 0.05, 0.2, 0.6]);
    quad(black, [[kx1, yD, e0 + 0.03], [kx1, yD, e0 + 0.52], [kx1, 0, e0 + 0.06], [kx1, 0, e0 + 0.52]], [0.1, 0.05, 0.2, 0.6]);
    quad(black, [[kx0, yD, e0 + 0.52], [kx0, yD, e0 + 0.03], [kx0, 0, e0 + 0.52], [kx0, 0, e0 + 0.06]], [0.1, 0.05, 0.2, 0.6]);
    box(black, 0, yD - 0.02, e0 + 0.02, 2 * W, 0.045, 0.05);
    quad(black, [[W, yB, e1], [-W, yB, e1], [W, yD, e0], [-W, yD, e0]]);
    // (the two screens on the right stand higher, under a hood)
    const hx = -0.18, up = 0.1;
    const U = (x: number) => (W - x) / (2 * W);
    quad(panel, [[W, yP, p1], [hx, yP, p1], [W, yB, e1], [hx, yB, e1]], [0, 0, U(hx), 1]);
    quad(panel, [[hx, yP + up, p1 - 0.03], [-W, yP + up, p1 - 0.03], [hx, yB, e1 - 0.02], [-W, yB, e1 - 0.02]], [U(hx), 0, 1, 1]);
    quad(black, [[hx, yP + up, p1 + 0.2], [hx, yP + up, p1 - 0.03], [hx, yB, p1 + 0.2], [hx, yB, e1 - 0.02]], [0.1, 0.05, 0.2, 0.4]);
    quad(black, [[W, yP - 0.03, Z1], [hx, yP - 0.03, Z1], [W, yP, p1], [hx, yP, p1]], [0.1, 0.05, 0.4, 0.4]);
    quad(black, [[hx, yP, Z1], [-W, yP, Z1], [hx, yP + up, p1 - 0.03], [-W, yP + up, p1 - 0.03]], [0.1, 0.05, 0.4, 0.4]);

    // buttons: lit caps in their rings on the panel and the desk
    const caps: Record<string, THREE.Material> = {};
    for (const [k, c] of Object.entries({ r: 0xc23a2c, g: 0x3f9a58, y: 0xd8ac38, w: 0xe2e4de })) caps[k] = std({ map: board.map, color: c, emissive: c, emissiveIntensity: 0.25, roughness: 0.35 });
    const onPanel = (x: number, k: number): [number, number, number] => [x, yB + (yP - yB) * k, e1 + (p1 - e1) * k];
    const onDesk = (x: number, k: number): [number, number, number] => [x, yD + (yB - yD) * k, e0 + (e1 - e0) * k];
    const pt = Math.atan2(yP - yB, p1 - e1), dt = Math.atan2(yB - yD, e1 - e0);
    const button = (c: string, p: [number, number, number], a: number, r = 0.015) => {
      for (const [m, q, h] of [[steel, r + 0.006, 0.012], [caps[c], r, 0.026]] as const) {
        const g = new THREE.CylinderGeometry(q, q, h, 14);
        g.rotateX(-a);
        g.translate(p[0], p[1] + 0.004, p[2]);
        add(m, g);
      }
    };
    ['r', 'y', 'y', 'g', 'w', 'r', 'g', 'y', 'g', 'w'].forEach((c, i) => button(c, onPanel(0.27 - (i % 5) * 0.082, 0.7 - Math.floor(i / 5) * 0.36), pt));
    ['g', 'g', 'w', 'r', 'r', 'w'].forEach((c, i) => button(c, onDesk(-0.12 - (i % 3) * 0.075, 0.68 - Math.floor(i / 3) * 0.36), dt, 0.017));
    button('r', onDesk(0.57, 0.6), dt, 0.028);
    button('y', onDesk(0.49, 0.3), dt, 0.014);
    // the microphone on its bent stalk
    {
      const curve = new THREE.CatmullRomCurve3([[0.86, 0.8, e0 + 0.3], [0.86, 0.96, e0 + 0.28], [0.8, 1.04, e0 + 0.18], [0.74, 1.05, e0 + 0.08]].map((p) => new THREE.Vector3(...(p as [number, number, number]))));
      add(steel, new THREE.TubeGeometry(curve, 14, 0.007, 7));
      const m = new THREE.CapsuleGeometry(0.016, 0.03, 4, 8);
      m.rotateX(Math.PI / 2);
      m.translate(0.735, 1.05, e0 + 0.06);
      add(black, m);
    }

    // the seat: a post, the cushion, the back with its headrest, arm rests
    {
      const [x, , z] = CAB_SEAT;
      const post = new THREE.CylinderGeometry(0.06, 0.16, 0.38, 14);
      post.translate(x, 0.19, z);
      add(steel, post);
      const pad = (w: number, h: number, l: number, px: number, py: number, pz: number, rx = 0) => {
        const g = new THREE.BoxGeometry(w, h, l, 6, 4, 6), p = g.getAttribute('position');
        // (rounded off: pulled in towards the corners)
        for (let i = 0; i < p.count; i++) {
          const a = Math.abs(p.getX(i) / (w / 2)), b = Math.abs(p.getY(i) / (h / 2)), c = Math.abs(p.getZ(i) / (l / 2));
          const k = 1 - 0.07 * (a * a * b * b + b * b * c * c + a * a * c * c);
          p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
        }
        g.computeVertexNormals();
        if (rx) g.rotateX(rx);
        g.translate(px, py, pz);
        add(cloth, g);
      };
      pad(0.5, 0.12, 0.5, x, 0.46, z + 0.02);
      pad(0.48, 0.6, 0.11, x, 0.82, z - 0.25, -0.12);
      pad(0.28, 0.16, 0.09, x, 1.2, z - 0.31, -0.12);
      for (const s of [-1, 1]) box(black, x + s * 0.28, 0.69, z - 0.05, 0.05, 0.035, 0.3);
    }
    for (const [m, list] of parts) {
      const g = mergeGeometries(list, false);
      if (!g) continue;
      const mesh = new THREE.Mesh(g, m);
      mesh.frustumCulled = false;
      if (m === glass) mesh.renderOrder = 3;
      this.group.add(mesh);
    }

    // the master controller, standing in its slot (setLever tips it)
    {
      const p = onDesk(W - 893 / 731, 0.42);
      this.lever.position.set(p[0], p[1] - 0.03, p[2]);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.13, 0.03).translate(0, 0.075, 0), steel);
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.07, 5, 10).rotateZ(Math.PI / 2).translate(0, 0.15, 0), black);
      this.lever.add(stem, grip);
      this.group.add(this.lever);
      const q = onDesk(0.06, 0.55);
      const rev = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.035, 12), black);
      rev.position.set(q[0], q[1] + 0.02, q[2]);
      this.group.add(rev);
    }
    // the speed display before him
    {
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      this.dmi = new THREE.CanvasTexture(c);
      this.dmi.colorSpace = THREE.SRGBColorSpace;
      const m = std({ map: this.dmi, emissiveMap: this.dmi, emissive: 0xffffff, emissiveIntensity: 0.8, roughness: 0.4 });
      const g = new THREE.PlaneGeometry(0.32, 0.32);
      const mesh = new THREE.Mesh(g, m);
      const p = onPanel(CAB_SEAT[0] + 0.07, 0.5);
      mesh.position.set(p[0], p[1] + 0.004, p[2] - 0.004);
      mesh.rotation.set(-(Math.PI / 2 - pt), Math.PI, 0, 'YXZ');
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.show(0, 80, true);
  }

  /** The controller: +1 full power (pushed away), 0 coasting, -1 full brake. */
  setLever(k: number) {
    this.lever.rotation.x = k * 0.42;
  }

  /** The speed display: km/h, the limit in force, the doors shut. */
  show(kmh: number, limit: number, shut: boolean) {
    const n = Math.round(kmh), key = `${n}|${limit}|${shut}`;
    if (key === this.shown) return;
    this.shown = key;
    const c = this.dmi.image as HTMLCanvasElement, g = c.getContext('2d')!;
    g.fillStyle = '#0b0d0e';
    g.fillRect(0, 0, 256, 256);
    const over = n > limit;
    for (let i = 0; i <= 50; i++) {
      const a = Math.PI * (0.75 + (1.5 * i) / 50), v = i * 2, on = v <= n;
      disc(g, 128 + Math.cos(a) * 96, 124 + Math.sin(a) * 96, 4.4, on ? (v > limit ? '#e2523a' : '#76c98a') : v > limit ? '#4a1d18' : '#24342a');
      if (i % 10 === 0) ink(g, String(v), 128 + Math.cos(a) * 72 - (v > 99 ? 13 : 9), 130 + Math.sin(a) * 72, 15, '#c8cdca');
    }
    g.textAlign = 'center';
    ink(g, String(n), 128, 144, 58, over ? '#ff7058' : '#f2f4ef');
    ink(g, 'km/h', 128, 168, 16, '#a9b0ad', false);
    ink(g, `제한 ${limit}`, 128, 214, 18, '#d8b65a');
    ink(g, shut ? '문 닫힘' : '문 열림', 128, 240, 18, shut ? '#76c98a' : '#e2523a');
    g.textAlign = 'left';
    this.dmi.needsUpdate = true;
  }
}
