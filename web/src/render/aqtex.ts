// Procedural textures of 애겸타워 (render/aqtower.ts): each surface of the building gets its own
// canvas, drawn once when the model is built and let go with it. Colours were picked by eye from
// the reference photographs (looked at only, never used as images): light blue-grey banded curtain
// wall, the north-west front's grey-white stone and its warm yellow LED board, pale blue-grey
// panels with a black glass slit at the south-east end, cream concrete columns with panel joints,
// grey granite paving with a curving rail motif under the walkway.
import * as THREE from 'three';

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** Seeded random numbers (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class TexSet {
  readonly all: THREE.Texture[] = [];
  bytes = 0;
  /** `k`: resolution factor (0.5 on the lower quality tiers). */
  constructor(private k: number) {}
  make(w: number, h: number, draw: Draw, opts: { srgb?: boolean; repeat?: boolean; full?: boolean } = {}) {
    const W = Math.max(16, Math.round(w * (opts.full ? 1 : this.k))), Hh = Math.max(16, Math.round(h * (opts.full ? 1 : this.k)));
    const c = document.createElement('canvas');
    c.width = W;
    c.height = Hh;
    const g = c.getContext('2d')!;
    // drawn in a fixed coordinate space whatever the resolution
    g.scale(W / w, Hh / h);
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = opts.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    if (opts.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    // Let the canvas go once it is on the GPU (and after anything else that looks at it in the
    // same turn, as render/bmtex.ts' lazyCanvasTexture does). A lost context reloads the page.
    t.onUpdate = () =>
      queueMicrotask(() => {
        c.width = c.height = 0;
      });
    this.all.push(t);
    this.bytes += W * Hh * 4 * 1.33;
    return t;
  }
  dispose() {
    for (const t of this.all) t.dispose();
    this.all.length = 0;
  }
}

const rgb = (r: number, g: number, b: number, a = 1) => `rgba(${Math.round(Math.max(0, Math.min(255, r)))},${Math.round(Math.max(0, Math.min(255, g)))},${Math.round(Math.max(0, Math.min(255, b)))},${a})`;

/** Fine speckle (stone, concrete), `n` dots per 100 x 100 px. */
function speckle(g: CanvasRenderingContext2D, w: number, h: number, base: [number, number, number], n: number, r: () => number, amp = 0.18, a = 0.5) {
  const count = Math.round((w * h * n) / 10000);
  for (let i = 0; i < count; i++) {
    const k = 1 + (r() - 0.5) * 2 * amp;
    g.fillStyle = rgb(base[0] * k, base[1] * k, base[2] * k, a);
    g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
  }
}

/** Faint vertical runs of grime (weathered facades). */
function streaks(g: CanvasRenderingContext2D, w: number, h: number, r: () => number, n: number, a: number) {
  for (let i = 0; i < n; i++) {
    const x = r() * w, len = h * (0.2 + r() * 0.6), y = r() * h * 0.5;
    const grd = g.createLinearGradient(0, y, 0, y + len);
    grd.addColorStop(0, `rgba(40,44,48,${a})`);
    grd.addColorStop(1, 'rgba(40,44,48,0)');
    g.fillStyle = grd;
    g.fillRect(x, y, 1 + r() * 3, len);
  }
}

// ------------------------------------------------------------------ the tower
/**
 * Curtain wall: 6 m (four 1.5 m modules) by two floors, banded as in the street photo of the
 * front: per floor from the bottom a dark spandrel band (first 24% of the floor), then the light
 * blue-grey vision glass, each module split in two lites with a transom high up. The panes'
 * shades differ a little (each a slightly different reflection), the mullions are pale aluminium.
 * aqtower.ts' night shader reads the same layout from the UVs (AQ_PANE).
 */
export const CURTAIN_SPANDREL = 0.24;
export const curtain: Draw = (g, w, h) => {
  const r = rng(11);
  const sp = CURTAIN_SPANDREL;
  for (let f = 0; f < 2; f++) {
    const y0 = h - ((f + 1) * h) / 2, fh = h / 2, ph = fh * (1 - sp);
    for (let i = 0; i < 8; i++) {
      const x = (i * w) / 8;
      const k = 0.94 + r() * 0.1;
      // vision lite: sky-lit at the top, the street's reflection a little darker low down
      const grd = g.createLinearGradient(0, y0, 0, y0 + ph);
      grd.addColorStop(0, rgb(184 * k, 202 * k, 212 * k));
      grd.addColorStop(0.6, rgb(160 * k, 180 * k, 192 * k));
      grd.addColorStop(1, rgb(140 * k, 160 * k, 174 * k));
      g.fillStyle = grd;
      g.fillRect(x, y0, w / 8, ph);
      // a few lites with blinds drawn or a room seen through
      if (r() < 0.25) {
        g.fillStyle = `rgba(226,230,228,${0.25 + r() * 0.3})`;
        g.fillRect(x, y0, w / 8, ph * (0.2 + r() * 0.5));
      } else if (r() < 0.3) {
        g.fillStyle = 'rgba(70,84,94,0.35)';
        g.fillRect(x, y0 + ph * 0.3, w / 8, ph * 0.7);
      }
      if (r() < 0.4) {
        g.fillStyle = 'rgba(236,244,248,0.12)';
        g.beginPath();
        const s = r() * w * 0.06;
        g.moveTo(x + s, y0 + ph);
        g.lineTo(x + s + w * 0.03, y0 + ph);
        g.lineTo(x + s + w * 0.08, y0);
        g.lineTo(x + s + w * 0.05, y0);
        g.fill();
      }
    }
    // the spandrel band over the floor slab: dark grey-blue glass with a fine sill line
    g.fillStyle = rgb(48, 56, 64);
    g.fillRect(0, y0 + ph, w, fh * sp);
    g.fillStyle = 'rgba(96,108,116,0.6)';
    g.fillRect(0, y0 + ph + fh * sp * 0.35, w, 1.2);
    // transom high in the vision glass
    g.fillStyle = rgb(206, 212, 214);
    g.fillRect(0, y0 + ph * 0.24 - 1, w, 2);
  }
  // mullions: heavy at the 1.5 m modules, light between the two lites
  g.fillStyle = rgb(208, 214, 218);
  for (let i = 0; i <= 4; i++) g.fillRect((i * w) / 4 - 2, 0, 4, h);
  g.fillStyle = rgb(186, 194, 198);
  for (let i = 0; i < 4; i++) g.fillRect((i * w) / 4 + w / 8 - 1, 0, 2, h);
  for (let f = 0; f < 2; f++) {
    const y0 = h - ((f + 1) * h) / 2;
    g.fillStyle = rgb(208, 214, 218);
    g.fillRect(0, y0 - 1.5, w, 3);
    g.fillRect(0, y0 + (h / 2) * (1 - sp) - 1.5, w, 3);
  }
};

/**
 * Cool light grey stone panels of the north-west front (6 m x 6 m: 1.5 m x 1.2 m panels),
 * honed, a little uneven from panel to panel, fine open joints, faint weathering under the sills.
 * (Grey, not white: in the street photo the wall is clearly darker than the overcast sky, and a
 * white albedo burnt out to a blank sheet in the day picture of 높음.)
 */
export const STONE: [number, number, number] = [178, 182, 187];
export const stone: Draw = (g, w, h) => {
  const r = rng(41);
  const cols = 4, rows = 5;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const k = 0.95 + r() * 0.08;
      const x = (i * w) / cols, y = (j * h) / rows;
      const grd = g.createLinearGradient(x, y, x + w / cols, y + h / rows);
      grd.addColorStop(0, rgb(STONE[0] * k, STONE[1] * k, STONE[2] * k));
      grd.addColorStop(1, rgb(STONE[0] * k * 0.95, STONE[1] * k * 0.95, STONE[2] * k * 0.955));
      g.fillStyle = grd;
      g.fillRect(x, y, w / cols, h / rows);
    }
  }
  speckle(g, w, h, [STONE[0] - 8, STONE[1] - 8, STONE[2] - 9], 120, r, 0.07, 0.35);
  streaks(g, w, h, r, 10, 0.05);
  g.fillStyle = rgb(112, 116, 122);
  for (let i = 0; i <= cols; i++) g.fillRect((i * w) / cols - 1, 0, 2, h);
  for (let j = 0; j <= rows; j++) g.fillRect(0, (j * h) / rows - 1, w, 2);
  g.fillStyle = 'rgba(120,124,124,0.18)';
  for (let j = 0; j < rows; j++) g.fillRect(0, (j * h) / rows + 1, w, 2.5);
};

