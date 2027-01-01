// 합정·상수·망원: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type G = CanvasRenderingContext2D;
const FONT = 'Pretendard, "Noto Sans KR", sans-serif';
const t = (g: G, s: string, x: number, y: number, px: number, fill: string, w = 700, al: CanvasTextAlign = 'center') => {
  g.font = `${w} ${px}px ${FONT}`, (g.fillStyle = fill), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(s, x, y);
};
const bg = (g: G, w: number, h: number, c: string) => { g.fillStyle = c, g.fillRect(0, 0, w, h); };
/** Chalk on a dark board. */
const chalk = (p: SignPage, id: string, head: string, rows: [string, string][], foot: string, ink = '#e8e2d2', ground = '#2c2d2b') =>
  p.put(id, 176, 260, (g, w, h) => {
    bg(g, w, h, ground);
    const r = rng(id.length * 7 + head.length);
    g.globalAlpha = 0.07;
    for (let i = 0; i < 60; i++) g.fillStyle = '#fff', g.fillRect(r() * w, r() * h, 10 + r() * 40, 1 + r() * 2);
    g.globalAlpha = 1;
    t(g, head, w / 2, 32, 25, ink, 800);
    g.strokeStyle = ink, g.lineWidth = 1.5, g.beginPath(), g.moveTo(24, 54), g.lineTo(w - 24, 55), g.stroke();
    rows.forEach(([a, b], i) => { t(g, a, 16, 78 + i * 25, 16, ink, 600, 'left'), t(g, b, w - 16, 78 + i * 25, 16, '#e0b878', 600, 'right'); });
    t(g, foot, w / 2, h - 22, 14, '#c9a27e', 600);
  });
/** A poster: blocks of colour, one big line, small print. */
const poster = (p: SignPage, id: string, c: [string, string, string], a: string, b: string, small: string, seed: number) =>
  p.put(id, 150, 212, (g, w, h) => {
    bg(g, w, h, c[0]);
    const r = rng(seed);
    for (let i = 0; i < 7; i++) {
      g.fillStyle = i % 2 ? c[1] : c[2], g.globalAlpha = 0.45 + r() * 0.5, g.beginPath();
      if (r() < 0.5) g.ellipse(r() * w, h * (0.2 + r() * 0.5), 12 + r() * 42, 12 + r() * 42, 0, 0, 7);
      else g.rect(r() * w * 0.8, h * (0.12 + r() * 0.5), 14 + r() * 60, 6 + r() * 60);
      g.fill();
    }
    g.globalAlpha = 1, g.fillStyle = c[0], g.fillRect(0, h * 0.72, w, h * 0.28);
    t(g, a, 12, h * 0.1, 21, c[1], 800, 'left'), t(g, b, 12, h * 0.8, 16, c[1], 700, 'left'), t(g, small, 12, h * 0.91, 10, c[1], 500, 'left');
  });
/** The blue or dark number plates of Seoul's streets. */
const plate = (p: SignPage, id: string, road: string, n: string) =>
  p.put(id, 96, 74, (g, w, h) => {
    g.fillStyle = '#1f3560', g.beginPath(), g.moveTo(0, 16), g.lineTo(w / 2, 0), g.lineTo(w, 16), g.lineTo(w, h), g.lineTo(0, h), g.fill();
    g.strokeStyle = '#cfd4da', g.lineWidth = 1.5, g.stroke(), t(g, road, w / 2, 24, 13, '#e9ecef', 600), t(g, n, w / 2, 51, 31, '#f2f3f4', 800);
  });
/** A shop's lit fascia in the mall: its ground, name and a small line. */
const fascia = (p: SignPage, id: string, ground: string, ink: string, name: string, small: string, mark = '') =>
  p.put(id, 330, 62, (g, w, h) => {
    bg(g, w, h, ground);
    let x = 22;
    if (mark) g.fillStyle = mark, g.beginPath(), g.arc(36, h / 2, 17, 0, 7), g.fill(), (x = 66);
    t(g, name, x, h / 2, 31, ink, 800, 'left');
    g.font = `800 31px ${FONT}`;
    const q = x + g.measureText(name).width + 14;
    if (q < w - 50) t(g, small, q, h / 2 + 6, 14, ink, 500, 'left');
  });

