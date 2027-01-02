// The second printed sheet of the mall over 용산역: its ground floor's fair, hoardings, hangings, trainers, flowers, phones. All made up
// (docs/districts/yongsan.md 14). Cells without a ground are cut out: what is not painted is not there.
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

type G = CanvasRenderingContext2D;
type R4 = [number, number, number, number];
const row = (n: number, x: number, y: number, w: number, h: number): R4[] => Array.from({ length: n }, (_, i) => [x + i * w, y, w - 1, h]);
export const POPSHEET: V = [1020, 420];
type V = [number, number];
export const POPS = {
  fest: [[0, 0, 508, 150]], bear: row(3, 512, 0, 112, 150), ev: [[850, 0, 170, 150]], tall: row(4, 0, 154, 76, 262), menu: row(3, 308, 154, 96, 160), name: [...row(3, 308, 318, 96, 34), ...row(3, 308, 354, 96, 34)],
  sneak: [[600, 154, 420, 60]], soft: [[600, 216, 420, 44]], flower: [[600, 262, 420, 62]], tube: [[600, 326, 420, 40]], phone: [[600, 368, 420, 50]],
} satisfies Record<string, R4[]>;
export type Pop = keyof typeof POPS;

export function drawPop(p: SignPage) {
  p.put('yongsan_i_pop', POPSHEET[0], POPSHEET[1], (g) => {
    const R = rng(401), pick = <T,>(l: T[]) => l[Math.floor(R() * l.length)];
    const say = (t: string, x: number, y: number, px: number, c: string, al: CanvasTextAlign = 'center', w = 900) => { g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`, (g.fillStyle = c), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y); };
    const cell = (c: Pop, i: number, f: (w: number, h: number) => void, bg?: string) => { const [x, y, w, h] = POPS[c][i]; g.save(), g.translate(x, y), g.beginPath(), g.rect(0, 0, w, h), g.clip(); if (bg) (g.fillStyle = bg), g.fillRect(0, 0, w, h); f(w, h), g.restore(); };
    const box = (c: string, x: number, y: number, w: number, h: number, r = 0) => { g.fillStyle = c; g.beginPath(), g.roundRect(x, y, w, h, r), g.fill(); };
    const oval = (c: string, x: number, y: number, a: number, b: number, t = 0) => { g.fillStyle = c; g.beginPath(), g.ellipse(x, y, a, b, t, 0, 7), g.fill(); };
    const poly = (c: string, q: number[]) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.fill(); };
    const line = (c: string, w: number, q: number[]) => { g.strokeStyle = c, (g.lineWidth = w), (g.lineCap = 'round'); g.beginPath(); for (let i = 0; i < q.length; i += 2) g.lineTo(q[i], q[i + 1]); g.stroke(); };
    const fade = (w: number, h: number, a: string, b: string) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, a), l.addColorStop(1, b), (g.fillStyle = l), g.fillRect(0, 0, w, h); };
    // the fair's hoarding: water, floats, its name on a wave
    cell('fest', 0, (w, h) => {
      fade(w, h, '#8aaab2', '#4f7a88'); for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h; line('rgba(226,240,240,0.35)', 1.6, [x, y, x + 9, y + 3, x + 20, y - 1]); }
      for (const [x, y, r, a, b] of [[44, 112, 32, '#d98a9c', '#eadfd6'], [466, 34, 36, '#d3a44c', '#ece4d2'], [150, 24, 19, '#8c6fa8', '#e2d8e4'], [392, 126, 24, '#6fa06a', '#e4ead8']] as [number, number, number, string, string][]) { g.lineWidth = r * 0.5; for (let i = 0; i < 8; i++) (g.strokeStyle = i % 2 ? a : b), g.beginPath(), g.ellipse(x, y, r * 0.75, r * 0.6, 0, i * 0.785, i * 0.785 + 0.8), g.stroke(); }
      for (const [x, y, c] of [[92, 40, '#e0c068'], [330, 24, '#d79a7c'], [300, 128, '#b9a2c8']] as [number, number, string][]) oval(c, x, y, 20, 16), oval('#2c2a2c', x - 6, y - 2, 1.8, 2.4), oval('#2c2a2c', x + 6, y - 2, 1.8, 2.4), oval('rgba(190,90,90,0.5)', x, y + 4, 4, 2);
      g.lineJoin = 'round'; for (const [c, q] of [['#1f4a6a', 13], ['#f0ece0', 7]] as [string, number][]) (g.strokeStyle = c), (g.lineWidth = q), (g.font = '900 62px Pretendard, sans-serif'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), g.strokeText('말랑 한마당', w / 2, 66); say('말랑 한마당', w / 2, 66, 62, '#c2603a');
      box('#1f4a6a', w / 2 - 128, 104, 256, 26, 13), say('어른들의 꾹꾹 놀이터 · 1층 드럼 광장', w / 2, 118, 14, '#eae6da', 'center', 700);
    });
    // three bears of card with what they say
    ['오늘도\n한 바퀴', '빵부터\n먹을래', '쉬었다\n가도 돼'].forEach((t, i) => cell('bear', i, (w) => {
      const a = '#a8764c', d = '#5a3c2a', l = '#dcc6a4'; oval('#e6e3da', w / 2, 24, 42, 22), poly('#e6e3da', [w / 2 - 6, 42, w / 2 + 8, 42, w / 2 - 2, 54]); t.split('\n').forEach((s, j) => say(s, w / 2, 16 + j * 16, 14, '#2c2a28'));
      for (const e of [-1, 1]) oval(a, w / 2 + e * 24, 62, 10, 10), oval(l, w / 2 + e * 24, 62, 5, 5), oval(d, w / 2 + e * 17, 146, 13, 6); oval(a, w / 2, 118, 34, 32), oval(l, w / 2, 124, 20, 20), oval(a, w / 2, 78, 32, 25), oval(l, w / 2, 86, 12, 8), oval('#231c18', w / 2, 82, 3.6, 2.6); for (const e of [-1, 1]) oval('#231c18', w / 2 + e * 13, 75, 2.6, 3.4), oval('rgba(190,96,80,0.5)', w / 2 + e * 21, 84, 5, 3);
      if (i === 0) line(a, 10, [w / 2 + 28, 108, w / 2 + 44, 92]), line(a, 10, [w / 2 - 28, 110, w / 2 - 40, 124]); else if (i === 1) { for (const e of [-1, 1]) line(a, 10, [w / 2 + e * 28, 106, w / 2 + e * 12, 116]); oval('#c08a48', w / 2, 114, 20, 9), line('#8a5a2c', 1.6, [w / 2 - 8, 108, w / 2 - 4, 119]), line('#8a5a2c', 1.6, [w / 2 + 4, 108, w / 2 + 8, 119]); } else { for (const e of [-1, 1]) line(a, 10, [w / 2 + e * 28, 106, w / 2 + e * 36, 126]); box('#8c4038', w / 2 - 20, 98, 40, 6, 3); }
    }));
    cell('ev', 0, (w, h) => { fade(w, h, '#20303c', '#6e8a92'), oval('rgba(220,226,220,0.25)', w / 2, 112, 70, 9); poly('#c9cdca', [22, 102, 30, 84, 58, 78, 78, 62, 116, 62, 136, 80, 150, 86, 152, 102]), poly('#26323a', [66, 79, 82, 66, 113, 66, 126, 79]); for (const x of [48, 126]) oval('#15181b', x, 102, 12, 12), oval('#8c9296', x, 102, 6, 6); say('전기차, 앉아 보세요', w / 2, 22, 17, '#e6e4da'), say('1층 전시장 · 상담 무료', w / 2, 42, 10.5, '#c9d2cf', 'center', 600), say('ELEKTRA 6', w / 2, 134, 14, '#e6e4da'); });
    // four long hangings of the drum
    ([['#244a5c', '#7fa9a8', '겨울레일', '1. 2 - 2. 14'], ['#7a3a2c', '#c9874e', '따뜻한집', '리빙파크'], ['#3d5a44', '#a9b27a', '말랑장터', '1층 드럼'], ['#4a3c5c', '#a98aa0', '새해새옷', '패션파크']] as [string, string, string, string][]).forEach(([a, b, t, s], i) => cell('tall', i, (w, h) => {
      fade(w, h, a, b); for (let j = 0; j < 9; j++) i === 0 ? line('rgba(230,236,232,0.4)', 2, [8, 176 + j * 9, w - 8, 168 + j * 9]) : i === 1 ? poly(j % 2 ? '#d9bc8c' : '#8c4a34', [6 + (j % 3) * 22, 250 - Math.floor(j / 3) * 24, 17 + (j % 3) * 22, 236 - Math.floor(j / 3) * 24, 28 + (j % 3) * 22, 250 - Math.floor(j / 3) * 24]) : i === 2 ? oval(['#d98a9c', '#e0c068', '#b9a2c8'][j % 3], 14 + (j % 3) * 24, 200 + Math.floor(j / 3) * 20, 10, 8) : line('rgba(232,222,226,0.5)', 1.5, [w / 2, 186, 8 + j * 7.5, 246]);
      [...t].forEach((c, j) => say(c, w / 2, 30 + j * 36, 34, '#eee8da')), say(s, w / 2, 172, 11, '#eee8da', 'center', 700);
    }));
    for (let i = 0; i < 3; i++) cell('menu', i, (w, h) => { g.strokeStyle = '#3c4a3c', (g.lineWidth = 1), g.strokeRect(3, 3, w - 6, h - 6); const T = [['버거', '닭고기', '감자튀김'], ['셰이크', '얼음커스터드', '컵과 콘'], ['마실 것', '맥주', '강아지 간식']][i]; let y = 14; for (const t of T) { say(t, 8, y, 10.5, '#86b07c', 'left'), (y += 12); for (let j = 0; j < 5; j++) box('rgba(222,220,208,0.75)', 8, y - 2, 28 + R() * 24, 2), box('rgba(222,220,208,0.75)', w - 20, y - 2, 11, 2), (y += 6.4); y += 6; } }, '#1c211e');
    ([['말랑 한마당', '#4f7a88', '#eee8da'], ['풀빛약초', '#d9d4c6', '#2f5f44'], ['전기차 체험', '#2a333a', '#dfe4e2'], ['찰칵사진관', '#a9546a', '#f0e6e2'], ['소리상점', '#2b2c30', '#d8b468'], ['꽃수레', '#5f7a58', '#f0ead8']] as [string, string, string][]).forEach(([t, a, b], i) => cell('name', i, (w, h) => say(t, w / 2, h / 2 + 1, t.length > 5 ? 15 : 18, b), a));
    // trainers seen from the side, seven to a board
    cell('sneak', 0, () => { const C: [string, string][] = [['#d2d4d2', '#4a5f7c'], ['#34363a', '#a8aaa8'], ['#b9a86a', '#3c3e42'], ['#c8cac6', '#7c8a72'], ['#a05a38', '#dcd4c6'], ['#8fa2b0', '#e2e2dc'], ['#4a5248', '#b8b090']]; C.forEach(([a, b], i) => { g.save(), g.translate(i * 60, 4); poly(a, [7, 40, 6, 20, 12, 12, 24, 13, 32, 24, 48, 31, 55, 38, 55, 43, 7, 43]), box('#e0ded6', 5, 42, 51, 7, 3), box(b, 5, 47, 51, 2.5, 1), poly(b, [7, 32, 6, 21, 12, 19, 17, 40, 7, 41]), poly(b, [44, 30, 55, 38, 55, 43, 42, 43]); for (let j = 0; j < 3; j++) line(b, 2.4, [22 + j * 6, 41, 29 + j * 5, 26 + j * 3]); for (let j = 0; j < 4; j++) line('#e8e6de', 1.5, [23 + j * 4, 16 + j * 4, 28 + j * 4, 14 + j * 4.4]); oval('#26282b', 17, 13, 8, 2.6, 0.1), g.restore(); }); });
    cell('soft', 0, (w, h) => { for (let i = 0; i < 10; i++) { const x = 21 + i * 42, c = ['#d99aa8', '#dcc272', '#9cbf9a', '#a9b4d0', '#d8a47c', '#c8b0d0', '#e0d8c8'][i % 7], e = g.createRadialGradient(x - 5, h - 30, 2, x, h - 18, 21); e.addColorStop(0, '#efe9df'), e.addColorStop(0.45, c), e.addColorStop(1, '#84706a'); g.fillStyle = e, g.beginPath(), g.ellipse(x, h - 17, 18, i % 3 ? 16 : 13, 0, 0, 7), g.fill(); if (i % 3 === 1) for (const s of [-1, 1]) oval(c, x + s * 11, h - 32, 5, 7); for (const s of [-1, 1]) oval('#2a2628', x + s * 6, h - 18, 1.6, 2.2); line('#4a3030', 1.3, [x - 2, h - 13, x, h - 12, x + 2, h - 13]); } });
    cell('flower', 0, (w, h) => { for (let i = 0; i < 7; i++) { const x = 30 + i * 60, [a, b] = ([['#c86a70', '#e2b0a8'], ['#dcb04c', '#ead79a'], ['#e0dccf', '#c8b86a'], ['#8f74a8', '#c9b6d4'], ['#d08a5c', '#e8c8a0'], ['#a84a50', '#d88a80'], ['#7f9ab8', '#c6d4de']] as [string, string][])[i]; for (let j = 0; j < 14; j++) line(j % 2 ? '#4c6a44' : '#6a8a56', 2, [x + (R() - 0.5) * 10, h, x + (R() - 0.5) * 50, 14 + R() * 26]); for (let j = 0; j < 12; j++) { const u = x + (R() - 0.5) * 44, v = 11 + R() * 24, q = 4.5 + R() * 3.5; oval(a, u, v, q, q * 0.9), oval(b, u - 1, v - 1, q * 0.55, q * 0.5), oval(a, u, v, q * 0.24, q * 0.24); } } });
    cell('tube', 0, (w, h) => { for (let x = 2; x < w - 14; ) { const c = pick(['#5c8f62', '#d8d6c6', '#a9748c', '#c98a4e', '#7fa8a4', '#8a6ea0', '#c4b46a']), q = 9 + Math.floor(R() * 9), t = h * (0.62 + R() * 0.36); box(c, x, h - t, q, t, 1.5), box('#e6e2d6', x + 1.5, h - t * 0.72, q - 3, t * 0.34), box(c, x + 3, h - t * 0.6, q - 6, 2), box('rgba(20,20,20,0.25)', x + q - 1.6, h - t, 1.6, t), (x += q + 1.4); } });
    cell('phone', 0, (w, h) => { for (let i = 0; i < 7; i++) { const x = i * 60 + 4; if (i % 3 === 2) { g.strokeStyle = ['#3a3c42', '#c6c2b8'][i % 2], (g.lineWidth = 5), g.beginPath(), g.arc(x + 26, 27, 17, 3.3, 6.1), g.stroke(); for (const e of [0, 34]) box(['#4a4c54', '#b4aea2'][i % 2], x + 4 + e, 22, 11, 24, 5); } else { const q = i % 3 === 1 ? 44 : 24, l = g.createLinearGradient(x, 0, x + q, h); l.addColorStop(0, pick(['#4a7c98', '#a8604a', '#6a5a8c'])), l.addColorStop(1, pick(['#c9b27a', '#a9c0b8', '#c08a90'])); box('#22242a', x + 2, 3, q + 4, h - 5, 4), (g.fillStyle = l), g.fillRect(x + 4, 6, q, h - 11), box('#e0e2de', x + 8, 11, q - 8, 3), box('rgba(230,230,224,0.6)', x + 8, 30, q - 12, 2); } } });
  });
}