/**
 * The glazing low in the front's frame, under the LED board (4.2 m x 5 m a repeat: four narrow
 * lites, two rows): pale, milky blue-white glass in white frames, as it reads in the street photo
 * (much lighter than the tower's curtain wall above).
 */
export const frit: Draw = (g, w, h) => {
  const r = rng(47);
  const split = 0.42;
  for (let j = 0; j < 2; j++) {
    const y0 = j ? h * split : 0, ph = j ? h * (1 - split) : h * split;
    for (let i = 0; i < 4; i++) {
      const k = 0.96 + r() * 0.07;
      const x = (i * w) / 4;
      const grd = g.createLinearGradient(0, y0, 0, y0 + ph);
      grd.addColorStop(0, rgb(206 * k, 220 * k, 228 * k));
      grd.addColorStop(1, rgb(182 * k, 199 * k, 210 * k));
      g.fillStyle = grd;
      g.fillRect(x, y0, w / 4, ph);
      if (r() < 0.3) {
        g.fillStyle = 'rgba(240,246,248,0.22)';
        g.fillRect(x, y0, w / 4, ph * (0.3 + r() * 0.5));
      }
    }
  }
  g.fillStyle = rgb(226, 230, 232);
  for (let i = 0; i <= 4; i++) g.fillRect((i * w) / 4 - 3, 0, 6, h);
  g.fillRect(0, h * split - 3, w, 6);
  g.fillRect(0, 0, w, 4);
  g.fillRect(0, h - 4, w, 4);
};

/**
 * The big LED board in the front's frame: one bright warm yellow (picked by eye, not a palette
 * colour) with a small AQ PLAZA mark in the middle and the LED pitch faintly showing. The same
 * picture is the board's light.
 */
export const LED_YELLOW: [number, number, number] = [242, 186, 66];
export const led: Draw = (g, w, h) => {
  const [R, G, B] = LED_YELLOW;
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, rgb(R + 4, G + 6, B + 6));
  grd.addColorStop(1, rgb(R - 6, G - 8, B - 4));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(120,80,20,0.07)';
  for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  const px = h * 0.075;
  g.font = `300 ${px}px Pretendard, sans-serif`;
  const wa = g.measureText('AQ').width;
  g.font = `700 ${px * 0.42}px Pretendard, sans-serif`;
  const wp = g.measureText('P L A Z A').width;
  const x0 = (w - wa - px * 0.25 - wp) / 2;
  g.fillStyle = rgb(78, 62, 40);
  g.font = `300 ${px}px Pretendard, sans-serif`;
  g.fillText('AQ', x0, h * 0.5);
  g.font = `700 ${px * 0.42}px Pretendard, sans-serif`;
  g.fillText('P L A Z A', x0 + wa + px * 0.25, h * 0.51);
};

/** The AQ PLAZA letter box at the tower's foot (7.2 m x 3.6 m): thin dark AQ over spaced PLAZA. */
export function aqPlaza(lit: boolean): Draw {
  return (g, w, h) => {
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = rgb(STONE[0] + 6, STONE[1] + 6, STONE[2] + 6);
      g.fillRect(0, 0, w, h);
      const r = rng(61);
      speckle(g, w, h, [STONE[0], STONE[1], STONE[2]], 60, r, 0.05, 0.3);
      g.fillStyle = rgb(120, 124, 128);
      g.fillRect(0, h - 3, w, 3);
    }
    const ink = lit ? 'rgba(255,248,236,1)' : rgb(30, 32, 36);
    g.fillStyle = ink;
    g.strokeStyle = ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // AQ in thin strokes, as cut steel letters
    fit(g, 'AQ', 200, h * 0.62, w * 0.6);
    g.lineWidth = h * 0.02;
    g.fillText('AQ', w / 2, h * 0.38);
    g.strokeText('AQ', w / 2, h * 0.38);
    fit(g, 'P   L   A   Z   A', 800, h * 0.17, w * 0.62);
    g.fillText('P   L   A   Z   A', w / 2, h * 0.8);
  };
}

/**
 * The tenants' letter band under the canopy (28 m x 3.2 m): light stone, and on its right two rows
 * of three shop names (fictional brands of docs/brand-bible.md), dark cut letters. `lit`: letters.
 */
export function tenants(lit: boolean): Draw {
  return (g, w, h) => {
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
    } else {
      // the stone tile (6 m square) repeated along the band's 28 m, its 3.2 m height clipped
      g.save();
      g.beginPath();
      g.rect(0, 0, w, h);
      g.clip();
      const tw = (w * 6) / 28.1, th = (h * 6) / 3.2;
      for (let x = 0; x < w; x += tw) {
        g.save();
        g.translate(x, 0);
        stone(g, tw, th);
        g.restore();
      }
      g.restore();
    }
    const rows = [
      ['MWOSINSA', '올리브올드', '다사소'],
      ['스타덕스', '인생여덟컷', '기가커피'],
    ];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // (letters over a metre high: they are read from across 양화로)
    const x0 = w * 0.32, x1 = w * 0.985, cw = (x1 - x0) / 3;
    rows.forEach((row, j) => {
      const y = h * (0.27 + j * 0.46);
      row.forEach((name, i) => {
        const x = x0 + cw * (i + 0.5);
        fit(g, name, 900, h * 0.36, cw * 0.88);
        if (!lit) {
          // raised letters: their shade on the stone, a light upper edge
          g.fillStyle = 'rgba(30,30,34,0.4)';
          g.fillText(name, x + h * 0.012, y + h * 0.02);
          g.fillStyle = 'rgba(236,238,240,0.8)';
          g.fillText(name, x - h * 0.004, y - h * 0.008);
        }
        g.fillStyle = lit ? 'rgba(255,246,230,1)' : rgb(24, 25, 29);
        g.fillText(name, x, y);
      });
    });
  };
}

/**
 * The park's lawn under the pines (4 m square): short grass in mixed greens, worn paler where
 * people cut across, fallen needles in rusty flecks.
 */
export const lawn: Draw = (g, w, h) => {
  const r = rng(71);
  g.fillStyle = rgb(92, 112, 60);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * h, rr = w * (0.06 + r() * 0.16);
    const grd = g.createRadialGradient(x, y, 0, x, y, rr);
    const k = r();
    grd.addColorStop(0, k < 0.35 ? 'rgba(150,146,92,0.45)' : k < 0.7 ? 'rgba(70,96,44,0.5)' : 'rgba(118,136,70,0.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) g.fillRect(x + ox - rr, y + oy - rr, rr * 2, rr * 2);
  }
  // blades
  for (let i = 0; i < (w * h) / 6; i++) {
    const k = 0.75 + r() * 0.5;
    g.fillStyle = rgb(96 * k, 124 * k, 62 * k, 0.6);
    g.fillRect(r() * w, r() * h, 1, 2 + r() * 2);
  }
  // fallen needles
  for (let i = 0; i < (w * h) / 90; i++) {
    g.fillStyle = rgb(150 + r() * 30, 96 + r() * 20, 50, 0.7);
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1);
  }
};

// ------------------------------------------------------------------ the neighbours' details
/** Green glass louvres in front of a glazed strip (2 m square): horizontal blades every 0.25 m. */
export const louver: Draw = (g, w, h) => {
  const r = rng(81);
  g.fillStyle = rgb(44, 66, 62);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const y = (i * h) / 8, k = 0.92 + r() * 0.12;
    const grd = g.createLinearGradient(0, y, 0, y + h / 8);
    grd.addColorStop(0, rgb(150 * k, 186 * k, 170 * k));
    grd.addColorStop(0.55, rgb(96 * k, 136 * k, 122 * k));
    grd.addColorStop(1, rgb(40, 58, 54));
    g.fillStyle = grd;
    g.fillRect(0, y, w, h / 8 - 2);
  }
  g.fillStyle = rgb(170, 176, 172);
  g.fillRect(0, 0, 3, h);
  g.fillRect(w - 3, 0, 3, h);
};

