// The painted timber and the joinery of 경복궁's halls near by (render/palacefine.ts), drawn on two
// shared pictures so a hall needs few materials: `paint` (단청: beams, rafters and their ends,
// brackets, tile ends) and `join` (doors, lattices, wall panels). Every hall, corridor and gate
// uses the same two. Drawn from what photographs of the palace show, none of them copied; the
// ornaments are simplified. Painted cell by cell, so no frame waits for a whole picture.
import * as THREE from 'three';
import { canvasTexture } from './bmtex';

type G = CanvasRenderingContext2D;
type Cell = readonly [number, number, number, number];

/** 단청 and timber colours as pigments: darker than a photograph shows them, the game's day grade lifts them there. */
export const D = {
  green: '#3c4732', moss: '#36432a', deep: '#1a2a22', teal: '#2f6f58', mint: '#6a9a80', salmon: '#b87a5c', orange: '#a8532c', red: '#6f271f',
  ochre: '#a87a34', blue: '#3b4878', sky: '#7f92aa', cream: '#cfc2a8', ink: '#151917', board: '#75694f',
  timber: '#421a14', timberD: '#2e110e', pink: '#8a4a3d', pinkL: '#a86a58', lattice: '#706d50', latticeD: '#4d4b38', paper: '#bcb6a2', white: '#e6e3d8',
};

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Cells of the painted picture (x, y, w, h in px of 2048 x 1024). */
const PAINT = {
  beam: [0, 0, 1024, 150],
  beam2: [0, 152, 1024, 94],
  frieze: [0, 248, 1024, 140],
  purlin: [0, 390, 1024, 60],
  rafter: [1026, 0, 512, 120],
  flying: [1026, 122, 512, 90],
  rafterEnd: [1540, 0, 128, 128],
  flyEnd: [1670, 0, 96, 128],
  tileEnd: [1768, 0, 128, 128],
  drip: [1898, 0, 148, 90],
  wing: [1026, 214, 300, 170],
  tongue: [1328, 214, 300, 170],
  arm: [1630, 214, 200, 60],
  block: [1832, 214, 64, 64],
  edge: [1026, 386, 512, 34],
  hip: [1540, 130, 220, 80],
  pierce: [0, 454, 1024, 240],
  salpan: [0, 698, 512, 200],
  boards: [514, 698, 256, 200],
  green: [772, 698, 60, 60],
  teal: [834, 698, 60, 60],
  salmon: [896, 698, 60, 60],
  cream: [958, 698, 60, 60],
  dark: [772, 760, 60, 60],
  red: [834, 760, 60, 60],
  orange: [896, 760, 60, 60],
  soffit: [0, 900, 1024, 122],
  hang: [1026, 454, 256, 200],
  rail: [1284, 454, 512, 130],
} satisfies Record<string, Cell>;

/** Cells of the joinery picture (x, y, w, h in px of 2048 x 2048). */
const JOIN = {
  lattice: [0, 0, 640, 640],
  fancy: [642, 0, 640, 640],
  white: [1284, 0, 320, 640],
  plank: [1606, 0, 320, 640],
  transom: [0, 642, 640, 110],
  transom2: [642, 642, 640, 110],
  sill: [1284, 642, 640, 110],
  window: [0, 754, 640, 520],
  pink: [642, 754, 640, 520],
  pair: [1284, 754, 640, 520],
  brick: [0, 1276, 640, 420],
  gablebrick: [642, 1276, 640, 420],
  room: [1284, 1276, 640, 420],
  floor: [0, 1698, 512, 340],
  jade: [514, 1698, 220, 340],
  post: [736, 1698, 300, 340],
  plain: [1038, 1698, 160, 160],
  inner: [1200, 1698, 640, 340],
  wood: [1038, 1860, 160, 178],
} satisfies Record<string, Cell>;

export type PaintCell = keyof typeof PAINT;
export type JoinCell = keyof typeof JOIN;
const SIZE = { paint: [2048, 1024], join: [2048, 2048] } as const;

/** Texture coordinates in a cell: u to the right, v up, both 0..1. */
export const uvP = (c: PaintCell, u: number, v: number): [number, number] => uvOf(PAINT[c], SIZE.paint, u, v);
export const uvJ = (c: JoinCell, u: number, v: number): [number, number] => uvOf(JOIN[c], SIZE.join, u, v);
function uvOf(c: Cell, s: readonly [number, number], u: number, v: number): [number, number] {
  return [(c[0] + 1.5 + (c[2] - 3) * u) / s[0], 1 - (c[1] + 1.5 + (c[3] - 3) * (1 - v)) / s[1]];
}

// ---------------------------------------------------------------- brushes

const box = (g: G, x: number, y: number, w: number, h: number, c: string) => ((g.fillStyle = c), g.fillRect(x, y, w, h));

/** Age: fine scratches along the grain and a little dust. */
function age(g: G, w: number, h: number, n: number, seed: number, a = 0.14, along = true) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const dark = r() < 0.55;
    g.fillStyle = `rgba(${dark ? '22,16,10' : '205,176,140'},${r() * a * (dark ? 1 : 0.4)})`;
    const l = 6 + r() * 60, t = 0.6 + r() * 1.6;
    g.fillRect(r() * w, r() * h, along ? l : t, along ? t : l);
  }
}

/** A band of 휘 (the wavy stripes beside a lotus): from the edge at `x`, `w` wide towards `d`, three lobes over the height. */
function wavy(g: G, x: number, w: number, d: number, H: number, amp: number, c: string, line = D.cream) {
  const n = 24, at = (o: number, k: number) => [x + d * (o + amp * (0.5 - 0.5 * Math.cos((k / n) * Math.PI * 4))), (k / n) * H];
  g.fillStyle = c;
  g.strokeStyle = line;
  g.lineWidth = Math.max(1.4, H * 0.014);
  g.beginPath();
  for (let k = 0; k <= n; k++) g[k ? 'lineTo' : 'moveTo'](...(at(0, k) as [number, number]));
  for (let k = n; k >= 0; k--) g.lineTo(...(at(w, k) as [number, number]));
  g.closePath();
  g.fill();
  g.beginPath();
  for (let k = 0; k <= n; k++) g[k ? 'lineTo' : 'moveTo'](...(at(w, k) as [number, number]));
  g.stroke();
}

/** Teal curls (골팽이) in pairs. */
function curl(g: G, x: number, y: number, r: number, turn: number) {
  for (const [k, c] of [[1, D.deep], [0.86, D.teal], [0.6, D.mint], [0.42, D.deep], [0.26, D.teal]] as const) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x + (1 - k) * r * 0.25 * turn, y, r * k, 0, 7);
    g.fill();
  }
}

