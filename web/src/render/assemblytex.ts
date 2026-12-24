// The surfaces of 국회의사당 and the buildings round it that the landmark models ask for by name
// (tools/asset-pipeline/blender/landmarks.py `assembly` ..), painted here: granite, the panels of
// the great eaves, the bronze screen over the doors, the green copper of the dome. Patterns are
// simplified from photographs that were only looked at.
import * as THREE from 'three';
import { canvasTexture } from './bmtex';
import { graniteTex } from './gyeongbok';
import { snowTop } from './topsnow';

type G = CanvasRenderingContext2D;
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function wrap(w: number, h: number, draw: (g: G) => void) {
  const t = canvasTexture(w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.flipY = false; // (the models' UVs are glTF's)
  return t;
}

const speckle = (g: G, w: number, h: number, base: number[], amp: number, seed: number) => {
  const r = rng(seed), im = g.createImageData(w, h), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const k = 1 - amp / 2 + r() * amp;
    for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, base[c] * k);
    d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
};

/** One panel of the eaves (2.4 m long, as high as the band): pale granite in dark joints, streaked under its lip. */
const fasciaTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [208, 202, 194], 0.12, 5);
    const r = rng(9);
    for (let i = 0; i < 22; i++) {
      const x = r() * 256, w = 3 + r() * 16, l = 60 + r() * 190, q = g.createLinearGradient(0, 256, 0, 256 - l);
      q.addColorStop(0, `rgba(96,88,78,${0.06 + r() * 0.1})`);
      q.addColorStop(1, 'rgba(96,88,78,0)');
      g.fillStyle = q;
      g.fillRect(x, 256 - l, w, l);
    }
    g.fillStyle = '#6d6962';
    g.fillRect(0, 0, 3, 256);
    g.fillRect(253, 0, 3, 256);
    g.fillRect(0, 126, 256, 3);
  });

/** 4 m of the screen: bronze grille, a small square and cross in turn, in frames of 1 m. */
const screenTex = () =>
  wrap(512, 512, (g) => {
    g.fillStyle = '#1d140c';
    g.fillRect(0, 0, 512, 512);
    const n = 16, s = 512 / n, r = rng(3);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = i * s, y = j * s, k = 0.85 + r() * 0.3;
        g.strokeStyle = `rgb(${132 * k},${92 * k},${56 * k})`;
        g.lineWidth = 5;
        g.strokeRect(x + 2.5, y + 2.5, s - 5, s - 5);
        g.lineWidth = 3.5;
        g.beginPath();
        if ((i + j) % 2) {
          g.rect(x + 10, y + 10, s - 20, s - 20);
        } else {
          g.moveTo(x + s / 2, y + 4);
          g.lineTo(x + s / 2, y + s - 4);
          g.moveTo(x + 4, y + s / 2);
          g.lineTo(x + s - 4, y + s / 2);
        }
        g.stroke();
      }
    g.strokeStyle = '#a87a4c';
    g.lineWidth = 7;
    for (let k = 0; k <= 4; k++) {
      g.beginPath();
      g.moveTo(k * 128, 0);
      g.lineTo(k * 128, 512);
      g.moveTo(0, k * 128);
      g.lineTo(512, k * 128);
      g.stroke();
    }
  });

