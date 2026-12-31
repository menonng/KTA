// 공덕·마포·애오개: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];

export function drawSigns(p: SignPage) {
  // the oil company's board of the season: a lane under tall trees, its line in white brush letters
  p.put('g_board', 1024, 280, (g, w, h) => {
    const r = rng(5), sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#5f8f63');
    sky.addColorStop(0.55, '#c7d79a');
    sky.addColorStop(1, '#6d7f45');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const vx = w * 0.62, vy = h * 0.58;
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${40 + r() * 70},${90 + r() * 80},${50 + r() * 40},0.35)`;
      g.beginPath();
      g.arc(r() * w, r() * h * 0.6, 4 + r() * 16, 0, 7);
      g.fill();
    }
    g.fillStyle = '#b98a63';
    g.beginPath();
    g.moveTo(vx - 6, vy);
    g.lineTo(vx + 6, vy);
    g.lineTo(vx + 210, h);
    g.lineTo(vx - 330, h);
    g.fill();
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const q = (i / 8) ** 2, x = vx + s * (26 + q * (s < 0 ? 560 : 340)), t = 3 + q * 26;
        g.fillStyle = i % 2 ? '#5d3d2b' : '#4b3225';
        g.fillRect(x - t / 2, -4, t, vy + 8 + q * 74);
      }
    g.fillStyle = '#f4f1e6';
    g.textBaseline = 'middle';
    g.font = '800 34px "Nanum Pen Script", Pretendard, sans-serif';
    ['먼 길도', '나란히 걸으면', '어느새 집 앞입니다'].forEach((t, i) => g.fillText(t, 34, 62 + i * 50));
    g.font = '600 15px Pretendard, sans-serif';
    g.fillText('공덕 네거리 가을 글판', w - 190, h - 20);
  });
}
