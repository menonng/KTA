// The painted textures of ground-level stations (render/surfaceplan.ts, greathall.ts), each its own
// canvas: colours and patterns read off photographs (Wikimedia Commons, looked at only).
import * as THREE from 'three';
import { rng } from './station';
import { lazyCanvasTexture } from './bmtex';

type Ctx = CanvasRenderingContext2D;
export const tex = (w: number, h: number, seed: number, draw: (g: Ctx, r: () => number) => void) => {
  const t = lazyCanvasTexture(w, h, (g) => draw(g, rng(seed)));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
export const speck = (g: Ctx, r: () => number, w: number, h: number, n: number, dark: string, light: string) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.5 ? dark : light;
    g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
};

/** Soffit over the platforms, 6 x 6 m: pale metal panels 1.5 m wide with dark joints, a lamp row's trough. */
export const soffitTex = () => tex(512, 512, 811, (g, r) => {
  g.fillStyle = '#5c605f';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
    const l = 196 + r() * 14;
    g.fillStyle = `rgb(${l},${l + 2},${l})`;
    g.fillRect(i * 128 + 3, j * 64 + 2, 122, 60);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(i * 128 + 3, j * 64 + 2, 122, 2);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(90,84,70,${0.05 + r() * 0.08})`;
    g.beginPath();
    g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 8 + r() * 20, r() * 3, 0, 7);
    g.fill();
  }
});
/** Platform edge strip, 1.2 m across by 3 m along: coping stone, white line, warning blocks. */
export const edgeTex = () => tex(256, 640, 827, (g, r) => {
  const px = 256 / 1.2;
  g.fillStyle = '#b3b4af';
  g.fillRect(0, 0, 256, 640);
  g.fillStyle = 'rgba(70,72,70,0.5)';
  for (let j = 0; j < 640; j += 128) g.fillRect(0, j, 0.55 * px, 2);
  g.fillStyle = '#ecece6';
  g.fillRect(0.45 * px, 0, 0.12 * px, 640);
  const b = 0.3 * px;
  for (let j = 0; j < 10; j++) {
    g.fillStyle = `rgb(${214 + r() * 14},${166 + r() * 12},${38 + r() * 14})`;
    g.fillRect(0.75 * px, j * b + 1, b - 2, b - 2);
    g.fillStyle = 'rgba(120,84,10,0.55)';
    for (let a = 0; a < 6; a++) for (let c = 0; c < 6; c++) {
      g.beginPath();
      g.arc(0.75 * px + (a + 0.5) * (b / 6), (j + (c + 0.5) / 6) * b, 2.6, 0, 7);
      g.fill();
    }
  }
  speck(g, r, 256, 640, 900, 'rgba(50,50,46,0.15)', 'rgba(255,255,255,0.12)');
});
/** Precast platform edge and wall foot, 4 x 1.4 m: concrete with a shadowed lip and rust runs. */
export const concreteTex = () => tex(512, 256, 829, (g, r) => {
  g.fillStyle = '#9d9c95';
  g.fillRect(0, 0, 512, 256);
  speck(g, r, 512, 256, 3000, 'rgba(70,68,62,0.2)', 'rgba(210,208,200,0.2)');
  g.fillStyle = 'rgba(60,58,54,0.5)';
  for (let i = 0; i < 4; i++) g.fillRect(i * 128, 0, 2, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(96,66,44,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 512, r() * 80, 2 + r() * 8, 40 + r() * 150);
  }
});
/** Upper wall of the concourse, 6 m along by 6 m up (v = 0 at the band): lit advert band, grey panels, windows. */
const hallTex = () => tex(1024, 1024, 839, (g, r) => {
  const y = (m: number) => 1024 - (m / 6) * 1024, k = 1024 / 6;
  g.fillStyle = '#c3c7c8';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
    const l = 192 + r() * 10;
    g.fillStyle = `rgb(${l},${l + 4},${l + 6})`;
    g.fillRect(i * 256 + 3, y(1.2 + j) - k + 3, 250, k - 6);
  }
  // the band over the shops: soffit light, then a dark fascia
  g.fillStyle = '#f2f0e6';
  g.fillRect(0, y(0.16), 1024, 0.16 * k);
  g.fillStyle = '#3f474c';
  g.fillRect(0, y(1.15), 1024, 0.98 * k);
  g.fillStyle = '#7f8a90';
  g.fillRect(0, y(1.2), 1024, 0.07 * k);
  // a row of windows, two to a bay
  for (let i = 0; i < 2; i++) {
    const x = i * 512 + 60, w = 392;
    const gr = g.createLinearGradient(0, y(4.4), 0, y(2.4));
    gr.addColorStop(0, '#7e98a6');
    gr.addColorStop(0.6, '#a9bcc4');
    gr.addColorStop(1, '#5d6f78');
    g.fillStyle = '#e4e7e7';
    g.fillRect(x - 8, y(4.4) - 8, w + 16, 2 * k + 16);
    g.fillStyle = gr;
    g.fillRect(x, y(4.4), w, 2 * k);
    g.fillStyle = '#e4e7e7';
    for (const f of [1 / 3, 2 / 3]) g.fillRect(x + w * f - 4, y(4.4), 8, 2 * k);
  }
});
/** White-painted steel tube, 1 m. */
const tubeTex = () => tex(64, 128, 857, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 64, 0);
  gr.addColorStop(0, '#d9dcdb');
  gr.addColorStop(0.5, '#f4f5f3');
  gr.addColorStop(1, '#cfd3d2');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 128);
  speck(g, r, 64, 128, 90, 'rgba(90,90,84,0.12)', 'rgba(255,255,255,0.3)');
});
/** Glass of the roof, 2 x 2 m: pale, white glazing bars, dust. */
const roofGlassTex = () => tex(256, 256, 859, (g, r) => {
  g.fillStyle = '#cfe2ea';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(150,160,158,${0.05 + r() * 0.1})`;
    g.fillRect(r() * 256, r() * 256, 6 + r() * 40, 2 + r() * 14);
  }
  g.fillStyle = '#f3f5f4';
  g.fillRect(0, 0, 9, 256);
  g.fillRect(0, 0, 256, 9);
  g.fillRect(126, 0, 5, 256);
});
/** Roof panels beside the glass and over the aisles, 4 x 4 m: white metal sheet, fine ribs. */
export const sheetTex = () => tex(256, 256, 863, (g, r) => {
  g.fillStyle = '#dfe2e1';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = 'rgba(120,128,130,0.35)';
    g.fillRect(i * 16, 0, 2, 256);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(i * 16 + 2, 0, 3, 256);
  }
  g.fillStyle = 'rgba(80,86,88,0.5)';
  g.fillRect(0, 0, 256, 2);
  speck(g, r, 256, 256, 200, 'rgba(90,90,84,0.12)', 'rgba(255,255,255,0.2)');
});
/** Grey-green granite of the steps and columns, 1.2 x 1.2 m: flamed slabs, thin joints. */
const graniteTex = () => tex(512, 512, 877, (g, r) => {
  g.fillStyle = '#8e938c';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + r() * 120;
    g.fillStyle = `rgba(${v},${v + 4},${v - 3},0.35)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2.4, 1 + r() * 2.4);
  }
  g.fillStyle = 'rgba(50,54,50,0.75)';
  g.fillRect(0, 0, 512, 3);
  g.fillRect(0, 256, 512, 2);
  g.fillRect(0, 0, 3, 512);
});
/** The rippled mirror metal over the front steps, 4 x 4 m. */
const rippleTex = () => tex(512, 512, 881, (g, r) => {
  g.fillStyle = '#aeb6b8';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const x = r() * 512, y = r() * 512, w = 20 + r() * 90, h = 3 + r() * 9, l = 120 + r() * 135;
    g.fillStyle = `rgba(${l},${l + 4},${l + 6},0.35)`;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      g.beginPath();
      g.ellipse(x + ox, y + oy, w, h, 0.25 * Math.sin(i), 0, 7);
      g.fill();
    }
  }
  g.strokeStyle = 'rgba(70,78,80,0.8)';
  g.lineWidth = 3;
  g.strokeRect(0, 0, 512, 512);
  g.beginPath();
  g.moveTo(256, 0);
  g.lineTo(256, 512);
  g.stroke();
});
/** Steel posts and fences, 1 m: grey galvanised with drips. */
export const steelTex = () => tex(128, 128, 887, (g, r) => {
  g.fillStyle = '#9aa2a4';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() < 0.5 ? 'rgba(230,236,236,0.12)' : 'rgba(60,66,68,0.12)';
    g.fillRect(r() * 128, r() * 128, 2 + r() * 10, 2 + r() * 10);
  }
});
export const lampTex = () => tex(64, 128, 911, (g) => {
  g.fillStyle = '#c9cdcb';
  g.fillRect(0, 0, 64, 128);
  g.fillStyle = '#fdfcf6';
  g.fillRect(8, 0, 48, 128);
});
/** The name over the head of the steps: steel letters on a grey panel, two languages. */
export const nameTex = (name: string, en: string) => lazyCanvasTexture(1024, 192, (g) => {
  const r = rng(919);
  g.fillStyle = '#4b565d';
  g.fillRect(0, 0, 1024, 192);
  speck(g, r, 1024, 192, 1400, 'rgba(20,24,26,0.12)', 'rgba(200,210,214,0.1)');
  g.fillStyle = 'rgba(20,24,28,0.6)';
  for (const x of [0, 256, 512, 768]) g.fillRect(x, 0, 3, 192);
  g.fillStyle = '#f6f6f1';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 104px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText(name + '역', 512, 76);
  g.font = '40px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText(en + ' Station', 512, 158);
});

export const lit = (t: THREE.Texture, e: number, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: new THREE.Color(e, e, e), ...o });

/** The materials of the great hall, its portal and roof. */
export const MATS = {
  soffit: () => lit(soffitTex(), 0.3, { roughness: 0.6 }),
  hall: () => lit(hallTex(), 0.32, { roughness: 0.45, metalness: 0.1 }),
  tube: () => lit(tubeTex(), 0.25, { roughness: 0.4 }),
  roofglass: () => new THREE.MeshStandardMaterial({ map: roofGlassTex(), roughness: 0.15, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
  sheet: () => lit(sheetTex(), 0.28, { roughness: 0.55 }),
  granite: () => lit(graniteTex(), 0.06, { roughness: 0.75 }),
  ripple: () => lit(rippleTex(), 0.08, { roughness: 0.12, metalness: 0.85, envMapIntensity: 1.3 }),
  steel: () => lit(steelTex(), 0.22, { roughness: 0.45, metalness: 0.25 }),
  lamp: () => lit(lampTex(), 0.95, { roughness: 0.4 }),
};
