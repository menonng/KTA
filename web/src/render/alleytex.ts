// Code-drawn textures for the alley props (render/alleyprops.ts): one array texture laid out
// like the kitbash texture (render/kit/tex.ts) so the props draw with the kit's own shader and
// program: RGB albedo (sRGB), A roughness, A under 0.04 cut out. Box-projected layers cover
// 1 x 1 m; decal layers (explicit uv) map a whole face. Painted on a 2D canvas a layer at a time
// after the props are first wanted; nothing is downloaded. Words on the signs are plain nouns
// (no brands).

import * as THREE from 'three';

/** Layer indices (aM.x of the props' geometry). */
export const AL = {
  STRIPE: 0, // yellow-black diagonal guard sheet (모서리 보호대), 0.25 m period
  CARD: 1, // tied flattened cartons
  SACK: 2, // woven PP sack (재활용 마대), blue and white
  COVER: 3, // motorbike cover, charcoal nylon with folds
  PALLET: 4, // black plastic pallet side (cut out between the ribs)
  ASIGN: 5, // A-frame sign faces, 2 x 2 atlas
  PARKBAN: 6, // yellow plastic '주차금지' stand faces, 2 x 1 atlas
  TUB: 7, // red rubber basin (고무대야)
  STYRO: 8, // styrofoam box
  PLANT: 9, // lettuce, chilli and spring-onion leaves (cut out)
  CABLE: 10, // black PE cable, tyres
  JBOX: 11, // grey galvanised junction box
  CONE: 12, // traffic cone: orange with two white bands (v = height in m)
  SOIL: 13, // potting soil
  TAPE: 14, // black insulating tape and cable ties wound round a bundle
  COUNT: 15,
} as const;

const N = 256;
type Painter = (g: CanvasRenderingContext2D, rough: (v: number) => void) => void;