/** The four-lobed flower at the middle of a beam's painted end. */
function flower(g: G, x: number, y: number, r: number) {
  for (const a of [0, 1, 2, 3]) {
    const q = (a + 0.5) * (Math.PI / 2);
    curl(g, x + Math.cos(q) * r * 1.25, y + Math.sin(q) * r * 0.95, r * 0.62, a % 2 ? 1 : -1);
  }
  for (const [k, c] of [[1, D.ink], [0.94, D.cream], [0.84, D.salmon], [0.6, '#eab997']] as const) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2, q = r * k * (0.78 + 0.22 * Math.abs(Math.cos(2 * t)));
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, y + Math.sin(t) * q);
    }
    g.fill();
  }
  g.fillStyle = D.red;
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(x, y);
    g.rotate((i * Math.PI) / 2);
    g.beginPath();
    g.ellipse(r * 0.32, 0, r * 0.24, r * 0.12, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.fillStyle = D.ochre;
  g.beginPath();
  g.arc(x, y, r * 0.13, 0, 7);
  g.fill();
}

/** The painted end (머리초) of a beam: bars at the post, a flower between curls, then the wavy bands into plain green. */
function beamEnd(g: G, x: number, H: number, d: number, s: number) {
  const bars: [number, string][] = [[8, D.ink], [12, D.salmon], [5, D.cream], [10, D.red], [4, D.cream], [10, D.teal]];
  let o = 0;
  for (const [w, c] of bars) {
    box(g, d > 0 ? x + o * s : x - (o + w) * s, 0, w * s, H, c);
    o += w;
  }
  o *= s;
  const f = H * 0.98;
  box(g, d > 0 ? x + o : x - o - f, 0, f, H, D.deep);
  // the leaf bands behind the flower
  for (const [k, c] of [[0, D.salmon], [1, D.orange]] as const) {
    g.strokeStyle = c;
    g.lineWidth = H * 0.05;
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(x + d * o, H / 2 + q * H * (0.5 - k * 0.09));
      g.quadraticCurveTo(x + d * (o + f * 0.5), H / 2 + q * H * (0.36 - k * 0.08), x + d * (o + f), H / 2 + q * H * (0.5 - k * 0.1));
      g.stroke();
    }
  }
  flower(g, x + d * (o + f * 0.5), H / 2, H * 0.27);
  o += f;
  const w = H * 0.085;
  // (from the outside in, so each band's lobes lie over the next)
  const cs = [D.teal, D.ochre, D.blue, D.cream, D.orange, D.salmon, D.deep, D.teal];
  for (let i = cs.length - 1; i >= 0; i--) wavy(g, x + d * o, w * (i + 1), d, H, H * 0.13, cs[i]);
}

function beam(g: G, w: number, h: number, s: number) {
  box(g, 0, 0, w, h, D.green);
  beamEnd(g, 0, h, 1, s);
  beamEnd(g, w, h, -1, s);
  // a dark line and a pale one along both edges, orange along the lower lip
  box(g, 0, 0, w, h * 0.035, D.ink);
  box(g, 0, h * 0.035, w, h * 0.03, D.mint);
  box(g, 0, h * 0.9, w, h * 0.05, D.salmon);
  box(g, 0, h * 0.95, w, h * 0.05, D.red);
  age(g, w, h, 500, 3);
}

/** A painted rafter from beneath, its outer end at the right: moss green, then the bands and the lotus. */
function rafter(g: G, w: number, h: number, sq: boolean) {
  const q = g.createLinearGradient(0, 0, 0, h);
  q.addColorStop(0, '#1f2a19');
  q.addColorStop(0.3, D.moss);
  q.addColorStop(0.55, '#4b5c37');
  q.addColorStop(1, '#283720');
  g.fillStyle = q;
  g.fillRect(0, 0, w, h);
  age(g, w * 0.55, h, 160, 9, 0.2);
  let x = w * (sq ? 0.44 : 0.5);
  const band = (k: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(x, 0);
    g.quadraticCurveTo(x + w * 0.018, h / 2, x, h);
    g.lineTo(w, h);
    g.lineTo(w, 0);
    g.closePath();
    g.fill();
    x += w * k;
  };
  for (const [k, c] of [[0.012, D.ink], [0.05, D.teal], [0.01, D.cream], [0.045, D.ochre], [0.01, D.ink], [0.05, D.blue], [0.012, D.sky], [0.05, D.salmon], [0.01, D.red]] as const) band(k, c);
  box(g, x, 0, w - x, h, D.deep);
  // the lotus, its petals opening towards the end
  const cx = x + (w - x) * 0.18, cy = h / 2, L = (w - x) * 0.72;
  curl(g, cx - L * 0.02, h * 0.14, h * 0.15, 1);
  curl(g, cx - L * 0.02, h * 0.86, h * 0.15, 1);
  for (const [n, k, c, e] of [[7, 1, D.sky, D.blue], [5, 0.86, D.salmon, D.cream], [3, 0.6, D.red, D.salmon]] as const)
    for (let i = 0; i < n; i++) {
      const a = ((i - (n - 1) / 2) / n) * 2.3;
      g.save();
      g.translate(cx, cy);
      g.rotate(a);
      g.fillStyle = c;
      g.strokeStyle = e;
      g.lineWidth = h * 0.02;
      g.beginPath();
      g.ellipse(L * 0.34 * k, 0, L * 0.34 * k, h * 0.13, 0, 0, 7);
      g.fill();
      g.stroke();
      g.restore();
    }
  g.strokeStyle = D.teal;
  g.lineWidth = h * 0.06;
  g.beginPath();
  g.arc(w - h * 0.3, h / 2, h * 0.62, -0.95, 0.95);
  g.stroke();
}

/** A flower seen from the front on a disc: rafter ends (six orange petals), and in grey the ends of the roof tiles. */
function rosette(g: G, w: number, c: { rim: string; ground: string; petal: string; core: string; n: number }) {
  const r = w / 2;
  box(g, 0, 0, w, w, c.rim);
  g.fillStyle = c.ground;
  g.beginPath();
  g.arc(r, r, r * 0.84, 0, 7);
  g.fill();
  for (let i = 0; i < c.n; i++) {
    g.save();
    g.translate(r, r);
    g.rotate((i * Math.PI * 2) / c.n);
    g.fillStyle = c.petal;
    g.beginPath();
    g.ellipse(r * 0.47, 0, r * 0.27, r * 0.2, 0, 0, 7);
    g.fill();
    g.restore();
  }
  g.fillStyle = c.core;
  g.beginPath();
  g.arc(r, r, r * 0.17, 0, 7);
  g.fill();
}

