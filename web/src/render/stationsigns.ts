// The printed and lit faces of the stations, drawn from how the real ones are set out (seen in
// photographs, nothing copied from them): the names along the screen-door header, the name plate
// and neighbours on the wall belt (the rounded plate of Lines 1-4 and the railways, the striped
// wing of Lines 5-8), the plates on the columns, the charcoal boards hung over the halls with
// their yellow way-out field, the transfer boards, and the wall adverts of the passages (this
// game's own brands, docs/brand-bible.md).

import * as THREE from 'three';
import { paintOrQueue, paintPartsOrQueue } from './paintlater';

const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
export const CHARCOAL = '#33373b', EXIT_YELLOW = '#f6b81c';
type G = CanvasRenderingContext2D;

export function face(w: number, h: number, draw: (g: G, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  paintOrQueue(t, (g) => draw(g, w, h));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

const put = (g: G, s: string, x: number, y: number, px: number, col: string, align: CanvasTextAlign = 'left', weight = 'bold', max = Infinity) => {
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = col;
  let p = px;
  do g.font = `${weight} ${p}px ${FONT}`;
  while (g.measureText(s).width > max && (p -= 2) > 12);
  g.fillText(s, x, y);
  return g.measureText(s).width;
};
const disc = (g: G, x: number, y: number, r: number, col: string, t: string, ink = '#fff') => {
  g.fillStyle = col;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
  put(g, t, x, y + r * 0.06, t.length > 3 ? r * 0.72 : t.length > 2 ? r * 0.86 : t.length > 1 ? r * 0.92 : r * 1.3, ink, 'center', 'bold', r * 1.75);
};
/** An arrow with a square shaft, turned by `a` (0: right). */
const arrow = (g: G, x: number, y: number, s: number, a: number, col: string) => {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = col;
  g.lineWidth = s * 0.17;
  g.lineJoin = 'miter';
  g.beginPath();
  g.moveTo(-s * 0.5, 0);
  g.lineTo(s * 0.42, 0);
  g.moveTo(s * 0.04, -s * 0.4);
  g.lineTo(s * 0.44, 0);
  g.lineTo(s * 0.04, s * 0.4);
  g.stroke();
  g.restore();
};

/** What the boards of one line at one station say. */
export interface BoardLine {
  color: string;
  badge: string;
  no: string;
  name: string;
  sub?: string;
  en: string;
  hanja: string;
  prev: string;
  prevEn: string;
  next: string;
  nextEn: string;
}

/**
 * Print on the screen-door header, 4.8 m x 0.3 m: the station between the one the train came from
 * and the one it goes to, an arrow that way (`right`: to the reader's right).
 */
export const headerFace = (b: BoardLine, ground: string, ink: string, n: { to: string; toEn: string; from: string; fromEn: string }, right: boolean) =>
  face(2048, 128, (g, w, h) => {
    g.fillStyle = ground;
    g.fillRect(0, 0, w, h);
    const soft = ink === '#fff' ? 'rgba(255,255,255,0.6)' : 'rgba(40,42,46,0.52)';
    disc(g, w * 0.41, h / 2, 46, b.color, b.no || b.badge);
    const nw = put(g, b.name, w * 0.41 + 62, h * 0.37, 66, ink, 'left', 'bold', 330);
    put(g, b.en, w * 0.41 + 64, h * 0.79, 26, ink, 'left', 'normal', 330);
    if (b.hanja) put(g, b.hanja, w * 0.41 + 78 + nw, h * 0.42, 26, soft, 'left', 'normal');
    const side = (x: number, s: string, en: string, on: boolean) => {
      if (!s) return;
      put(g, s, x, h * 0.37, on ? 48 : 42, on ? ink : soft, 'left', 'bold', 290);
      put(g, en, x, h * 0.77, 22, on ? ink : soft, 'left', 'normal', 290);
      if (on) arrow(g, right ? x + 330 : x - 62, h / 2, 66, right ? 0 : Math.PI, b.color);
    };
    side(w * 0.19, right ? n.from : n.to, right ? n.fromEn : n.toEn, !right);
    side(w * 0.69, right ? n.to : n.from, right ? n.toEn : n.fromEn, right);
  });

/**
 * Name plate on the belt and the neighbours' captions either side of it, on one sheet (prev on
 * the reader's left, next on his right).
 *   plate: the rounded plate in the upper 3/4 (2.1 m x 0.62 m), the captions in the lower quarter,
 *          left half and right half (1.4 m x 0.28 m each);
 *   wing:  the striped blade in the left 3/8 (0.78 m x 1.5 m; its outline is geometry), the
 *          captions right of it, one over the other (1.7 m x 0.28 m each).
 */
export const beltFace = (b: BoardLine, wing: boolean) =>
  face(1024, wing ? 736 : 416, (g, w, h) => {
    g.fillStyle = b.color;
    g.fillRect(0, 0, w, h);
    const caption = (x: number, y: number, cw: number, name: string, en: string, right: boolean) => {
      if (!name) return;
      arrow(g, right ? x + cw - 44 : x + 44, y, 58, right ? 0 : Math.PI, '#fff');
      put(g, name, right ? x + cw - 92 : x + 92, y - 14, 46, '#fff', right ? 'right' : 'left', 'bold', cw - 150);
      put(g, en, right ? x + cw - 93 : x + 93, y + 30, 21, '#fff', right ? 'right' : 'left', 'normal', cw - 150);
    };
    if (wing) {
      const W = w * 0.375, cx = W * 0.56;
      // thin white rules that thin out towards the middle
      g.fillStyle = '#fff';
      for (let i = 0; i < 9; i++) {
        const y = 6 + i * 13 + i * i * 0.5, t = Math.max(1.5, 8 - i * 0.8);
        g.fillRect(0, y, W, t);
        g.fillRect(0, h - y - t, W, t);
      }
      disc(g, cx + 30, h * 0.3, 44, '#fff', b.no || b.badge, b.color);
      put(g, b.name, cx + 6, h * 0.475, b.name.length > 3 ? 74 : 92, '#fff', 'center', 'bold', W * 0.8);
      put(g, b.en, cx + 22, h * 0.6, 34, '#fff', 'center', 'bold', W * 0.66);
      put(g, b.hanja, cx + 32, h * 0.655, 26, '#fff', 'center', 'normal', W * 0.56);
      // (v 0.83-0.98 and 0.66-0.81 of the sheet)
      caption(w * 0.385, h * 0.095, w * 0.61, b.prev, b.prevEn, false);
      caption(w * 0.385, h * 0.265, w * 0.61, b.next, b.nextEn, true);
      return;
    }
    // rounded plate: white with a rim of the line's colour
    const H = 312;
    g.fillStyle = '#f7f8f6';
    g.beginPath();
    g.roundRect(20, 20, w - 40, H - 40, (H - 40) / 2);
    g.fill();
    disc(g, 168, H / 2, 86, b.color, b.no || b.badge);
    const nw = put(g, b.name, 292, H * 0.41, b.name.length > 4 ? 104 : 124, '#1b1d1f', 'left', 'bold', b.sub ? 430 : 620);
    if (b.sub) put(g, `(${b.sub})`, 306 + nw, H * 0.44, 48, '#1b1d1f', 'left', 'bold', 940 - 306 - nw);
    put(g, `${b.en}   ${b.hanja}`, 296, H * 0.73, 44, '#34373a', 'left', 'normal', 620);
    caption(0, H + 52, w / 2, b.prev, b.prevEn, false);
    caption(w / 2, H + 52, w / 2, b.next, b.nextEn, true);
  });

/** Plate on a column, 0.66 m x 0.93 m. 'white': framed in the line's colour; 'line': printed on it; 'slate': the airport railway's dark one. */
export const columnFace = (b: BoardLine, kind: 'white' | 'line' | 'slate', frame: string) =>
  face(512, 720, (g, w, h) => {
    const ink = kind === 'white' ? '#1b1d1f' : '#fff';
    g.fillStyle = kind === 'slate' ? '#4b565a' : frame;
    g.fillRect(0, 0, w, h);
    if (kind === 'white') {
      g.fillStyle = '#f6f7f5';
      g.fillRect(20, 20, w - 40, h - 40);
    }
    if (kind === 'line') {
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.strokeRect(12, 12, w - 24, h - 24);
    }
    disc(g, w / 2, 112, 58, kind === 'white' ? b.color : kind === 'line' ? '#fff' : b.color, b.no || b.badge, kind === 'line' ? b.color : '#fff');
    put(g, b.name, w / 2, 256, 124, ink, 'center', 'bold', 420);
    if (b.sub) put(g, `(${b.sub})`, w / 2, 328, 30, ink, 'center', 'bold', 430);
    put(g, b.en, w / 2, 372, 42, ink, 'center', 'normal', 430);
    put(g, b.hanja, w / 2, 424, 32, ink, 'center', 'normal');
    g.fillStyle = kind === 'white' ? b.color : 'rgba(255,255,255,0.8)';
    g.fillRect(kind === 'white' ? 20 : 48, 470, w - (kind === 'white' ? 40 : 96), 4);
    const soft = kind === 'white' ? 'rgba(40,42,46,0.45)' : 'rgba(255,255,255,0.55)';
    if (b.prev) put(g, b.prev, w * 0.25, 566, 52, soft, 'center', 'bold', 170);
    if (b.prevEn) put(g, b.prevEn, w * 0.25, 620, 24, soft, 'center', 'normal', 180);
    if (b.next) {
      arrow(g, w * 0.5, 574, 58, 0, ink);
      put(g, b.next, w * 0.76, 566, 56, ink, 'center', 'bold', 180);
      put(g, b.nextEn, w * 0.76, 620, 25, ink, 'center', 'normal', 190);
    }
  });

/** A small standing figure in a frame for the way out (own drawing). */
const runMan = (g: G, x: number, y: number, s: number, ink: string) => {
  g.fillStyle = ink;
  g.beginPath();
  g.arc(x + s * 0.06, y - s * 0.34, s * 0.1, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = ink;
  g.lineCap = 'round';
  g.lineWidth = s * 0.13;
  g.beginPath();
  g.moveTo(x, y - s * 0.16);
  g.lineTo(x - s * 0.04, y + s * 0.1);
  g.lineTo(x + s * 0.14, y + s * 0.24);
  g.lineTo(x + s * 0.1, y + s * 0.46);
  g.moveTo(x - s * 0.04, y + s * 0.1);
  g.lineTo(x - s * 0.12, y + s * 0.3);
  g.lineTo(x - s * 0.32, y + s * 0.36);
  g.moveTo(x - s * 0.26, y + s * 0.04);
  g.lineTo(x - s * 0.18, y - s * 0.14);
  g.lineTo(x + s * 0.04, y - s * 0.14);
  g.lineTo(x + s * 0.24, y + s * 0.02);
  g.stroke();
  g.lineCap = 'butt';
};

/** Exit numbers as the boards give them: 1 2 3 4 7 as 1 … 4, 7. */
const exitRuns = (exits: number[]) => {
  const out: string[] = [];
  for (let i = 0; i < exits.length; ) {
    let k = i;
    while (k + 1 < exits.length && exits[k + 1] === exits[k] + 1) k++;
    out.push(String(exits[i]));
    if (k > i + 1) out.push('…');
    if (k > i) out.push(String(exits[k]));
    i = k + 1;
  }
  return out;
};
/** Exit numbers in black squares side by side up to `x1`, as large as `room` allows. */
const exitSquares = (g: G, exits: number[], x1: number, y: number, room: number, size: number) => {
  const T = exitRuns(exits), units = T.reduce((a, t) => a + (t === '…' ? 0.5 : 1.12), 0);
  if (!T.length) return;
  const q = Math.min(size, room / units);
  let x = x1 - units * q;
  for (const t of T) {
    if (t === '…') {
      g.fillStyle = '#1b1d1f';
      for (const k of [0.13, 0.27, 0.41]) { g.beginPath(); g.arc(x + (k - 0.06) * q, y, q * 0.05, 0, 7); g.fill(); }
      x += q * 0.5;
    } else {
      g.fillStyle = '#1b1d1f';
      g.fillRect(x, y - q / 2, q, q);
      put(g, t, x + q / 2, y + q * 0.04, q * 0.78, EXIT_YELLOW, 'center', 'bold', q * 0.86);
      x += q * 1.12;
    }
  }
};

/** Hall board, 3.2 m x 0.45 m: the way to the trains (`to`: where they go, a line each way), and the yellow field with the way out and its numbers. */
export const wayFace = (lines: [string, string][], to: string, exits: number[]) =>
  face(1536, 216, (g, w, h) => {
    g.fillStyle = CHARCOAL;
    g.fillRect(0, 0, w, h);
    arrow(g, 70, h / 2, 92, -Math.PI / 2, '#fff');
    lines.forEach(([c, t], i) => disc(g, 190 + i * 118, h / 2, 50, c, t));
    const x = 190 + lines.length * 118 - 34;
    const y0 = w * 0.55, tw = put(g, '타는 곳', x, h * 0.36, 76, '#fff', 'left', 'bold', 300);
    put(g, 'Platform', x + 2, h * 0.76, 42, '#e6e8e8', 'left', 'bold', 240);
    // where the trains go, as large as the words beside it
    const ends = to.split('\n').filter(Boolean), ex = x + tw + 34;
    ends.forEach((t, i) => put(g, t, ex, h * (ends.length > 1 ? (i ? 0.73 : 0.29) : 0.5), 54, '#fff', 'left', 'bold', y0 - ex - 20));
    // the way out: black on yellow, the numbers in squares
    g.fillStyle = EXIT_YELLOW;
    g.fillRect(y0, 14, w - y0 - 14, h - 28);
    runMan(g, y0 + 66, h / 2, 118, '#1b1d1f');
    const ow = put(g, '나가는 곳', y0 + 128, h * 0.36, 68, '#1b1d1f', 'left', 'bold', 290);
    put(g, 'Exit', y0 + 130, h * 0.76, 44, '#1b1d1f', 'left', 'bold');
    exitSquares(g, exits, w - 34, h / 2, w - 34 - (y0 + 128 + ow + 18), 104);
  });

/** The other side of a hall board, for those who leave: the way out with every number. */
export const outFace = (exits: number[]) =>
  face(1536, 216, (g, w, h) => {
    g.fillStyle = CHARCOAL;
    g.fillRect(0, 0, w, h);
    g.fillStyle = EXIT_YELLOW;
    g.fillRect(14, 14, w - 28, h - 28);
    runMan(g, 100, h / 2, 128, '#1b1d1f');
    const ow = put(g, '나가는 곳', 190, h * 0.36, 82, '#1b1d1f', 'left', 'bold', 380);
    put(g, 'Exit', 192, h * 0.77, 48, '#1b1d1f', 'left', 'bold');
    exitSquares(g, exits, w - 44, h / 2, w - 44 - (190 + ow + 40), 136);
  });

/** Way-out board over an exit passage, 1.2 m x 0.6 m. */
export const exitFace = (no: number) =>
  face(512, 256, (g, w, h) => {
    g.fillStyle = EXIT_YELLOW;
    g.fillRect(0, 0, w, h);
    runMan(g, 78, h / 2, 150, '#1b1d1f');
    put(g, '나가는 곳', 156, h * 0.36, 62, '#1b1d1f', 'left', 'bold', 200);
    put(g, 'Exit', 158, h * 0.68, 40, '#1b1d1f', 'left', 'normal');
    g.fillStyle = '#1b1d1f';
    g.fillRect(w - 142, 24, 118, h - 48);
    put(g, String(no), w - 83, h / 2 + 4, 132, EXIT_YELLOW, 'center', 'bold', 108);
  });

/** Transfer board, 3.2 m x 0.45 m: arrow, the words in the languages of the real ones, the lines' discs on their colour. */
export const transferFace = (lines: { color: string; badge: string; to: string; en: string }[]) =>
  face(1536, 216, (g, w, h) => {
    g.fillStyle = CHARCOAL;
    g.fillRect(0, 0, w, h);
    arrow(g, 74, h / 2, 96, -Math.PI / 2, '#fff');
    put(g, '갈아타는 곳', 150, h * 0.38, 70, '#fff', 'left', 'bold', 420);
    put(g, 'Transfer   換乘   のりかえ', 152, h * 0.75, 31, '#d8dadb', 'left', 'normal', 420);
    const n = lines.length, x0 = 600, cw = (w - x0 - 14) / n;
    lines.forEach((l, i) => {
      const x = x0 + i * cw;
      g.fillStyle = l.color;
      g.fillRect(x + 6, 14, cw - 12, h - 28);
      disc(g, x + cw - 82, h / 2, 60, '#fff', l.badge, l.color);
      put(g, l.to, x + 34, h * 0.38, 52, '#fff', 'left', 'bold', cw - 200);
      put(g, l.en, x + 36, h * 0.7, 28, '#fff', 'left', 'normal', cw - 200);
    });
  });

/** The way sign wrapped round a column, 1.5 m x 1.9 m: the transfer on black, the exits on yellow. */
export const pillarFace = (l: { color: string; badge: string } | null, exits: number[]) =>
  face(512, 640, (g, w, h) => {
    if (l) {
      g.fillStyle = '#26272b';
      g.fillRect(0, 0, w, h);
      arrow(g, w / 2, 130, 150, 0, '#fff');
      put(g, '갈아타는 곳', w / 2, 290, 84, '#fff', 'center', 'bold', w - 50);
      put(g, 'Transfer  換乘', w / 2, 362, 36, '#d3d5d6', 'center', 'normal', w - 60);
      disc(g, w / 2, 490, 84, l.color, l.badge);
      return;
    }
    g.fillStyle = '#26272b';
    g.fillRect(0, 0, w, h);
    g.fillStyle = EXIT_YELLOW;
    g.fillRect(0, h * 0.42, w, h * 0.3);
    arrow(g, w / 2, h * 0.21, 150, 0, '#fff');
    exitSquares(g, exits, w - 30, h * 0.53, w - 60, 92);
    put(g, '나가는 곳  Exit', w / 2, h * 0.67, 40, '#1b1d1f', 'center', 'bold', w - 40);
    put(g, '출구', w / 2, h * 0.86, 70, '#fff', 'center');
  });

/** Tall wall strip of a transfer passage, 0.6 m x 2.6 m: arrows and discs one over another. */
export const pylonFace = (lines: { color: string; badge: string; to: string }[]) =>
  face(256, 1024, (g, w, h) => {
    g.fillStyle = CHARCOAL;
    g.fillRect(0, 0, w, h);
    lines.slice(0, 3).forEach((l, i) => {
      const y = 90 + i * 320;
      arrow(g, w / 2, y, 92, 0, '#fff');
      put(g, '갈아타는 곳', w / 2, y + 84, 40, '#fff', 'center', 'bold', 220);
      put(g, 'Transfer', w / 2, y + 122, 24, '#d8dadb', 'center', 'normal');
      disc(g, w / 2, y + 186, 40, l.color, l.badge);
      put(g, l.to, w / 2, y + 248, 28, '#fff', 'center', 'normal', 226);
    });
  });

/** Words on the band along a passage wall, 4.2 m x 0.28 m: on the right-hand wall the line ahead lies to the reader's left. */
export const passBandFace = (l: { color: string; badge: string; to: string; en: string }) =>
  face(1536, 102, (g, w, h) => {
    g.fillStyle = l.color;
    g.fillRect(0, 0, w, h);
    arrow(g, 90, h / 2, 70, Math.PI, '#fff');
    const x = 170 + put(g, `${l.to} 갈아타는 곳`, 160, h * 0.38, 56, '#fff', 'left', 'bold', 620);
    put(g, `Transfer to ${l.en}`, 162, h * 0.82, 23, '#fff', 'left', 'normal', 620);
    put(g, '換乘   のりかえ', x + 40, h * 0.42, 34, '#fff', 'left', 'normal', 320);
  });

/** Panel on the wall one walks up to at a bend, 1.2 m x 2.4 m in the line's colour (its upper 1.5 m can stand alone); `right`: the way turns right. */
export const cornerFace = (l: { color: string; badge: string; to: string; en: string; ends: string[] }, right: boolean) =>
  face(512, 1024, (g, w, h) => {
    g.fillStyle = l.color;
    g.fillRect(0, 0, w, h);
    arrow(g, w / 2, 130, 180, right ? 0 : Math.PI, '#fff');
    disc(g, w / 2, 318, 82, '#fff', l.badge, l.color);
    put(g, l.to, w / 2, 448, 62, '#fff', 'center', 'bold', 440);
    put(g, '갈아타는 곳', w / 2, 524, 48, '#fff', 'center', 'bold', 440);
    put(g, `Transfer to ${l.en}`, w / 2, 578, 30, '#fff', 'center', 'normal', 450);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fillRect(56, 668, w - 112, 3);
    l.ends.slice(0, 2).forEach((e, i) => put(g, e, w / 2, 730 + i * 66, 42, '#fff', 'center', 'normal', 420));
  });

/** Printed strip on the floor, 0.6 m x 3 m, read walking along it (its top is ahead). */
export const floorFace = (l: { color: string; badge: string; to: string; en: string }) =>
  face(256, 1280, (g, w, h) => {
    g.fillStyle = l.color;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) {
      g.strokeStyle = '#fff';
      g.lineWidth = 20;
      g.beginPath();
      g.moveTo(58, 132 + i * 74);
      g.lineTo(w / 2, 62 + i * 74);
      g.lineTo(w - 58, 132 + i * 74);
      g.stroke();
    }
    disc(g, w / 2, 372, 84, '#fff', l.badge, l.color);
    put(g, l.to, w / 2, 530, 56, '#fff', 'center', 'bold', 230);
    put(g, '갈아타는 곳', w / 2, 604, 42, '#fff', 'center', 'bold', 230);
    put(g, l.en, w / 2, 662, 27, '#fff', 'center', 'normal', 230);
    // scuffed by the feet that cross it
    let s = 7;
    for (let i = 0; i < 260; i++) {
      s = (s * 16807) % 2147483647;
      const x = s % w, y = (s >> 9) % h;
      g.fillStyle = `rgba(150,150,146,${0.05 + (s % 100) / 900})`;
      g.fillRect(x, y, 3 + (s % 19), 1 + (s % 3));
    }
  });

// ------------------------------------------------------------------ passage murals and wall fittings
/** Mural of an airline along a passage, 20 m x 1.9 m, comes round (docs/brand-bible.md 짐에어): fields of colour with towns, clouds and words. */
export const MURAL = [20, 1.9] as const;
export function muralTex() {
  const W = 4096, H = 384, c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const t = new THREE.CanvasTexture(c), F = W / 8;
  const sky = [['#1f3f86', '#5f8fd0'], ['#dfeaf2', '#a9cbe0'], ['#f2d9c4', '#e39a86'], ['#2a6f7c', '#8fc7c0'], ['#24386f', '#8a78b8'], ['#e9e3d2', '#c9b98c'], ['#3b6ea8', '#bcd9ea'], ['#7a3550', '#dc9a7c']];
  const to = [['짐에어', '짐은 가볍게, 여행은 길게'], ['부산', '바다까지 한 시간'], ['제주', '귤빛 저녁으로'], ['다낭', '다섯 시간 뒤 해변'], ['오사카', '밤에도 환한 골목'], ['타이베이', '산 위의 찻집'], ['삿포로', '눈이 먼저 마중'], ['방콕', '강을 건너는 배']];
  paintPartsOrQueue(t, to.map(([a, b], k) => (g: G) => {
    g.save();
    g.translate(k * F, 0);
    g.beginPath();
    g.rect(0, 0, F, H);
    g.clip();
    const q = g.createLinearGradient(0, 0, 0, H);
    q.addColorStop(0, sky[k][0]);
    q.addColorStop(1, sky[k][1]);
    g.fillStyle = q;
    g.fillRect(0, 0, F, H);
    let s = 1201 + k * 77;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5; i++) {
      const x = r() * F, y = 40 + r() * 110;
      g.fillStyle = 'rgba(255,255,255,0.22)';
      for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(x + j * 22 - 44, y + Math.abs(j - 2) * 5, 30, 15, 0, 0, 7); g.fill(); }
    }
    if (k === 0) {
      // the aircraft, nose up
      g.save();
      g.translate(F * 0.62, 150);
      g.rotate(-0.22);
      g.fillStyle = '#f4f6f8';
      g.beginPath(); g.ellipse(0, 0, 170, 21, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-20, 4); g.lineTo(-92, 92); g.lineTo(-58, 92); g.lineTo(46, 6); g.fill();
      g.beginPath(); g.moveTo(-4, -8); g.lineTo(-44, -58); g.lineTo(-24, -58); g.lineTo(40, -10); g.fill();
      g.fillStyle = '#d9663a';
      g.beginPath(); g.moveTo(-166, -4); g.lineTo(-196, -74); g.lineTo(-160, -74); g.lineTo(-112, -14); g.fill();
      g.fillStyle = '#33485f';
      for (let i = 0; i < 17; i++) g.fillRect(-96 + i * 13, -7, 6, 6);
      g.restore();
    } else for (let row = 0; row < 3; row++) {
      // hills, then roofs and towers, nearer rows darker
      g.fillStyle = `hsla(${(k * 47 + 190) % 360}, ${24 + row * 6}%, ${58 - row * 15}%, 0.92)`;
      const base = 214 + row * 44;
      g.beginPath();
      g.moveTo(0, H);
      if (!row) for (let x = 0; x <= F; x += 16) g.lineTo(x, base - 46 * Math.sin((x / F) * Math.PI * (1 + (k % 3))) ** 2);
      else for (let x = 0; x < F;) { const w = 18 + r() * 44, h = r() * (k % 2 ? 70 : 40); g.lineTo(x, base - h); if (r() < 0.4) g.lineTo(x + w / 2, base - h - 18); g.lineTo(x + w, base - h); x += w; }
      g.lineTo(F, H);
      g.fill();
      if (row) for (let i = 0; i < 46; i++) { g.fillStyle = 'rgba(255,226,160,0.55)'; g.fillRect(r() * F, base + r() * 60, 4, 5); }
    }
    const ink = k === 1 || k === 5 ? '#23405c' : '#fff';
    put(g, a, 34, 66, k ? 62 : 92, ink);
    put(g, b, 36, k ? 118 : 138, 27, ink, 'left', 'normal', F - 60);
    if (k) put(g, '짐에어', F - 24, 356, 24, '#fff', 'right');
    g.restore();
  }));
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}
/** The strip along a walkway's side, 10 m x 0.62 m, comes round. */
export const muralStrip = () => {
  const t = face(2048, 128, (g, w, h) => {
    g.fillStyle = '#263f86';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#d9663a';
    g.fillRect(0, h - 10, w, 10);
    put(g, '짐에어', 60, 62, 76, '#fff');
    ['부산', '제주', '다낭', '오사카', '타이베이', '삿포로', '방콕'].forEach((s, i) => { put(g, '+', 380 + i * 230, 60, 44, '#e9a27e', 'center'); put(g, s, 495 + i * 230, 60, 44, '#dfe6f6', 'center', 'normal', 170); });
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};

/** 녹사평's glass dome from below: a lattice of steel triangles against a pale sky (a disc). */
export const domeTex = () => face(1024, 1024, (g, w) => {
  const q = g.createRadialGradient(w * 0.42, w * 0.4, 20, w / 2, w / 2, w / 2);
  q.addColorStop(0, '#eef4f6');
  q.addColorStop(0.7, '#c4d6de');
  q.addColorStop(1, '#93a9b3');
  g.fillStyle = q;
  g.fillRect(0, 0, w, w);
  let s = 9;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.04 + r() * 0.08})`; g.beginPath(); g.ellipse(r() * w, r() * w, 60 + r() * 120, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = '#4d585d';
  for (const a of [0, Math.PI / 3, (2 * Math.PI) / 3]) for (let k = -14; k <= 14; k++) {
    const d = k * 43, c = Math.cos(a), n = Math.sin(a);
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(w / 2 - n * d - c * w, w / 2 + c * d - n * w);
    g.lineTo(w / 2 - n * d + c * w, w / 2 + c * d + n * w);
    g.stroke();
  }
  g.lineWidth = 26;
  g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 14, 0, 7); g.stroke();
});
/** Steel fittings let into passage walls, on one sheet: [u0, v0, u1, v1, width m, height m, foot above the floor m]. */
export const FITTINGS = {
  door: [0, 0, 0.25, 1, 0.95, 2.05, 0.02], hose: [0.25, 0, 0.5, 0.7, 0.85, 1.3, 0.3], cabinet: [0.5, 0, 0.75, 1, 0.85, 1.75, 0.45],
  poster: [0.75, 0.4, 1, 1, 0.6, 0.85, 1.15], plate: [0.25, 0.7, 0.5, 1, 0.5, 0.34, 1.75], power: [0.75, 0, 1, 0.4, 0.45, 0.4, 0.35],
} as const;
export const fittingsTex = () => face(1024, 512, (g, w, h) => {
  // brushed stainless all over, then the pieces' seams, locks and labels
  g.fillStyle = '#a4a7a8';
  g.fillRect(0, 0, w, h);
  let s = 5;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '70,74,78' : '240,242,244'},0.06)`; g.fillRect(r() * w, r() * h, 1.5, 30 + r() * 150); }
  const seam = (x: number, y: number, a: number, b: number) => { g.strokeStyle = 'rgba(34,37,40,0.9)'; g.lineWidth = 3; g.strokeRect(x, y, a, b); g.strokeStyle = 'rgba(240,243,245,0.5)'; g.lineWidth = 1; g.strokeRect(x + 3, y + 3, a - 6, b - 6); };
  const lock = (x: number, y: number) => { g.fillStyle = '#3a3e42'; g.fillRect(x - 4, y - 14, 8, 28); g.fillStyle = '#d5d8da'; g.fillRect(x - 2, y - 11, 4, 16); };
  const note = (x: number, y: number, a: number, b: number, c: string, t: string) => { g.fillStyle = c; g.fillRect(x, y, a, b); put(g, t, x + a / 2, y + b * 0.3, Math.min(20, b * 0.4), '#fff', 'center', 'bold', a - 8); g.fillStyle = 'rgba(255,255,255,0.75)'; for (let k = 0; k < 3; k++) g.fillRect(x + 8, y + b * (0.55 + k * 0.13), (a - 16) * (1 - k * 0.2), 2.5); };
  seam(5, 5, 246, 502); lock(30, 270); note(74, 70, 50, 50, '#2c6aa0', '주의'); note(130, 70, 50, 50, '#b03a34', '금지'); note(92, 130, 74, 56, '#c99a2e', '고압');
  // hose box: a red lamp and its bell over the door
  seam(261, 160, 246, 346); seam(270, 236, 228, 262);
  g.fillStyle = '#c0302a'; g.beginPath(); g.arc(384, 198, 21, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,210,0.7)'; g.beginPath(); g.arc(378, 191, 7, 0, 7); g.fill();
  put(g, '소화전', 384, 330, 52, '#b32b26', 'center'); put(g, 'FIRE HYDRANT', 384, 374, 20, '#b32b26', 'center'); lock(292, 370);
  // plate over it
  g.fillStyle = '#b9302a'; g.fillRect(258, 6, 252, 142); put(g, '소화기', 384, 56, 48, '#fff', 'center'); put(g, 'EXTINGUISHER', 384, 108, 22, '#fff', 'center');
  seam(517, 5, 246, 350); seam(517, 361, 246, 146); lock(540, 190); lock(540, 434); note(610, 44, 62, 70, '#e7e4d8', ''); note(610, 392, 66, 22, '#e7e4d8', '');
  // notice, and a pair of sockets
  g.fillStyle = '#e9ecec'; g.fillRect(772, 6, 248, 292); g.fillStyle = '#2b5f8c'; g.fillRect(772, 6, 248, 62); put(g, '이용 안내', 896, 38, 32, '#fff', 'center');
  ['뛰지 마시고 걸어 주십시오', '손잡이를 꼭 잡아 주십시오', '내리는 분이 먼저 내립니다', '어린이의 손을 잡아 주십시오', '금연 구역입니다', '유실물은 역무실에 맡깁니다'].forEach((t, k) => put(g, `${k + 1}. ${t}`, 784, 92 + k * 36, 22, '#2b3238', 'left', 'bold', 226));
  seam(773, 312, 246, 194); for (const x of [846, 946]) { g.fillStyle = '#dfe1e0'; g.fillRect(x - 32, 376, 64, 64); g.fillStyle = '#25282a'; g.beginPath(); g.arc(x - 10, 408, 5, 0, 7); g.arc(x + 10, 408, 5, 0, 7); g.fill(); }
});

