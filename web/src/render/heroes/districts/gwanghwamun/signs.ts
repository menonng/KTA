// 광화문·세종대로·서촌·북촌: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
// All of it is drawn for the game; none of it follows what was on the screens in the photographs.
import type { SignPage } from '../../mats';
import { rng } from '../../kit';

export const PAGE: [number, number] = [2048, 1024];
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
      big.forEach((t, i) => g.fillText(t, w / 2, h * 0.14 + i * s * 1.12));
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
  ban('ban_art', 170, 512, '#d9d6cc', '#2d3a38', ['모양', '과', '무늬'], '한빛미술관 겨울 전시', (g, w, h) => {
    const C = ['#a8443c', '#3f7a60'], r = rng(8);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = C[i % 2];
      const x = w * (0.08 + (i % 2) * 0.44), y = h * (0.42 + Math.floor(i / 2) * 0.062), a = w * (0.2 + r() * 0.2);
      g.beginPath();
      if (r() > 0.5) g.roundRect(x, y, a, h * 0.05, 12);
      else g.arc(x + a / 2, y + h * 0.025, h * 0.027, 0, 7);
      g.fill();
    }
  });
  ban('ban_shop', 220, 300, '#2f3438', '#e6e0d2', ['빛을', '입다'], '면세 1–5층', (g, w, h) => {
    const q = g.createLinearGradient(0, h * 0.4, w, h * 0.9);
    q.addColorStop(0, '#8a6f58');
    q.addColorStop(1, '#c9b08c');
    g.fillStyle = q;
    g.beginPath();
    g.ellipse(w / 2, h * 0.66, w * 0.26, h * 0.2, 0.3, 0, 7);
    g.fill();
  });
  p.put('ad_roof', 420, 176, (g, w, h) => {
    g.fillStyle = '#1f2a34';
    g.fillRect(0, 0, w, h);
    const q = g.createLinearGradient(w * 0.5, 0, w, h);
    q.addColorStop(0, '#4d7f8c');
    q.addColorStop(0.5, '#a07f58');
    q.addColorStop(1, '#7c4a56');
    g.fillStyle = q;
    g.beginPath();
    g.roundRect(w * 0.56, h * 0.18, w * 0.38, h * 0.6, 6);
    g.fill();
    g.fillStyle = '#cfccc2';
    g.font = `800 40px ${FONT}`;
    g.fillText('더 밝은', 26, 74);
    g.fillText('거실', 26, 122);
    g.font = `700 17px ${FONT}`;
    g.fillText('LZ전자', 28, 154);
  });
  // pierced sheet: twelve by eight square holes, some with light glass behind them
  p.put('holes', 192, 128, (g, w, h) => {
    const r = rng(5);
    g.fillStyle = '#766244';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6a583c';
    for (let i = 0; i < 12; i += 3) g.fillRect(i * 16, 0, 1, h);
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++) {
        g.fillStyle = r() > 0.85 ? '#8f8a78' : '#2b2824';
        g.fillRect(i * 16 + 4.5, j * 16 + 4, 7, 7.5);
      }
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
  // indoors: a board of drinks, shelves of small goods (as the shops of trades.ts ask for)
  p.put('menu', 300, 110, (g, w, h) => {
    g.fillStyle = '#2a2622';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e8dcc4';
    g.font = `700 13px ${FONT}`;
    ['아메리카노 4.5', '라떼 5.0', '콩국 5.5', '유자차 5.5', '보리빵 3.8', '식혜 4.8', '매실에이드 6.0', '오늘의 커피 4.0'].forEach((t, i) => g.fillText(t, 14 + (i % 2) * 148, 26 + Math.floor(i / 2) * 23));
  });
  for (const [id, C] of [['g_beauty', ['#c9a6a0', '#e2d6c8', '#8fa79a', '#b9a3b8']], ['g_game', ['#8c5a44', '#5b7286', '#c2a25e', '#6f7f66']], ['g_bakery', ['#c08a4e', '#a86a38', '#d8b47c', '#8f5a34']]] as const)
    p.put(id, 256, 160, (g, w, h) => {
      const r = rng(id.length * 7);
      for (let j = 0; j < 4; j++)
        for (let x = 2; x < w - 8; ) {
          const bw = 6 + r() * 10, bh = h * (0.1 + r() * 0.12);
          g.fillStyle = C[Math.floor(r() * 4)];
          g.beginPath();
          g.roundRect(x, h * ((j + 1) / 4) - bh - 1, bw, bh, id === 'g_bakery' ? 5 : 1.5);
          g.fill();
          x += bw + 2;
        }
    });
  // a shrub as seen from the side, cut out (Kit.shrub)
  p.put('shrub', 256, 220, (g, w, h) => {
    const r = rng(37);
    const B = Array.from({ length: 17 }, (_, i) => (i < 6 ? [w * (0.17 + 0.132 * i), h * (0.83 + 0.03 * r()), w * 0.13] : [w * (0.24 + 0.52 * r()), h * (0.24 + 0.44 * r()), w * (0.09 + 0.09 * r())]));
    for (let i = 0; i < 4200; i++) {
      const [bx, by, br] = B[Math.floor(r() * B.length)], a = r() * 6.283, q = Math.pow(r(), 0.7);
      const x = bx + Math.cos(a) * q * br, y = by + Math.sin(a) * q * br * 0.8, lit = 1 - y / h, z = 2 + r() * 3.4;
      const c = r() < 0.08 ? [112, 104, 48] : [26 + 34 * lit + r() * 14, 44 + 42 * lit + r() * 16, 20 + 12 * lit];
      g.fillStyle = `rgb(${c.map((v) => Math.round(v)).join(',')})`;
      g.beginPath();
      g.ellipse(x, y, z, z * 0.5, r() * 3.14, 0, 7);
      g.fill();
    }
  });
}