const PAINTERS: Record<PaintCell, (g: G, w: number, h: number) => void> = {
  beam: (g, w, h) => beam(g, w, h, 1),
  beam2(g, w, h) {
    // the member under the purlin: plain green, short painted ends, the pale dashes of the bearing blocks
    box(g, 0, 0, w, h, D.green);
    const cs = [D.salmon, D.cream, D.blue, D.ochre, D.teal, D.deep];
    for (const d of [1, -1]) for (let i = cs.length - 1; i >= 0; i--) wavy(g, d > 0 ? 0 : w, 20 + i * 14, d, h, h * 0.2, cs[i]);
    box(g, 0, 0, w, 8, D.deep);
    box(g, 0, h - 14, w, 7, D.mint);
    box(g, 0, h - 7, w, 7, D.red);
    for (let i = 1; i < 8; i++) {
      const x = (i * w) / 8;
      box(g, x - 24, h - 40, 48, 26, D.ink);
      box(g, x - 20, h - 38, 40, 21, D.teal);
      box(g, x - 13, h - 34, 26, 12, D.cream);
    }
    age(g, w, h, 300, 5);
  },
  frieze(g, w, h) {
    // between the column heads and the purlin: green boards, three cut-out lotus panels (화반) a bay
    box(g, 0, 0, w, h, '#555f42');
    box(g, 0, 0, w, 10, D.deep);
    for (let k = 0; k < 3; k++) {
      const x = ((k + 0.5) * w) / 3;
      g.fillStyle = D.ink;
      g.beginPath();
      g.ellipse(x, h * 0.62, 112, 54, 0, 0, 7);
      g.fill();
      for (const q of [-1, 1]) (curl(g, x + q * 78, h * 0.62, 30, q), curl(g, x + q * 48, h * 0.86, 22, -q), curl(g, x + q * 40, h * 0.36, 20, q));
      for (const [n, r, c] of [[7, 46, D.salmon], [5, 36, D.red], [3, 24, D.cream]] as const)
        for (let i = 0; i < n; i++) {
          g.save();
          g.translate(x, h * 0.9);
          g.rotate(-Math.PI / 2 + ((i - (n - 1) / 2) / n) * 2.5);
          g.fillStyle = c;
          g.strokeStyle = D.cream;
          g.lineWidth = 2;
          g.beginPath();
          g.ellipse(r * 0.62, 0, r * 0.62, r * 0.24, 0, 0, 7);
          g.fill();
          g.stroke();
          g.restore();
        }
      box(g, x - 30, 10, 60, 20, D.teal);
      box(g, x - 24, 13, 48, 11, D.cream);
    }
    age(g, w, h, 300, 7);
  },
  purlin(g, w, h) {
    box(g, 0, 0, w, h, D.green);
    for (const d of [1, -1]) for (let i = 5; i >= 0; i--) wavy(g, d > 0 ? 0 : w, 18 + i * 13, d, h, h * 0.25, [D.red, D.salmon, D.cream, D.blue, D.ochre, D.teal][i]);
    box(g, 0, 0, w, 6, D.deep);
    box(g, 0, h - 6, w, 6, D.deep);
  },
  rafter: (g, w, h) => rafter(g, w, h, false),
  flying: (g, w, h) => rafter(g, w, h, true),
  rafterEnd: (g, w) => rosette(g, w, { rim: D.ink, ground: D.red, petal: '#d88656', core: D.cream, n: 6 }),
  flyEnd(g, w, h) {
    box(g, 0, 0, w, h, D.ink);
    box(g, 7, 9, w - 14, h - 18, D.teal);
    box(g, 17, 22, w - 34, h - 44, '#1f4a3d');
    g.fillStyle = D.cream;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) (g.beginPath(), g.arc(w / 2 + x * 10, h / 2 + y * 11, 8, 0, 7), g.fill());
    g.fillStyle = D.red;
    g.beginPath();
    g.arc(w / 2, h / 2, 5, 0, 7);
    g.fill();
  },
  tileEnd(g, w) {
    rosette(g, w, { rim: '#8b8e90', ground: '#54575b', petal: '#8d9093', core: '#a5a7a8', n: 8 });
    age(g, w, w, 60, 12, 0.3);
  },
  drip(g, w, h) {
    box(g, 0, 0, w, h, '#5a5d61');
    g.strokeStyle = '#898c8f';
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(w / 2, 0, w * 0.46, h * 0.86, 0, 0, Math.PI);
    g.stroke();
    for (const q of [-1, 0, 1]) (g.beginPath(), g.arc(w / 2 + q * 34, h * 0.34, 11, 0, 7), g.stroke());
    age(g, w, h, 40, 13, 0.3);
  },
  wing(g, w, h) {
    // the side of a wing-shaped bracket (익공): curls and a lotus on deep green
    box(g, 0, 0, w, h, D.moss);
    g.strokeStyle = D.teal;
    g.lineWidth = 11;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(40 + i * 66, h * (i % 2 ? 0.34 : 0.68), 30, i, i + 4.7);
      g.stroke();
    }
    g.strokeStyle = D.mint;
    g.lineWidth = 3;
    for (let i = 0; i < 4; i++) (g.beginPath(), g.arc(40 + i * 66, h * (i % 2 ? 0.34 : 0.68), 30, i, i + 4.7), g.stroke());
    for (let i = 0; i < 3; i++) (g.fillStyle = D.salmon, g.beginPath(), g.ellipse(72 + i * 70, h * 0.5, 15, 10, 0.6, 0, 7), g.fill(), g.fillStyle = D.red, g.beginPath(), g.arc(72 + i * 70, h * 0.5, 5, 0, 7), g.fill());
  },
  tongue(g, w, h) {
    box(g, 0, 0, w, h, D.green);
    for (const [k, c] of [[0, D.deep], [16, D.teal], [30, D.cream]] as const) {
      g.strokeStyle = c;
      g.lineWidth = 10;
      g.strokeRect(k, k, w - 2 * k, h - 2 * k);
    }
    curl(g, w * 0.3, h * 0.5, 30, 1);
    curl(g, w * 0.62, h * 0.5, 26, -1);
  },
  arm(g, w, h) {
    box(g, 0, 0, w, h, D.green);
    box(g, 0, h - 14, w, 14, D.salmon);
    box(g, 0, h - 18, w, 4, D.cream);
    box(g, 0, 0, w, 6, D.deep);
    for (const x of [0, w - 22]) box(g, x, 0, 22, h, D.orange);
  },
  block(g, w, h) {
    box(g, 0, 0, w, h, D.ink);
    box(g, 5, 5, w - 10, h - 10, D.teal);
    box(g, 15, 15, w - 30, h - 30, D.cream);
    box(g, 23, 23, w - 46, h - 46, D.red);
  },
  edge(g, w, h) {
    // the boards the tiles lie on: green over red
    box(g, 0, 0, w, h, D.teal);
    box(g, 0, 0, w, 7, D.timberD);
    box(g, 0, h * 0.62, w, h * 0.38, D.red);
    age(g, w, h, 80, 15);
  },
  hip(g, w, h) {
    box(g, 0, 0, w, h, D.green);
    box(g, 0, h - 16, w, 16, D.salmon);
    box(g, 0, h - 20, w, 4, D.ink);
    for (const [x, c] of [[w - 70, D.teal], [w - 54, D.cream], [w - 48, D.blue], [w - 32, D.ochre], [w - 18, D.orange]] as const) box(g, x, 0, 16, h, c);
  },
  pierce(g, w, h) {
    // over a gate's lintel: two rows of cream panels pierced by cloud-shaped holes
    box(g, 0, 0, w, h, D.timber);
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 7; i++) {
        const x = (i * w) / 7 + 9, y = (j * h) / 2 + 9, pw = w / 7 - 18, ph = h / 2 - 18, cx = x + pw / 2, cy = y + ph / 2;
        box(g, x - 3, y - 3, pw + 6, ph + 6, D.ink);
        box(g, x, y, pw, ph, '#b5aa8a');
        for (const [k, c] of [[1, D.latticeD], [0.92, '#16140f']] as const) {
          g.fillStyle = c;
          g.beginPath();
          for (let q = 0; q <= 60; q++) {
            const t = (q / 60) * Math.PI * 2, r = k * (0.86 + 0.14 * Math.abs(Math.cos(t * 4)));
            g[q ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * pw * 0.4 * r, cy + Math.sin(t) * ph * 0.42 * r);
          }
          g.fill();
        }
      }
    age(g, w, h, 300, 21);
  },
  salpan(g, w, h) {
    // the red rails (홍살) over it, dark between
    box(g, 0, 0, w, h, '#17120e');
    for (let i = 0; i < 20; i++) (box(g, i * (w / 20) + 3, 0, 14, h, D.timber), box(g, i * (w / 20) + 3, 0, 4, h, '#56241c'));
    box(g, 0, h - 16, w, 16, D.timber);
  },
  boards(g, w, h) {
    // the boards between the rafters, seen from below
    box(g, 0, 0, w, h, D.board);
    const r = rng(33);
    for (let i = 0; i < 5; i++) {
      const k = r();
      box(g, (i * w) / 5, 0, w / 5, h, `rgba(${k < 0.5 ? '40,28,16' : '240,220,185'},${0.05 + r() * 0.09})`);
      box(g, (i * w) / 5, 0, 2, h, 'rgba(30,20,12,0.6)');
    }
    age(g, w, h, 200, 34, 0.16, false);
  },
  soffit(g, w, h) {
    // rafters and boards seen from inside a gate or corridor, running up the picture
    box(g, 0, 0, w, h, D.board);
    for (let i = 0; i < 10; i++) {
      const x = (i + 0.2) * (w / 10), t = w * 0.058, q = g.createLinearGradient(x, 0, x + t, 0);
      q.addColorStop(0, '#1f2a19');
      q.addColorStop(0.45, '#40502f');
      q.addColorStop(1, '#1f2a19');
      box(g, x + t, 0, 10, h, 'rgba(16,12,6,0.5)');
      g.fillStyle = q;
      g.fillRect(x, 0, t, h);
    }
    age(g, w, h, 260, 35, 0.16, false);
  },
  green: (g, w, h) => (box(g, 0, 0, w, h, D.green), age(g, w, h, 40, 41)),
  teal: (g, w, h) => (box(g, 0, 0, w, h, D.teal), age(g, w, h, 40, 42)),
  salmon: (g, w, h) => (box(g, 0, 0, w, h, D.salmon), box(g, 0, 0, w, h * 0.16, D.cream), box(g, 0, h * 0.84, w, h * 0.16, D.red)),
  cream: (g, w, h) => (box(g, 0, 0, w, h, D.cream), age(g, w, h, 40, 43)),
  dark: (g, w, h) => box(g, 0, 0, w, h, '#14110e'),
  red: (g, w, h) => (box(g, 0, 0, w, h, D.red), age(g, w, h, 40, 44)),
  orange: (g, w, h) => (box(g, 0, 0, w, h, D.orange), age(g, w, h, 40, 45)),
  hang(g, w, h) {
    // a door leaf hung up under the ceiling, from below: paper behind its lattice
    box(g, 0, 0, w, h, D.lattice);
    box(g, 12, 12, w - 24, h - 24, '#e4dfcf');
    for (let i = 1; i < 9; i++) box(g, 12 + (i * (w - 24)) / 9, 12, 4, h - 24, D.latticeD);
    for (const y of [0.12, 0.2, 0.46, 0.54, 0.8, 0.88]) box(g, 12, h * y, w - 24, 4, D.latticeD);
  },
  rail(g, w, h) {
    // the low railing under the windows of the wings: pierced lozenges between red rails
    box(g, 0, 0, w, h, D.timber);
    for (let i = 0; i < 8; i++) {
      const x = (i * w) / 8 + 5, pw = w / 8 - 10;
      box(g, x, 16, pw, h - 40, '#1a130f');
      g.strokeStyle = '#978d6e';
      g.lineWidth = 6;
      g.strokeRect(x + 4, 20, pw - 8, h - 48);
      g.beginPath();
      g.moveTo(x + pw / 2, 20);
      g.lineTo(x + pw - 5, h / 2 - 4);
      g.lineTo(x + pw / 2, h - 28);
      g.lineTo(x + 5, h / 2 - 4);
      g.closePath();
      g.stroke();
    }
    age(g, w, h, 160, 47);
  },
};