// Small deterministic random stream.
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function speckle(g: CanvasRenderingContext2D, r: () => number, n: number, col: (v: number) => string, size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = col(r());
    g.fillRect(r() * N, r() * N, size * (0.5 + r()), size * (0.5 + r()));
  }
}
/** Soft blotches (dirt, fade) wrapping at the edges so box projection tiles. */
function blotch(g: CanvasRenderingContext2D, r: () => number, n: number, rgba: (a: number) => string, rmin: number, rmax: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * N, y = r() * N, rad = rmin + r() * (rmax - rmin), a = 0.05 + 0.15 * r();
    for (const ox of [-N, 0, N])
      for (const oy of [-N, 0, N]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, rgba(a));
        gr.addColorStop(1, rgba(0));
        g.fillStyle = gr;
        g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
  }
}
function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, w = 0) {
  g.fillStyle = col;
  g.font = `${w ? 'bold ' : ''}${px}px Pretendard, "Noto Sans KR", "Malgun Gothic", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}

const PAINTERS: Painter[] = [
  // STRIPE: yellow and black at 45 degrees, 125 mm each, scuffed to the substrate, grime low down
  (g, rough) => {
    g.fillStyle = '#e3b21c';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#17171a';
    const p = N / 4;
    for (let k = -8; k < 8; k++) {
      g.beginPath();
      g.moveTo(k * p, N);
      g.lineTo(k * p + p / 2, N);
      g.lineTo(k * p + p / 2 + N, 0);
      g.lineTo(k * p + N, 0);
      g.closePath();
      g.fill();
    }
    const r = rng(11);
    blotch(g, r, 14, (a) => `rgba(70,62,50,${a})`, 10, 40);
    speckle(g, r, 260, (v) => `rgba(${200 + v * 40},${200 + v * 40},${195 + v * 40},0.5)`, 2);
    for (let i = 0; i < 18; i++) {
      // scrapes where bumpers and carts rub
      g.strokeStyle = `rgba(150,150,145,${0.3 + 0.4 * r()})`;
      g.lineWidth = 1 + r() * 2;
      const x = r() * N, y = r() * N;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 20 + r() * 50, y + (r() - 0.5) * 6);
      g.stroke();
    }
    rough(0.55);
  },
  // CARD: flattened cartons in a bundle, corrugated edges, tape, faint print, PP strap
  (g, rough) => {
    const r = rng(12);
    g.fillStyle = '#a8865a';
    g.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += 9 + Math.floor(r() * 14)) {
      // the edges of the stacked sheets
      g.fillStyle = `rgba(${90 + r() * 30},${70 + r() * 20},${45 + r() * 15},0.8)`;
      g.fillRect(0, y, N, 2);
      g.fillStyle = `rgba(${170 + r() * 40},${140 + r() * 30},${100 + r() * 20},0.7)`;
      g.fillRect(0, y + 2, N, 5 + r() * 6);
    }
    blotch(g, r, 12, (a) => `rgba(60,45,30,${a})`, 12, 50);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '40,60,110' : '120,40,40'},${0.25 + 0.2 * r()})`;
      g.fillRect(r() * N, r() * N, 20 + r() * 40, 6 + r() * 10);
    }
    g.fillStyle = 'rgba(210,190,140,0.7)';
    g.fillRect(0, N * 0.42, N, 12);
    // the PP strapping
    g.fillStyle = '#d9d6cf';
    g.fillRect(N * 0.28, 0, 9, N);
    g.fillRect(N * 0.72, 0, 9, N);
    rough(0.9);
  },
  // SACK: woven polypropylene, blue with white bands, creased
  (g, rough) => {
    const r = rng(13);
    g.fillStyle = '#3d6fa8';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#e4e6ea';
    g.fillRect(0, N * 0.18, N, 22);
    g.fillRect(0, N * 0.66, N, 22);
    for (let y = 0; y < N; y += 3) {
      g.fillStyle = `rgba(255,255,255,${0.06 + 0.05 * (y % 6 ? 1 : 0)})`;
      g.fillRect(0, y, N, 1);
    }
    for (let x = 0; x < N; x += 3) {
      g.fillStyle = 'rgba(0,0,30,0.07)';
      g.fillRect(x, 0, 1, N);
    }
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(0,0,20,${0.12 + 0.15 * r()})`;
      g.lineWidth = 2 + r() * 3;
      const x = r() * N, y = r() * N;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + (r() - 0.5) * 60, y + 30, x + (r() - 0.5) * 40, y + 60 + r() * 40);
      g.stroke();
    }
    blotch(g, r, 10, (a) => `rgba(80,70,55,${a})`, 10, 40);
    rough(0.6);
  },
  // COVER: charcoal nylon motorbike cover, folds and dust, a reflective band
  (g, rough) => {
    const r = rng(14);
    g.fillStyle = '#3a3c40';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 40; i++) {
      const x = r() * N;
      const gr = g.createLinearGradient(x - 14, 0, x + 14, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.5, `rgba(${r() < 0.5 ? '0,0,0' : '120,122,128'},0.22)`);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - 14, 0, 28, N);
    }
    g.fillStyle = 'rgba(170,172,176,0.85)';
    g.fillRect(0, N * 0.55, N, 7);
    blotch(g, r, 16, (a) => `rgba(140,130,115,${a})`, 10, 45);
    rough(0.5);
  },
  // PALLET: black HDPE, ribs and holes (cut out)
  (g, rough) => {
    const r = rng(15);
    g.fillStyle = '#202124';
    g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'destination-out';
    const c = N / 8;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        if ((j % 4) === 3) continue; // the deck boards between the gaps
        g.fillRect(i * c + 5, j * c + 6, c - 10, c - 12);
      }
    g.globalCompositeOperation = 'source-over';
    speckle(g, r, 300, (v) => `rgba(${60 + v * 40},${60 + v * 40},${62 + v * 40},0.5)`, 2);
    blotch(g, r, 8, (a) => `rgba(110,100,85,${a})`, 8, 30);
    rough(0.55);
  },
  // ASIGN: four A-frame boards (shop sign stands in the back streets)
  (g, rough) => {
    const h = N / 2;
    const boards: [string, string, string, string, string][] = [
      ['#f2ede0', '#24496f', '세탁', '수선', '드라이 · 운동화'],
      ['#22573f', '#f2ede0', '반찬', '국 · 김치', '오늘 만든 반찬'],
      ['#f6f3ea', '#9b2f27', '열쇠', '도장', '번호키 설치'],
      ['#2d3138', '#e9c75a', '방', '있어요', '원룸 · 투룸'],
    ];
    boards.forEach(([bg, fg, a, b, c], i) => {
      const x0 = (i % 2) * h, y0 = Math.floor(i / 2) * h;
      g.fillStyle = '#2a2a2c';
      g.fillRect(x0, y0, h, h);
      g.fillStyle = bg;
      g.fillRect(x0 + 5, y0 + 5, h - 10, h - 10);
      text(g, a, x0 + h / 2, y0 + h * 0.27, 34, fg, 1);
      text(g, b, x0 + h / 2, y0 + h * 0.52, 30, fg, 1);
      g.fillStyle = fg;
      g.fillRect(x0 + 16, y0 + h * 0.68, h - 32, 2);
      text(g, c, x0 + h / 2, y0 + h * 0.8, 13, fg);
    });
    const r = rng(16);
    blotch(g, r, 16, (a) => `rgba(90,80,60,${a * 0.6})`, 6, 26);
    rough(0.45);
  },
  // PARKBAN: yellow plastic stand faces: '주차금지' and '차량출입'
  (g, rough) => {
    const h = N / 2;
    for (const [i, a, b] of [[0, '주차', '금지'], [1, '차량', '출입']] as const) {
      const x0 = i * h;
      g.fillStyle = '#e1ad2a';
      g.fillRect(x0, 0, h, N);
      g.fillStyle = '#c38f17';
      g.fillRect(x0, 0, h, 10);
      g.fillStyle = '#b8291f';
      g.fillRect(x0 + 14, N * 0.18, h - 28, N * 0.5);
      text(g, a, x0 + h / 2, N * 0.31, 40, '#ffffff', 1);
      text(g, b, x0 + h / 2, N * 0.53, 40, '#ffffff', 1);
      text(g, '차고앞', x0 + h / 2, N * 0.8, 18, '#2a2420', 1);
    }
    const r = rng(17);
    blotch(g, r, 14, (a) => `rgba(80,70,50,${a})`, 6, 26);
    rough(0.4);
  },
  // TUB: red rubber basin
  (g, rough) => {
    const r = rng(18);
    g.fillStyle = '#87302a';
    g.fillRect(0, 0, N, N);
    blotch(g, r, 20, (a) => `rgba(40,20,18,${a})`, 8, 40);
    blotch(g, r, 10, (a) => `rgba(190,170,150,${a})`, 6, 26);
    speckle(g, r, 200, (v) => `rgba(${60 + v * 60},${30 + v * 30},${28 + v * 20},0.5)`, 2);
    rough(0.7);
  },
  // STYRO: white bead foam, dirty
  (g, rough) => {
    const r = rng(19);
    g.fillStyle = '#e7e6df';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(${170 + r() * 50},${170 + r() * 50},${160 + r() * 50},0.35)`;
      g.beginPath();
      g.arc(r() * N, r() * N, 1.2 + r() * 1.6, 0, 6.3);
      g.fill();
    }
    blotch(g, r, 18, (a) => `rgba(110,95,70,${a})`, 8, 40);
    rough(0.85);
  },
  // PLANT: leaves (cut out): lettuce rosettes, spring onions, chilli plants
  (g, rough) => {
    const r = rng(20);
    g.clearRect(0, 0, N, N);
    for (let i = 0; i < 70; i++) {
      const x = r() * N, y = N - r() * 30;
      const k = r();
      if (k < 0.4) {
        // spring onion blades
        g.strokeStyle = `rgb(${40 + r() * 40},${110 + r() * 60},${40 + r() * 30})`;
        g.lineWidth = 3 + r() * 2;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + (r() - 0.5) * 30, y - 80, x + (r() - 0.5) * 50, y - 120 - r() * 90);
        g.stroke();
      } else {
        // a leaf on a stem
        const ang = -Math.PI / 2 + (r() - 0.5) * 1.6, len = 40 + r() * 80;
        const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
        g.strokeStyle = 'rgb(60,100,40)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(ex, ey);
        g.stroke();
        g.fillStyle = k < 0.75 ? `rgb(${80 + r() * 50},${140 + r() * 50},${50 + r() * 30})` : `rgb(${40 + r() * 30},${90 + r() * 40},${30 + r() * 20})`;
        g.beginPath();
        g.ellipse(ex, ey, 10 + r() * 14, 6 + r() * 8, ang, 0, 6.3);
        g.fill();
        if (k > 0.9) {
          g.fillStyle = '#b3261d';
          g.fillRect(ex - 2, ey, 4, 14);
        }
      }
    }
    rough(0.65);
  },
  // CABLE: black PE, a soft sheen along the length
  (g, rough) => {
    const r = rng(21);
    g.fillStyle = '#141416';
    g.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += 16) {
      g.fillStyle = 'rgba(90,92,98,0.18)';
      g.fillRect(0, y + 5, N, 3);
    }
    blotch(g, r, 10, (a) => `rgba(120,110,95,${a})`, 6, 24);
    rough(0.4);
  },
  // JBOX: galvanised grey box with a small white label and rust at the seams
  (g, rough) => {
    const r = rng(22);
    g.fillStyle = '#8c9094';
    g.fillRect(0, 0, N, N);
    speckle(g, r, 600, (v) => `rgba(${120 + v * 60},${124 + v * 60},${128 + v * 60},0.35)`, 2);
    blotch(g, r, 10, (a) => `rgba(120,70,30,${a})`, 6, 20);
    g.fillStyle = '#eeeeea';
    g.fillRect(N * 0.3, N * 0.35, N * 0.4, N * 0.16);
    text(g, '통신', N / 2, N * 0.43, 26, '#333', 1);
    g.fillStyle = 'rgba(40,40,40,0.6)';
    g.fillRect(0, 0, N, 4);
    g.fillRect(0, N - 4, N, 4);
    rough(0.5);
  },
  // CONE: orange PVC, two white retro-reflective bands (v = metres up the cone), black base
  (g, rough) => {
    const r = rng(23);
    const y = (m: number) => N - m * N; // v = height in metres, 1 m texture
    g.fillStyle = '#d9521d';
    g.fillRect(0, 0, N, N);
    g.fillStyle = '#ecece6';
    g.fillRect(0, y(0.45), N, 0.1 * N);
    g.fillRect(0, y(0.6), N, 0.07 * N);
    g.fillStyle = '#1c1c1d';
    g.fillRect(0, y(0.04), N, 0.04 * N);
    blotch(g, r, 14, (a) => `rgba(60,50,40,${a})`, 8, 30);
    rough(0.55);
  },
  // SOIL
  (g, rough) => {
    const r = rng(24);
    g.fillStyle = '#3b2c20';
    g.fillRect(0, 0, N, N);
    speckle(g, r, 1400, (v) => `rgba(${40 + v * 70},${32 + v * 50},${24 + v * 40},0.7)`, 2);
    rough(0.95);
  },
  // TAPE: black insulating tape wound round, with white and grey cable ties
  (g, rough) => {
    const r = rng(25);
    g.fillStyle = '#1b1b1d';
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 30; i++) {
      g.strokeStyle = `rgba(80,80,86,${0.2 + 0.2 * r()})`;
      g.lineWidth = 2;
      const y0 = r() * N;
      g.beginPath();
      g.moveTo(0, y0);
      g.lineTo(N, y0 + 20 + r() * 20);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      g.fillStyle = r() < 0.5 ? '#d8d8d2' : '#77777a';
      g.fillRect(0, r() * N, N, 4);
    }
    rough(0.35);
  },
];

