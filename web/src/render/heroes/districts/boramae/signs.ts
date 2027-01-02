// 보라매·대방동: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 512];
type C = CanvasRenderingContext2D;
const F = 'Pretendard, "Noto Sans KR", sans-serif';
const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => { (g.font = `${w} ${px}px ${F}`), (g.fillStyle = fill), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(t, x, y); };
const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // 살림: the way boards hung under the bridges, and the list of floors on the corner post
  p.put('boramae_way', 300, 84, (g, w, h) => { fill(g, '#8f9430', 0, 0, w, h), say(g, '← 배움터 · 아이돌봄   살림터 →', w / 2, 30, 17, '#efeeda'), say(g, 'Learning · Childcare      Workshops', w / 2, 58, 12, '#dfe0b8', 600); });
  p.put('boramae_list', 120, 250, (g, w, h) => {
    fill(g, '#3a3c40', 0, 0, w, h);
    [['옥상', '하늘마당 · 텃밭', '#6f7a3c'], ['3', '여럿이 쓰는 일터', '#4c6a80'], ['2', '배움방 · 책계단', '#a06a4a'], ['1', '가게 · 전시방', '#8a4c5c'], ['B2', '대방역 가는 길', '#4a5560']].forEach(([a, b, c], i) => { fill(g, c, 8, 8 + i * 48, w - 16, 42), say(g, a, 26, 29 + i * 48, 15, '#f0ece2'), say(g, b, 48, 29 + i * 48, 9.5, '#e8e4da', 600, 'left'); });
  });
}
