// 영등포·문래·당산·대림: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C = CanvasRenderingContext2D;
const say = (g: C, t: string, x: number, y: number, px: number, fill: string, w = 800, al: CanvasTextAlign = 'center') => {
  g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill;
  g.textAlign = al;
  g.textBaseline = 'middle';
  g.fillText(t, x, y);
};
const fill = (g: C, c: string, x: number, y: number, w: number, h: number) => ((g.fillStyle = c), g.fillRect(x, y, w, h));
export function drawSigns(p: SignPage) {
  // the department store's two great banners: folded paper in cool greys, a coat on a hanger
  p.put('ydp_b1', 232, 330, (g, w, h) => {
    fill(g, '#5d8a96', 0, 0, w, h);
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 9; i++) {
        const x = i * 28 - (j % 2) * 14, y = j * 24;
        g.fillStyle = (i + j) % 3 ? '#2f5663' : '#c9d6d6';
        g.beginPath(), g.moveTo(x, y), g.lineTo(x + 14, y + 8), g.lineTo(x + 14, y + 24), g.lineTo(x, y + 16), g.fill();
      }
    fill(g, '#1f2a30', 0, h - 52, w, 52);
    say(g, '겨울의 결', w / 2, h - 34, 21, '#e9e6de');
    say(g, '신세기 정기전 12.4 - 12.20', w / 2, h - 13, 11, '#b9c2c2', 600);
    say(g, '겨울', w / 2, 112, 76, '#eee9dd', 900);
  });
  p.put('ydp_b2', 210, 330, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#d9d6cf'), q.addColorStop(1, '#a9a6a2');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#4a4744';
    g.lineWidth = 3;
    g.beginPath(), g.arc(w / 2, 52, 11, 3.3, 7), g.stroke();
    g.fillStyle = '#6d5b4c';
    g.beginPath(), g.moveTo(w / 2, 66), g.lineTo(w * 0.8, 96), g.lineTo(w * 0.9, 226), g.lineTo(w * 0.77, 232), g.lineTo(w * 0.75, 258), g.lineTo(w * 0.25, 258), g.lineTo(w * 0.23, 232), g.lineTo(w * 0.1, 226), g.lineTo(w * 0.2, 96), g.fill();
    g.fillStyle = '#57483c';
    g.beginPath(), g.moveTo(w / 2, 66), g.lineTo(w * 0.63, 118), g.lineTo(w / 2, 168), g.lineTo(w * 0.37, 118), g.fill();
    fill(g, '#3b3029', w / 2 - 1, 160, 2, 98);
    say(g, '도래솔', w / 2, h - 40, 26, '#3a3530', 700);
    say(g, '1층 외투 특별전', w / 2, h - 16, 12, '#5a544e', 600);
  });
  p.put('ydp_b3', 200, 336, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#c9ab62'), q.addColorStop(1, '#8a7038');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b2a2c';
    g.beginPath(), g.ellipse(w / 2, 104, 58, 15, 0, 0, 7), g.fill();
    g.beginPath(), g.moveTo(w / 2 - 34, 100), g.quadraticCurveTo(w / 2, 14, w / 2 + 34, 100), g.fill();
    fill(g, '#7a3f34', w / 2 - 34, 88, 68, 9);
    say(g, '새솔', w / 2, 196, 44, '#2b2a2c', 900);
    say(g, '겨울 모자 전', w / 2, 236, 18, '#2b2a2c', 700);
    fill(g, '#2b2a2c', 0, h - 46, w, 46);
    say(g, '신세기백화점 패션관 3층', w / 2, h - 22, 13, '#e2d3a8', 600);
  });
  p.put('ydp_b4', 190, 176, (g, w, h) => {
    fill(g, '#e6ddcf', 0, 0, w, h);
    const C = ['#c46a5a', '#d9a24e', '#7f9f6c', '#5f86a3', '#8d6a94', '#d58f86'];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 60 + (i % 4) * 14, x = w / 2 + Math.cos(a) * r * 1.05, y = h / 2 + Math.sin(a) * r * 0.95, s = 9 + (i % 3) * 5;
      g.fillStyle = C[i % 6];
      for (let j = 0; j < 5; j++) g.beginPath(), g.ellipse(x + Math.cos(j * 1.257 + i) * s * 0.7, y + Math.sin(j * 1.257 + i) * s * 0.7, s * 0.62, s * 0.42, j * 1.257 + i, 0, 7), g.fill();
      g.fillStyle = '#f0e2ad', g.beginPath(), g.arc(x, y, s * 0.32, 0, 7), g.fill();
    }
    fill(g, '#f3ecdf', w / 2 - 50, h / 2 - 25, 100, 50);
    say(g, '들꽃향', w / 2, h / 2 - 6, 25, '#5b4a44', 900);
    say(g, '새봄 화장품전', w / 2, h / 2 + 15, 10, '#7a665e', 700);
  });
  // the supermarket's and the cinema's boards
  p.put('ydp_c1', 150, 180, (g, w, h) => {
    fill(g, '#b98295', 0, 0, w, h);
    for (let i = 0; i < 9; i++) (g.fillStyle = ['#d9b3bd', '#8d5a74', '#e5cfc8'][i % 3]), g.beginPath(), g.ellipse(20 + i * 16, 60 + Math.sin(i * 1.3) * 30, 34, 13, i * 0.4, 0, 7), g.fill();
    say(g, '영등포쇼핑몰', w / 2, 120, 19, '#f2ebe4', 900);
    say(g, '겨울 축제', w / 2, 148, 24, '#f2ebe4', 900);
  });
  p.put('ydp_c2', 150, 180, (g, w, h) => {
    fill(g, '#d0a53e', 0, 0, w, h);
    say(g, '신세기마트', w / 2, 30, 20, '#3b2a18', 900);
    say(g, '장보는 날', w / 2, 66, 28, '#8e3324', 900);
    for (let i = 0; i < 5; i++) (g.fillStyle = ['#a8432f', '#5f8240', '#d9793a', '#7a4b2a', '#e9d9a8'][i]), g.beginPath(), g.arc(26 + i * 25, 122 + (i % 2) * 14, 15, 0, 7), g.fill();
    say(g, '지하 2층 - 1층', w / 2, 166, 12, '#3b2a18', 700);
  });
  p.put('ydp_c3', 128, 180, (g, w, h) => {
    fill(g, '#aebec6', 0, 0, w, h);
    fill(g, '#2f3a46', 14, 40, w - 28, 78);
    g.fillStyle = 'rgba(240,226,190,0.5)';
    g.beginPath(), g.moveTo(w / 2, 40), g.lineTo(w - 22, 116), g.lineTo(22, 116), g.fill();
    say(g, 'LATTE CINEMA', w / 2, 22, 14, '#23303c', 900);
    say(g, '12월 상영', w / 2, 136, 16, '#23303c', 800);
    say(g, '용접공의 노래', w / 2, 158, 13, '#23303c', 700);
  });
  // the mall's hoarding on the plaza
  p.put('ydp_d1', 150, 220, (g, w, h) => {
    fill(g, '#26304a', 0, 0, w, h);
    for (let i = 0; i < 60; i++) fill(g, ['#5d6fa0', '#8a7bb0', '#c6b06a'][i % 3], (i * 53) % w, (i * 37) % 120, 3 + (i % 4) * 2, 3 + (i % 3) * 2);
    say(g, '영등포쇼핑몰', w / 2, 144, 19, '#e4dfd2', 900);
    say(g, '빛의 나무', w / 2, 172, 22, '#d9b768', 900);
    say(g, '11.20 - 1.10  1층 아트리움', w / 2, 200, 10, '#c9cbd4', 600);
  });
  p.put('ydp_d2', 96, 230, (g, w, h) => {
    fill(g, '#9caa58', 0, 0, w, h);
    g.fillStyle = '#e8e3cf';
    g.beginPath(), g.ellipse(w / 2, 96, 26, 34, 0, 0, 7), g.fill();
    fill(g, '#4b5a30', w / 2 - 2, 128, 4, 40);
    say(g, '들꽃향', w / 2, 190, 20, '#2f3a1c', 900);
    say(g, '화장품 새 단장', w / 2, 212, 10, '#2f3a1c', 600);
  });
  // the shutters of 문래동: own paintings, fat letters and shapes sprayed over the slats
  const spray = (id: string, w: number, h: number, ground: string[], word: string, body: string[], rim: string, seed: number) =>
    p.put(id, w, h, (g) => {
      const R = rng(seed);
      fill(g, ground[0], 0, 0, w, h);
      for (let i = 0; i < 26; i++) (g.fillStyle = ground[1 + (i % (ground.length - 1))]), g.beginPath(), g.ellipse(R() * w, R() * h, 14 + R() * 26, 8 + R() * 18, R() * 3, 0, 7), g.fill();
      g.font = `900 ${h * 0.62}px Pretendard, "Noto Sans KR", sans-serif`;
      g.textAlign = 'center', g.textBaseline = 'middle', g.lineJoin = 'round';
      [...word].forEach((ch, i) => {
        const n = word.length, x = (w * (i + 0.5)) / n, y = h * (0.5 + (i % 2 ? 0.05 : -0.05));
        g.save(), g.translate(x, y), g.rotate((R() - 0.5) * 0.3), g.transform(1, 0, -0.18, 1, 0, 0);
        const s = (w / n / (h * 0.62)) * 1.12;
        g.scale(s, 1.12);
        g.strokeStyle = '#211f24', g.lineWidth = 26, g.strokeText(ch, 5, 5);
        g.strokeStyle = rim, g.lineWidth = 19, g.strokeText(ch, 0, 0);
        const q = g.createLinearGradient(0, -h * 0.3, 0, h * 0.3);
        body.forEach((c, j) => q.addColorStop(j / (body.length - 1), c));
        g.fillStyle = q, g.strokeStyle = '#2a262c', g.lineWidth = 4, g.strokeText(ch, 0, 0), g.fillText(ch, 0, 0);
        g.restore();
      });
      // drips, bubbles, a scrawl in the corner
      for (let i = 0; i < 14; i++) fill(g, body[i % body.length], R() * w, h * (0.66 + R() * 0.1), 2, 8 + R() * 22);
      for (let i = 0; i < 9; i++) (g.strokeStyle = rim), (g.lineWidth = 2), g.beginPath(), g.arc(R() * w, R() * h * 0.3, 3 + R() * 6, 0, 7), g.stroke();
      g.strokeStyle = '#e4ddd0', g.lineWidth = 2, g.beginPath();
      for (let i = 0; i < 9; i++) g.lineTo(w - 46 + i * 4.5, h - 12 - (i % 2) * 8);
      g.stroke();
      // the slats show through
      for (let y = 0; y < h; y += 7) fill(g, 'rgba(20,20,24,0.28)', 0, y, w, 1);
    });
  spray('ydp_g1', 220, 176, ['#6f4f86', '#4f8060', '#86609a', '#3f6f56'], '망치', ['#e3bf4a', '#cf9a34'], '#4d8a5c', 3);
  spray('ydp_g2', 220, 176, ['#a34a5c', '#c06a78', '#2c2a30', '#b9b060'], '불꽃', ['#6fb0cc', '#3f7ba6'], '#c98a94', 7);
  spray('ydp_g3', 220, 176, ['#2f6a72', '#24525c', '#3d828a'], '쇠물', ['#6a4470', '#b0603c', '#d8b45a'], '#d9d2c2', 11);
  spray('ydp_g4', 220, 176, ['#c0697a', '#cf8a8e', '#a85468'], '모루', ['#9fd0be', '#4e9c8c'], '#e6e0d2', 19);
  p.put('ydp_let', 150, 72, (g, w, h) => {
    fill(g, '#e0c23c', 0, 0, w, h);
    say(g, '임대', w * 0.29, h * 0.4, 38, '#a83a2c', 900), say(g, '문의', w * 0.73, h * 0.4, 38, '#2c4488', 900);
    say(g, '1층 24평 / 2층 40평', w / 2, h * 0.84, 13, '#33302a', 800);
  });
  p.put('ydp_menu', 400, 26, (g, w, h) => {
    fill(g, '#5a2f28', 0, 0, w, h);
    ['계란말이', '번데기탕', '두부김치', '골뱅이', '라면', '파전', '어묵탕', '과자', '커피', '빙과'].forEach((t, i) => {
      const x = i * 40 + 2;
      fill(g, '#e6dfd0', x, 2, 36, 22), fill(g, ['#c9a24a', '#8a5a3a', '#b0503c', '#c98a4a'][i % 4], x + 2, 9, 32, 13), (g.fillStyle = '#efe6d2'), g.beginPath(), g.ellipse(x + 18, 16, 11, 5, 0, 0, 7), g.fill();
      say(g, t, x + 18, 6, 7, '#3a2a22', 800);
    });
  });
  p.put('ydp_ramen', 72, 160, (g, w, h) => {
    fill(g, '#e6e2d6', 0, 0, w, h), fill(g, '#4c93b4', 0, 0, w, 3), fill(g, '#4c93b4', 0, h - 3, w, 3);
    g.fillStyle = '#3a3634', g.beginPath(), g.ellipse(w / 2, 48, 28, 17, 0, 0, 7), g.fill(), (g.fillStyle = '#d9a03c'), g.beginPath(), g.ellipse(w / 2, 44, 24, 12, 0, 0, 7), g.fill(), (g.fillStyle = '#efe2b4'), g.beginPath(), g.arc(w / 2 + 6, 43, 6, 0, 7), g.fill();
    say(g, '라면', w / 2, 80, 22, '#a83a2c', 900), say(g, '3,000', w / 2, 98, 13, '#a83a2c', 800);
    g.fillStyle = '#3f3430', g.beginPath(), g.moveTo(24, 108), g.lineTo(48, 108), g.lineTo(44, 134), g.lineTo(28, 134), g.fill(), say(g, '냉커피 1,000', w / 2, 147, 10, '#3a2a22', 800);
  });
}