/** Copper gone green, 3.1 x 4 m: sheets in standing seams 0.52 m apart, lapped every 2 m, rain streaks. */
const copperTex = () =>
  wrap(512, 512, (g) => {
    speckle(g, 512, 512, [126, 178, 150], 0.07, 13);
    const r = rng(21), W = 512 / 6;
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '70,120,98' : '186,222,200'},${0.05 + r() * 0.1})`;
      g.fillRect(i * W, 0, W, 512);
      for (let k = 0; k < 9; k++) {
        const x = i * W + r() * W;
        g.fillStyle = `rgba(${r() < 0.6 ? '88,104,78' : '200,228,210'},${0.05 + r() * 0.1})`;
        g.fillRect(x, 0, 1 + r() * 4, 512);
      }
      const y = i % 2 ? 128 : 384;
      g.fillStyle = 'rgba(50,84,70,0.5)';
      g.fillRect(i * W, y, W, 2.5);
      g.fillStyle = '#4f8a72';
      g.fillRect(i * W, 0, 5, 512);
      g.fillStyle = '#a9d6bf';
      g.fillRect(i * W + 5, 0, 2.5, 512);
    }
  });

/** 3.6 m of the terrace and the steps: granite slabs 0.6 by 0.9 m in broken courses. */
const paveTex = () =>
  wrap(512, 512, (g) => {
    speckle(g, 512, 512, [190, 185, 175], 0.16, 31);
    const r = rng(33), H = 512 / 6, W = 512 / 4;
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < 4; i++) {
        const x = ((i + (j % 2) * 0.5) * W) % 512;
        for (const o of [0, -512]) {
          g.fillStyle = `rgba(${r() < 0.5 ? '120,112,100' : '226,222,214'},${0.05 + r() * 0.12})`;
          g.fillRect(x + o, j * H, W, H);
          g.fillStyle = '#7d776c';
          g.fillRect(x + o, j * H, 1.6, H);
        }
        g.fillRect(0, j * H, 512, 1.6);
      }
  });

/** 4 m of the roof: a painted waterproof coat, blue-green, in rolled strips with patches and ponding marks. */
const roofTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [72, 134, 140], 0.1, 41);
    const r = rng(43);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '40,96,104' : '118,170,172'},${0.08 + r() * 0.1})`;
      g.fillRect(i * 64, 0, 64, 256);
      g.fillStyle = 'rgba(30,72,80,0.45)';
      g.fillRect(i * 64, 0, 1.5, 256);
    }
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `rgba(150,160,146,${0.05 + r() * 0.07})`;
      g.beginPath();
      g.ellipse(40 + r() * 176, 40 + r() * 176, 8 + r() * 30, 6 + r() * 20, r() * 3, 0, 7);
      g.fill();
    }
  });

/** Null: not one of these. `lit`: how strongly the floodlights take it at night. */
export function asmMaterial(name: string): { m: THREE.MeshStandardMaterial; lit: number; soft?: boolean; day?: number } | null {
  const pic = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, envMapIntensity: 0.6, vertexColors: true, ...o });
  const stone = (c: [number, number, number]) => {
    const t = graniteTex(c, 0.09);
    t.repeat.set(0.6, 0.6);
    return pic(t);
  };
  switch (name) {
    case 'asm_stone':
      return { m: snowTop(stone([202, 194, 181])), lit: 0.95, soft: true, day: 0.04 };
    case 'asm_panel':
      return { m: snowTop(stone([208, 202, 194])), lit: 0.8, soft: true, day: 0.05 };
    case 'asm_fascia':
      return { m: pic(fasciaTex()), lit: 0.75, soft: true };
    case 'asm_screen':
      return { m: pic(screenTex(), { metalness: 0.35, roughness: 0.55 }), lit: 0.9, soft: true };
    case 'asm_pave': {
      const t = paveTex();
      t.repeat.set(1 / 3.6, 1 / 3.6);
      return { m: snowTop(pic(t, { roughness: 0.88 })), lit: 0.35, soft: true };
    }
    case 'asm_roof': {
      const t = roofTex();
      t.repeat.set(0.25, 0.25);
      return { m: snowTop(pic(t, { roughness: 0.7 })), lit: 0.1, soft: true };
    }
    case 'asm_copper':
      return { m: snowTop(pic(copperTex(), { roughness: 0.62, metalness: 0.1 })), lit: 0.55, soft: true };
    case 'asm_rib': {
      const m = pic(copperTex(), { color: 0xb4c4b8, roughness: 0.6 });
      return { m, lit: 0.4, soft: true };
    }
  }
  return null;
}
