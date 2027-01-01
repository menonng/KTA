// 공덕·마포·애오개: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1536];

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
  // the garden hotel's banners: a set table seen from above, and an evening of candles
  p.put('g_banner', 512, 190, (g, w, h) => {
    const r = rng(19);
    g.fillStyle = '#d8d5cc';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6f5a48';
    g.fillRect(w * 0.42, 0, w * 0.58, h);
    for (let i = 0; i < 15; i++) {
      const x = w * 0.46 + (i % 5) * 58 + r() * 14, y = 34 + Math.floor(i / 5) * 62 + r() * 10, q = 20 + r() * 9;
      g.fillStyle = '#ece8de';
      g.beginPath();
      g.arc(x, y, q, 0, 7);
      g.fill();
      for (let j = 0; j < 9; j++) {
        g.fillStyle = ['#a8513a', '#6d8648', '#d3a04c', '#8a3f34', '#c9b27a'][Math.floor(r() * 5)];
        g.beginPath();
        g.arc(x + (r() - 0.5) * q, y + (r() - 0.5) * q, 3 + r() * 5, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = '#4a4038';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 38px Pretendard, sans-serif';
    g.fillText('솔뜰 밥상', w * 0.21, h * 0.46);
    g.font = '500 17px Pretendard, sans-serif';
    g.fillText('2층 뷔페 · 점심과 저녁', w * 0.21, h * 0.7);
  });
  p.put('g_banner2', 480, 190, (g, w, h) => {
    const r = rng(23), q = g.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#3c4a44');
    q.addColorStop(1, '#8d7a5c');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = `rgba(240,206,140,${0.12 + r() * 0.3})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 3 + r() * 13, 0, 7);
      g.fill();
    }
    g.fillStyle = '#f1e8d4';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 34px Pretendard, sans-serif';
    g.fillText('연회 · 작은 결혼식', w / 2, h * 0.45);
    g.font = '500 17px Pretendard, sans-serif';
    g.fillText('솔뜰 호텔 3층 소나무홀', w / 2, h * 0.7);
  });
  // what the bank by 도화길 has stuck on its windows: a river town drawn in thin grey lines, and the same in gold
  for (const [id, gold] of [['g_film', false], ['g_film_gold', true]] as const)
    p.put(id, 500, 230, (g, w, h) => {
      const r = rng(gold ? 41 : 37), q = g.createLinearGradient(0, 0, 0, h);
      q.addColorStop(0, gold ? '#a88a4c' : '#c9cbca'), q.addColorStop(0.72, gold ? '#bfa468' : '#d3d3cf'), q.addColorStop(1, gold ? '#846a3c' : '#b6b8b6');
      g.fillStyle = q, g.fillRect(0, 0, w, h);
      // hills, houses, towers, a bridge over water
      g.fillStyle = gold ? 'rgba(128,92,30,0.35)' : 'rgba(150,156,158,0.4)', g.beginPath(), g.moveTo(0, h * 0.7);
      for (let x = 0; x <= w; x += 10) g.lineTo(x, h * (0.6 - 0.12 * Math.sin(x / 70) - 0.05 * Math.sin(x / 23)));
      g.lineTo(w, h), g.lineTo(0, h), g.fill();
      for (let i = 0; i < 46; i++) {
        const x = r() * w, a = 8 + r() * 18, b = 14 + r() * r() * 92, c = r() * 46;
        g.fillStyle = gold ? `rgba(${104 + c},${74 + c * 0.8},36,0.55)` : `rgba(${120 + c},${125 + c},${128 + c},0.6)`, g.fillRect(x, h * 0.8 - b, a, b);
        g.fillStyle = gold ? 'rgba(246,222,150,0.6)' : 'rgba(226,228,226,0.7)';
        for (let y = h * 0.8 - b + 4; y < h * 0.8 - 5; y += 7) for (let e = 2; e < a - 3; e += 5) if (r() < 0.6) g.fillRect(x + e, y, 2, 3);
      }
      g.strokeStyle = gold ? 'rgba(92,66,22,0.7)' : 'rgba(96,102,106,0.7)', g.lineWidth = 1.6;
      g.beginPath(), g.moveTo(w * 0.5, h * 0.84), g.lineTo(w, h * 0.78), g.stroke();
      for (let i = 0; i < 9; i++) g.beginPath(), g.moveTo(w * 0.78, h * 0.34), g.lineTo(w * (0.56 + i * 0.05), h * (0.835 - i * 0.006)), g.stroke();
      g.fillStyle = gold ? '#4a3713' : '#585e62', g.textBaseline = 'middle', g.font = '700 21px Pretendard, sans-serif';
      g.fillText(gold ? '오늘도 너희 곁에' : '강가 마을의 오래된 은행', 24, 34);
      g.font = '500 11px Pretendard, sans-serif', g.fillText(gold ? '예금 · 대출 · 환전 · 전세 상담' : '상담은 두 번째 창구입니다', 24, 58);
    });
  // the arts centre's banners and the long one over its doors: shapes of our own, no piece that was played there
  const art = (id: string, w0: number, h0: number, c: [string, string, string], a: string, b: string, seed: number) =>
    p.put(id, w0, h0, (q, w, h) => {
      const r = rng(seed);
      q.fillStyle = c[0], q.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) q.fillStyle = i % 3 ? c[1] : c[2], q.globalAlpha = 0.25 + r() * 0.55, q.beginPath(), q.arc(w * (0.45 + r() * 0.6), r() * h, h * (0.06 + r() * 0.3), r() * 6, r() * 6 + 3.1), q.fill();
      q.globalAlpha = 1, q.fillStyle = c[2], q.textBaseline = 'middle', q.font = `800 ${Math.round(h * 0.34)}px Pretendard, sans-serif`, q.fillText(a, h * 0.22, h * 0.4), q.font = `600 ${Math.round(h * 0.14)}px Pretendard, sans-serif`, q.fillText(b, h * 0.24, h * 0.74);
    });
  art('g_artbig', 560, 104, ['#e3dccb', '#4d8a66', '#2e4a63'], '저녁 일곱 시의 강', '마포아트센터 가을 무대', 61);
  art('g_art1', 420, 60, ['#54407a', '#b98a4a', '#eee6d8'], '마루 위의 음악', '목요일 낮 한 시', 62);
  art('g_art2', 420, 60, ['#b9b4a6', '#8c4a3e', '#2b3440'], '이웃 연극제', '주민 극단 여섯 팀', 63);
  // what is pasted on the board of a shop being fitted out
  p.put('g_notice', 180, 100, (q, w, h) => { q.fillStyle = '#d9dcda', q.fillRect(0, 0, w, h), (q.fillStyle = '#4d7c8c'), q.fillRect(14, 16, 54, 42), (q.fillStyle = '#35505c'), (q.textBaseline = 'middle'), (q.font = '700 17px Pretendard, sans-serif'), q.fillText('내부 공사 중', 78, 28), (q.font = '500 10px Pretendard, sans-serif'), q.fillText('불편을 드려 죄송합니다', 78, 50), q.fillText('문의는 관리실로 부탁드립니다', 14, 80); });
}