// ---------------------------------------------------------------- joinery

const shade = (g: G, x: number, y: number, w: number, h: number, a: number) => box(g, x, y, w, h, `rgba(14,10,6,${a})`);

/** One leaf: frame, paper, bars in the three close bands of a 띠살 door over an open field, a boarded foot with iron straps. */
function leaf(g: G, x: number, y: number, w: number, h: number, foot: number, fancy: boolean) {
  shade(g, x, y, w, h, 0.85);
  box(g, x + 2, y + 2, w - 4, h - 4, D.lattice);
  box(g, x + 2, y + 2, 3, h - 4, '#8a8767');
  const px = x + 12, py = y + 14, pw = w - 24, ph = h - 28 - foot;
  shade(g, px - 2, py - 2, pw + 4, ph + 4, 0.55);
  box(g, px, py, pw, ph, D.paper);
  const gr = g.createLinearGradient(0, py, 0, py + ph);
  gr.addColorStop(0, 'rgba(40,34,20,0.4)');
  gr.addColorStop(0.25, 'rgba(40,34,20,0.06)');
  g.fillStyle = gr;
  g.fillRect(px, py, pw, ph);
  if (fancy) {
    // 만자·완자살: linked frets with small cream knots
    g.save();
    g.beginPath();
    g.rect(px, py, pw, ph);
    g.clip();
    box(g, px, py, pw, ph, '#565339');
    const s = pw / 3;
    for (let j = 0; j * s < ph; j++)
      for (let i = 0; i < 3; i++) {
        const cx = px + (i + 0.5) * s, cy = py + (j + 0.5) * s;
        box(g, cx - s * 0.42, cy - s * 0.42, s * 0.84, s * 0.84, D.paper);
        box(g, cx - s * 0.06, cy - s * 0.42, s * 0.12, s * 0.84, D.lattice);
        box(g, cx - s * 0.42, cy - s * 0.06, s * 0.84, s * 0.12, D.lattice);
        for (const [a, b] of [[-1, -1], [1, 1]]) (box(g, cx + a * s * 0.36 - (a > 0 ? 0 : s * 0.06), cy + b * s * 0.24 - s * 0.18, s * 0.1, s * 0.36, D.lattice), box(g, cx + a * s * 0.24 - s * 0.18, cy + b * s * 0.36, s * 0.36, s * 0.1, D.lattice));
        g.fillStyle = D.white;
        g.beginPath();
        g.arc(cx, cy, s * 0.13, 0, 7);
        g.fill();
      }
    g.restore();
  } else {
    const n = 7, t = 3.4;
    const bar = (bx: number, by: number, bw: number, bh: number) => (shade(g, bx + 1.5, by + 1.5, bw, bh, 0.45), box(g, bx, by, bw, bh, '#6c6a4d'));
    for (const c of [0.03, 0.42, 0.83]) for (let i = 0; i < 5; i++) bar(px, py + ph * c + i * 13, pw, t);
    for (let i = 1; i < n; i++) bar(px + (i * pw) / n, py, t, ph);
  }
  if (foot) {
    const fy = y + h - foot - 8;
    for (const [q, hh] of [[0, foot * 0.24], [foot * 0.3, foot * 0.62]]) {
      shade(g, x + 10, fy + q, w - 20, hh, 0.6);
      box(g, x + 13, fy + q + 3, w - 26, hh - 6, '#5f5d44');
    }
    // iron: hinges at the sides, the foot straps
    g.fillStyle = '#24262a';
    for (const q of [0.33, 0.9]) g.fillRect(x + 6, fy + foot * q, w - 12, 9);
  }
}