if (PAINTERS.length !== AL.COUNT) throw new Error('alley texture layers out of step');

/** The array texture, flat grey until `step` has painted its layers (a few per call). */
export function startAlleyTexture(): { tex: THREE.DataArrayTexture; step(ms: number): boolean } {
  const data = new Uint8Array(N * N * 4 * AL.COUNT);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = 128;
    data[i + 3] = 200;
  }
  const t = new THREE.DataArrayTexture(data, N, N, AL.COUNT);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  let li = 0;
  let cv: HTMLCanvasElement | null = null;
  return {
    tex: t,
    step(ms: number) {
      if (li >= PAINTERS.length) return true;
      const end = performance.now() + ms;
      cv ??= Object.assign(document.createElement('canvas'), { width: N, height: N });
      const g = cv.getContext('2d', { willReadFrequently: true })!;
      do {
        g.save();
        g.clearRect(0, 0, N, N);
        let rv = 0.8;
        PAINTERS[li](g, (v) => (rv = v));
        g.restore();
        const px = g.getImageData(0, 0, N, N).data;
        const o = li * N * N * 4;
        const r = rng(100 + li);
        for (let i = 0; i < N * N; i++) {
          data[o + i * 4] = px[i * 4];
          data[o + i * 4 + 1] = px[i * 4 + 1];
          data[o + i * 4 + 2] = px[i * 4 + 2];
          // roughness in alpha (with a little grain), cut out where nothing was painted
          data[o + i * 4 + 3] = px[i * 4 + 3] < 110 ? 0 : Math.max(12, Math.min(255, (rv + (r() - 0.5) * 0.08) * 255));
        }
        li++;
      } while (li < PAINTERS.length && performance.now() < end);
      if (li < PAINTERS.length) return false;
      cv = null;
      t.needsUpdate = true;
      return true;
    },
  };
}