/** Red brick in stretcher bond (2 m square: 0.21 x 0.07 m bricks), pale mortar. */
export const brick: Draw = (g, w, h) => {
  const r = rng(91);
  g.fillStyle = rgb(196, 186, 172);
  g.fillRect(0, 0, w, h);
  const bw = (w * 0.215) / 2, bh = (h * 0.075) / 2;
  for (let j = 0, y = 0; y < h; j++, y += bh) {
    for (let x = j % 2 ? -bw / 2 : 0; x < w; x += bw) {
      const k = 0.85 + r() * 0.3;
      g.fillStyle = rgb(150 * k, 70 * k, 52 * k);
      g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }
};

/**
 * The officetel's tall billboard (6.5 m x 22 m): an ad for the neighbourhood video app 웅성
 * (docs/brand-bible.md), a phone with a play mark, the name, a line of copy. `lit`: its lamps.
 */
export function billboard(lit: boolean): Draw {
  return (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, rgb(28, 36, 64));
    grd.addColorStop(1, rgb(58, 46, 92));
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    if (lit) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(0, 0, w, h);
    }
    // the phone
    const px = w * 0.2, py = h * 0.12, pw = w * 0.6, ph = h * 0.42;
    g.fillStyle = rgb(232, 230, 226);
    g.fillRect(px, py, pw, ph);
    g.fillStyle = rgb(232, 96, 76);
    g.fillRect(px + pw * 0.06, py + ph * 0.05, pw * 0.88, ph * 0.86);
    g.fillStyle = rgb(250, 246, 238);
    g.beginPath();
    g.moveTo(px + pw * 0.4, py + ph * 0.36);
    g.lineTo(px + pw * 0.66, py + ph * 0.48);
    g.lineTo(px + pw * 0.4, py + ph * 0.6);
    g.fill();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = rgb(250, 246, 238);
    fit(g, '웅성', 800, w * 0.36, w * 0.86);
    g.fillText('웅성', w / 2, h * 0.66);
    fit(g, '우리 동네 영상, 지금 웅성웅성', 500, w * 0.075, w * 0.86);
    g.fillText('우리 동네 영상, 지금 웅성웅성', w / 2, h * 0.76);
    g.fillStyle = rgb(232, 96, 76);
    g.fillRect(w * 0.3, h * 0.83, w * 0.4, h * 0.035);
    g.fillStyle = rgb(250, 246, 238);
    fit(g, '앱 내려받기', 700, w * 0.06, w * 0.36);
    g.fillText('앱 내려받기', w / 2, h * 0.848);
  };
}

/** A shop's fascia: the name in white on a deep colour (the drugstore, the cinema sign). */
export function fascia(text: string, bg: [number, number, number], lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : rgb(...bg);
    g.fillRect(0, 0, w, h);
    g.fillStyle = lit ? 'rgba(255,250,240,1)' : rgb(248, 246, 240);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fit(g, text, 800, h * 0.66, w * 0.9);
    g.fillText(text, w / 2, h * 0.54);
  };
}

/** The rooftop name at the front's top edge (8 m x 2 m): 애겸 in deep slate on white. */
export function roofName(lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : rgb(236, 236, 232);
    g.fillRect(0, 0, w, h);
    g.fillStyle = lit ? 'rgba(255,250,240,1)' : rgb(58, 68, 82);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fit(g, '애겸', 800, h * 0.78, w * 0.9);
    g.fillText('애겸', w / 2, h * 0.54);
  };
}

/** The round group mark beside it (drawn into a square, the disc cut from it): a split ring. */
export function roofMark(lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : rgb(214, 216, 218);
    g.fillRect(0, 0, w, h);
    const c = w / 2;
    if (!lit) {
      const grd = g.createRadialGradient(c * 0.8, c * 0.7, 0, c, c, c);
      grd.addColorStop(0, rgb(240, 242, 244));
      grd.addColorStop(1, rgb(176, 180, 186));
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    }
    g.strokeStyle = lit ? 'rgba(255,250,240,1)' : rgb(58, 68, 82);
    g.lineWidth = w * 0.09;
    g.beginPath();
    g.arc(c, c, w * 0.3, Math.PI * 0.15, Math.PI * 1.15);
    g.stroke();
    g.beginPath();
    g.arc(c, c, w * 0.3, Math.PI * 1.3, Math.PI * 1.95);
    g.stroke();
  };
}

/** Large pale blue-grey panels, 1.5 m x 3 m (texture spans 6 x 6 m), dark open joints, fixings. */
export const panel: Draw = (g, w, h) => {
  const r = rng(23);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 4; i++) {
      const k = 0.95 + r() * 0.09;
      const x = (i * w) / 4, y = (j * h) / 2;
      const grd = g.createLinearGradient(x, y, x + w / 4, y + h / 2);
      grd.addColorStop(0, rgb(172 * k, 181 * k, 188 * k));
      grd.addColorStop(1, rgb(160 * k, 170 * k, 178 * k));
      g.fillStyle = grd;
      g.fillRect(x, y, w / 4, h / 2);
    }
  }
  speckle(g, w, h, [168, 177, 184], 30, r, 0.06, 0.35);
  streaks(g, w, h, r, 18, 0.07);
  g.fillStyle = rgb(58, 64, 70);
  for (let i = 0; i <= 4; i++) g.fillRect((i * w) / 4 - 1.5, 0, 3, h);
  for (let j = 0; j <= 2; j++) g.fillRect(0, (j * h) / 2 - 1.5, w, 3);
  g.fillStyle = 'rgba(90,96,102,0.7)';
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) for (const [a, b] of [[0.06, 0.04], [0.94, 0.04], [0.06, 0.96], [0.94, 0.96]]) g.fillRect(((i + a) * w) / 4 - 1, ((j + b) * h) / 2 - 1, 2.2, 2.2);
};

/** The black glass slit: dark glass, faint transoms at each floor (2.5 m x 7 m). */
export const slit: Draw = (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, w, 0);
  grd.addColorStop(0, rgb(22, 28, 38));
  grd.addColorStop(0.5, rgb(34, 42, 56));
  grd.addColorStop(1, rgb(20, 26, 36));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(70, 78, 88);
  g.fillRect(0, 0, w, 2);
  g.fillRect(0, h / 2 - 1, w, 2);
  g.fillRect(w / 2 - 1, 0, 2, h);
};

/**
 * The mall's upper floors (6 m x one 5.3 m floor): a dark band over the slab, pale silver panels
 * (frosted glass and metal, as seen behind the exits) and a clear clerestory strip under the
 * next floor where the mall's ceiling lights show. `lit`: the emissive copy (only the lights).
 */
export function podium(lit: boolean): Draw {
  return (g, w, h) => {
    const r = rng(31);
    const f = (m: number) => h - (m / 5.3) * h; // metres above the floor -> canvas y
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      // ceiling lights seen through the clerestory, warm white
      for (let i = 0; i < 16; i++) {
        const x = (i + 0.5) * (w / 16);
        const grd = g.createRadialGradient(x, f(4.75), 0, x, f(4.75), w / 22);
        grd.addColorStop(0, 'rgba(255,226,180,1)');
        grd.addColorStop(1, 'rgba(255,200,140,0)');
        g.fillStyle = grd;
        g.fillRect(x - w / 20, f(5.1), w / 10, f(4.1) - f(5.1));
      }
      g.fillStyle = 'rgba(255,214,160,0.35)';
      g.fillRect(0, f(5.0), w, f(4.1) - f(5.0));
      return;
    }
    // slab band
    g.fillStyle = rgb(92, 98, 104);
    g.fillRect(0, f(0.6), w, f(0) - f(0.6));
    // panels 1.5 m wide, three rows
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        const k = 0.94 + r() * 0.1;
        const y0 = f(0.6 + (j + 1) * 1.15), y1 = f(0.6 + j * 1.15);
        g.fillStyle = rgb(208 * k, 214 * k, 218 * k);
        g.fillRect((i * w) / 4, y0, w / 4, y1 - y0);
      }
    }
    speckle(g, w, h, [210, 215, 220], 12, r, 0.05, 0.3);
    // clerestory: dark glass with the ceiling seen through it
    const grd = g.createLinearGradient(0, f(5.0), 0, f(4.05));
    grd.addColorStop(0, rgb(70, 82, 92));
    grd.addColorStop(1, rgb(108, 124, 134));
    g.fillStyle = grd;
    g.fillRect(0, f(5.0), w, f(4.05) - f(5.0));
    g.fillStyle = rgb(120, 126, 130);
    g.fillRect(0, f(5.3), w, f(5.0) - f(5.3));
    // joints and mullions
    g.fillStyle = rgb(140, 146, 150);
    for (let i = 0; i <= 8; i++) g.fillRect((i * w) / 8 - (i % 2 ? 0.8 : 1.5), f(5.0), i % 2 ? 1.6 : 3, f(0.6) - f(5.0));
    for (let j = 0; j <= 3; j++) g.fillRect(0, f(0.6 + j * 1.15) - 1.2, w, 2.4);
    g.fillRect(0, f(4.05) - 1.5, w, 3);
    streaks(g, w, h, r, 10, 0.05);
  };
}