function plaster(g: G, x: number, y: number, w: number, h: number, seed: number) {
  box(g, x, y, w, h, D.pink);
  const r = rng(seed);
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  for (let i = 0; i < 90; i++) {
    const q = 10 + r() * 60, cx = x + r() * w, cy = y + r() * h, a = r() * 0.09, k = g.createRadialGradient(cx, cy, 0, cx, cy, q);
    k.addColorStop(0, `rgba(${r() < 0.5 ? '70,20,12' : '250,190,165'},${a})`);
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(cx - q, cy - q, 2 * q, 2 * q);
  }
  g.restore();
  // the double line (긋기) set in from the timbers
  g.strokeStyle = '#2b1713';
  g.lineWidth = 3.5;
  g.strokeRect(x + 16, y + 16, w - 32, h - 32);
  g.strokeStyle = D.cream;
  g.lineWidth = 2.5;
  g.strokeRect(x + 21, y + 21, w - 42, h - 42);
}

const frame = (g: G, x: number, y: number, w: number, h: number, t: number) => {
  shade(g, x - 2, y - 2, w + 6, h + 6, 0.5);
  box(g, x, y, w, h, D.timber);
  box(g, x, y, w, 3, '#5f2a22');
  box(g, x + t, y + t, w - 2 * t, h - 2 * t, D.timberD);
};

