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
    speckle(g, 256, 256, [92, 126, 128], 0.1, 41);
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

/** 1.6 m of the beige stone of 국회소통관: panels 0.8 by 0.4 m, fine-grained, a little different each. */
const beigeTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [208, 188, 164], 0.1, 51);
    const r = rng(53);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 2; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '150,122,96' : '236,220,200'},${0.04 + r() * 0.1})`;
        g.fillRect(i * 128, j * 64, 128, 64);
        g.fillStyle = 'rgba(92,74,58,0.55)';
        g.fillRect(i * 128, j * 64, 1.2, 64);
      }
    for (let j = 0; j < 4; j++) g.fillRect(0, j * 64, 256, 1.2);
  });

/** 0.8 m of the fired clay of the window fins: extruded grooves, uneven burning. */
const terraTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [158, 86, 56], 0.14, 61);
    const r = rng(63);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = 'rgba(84,38,24,0.45)';
      g.fillRect(i * 16, 0, 2.5, 256);
      g.fillStyle = 'rgba(206,132,96,0.28)';
      g.fillRect(i * 16 + 2.5, 0, 2, 256);
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '104,48,30' : '190,116,80'},0.12)`;
      g.fillRect(0, r() * 256, 256, 8 + r() * 26);
    }
  });

/** 3.2 m of the bronze-painted soffit under the lapping storeys: metal strips 0.2 m wide, a dark gap between. */
const bronzeTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [92, 76, 62], 0.06, 71);
    const r = rng(73);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '60,48,38' : '130,110,90'},${0.06 + r() * 0.12})`;
      g.fillRect(i * 16, 0, 16, 256);
      g.fillStyle = '#2b221b';
      g.fillRect(i * 16, 0, 1.6, 256);
    }
  });

/** 7 m of the planted roof: stonecrop, moss and dry patches, beds of red leaf set out in a grid. */
const sedumTex = () =>
  wrap(512, 512, (g) => {
    speckle(g, 512, 512, [116, 122, 62], 0.3, 81);
    const r = rng(83);
    for (let i = 0; i < 900; i++) {
      const x = r() * 512, y = r() * 512, q = r();
      g.fillStyle = q < 0.4 ? 'rgba(78,96,40,0.35)' : q < 0.75 ? 'rgba(152,150,82,0.3)' : 'rgba(170,140,90,0.25)';
      g.beginPath();
      g.arc(x, y, 2 + r() * 9, 0, 7);
      g.fill();
    }
    for (const [x, y] of [[60, 60], [316, 60], [60, 316], [316, 316]])
      for (let i = 0; i < 260; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(112,48,34,0.5)' : 'rgba(142,72,46,0.45)';
        g.beginPath();
        g.arc(x + r() * 136, y + r() * 136, 3 + r() * 7, 0, 7);
        g.fill();
      }
  });

/** 2 m of solar panels: dark cells in a silver frame. */
const pvTex = () =>
  wrap(256, 256, (g) => {
    g.fillStyle = '#141b2c';
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(126,142,170,0.5)';
    g.lineWidth = 1;
    for (let k = 0; k <= 12; k++) {
      g.beginPath();
      g.moveTo(k * 21.33, 0);
      g.lineTo(k * 21.33, 256);
      g.moveTo(0, k * 21.33);
      g.lineTo(256, k * 21.33);
      g.stroke();
    }
    g.strokeStyle = '#aeb4bb';
    g.lineWidth = 5;
    g.strokeRect(0, 0, 128, 256);
    g.strokeRect(128, 0, 128, 256);
  });

/** 6 m of the green glass of 국회의원회관: panes 1.5 by 2 m, a few blinds down, the sky's streaks. */
const tealTex = () =>
  wrap(256, 256, (g) => {
    const r = rng(91);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++) {
        const k = 0.85 + r() * 0.3, x = i * 64, y = (j * 256) / 3, h = 256 / 3;
        g.fillStyle = `rgb(${38 * k},${74 * k},${72 * k})`;
        g.fillRect(x, y, 64, h);
        if (r() < 0.35) {
          g.fillStyle = 'rgba(176,190,180,0.32)';
          g.fillRect(x + 3, y + 3, 58, h * (0.25 + r() * 0.5));
        }
        const q = g.createLinearGradient(x, y, x + 64, y + h);
        q.addColorStop(0, 'rgba(170,214,206,0.16)');
        q.addColorStop(0.5, 'rgba(170,214,206,0)');
        g.fillStyle = q;
        g.fillRect(x, y, 64, h);
        g.strokeStyle = 'rgba(14,26,28,0.8)';
        g.lineWidth = 2;
        g.strokeRect(x, y, 64, h);
      }
  });

/** 세종문화회관's cast concrete, 4 m of it: board marks, the joints of the pours, half a century of rain. */
const castTex = () =>
  wrap(512, 512, (g) => {
    speckle(g, 512, 512, [164, 164, 156], 0.14, 23);
    const r = rng(41);
    for (let x = 0; x < 512; x += 16) {
      const k = r();
      g.fillStyle = k < 0.5 ? `rgba(60,62,54,${0.05 + k * 0.14})` : `rgba(214,212,198,${(k - 0.5) * 0.2})`;
      g.fillRect(x, 0, 16, 512);
      g.fillStyle = 'rgba(44,45,40,0.32)';
      g.fillRect(x, 0, 1, 512);
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 512, w = 4 + r() * 26, l = 90 + r() * 400, q = g.createLinearGradient(0, 0, 0, l);
      q.addColorStop(0, `rgba(52,56,46,${0.05 + r() * 0.12})`);
      q.addColorStop(1, 'rgba(52,56,46,0)');
      g.fillStyle = q;
      g.fillRect(x, 0, w, l);
    }
    g.fillStyle = 'rgba(38,39,35,0.6)';
    g.fillRect(0, 0, 512, 3);
    g.fillRect(0, 256, 512, 2);
    g.fillRect(0, 0, 3, 512);
  });

/** Its underside, out of the rain: the same boards, browner, in coffers of 2 m. */
const soffitTex = () =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, [104, 98, 86], 0.14, 29);
    const r = rng(77);
    for (let x = 0; x < 256; x += 16) {
      g.fillStyle = `rgba(30,28,24,${r() * 0.16})`;
      g.fillRect(x, 0, 16, 256);
      g.fillStyle = 'rgba(26,25,22,0.3)';
      g.fillRect(x, 0, 1, 256);
    }
    g.strokeStyle = 'rgba(22,21,18,0.7)';
    g.lineWidth = 6;
    g.strokeRect(0, 0, 256, 256);
  });

/** The brown brick over its doors, 1.6 m: laid open on the diagonal, so a lattice of dark holes. */
const openBrickTex = () =>
  wrap(512, 512, (g) => {
    g.fillStyle = '#2a1a13';
    g.fillRect(0, 0, 512, 512);
    const r = rng(53), n = 16, s = 512 / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = 0.8 + r() * 0.4;
        if ((i + j) % 2) continue;
        g.fillStyle = `rgb(${138 * k},${88 * k},${64 * k})`;
        g.fillRect(i * s - 4, j * s + 2, s + 8, s - 4);
        g.fillStyle = 'rgba(214,170,140,0.16)';
        g.fillRect(i * s - 4, j * s + 2, s + 8, 3);
      }
  });

/** Its bronze tinted glass, 3 m: tall panes, a lit ceiling here and there far inside. */
const tintTex = () =>
  wrap(256, 256, (g) => {
    const r = rng(97);
    for (let i = 0; i < 4; i++) {
      const k = 0.8 + r() * 0.4, q = g.createLinearGradient(i * 64, 0, i * 64 + 40, 256);
      q.addColorStop(0, `rgb(${46 * k},${48 * k},${46 * k})`);
      q.addColorStop(0.6, `rgb(${22 * k},${24 * k},${24 * k})`);
      q.addColorStop(1, `rgb(${34 * k},${30 * k},${25 * k})`);
      g.fillStyle = q;
      g.fillRect(i * 64, 0, 64, 256);
      g.fillStyle = 'rgba(236,196,130,0.3)';
      for (let d = 0; d < 3; d++) g.fillRect(i * 64 + 8 + r() * 44, 20 + r() * 70, 6, 2);
      g.fillStyle = 'rgba(8,8,8,0.8)';
      g.fillRect(i * 64, 0, 2, 256);
    }
  });

/** 생명보험빌딩's tan tile, 2 m: rows of 50 by 25 cm, no two quite the same brown. */
const tanTex = () =>
  wrap(256, 256, (g) => {
    const r = rng(113);
    g.fillStyle = '#a58f76';
    g.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const k = 0.9 + r() * 0.18;
        g.fillStyle = `rgb(${222 * k},${200 * k},${172 * k})`;
        g.fillRect(i * 64 + 1, j * 32 + 1, 62, 30);
        g.fillStyle = `rgba(90,60,40,${r() * 0.12})`;
        g.fillRect(i * 64 + 1 + r() * 30, j * 32 + 1, 8 + r() * 24, 30);
      }
  });

/** Window glass of a tower, `n` panes of 1.5 m: `top` (the sky in it) down to `foot`; `lit` of them with the lamps on. */
const paneTex = (seed: number, top: number[], foot: number[], lit: number) =>
  wrap(512, 512, (g) => {
    const r = rng(seed), n = 8, s = 512 / n;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = 0.86 + r() * 0.28, x = i * s, y = j * s, q = g.createLinearGradient(x, y, x + s * 0.3, y + s);
        q.addColorStop(0, `rgb(${top.map((c) => c * k).join()})`);
        q.addColorStop(1, `rgb(${foot.map((c) => c * k).join()})`);
        g.fillStyle = q;
        g.fillRect(x, y, s, s);
        if (r() < lit) {
          g.fillStyle = 'rgba(232,226,204,0.45)';
          g.fillRect(x + 6, y + 6 + r() * 10, s - 12, 5);
        }
        if (r() < 0.2) {
          g.fillStyle = 'rgba(206,210,204,0.28)';
          g.fillRect(x + 2, y + 2, s - 4, s * (0.2 + r() * 0.5));
        }
        g.fillStyle = 'rgba(12,20,24,0.55)';
        g.fillRect(x, y, 1.5, s);
      }
  });

/** Painted steel in plates of 3 m: seams, bolts, thin runs of rain. */
const plateTex = (base: number[], seed: number) =>
  wrap(256, 256, (g) => {
    speckle(g, 256, 256, base, 0.05, seed);
    const r = rng(seed + 1);
    for (let i = 0; i < 18; i++) {
      const l = 40 + r() * 180, q = g.createLinearGradient(0, 0, 0, l);
      q.addColorStop(0, `rgba(70,72,70,${0.05 + r() * 0.1})`);
      q.addColorStop(1, 'rgba(70,72,70,0)');
      g.fillStyle = q;
      g.fillRect(r() * 256, 0, 2 + r() * 8, l);
    }
    g.fillStyle = 'rgba(40,44,46,0.45)';
    g.fillRect(0, 0, 256, 2);
    g.fillRect(0, 0, 2, 256);
    for (let i = 0; i < 16; i++) g.fillRect(i * 16 + 7, 7, 3, 3);
  });

/** The board on 생명보험빌딩: two lines of our own. */
const boardTex = () => {
  const t = canvasTexture(1024, 460, (g) => {
    g.fillStyle = '#e9e4d3';
    g.fillRect(0, 0, 1024, 460);
    g.fillStyle = '#a9bfa6';
    g.beginPath();
    g.moveTo(0, 460);
    g.lineTo(0, 392);
    g.bezierCurveTo(260, 330, 420, 430, 640, 382);
    g.bezierCurveTo(800, 350, 900, 372, 1024, 340);
    g.lineTo(1024, 460);
    g.fill();
    g.strokeStyle = '#efe9d6';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(700, 460);
    g.bezierCurveTo(740, 420, 820, 420, 860, 362);
    g.stroke();
    g.fillStyle = '#33403a';
    g.textAlign = 'center';
    g.font = '600 92px "Nanum Pen Script", "Noto Serif KR", "Nanum Myeongjo", serif';
    g.fillText('천천히 걸은 골목이', 512, 150);
    g.fillText('나의 지도가 됩니다', 512, 278);
  });
  t.flipY = false;
  return t;
};

/** Null: not one of these. `lit`: how strongly the floodlights take it at night. */
export function asmMaterial(name: string): { m: THREE.MeshStandardMaterial; lit: number; soft?: boolean; day?: number; tread?: number } | null {
  const pic = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, envMapIntensity: 0.6, vertexColors: true, ...o });
  const stone = (c: [number, number, number]) => {
    const t = graniteTex(c, 0.09);
    t.repeat.set(0.6, 0.6);
    return pic(t);
  };
  /** Laid by the metre: one picture is `size` metres. */
  const laid = (t: THREE.Texture, size: number, o?: THREE.MeshStandardMaterialParameters) => (t.repeat.set(1 / size, 1 / size), pic(t, o));
  switch (name) {
    case 'ky_tile':
      return { m: snowTop(laid(tanTex(), 2, { roughness: 0.6 })), lit: 0.12, soft: true };
    case 'ky_glass':
      return { m: laid(paneTex(127, [132, 158, 176], [78, 98, 114], 0.4), 12, { roughness: 0.1, metalness: 0.3, envMapIntensity: 1 }), lit: 0.75, soft: true };
    case 'ky_brown':
      return { m: laid(plateTex([112, 94, 82], 131), 3, { roughness: 0.6 }), lit: 0.4, soft: true, day: 0.04 };
    case 'ky_board':
      return { m: pic(boardTex(), { roughness: 0.85 }), lit: 0.8, soft: true, day: 0.05 };
    case 'jt_glass':
      return { m: laid(paneTex(137, [190, 216, 206], [112, 146, 138], 0.4), 12, { roughness: 0.1, metalness: 0.25, envMapIntensity: 1 }), lit: 0.7, soft: true };
    case 'jt_steel':
      return { m: snowTop(laid(plateTex([206, 210, 210], 139), 3, { roughness: 0.45, metalness: 0.15 })), lit: 0.5, soft: true };
    case 'jt_under':
      return { m: laid(plateTex([98, 104, 108], 149), 3, { roughness: 0.7 }), lit: 0.8, soft: true, day: 0.04 };
    case 'jt_roof':
      return { m: snowTop(laid(plateTex([168, 176, 176], 151), 3, { roughness: 0.55, metalness: 0.15 })), lit: 0.05, soft: true };
    case 'sj_conc':
      return { m: snowTop(laid(castTex(), 4, { roughness: 0.88 })), lit: 0.4, soft: true };
    case 'sj_stone':
      return { m: snowTop(stone([224, 225, 221])), lit: 0.8, soft: true, day: 0.05 };
    case 'sj_tread':
      return { m: snowTop(stone([224, 225, 221])), lit: 0.8, soft: true, day: 0.05, tread: 0.36 };
    case 'sj_roof': {
      const m = snowTop(laid(castTex(), 6, { roughness: 0.92 }));
      m.color.setHex(0xd6dad8);
      return { m, lit: 0.08, soft: true };
    }
    case 'sj_soffit':
      return { m: laid(soffitTex(), 2, { roughness: 0.9 }), lit: 0.55, soft: true, day: 0.05 };
    case 'sj_brick':
      return { m: laid(openBrickTex(), 1.6, { roughness: 0.82 }), lit: 0.6, soft: true, day: 0.07 };
    case 'sj_glass':
      return { m: laid(tintTex(), 3, { roughness: 0.14, metalness: 0.25, envMapIntensity: 1 }), lit: 0.6, soft: true, day: 0.05 };
    case 'asm_beige':
      return { m: snowTop(laid(beigeTex(), 1.6)), lit: 0.35, soft: true, day: 0.03 };
    case 'asm_terra':
      return { m: laid(terraTex(), 0.8, { roughness: 0.75 }), lit: 0.4, soft: true };
    case 'asm_bronze':
      return { m: laid(bronzeTex(), 3.2, { metalness: 0.4, roughness: 0.5 }), lit: 0.35, soft: true };
    case 'asm_teal':
      return { m: laid(tealTex(), 6, { roughness: 0.12, metalness: 0.25, envMapIntensity: 1 }), lit: 0.5, soft: true };
    case 'asm_sedum':
      return { m: snowTop(laid(sedumTex(), 7, { roughness: 0.95 })), lit: 0.05, soft: true };
    case 'asm_pv':
      return { m: snowTop(laid(pvTex(), 2, { roughness: 0.25, metalness: 0.2 })), lit: 0.03, soft: true };
    case 'asm_stone':
      return { m: snowTop(stone([210, 206, 198])), lit: 0.95, soft: true, day: 0.04 };
    case 'asm_panel':
      return { m: snowTop(stone([213, 209, 202])), lit: 0.8, soft: true, day: 0.05 };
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