/**
 * Ground-floor shop glazing (6 m x 5.3 m): two 3 m panes with a transom at 3.6 m, the shops
 * behind (shelves, counters, a lit ceiling) seen through tinted glass. `lit`: the light alone.
 */
export function shop(lit: boolean): Draw {
  return (g, w, h) => {
    const r = rng(lit ? 41 : 41);
    const f = (m: number) => h - (m / 5.3) * h;
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
    } else {
      // the interior: a warm floor, pale back wall, shelving
      g.fillStyle = rgb(96, 92, 86);
      g.fillRect(0, 0, w, h);
      g.fillStyle = rgb(150, 142, 128);
      g.fillRect(0, f(3.4), w, f(0.4) - f(3.4));
    }
    for (let p = 0; p < 2; p++) {
      const x0 = (p * w) / 2;
      for (let s = 0; s < 5; s++) {
        const sx = x0 + (s + 0.2 + r() * 0.3) * (w / 10);
        const sh = 1.2 + r() * 1.3;
        const c = [[188, 92, 74], [74, 112, 150], [214, 196, 160], [96, 140, 98], [232, 228, 220]][Math.floor(r() * 5)];
        if (lit) {
          g.fillStyle = 'rgba(255,236,200,0.55)';
          g.fillRect(sx, f(sh + 0.1), w / 14, f(0.2) - f(sh + 0.1));
        } else {
          g.fillStyle = rgb(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8);
          g.fillRect(sx, f(sh), w / 14, f(0.2) - f(sh));
          g.fillStyle = 'rgba(30,26,22,0.5)';
          for (let k = 1; k < 4; k++) g.fillRect(sx, f((sh * k) / 4), w / 14, 1.5);
        }
      }
      // ceiling lights
      for (let k = 0; k < 4; k++) {
        const x = x0 + (k + 0.5) * (w / 8);
        g.fillStyle = lit ? 'rgba(255,240,214,1)' : rgb(236, 232, 220);
        g.fillRect(x - w / 40, f(3.35), w / 20, 3);
      }
    }
    if (lit) {
      const grd = g.createLinearGradient(0, f(3.5), 0, f(0));
      grd.addColorStop(0, 'rgba(255,222,170,0.45)');
      grd.addColorStop(1, 'rgba(255,210,150,0.12)');
      g.fillStyle = grd;
      g.fillRect(0, f(3.5), w, f(0) - f(3.5));
      return;
    }
    // the glass over it: a cool tint, brighter (reflecting) higher up
    const gl = g.createLinearGradient(0, 0, 0, h);
    gl.addColorStop(0, 'rgba(150,170,180,0.55)');
    gl.addColorStop(0.35, 'rgba(110,130,140,0.4)');
    gl.addColorStop(1, 'rgba(70,84,92,0.35)');
    g.fillStyle = gl;
    g.fillRect(0, 0, w, h);
    // the sign zone over the transom and the frames
    g.fillStyle = rgb(58, 62, 66);
    g.fillRect(0, f(4.45), w, f(3.6) - f(4.45));
    g.fillStyle = rgb(176, 180, 184);
    for (const m of [0, 3.6, 4.45, 5.3]) g.fillRect(0, f(m) - 2, w, 4);
    for (let i = 0; i <= 2; i++) g.fillRect((i * w) / 2 - 3, 0, 6, h);
    g.fillRect(w / 4 - 1.5, f(5.3), 3, f(4.45) - f(5.3));
    g.fillRect((3 * w) / 4 - 1.5, f(5.3), 3, f(4.45) - f(5.3));
  };
}

/** Plant floor louvres (the 6th floor) and the rooftop screens: horizontal blades, 2 m square. */
export const grille: Draw = (g, w, h) => {
  const r = rng(53);
  g.fillStyle = rgb(70, 74, 78);
  g.fillRect(0, 0, w, h);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n;
    const grd = g.createLinearGradient(0, y, 0, y + h / n);
    grd.addColorStop(0, rgb(170, 174, 178));
    grd.addColorStop(0.6, rgb(128, 132, 136));
    grd.addColorStop(1, rgb(60, 64, 68));
    g.fillStyle = grd;
    g.fillRect(0, y, w, (h / n) * 0.82);
  }
  g.fillStyle = rgb(90, 94, 98);
  for (let i = 0; i <= 2; i++) g.fillRect((i * w) / 2 - 2, 0, 4, h);
  streaks(g, w, h, r, 8, 0.08);
};

/** Roof surfaces: pale concrete pavers on pedestals, 0.6 m, drain lines (4 m square). */
export const roofPaver: Draw = (g, w, h) => {
  const r = rng(61);
  const n = 7;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const k = 0.9 + r() * 0.14;
      g.fillStyle = rgb(176 * k, 174 * k, 168 * k);
      g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
    }
  }
  speckle(g, w, h, [170, 168, 162], 40, r, 0.15, 0.4);
  g.fillStyle = rgb(96, 96, 92);
  for (let i = 0; i <= n; i++) {
    g.fillRect((i * w) / n - 1, 0, 2, h);
    g.fillRect(0, (i * h) / n - 1, w, 2);
  }
  for (let i = 0; i < 6; i++) {
    g.fillStyle = 'rgba(60,62,58,0.12)';
    g.beginPath();
    g.arc(r() * w, r() * h, 10 + r() * 30, 0, Math.PI * 2);
    g.fill();
  }
};

/** Terrace decking: hardwood boards 14 cm wide, butt joints staggered (2 m square). */
export const deck: Draw = (g, w, h) => {
  const r = rng(67);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const y = (i * h) / n;
    let x = -r() * w * 0.5;
    while (x < w) {
      const len = w * (0.3 + r() * 0.5);
      const k = 0.85 + r() * 0.25;
      g.fillStyle = rgb(150 * k, 106 * k, 72 * k);
      g.fillRect(x, y, len, h / n);
      for (let s = 0; s < 6; s++) {
        g.fillStyle = `rgba(80,52,30,${0.08 + r() * 0.1})`;
        g.fillRect(x, y + r() * (h / n), len, 1);
      }
      g.fillStyle = 'rgba(40,26,16,0.7)';
      g.fillRect(x, y, 1.5, h / n);
      x += len;
    }
    g.fillStyle = 'rgba(30,20,12,0.85)';
    g.fillRect(0, y, w, 1.5);
  }
};

/** Cream-grey concrete column cladding: panel joints every 0.9 m and at the quarters (one turn x 5.4 m). */
export const column: Draw = (g, w, h) => {
  const r = rng(71);
  g.fillStyle = rgb(STONE[0] - 6, STONE[1] - 6, STONE[2] - 8);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [STONE[0] - 10, STONE[1] - 10, STONE[2] - 12], 60, r, 0.06, 0.4);
  // soft shading round the drum is left to the lighting; a slight grime at the foot
  const grd = g.createLinearGradient(0, h * 0.82, 0, h);
  grd.addColorStop(0, 'rgba(90,84,74,0)');
  grd.addColorStop(1, 'rgba(90,84,74,0.25)');
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(118, 120, 122);
  for (let j = 0; j <= 6; j++) g.fillRect(0, (j * h) / 6 - 1, w, 2);
  for (let i = 0; i <= 4; i++) g.fillRect((i * w) / 4 - 1, 0, 2, h);
};

/**
 * The walkway's ceiling: linear aluminium louvres 15 cm apart, with round downlights (3 m square).
 * `lit`: the lamps alone.
 */
