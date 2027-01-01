// More of 용산's printed page: the mall's posters and screens, the station's boards, the hoarding round the old depot, dry weeds.
// Every picture is made up here; names are the made-up ones of docs/districts/yongsan.md.
import { rng } from '../../kit';
import type { SignPage } from '../../mats';

type G = CanvasRenderingContext2D;
const say = (g: G, t: string, x: number, y: number, px: number, c: string, al: CanvasTextAlign = 'center', w = 700) => { g.font = `${w} ${px}px Pretendard, "Noto Sans KR", sans-serif`; g.fillStyle = c; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const fill = (g: G, w: number, h: number, ...c: string[]) => { const l = g.createLinearGradient(0, 0, 0, h); c.forEach((v, i) => l.addColorStop(c.length > 1 ? i / (c.length - 1) : 0, v)); g.fillStyle = l; g.fillRect(0, 0, w, h); };
/** Towers of a town to come, as such hoardings show them. */
const towers = (g: G, w: number, foot: number, n: number, seed: number, tone: [number, number, number]) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const q = 14 + r() * 22, h = foot * (0.25 + 0.55 * r()), x = (w * (i + 0.5)) / n - q / 2 + (r() - 0.5) * 14, v = 0.75 + 0.35 * r();
    g.fillStyle = `rgb(${tone.map((c) => Math.round(c * v)).join(',')})`; g.fillRect(x, foot - h, q, h);
    g.fillStyle = 'rgba(232,240,242,0.35)'; for (let y = foot - h + 4; y < foot - 3; y += 5) g.fillRect(x + 2, y, q - 4, 1.6);
  }
};
const trees = (g: G, w: number, y: number, seed: number) => { const r = rng(seed); for (let x = 0; x < w; x += 5 + r() * 6) { g.fillStyle = ['#5d7a50', '#6d8a58', '#4f6c4a'][Math.floor(r() * 3)]; g.beginPath(); g.arc(x, y - r() * 5, 5 + r() * 5, 0, 7); g.fill(); } };