const JOINERS: Record<JoinCell, (g: G, w: number, h: number) => void> = {
  lattice(g, w, h) {
    box(g, 0, 0, w, h, D.timberD);
    for (let k = 0; k < 4; k++) leaf(g, (k * w) / 4 + 2, 3, w / 4 - 4, h - 6, 160, false);
    // the lock in the middle, straps across the two middle leaves
    g.fillStyle = '#202226';
    g.beginPath();
    g.arc(w / 2, h * 0.52, 9, 0, 7);
    g.fill();
    age(g, w, h, 500, 51, 0.2, false);
  },
  fancy(g, w, h) {
    box(g, 0, 0, w, h, D.timberD);
    for (let k = 0; k < 2; k++) leaf(g, (k * w) / 2 + 3, 3, w / 2 - 6, h - 6, 0, true);
    age(g, w, h, 300, 52, 0.2, false);
  },
  white(g, w, h) {
    // the papered inside of an opened leaf: near white, a ring at the top edge and one at the side
    box(g, 0, 0, w, h, '#b9b3a2');
    box(g, 5, 5, w - 10, h - 10, D.white);
    const r = rng(53);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(150,138,112,${r() * 0.06})`;
      g.fillRect(r() * w, r() * h, 20 + r() * 90, 10 + r() * 80);
    }
    g.strokeStyle = '#26262a';
    g.lineWidth = 6;
    for (const [x, y] of [[w * 0.46, h * 0.045], [w * 0.08, h * 0.52]]) (g.beginPath(), g.arc(x, y + 12, 9, 0, 7), g.stroke(), box(g, x - 3, y - 14, 6, 18, '#26262a'));
  },
  plank(g, w, h) {
    // a gate leaf: upright boards, studded cross battens
    const r = rng(54);
    for (let i = 0; i < 4; i++) {
      const t = 0.85 + r() * 0.25;
      box(g, (i * w) / 4, 0, w / 4, h, `rgb(${78 * t},${31 * t},${25 * t})`);
      shade(g, (i * w) / 4, 0, 3, h, 0.7);
    }
    age(g, w, h, 400, 55, 0.2, false);
    for (const y of [0.04, 0.27, 0.44, 0.68, 0.93]) {
      shade(g, 0, h * y + 24, w, 8, 0.5);
      box(g, 0, h * y, w, 26, '#4a1d17');
      for (let i = 0; i < 8; i++) (g.fillStyle = '#2a1511', g.beginPath(), g.arc(((i + 0.5) * w) / 8, h * y + 13, 7, 0, 7), g.fill(), g.fillStyle = '#6d4236', g.beginPath(), g.arc(((i + 0.5) * w) / 8 - 2, h * y + 11, 2.6, 0, 7), g.fill());
    }
  },
  transom(g, w, h) {
    // 교살 over the doors: a diamond lattice in a pale green frame
    box(g, 0, 0, w, h, D.timberD);
    for (let k = 0; k < 2; k++) {
      const x = (k * w) / 2 + 6, pw = w / 2 - 12;
      box(g, x, 6, pw, h - 12, '#7f7c5a');
      box(g, x + 12, 18, pw - 24, h - 36, '#2a2820');
      g.save();
      g.beginPath();
      g.rect(x + 12, 18, pw - 24, h - 36);
      g.clip();
      g.strokeStyle = '#7f7c5a';
      g.lineWidth = 5.5;
      for (let q = -h; q < pw + h; q += 21) (g.beginPath(), g.moveTo(x + q, 0), g.lineTo(x + q + h, h), g.moveTo(x + q + h, 0), g.lineTo(x + q, h), g.stroke());
      g.restore();
    }
  },
  transom2(g, w, h) {
    // the narrow fret over the white doors of 강녕전 and 교태전
    box(g, 0, 0, w, h, D.timberD);
    box(g, 5, 6, w - 10, h - 12, '#86835f');
    box(g, 14, 17, w - 28, h - 34, '#5f5c42');
    for (let i = 0; i < 16; i++) {
      const x = 14 + (i * (w - 28)) / 16, q = (w - 28) / 16;
      box(g, x + 2, 21, q - 4, h - 42, '#bdb8a2');
      box(g, x + q / 2 - 3, 17, 6, h - 34, '#6c694b');
      box(g, x, h / 2 - 3, q, 6, '#6c694b');
      box(g, x + q * 0.24, h * 0.32, q * 0.52, h * 0.36, i % 2 ? '#bdb8a2' : '#5b583e');
    }
  },
  sill(g, w, h) {
    // 머름 under the doors: red rails with small green-grey boards
    box(g, 0, 0, w, h, D.timber);
    box(g, 0, 0, w, 5, '#56241c');
    for (let i = 0; i < 6; i++) {
      shade(g, (i * w) / 6 + 12, 26, w / 6 - 24, h - 50, 0.8);
      box(g, (i * w) / 6 + 16, 30, w / 6 - 32, h - 58, '#7a7658');
    }
    age(g, w, h, 160, 57);
  },
  window(g, w, h) {
    plaster(g, 0, 0, w, h, 61);
    const x = w * 0.28, y = h * 0.17, pw = w * 0.44, ph = h * 0.66;
    frame(g, x, y, pw, ph, 16);
    for (let k = 0; k < 2; k++) leaf(g, x + 16 + (k * (pw - 32)) / 2, y + 16, (pw - 32) / 2, ph - 32, 0, false);
  },
  pink: (g, w, h) => (plaster(g, 0, 0, w / 2 - 8, h, 62), box(g, w / 2 - 12, 0, 24, h, D.timber), plaster(g, w / 2 + 12, 0, w / 2 - 12, h, 63)),
  pair(g, w, h) {
    // a wide pair of lattice doors between narrow pink panels
    plaster(g, 0, 0, w, h, 64);
    frame(g, w * 0.15, 0, w * 0.7, h, 18);
    for (let k = 0; k < 2; k++) leaf(g, w * 0.15 + 18 + k * (w * 0.35 - 18), 14, w * 0.35 - 20, h - 24, 70, false);
  },
  brick(g, w, h) {
    // the squared stones and pointed joints of a corridor's foot
    box(g, 0, 0, w, h, '#d9d2c2');
    const r = rng(66);
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 9; i++) {
        const k = 0.86 + r() * 0.18, q = w / 8, jh = h / 6;
        box(g, i * q + (j % 2) * (q / 2) + 4, j * jh + 4, q - 8, jh - 8, `rgb(${178 * k},${166 * k},${146 * k})`);
      }
    age(g, w, h, 900, 67, 0.12);
  },
  gablebrick(g, w, h) {
    // a gable wall of grey brick with white joints
    box(g, 0, 0, w, h, '#ddd8cb');
    const r = rng(68);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 11; i++) {
        const k = 0.85 + r() * 0.25, q = w / 10, jh = h / 16;
        box(g, i * q + (j % 2) * (q / 2) + 2.5, j * jh + 2.5, q - 5, jh - 5, `rgb(${122 * k},${130 * k},${134 * k})`);
      }
  },
  room(g, w, h) {
    // inside, against the light: papered sliding doors in a dark room
    box(g, 0, 0, w, h, '#1c1512');
    for (let k = 0; k < 4; k++) {
      const x = (k * w) / 4 + 12;
      box(g, x, h * 0.18, w / 4 - 24, h * 0.8, '#3a2c22');
      box(g, x + 9, h * 0.21, w / 4 - 42, h * 0.72, k % 2 ? '#8e8878' : '#a29c8a');
      for (let i = 1; i < 6; i++) box(g, x + 9 + (i * (w / 4 - 42)) / 6, h * 0.21, 2, h * 0.72, '#4b4436');
    }
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, 'rgba(8,6,4,0.8)');
    q.addColorStop(1, 'rgba(8,6,4,0.25)');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
  },
  floor(g, w, h) {
    const r = rng(71);
    for (let i = 0; i < 8; i++) {
      const t = 0.85 + r() * 0.25;
      box(g, 0, (i * h) / 8, w, h / 8, `rgb(${86 * t},${52 * t},${36 * t})`);
      shade(g, 0, (i * h) / 8, w, 3, 0.6);
    }
    age(g, w, h, 300, 72, 0.14);
  },
  jade(g, w, h) {
    // the small arched doors in the terrace of 교태전: green boards in a stone arch
    box(g, 0, 0, w, h, '#c4bba7');
    age(g, w, h, 200, 73, 0.12);
    const arch = (k: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(k, h);
      g.lineTo(k, w / 2);
      g.arc(w / 2, w / 2, w / 2 - k, Math.PI, 0);
      g.lineTo(w - k, h);
      g.fill();
    };
    arch(12, '#4a3f33');
    arch(22, '#2d6f5c');
    for (const x of [0.33, 0.5, 0.67]) shade(g, w * x - 1.5, 26, 3, h, 0.5);
    for (const y of [0.42, 0.74]) (box(g, 24, h * y, w - 48, 12, '#235646'), shade(g, 24, h * y + 12, w - 48, 4, 0.4));
    box(g, w / 2 - 6, h * 0.56, 12, 16, '#2a2622');
  },
  post(g, w, h) {
    // a square post or beam: brick-red paint worn thin, long drying cracks
    const r = rng(75);
    box(g, 0, 0, w, h, D.timber);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '40,12,8' : '130,62,48'},${r() * 0.16})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 20 + r() * 110);
    }
    for (let i = 0; i < 6; i++) {
      let x = r() * w, y = r() * h * 0.5;
      g.strokeStyle = 'rgba(20,8,6,0.7)';
      g.lineWidth = 1 + r() * 1.6;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) g.lineTo((x += (r() - 0.5) * 7), (y += 10 + r() * 16));
      g.stroke();
    }
  },
  plain: (g, w, h) => (box(g, 0, 0, w, h, D.timber), age(g, w, h, 160, 76, 0.16)),
  inner(g, w, h) {
    // the back of a row of doors, and the wall inside a corridor
    box(g, 0, 0, w, h, '#371612');
    for (let k = 0; k < 6; k++) (shade(g, (k * w) / 6 + 6, 10, w / 6 - 12, h - 20, 0.5), box(g, (k * w) / 6 + 10, 14, w / 6 - 20, h - 28, '#431b15'));
    for (const y of [0.3, 0.62]) box(g, 0, h * y, w, 12, '#34140f');
    age(g, w, h, 300, 77, 0.18, false);
  },
  wood(g, w, h) {
    // a bare, greyed ramp board
    const r = rng(78);
    for (let i = 0; i < 6; i++) {
      const t = 0.95 + r() * 0.1;
      box(g, 0, (i * h) / 6, w, h / 6, `rgb(${184 * t},${160 * t},${126 * t})`);
      shade(g, 0, (i * h) / 6, w, 1.6, 0.5);
      for (let k = 0; k < 2; k++) (g.fillStyle = 'rgba(92,68,46,0.4)', g.beginPath(), g.ellipse(r() * w, ((i + 0.5) * h) / 6, 3, 1.8, 0, 0, 7), g.fill());
    }
    age(g, w, h, 120, 79, 0.1);
  },
};

/** Both pictures, painted a cell at a time by `paint()`; the textures go to the GPU once they are done. */
export class PalaceArt {
  readonly paint: THREE.CanvasTexture;
  readonly join: THREE.CanvasTexture;
  ready = false;

  constructor() {
    const mk = (s: readonly [number, number]) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = s;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = false;
      return t;
    };
    this.paint = mk(SIZE.paint);
    this.join = mk(SIZE.join);
  }

  *paintAll(): Generator<void> {
    if (this.ready) return;
    for (const [t, cells, by] of [[this.paint, PAINT, PAINTERS], [this.join, JOIN, JOINERS]] as const) {
      const g = (t.image as HTMLCanvasElement).getContext('2d')!;
      for (const [k, c] of Object.entries(cells) as [string, Cell][]) {
        g.save();
        g.beginPath();
        g.rect(c[0], c[1], c[2], c[3]);
        g.clip();
        g.translate(c[0], c[1]);
        (by as Record<string, (g: G, w: number, h: number) => void>)[k](g, c[2], c[3]);
        g.restore();
        yield;
      }
      t.needsUpdate = true;
      t.onUpdate = () => queueMicrotask(() => {
        const cv = t.image as HTMLCanvasElement;
        cv.width = cv.height = 0; // (the GPU has it now; a lost context reloads the page)
      });
      yield;
    }
    this.ready = true;
  }
}

const wrapped = (w: number, h: number, draw: (g: G) => void) => {
  const t = canvasTexture(w, h, draw);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
/** Grains and weather over dressed stone. */
function grain(g: G, w: number, h: number, n: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() < 0.55 ? `rgba(66,54,40,${r() * 0.2})` : `rgba(255,250,238,${r() * 0.26})`;
    g.fillRect(r() * w, r() * h, 0.8 + r() * 1.8, 0.8 + r() * 1.4);
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * w, y = r() * h, q = 12 + r() * 44, k = g.createRadialGradient(x, y, 0, x, y, q);
    k.addColorStop(0, `rgba(${r() < 0.6 ? '104,86,60' : '250,244,230'},${r() * 0.12})`);
    k.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = k;
    g.fillRect(x - q, y - q, 2 * q, 2 * q);
  }
}
/** The long dressed stones of terraces (장대석): 4.8 m by 1.2 m a repeat, four courses. */
export const blockTex = () =>
  wrapped(1024, 256, (g) => {
    const r = rng(131);
    box(g, 0, 0, 1024, 256, '#776a54');
    for (let j = 0; j < 4; j++) {
      const cut = [0, 0.2 + r() * 0.08, 0.44 + r() * 0.1, 0.72 + r() * 0.08, 1].map((v) => v * 1024), o = r() * 200;
      for (let i = 0; i < 4; i++) for (const q of [-1024, 0]) {
        const k = 0.9 + rng(j * 31 + i * 7 + 3)() * 0.16 + ((i * 5 + j * 3) % 4) * 0.02;
        g.fillStyle = `rgb(${178 * k},${163 * k},${138 * k})`;
        g.fillRect(cut[i] + o + q + 1.5, j * 64 + 1.5, cut[i + 1] - cut[i] - 3, 61);
        box(g, cut[i] + o + q + 1.5, j * 64 + 1.5, cut[i + 1] - cut[i] - 3, 2, 'rgba(255,250,236,0.4)');
      }
    }
    grain(g, 1024, 256, 9000, 133);
  });
/** The slabs terraces and ways are laid with: 2.4 m a repeat. */
export const slabTex = () =>
  wrapped(512, 512, (g) => {
    box(g, 0, 0, 512, 512, '#85775d');
    const rows = [0, 118, 262, 384, 512];
    for (let j = 0; j < 4; j++) {
      const c = [[0, 0.42, 1], [0, 0.6, 1], [0, 0.34, 0.7, 1], [0, 0.52, 1]][j].map((v) => v * 512), o = [40, 130, 0, 210][j];
      for (let i = 0; i + 1 < c.length; i++) for (const q of [-512, 0]) {
        const k = 0.92 + ((i * 7 + j * 5) % 6) * 0.025;
        g.fillStyle = `rgb(${182 * k},${169 * k},${146 * k})`;
        g.fillRect(c[i] + o + q + 2, rows[j] + 2, c[i + 1] - c[i] - 4, rows[j + 1] - rows[j] - 4);
      }
    }
    grain(g, 512, 512, 9000, 137);
  });

/** Rough stones in rows whose edges wander, repeating in `w` by `h` px: `cols` round about in each of `rows`. */
function roughStones(g: G, w: number, h: number, rows: number, cols: number, seed: number, rgb: [number, number, number], joint: string, gap: number, straight = 0) {
  const r = rng(seed), rh = h / rows, q = 1 - straight;
  box(g, 0, 0, w, h, joint);
  const ph = Array.from({ length: rows }, () => [r() * 6.28, r() * 6.28]);
  const yb = (j: number, x: number) => {
    const [a, b] = ph[((j % rows) + rows) % rows];
    return j * rh + q * rh * (0.05 * Math.sin((x / w) * 6.283 * 2 + a) + 0.03 * Math.sin((x / w) * 6.283 * 7 + b));
  };
  for (let j = 0; j < rows; j++) {
    const n = straight ? cols : Math.max(2, cols + Math.round((r() - 0.5) * cols * 0.5)), off = straight ? 0 : r();
    const cut = Array.from({ length: n }, (_, i) => ((i + off + (straight ? 0 : (r() - 0.5) * 0.5)) / n) * w), lean = cut.map(() => (r() - 0.5) * rh * 0.3 * q);
    for (let i = 0; i < n; i++) {
      const last = i + 1 === n, x0 = cut[i], x1 = last ? cut[0] + w : cut[i + 1], l0 = lean[i], l1 = lean[last ? 0 : i + 1], k = 0.84 + r() * 0.22, warm = (r() - 0.5) * 12;
      const e = gap / 2, p: [number, number][] = [];
      for (let t = 0; t <= 5; t++) p.push([x0 + e - l0 + ((x1 - x0 - 2 * e + l0 - l1) * t) / 5, 0]);
      p.forEach((v) => (v[1] = yb(j, v[0]) + e + r() * 6));
      const u: [number, number][] = [];
      for (let t = 5; t >= 0; t--) u.push([x0 + e + l0 + ((x1 - x0 - 2 * e - l0 + l1) * t) / 5, 0]);
      u.forEach((v) => (v[1] = yb(j + 1, v[0]) - e - r() * 6));
      for (const ox of [-w, 0]) for (const oy of [0, -h]) {
        g.beginPath();
        [...p, ...u].forEach(([x, y], m) => g[m ? 'lineTo' : 'moveTo'](x + ox, y + oy));
        g.closePath();
        g.fillStyle = `rgb(${(rgb[0] + warm) * k},${rgb[1] * k},${(rgb[2] - warm) * k})`;
        g.fill();
        g.strokeStyle = 'rgba(60,50,36,0.35)';
        g.lineWidth = 2;
        g.stroke();
      }
    }
  }
  grain(g, w, h, 9000, seed + 1);
}
/** 박석 of the courts, 7.2 m a repeat: big thin stones as they were split, sand and a little grass between. */
export const courtTex = () =>
  wrapped(1024, 1024, (g) => {
    roughStones(g, 1024, 1024, 9, 7, 91, [188, 176, 152], '#a08e6c', 9);
    const r = rng(97);
    for (let i = 0; i < 420; i++) {
      // tufts only where a joint is (dark sand under them)
      const x = r() * 1024, y = Math.round(r() * 9) * (1024 / 9) + (r() - 0.5) * 16;
      g.fillStyle = `rgba(${92 + r() * 40},${108 + r() * 36},${54 + r() * 20},${0.25 + r() * 0.4})`;
      g.fillRect(x, y, 2 + r() * 9, 1.5 + r() * 2.5);
    }
  });
/** A royal way (어도), its whole width by 4.4 m a repeat: three lanes of slabs. */
export const wayTex = () =>
  wrapped(512, 512, (g) => {
    box(g, 0, 0, 512, 512, '#8f836c');
    const r = rng(141);
    for (let c = 0; c < 3; c++) {
      const x0 = [0, 172, 340][c], x1 = [172, 340, 512][c], n = [6, 5, 6][c], cut = Array.from({ length: n }, (_, i) => ((i + 0.15 + r() * 0.35) / n) * 512);
      for (let i = 0; i < n; i++) {
        const y0 = cut[i], y1 = i + 1 < n ? cut[i + 1] : cut[0] + 512, k = 0.88 + r() * 0.17, a = (r() - 0.5) * 9, b = (r() - 0.5) * 9;
        for (const o of [-512, 0]) {
          g.fillStyle = `rgb(${182 * k},${170 * k},${148 * k})`;
          g.beginPath();
          g.moveTo(x0 + 3, y0 + 3 + a + o);
          g.lineTo(x1 - 3, y0 + 3 - a + o);
          g.lineTo(x1 - 3, y1 - 3 + b + o);
          g.lineTo(x0 + 3, y1 - 3 - b + o);
          g.fill();
        }
      }
    }
    grain(g, 512, 512, 9000, 143);
  });
/** The worn stones a gate stands on, 3.6 m a repeat. */
export const gateFloorTex = () => wrapped(512, 512, (g) => roughStones(g, 512, 512, 4, 3, 151, [142, 133, 118], '#544a3a', 7));

/** Six-sided wire mesh with nothing between, 0.6 m a repeat. */
export const netTex = () =>
  wrapped(256, 256, (g) => {
    g.clearRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(38,40,36,1)';
    g.lineWidth = 2.6;
    const w = 256 / 12, h = 256 / 8; // (cells 5 cm wide, every other row half a cell over)
    for (let j = -1; j < 9; j++) for (let i = -1; i < 13; i++) {
      const x = i * w + (j & 1 ? w / 2 : 0), y = j * h;
      g.beginPath();
      g.moveTo(x, y + h * 0.33);
      g.lineTo(x + w / 2, y);
      g.lineTo(x + w, y + h * 0.33);
      g.moveTo(x, y + h * 0.33);
      g.lineTo(x, y + h);
      g.stroke();
    }
  });