export function soffit(lit: boolean): Draw {
  return (g, w, h) => {
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = rgb(60, 62, 64);
      g.fillRect(0, 0, w, h);
      const n = 20;
      for (let i = 0; i < n; i++) {
        const x = (i * w) / n;
        const grd = g.createLinearGradient(x, 0, x + w / n, 0);
        grd.addColorStop(0, rgb(196, 198, 198));
        grd.addColorStop(1, rgb(150, 152, 154));
        g.fillStyle = grd;
        g.fillRect(x, 0, (w / n) * 0.7, h);
      }
    }
    for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.75]]) {
      const x = cx * w, y = cy * h, rr = w * 0.045;
      if (lit) {
        const grd = g.createRadialGradient(x, y, 0, x, y, rr * 1.6);
        grd.addColorStop(0, 'rgba(255,240,215,1)');
        grd.addColorStop(0.6, 'rgba(255,230,190,0.9)');
        grd.addColorStop(1, 'rgba(255,220,180,0)');
        g.fillStyle = grd;
        g.beginPath();
        g.arc(x, y, rr * 1.6, 0, Math.PI * 2);
        g.fill();
      } else {
        g.fillStyle = rgb(40, 40, 42);
        g.beginPath();
        g.arc(x, y, rr * 1.25, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = rgb(236, 234, 226);
        g.beginPath();
        g.arc(x, y, rr, 0, Math.PI * 2);
        g.fill();
      }
    }
  };
}

/**
 * Pavement round the building: flamed granite setts 0.6 x 0.3 m in running bond, bands of dark,
 * mid and light grey as laid along the forest trail and at the exits (4.8 m square).
 */
export const paving: Draw = (g, w, h) => {
  const r = rng(83);
  const rows = 16, cols = 8;
  const shades = [[112, 114, 118], [146, 148, 150], [176, 177, 178]];
  for (let j = 0; j < rows; j++) {
    const band = Math.floor(j / 2 + r() * 0.5) % 3;
    const off = (j % 2) * 0.5;
    for (let i = -1; i < cols; i++) {
      const s = r() < 0.15 ? shades[Math.floor(r() * 3)] : shades[band];
      const k = 0.94 + r() * 0.1;
      g.fillStyle = rgb(s[0] * k, s[1] * k, s[2] * k);
      g.fillRect(((i + off) * w) / cols, (j * h) / rows, w / cols, h / rows);
    }
  }
  speckle(g, w, h, [140, 142, 144], 70, r, 0.25, 0.35);
  g.fillStyle = 'rgba(52,54,56,0.9)';
  for (let j = 0; j <= rows; j++) g.fillRect(0, (j * h) / rows - 1, w, 2);
  for (let j = 0; j < rows; j++) {
    const off = (j % 2) * 0.5;
    for (let i = 0; i <= cols; i++) g.fillRect(((i + off) * w) / cols - 1, (j * h) / rows, 2, h / rows);
  }
};

/**
 * The walkway under the building (the 숲길 laid in memory of the railway): pale grey granite
 * squares 0.6 m with two pairs of dark rails curving through (gauge 1.435 m), 9.6 m square;
 * the rails leave each edge where they enter the opposite one, so the floor tiles seamlessly.
 */
export const rails: Draw = (g, w, h) => {
  const r = rng(89);
  const n = 16;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const k = 0.92 + r() * 0.12;
      g.fillStyle = rgb(158 * k, 160 * k, 162 * k);
      g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
    }
  }
  speckle(g, w, h, [156, 158, 160], 70, r, 0.22, 0.35);
  g.fillStyle = 'rgba(96,98,100,0.9)';
  for (let i = 0; i <= n; i++) {
    g.fillRect((i * w) / n - 0.8, 0, 1.6, h);
    g.fillRect(0, (i * h) / n - 0.8, w, 1.6);
  }
  // rails: y(x) = y0 + A sin(2 pi x / w), so they meet themselves across the edges
  const gauge = (1.435 / 9.6) * h;
  g.strokeStyle = rgb(70, 72, 76);
  g.lineCap = 'butt';
  g.lineWidth = w * 0.006;
  for (const [y0, A, ph] of [[0.28, 0.08, 0], [0.74, 0.06, Math.PI * 0.7]]) {
    for (const d of [0, gauge]) {
      g.beginPath();
      for (let s = 0; s <= 64; s++) {
        const x = (s / 64) * w;
        const y = y0 * h + d + A * h * Math.sin((2 * Math.PI * s) / 64 + ph);
        if (s) g.lineTo(x, y);
        else g.moveTo(x, y);
      }
      g.stroke();
    }
  }
};

/** Planters and benches' bodies: honed light granite (1 m square). */
export const granite: Draw = (g, w, h) => {
  const r = rng(97);
  g.fillStyle = rgb(184, 182, 177);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [180, 178, 172], 220, r, 0.35, 0.6);
  g.fillStyle = 'rgba(90,90,88,0.6)';
  g.fillRect(0, 0, w, 1.5);
  g.fillRect(0, 0, 1.5, h);
};

/**
 * Tactile paving, one 0.3 m block a repeat: worn yellow polymer, four raised bars along the walk
 * (along x) for the guide line, or a grid of domes for the stop blocks at its ends and turns.
 */
export const tactile = (dots: boolean): Draw => (g, w, h) => {
  const r = rng(dots ? 109 : 107);
  g.fillStyle = rgb(206, 166, 40);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [214, 172, 44], 160, r, 0.3, 0.5);
  // grime in the joints
  g.fillStyle = 'rgba(70,60,30,0.75)';
  g.fillRect(0, 0, w, 2);
  g.fillRect(0, 0, 2, h);
  const bump = (x: number, y: number, rx: number, ry: number) => {
    g.fillStyle = 'rgba(80,62,12,0.45)';
    g.beginPath();
    g.ellipse(x + 1.2, y + 1.6, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgb(232, 194, 64);
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,240,190,0.35)';
    g.beginPath();
    g.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.45, ry * 0.4, 0, 0, Math.PI * 2);
    g.fill();
  };
  if (dots) {
    const n = 6;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) bump(((i + 0.5) / n) * w, ((j + 0.5) / n) * h, w * 0.045, h * 0.045);
  } else {
    for (let j = 0; j < 4; j++) {
      const y = ((j + 0.5) / 4) * h;
      for (let x = w * 0.1; x < w * 0.9; x += 1.5) bump(x, y, w * 0.035, h * 0.04);
      bump(w * 0.1, y, w * 0.04, h * 0.045);
      bump(w * 0.9, y, w * 0.04, h * 0.045);
    }
  }
};

/** Stone bollards' cap band: brushed stainless with a reflective band (0.3 m round). */
export const bollardBand: Draw = (g, w, h) => {
  const r = rng(113);
  g.fillStyle = rgb(150, 154, 158);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,44,48'},${0.05 + r() * 0.08})`;
    g.fillRect(0, r() * h, w, 1);
  }
  g.fillStyle = rgb(226, 228, 222);
  g.fillRect(0, h * 0.38, w, h * 0.24);
};

/** Low shrubs and ground cover in the planters, seen from above and the side (2 m square). */
export const shrub: Draw = (g, w, h) => {
  const r = rng(101);
  g.fillStyle = rgb(44, 62, 36);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) {
    const k = 0.7 + r() * 0.7;
    g.fillStyle = rgb(60 * k, 98 * k, 46 * k, 0.8);
    g.beginPath();
    g.ellipse(r() * w, r() * h, 2 + r() * 5, 1.5 + r() * 3, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
};

/** Painted steel of the exit canopies and the hotel canopy: silver grey panels with seams (2 m square). */
export const steel: Draw = (g, w, h) => {
  const r = rng(107);
  g.fillStyle = rgb(146, 150, 155);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,44,48'},0.04)`;
    g.fillRect(0, r() * h, w, 1 + r() * 2);
  }
  streaks(g, w, h, r, 10, 0.08);
  g.fillStyle = rgb(100, 104, 108);
  g.fillRect(0, h / 2 - 1, w, 2);
  g.fillRect(w / 2 - 1, 0, 2, h);
};

