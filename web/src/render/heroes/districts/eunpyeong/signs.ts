// 은평(불광·연신내·응암)·상암·수색: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters),
// and of what is cut out of leaves and paper: grass, a twig, rows of books.
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1400];
type G = CanvasRenderingContext2D;
const say = (g: G, t: string, x: number, y: number, px: number, fill: string, al: CanvasTextAlign = 'left', w = 800) => {
  g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill, g.textAlign = al, g.textBaseline = 'middle';
  g.fillText(t, x, y);
};

export function drawSigns(p: SignPage) {
  // blades of a lawn left to grow, a metre of it
  p.put('eunpyeong_grass', 256, 72, (g, w, h) => {
    const r = rng(11);
    for (let i = 0; i < 620; i++) {
      const x = r() * w, l = h * (0.35 + 0.6 * r()) * (0.75 + 0.25 * Math.sin(x * 0.09)), b = (r() - 0.5) * 26, t = r();
      g.strokeStyle = t < 0.12 ? `rgb(${104 + r() * 26},${98 + r() * 18},60)` : `rgb(${46 + 34 * t},${66 + 34 * t},${30 + 14 * t})`;
      g.lineWidth = 1.2 + r() * 1.3;
      g.beginPath(), g.moveTo(x, h), g.quadraticCurveTo(x + b * 0.2, h - l * 0.6, x + b, h - l), g.stroke();
    }
  });
  // a bough's end: thin twigs fanning out of its foot, leaves along them, much sky between
  p.put('eunpyeong_twig', 256, 224, (g, w, h) => {
    const r = rng(29);
    g.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * (0.1 + 0.8 * ((i + 0.3 + 0.4 * r()) / 15)), l = h * (0.55 + 0.42 * r()), ex = w / 2 + Math.cos(a) * l * 0.62, ey = h + Math.sin(a) * l, mx = w / 2 + Math.cos(a) * l * 0.2, my = h + Math.sin(a) * l * 0.55;
      g.strokeStyle = 'rgb(84,70,56)', g.lineWidth = 1.6;
      g.beginPath(), g.moveTo(w / 2, h), g.quadraticCurveTo(mx, my, ex, ey), g.stroke();
      for (let j = 0; j < 30; j++) {
        const t = 0.25 + 0.75 * r(), u = 1 - t, x = u * u * (w / 2) + 2 * u * t * mx + t * t * ex + (r() - 0.5) * 30, y = u * u * h + 2 * u * t * my + t * t * ey + (r() - 0.5) * 24, lit = 0.25 + 0.5 * (1 - y / h) + 0.35 * r();
        g.fillStyle = `rgb(${34 + 36 * lit},${52 + 42 * lit},${26 + 20 * lit})`;
        g.beginPath(), g.ellipse(x, y, 5 + 3.4 * r(), 2.4 + 1.5 * r(), r() * 3.14, 0, 7), g.fill();
      }
    }
  });
  // a strand of creeper hanging from its top: thick there, ragged at the foot; and a wall of ivy
  const leaf = (g: G, x: number, y: number, s: number, a: number, c: string) => (g.save(), g.translate(x, y), g.rotate(a), (g.fillStyle = c), g.beginPath(), g.moveTo(0, s), g.quadraticCurveTo(-s * 0.95, s * 0.1, -s * 0.5, -s * 0.55), g.quadraticCurveTo(0, -s * 0.2, s * 0.5, -s * 0.55), g.quadraticCurveTo(s * 0.95, s * 0.1, 0, s), g.fill(), g.restore());
  const green = (r: () => number, up: number) => { const t = Math.min(1, Math.max(0, up * 0.5 + r() * 0.6)); return `rgb(${Math.round(36 + 66 * t)},${Math.round(56 + 62 * t)},${Math.round(26 + 26 * t)})`; };
  p.put('eunpyeong_vine', 220, 180, (g, w, h) => {
    const r = rng(53);
    for (let i = 0; i < 26; i++) {
      const x0 = 14 + r() * (w - 28), l = h * (0.35 + 0.62 * r()) * (1 - 0.5 * Math.abs(x0 / w - 0.5)), b = (r() - 0.5) * 30;
      for (let y = 2; y < l; y += 5) { const t = y / h, x = x0 + b * t * t + (r() - 0.5) * (22 - 14 * t); leaf(g, Math.max(7, Math.min(w - 7, x)), y + 4, 5.5 + 3.5 * r(), (r() - 0.5) * 1.6, green(r, 1 - t)); }
    }
  });
  p.put('eunpyeong_ivy', 200, 200, (g, w, h) => {
    const r = rng(59);
    (g.fillStyle = 'rgb(30,44,24)'), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 620; i++) leaf(g, r() * w, r() * h, 6 + 4 * r(), (r() - 0.5) * 1.8, green(r, 0.25 + (0.6 * i) / 620));
  });
  // books on four shelves of 2.4 m, spines outward, some faces
  p.put('eunpyeong_books', 512, 240, (g, w, h) => {
    const r = rng(41), C = ['#95493f', '#465e7c', '#cfc8b6', '#4f6a5a', '#35363c', '#b0935a', '#8c8478', '#dcd5c5', '#62485a', '#a5705a', '#7d929c', '#b9b2a2', '#5d4b40'];
    for (let v = 0; v < 4; v++) {
      const foot = ((v + 1) * h) / 4;
      for (let x = 1; x < w - 8; ) {
        if (r() < 0.05) { x += 8 + r() * 22; continue; }
        if (r() < 0.05) {
          const q = 22 + r() * 10, c = C[Math.floor(r() * C.length)];
          g.fillStyle = c, g.fillRect(x, foot - 46, q, 46), g.fillStyle = 'rgba(244,238,224,0.85)', g.fillRect(x + 4, foot - 40, q - 8, 9), g.beginPath(), g.arc(x + q / 2, foot - 17, 7, 0, 7), g.fill();
          x += q + 3;
          continue;
        }
const q = 3 + r() * 4.5, t = 38 + r() * 15;
        g.fillStyle = C[Math.floor(r() * C.length)], g.fillRect(x, foot - t, q, t);
        g.fillStyle = 'rgba(0,0,0,0.25)', g.fillRect(x + q - 1, foot - t, 1, t);
if (r() < 0.45) g.fillStyle = 'rgba(244,240,228,0.45)', g.fillRect(x + q / 2 - 0.6, foot - t * 0.85, 1.2, t * (0.3 + 0.3 * r()));
        g.fillStyle = 'rgba(244,240,228,0.55)', g.fillRect(x + 0.5, foot - 6, q - 1.6, 3.2);
        x += q + 0.4;
      }
    }
  });
  // notices of public offices: hours, events, a plan of the floors
  const sheet = (id: string, w: number, h: number, back: string, draw: (g: G, w: number, h: number) => void) => p.put(id, w, h, (g) => ((g.fillStyle = back), g.fillRect(0, 0, w, h), draw(g, w, h)));
  sheet('eunpyeong_hours', 150, 200, '#e6e3da', (g, w) => {
    g.fillStyle = '#3f6b4c', g.fillRect(0, 0, w, 40), say(g, '도서관 이용 안내', w / 2, 21, 17, '#eef0e6', 'center');
    [['자료실', '09:00~22:00'], ['어린이실', '09:00~18:00'], ['주말', '09:00~17:00'], ['쉬는 날', '매주 월요일']].forEach(([a, b], i) => (say(g, a, 10, 64 + i * 28, 14, '#33383a'), say(g, b, w - 10, 64 + i * 28, 13, '#4a5152', 'right', 600)));
    say(g, '반납함은 정문 옆에 있습니다', w / 2, 182, 11, '#5e6462', 'center', 600);
  });
  sheet('eunpyeong_event', 130, 184, '#d9cdb2', (g, w) => {
    g.fillStyle = '#7d9a86', g.beginPath(), g.arc(w * 0.68, 64, 44, 0, 7), g.fill(), g.fillStyle = '#b06a45', g.fillRect(16, 74, 56, 36), g.fillStyle = '#efe7d4', g.beginPath(), g.moveTo(16, 74), g.lineTo(44, 54), g.lineTo(72, 74), g.fill();
    say(g, '숲에서 읽는 밤', 10, 132, 17, '#39332b'), say(g, '이달의 책 모임', 10, 152, 12, '#5d5446', 'left', 600), say(g, '토요일 저녁 7시', 10, 168, 11, '#5d5446', 'left', 600);
  });
  sheet('eunpyeong_rules', 92, 120, '#eeece4', (g, w) => {
    g.strokeStyle = '#26282a', g.lineWidth = 6, g.strokeRect(3, 3, w - 6, 114), say(g, '우리 모두', 14, 30, 15, '#2c2f31'), say(g, '조용히', 14, 50, 15, '#4d7f4a');
    g.fillStyle = '#4d7f4a', g.fillRect(14, 70, 26, 20), g.fillStyle = '#c0a050', g.fillRect(44, 76, 24, 14), say(g, '책마루', 14, 104, 10, '#5a5f60', 'left', 600);
  });
  sheet('eunpyeong_show', 220, 320, '#2f3a40', (g, w, h) => {
    // (a tiled roof and a full moon, drawn plain)
    g.fillStyle = '#d9cfae', g.beginPath(), g.arc(150, 88, 42, 0, 7), g.fill();
    g.fillStyle = '#1b2226', g.beginPath(), g.moveTo(0, 196), g.quadraticCurveTo(60, 176, 110, 138), g.quadraticCurveTo(160, 176, w, 196), g.lineTo(w, 214), g.lineTo(0, 214), g.fill();
    g.strokeStyle = '#4b5a61', g.lineWidth = 2; for (let i = 0; i < 20; i++) g.beginPath(), g.moveTo(110 + (i - 9.5) * 4, 146), g.lineTo(110 + (i - 9.5) * 12, 200), g.stroke();
    g.fillStyle = '#7a5b43', g.fillRect(20, 214, 180, 34);
    say(g, '기와, 물길을 그리다', w / 2, 272, 21, '#e7e0cc', 'center'), say(g, '기획전시실 · 연말까지', w / 2, 298, 13, '#b9b6a4', 'center', 600);
  });
  sheet('eunpyeong_show2', 110, 360, '#8a5b46', (g, w) => {
    g.save(), g.translate(w / 2, 176), g.fillStyle = '#e8ddc6', [...'한옥의사계'].forEach((c, i) => say(g, c, 0, -130 + i * 46, 38, '#eadfc9', 'center')), g.restore();
    g.fillStyle = '#d7b98c', g.fillRect(16, 292, w - 32, 3), say(g, '상설전시', w / 2, 320, 17, '#eadfc9', 'center', 600);
  });
  sheet('eunpyeong_fees', 150, 190, '#dad8cf', (g, w) => {
    say(g, '관람 안내', w / 2, 24, 20, '#2e3436', 'center'), (g.fillStyle = '#8a5b46'), g.fillRect(14, 40, w - 28, 3);
    [['어른', '1,000원'], ['청소년', '500원'], ['구민', '무료'], ['관람', '09:00~18:00'], ['쉬는 날', '월요일']].forEach(([a, b], i) => (say(g, a, 14, 62 + i * 25, 14, '#33383a'), say(g, b, w - 14, 62 + i * 25, 14, '#4a5152', 'right', 600)));
  });
  sheet('eunpyeong_desk', 384, 48, '#28505f', (g, w) => ['1 제증명', '2 전입신고', '3 여권', '4 세무', '5 부동산'].forEach((t, i) => (i && ((g.fillStyle = '#4b7382'), g.fillRect((i * w) / 5, 10, 1.5, 28)), say(g, t, ((i + 0.5) * w) / 5, 25, 15, '#eef0ea', 'center'))));
  sheet('eunpyeong_call', 120, 60, '#15191b', (g) => (say(g, '대기', 10, 16, 12, '#b9bfb8'), say(g, '창구', 84, 16, 12, '#b9bfb8'), say(g, '217', 10, 41, 28, '#d9a24a'), say(g, '3', 90, 41, 28, '#d9a24a')));
  sheet('eunpyeong_plan', 150, 200, '#3c464a', (g, w) => {
    say(g, '층별 안내', w / 2, 22, 18, '#e8e8e0', 'center');
    ['7 기획재정', '6 도시건설', '5 구청장실', '4 복지교육', '3 행정안전', '2 세무과', '1 민원여권', 'B1 식당'].forEach((t, i) => ((g.fillStyle = i === 6 ? '#5e8a70' : '#4a565b'), g.fillRect(10, 40 + i * 19, w - 20, 16), say(g, t, 16, 48.5 + i * 19, 11, '#e2e4dc', 'left', 600)));
  });
  sheet('eunpyeong_ban', 512, 54, '#dfe0d8', (g, w) => ((g.fillStyle = '#3d7060'), g.fillRect(0, 0, 10, 54), g.fillRect(w - 10, 0, 10, 54), say(g, '북한산 큰숲, 사람의 마을 은평', w / 2, 28, 30, '#2f5548', 'center')));
  // 은평한옥마을: a pair of paper doors in fine lattice; a window of bars crossed by three bands; grey brick laid in white mortar
  const wood = (g: G, x: number, y: number, w: number, h: number, c = '#8a5a36') => ((g.fillStyle = c), g.fillRect(x, y, w, h));
  p.put('eunpyeong_chang', 128, 176, (g, w, h) => {
    wood(g, 0, 0, w, h, '#7c4f2f');
    for (const x0 of [3, w / 2 + 1]) {
      const q = w / 2 - 4;
      (g.fillStyle = '#d9d3c0'), g.fillRect(x0 + 5, 5, q - 10, h - 44);
      for (let i = 1; i < 6; i++) wood(g, x0 + 5 + ((q - 10) * i) / 6 - 0.8, 5, 1.6, h - 44);
      for (let i = 1; i < 15; i++) if (i % 5 < 3 || i > 11) wood(g, x0 + 5, 5 + ((h - 44) * i) / 15 - 0.8, q - 10, 1.6);
      wood(g, x0 + 5, h - 34, q - 10, 28, '#9a683f'), wood(g, x0 + 10, h - 29, q - 20, 18, '#8a5a36');
    }
    wood(g, w / 2 - 1, 0, 2, h, '#4e3220');
  });
  p.put('eunpyeong_salchang', 128, 112, (g, w, h) => {
    wood(g, 0, 0, w, h, '#7c4f2f'), (g.fillStyle = '#c9c7bb'), g.fillRect(6, 6, w - 12, h - 12);
    (g.fillStyle = 'rgba(96,112,120,0.55)'), g.fillRect(6, 6, w - 12, h - 12);
    for (let i = 1; i < 12; i++) wood(g, 6 + ((w - 12) * i) / 12 - 1, 6, 2, h - 12);
    for (const y of [0.14, 0.2, 0.47, 0.53, 0.8, 0.86]) wood(g, 6, h * y, w - 12, 2);
    wood(g, w / 2 - 3, 0, 6, h);
  });
  p.put('eunpyeong_hwabang', 168, 120, (g, w, h) => {
    const r = rng(77);
    (g.fillStyle = '#c4c1b6'), g.fillRect(0, 0, w, h);
    for (let j = 0; j < 11; j++) for (let i = -1; i < 4; i++) { const t = 62 + r() * 26; (g.fillStyle = `rgb(${t},${t + 2},${t + 4})`), g.fillRect(i * 44 + (j % 2) * 22 + 2, 3 + j * 10.7, 40, 6.4); }
  });
  // 혁신파크: boards between the windows, half a board set off every other row; a banner; the archive's poster
  p.put('eunpyeong_coral', 256, 64, (g, w, h) => {
    const r = rng(31), C = ['#a8624c', '#b47b64', '#b69a72', '#b69a72', '#a05a46', '#be9078'];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 16; i++) (g.fillStyle = C[(i * 2 + j * 3 + (r() < 0.25 ? 1 : 0)) % 6]), g.fillRect(i * 16, j * 32, 16, 32), (g.fillStyle = 'rgba(50,34,26,0.35)'), g.fillRect(i * 16, j * 32, 0.8, 32), g.fillRect(i * 16, j * 32, 16, 0.8);
  });
  p.put('eunpyeong_banner', 160, 160, (g, w, h) => {
    const r = rng(13), C = ['#2f4f86', '#b2553c', '#3c74a0', '#26304e', '#c9b9a0'];
    (g.fillStyle = '#26304e'), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) (g.fillStyle = C[Math.floor(r() * 5)]), g.fillRect(Math.floor(r() * 8) * 20, Math.floor(r() * 8) * 20, 20 + 20 * Math.floor(r() * 3), 18);
    say(g, '같이', w * 0.5, h * 0.36, 44, '#e9e2d2', 'center', 900), say(g, '만드는 동네', w * 0.5, h * 0.68, 24, '#e9e2d2', 'center', 900);
  });
  p.put('eunpyeong_archposter', 130, 160, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5d86b4'), q.addColorStop(0.7, '#b9c6c4'), q.addColorStop(1, '#4d6a4a'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) (g.fillStyle = 'rgba(52,84,52,0.8)'), g.beginPath(), g.arc(10 + i * 14, h - 18 - (i % 3) * 7, 15, 0, 7), g.fill();
    say(g, '기록으로', 12, 34, 20, '#f2f0e6'), say(g, '걷는 공원', 12, 60, 20, '#f2f0e6'), say(g, '서울의 공원 이야기', 12, 84, 10, '#f2f0e6', 'left', 600);
  });
  // the gate of 진관사: painted timber, lotus ends and waves between; its board of notices; the market's round sign; fashion windows; a guide to the mall
  p.put('eunpyeong_dancheong', 160, 44, (g, w, h) => {
    (g.fillStyle = '#2f5a4c'), g.fillRect(0, 0, w, h);
    for (const [a, c] of [[0, '#7c2c24'], [5, '#c9bf9c'], [8, '#33628a'], [14, '#c9bf9c'], [17, '#8c4a2c'], [24, '#c9bf9c']] as const) (g.fillStyle = c), g.beginPath(), g.ellipse(a * 0.4, h / 2, 34 - a, h * 0.62 - a * 0.5, 0, 0, 7), g.fill(), g.beginPath(), g.ellipse(w - a * 0.4, h / 2, 34 - a, h * 0.62 - a * 0.5, 0, 0, 7), g.fill();
    g.lineWidth = 2; for (let i = 0; i < 7; i++) (g.strokeStyle = ['#b9ad84', '#6d8f7c', '#8a3a2e'][i % 3]), g.beginPath(), g.arc(50 + i * 10, h / 2 + (i % 2 ? 6 : -6), 7, i % 2 ? 0 : Math.PI, i % 2 ? Math.PI : 6.283), g.stroke();
    (g.fillStyle = 'rgba(20,30,26,0.6)'), g.fillRect(0, 0, w, 1.5), g.fillRect(0, h - 1.5, w, 1.5);
  });
  sheet('eunpyeong_templeboard', 90, 140, '#d9d4c4', (g, w, h) => { (g.fillStyle = '#b98a3c'), g.fillRect(0, h * 0.42, w, h * 0.34), say(g, '산사 가는 길', w / 2, 20, 13, '#3a4a40', 'center'), say(g, '조용히 걸어 주세요', w / 2, 40, 9, '#5a5f58', 'center', 600), say(g, '마음의 정원', w / 2, h * 0.52, 12, '#f0ead8', 'center'), say(g, '템플스테이 안내', w / 2, h * 0.64, 9, '#f0ead8', 'center', 600), say(g, '진관사', w / 2, h * 0.88, 13, '#3a4a40', 'center'); });
  p.put('eunpyeong_yeonseo', 176, 140, (g, w, h) => {
    (g.fillStyle = '#b0503c'), g.fillRect(0, 0, w, h), (g.fillStyle = '#e6e0d2'), g.beginPath(), g.ellipse(w / 2, h / 2, 62, 56, 0, 0, 7), g.fill(), (g.fillStyle = '#35587e'), g.beginPath(), g.ellipse(w / 2, h / 2, 57, 51, 0, 0, 7), g.fill();
    g.strokeStyle = '#e6e0d2', g.lineWidth = 4; for (const y of [-31, 31]) g.beginPath(), g.ellipse(w / 2, h / 2 + y * 1.6, 60, 34, 0, y < 0 ? 0.35 : Math.PI + 0.35, y < 0 ? Math.PI - 0.35 : 6.283 - 0.35), g.stroke();
    say(g, '연서시장', w / 2, h / 2 + 1, 29, '#f0ebdd', 'center', 900), say(g, 'YEONSEO MARKET', w / 2, h / 2 - 27, 8, '#e6e0d2', 'center', 700), say(g, '은평의 부엌', w / 2, h / 2 + 27, 9, '#e6e0d2', 'center', 700);
  });
  p.put('eunpyeong_fashion', 110, 150, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#8d8a86'), q.addColorStop(1, '#5f5c5a'), (g.fillStyle = q), g.fillRect(0, 0, w, h);
    (g.fillStyle = '#2c2e36'), g.beginPath(), g.moveTo(34, h), g.quadraticCurveTo(28, 74, 46, 60), g.lineTo(68, 60), g.quadraticCurveTo(88, 78, 80, h), g.fill(), (g.fillStyle = '#b08a70'), g.beginPath(), g.ellipse(57, 42, 12, 16, 0, 0, 7), g.fill(), (g.fillStyle = '#2a2220'), g.beginPath(), g.ellipse(57, 34, 15, 14, 0, Math.PI, 6.283), g.fill();
    (g.fillStyle = '#8a4440'), g.fillRect(50, 62, 14, 40), say(g, '가을 신상', w / 2, h - 20, 15, '#efe9dc', 'center'), say(g, 'NEW SEASON', w / 2, h - 7, 8, '#efe9dc', 'center', 600);
  });
  sheet('eunpyeong_mallguide', 110, 190, '#3a3e42', (g, w) => { say(g, '층별 안내', w / 2, 16, 14, '#e8e6de', 'center'); ['R 하늘정원·풋살장', '9 영화관', '7 식당가', '5 어린이 놀이', '4 서점·생활', '3 남성·스포츠', '2 여성 패션', '1 뷰티·카페', 'B1 지하철·식품', 'B2 마트', 'B3 주차'].forEach((t, i) => ((g.fillStyle = i === 8 ? '#8a5a2e' : i % 2 ? '#474c50' : '#41464a'), g.fillRect(6, 30 + i * 14.2, w - 12, 13), say(g, t, 11, 37 + i * 14.2, 8.5, '#dedcd2', 'left', 600))); });
}