// ------------------------------------------------------------------ wall adverts
/** Landscape adverts, 2 across and 4 up on one sheet (each 3:1.5); posters of the doors and halls are cut from it too. */
export const WALL_ADS = 8;
let ads: THREE.Texture | null = null;
export function wallAds() {
  if (ads) return ads;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 2048;
  const t = new THREE.CanvasTexture(c);
  const W = 1024, H = 512;
  type Draw = (g: G) => void;
  const grad = (g: G, a: string, b: string, up = false) => {
    const q = up ? g.createLinearGradient(0, H, 0, 0) : g.createLinearGradient(0, 0, W, H);
    q.addColorStop(0, a);
    q.addColorStop(1, b);
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  };
  const list: Draw[] = [
    // the neighbourhood video app
    (g) => {
      grad(g, '#1c2440', '#5a4e9c');
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `hsla(${200 + i * 17}, 60%, ${46 + i * 4}%, 0.85)`;
        g.beginPath();
        g.roundRect(560 + (i % 3) * 140, 40 + Math.floor(i / 3) * 146, 124, 132, 16);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.beginPath();
        g.moveTo(608 + (i % 3) * 140, 82 + Math.floor(i / 3) * 146);
        g.lineTo(650 + (i % 3) * 140, 106 + Math.floor(i / 3) * 146);
        g.lineTo(608 + (i % 3) * 140, 130 + Math.floor(i / 3) * 146);
        g.fill();
      }
      put(g, '웅성', 60, 190, 150, '#fff');
      put(g, '우리 동네에서 지금 찍힌 영상', 64, 308, 38, '#d9d6f2', 'left', 'normal');
      put(g, '오늘도 웅성웅성', 64, 420, 44, '#ffcf6b');
    },
    // clinic
    (g) => {
      grad(g, '#f3f6f7', '#bfd7dc');
      g.fillStyle = '#e6c9b4';
      g.beginPath();
      g.ellipse(790, 250, 130, 168, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a2a24';
      g.beginPath();
      g.ellipse(790, 150, 152, 122, 0, Math.PI, 0);
      g.fill();
      g.fillRect(638, 140, 40, 230);
      g.fillRect(902, 140, 40, 230);
      g.strokeStyle = '#5b4034';
      g.lineWidth = 7;
      for (const s of [-1, 1]) { g.beginPath(); g.arc(790 + s * 52, 238, 24, 0.2, Math.PI - 0.2); g.stroke(); }
      g.beginPath(); g.arc(790, 316, 36, 0.3, Math.PI - 0.3); g.stroke();
      put(g, '밝은눈안과의원', 60, 170, 100, '#1f5767');
      put(g, '안경 벗는 아침', 64, 278, 52, '#2f7c90');
      put(g, '출구에서 걸어서 3분', 64, 420, 32, '#44606a', 'left', 'normal');
    },
    // coffee
    (g) => {
      grad(g, '#3a2418', '#a5724a');
      for (let i = 0; i < 5; i++) {
        const x = 580 + i * 84;
        g.fillStyle = '#f2e9dc';
        g.beginPath();
        g.moveTo(x, 210 - i * 14);
        g.lineTo(x + 70, 210 - i * 14);
        g.lineTo(x + 60, 420);
        g.lineTo(x + 10, 420);
        g.fill();
        g.fillStyle = '#7c4b2c';
        g.fillRect(x + 6, 268, 58, 62);
        g.fillStyle = '#d8cdbb';
        g.fillRect(x - 4, 196 - i * 14, 78, 16);
      }
      put(g, '새벽커피', 60, 176, 118, '#f8eedd');
      put(g, '첫차보다 먼저 엽니다', 64, 292, 46, '#ffcf8a');
      put(g, 'SAEBYEOK COFFEE  05:00', 64, 424, 32, '#e2cdb2', 'left', 'normal');
    },
    // second-hand market
    (g) => {
      grad(g, '#efe7f3', '#f8f3e8');
      const thing = (x: number, y: number, s: number, c1: string) => { g.fillStyle = c1; g.beginPath(); g.roundRect(x, y, s, s, 22); g.fill(); g.strokeStyle = 'rgba(40,30,50,0.4)'; g.lineWidth = 4; g.stroke(); };
      thing(620, 60, 170, '#a98bbd');
      thing(810, 60, 170, '#d9b46a');
      thing(620, 250, 170, '#86a88a');
      thing(810, 250, 170, '#c9807a');
      g.fillStyle = '#4a2b5c';
      g.beginPath();
      g.ellipse(705, 150, 40, 62, -0.5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#5c8a4e';
      g.fillRect(728, 84, 20, 24);
      put(g, '가지마켓', 60, 176, 122, '#4a2b5c');
      put(g, '방 한 칸만큼 가벼워지기', 64, 292, 46, '#6b5876');
      put(g, '우리 동네 중고 직거래 앱', 64, 424, 32, '#6b5876', 'left', 'normal');
    },
    // the city's own notice
    (g) => {
      grad(g, '#e9f0ea', '#cfe0d3');
      g.fillStyle = '#2f6b4f';
      g.fillRect(0, 0, W, 110);
      put(g, '한 줄 서기보다 두 줄 서기', 50, 58, 60, '#fff');
      for (let i = 0; i < 6; i++) {
        const x = 610 + (i % 2) * 120, y = 420 - Math.floor(i / 2) * 60;
        g.fillStyle = '#8fa99a';
        g.fillRect(560 + Math.floor(i / 2) * 60, 440 - Math.floor(i / 2) * 60, 400 - Math.floor(i / 2) * 60, 40);
        g.fillStyle = i % 2 ? '#d08a4a' : '#3f6fa0';
        g.beginPath();
        g.arc(x + Math.floor(i / 2) * 60, y - 150, 24, 0, Math.PI * 2);
        g.fill();
        g.fillRect(x - 22 + Math.floor(i / 2) * 60, y - 122, 44, 120);
      }
      put(g, '에스컬레이터에서는', 50, 220, 48, '#24483a');
      put(g, '걷거나 뛰지 마세요', 50, 286, 48, '#24483a');
      put(g, '손잡이를 꼭 잡아 주세요', 50, 420, 34, '#3d6452', 'left', 'normal');
    },
    // studio flats
    (g) => {
      grad(g, '#dfe7ef', '#7d9ab8', true);
      for (let i = 0; i < 7; i++) {
        const hh = 150 + ((i * 97) % 200);
        g.fillStyle = i % 2 ? '#516579' : '#70869b';
        g.fillRect(560 + i * 66, H - hh, 60, hh);
        g.fillStyle = 'rgba(255,232,176,0.9)';
        for (let y = H - hh + 14; y < H - 16; y += 26) for (let x = 0; x < 3; x++) if ((i * 7 + y + x * 5) % 3) g.fillRect(568 + i * 66 + x * 17, y, 10, 14);
      }
      put(g, '하늘채움', 60, 176, 116, '#23384c');
      put(g, '역에서 문 앞까지 3분', 64, 290, 46, '#2f4e69');
      put(g, '견본 주택 공개 중', 64, 420, 36, '#23384c', 'left', 'normal');
    },
    // bike share
    (g) => {
      grad(g, '#f6fbf4', '#bfe0c6');
      g.strokeStyle = '#2b7a4b';
      g.lineWidth = 16;
      for (const x of [660, 890]) {
        g.beginPath();
        g.arc(x, 330, 92, 0, Math.PI * 2);
        g.stroke();
        g.lineWidth = 3;
        for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(x, 330); g.lineTo(x + Math.cos(k * 0.524) * 88, 330 + Math.sin(k * 0.524) * 88); g.stroke(); }
        g.lineWidth = 16;
      }
      g.beginPath();
      g.moveTo(660, 330); g.lineTo(736, 196); g.lineTo(850, 196); g.lineTo(890, 330);
      g.moveTo(736, 196); g.lineTo(776, 330); g.lineTo(850, 196); g.moveTo(660, 330); g.lineTo(776, 330); g.moveTo(850, 196); g.lineTo(836, 136); g.lineTo(890, 128); g.moveTo(700, 172); g.lineTo(764, 172);
      g.stroke();
      put(g, '또롱이', 60, 176, 128, '#2b7a4b');
      put(g, '내리면 바로 앞에 있습니다', 64, 292, 44, '#3b5a45');
      put(g, '서울 공공자전거 1시간 1,000원', 64, 424, 32, '#3b5a45', 'left', 'normal');
    },
    // parcels
    (g) => {
      grad(g, '#f2dfc8', '#c98d54');
      for (const [x, y, s, k] of [[600, 250, 200, 1], [800, 300, 150, 0.9], [660, 90, 160, 1.08]]) {
        g.fillStyle = `rgb(${176 * k},${128 * k},${82 * k})`;
        g.fillRect(x, y, s, s);
        g.fillStyle = `rgb(${204 * k},${160 * k},${112 * k})`;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 34, y - 30); g.lineTo(x + s + 34, y - 30); g.lineTo(x + s, y); g.fill();
        g.fillStyle = 'rgba(240,232,214,0.85)';
        g.fillRect(x + s * 0.42, y, s * 0.16, s);
      }
      put(g, '여기맡겨', 60, 176, 122, '#4b2b14');
      put(g, '역 안 물품 보관함', 64, 290, 50, '#6d4423');
      put(g, '네 시간 2,000원부터', 64, 420, 36, '#4b2b14', 'left', 'normal');
    },
  ];
  const parts: Draw[] = list.map((d, i) => (g: G) => {
    g.save();
    g.translate((i % 2) * W, Math.floor(i / 2) * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    d(g);
    // print grain, a darker rim where the light box ends
    for (let k = 0; k < 700; k++) {
      g.fillStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},0.03)`;
      g.fillRect((k * 7919) % W, (k * 104729) % H, 3, 2);
    }
    g.strokeStyle = 'rgba(20,20,24,0.55)';
    g.lineWidth = 10;
    g.strokeRect(0, 0, W, H);
    g.restore();
  });
  paintPartsOrQueue(t, parts);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.userData.keep = true;
  return (ads = t);
}
/** uv of advert i on the sheet: u0, v0, u1, v1. */
export const adUv = (i: number): [number, number, number, number] => {
  const k = ((i % WALL_ADS) + WALL_ADS) % WALL_ADS;
  return [(k % 2) / 2, 1 - (Math.floor(k / 2) + 1) / 4, (k % 2) / 2 + 0.5, 1 - Math.floor(k / 2) / 4];
};