/** Grooved concrete of the car park ramp and its walls, a yellow and black kerb stripe low down (4 m). */
export const ramp: Draw = (g, w, h) => {
  const r = rng(113);
  g.fillStyle = rgb(128, 128, 124);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [126, 126, 122], 50, r, 0.2, 0.4);
  g.fillStyle = 'rgba(70,70,68,0.6)';
  for (let i = 0; i < 20; i++) g.fillRect(0, (i * h) / 20, w, 2);
  // hazard stripes along the bottom 0.3 m
  const sh = (0.3 / 4) * h;
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? rgb(30, 30, 30) : rgb(226, 182, 44);
    g.beginPath();
    const x = (i * w) / 16;
    g.moveTo(x, h);
    g.lineTo(x + w / 16, h);
    g.lineTo(x + w / 16 + sh, h - sh);
    g.lineTo(x + sh, h - sh);
    g.fill();
  }
};

/** The dark mouth of the car park beyond the ramp: a lit ceiling strip fading into the dark. */
export const tunnel: Draw = (g, w, h) => {
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, rgb(40, 42, 44));
  grd.addColorStop(0.5, rgb(18, 19, 20));
  grd.addColorStop(1, rgb(30, 31, 32));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(230,240,236,0.8)';
  g.fillRect(w * 0.42, h * 0.12, w * 0.16, h * 0.02);
  g.fillStyle = 'rgba(230,240,236,0.35)';
  g.fillRect(w * 0.45, h * 0.24, w * 0.1, h * 0.012);
};

/** The mall lobby's floor: polished pale stone, 0.8 m squares, a soft sheen (3.2 m square). */
export const lobbyFloor: Draw = (g, w, h) => {
  const r = rng(127);
  const n = 4;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const k = 0.95 + r() * 0.07;
      g.fillStyle = rgb(224 * k, 220 * k, 212 * k);
      g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
    }
  speckle(g, w, h, [210, 206, 198], 90, r, 0.12, 0.35);
  g.fillStyle = 'rgba(160,156,148,0.8)';
  for (let i = 0; i <= n; i++) {
    g.fillRect((i * w) / n - 0.7, 0, 1.4, h);
    g.fillRect(0, (i * h) / n - 0.7, w, 1.4);
  }
};

/** The lobby's ceiling: white panels with long light lines (4 m square). `lit`: the lights alone. */
export function ceiling(lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : rgb(226, 226, 222);
    g.fillRect(0, 0, w, h);
    if (!lit) {
      g.fillStyle = 'rgba(150,150,146,0.7)';
      for (let i = 0; i <= 4; i++) {
        g.fillRect((i * w) / 4 - 0.7, 0, 1.4, h);
        g.fillRect(0, (i * h) / 4 - 0.7, w, 1.4);
      }
    }
    g.fillStyle = lit ? 'rgba(255,246,228,1)' : rgb(250, 248, 240);
    for (const y of [0.25, 0.75]) g.fillRect(0, y * h - h * 0.012, w, h * 0.024);
  };
}

/** Shop fronts round the lobby: four fronts in one strip (each 4 m wide, 5.3 m tall), generic names. */
export function lobbyShops(lit: boolean): Draw {
  return (g, w, h) => {
    const names = ['BEAUTY & CARE', 'LIFE GOODS', 'COFFEE STAND', 'CHARACTER SHOP'];
    const tints = [[204, 176, 164], [180, 196, 176], [196, 170, 138], [170, 182, 208]];
    const f = (m: number) => h - (m / 5.3) * h;
    for (let i = 0; i < 4; i++) {
      const x0 = (i * w) / 4, sw = w / 4;
      const t = tints[i];
      if (lit) {
        g.fillStyle = '#000';
        g.fillRect(x0, 0, sw, h);
        g.fillStyle = 'rgba(255,236,206,0.5)';
        g.fillRect(x0 + sw * 0.06, f(3.3), sw * 0.88, f(0.1) - f(3.3));
        g.fillStyle = 'rgba(255,250,240,1)';
        g.font = `600 ${h * 0.055}px Pretendard, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(names[i], x0 + sw / 2, f(3.95));
        continue;
      }
      // pilasters and the fascia
      g.fillStyle = rgb(236, 234, 228);
      g.fillRect(x0, 0, sw, h);
      g.fillStyle = rgb(44, 46, 50);
      g.fillRect(x0 + sw * 0.04, f(4.35), sw * 0.92, f(3.55) - f(4.35));
      g.fillStyle = rgb(246, 242, 234);
      g.font = `600 ${h * 0.055}px Pretendard, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(names[i], x0 + sw / 2, f(3.95));
      // the open front: a lit shop floor with tables and racks
      g.fillStyle = rgb(t[0], t[1], t[2]);
      g.fillRect(x0 + sw * 0.06, f(3.3), sw * 0.88, f(0.1) - f(3.3));
      const r = rng(131 + i);
      for (let k = 0; k < 6; k++) {
        const c = 0.55 + r() * 0.4;
        g.fillStyle = rgb(t[0] * c, t[1] * c, t[2] * c);
        const bx = x0 + sw * (0.1 + r() * 0.7), bh = 0.6 + r() * 1.6;
        g.fillRect(bx, f(bh), sw * 0.12, f(0.1) - f(bh));
      }
      g.fillStyle = rgb(170, 172, 174);
      g.fillRect(x0 + sw * 0.04, f(3.3), 3, f(0) - f(3.3));
      g.fillRect(x0 + sw * 0.96 - 3, f(3.3), 3, f(0) - f(3.3));
    }
  };
}

/** Escalator steps and the stainless skirt (1 m x 2 m strip). */
export const escalator: Draw = (g, w, h) => {
  g.fillStyle = rgb(70, 72, 74);
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(120, 122, 124);
  for (let i = 0; i < 64; i++) g.fillRect((i * w) / 64, 0, 1.2, h);
  g.fillStyle = rgb(214, 180, 50);
  g.fillRect(0, 0, w * 0.06, h);
  g.fillRect(w * 0.94, 0, w * 0.06, h);
  g.fillStyle = rgb(36, 38, 40);
  for (let j = 0; j < 8; j++) g.fillRect(0, (j * h) / 8, w, 3);
};

// ------------------------------------------------------------------ signs
/** Words fitted to a width. */
function fit(g: CanvasRenderingContext2D, text: string, weight: number, px: number, maxW: number, family = 'Pretendard, sans-serif') {
  g.font = `${weight} ${px}px ${family}`;
  const tw = g.measureText(text).width;
  if (tw > maxW) {
    px *= maxW / tw;
    g.font = `${weight} ${px}px ${family}`;
  }
  return px;
}

/**
 * The mall's band sign (20 m x 2.6 m): AQ& in warm white cut letters on a graphite band, 홍대 after
 * it, a fine copper rule under. `lit`: the letters alone (they glow at night).
 */
export function aqBand(lit: boolean): Draw {
  return (g, w, h) => {
    if (lit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = rgb(36, 39, 44);
      g.fillRect(0, 0, w, h);
      const r = rng(151);
      for (let i = 0; i < 120; i++) {
        g.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.02})`;
        g.fillRect(0, r() * h, w, 1);
      }
    }
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    const px = h * 0.72;
    g.font = `800 ${px}px Pretendard, sans-serif`;
    const a = 'AQ', amp = '&', name = '홍대';
    const wa = g.measureText(a).width, wamp = g.measureText(amp).width;
    g.font = `600 ${px * 0.62}px Pretendard, sans-serif`;
    const wn = g.measureText(name).width;
    const total = wa + wamp + px * 0.35 + wn;
    let x = (w - total) / 2;
    g.font = `800 ${px}px Pretendard, sans-serif`;
    g.fillStyle = lit ? 'rgba(255,246,232,1)' : rgb(244, 239, 230);
    g.fillText(a, x, h * 0.53);
    x += wa;
    g.fillStyle = lit ? 'rgba(255,200,160,1)' : rgb(196, 124, 82);
    g.fillText(amp, x, h * 0.53);
    x += wamp + px * 0.35;
    g.font = `600 ${px * 0.62}px Pretendard, sans-serif`;
    g.fillStyle = lit ? 'rgba(255,246,232,0.9)' : rgb(226, 222, 214);
    g.fillText(name, x, h * 0.56);
    if (!lit) {
      g.fillStyle = rgb(176, 112, 74);
      g.fillRect(w * 0.03, h * 0.88, w * 0.94, h * 0.025);
    }
  };
}

/**
 * The hotel's upright sign (2.4 m x 14 m): a backlit white panel, a round gold mark at the top and
 * WEEKDAY INN EXPRESS reading downwards in deep teal. `lit`: the glow of the panel.
 */
export function hotelSign(lit: boolean): Draw {
  return (g, w, h) => {
    if (lit) {
      g.fillStyle = 'rgba(255,250,240,0.7)';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,214,140,1)';
      g.beginPath();
      g.arc(w / 2, w * 0.62, w * 0.3, 0, Math.PI * 2);
      g.fill();
      return;
    }
    g.fillStyle = rgb(238, 236, 230);
    g.fillRect(0, 0, w, h);
    g.fillStyle = rgb(196, 154, 72);
    g.beginPath();
    g.arc(w / 2, w * 0.62, w * 0.3, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = rgb(238, 236, 230);
    g.beginPath();
    g.arc(w / 2, w * 0.62, w * 0.17, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.translate(w / 2, w * 1.25);
    g.rotate(Math.PI / 2);
    g.fillStyle = rgb(24, 58, 74);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    fit(g, 'WEEKDAY INN', 800, w * 0.42, h - w * 1.6);
    g.fillText('WEEKDAY INN', 0, -w * 0.1);
    fit(g, 'EXPRESS', 600, w * 0.22, h - w * 1.6);
    g.fillText('EXPRESS', 0, w * 0.28);
    g.restore();
  };
}

/** The hotel's door canopy fascia and the roof terrace board: words on a dark or light strip. */
export function wordStrip(text: string, sub: string, dark: boolean, lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : dark ? rgb(30, 32, 36) : rgb(236, 234, 228);
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ink = lit ? 'rgba(255,248,236,1)' : dark ? rgb(240, 238, 232) : rgb(24, 58, 74);
    g.fillStyle = ink;
    if (sub) {
      fit(g, text, 800, h * 0.5, w * 0.9);
      g.fillText(text, w / 2, h * 0.38);
      fit(g, sub, 500, h * 0.26, w * 0.9);
      g.fillText(sub, w / 2, h * 0.78);
    } else {
      fit(g, text, 700, h * 0.62, w * 0.92);
      g.fillText(text, w / 2, h * 0.54);
    }
  };
}

/** Address plate: the number alone, white on blue (0.5 x 0.4 m). */
export const address: Draw = (g, w, h) => {
  g.fillStyle = rgb(35, 80, 143);
  g.fillRect(0, 0, w, h);
  g.strokeStyle = rgb(240, 240, 236);
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.05, h * 0.06, w * 0.9, h * 0.88);
  g.fillStyle = rgb(244, 244, 240);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, '188', 800, h * 0.62, w * 0.8);
  g.fillText('188', w / 2, h * 0.55);
};

/** Car park sign: a white P on blue with the clearance under it (1 x 1.4 m). */
export const parking: Draw = (g, w, h) => {
  g.fillStyle = rgb(31, 78, 140);
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(246, 246, 242);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `800 ${w * 0.7}px Pretendard, sans-serif`;
  g.fillText('P', w / 2, h * 0.36);
  fit(g, '주차장 입구', 700, w * 0.16, w * 0.86);
  g.fillText('주차장 입구', w / 2, h * 0.72);
  fit(g, '높이제한 2.3m', 500, w * 0.11, w * 0.86);
  g.fillText('높이제한 2.3m', w / 2, h * 0.88);
};

/**
 * Granite name post at the exits (0.5 x 1.7 m face): flamed grey stone with the station's name in
 * blue, read top to bottom, as at the real exits.
 */
export const namePost: Draw = (g, w, h) => {
  const r = rng(163);
  g.fillStyle = rgb(184, 182, 178);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [180, 178, 174], 260, r, 0.35, 0.6);
  g.fillStyle = rgb(47, 95, 154);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const chars = [...'홍대입구역'];
  const step = (h * 0.72) / chars.length;
  g.font = `700 ${Math.min(step * 0.8, w * 0.62)}px Pretendard, sans-serif`;
  chars.forEach((ch, i) => g.fillText(ch, w / 2, h * 0.14 + step * (i + 0.5)));
};

/** A plain granite post body (sides and top). */
export const postSide: Draw = (g, w, h) => {
  const r = rng(167);
  g.fillStyle = rgb(184, 182, 178);
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [180, 178, 174], 260, r, 0.35, 0.6);
};

/** The abstract sculptures in the walkway: weathered bronze-brown steel with a brushed grain. */
export const sculpture: Draw = (g, w, h) => {
  const r = rng(173);
  g.fillStyle = rgb(122, 92, 70);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '190,150,110' : '60,40,30'},${0.05 + r() * 0.08})`;
    g.fillRect(r() * w, 0, 1 + r() * 2, h);
  }
};

/** Aviation obstruction lamp lens (red). */
export const lamp: Draw = (g, w, h) => {
  const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  grd.addColorStop(0, rgb(255, 90, 70));
  grd.addColorStop(1, rgb(120, 20, 16));
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);
};

