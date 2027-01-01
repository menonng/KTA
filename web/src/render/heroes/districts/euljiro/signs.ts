// 을지로·명동·시청: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1280];
const FONT = 'Pretendard, "Noto Sans KR", sans-serif';

export function drawSigns(p: SignPage) {
  // a bank's sheet of advertising, seven storeys tall: a savings card on a pale ground
  p.put('euljiro_bankAd', 240, 516, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, w, h);
    b.addColorStop(0, '#d9dde0'), b.addColorStop(1, '#b9c4cd');
    g.fillStyle = b;
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#33465c';
    g.font = `700 17px ${FONT}`;
    g.fillText('월급이 쉬어 가는 곳', w / 2, 46);
    g.font = `900 46px ${FONT}`;
    g.fillText('너희은행', w / 2, 92);
    for (const [i, t] of ['첫', '적', '금'].entries()) {
      g.fillStyle = ['#2f3f54', '#7a8599', '#a59cc0'][i];
      g.fillRect(34 + i * 60, 130, 54, 54);
      g.fillStyle = '#eef0f0';
      g.font = `900 38px ${FONT}`;
      g.fillText(t, 61 + i * 60, 158);
    }
    // the cards, one leaning on the other, their shadow under them
    g.fillStyle = 'rgba(60,70,84,0.25)';
    g.beginPath();
    g.ellipse(w / 2, 432, 92, 14, 0, 0, 7);
    g.fill();
    for (const [x, y, r, a, c] of [[92, 330, -0.28, '#4d7f9c', '#2f5674'], [152, 344, 0.2, '#e6e2d6', '#c9bfa6']] as const) {
      g.save();
      g.translate(x, y);
      g.rotate(r);
      const q = g.createLinearGradient(-50, -80, 50, 80);
      q.addColorStop(0, a), q.addColorStop(1, c);
      g.fillStyle = q;
      g.beginPath();
      g.roundRect(-52, -82, 104, 164, 9);
      g.fill();
      g.fillStyle = 'rgba(214,186,110,0.95)';
      g.fillRect(-34, -48, 24, 18);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.font = `800 13px ${FONT}`;
      g.textAlign = 'left';
      g.fillText('YOUR BANK', -34, 58);
      g.textAlign = 'center';
      g.restore();
    }
    g.fillStyle = '#4c5b6e';
    g.font = `600 13px ${FONT}`;
    g.fillText('자세한 내용은 가까운 지점에서', w / 2, 482);
  });
  // the folded screen on the office tower: two advertisements side by side
  p.put('euljiro_led1', 160, 268, (g, w, h) => {
    g.fillStyle = '#e9c93c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f1ece0';
    g.fillRect(16, 14, w - 32, h - 28);
    // a bowl of noodles, seen a little from above
    g.fillStyle = '#7a3a24';
    g.beginPath(), g.ellipse(w / 2, 196, 54, 40, 0, 0, Math.PI), g.fill();
    g.fillStyle = '#c96a2c';
    g.beginPath(), g.ellipse(w / 2, 194, 54, 17, 0, 0, 7), g.fill();
    g.strokeStyle = '#f0d9a0';
    g.lineWidth = 3;
    for (let i = 0; i < 9; i++) g.beginPath(), g.ellipse(w / 2 - 22 + i * 5, 192 + (i % 3) * 2, 16, 6, i, 0, 4), g.stroke();
    g.fillStyle = '#5c8a3a';
    for (let i = 0; i < 7; i++) g.fillRect(w / 2 - 20 + i * 7, 184 + ((i * 5) % 11), 6, 3);
    g.fillStyle = '#3c2c24';
    g.textAlign = 'center';
    g.font = `900 30px ${FONT}`;
    g.fillText('오늘 점심', w / 2, 58);
    g.fillText('뜨끈하게', w / 2, 94);
    g.font = `700 15px ${FONT}`;
    g.fillText('을지로 국수골목', w / 2, 122);
  });
  p.put('euljiro_led2', 160, 268, (g, w, h) => {
    g.fillStyle = '#c4532e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2ead8';
    g.fillRect(16, 14, w - 32, h - 28);
    g.textAlign = 'center';
    g.fillStyle = '#b1452a';
    g.font = `900 44px ${FONT}`;
    for (const [i, t] of ['전국', '일자리', '한마당'].entries()) g.fillText(t, w / 2, 74 + i * 52);
    g.fillStyle = '#4a4038';
    g.font = `700 16px ${FONT}`;
    g.fillText('이력서 사진 무료', w / 2, 224);
  });
  // the theatre's banner: a spring play
  p.put('euljiro_play', 74, 306, (g, w, h) => {
    g.fillStyle = '#26282b', g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8bb3a', g.fillRect(17, 10, w - 34, h - 74);
    g.beginPath(), g.ellipse(w / 2, h - 66, (w - 34) / 2, 14, 0, 0, 7), g.fill();
    g.textAlign = 'center', g.textBaseline = 'middle';
    g.fillStyle = '#2c2d2a', g.font = `900 25px ${FONT}`;
    g.fillText('봄밤의 꿈', w / 2, 74, w - 14);
    g.font = `700 9px ${FONT}`;
    for (const [i, t] of ['꽃과 도깨비', '그리고 여섯 사람', '명동연희극장'].entries()) g.fillText(t, w / 2, 120 + i * 15);
    g.fillStyle = '#c8bb3a', g.beginPath(), g.arc(w / 2, h - 30, 5, 0, 7), g.fill();
  });
  // soft toys drawn for these streets alone: a round body, ears of some kind, two dots and a smile
  const pal = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, ear: 0 | 1 | 2, tilt = 0) => {
    g.save(), g.translate(x, y), g.rotate(tilt), g.fillStyle = c, g.strokeStyle = 'rgba(84,66,70,0.75)', g.lineWidth = Math.max(1, r * 0.055);
    const e = (px: number, py: number, a: number, b: number, t = 0) => (g.beginPath(), g.ellipse(px * r, py * r, a * r, b * r, t, 0, 7), g.fill(), g.stroke());
    e(0, 1.55, 0.72, 0.86);
    for (const s of [-1, 1]) {
      if (ear === 0) e(s * 0.72, -0.72, 0.3, 0.3);
      else if (ear === 1) e(s * 0.4, -1.35, 0.2, 0.66, s * 0.14);
      else e(s * 0.95, 0.05, 0.24, 0.6, s * 0.25);
      e(s * 0.8, 1.35, 0.22, 0.46, s * -0.7), e(s * 0.38, 2.35, 0.3, 0.2);
    }
    e(0, 0, 1, 0.9);
    g.fillStyle = '#473b40';
    for (const s of [-1, 1]) g.beginPath(), g.arc(s * r * 0.34, -r * 0.02, r * 0.085, 0, 7), g.fill();
    g.beginPath(), g.arc(0, r * 0.18, r * 0.2, 0.3, 2.84), g.stroke();
    g.fillStyle = 'rgba(206,120,122,0.6)';
    for (const s of [-1, 1]) g.beginPath(), g.arc(s * r * 0.62, r * 0.24, r * 0.13, 0, 7), g.fill();
    g.restore();
  };
  const ground = (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, a), q.addColorStop(1, b), (g.fillStyle = q), g.fillRect(0, 0, w, h);
  };
  for (const [id, c, ear, b] of [['pal1', '#d9c7ae', 0, '#b98c96'], ['pal2', '#a9b9c4', 1, '#b4848f'], ['pal3', '#cdb173', 2, '#bd9298']] as const)
    p.put('euljiro_' + id, 120, 168, (g, w, h) => {
      ground(g, w, h, '#c6a0a6', b);
      g.fillStyle = 'rgba(236,222,220,0.5)';
      for (let i = 0; i < 12; i++) g.beginPath(), g.arc((i * 53) % w, (i * 37) % (h * 0.6), 2 + (i % 3), 0, 7), g.fill();
      pal(g, w / 2, 74, 29, c, ear, ear === 1 ? 0.08 : -0.05);
      g.fillStyle = 'rgba(58,34,46,0.3)', g.fillRect(0, 0, w, h);
    });
  p.put('euljiro_palbig', 260, 190, (g, w, h) => {
    ground(g, w, h, '#bd97a4', '#9a86a6');
    g.fillStyle = '#8d8f5c', g.beginPath(), g.ellipse(w / 2, h + 26, w * 0.62, 66, 0, 0, 7), g.fill();
    g.textAlign = 'center', g.fillStyle = '#dcd18a', g.strokeStyle = '#6b5a4c', g.lineWidth = 5, g.font = `900 34px ${FONT}`;
    g.strokeText('보들보들 소풍', w / 2, 46), g.fillText('보들보들 소풍', w / 2, 46);
    const row: [string, 0 | 1 | 2][] = [['#a9b9c4', 1], ['#d9c7ae', 0], ['#e0dcd2', 2], ['#cdb173', 2], ['#b58a86', 1], ['#a3b08a', 0]];
    row.forEach(([c, e], i) => pal(g, 40 + i * 36, 104 + (i % 2) * 12, 17, c, e, (i - 2.5) * 0.04));
    g.fillStyle = 'rgba(58,34,46,0.3)', g.fillRect(0, 0, w, h);
  });
  p.put('euljiro_screen', 330, 160, (g, w, h) => {
    ground(g, w, h, '#d5d6d4', '#c9ccca');
    pal(g, 122, 66, 26, '#dedbd2', 0, -0.1), pal(g, 214, 52, 30, '#cfae86', 0, 0.06);
    g.textAlign = 'center', g.fillStyle = '#5a4a48', g.font = `900 22px ${FONT}`;
    g.fillText('오늘도 보들보들', w / 2, 148);
  });
  p.put('euljiro_soft', 330, 110, (g, w, h) => {
    ground(g, w, h, '#b9b1ac', '#a99f9b');
    g.fillStyle = '#c7a99e';
    for (let i = 0; i < 26; i++) g.beginPath(), g.ellipse(w - 24 - ((i * 47) % 70), 14 + ((i * 29) % 84), 13, 9, i, 0, 7), (g.fillStyle = ['#c3a498', '#a98b7f', '#d0c2b8'][i % 3]), g.fill();
    g.textAlign = 'left', g.fillStyle = '#7d726e', g.font = `800 20px ${FONT}`;
    g.fillText('겨울을 덮는 온기', 26, 44), (g.font = `600 11px ${FONT}`), g.fillText('명동 3층 이불 전시장', 27, 66);
  });
  // the round screen at 을지로's crossing: hills at dusk, a path of lamps, the bank's name
  p.put('euljiro_dunaAd', 360, 380, (g, w, h) => {
    const b = g.createLinearGradient(0, 0, 0, h); b.addColorStop(0, '#c9b6d2'), b.addColorStop(0.55, '#e6c8bb'), b.addColorStop(1, '#7c8f9c'), (g.fillStyle = b), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${96 - i * 16},${120 - i * 18},${136 - i * 16},0.75)`, g.beginPath(), g.moveTo(0, h); for (let x = 0; x <= w; x += 12) g.lineTo(x, h * (0.5 + i * 0.11) + Math.sin(x * 0.018 * (1 + i * 0.3) + i * 2) * 22); g.lineTo(w, h), g.fill(); }
    for (let i = 0; i < 9; i++) { const t = i / 9, x = w * (0.2 + 0.5 * t + 0.1 * Math.sin(t * 7)), y = h * (0.95 - 0.38 * t); g.fillStyle = 'rgba(250,232,180,0.9)', g.beginPath(), g.arc(x, y, 7 - 5 * t, 0, 7), g.fill(); }
    g.textAlign = 'left', g.textBaseline = 'middle', (g.fillStyle = '#33424c'), (g.font = `900 46px ${FONT}`), g.fillText('내일을', 26, 60), g.fillText('모읍니다', 26, 112), (g.font = `700 22px ${FONT}`), g.fillText('두나은행', 28, 156);
  });
}