export function drawPrints(p: SignPage) {
  p.put('yongsan_week', 120, 160, (g, w, h) => { fill(g, w, h, '#7e2436', '#6a1c2c'); say(g, '레일', w / 2, 40, 34, '#ece6dc'); say(g, '주간', w / 2, 76, 34, '#ece6dc'); g.fillStyle = '#ece6dc'; g.fillRect(24, 100, w - 48, 2); say(g, '전 층 새 물건', w / 2, 120, 14, '#ece6dc', 'center', 600); say(g, '9. 18 – 9. 27', w / 2, 140, 12, '#d8b9a6', 'center', 600); });
  p.put('yongsan_dopa', 210, 372, (g, w, h) => {
    fill(g, w, h, '#2f7f9a', '#3b5f96', '#8a4a86'); say(g, '신나는 정거장', w / 2, 40, 30, '#eef0ec'); say(g, 'JOYFUL STATION', w / 2, 70, 19, '#d6e6ea');
    const C = ['#c87858', '#e0c07a', '#6fa08a', '#b85a70', '#5a7ab0', '#d8d2c4']; for (let i = 0; i < 6; i++) { const x = 16 + (i % 2) * 92, y = 96 + Math.floor(i / 2) * 78; g.fillStyle = '#e9e6de'; g.fillRect(x, y, 86, 70); g.fillStyle = C[i]; g.fillRect(x + 4, y + 4, 78, 48); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + 43, y + 28, 15, 0, 7); g.fill(); say(g, ['과자방', '만화관', '장난감', '떡집', '놀이터', '찻집'][i], x + 43, y + 61, 11, '#3a3a40'); }
    say(g, '리빙동 3F', w / 2, h - 28, 24, '#eef0ec');
  });
  p.put('yongsan_led', 512, 128, (g, w, h) => {
    fill(g, w, h, '#101c44', '#1c2f78', '#2a2358'); const r = rng(31);
    for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${170 + r() * 70},${180 + r() * 60},255,${0.15 + r() * 0.6})`; g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 2, 0, 7); g.fill(); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${120 + i * 9},150,236,0.28)`; g.lineWidth = 7; g.beginPath(); g.moveTo(0, h * 0.5 + i * 7); g.bezierCurveTo(w * 0.3, h * (0.1 + i * 0.06), w * 0.6, h * (1.1 - i * 0.05), w, h * 0.3 + i * 8); g.stroke(); }
    say(g, '철길 위의 도시, 레일파크몰', w / 2, h / 2, 34, '#eef1f6');
  });
  // the departures: invented times to real towns
  p.put('yongsan_board', 512, 150, (g, w, h) => {
    g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e3358'; g.fillRect(0, 0, w, 24); say(g, '출발 안내  DEPARTURES', 10, 12, 15, '#e6e9ec', 'left'); say(g, '14:26', w - 10, 12, 16, '#f0d890', 'right');
    const to = ['목포', '여수엑스포', '익산', '광주송정', '전주', '춘천', '서대전', '순천'], kind = ['고속', '고속', '새길', '고속', '무궁', '청춘', '무궁', '새길'];
    for (let i = 0; i < 6; i++) for (let c = 0; c < 2; c++) { const q = (i + c * 3 + c) % 8, x = c * 256 + 8, y = 37 + i * 19, late = (i * 3 + c) % 7 === 2; say(g, `${14 + Math.floor((i * 9 + 31 + c * 22) / 60)}:${String((i * 9 + 31 + c * 22) % 60).padStart(2, '0')}`, x, y, 13, '#f0b870', 'left'); say(g, kind[q], x + 50, y, 13, '#9ad0a0', 'left'); say(g, to[q], x + 90, y, 13, '#e8eaec', 'left'); say(g, String(4 + ((i * 5 + c) % 10)), x + 180, y, 13, '#f0d890', 'left'); say(g, late ? '5분 늦음' : '정시', x + 204, y, 12, late ? '#e0846a' : '#9ad0a0', 'left'); }
  });
  p.put('yongsan_ads', 512, 64, (g, w, h) => { const C: [string, string, string, string][] = [['#1f4a86', '#2c64a6', '새벽은행', '가까운 은행'], ['#2e7a78', '#2a5f74', '담은보험', '든든하게'], ['#8a5a30', '#b07a3e', '밀밭베이커리', '갓 구운 빵'], ['#4a3a72', '#6a4a8a', '달빛극장', '오늘 밤 개봉']]; C.forEach(([a, b, t, s], i) => { const x = (w / 4) * i, l = g.createLinearGradient(x, 0, x + 128, h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(x + 1, 0, 126, h); say(g, t, x + 64, 26, 20, '#eef0ee'); say(g, s, x + 64, 48, 12, '#dde4e6', 'center', 600); }); });
  p.put('yongsan_taxi', 128, 64, (g, w, h) => { g.fillStyle = '#20324e'; g.fillRect(0, 0, w, h); say(g, '택시 타는 곳', w / 2, 24, 20, '#eceeee'); say(g, 'TAXI', w / 2, 47, 15, '#e8c870'); });
  p.put('yongsan_bus', 128, 200, (g, w, h) => { fill(g, w, h, '#e6e7e4', '#d8dad6'); g.fillStyle = '#2f5a88'; g.fillRect(0, 0, w, 34); say(g, '용산역', w / 2, 17, 20, '#f0f1f0'); for (let i = 0; i < 9; i++) { g.fillStyle = ['#3a6aa0', '#4a8a5a', '#b0544a'][i % 3]; g.fillRect(8, 44 + i * 17, 34, 12); say(g, String([100, 400, 502, 2016, 5012, 9409, 421, 605, 750][i]), 25, 50 + i * 17, 10, '#fff'); g.fillStyle = 'rgba(60,64,70,0.5)'; g.fillRect(50, 47 + i * 17, 60 - (i % 3) * 12, 3); g.fillRect(50, 53 + i * 17, 40, 2); } });
  // --- the hoarding round the old depot: a town to come, its rules, its plain numbers
  p.put('yongsan_h1', 512, 128, (g, w, h) => { fill(g, w, h, '#a9c0cc', '#d2dad6', '#dcd8c8'); towers(g, w, 104, 15, 3, [112, 142, 158]); trees(g, w, 112, 4); g.fillStyle = '#98a88a'; g.fillRect(0, 112, w, 16); say(g, '용산, 새로운 도시가 시작됩니다', 20, 30, 24, '#27425a', 'left'); say(g, '도로 · 공원 기반 공사', 20, 54, 14, '#3e5668', 'left', 600); });
  p.put('yongsan_h2', 512, 128, (g, w, h) => { fill(g, w, h, '#e0dfd6', '#cfd4cf'); const r = rng(8); g.strokeStyle = '#7f9aa0'; g.lineWidth = 2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, 40 + i * 13); for (let x = 0; x <= w; x += 32) g.lineTo(x, 40 + i * 13 + Math.sin(x * 0.02 + i) * 10 + r() * 2); g.stroke(); } trees(g, w, 124, 12); g.fillStyle = 'rgba(224,223,214,0.9)'; g.fillRect(132, 24, 248, 62); say(g, '걷기 좋은 길을 만듭니다', w / 2, 44, 20, '#3c5f54'); say(g, '공사 기간 2025. 11 – 2028. 12', w / 2, 70, 13, '#56645c', 'center', 600); });
  p.put('yongsan_h3', 256, 128, (g, w, h) => { fill(g, w, h, '#e9e7dd', '#e2e0d6'); g.fillStyle = '#2f6a4e'; g.fillRect(0, 0, w, 26); say(g, '안전제일', w / 2, 13, 19, '#eef2ea'); ['안전모를 꼭 씁니다', '공사 차량 드나드는 곳', '들어오지 마십시오', '신고 · 현장 사무실'].forEach((t, i) => { g.fillStyle = ['#b98a2e', '#a8503e', '#a8503e', '#3a6690'][i]; g.beginPath(); g.arc(24, 44 + i * 22, 8, 0, 7); g.fill(); say(g, t, 42, 44 + i * 22, 15, '#3c3e40', 'left', 600); }); });
  p.put('yongsan_office', 256, 60, (g, w, h) => { g.fillStyle = '#e4e5e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5f86'; g.fillRect(0, 0, 8, h); say(g, '기반시설 공사 현장 사무실', 132, 24, 17, '#2c3f50'); say(g, '찾아오신 분은 안내실로', 132, 46, 11, '#5c666e', 'center', 600); });
  // dry grass, reed and goosefoot, cut out
  p.put('yongsan_weed', 256, 150, (g, w, h) => {
    const r = rng(77); g.lineCap = 'round';
    for (let i = 0; i < 620; i++) { const x = w * (0.04 + 0.92 * r()), e = 1 - Math.abs(x / w - 0.5) * 1.5, l = h * (0.2 + 0.7 * r() * Math.max(0.25, e)), b = (r() - 0.5) * 34, v = r(); g.strokeStyle = v < 0.62 ? `rgb(${146 + r() * 40},${126 + r() * 36},${94 + r() * 30})` : v < 0.86 ? `rgb(${118 + r() * 30},${82 + r() * 24},${52 + r() * 16})` : `rgb(${92 + r() * 26},${98 + r() * 24},${54 + r() * 16})`; g.lineWidth = 0.8 + r() * 1.3; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + b * 0.2, h - l * 0.6, x + b, h - l); g.stroke(); if (r() < 0.18) { g.fillStyle = `rgba(${176 + r() * 30},${146 + r() * 26},${104 + r() * 20},0.9)`; g.beginPath(); g.ellipse(x + b, h - l, 1.8, 6 + r() * 5, b * 0.02, 0, 7); g.fill(); } }
  });
}