/** Tall pale metal panels of the mall's long sides (4.2 m x 9.8 m): two widths, one joint each floor. */
export const tall: Draw = (g, w, h) => {
  const r = rng(211), xs = [0, 0.29, 0.5, 0.79, 1];
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 4; i++) {
      const k = 0.94 + r() * 0.09, x = xs[i] * w, y = (j * h) / 2;
      const grd = g.createLinearGradient(x, y, x + (xs[i + 1] - xs[i]) * w, y);
      grd.addColorStop(0, rgb(196 * k, 199 * k, 198 * k));
      grd.addColorStop(1, rgb(184 * k, 188 * k, 188 * k));
      g.fillStyle = grd;
      g.fillRect(x, y, (xs[i + 1] - xs[i]) * w + 1, h / 2);
    }
  speckle(g, w, h, [186, 190, 190], 24, r, 0.06, 0.35);
  streaks(g, w, h, r, 22, 0.06);
  g.fillStyle = rgb(92, 97, 100);
  for (const x of xs) g.fillRect(x * w - 1.6, 0, 3.2, h);
  for (let j = 0; j <= 2; j++) g.fillRect(0, (j * h) / 2 - 1.6, w, 3.2);
};

/** Back-painted glass panels, a grey green (3 m x 4.9 m: two by two). */
export const green: Draw = (g, w, h) => {
  const r = rng(223);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++) {
      const k = 0.92 + r() * 0.12, x = (i * w) / 2, y = (j * h) / 2;
      const grd = g.createLinearGradient(x, y, x + w / 2, y + h / 2);
      grd.addColorStop(0, rgb(178 * k, 186 * k, 182 * k));
      grd.addColorStop(0.5, rgb(152 * k, 163 * k, 159 * k));
      grd.addColorStop(1, rgb(170 * k, 179 * k, 175 * k));
      g.fillStyle = grd;
      g.fillRect(x, y, w / 2, h / 2);
    }
  g.fillStyle = rgb(74, 86, 84);
  for (let i = 0; i <= 2; i++) g.fillRect((i * w) / 2 - 1.5, 0, 3, h);
  for (let j = 0; j <= 2; j++) g.fillRect(0, (j * h) / 2 - 1.5, w, 3);
};

/** The arcade's soffit: white panels, holes growing towards one side, a lamp in each (3 m square). */
export function perforated(lit: boolean): Draw {
  return (g, w, h) => {
    g.fillStyle = lit ? '#000' : rgb(214, 213, 208);
    g.fillRect(0, 0, w, h);
    if (!lit) {
      g.fillStyle = rgb(86, 88, 90);
      const n = 26;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = ((i + (j % 2 ? 0.5 : 0)) * w) / n, y = (j * h) / n, q = 0.5 + 0.5 * Math.sin((x / w) * Math.PI * 2 + (y / h) * Math.PI * 2);
          const s = (w / n) * (0.1 + 0.26 * q);
          g.beginPath();
          for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos((k * Math.PI) / 3) * s, y + Math.sin((k * Math.PI) / 3) * s);
          g.fill();
        }
      g.fillStyle = rgb(120, 122, 122);
      g.fillRect(0, 0, w, 3);
      g.fillRect(0, 0, 3, h);
    }
    for (const [cx, cy] of [[0.25, 0.5], [0.75, 0.5]]) {
      g.fillStyle = lit ? 'rgba(255,240,214,1)' : rgb(248, 244, 234);
      g.beginPath();
      g.arc(cx * w, cy * h, w * 0.035, 0, 7);
      g.fill();
    }
  };
}