/**
 * The light a villa door lamp throws (docs (76)), as amounts for an additive layer: three regions
 * of one linear-light texture, each mapped from the door's local frame (x along the wall, y up, z
 * out; the lamp's diffuser at (0, GLOW.lampY, ~0.06)).
 *  - u 0..0.5, v 0..1: the wall (and the door face in front of it), x in +-wallX, y wallY0..wallY1.
 *    A bright patch round the fixture that falls off fast above it (the housing shields the
 *    wall over the lamp) and runs down the wall as a fan that narrows and fades towards the
 *    ground, as the photographs of 센서등 on villa walls show (not a round disc).
 *  - u 0.5..1, v 0.5..1: the ground, x in +-poolX, z 0..poolZ: E = (H / d)^3 for a point at height
 *    H (cosine on the ground over d squared), cut by the fixture's cone, faded to nothing at the
 *    region's edge: a soft half-disc brightest at the wall's foot.
 *  - u 0.5..1, v 0..0.5: a canopy's underside just over the lamp, x in +-canX, z 0..canZ.
 * Every region falls to zero at its border (no bleed: no mipmaps, clamped). The cards add light
 * whatever the surface's colour, so the ground's and the canopy's amounts are already scaled by
 * about their albedo (asphalt, granite: 0.15-0.3), the wall's near the fixture left high.
 */
