// 광화문·세종대로·서촌·북촌: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
// All of it is drawn for the game; none of it follows what was on the screens in the photographs.
import type { SignPage } from '../../mats';
import { rng } from '../../kit';

export const PAGE: [number, number] = [2048, 1536];
const FONT = 'Pretendard, "Noto Sans KR", sans-serif';

export function drawSigns(p: SignPage) {
  // the museum's screen: a night of moon jars, some lit
  p.put('scr_moon', 1400, 242, (g, w, h) => {
    const r = rng(11), q = g.createLinearGradient(0, 0, w, h);
    q.addColorStop(0, '#26303c');
    q.addColorStop(0.55, '#3b3a4a');
    q.addColorStop(1, '#5a4a4c');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = `rgba(${120 + i * 14},${116 + i * 8},${118},0.18)`;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) g.lineTo(x, h * (0.5 + i * 0.12) + Math.sin(x * 0.006 * (i + 1) + i * 2) * 26 + Math.sin(x * 0.031 + i) * 9);
      g.lineTo(w, h);
      g.fill();
    }
    for (let i = 0; i < 15; i++) {
      const x = 60 + i * 92 + r() * 30, y = h * (0.32 + r() * 0.36), s = 26 + r() * 24, lit = r() > 0.4;
      const b = g.createRadialGradient(x - s * 0.3, y - s * 0.4, s * 0.1, x, y, s * 1.1);
      b.addColorStop(0, lit ? '#e6dcc4' : '#8d8c8e');
      b.addColorStop(1, lit ? '#a99a80' : '#4d4d56');
      g.fillStyle = b;
      g.beginPath();
      g.ellipse(x, y, s, s * 0.94, 0, 0, 7);
      g.fill();
      g.fillRect(x - s * 0.42, y - s * 1.08, s * 0.84, s * 0.2);
      g.fillRect(x - s * 0.36, y + s * 0.86, s * 0.72, s * 0.16);
    }
  });
  // the telephone company's: ribbons, and a city at dusk made of blocks
  p.put('scr_wave', 520, 320, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#1d3340');
    q.addColorStop(1, '#6a3b46');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const C = ['#c96f4a', '#d9a35c', '#86a58c', '#5a8c98', '#b35866', '#d8c49c'];
    for (let i = 0; i < 24; i++) {
      g.strokeStyle = C[i % 6];
      g.globalAlpha = 0.75;
      g.lineWidth = 9 + (i % 4) * 4;
      g.beginPath();
      for (let x = -10; x <= w + 10; x += 10) g.lineTo(x, h * 0.5 + Math.sin(x * 0.012 + i * 0.22) * (90 - i * 2) + (i - 12) * 10);
      g.stroke();
    }
    g.globalAlpha = 1;
  });
  p.put('scr_city', 600, 330, (g, w, h) => {
    const r = rng(4), q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#3f5a78');
    q.addColorStop(0.55, '#c08a72');
    q.addColorStop(1, '#5c4152');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8c79a';
    g.beginPath();
    g.arc(w * 0.68, h * 0.42, 44, 0, 7);
    g.fill();
    for (let l = 0; l < 3; l++)
      for (let x = -10; x < w; ) {
        const bw = 22 + r() * 36, bh = h * (0.2 + r() * 0.34 + (2 - l) * 0.08);
        g.fillStyle = ['#8a6a78', '#5b5268', '#322f44'][l];
        g.fillRect(x, h - bh, bw, bh);
        if (l) for (let yy = h - bh + 8; yy < h - 6; yy += 11) for (let xx = x + 5; xx < x + bw - 6; xx += 9) if (r() > 0.5) (g.fillStyle = r() > 0.3 ? '#e2b877' : '#a9c0c4'), g.fillRect(xx, yy, 4, 5);
        x += bw + 3;
      }
    g.fillStyle = '#f0e8da';
    g.font = `800 40px ${FONT}`;
    g.fillText('도시는 이어진다', 34, 64);
    g.font = `600 20px ${FONT}`;
    g.fillText('QT 광화문 광장 새 단장', 36, 96);
  });
  const ban = (id: string, w: number, h: number, ground: string, ink: string, big: string[], small: string, art: (g: CanvasRenderingContext2D, w: number, h: number) => void) =>
    p.put(id, w, h, (g) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      art(g, w, h);
      g.fillStyle = ink;
      g.textAlign = 'center';
      let s = w * 0.3;
      g.font = `900 ${s}px ${FONT}`;
      s *= Math.min(1, (w * 0.84) / Math.max(...big.map((t) => g.measureText(t).width)));
      g.font = `900 ${s}px ${FONT}`;
      big.forEach((t, i) => g.fillText(t, w / 2, Math.max(h * 0.14, s * 1.08) + i * s * 1.12));
      g.font = `600 ${w * 0.075}px ${FONT}`;
      g.fillText(small, w / 2, h * 0.95);
    });
  ban('ban_a', 108, 210, '#39424f', '#e6ddc8', ['오래된', '내일'], '상설전시', (g, w, h) => {
    g.fillStyle = '#b88a5a';
    for (let i = 0; i < 6; i++) g.fillRect(w * 0.12, h * (0.42 + i * 0.075), w * (0.3 + ((i * 37) % 45) / 100), h * 0.035);
  });
  ban('ban_b', 92, 250, '#cfcabb', '#39424f', ['거리의', '기록'], '3층 기획전시실', (g, w, h) => {
    g.strokeStyle = '#6a6f74';
    g.lineWidth = 2;
    for (let i = 0; i < 9; i++) g.strokeRect(w * (0.1 + (i % 3) * 0.28), h * (0.38 + Math.floor(i / 3) * 0.16), w * 0.24, h * 0.13);
  });
  // the art museum's long banner: cut paper in two colours
  ban('ban_art', 170, 512, '#2a2c31', '#cfcabb', ['모양과', '무늬'], '한빛미술관 겨울 전시', (g, w, h) => {
    const C = ['#9c4a40', '#4a6f60', '#c8b894', '#6f7f93'], r = rng(8), s = w * 0.205;
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 4; i++) {
        const x = w * 0.09 + i * s, y = h * 0.34 + j * s, k = Math.floor(r() * 5);
        g.fillStyle = C[Math.floor(r() * 4)];
        g.beginPath();
        if (k < 2) g.moveTo(x + (k ? s : 0), y), g.arc(x + (k ? s : 0), y, s, k ? Math.PI / 2 : 0, k ? Math.PI : Math.PI / 2);
        else if (k === 2) g.arc(x + s / 2, y + s / 2, s * 0.46, 0, 7);
        else if (k === 3) g.rect(x, y, s, s * 0.5);
        else g.moveTo(x, y + s), g.lineTo(x + s, y + s), g.lineTo(x + s, y);
        g.fill();
      }
  });
  ban('ban_shop', 220, 300, '#2f3438', '#e6e0d2', ['빛을', '입다'], '면세 1–5층', (g, w, h) => {
    const q = g.createLinearGradient(0, h * 0.4, w, h * 0.9);
    q.addColorStop(0, '#8a6f58');
    q.addColorStop(1, '#c9b08c');
    g.fillStyle = q;
    g.beginPath();
    g.ellipse(w / 2, h * 0.73, w * 0.2, h * 0.145, 0, 0, 7);
    g.fill();
  });
  // stood out on the pavement before the corner block's shops
  const stand = (id: string, ground: string, ink: string, head: string, rows: string[], art: (g: CanvasRenderingContext2D, w: number, h: number) => void) =>
    p.put(id, 120, 210, (g, w, h) => {
      g.fillStyle = ground;
      g.fillRect(0, 0, w, h);
      art(g, w, h);
      g.fillStyle = ink;
      g.textAlign = 'center';
      g.font = `900 24px ${FONT}`;
      g.fillText(head, w / 2, 34);
      g.font = `600 12px ${FONT}`;
      rows.forEach((t, i) => g.fillText(t, w / 2, h - 14 - (rows.length - 1 - i) * 17));
      g.textAlign = 'left';
    });
  stand('gb_choc', '#3a2822', '#d8c6a0', '카카오담', ['핫초코 5,500', '생초콜릿 상자'], (g, w) => {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ['#6b4028', '#8a5836', '#4c2c1e'][i % 3];
      g.beginPath();
      g.roundRect(w * 0.16 + (i % 3) * 29, 56 + Math.floor(i / 3) * 31, 25, 26, 5);
      g.fill();
      g.fillStyle = 'rgba(220,190,150,0.4)';
      g.fillRect(w * 0.16 + (i % 3) * 29 + 5, 60 + Math.floor(i / 3) * 31, 14, 2);
    }
  });
  stand('gb_cake', '#c9c0a8', '#4a3c30', '오늘의 다과', ['개성주악 3,800', '쑥라테 6,000'], (g, w) => {
    g.fillStyle = '#8d9a78';
    g.beginPath();
    g.ellipse(w / 2, 122, 44, 15, 0, 0, 7);
    g.fill();
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#b9793c', '#a86a34', '#d2b27c'][i % 3];
      g.beginPath();
      g.ellipse(w / 2 - 26 + (i % 3) * 26 + (i > 2 ? 13 : 0), i > 2 ? 90 : 110, 15, 12, 0, 0, 7);
      g.fill();
    }
  });
  // pierced sheet: twelve by eight square holes, some with light glass behind them
  p.put('holes', 192, 128, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#79684f';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6c5c45';
    for (let i = 0; i < 12; i += 3) g.fillRect(i * 16, 0, 1, h);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++) {
        g.fillStyle = r() > 0.85 ? '#8f8a78' : '#2b2824';
        g.fillRect(i * 16 + 4.5, j * 16 + 4, 7, 7.5);
      }
  });
  // the cloth on the mission's front
  p.put('gb_cloth', 150, 272, (g, w, h) => {
    g.fillStyle = '#cfccc4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = ['#a4535a', '#4f6690', '#c9b28c'][i % 3];
      g.globalAlpha = 0.75;
      g.lineWidth = 7 + (i % 3) * 3;
      g.beginPath();
      for (let x = -5; x <= w + 5; x += 5) g.lineTo(x, h * (i < 3 ? 0.13 : 0.8) + (i % 4) * 11 + Math.sin(x * 0.035 + i * 0.5) * 13);
      g.stroke();
    }
    g.globalAlpha = 1;
    g.fillStyle = '#46587c';
    g.textAlign = 'center';
    g.font = `900 46px ${FONT}`;
    g.fillText('나란히', w / 2, h * 0.5);
    g.font = `700 15px ${FONT}`;
    g.fillText('함께 걷는 이웃', w / 2, h * 0.6);
    g.textAlign = 'left';
  });
  // the small board beside the post office's long screen
  p.put('gb_scr2', 128, 190, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#c9bccb');
    q.addColorStop(1, '#a9a6bd');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7c3444';
    g.beginPath();
    g.roundRect(w / 2 - 30, 38, 60, 60, 16);
    g.fill();
    g.fillStyle = '#d8d0cf';
    g.font = `900 34px ${FONT}`;
    g.textAlign = 'center';
    g.fillText('LZ', w / 2, 80);
    g.fillStyle = '#4a4450';
    g.font = `800 25px ${FONT}`;
    g.fillText('LZ전자', w / 2, 138);
    g.textAlign = 'left';
  });
  // the cloth down the ministry's tower
  p.put('gb_forum', 118, 440, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h);
    q.addColorStop(0, '#34506c');
    q.addColorStop(1, '#2c4058');
    g.fillStyle = q;
    g.fillRect(0, 0, w, h);
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['#4c7a6e', '#3e5f8a', '#5f8f78'][i % 3];
      g.globalAlpha = 0.5;
      const x = r() < 0.5 ? r() * 20 : w - 10 - r() * 34;
      g.fillRect(x, r() * h * 0.5, 5 + r() * 9, 20 + r() * 50);
    }
    g.globalAlpha = 1;
    g.fillStyle = '#cfd2d2';
    g.font = `900 25px ${FONT}`;
    ['바다와', '하늘을', '잇는', '대화'].forEach((t, i) => g.fillText(t, 12, 62 + i * 29));
    g.font = `600 11px ${FONT}`;
    ['열린 외교 이야기 마당', '별관 국제회의장', '누구나 들을 수 있습니다'].forEach((t, i) => g.fillText(t, 12, 205 + i * 20));
    g.fillStyle = '#a5563f';
    g.fillRect(12, 300, 38, 15);
  });
  // the long cloth over the newspaper's colonnade: two programmes, no faces
  p.put('gb_news', 620, 76, (g, w, h) => {
    g.fillStyle = '#a38d57';
    g.fillRect(0, 0, w / 2, h);
    g.fillStyle = '#93abb4';
    g.fillRect(w / 2, 0, w / 2, h);
    g.fillStyle = '#746440';
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.moveTo(i * 26, h);
      g.lineTo(i * 26 + 20, h - 26 - ((i * 17) % 34));
      g.lineTo(i * 26 + 46, h);
      g.fill();
    }
    g.fillStyle = '#33302a';
    g.font = `900 30px ${FONT}`;
    g.fillText('산을 오르다', 150, 42);
    g.font = `600 11px ${FONT}`;
    g.fillText('매주 화요일 밤 10시', 154, 60);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = ['#a5563f', '#39506e', '#cfc8b4'][i % 3];
      g.fillRect(w / 2 + 16 + i * 14, h - 20 - ((i * 23) % 40), 11, 60);
    }
    g.fillStyle = '#2f4058';
    g.beginPath();
    g.roundRect(w - 150, 10, 112, 38, 9);
    g.fill();
    g.fillStyle = '#d6d2c4';
    g.font = `900 24px ${FONT}`;
    g.fillText('책상머리', w - 142, 38);
    g.fillStyle = '#2f4058';
    g.font = `600 11px ${FONT}`;
    g.fillText('일요일 저녁 7시 50분', w - 150, 64);
  });
  // the telephone company's north screen: painted walls, fat strokes that cross and run
  p.put('gb_spray', 400, 260, (g, w, h) => {
    const r = rng(41), C = ['#a65a3c', '#c49a4c', '#5f8a6a', '#7a4f78', '#4a7c8c', '#b5646c'];
    g.fillStyle = '#5a4038';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 13; j++) for (let i = -1; i < 9; i++) (g.fillStyle = C[Math.floor(r() * 6)]), (g.globalAlpha = 0.16 + r() * 0.22), g.fillRect(i * 50 + (j % 2) * 25, j * 20, 48, 18);
    g.lineCap = 'round';
    for (let i = 0; i < 16; i++) {
      const x = 20 + i * 25, y = h * (0.3 + 0.35 * r());
      for (const [lw, c, a] of [[26, '#2c2426', 0.8], [19, C[i % 6], 0.95], [5, '#d8ccb4', 0.7]] as const) {
        g.globalAlpha = a;
        g.strokeStyle = c;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(x, y - 46);
        g.bezierCurveTo(x + 52, y - 60, x - 34, y + 34, x + 26 + (i % 3) * 8, y + 50);
        g.stroke();
      }
      g.globalAlpha = 0.6;
      g.fillStyle = C[i % 6];
      g.fillRect(x + 20, y + 50, 4, 20 + r() * 46);
    }
    g.globalAlpha = 1;
  });
  // a ministry's flag: a round badge of our own on white
  // the church's own flag: a white cloth, a round field with a plain cross
  p.put('mo_flag', 90, 62, (g, w, h) => {
    g.fillStyle = '#c6c8c6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#4d6486';
    g.beginPath();
    g.arc(w / 2, h / 2, h * 0.34, 0, 7);
    g.fill();
    g.fillStyle = '#d2d2cc';
    g.fillRect(w / 2 - 2.5, h * 0.24, 5, h * 0.52);
    g.fillRect(w / 2 - 11, h * 0.38, 22, 5);
  });
  p.put('gb_gov', 180, 120, (g, w, h) => {
    g.fillStyle = '#dedcd6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c5072';
    g.beginPath();
    g.arc(w / 2, h / 2, 26, 0, 7);
    g.fill();
    g.fillStyle = '#cfcabc';
    for (let i = 0; i < 5; i++) g.fillRect(w / 2 - 15 + i * 7, h / 2 - 13 + Math.abs(i - 2) * 4, 3, 26 - Math.abs(i - 2) * 8);
  });
  // the national flag
  p.put('taegeuk', 180, 120, (g, w, h) => {
    g.fillStyle = '#dedcd6';
    g.fillRect(0, 0, w, h);
    const a = Math.atan2(2, 3), R = h / 4, cx = w / 2, cy = h / 2;
    g.save();
    g.translate(cx, cy);
    g.save();
    g.rotate(a);
    g.fillStyle = '#24477c';
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
    g.fillStyle = '#b8323c';
    g.beginPath();
    g.arc(0, 0, R, Math.PI, 0);
    g.arc(R / 2, 0, R / 2, 0, Math.PI, true);
    g.arc(-R / 2, 0, R / 2, 0, Math.PI);
    g.fill();
    g.restore();
    const tri = (t: number, bars: number[]) => {
      g.save();
      g.rotate(t);
      g.translate(R * 1.9, 0);
      g.fillStyle = '#26262a';
      bars.forEach((b, i) => {
        const x = (i - 1) * R * 0.24 - R * 0.08;
        if (b) g.fillRect(x, -R * 0.5, R * 0.17, R);
        else g.fillRect(x, -R * 0.5, R * 0.17, R * 0.46), g.fillRect(x, R * 0.04, R * 0.17, R * 0.46);
      });
      g.restore();
    };
    tri(Math.PI + a, [1, 1, 1]);
    tri(a, [0, 0, 0]);
    tri(-a, [0, 1, 0]);
    tri(Math.PI - a, [1, 0, 1]);
    g.restore();
  });
  // 신문로: two banners of the museum of the city, three films that never were
  const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, c: string, w = 800, al: CanvasTextAlign = 'left', max?: number) => { g.font = `${w} ${px}px ${FONT}`, (g.fillStyle = c), (g.textAlign = al), (g.textBaseline = 'middle'), g.fillText(s, x, y, max); };
  p.put('gw_hist1', 420, 350, (g, w, h) => {
    g.fillStyle = '#3f7a68', g.fillRect(0, 0, w, h);
    const r = rng(5); for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.52 + r() * 0.42), s = 14 + r() * 26; g.fillStyle = ['#d9c48a', '#a4503c', '#e7ddc4', '#2c5548'][i % 4], g.beginPath(), g.moveTo(x - s, y), g.quadraticCurveTo(x, y - s * 0.7, x + s, y), g.lineTo(x + s * 0.8, y + 6), g.lineTo(x - s * 0.8, y + 6), g.fill(), g.fillRect(x - s * 0.62, y + 6, s * 1.24, s * 0.6); }
    txt(g, '골목의', 30, 62, 66, '#efe2b6', 900), txt(g, '시간', 30, 134, 74, '#efe2b6', 900), txt(g, '특별전', w - 28, 46, 24, '#efe2b6', 700, 'right'), txt(g, '기획전시실', w - 28, 76, 18, '#dfe8dc', 600, 'right');
  });
  p.put('gw_hist2', 250, 390, (g, w, h) => {
    g.fillStyle = '#c9c6bd', g.fillRect(0, 0, w, h), (g.fillStyle = '#9aa09c'), g.fillRect(0, h * 0.62, w, h * 0.38), (g.fillStyle = '#4d5a58');
    for (let i = 0; i < 9; i++) g.fillRect(i * 30 - 6, h * (0.5 + 0.05 * ((i * 5) % 4)), 24, h * 0.3); g.fillStyle = '#2d3836', g.fillRect(w * 0.1, h * 0.78, w * 0.8, 26), (g.fillStyle = '#d8cfa8'); for (let i = 0; i < 7; i++) g.fillRect(w * 0.14 + i * 25, h * 0.79, 16, 12);
    txt(g, '그때', 22, 58, 54, '#31453f', 900), txt(g, '그 거리', 22, 118, 54, '#31453f', 900), txt(g, '상설전시 무료', 22, 166, 20, '#4a4a46', 700);
  });
  const film = (id: string, t1: string, t2: string, a: string, b: string, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => p.put(id, 210, 315, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, a), q.addColorStop(1, b), (g.fillStyle = q), g.fillRect(0, 0, w, h), draw(g, w, h), txt(g, t1, w / 2, h * 0.78, 34, '#ece6d8', 900, 'center', w - 20), txt(g, t2, w / 2, h * 0.89, 15, '#d8d2c6', 600, 'center', w - 24); });
  film('gw_film1', '새벽 네 시의 등대', '예술영화관 단독 개봉', '#1d2a3c', '#0d1118', (g, w, h) => { g.fillStyle = 'rgba(232,214,150,0.35)', g.beginPath(), g.moveTo(w * 0.5, h * 0.28), g.lineTo(0, h * 0.1), g.lineTo(0, h * 0.34), g.fill(), (g.fillStyle = '#c9c2b2'), g.beginPath(), g.moveTo(w * 0.44, h * 0.28), g.lineTo(w * 0.56, h * 0.28), g.lineTo(w * 0.6, h * 0.66), g.lineTo(w * 0.4, h * 0.66), g.fill(); });
  film('gw_film2', '여름의 기척', '감독과의 대화 토요일', '#58724e', '#26362c', (g, w, h) => { const r = rng(9); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${150 + r() * 60},${170 + r() * 50},110,0.5)`, g.beginPath(), g.ellipse(r() * w, r() * h * 0.62, 12, 5, r() * 3, 0, 7), g.fill(); } g.fillStyle = '#22302a', g.beginPath(), g.arc(w * 0.5, h * 0.4, 26, 0, 7), g.fill(), g.fillRect(w * 0.38, h * 0.47, w * 0.24, h * 0.2); });
  film('gw_film3', '건반 위의 눈', '다시 보는 명작', '#8a8c94', '#33363e', (g, w, h) => { for (let i = 0; i < 7; i++) (g.fillStyle = '#dedcd4'), g.fillRect(16 + i * 26, h * 0.42, 23, h * 0.24), i % 7 !== 2 && i < 6 && ((g.fillStyle = '#17181c'), g.fillRect(33 + i * 26, h * 0.42, 13, h * 0.14)); const r = rng(4); g.fillStyle = '#f0eee8'; for (let i = 0; i < 70; i++) g.fillRect(r() * w, r() * h * 0.66, 3, 3); });
}