/** Dark bronze metal of the door frames and portals. */
export const bronze: Draw = (g, w, h) => {
  const r = rng(227);
  g.fillStyle = rgb(70, 60, 51);
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '190,166,136' : '20,16,12'},${r() * 0.1})`;
    g.fillRect(0, r() * h, w, 1);
  }
};

/** The parking tower's ribbed steel door (2.6 m x 3 m), and the yard's yellow-black posts. */
export const carDoor: Draw = (g, w, h) => {
  const r = rng(229);
  g.fillStyle = rgb(150, 158, 161);
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += h / 20) {
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(0, y, w, h / 80);
    g.fillStyle = 'rgba(24,30,34,0.3)';
    g.fillRect(0, y + h / 28, w, h / 80);
  }
  speckle(g, w, h, [120, 128, 132], 40, r, 0.2, 0.3);
  g.save();
  g.beginPath();
  g.rect(0, h * 0.88, w, h * 0.12);
  g.clip();
  g.fillStyle = rgb(222, 178, 62);
  g.fillRect(0, h * 0.88, w, h * 0.12);
  g.fillStyle = rgb(38, 40, 42);
  for (let x = -w * 0.2; x < w * 1.2; x += w * 0.16) {
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + w * 0.08, h);
    g.lineTo(x + w * 0.18, h * 0.88);
    g.lineTo(x + w * 0.1, h * 0.88);
    g.fill();
  }
  g.restore();
  g.fillStyle = rgb(34, 48, 56);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, '입고 · 기계식 주차', 800, h * 0.075, w * 0.86);
  g.fillText('입고 · 기계식 주차', w / 2, h * 0.24);
  fit(g, '시동을 끄고 내린 뒤 문이 닫힙니다', 600, h * 0.04, w * 0.86);
  g.fillText('시동을 끄고 내린 뒤 문이 닫힙니다', w / 2, h * 0.33);
};
/** A tree pit's grating, 1.5 m square: two halves of cast bars round the trunk's hole, earth under them. */
export const grate: Draw = (g, w, h) => {
  const r = rng(77);
  g.fillStyle = '#2b241c';
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, [96, 78, 56], 700, r, 0.35, 2);
  const bar = (f: () => void, c: string, l: number) => {
    g.strokeStyle = c;
    g.lineWidth = l;
    g.beginPath();
    f();
    g.stroke();
  };
  const c = w / 2;
  for (let k = 0; k < 56; k++) {
    const a = (k / 56) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), R = (c - 10) / Math.max(Math.abs(x), Math.abs(y));
    bar(() => (g.moveTo(c + x * w * 0.17, c + y * w * 0.17), g.lineTo(c + x * R, c + y * R)), k % 2 ? '#6a6a68' : '#747472', 5.5);
  }
  for (const q of [0.17, 0.3, 0.42]) bar(() => g.arc(c, c, w * q, 0, 7), '#7b7a77', 7);
  bar(() => g.rect(6, 6, w - 12, h - 12), '#7f7e7b', 12);
  bar(() => (g.moveTo(c, 0), g.lineTo(c, c - w * 0.17), g.moveTo(c, c + w * 0.17), g.lineTo(c, h)), '#26231f', 2.5);
  // rust where the coat has worn
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(122,78,46,${0.08 + r() * 0.16})`;
    g.beginPath();
    g.ellipse(r() * w, r() * h, 6 + r() * 16, 4 + r() * 9, r() * 3, 0, 7);
    g.fill();
  }
};
export const hazard: Draw = (g, w, h) => {
  g.fillStyle = rgb(222, 178, 62);
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(36, 38, 40);
  g.fillRect(0, h * 0.1, w, h * 0.22);
  g.fillRect(0, h * 0.6, w, h * 0.22);
};

/** A directory board of the walkway (1.1 m x 2.1 m): what is on which floor. */
export function board(lit: boolean): Draw {
  return (g, w, h) => {
    // (opaque: the lit picture has no alpha, a thin wash came out as a blank white board)
    g.fillStyle = lit ? rgb(30, 27, 23) : rgb(44, 40, 37);
    g.fillRect(0, 0, w, h);
    g.fillStyle = lit ? 'rgba(255,214,120,1)' : rgb(226, 180, 62);
    g.beginPath();
    g.arc(w / 2, h * 0.11, w * 0.13, 0, 7);
    g.fill();
    g.textBaseline = 'middle';
    const rows: [string, string][] = [['17F', '뭐신사 테라스'], ['8-17F', '사무실'], ['7F', '위크데이 인 로비'], ['5F', '만화 · 피규어 · 식당가'], ['4F', '패션 · 전시'], ['3F', '생활 · 취미'], ['2F', '캐릭터 · 팬 굿즈 · 사무동 로비'], ['1F', '뷰티 · 카페 · 편의점'], ['B2', '홍대입구역']];
    rows.forEach(([f, t], i) => {
      const y = h * (0.26 + i * 0.08);
      g.fillStyle = lit ? 'rgba(255,248,232,1)' : rgb(238, 232, 220);
      g.textAlign = 'left';
      g.font = `800 ${h * 0.034}px Pretendard, sans-serif`;
      g.fillText(f, w * 0.08, y);
      fit(g, t, 500, h * 0.03, w * 0.62);
      g.fillText(t, w * 0.32, y);
    });
  };
}
/** The mall's round yellow mark (a disc cut from it). */
export const mark: Draw = (g, w, h) => {
  g.fillStyle = rgb(228, 182, 66);
  g.fillRect(0, 0, w, h);
  g.fillStyle = rgb(46, 40, 34);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, 'AQ&', 800, h * 0.4, w * 0.7);
  g.fillText('AQ&', w / 2, h * 0.53);
};

/** Names stuck to the big window's glass, 2 x 2 cells of 2 : 1. */
export function windowSigns(lit: boolean): Draw {
  return (g, w, h) => {
    const cells: [string, string, [number, number, number]][] = [['MWOSINSA', '4F', [150, 52, 66]], ['무늬없는살림', '3F 생활잡화', [92, 44, 40]], ['최애상점', '2F 캐릭터 굿즈', [182, 142, 52]], ['라멘등대', '5F 식당가', [44, 60, 72]]];
    cells.forEach(([a, b, c], i) => {
      const x = ((i % 2) * w) / 2, y = (Math.floor(i / 2) * h) / 2;
      g.fillStyle = lit ? rgb(c[0] * 0.35, c[1] * 0.35, c[2] * 0.35) : rgb(...c);
      g.fillRect(x, y, w / 2, h / 2);
      g.fillStyle = lit ? 'rgba(255,248,236,1)' : rgb(238, 232, 218);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fit(g, a, 900, h * 0.2, w * 0.42);
      g.fillText(a, x + w / 4, y + h * 0.21);
      fit(g, b, 700, h * 0.08, w * 0.4);
      g.fillText(b, x + w / 4, y + h * 0.39);
    });
  };
}

/** Six cubes of shop names with their floors, on the stone by the doors. */
export function nameCubes(lit: boolean): Draw {
  return (g, w, h) => {
    const n = ['MWOSINSA', '만화세시반', '무늬없는살림', '최애상점', '올리브올드', '도트문구'], f = ['4F', '5F', '3F', '2F', '1F', '2F'];
    g.fillStyle = lit ? '#000' : rgb(120, 118, 112);
    g.fillRect(0, 0, w, h);
    n.forEach((s, i) => {
      const x = ((i % 2) * w) / 2 + 3, y = (Math.floor(i / 2) * h) / 3 + 3;
      g.fillStyle = lit ? rgb(150, 146, 136) : rgb(214, 210, 200);
      g.fillRect(x, y, w / 2 - 6, h / 3 - 6);
      g.fillStyle = rgb(40, 38, 36);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      fit(g, s, 900, h * 0.12, w * 0.42);
      g.fillText(s, x + w / 4 - 3, y + h * 0.13);
      fit(g, f[i], 700, h * 0.075, w * 0.3);
      g.fillText(f[i], x + w / 4 - 3, y + h * 0.25);
    });
  };
}