export const GLOW = { wallX: 1.5, wallY0: -0.32, wallY1: 3.0, lampY: 2.41, poolX: 3.0, poolZ: 3.6, canX: 0.9, canZ: 0.95, poolPeak: 0.16, canPeak: 0.12 } as const;

export function glowTexture(): THREE.DataTexture {
  const W = 256, H = 256;
  const d = new Uint8Array(W * H * 4);
  const ss = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const put = (c: number, r: number, a: number) => {
    const i = (r * W + c) * 4;
    const v = Math.round(255 * Math.max(0, Math.min(1, a)));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  };
  // wall
  for (let r = 0; r < H; r++)
    for (let c = 0; c < W / 2; c++) {
      const fu = (c + 0.5) / (W / 2), fv = (r + 0.5) / H;
      const x = (fu * 2 - 1) * GLOW.wallX, y = GLOW.wallY0 + fv * (GLOW.wallY1 - GLOW.wallY0);
      const dy = y - GLOW.lampY;
      // narrower below (the fan), wider at the fixture's sides
      const rr = Math.hypot(x * (dy < 0 ? 0.85 : 1.25), dy);
      const core = 1 / (1 + (rr / 0.2) ** 2) ** 1.3;
      // (the housing shields the wall above the fixture: by the angle over the horizontal)
      const up = dy > 0 ? ss(0.55, 0.05, Math.atan2(dy, Math.abs(x) + 0.04)) * Math.exp(-dy / 0.35) : 1;
      // the fan: within about 40 degrees of straight down, a long soft tail
      const phi = Math.atan2(Math.abs(x), Math.max(-dy, 1e-3));
      const cone = ss(0.85, 0.3, phi);
      const tail = Math.exp(Math.min(0, dy) / 0.9) * cone * 0.2 * ss(0, 0.25, -dy);
      let a = core * up * (0.3 + 0.7 * (dy < 0 ? cone : 0)) + tail;
      a *= ss(GLOW.wallX, GLOW.wallX * 0.7, Math.abs(x)) * ss(GLOW.wallY1, GLOW.wallY1 - 0.15, y) * ss(GLOW.wallY0, GLOW.wallY0 + 0.05, y);
      put(c, r, a);
    }
  // ground pool
  for (let r = H / 2; r < H; r++)
    for (let c = W / 2; c < W; c++) {
      const fu = (c - W / 2 + 0.5) / (W / 2), fv = (r - H / 2 + 0.5) / (H / 2);
      const x = (fu * 2 - 1) * GLOW.poolX, z = fv * GLOW.poolZ;
      const rho = Math.hypot(x, z - 0.06);
      const Hh = GLOW.lampY;
      const e = (Hh / Math.hypot(rho, Hh)) ** 3;
      const cone = ss(1.0, 0.3, Math.atan2(rho, Hh));
      let a = GLOW.poolPeak * e * cone * cone;
      a *= ss(Math.min(GLOW.poolX, GLOW.poolZ), 1.2, rho) * ss(GLOW.poolX, GLOW.poolX * 0.85, Math.abs(x)) * ss(GLOW.poolZ, GLOW.poolZ * 0.85, z);
      put(c, r, a);
    }
  // canopy underside
  for (let r = 0; r < H / 2; r++)
    for (let c = W / 2; c < W; c++) {
      const fu = (c - W / 2 + 0.5) / (W / 2), fv = (r + 0.5) / (H / 2);
      const x = (fu * 2 - 1) * GLOW.canX, z = fv * GLOW.canZ;
      const rho = Math.hypot(x, z - 0.08);
      let a = GLOW.canPeak / (1 + (rho / 0.22) ** 2) ** 1.4;
      a *= ss(GLOW.canX, GLOW.canX * 0.8, Math.abs(x)) * ss(GLOW.canZ, GLOW.canZ * 0.85, z);
      put(c, r, a);
    }
  // (light amounts, not colours: read linear)
  const t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}