export function drawSigns(p: SignPage) {
  chalk(p, 'hj_cafe', 'late persimmon', [['아메리카노', '4.5'], ['카페라떼', '5.0'], ['단감 라떼', '6.5'], ['드립 커피', '7.0'], ['감말랭이 스콘', '4.8']], '오전 11시에 엽니다');
  chalk(p, 'hj_hair', '마리', [['컷', '25'], ['펌', '90~'], ['염색', '80~'], ['클리닉', '40'], ['두피 케어', '50']], '예약제 · 3층', '#3b2c22', '#a3603c');
  chalk(p, 'hj_lunch', '오늘의 점심', [['버섯 리소토', '15'], ['토마토 파스타', '14'], ['구운 채소', '11'], ['수프와 빵', '9']], '11:30 - 14:30', '#3b2c22', '#a3603c');
  chalk(p, 'hj_info', 'OPEN STUDIO', [['목판화', '토 2시'], ['가죽 소품', '일 1시'], ['드로잉', '수 7시']], '2층으로 올라오세요');
  poster(p, 'hj_p1', ['#c9c2b0', '#2f3a3c', '#a65a3c'], '봄 음악회', '4월 둘째 토요일', '합정쇼핑몰 공연장 오후 7시', 3);
  poster(p, 'hj_p2', ['#2b3440', '#d8cdb4', '#74868c'], '골목 사진전', '당인동의 지붕들', '무료 관람 · 월요일 쉽니다', 8);
  poster(p, 'hj_p3', ['#7d3b33', '#e0cfae', '#b98a4e'], '겨울 연극', '아홉 번째 계단', '평일 8시 주말 3시 7시', 14);
  poster(p, 'hj_p4', ['#a9b6a2', '#2e3b30', '#d9d2bd'], '손으로 쓰는 밤', '편지 쓰기 모임', '매주 목요일 · 책방 안쪽', 21);
  p.put('hj_hours', 120, 150, (g, w) => {
    g.fillStyle = 'rgba(0,0,0,0)', ['Coffee', 'Tea', 'Beverage', '&', 'Brunch', 'Open 11-22'].forEach((s, i) => t(g, s, w - 6, 14 + i * 24, 18, '#e9e7e1', 600, 'right'));
  });
  p.put('hj_cctv', 90, 120, (g, w, h) => { bg(g, w, h, '#cfcdc4'), (g.fillStyle = '#39404a'), g.fillRect(0, 0, w, 42), t(g, 'CCTV', w / 2, 22, 24, '#e9e7e1', 800), t(g, '녹화 중', w / 2, 62, 19, '#39404a', 700), t(g, '설치 목적: 방범', w / 2, 88, 10, '#39404a', 500), t(g, '24시간', w / 2, 104, 11, '#39404a', 500); });
  p.put('hj_cloth', 300, 100, (g, w, h) => { bg(g, w, h, '#cbc9c3'), t(g, '첫 손님 맞이', 96, 32, 26, '#33363d', 800), t(g, '컷 20% · 펌 30%', 96, 62, 15, '#4a4e57', 600), t(g, '이번 달 말까지', 96, 82, 12, '#4a4e57', 500), t(g, '마리', 246, 42, 44, '#2b2e35', 800), t(g, 'MARI HAIR', 246, 78, 14, '#2b2e35', 600); });
  p.put('hj_notice', 110, 74, (g, w, h) => { bg(g, w, h, '#c98f5e'), t(g, '늦은 저녁', w / 2, 20, 15, '#3c271a', 800), t(g, '나무 불에 굽습니다', w / 2, 40, 10, '#3c271a', 600), t(g, '17:00 - 24:00', w / 2, 57, 10, '#3c271a', 600); });
  plate(p, 'hj_n65', '양화로7길', '6-5'), plate(p, 'hj_n34', '토정로', '34'), plate(p, 'hj_n3', '희우정로1길', '3');
  p.put('hj_map', 190, 290, (g, w, h) => {
    bg(g, w, h, '#33383b'), t(g, '층별 안내', w / 2, 24, 22, '#e6e3da', 800);
    const c = ['#8fa39a', '#b39a72', '#8c8fa3', '#a3847c'];
    for (let f = 0; f < 4; f++) {
      const y = 46 + f * 60;
      g.fillStyle = '#42484b', g.fillRect(10, y, w - 20, 54), t(g, ['2F', '1F', 'B1', 'B2'][f], 30, y + 27, 19, c[f], 800);
      const r = rng(f + 5);
      for (let i = 0; i < 9; i++) g.fillStyle = c[(i + f) % 4], g.globalAlpha = 0.55 + r() * 0.4, g.fillRect(52 + (i % 5) * 25, y + 8 + Math.floor(i / 5) * 20, 20, 15);
      g.globalAlpha = 1;
    }
  });
  fascia(p, 'hj_f1', '#29313a', '#e8e4d8', '골목서가', '책과 문구');
  fascia(p, 'hj_f2', '#d3cbba', '#3a322b', 'late persimmon', '커피', '#b0693c');
  fascia(p, 'hj_f3', '#57342c', '#eadcc2', '솥밥열두솥', '한식', '#c9975a');
  fascia(p, 'hj_f4', '#c7cbc8', '#33433d', '올리브올드', '화장품', '#6f8a63');
  fascia(p, 'hj_f5', '#31403a', '#dfe3d8', '반달네일', '2F');
  fascia(p, 'hj_f6', '#c9b79a', '#40291c', '빵가마 아침', '빵', '#8a5a34');
  fascia(p, 'hj_f7', '#24262b', '#d9dbdc', 'Morrow Items', '옷');
  fascia(p, 'hj_f8', '#7c4238', '#efe2cf', '라멘등대', '면', '#dcb27a');
}
