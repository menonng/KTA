// The faces of the distribution cabinets on the pavement (지상 배전함): the model is a plain grey
// block on the sides people pass. Two steel doors with louvres, hinges and a sunk handle, a warning
// plate, a number plate, and what gathers on such a box in a shopping street: flyers, torn paper,
// stickers and a marker scrawl. Notices are made up; one texture for all boxes, drawn after loading.
import * as THREE from 'three';

const W = 768, H = 512;

function rnd(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One side: x0 its left edge in the sheet, w its width; `doors` 2 or 0. */
function side(g: CanvasRenderingContext2D, x0: number, w: number, doors: number, r: () => number) {
  g.save();
  g.beginPath();
  g.rect(x0, 0, w, H);
  g.clip();
  g.fillStyle = '#8f988f';
  g.fillRect(x0, 0, w, H);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(20,26,22,0.06)';
    g.fillRect(x0 + r() * w, r() * H, 1 + r() * 14, 1 + r() * 2);
  }
  // runs of dirt from the top, splashes and rust at the foot
  for (let i = 0; i < w / 9; i++) {
    const x = x0 + r() * w, l = 40 + r() * 260, gr = g.createLinearGradient(0, 0, 0, l);
    gr.addColorStop(0, 'rgba(40,42,36,0.22)');
    gr.addColorStop(1, 'rgba(40,42,36,0)');
    g.fillStyle = gr;
    g.fillRect(x, 0, 2 + r() * 6, l);
  }
  const foot = g.createLinearGradient(0, H, 0, H - 120);
  foot.addColorStop(0, 'rgba(48,40,30,0.55)');
  foot.addColorStop(1, 'rgba(48,40,30,0)');
  g.fillStyle = foot;
  g.fillRect(x0, H - 120, w, 120);
  const louvres = (x: number, y: number, lw: number, n: number) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = 'rgba(18,22,20,0.75)';
      g.fillRect(x, y + k * 11, lw, 5);
      g.fillStyle = 'rgba(225,232,225,0.5)';
      g.fillRect(x, y + k * 11 + 5, lw, 2);
    }
  };
  if (doors) {
    const m = 20, dw = (w - m * 2) / doors;
    for (let d = 0; d < doors; d++) {
      const x = x0 + m + d * dw;
      g.strokeStyle = 'rgba(16,20,18,0.8)';
      g.lineWidth = 4;
      g.strokeRect(x + 2, 24, dw - 4, H - 66);
      g.strokeStyle = 'rgba(230,236,230,0.35)';
      g.lineWidth = 2;
      g.strokeRect(x + 6, 28, dw - 12, H - 74);
      louvres(x + dw * 0.2, 50, dw * 0.6, 5);
      louvres(x + dw * 0.2, H - 120, dw * 0.6, 5);
      for (const y of [80, H / 2, H - 100]) {
        g.fillStyle = '#6f776f';
        g.fillRect(d ? x + dw - 9 : x + 1, y, 8, 34);
      }
    }
    const hx = x0 + m + dw - 34;
    g.fillStyle = '#2b2f2d';
    g.fillRect(hx, H / 2 - 30, 20, 66);
    g.fillStyle = '#b9bdb8';
    g.fillRect(hx + 6, H / 2 - 24, 8, 44);
  } else louvres(x0 + w * 0.2, 60, w * 0.6, 7);
  g.restore();
}

function notices(g: CanvasRenderingContext2D, r: () => number) {
  const paper = (x: number, y: number, w: number, h: number, c: string, f: () => void) => {
    g.save();
    g.translate(x + w / 2, y + h / 2);
    g.rotate((r() - 0.5) * 0.07);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(-w / 2 + 2, -h / 2 + 3, w, h);
    g.fillStyle = c;
    g.fillRect(-w / 2, -h / 2, w, h);
    f();
    g.restore();
  };
  const text = (t: string, y: number, px: number, c: string, weight = 700) => {
    g.fillStyle = c;
    g.font = `${weight} ${px}px 'Pretendard', 'Noto Sans KR', sans-serif`;
    g.textAlign = 'center';
    g.fillText(t, 0, y);
  };
  paper(66, 128, 118, 76, '#e6c63a', () => {
    text('위험', -8, 28, '#20211f', 900);
    text('고압 접근 금지', 16, 14, '#20211f');
    text('관리번호 5-1127', 32, 10, '#20211f', 500);
  });
  paper(300, 150, 92, 124, '#efece2', () => {
    text('방 있음', -28, 21, '#26456f', 900);
    text('보증금 500 · 월 45', -4, 9, '#333');
    g.strokeStyle = '#777';
    for (let i = -4; i <= 4; i++) g.strokeRect(i * 10 - 5, 36, 10, 24);
  });
  paper(405, 210, 80, 108, '#b7532f', () => {
    text('LIVE', -16, 26, '#f4e9d0', 900);
    text('금요일 밤 8시', 8, 11, '#f4e9d0');
    text('지하 1층', 26, 11, '#f4e9d0');
  });
  // where older ones were torn off
  for (const [x, y, w, h] of [[70, 236, 90, 110], [330, 300, 70, 40], [610, 220, 80, 100]]) {
    g.fillStyle = 'rgba(226,224,214,0.7)';
    g.beginPath();
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2, q = 0.32 + 0.2 * r();
      g.lineTo(x + w / 2 + Math.cos(a) * w * q, y + h / 2 + Math.sin(a) * h * q);
    }
    g.fill();
  }
  for (const [x, y, c] of [[232, 330, '#2f6b62'], [462, 118, '#e9e4d6'], [600, 170, '#7a3a52'], [676, 330, '#d6a13c']] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, 13 + r() * 7, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(22,24,30,0.7)';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(560, 400);
  g.bezierCurveTo(580, 330, 610, 420, 625, 360);
  g.bezierCurveTo(640, 320, 660, 420, 690, 372);
  g.stroke();
}

/** The four sides of a box with the given bounds, a hair off its faces. */
export function powerboxFaces(b: THREE.Box3): { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial } {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!, r = rnd(4127);
  side(g, 0, 512, 2, r);
  side(g, 512, 256, 0, r);
  notices(g, r);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const o = 0.004, u = 512 / W, y0 = b.min.y + 0.05, y1 = b.max.y - 0.02;
  const quad = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number, u0: number, u1: number) => {
    const k = pos.length / 3;
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az);
    for (let i = 0; i < 4; i++) nor.push(nx, 0, nz);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const { min: a, max: z } = b;
  quad(a.x, z.z + o, z.x, z.z + o, 0, 1, 0, u);
  quad(z.x, a.z - o, a.x, a.z - o, 0, -1, 0, u);
  quad(z.x + o, z.z, z.x + o, a.z, 1, 0, u, 1);
  quad(a.x - o, a.z, a.x - o, z.z, -1, 0, u, 1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  return { geo, mat: new THREE.MeshStandardMaterial({ map, roughness: 0.6, metalness: 0.15 }) };
}
