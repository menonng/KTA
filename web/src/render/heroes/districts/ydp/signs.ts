// 영등포·문래·당산·대림: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1536];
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
    fill(g, '#bda24a', 0, 0, w, h);
    say(g, '임대', w * 0.29, h * 0.4, 38, '#a83a2c', 900), say(g, '문의', w * 0.73, h * 0.4, 38, '#2c4488', 900);
    say(g, '1층 24평 / 2층 40평', w / 2, h * 0.84, 13, '#33302a', 800);
  });
  // dishes as seen from above, for the corner shop's cards: a plate or a bowl, what lies in it strewn by its colours
  const dish = (g: C, x: number, y: number, r: number, c: string[], bowl: string, seed: number) => {
    const R = rng(seed);
    fill(g, ['#8a6a4a', '#6f5a48', '#a08a6c'][seed % 3], x - r * 1.5, y - r * 1.2, r * 3, r * 2.4);
    (g.fillStyle = bowl), g.beginPath(), g.ellipse(x, y, r * 1.25, r, 0, 0, 7), g.fill(), (g.fillStyle = c[0]), g.beginPath(), g.ellipse(x, y, r * 1.02, r * 0.78, 0, 0, 7), g.fill();
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = Math.sqrt(R()) * 0.9; (g.fillStyle = c[1 + (i % (c.length - 1))]), g.beginPath(), g.ellipse(x + Math.cos(a) * q * r * 0.95, y + Math.sin(a) * q * r * 0.7, r * (0.1 + R() * 0.16), r * (0.06 + R() * 0.08), a * 2, 0, 7), g.fill(); }
  };
  p.put('ydp_menu', 760, 52, (g, w, h) => {
    fill(g, '#4f2b25', 0, 0, w, h);
    const D: [string, string[], string][] = [['계란말이', ['#d2ac4c', '#e2c674', '#8aa05a'], '#dad6ca'], ['번데기탕', ['#5f4430', '#8a6444', '#a8562e'], '#3a3634'], ['두부김치', ['#a8452e', '#dcd4c0', '#c26a3c'], '#dad6ca'], ['골뱅이', ['#b0442e', '#8f9a5c', '#d8c8a8'], '#dad6ca'], ['라면', ['#b8662c', '#dcbc6a', '#7f9452'], '#3a3634'], ['파전', ['#c0924a', '#7f9452', '#d2ac5e'], '#dad6ca'], ['어묵탕', ['#b89a6a', '#d6bf94', '#8c6a40'], '#4a5a62'], ['먹태', ['#c8a468', '#e0cc9c', '#a87c40'], '#dad6ca'], ['냉커피', ['#4a3024', '#6a4632', '#c8c4ba'], '#aebcc0'], ['팥빙수', ['#d8d4cc', '#5a2e28', '#b8a888'], '#9ab0b8']];
    D.forEach(([t, c, b], i) => { const x = i * 76 + 3; fill(g, '#d9d3c4', x, 3, 70, 46), dish(g, x + 35, 31, 13, c, b, i + 3), fill(g, '#d9d3c4', x, 3, 70, 13), say(g, t, x + 4, 10, 11, '#3a2a22', 800, 'left'), say(g, `${5 + ((i * 3) % 9)},000`, x + 67, 10, 8, '#97392c', 700, 'right'); });
  });
  p.put('ydp_snack', 300, 76, (g, w, h) => {
    fill(g, '#d8d6cc', 0, 0, w, h), fill(g, '#a8452e', 0, 0, w, 3);
    const D: [string, string[], string][] = [['샌드위치', ['#c89a5a', '#8ca058', '#dcc89c'], '#c8ccc8'], ['팥빙수', ['#5a3038', '#d8d4cc', '#8a4a50'], '#b0c0c6'], ['냉커피', ['#4a3024', '#7a5a42', '#c8c4ba'], '#b0c0c6'], ['과일차', ['#b8502e', '#d89a4a', '#a8452e'], '#b0c0c6'], ['어묵', ['#c8a468', '#a87c40', '#e0cc9c'], '#d8d0b8']];
    D.forEach(([t, c, b], i) => { const x = i * 59 + 4; dish(g, x + 28, 40, 16, c, b, i + 30), fill(g, '#d8d6cc', x - 1, 3, 58, 17), fill(g, '#d8d6cc', x - 1, 60, 58, 14), say(g, t, x + 28, 12, 12, '#33302c', 900), say(g, `${2 + i},500`, x + 28, 68, 10, '#97392c', 800); });
  });
  // the coffee machine's front: a lit case with rows of cups
  p.put('ydp_vend', 120, 190, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#d4cfa2'), q.addColorStop(1, '#bdb98e'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    say(g, '커피와 차', w / 2, 16, 15, '#4a3a2c', 900), say(g, '따뜻한 한 잔', w / 2, 31, 8, '#6a5a48', 700);
    for (let j = 0; j < 4; j++) { const y = 42 + j * 36; for (let i = 0; i < 5; i++) { const x = 8 + i * 22; fill(g, '#ecebe2', x, y, 17, 22), fill(g, ['#6b4630', '#8c6a46', '#a8804c', '#5f7a4c', '#97452f'][(i + j * 2) % 5], x + 2, y + 8, 13, 12), fill(g, '#2f3134', x + 4, y + 25, 9, 4), fill(g, j === 2 && i > 2 ? '#a8392c' : '#4f9a6c', x + 7, y + 26, 3, 2); } fill(g, '#8d8a6c', 0, y + 31, w, 2); }
  });
  p.put('ydp_board', 170, 104, (g, w, h) => {
    fill(g, '#e0dccf', 0, 0, w, h), fill(g, '#8fa8b0', 4, 4, 70, 40), fill(g, '#6a7a70', 4, 30, 70, 14), fill(g, '#b8b2a4', 14, 16, 46, 22), fill(g, '#5d7f92', 14, 14, 46, 5);
    say(g, '골목 노포', 120, 15, 15, '#97392c', 900), say(g, '새별상회', 120, 34, 17, '#2f5878', 900);
    for (let i = 0; i < 6; i++) dish(g, 20 + (i % 3) * 56 + 8, 60 + Math.floor(i / 3) * 27, 11, [['#d2ac4c', '#e2c674', '#8aa05a'], ['#b8662c', '#dcbc6a', '#7f9452'], ['#a8452e', '#dcd4c0', '#c26a3c']][i % 3], '#dad6ca', i + 50);
  });
  // flowers painted along the foot of the brick by the shop's door (own drawing): leaves, stalks, heads
  p.put('ydp_flower', 256, 150, (g, w, h) => {
    const R = rng(23);
    for (let i = 0; i < 150; i++) { const x = R() * w, y = h - R() ** 1.5 * h * (0.45 + 0.35 * Math.abs(x / w - 0.5) * 2); (g.fillStyle = ['#4d6a3c', '#63804a', '#3c5836', '#7a9258'][i % 4]), g.beginPath(), g.ellipse(x, y, 4 + R() * 6, 2 + R() * 2.4, R() * 3.1, 0, 7), g.fill(); }
    for (let i = 0; i < 46; i++) { const x = R() * w, y = h * 0.95 - R() * h * (0.35 + 0.55 * Math.abs(x / w - 0.5) * 2), s = 3.4 + R() * 3.6, c = ['#b85a72', '#c98496', '#b8708e', '#d2a8a8', '#a84a5c'][i % 5]; (g.strokeStyle = '#4d6a3c'), (g.lineWidth = 1.2), g.beginPath(), g.moveTo(x, y), g.lineTo(x + R() * 6 - 3, h), g.stroke(); for (let j = 0; j < 5; j++) (g.fillStyle = c), g.beginPath(), g.ellipse(x + Math.cos(j * 1.257) * s * 0.7, y + Math.sin(j * 1.257) * s * 0.7, s * 0.66, s * 0.42, j * 1.257, 0, 7), g.fill(); (g.fillStyle = '#d2b258'), g.beginPath(), g.arc(x, y, s * 0.3, 0, 7), g.fill(); }
  });
  p.put('ydp_ramen', 108, 240, (g) => {
    const w = 72, h = 160; g.scale(1.5, 1.5);
    fill(g, '#e6e2d6', 0, 0, w, h), fill(g, '#4c93b4', 0, 0, w, 3), fill(g, '#4c93b4', 0, h - 3, w, 3);
    g.fillStyle = '#3a3634', g.beginPath(), g.ellipse(w / 2, 48, 28, 17, 0, 0, 7), g.fill(), (g.fillStyle = '#d9a03c'), g.beginPath(), g.ellipse(w / 2, 44, 24, 12, 0, 0, 7), g.fill(), (g.fillStyle = '#efe2b4'), g.beginPath(), g.arc(w / 2 + 6, 43, 6, 0, 7), g.fill();
    say(g, '라면', w / 2, 80, 22, '#a83a2c', 900), say(g, '3,000', w / 2, 98, 13, '#a83a2c', 800);
    g.fillStyle = '#3f3430', g.beginPath(), g.moveTo(24, 108), g.lineTo(48, 108), g.lineTo(44, 134), g.lineTo(28, 134), g.fill(), say(g, '냉커피 1,000', w / 2, 147, 10, '#3a2a22', 800);
  });
  // what hangs on workshop walls: a board of tools with their outlines, the steel dealer's calendar
  p.put('ydp_tools', 176, 112, (g, w, h) => {
    fill(g, '#7d776a', 0, 0, w, h), fill(g, '#5d584e', 0, 0, w, 3), fill(g, '#5d584e', 0, h - 3, w, 3);
    g.fillStyle = '#5f5a50';
    for (let y = 9; y < h; y += 9) for (let x = 7; x < w; x += 9) g.fillRect(x, y, 1.5, 1.5);
    const C = ['#26282c', '#8b3d30', '#3c5a7a', '#a9acae', '#b08a3c'];
    for (let i = 0; i < 9; i++) { const x = 12 + i * 18, l = 26 + ((i * 7) % 18); fill(g, '#a4a7a9', x, 12, 5, l), fill(g, C[i % 5], x - 1, 12 + l * 0.5, 7, l * 0.55), (g.strokeStyle = '#a4a7a9'), (g.lineWidth = 3), g.beginPath(), g.arc(x + 2.5, 12, 4, 0.6, 5.6), g.stroke(); }
    for (let i = 0; i < 7; i++) { const x = 20 + i * 23; if (i % 3) fill(g, '#6b4a30', x, 70, 4, 32), fill(g, '#8d9092', x - 7, 64, 18, 8); else (g.strokeStyle = C[(i + 1) % 5]), (g.lineWidth = 4), g.beginPath(), g.arc(x, 84, 11, 0, 7), g.stroke(); }
  });
  p.put('ydp_notice', 76, 100, (g, w, h) => {
    fill(g, '#d2cdbd', 0, 0, w, h), fill(g, '#4e5a54', 4, 4, w - 8, 52), fill(g, '#b88a4a', 12, 30, 30, 4), (g.fillStyle = '#c9bfa6'), g.beginPath(), g.arc(52, 24, 12, 0, 7), g.fill();
    say(g, '문래 공방', w / 2, 68, 13, '#33322e', 900), say(g, '수강생 모집', w / 2, 84, 11, '#8e4032', 800);
  });
  p.put('ydp_cal', 72, 104, (g, w, h) => {
    fill(g, '#dcd8cb', 0, 0, w, h), fill(g, '#55708a', 0, 0, w, 34), fill(g, '#8fa2a8', 4, 16, w - 8, 15);
    say(g, '한모루철강', w / 2, 9, 9, '#eae6da', 900), say(g, '3', 12, 44, 15, '#a03c30', 900), say(g, '2026', 52, 45, 8, '#4a463e', 700);
    for (let i = 0; i < 35; i++) say(g, String(i % 31 + 1), 8 + (i % 7) * 9.3, 58 + Math.floor(i / 7) * 9.6, 6, i % 7 ? '#3c3a36' : '#a03c30', 700);
  });
  // the bank's own: a wide picture for the screens in its halls, a poster for its panes
  p.put('ydp_bk1', 240, 128, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#284a78'), q.addColorStop(1, '#5d8fae'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(226,232,232,0.16)';
    for (let i = 0; i < 6; i++) g.beginPath(), g.arc(w * 0.82, h * 0.62, 22 + i * 15, 0, 7), g.fill();
    for (let i = 0; i < 5; i++) fill(g, ['#c9a75c', '#d8c08a', '#b98f48', '#d8c08a', '#c9a75c'][i], 158 + i * 13, 96 - i * 11, 10, 20 + i * 11);
    say(g, '함께 쇠를 두드린 50년', 14, 38, 17, '#eceae2', 900, 'left'), say(g, '문래 소공인 시설자금', 14, 64, 14, '#e2d3a8', 800, 'left'), say(g, '너희은행 문래동지점', 14, 108, 11, '#cfdbe2', 700, 'left');
  });
  p.put('ydp_bk2', 110, 156, (g, w, h) => {
    fill(g, '#dfe1dc', 0, 0, w, h), fill(g, '#2c5080', 0, 0, w, 42), say(g, '너희은행', w / 2, 22, 17, '#eceae2', 900);
    say(g, '소상공인', w / 2, 62, 19, '#2b2e34', 900), say(g, '새봄 적금', w / 2, 84, 19, '#a2503a', 900);
    g.fillStyle = '#6f9a74', g.beginPath(), g.ellipse(w * 0.4, 112, 7, 15, -0.7, 0, 7), g.fill(), g.beginPath(), g.ellipse(w * 0.6, 108, 7, 15, 0.7, 0, 7), g.fill(), fill(g, '#55774f', w / 2 - 1.5, 112, 3, 18), fill(g, '#b98f48', w / 2 - 16, 128, 32, 7);
    say(g, '창구에서 안내해 드립니다', w / 2, 147, 8, '#4a4d52', 600);
  });
  // the mart's tall picture of a wood in the morning
  p.put('y_forest', 240, 296, (g, w, h) => {
    const r = rng(71), q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#9fb8a0'), q.addColorStop(0.5, '#cfd8b4'), q.addColorStop(1, '#3d5a3c'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const d = i / 46, x = r() * w, t = 2 + d * 13; g.fillStyle = `rgba(${Math.round(104 - 76 * d)},${Math.round(122 - 74 * d)},${Math.round(100 - 68 * d)},${0.35 + 0.6 * d})`, g.fillRect(x, 0, t, h * (0.62 + 0.3 * d)); }
    for (let i = 0; i < 400; i++) g.fillStyle = `rgba(${40 + r() * 70},${80 + r() * 80},${40 + r() * 40},0.4)`, g.beginPath(), g.arc(r() * w, h * (0.68 + r() * 0.32), 2 + r() * 8, 0, 7), g.fill();
    g.fillStyle = '#f2f1e4', g.textAlign = 'center', g.textBaseline = 'middle', g.font = '700 21px Pretendard, sans-serif', g.fillText('도심 속 숲', w / 2, h * 0.3), g.font = '500 12px Pretendard, sans-serif', g.fillText('1층 쉼터가 열려 있습니다', w / 2, h * 0.38);
  });
  // the clock tower's picture of the season: coats
  p.put('y_coat', 210, 292, (g, w, h) => {
    g.fillStyle = '#5c2029', g.fillRect(0, 0, w, h);
    const r = rng(83);
    for (let i = 0; i < 3; i++) { const x = w * (0.24 + i * 0.27), c = ['#c9b79c', '#39424e', '#8a4a3a'][i]; g.fillStyle = c, g.beginPath(), g.moveTo(x - 22, h * 0.36), g.lineTo(x + 22, h * 0.36), g.lineTo(x + 34, h * 0.8), g.lineTo(x - 34, h * 0.8), g.fill(), (g.fillStyle = 'rgba(0,0,0,0.25)'), g.fillRect(x - 1, h * 0.38, 2, h * 0.42); for (let j = 0; j < 4; j++) g.fillStyle = '#e6dcc8', g.beginPath(), g.arc(x + 6, h * (0.46 + j * 0.08), 2.4, 0, 7), g.fill(); g.strokeStyle = '#d8d0c0', (g.lineWidth = 2), g.beginPath(), g.moveTo(x - 20, h * 0.35), g.lineTo(x, h * 0.3), g.lineTo(x + 20, h * 0.35), g.stroke(); }
    void r, (g.fillStyle = '#eee4d4'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = '800 26px Pretendard, sans-serif'), g.fillText('겨울 외투', w / 2, h * 0.14), (g.font = '500 13px Pretendard, sans-serif'), g.fillText('2층 의류매장 · 이달 말까지', w / 2, h * 0.9);
  });
}
