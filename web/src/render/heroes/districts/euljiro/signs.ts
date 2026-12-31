// 을지로·명동·시청: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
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
}
