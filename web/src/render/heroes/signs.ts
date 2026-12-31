// The signs, posters and screens of the hand-built buildings, drawn on one page. Names after
// docs/brand-bible.md: parody names for chains, kinds of trade for the rest.
import type { Draw, SignPage } from './mats';
import { rng } from './kit';

/** The words on a poster: a big one and a small one under it, from the left edge. */
function words(g: CanvasRenderingContext2D, w: number, h: number, big: string, small: string, ink: string, y = 0.12, px = 0.12) {
  let s = h * px;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  g.fillStyle = ink;
  g.font = `900 ${s}px Pretendard, "Noto Sans KR", sans-serif`;
  s *= Math.min(1, (w * 0.86) / g.measureText(big).width);
  g.font = `900 ${s}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillText(big, w * 0.07, h * y + s * 0.2);
  g.font = `600 ${s * 0.4}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillText(small, w * 0.075, h * y + s * 1.02);
}

/** Colours along a line, as a fill. */
const blend = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, ...c: [number, string][]) => {
  const v = g.createLinearGradient(x0, y0, x1, y1);
  for (const [t, q] of c) v.addColorStop(t, q);
  return v;
};

/** A cosmetics poster: the thing itself on a plinth, light from the left. */
const thing = (kind: 'scent' | 'tint' | 'cream', big: string, small: string, ground: [string, string], ink: string): Draw => (g, w, h) => {
  const r = rng(kind.length * 31 + 7), base = h * 0.84, cx = w * 0.52;
  g.fillStyle = blend(g, 0, 0, w * 0.4, h, [0, ground[1]], [1, ground[0]]);
  g.fillRect(0, 0, w, h);
  // the light of a window on the wall, slanting
  g.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(w * (0.08 + i * 0.3), h * 0.3);
    g.lineTo(w * (0.28 + i * 0.3), h * 0.3);
    g.lineTo(w * (0.46 + i * 0.3), h * 0.78);
    g.lineTo(w * (0.26 + i * 0.3), h * 0.78);
    g.fill();
  }
  // the plinth
  g.fillStyle = blend(g, 0, 0, w, 0, [0, 'rgba(255,255,255,0.65)'], [0.4, 'rgba(255,255,255,0.35)'], [1, 'rgba(60,30,30,0.25)']);
  g.fillRect(w * 0.1, base, w * 0.84, h * 0.2);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.beginPath();
  g.ellipse(cx, base, w * 0.42, h * 0.035, 0, 0, 7);
  g.fill();
  const shadow = (x: number, q: number) => {
    g.fillStyle = 'rgba(50,22,24,0.28)';
    g.beginPath();
    g.ellipse(x + q * 0.5, base + h * 0.008, q * 1.25, h * 0.017, 0, 0, 7);
    g.fill();
  };
  const can = (x: number, y: number, bw: number, bh: number, dark: string, mid: string, lit: string) => {
    g.fillStyle = blend(g, x, 0, x + bw, 0, [0, dark], [0.16, lit], [0.32, mid], [0.72, mid], [0.9, dark], [1, mid]);
    g.beginPath();
    g.roundRect(x, y, bw, bh, Math.min(6, bw * 0.12));
    g.fill();
  };
  if (kind === 'scent') {
    shadow(cx, w * 0.24);
    can(cx - w * 0.23, h * 0.5, w * 0.46, h * 0.34, '#a8543f', '#f0a894', '#ffe9df');
    can(cx - w * 0.19, h * 0.6, w * 0.38, h * 0.215, '#c4583c', '#ee8a66', '#ffd0b8');
    can(cx - w * 0.07, h * 0.455, w * 0.14, h * 0.05, '#8a6a2e', '#d8b464', '#fff2c8');
    can(cx - w * 0.115, h * 0.375, w * 0.23, h * 0.085, '#7e5a28', '#cfa552', '#fff0c0');
    g.fillStyle = '#fff6ee';
    g.fillRect(cx - w * 0.12, h * 0.65, w * 0.24, h * 0.085);
    g.fillStyle = '#8a4030';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `700 ${h * 0.048}px Pretendard, "Noto Sans KR", sans-serif`;
    g.fillText('봄 빛', cx, h * 0.693);
    // petals about it
    for (let i = 0; i < 34; i++) {
      g.fillStyle = ['#fbd9d2', '#f4b4a8', '#fff0ea'][i % 3];
      g.beginPath();
      const low = i < 16;
      g.ellipse(r() * w, low ? base + r() * h * 0.05 : h * (0.32 + r() * 0.45), w * 0.026, w * 0.015, r() * 3.1, 0, 7);
      g.fill();
    }
  } else if (kind === 'tint') {
    const C: [string, string, string][] = [['#7c1c30', '#c23a52', '#f4a0ac'], ['#8c2f22', '#d65a40', '#ffb89c'], ['#6a1c44', '#a83a70', '#e89cc0']];
    C.forEach(([d, m, l], i) => {
      const x = w * (0.2 + i * 0.25), t = h * (i === 1 ? 0.36 : 0.43), q = w * 0.13;
      shadow(x + q / 2, q * 0.6);
      can(x, t + h * 0.2, q, base - t - h * 0.2, d, m, l);
      can(x, t, q, h * 0.205, '#3a3034', '#7c6e72', '#f4eef0');
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.save();
      g.translate(x + q * 0.56, base - h * 0.03);
      g.rotate(-Math.PI / 2);
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.font = `800 ${q * 0.42}px Pretendard, sans-serif`;
      g.fillText('TINT', 0, 0);
      g.restore();
      // a swipe of it on the plinth
      g.strokeStyle = m;
      g.lineWidth = h * 0.02;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - q * 0.2, base + h * 0.085);
      g.quadraticCurveTo(x + q * 0.6, base + h * 0.055, x + q * 1.3, base + h * 0.09);
      g.stroke();
    });
  } else {
    shadow(cx, w * 0.32);
    can(cx - w * 0.31, h * 0.62, w * 0.62, h * 0.22, '#5d8794', '#b7d6dd', '#ffffff');
    can(cx - w * 0.32, h * 0.52, w * 0.64, h * 0.105, '#8f9a9e', '#e6ebec', '#ffffff');
    g.fillStyle = '#2f5662';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 ${h * 0.05}px Pretendard, "Noto Sans KR", sans-serif`;
    g.fillText('물빛', cx, h * 0.725);
    // water thrown up round it
    for (let i = 0; i < 60; i++) {
      const a = Math.PI * (1.02 + 0.96 * r()), q = w * (0.34 + 0.2 * r()), x = cx + Math.cos(a) * q, y = h * 0.66 + Math.sin(a) * q * 0.95, z = w * (0.006 + 0.022 * r() * r());
      g.fillStyle = blend(g, x - z, y - z, x + z, y + z, [0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(150,200,214,0.75)'], [1, 'rgba(60,120,140,0.7)']);
      g.beginPath();
      g.arc(x, y, z, 0, 7);
      g.fill();
    }
  }
  words(g, w, h, big, small, ink);
};

/** A drama's poster: two people on a bridge at dusk, the town's lights along the river behind them. */
const drama = (title: string, sub: string): Draw => (g, w, h) => {
  const r = rng(12), lineY = h * 0.62;
  g.fillStyle = blend(g, 0, 0, 0, lineY, [0, '#3c4f7c'], [0.45, '#8f7ea6'], [0.8, '#eaa58a'], [1, '#fbdca6']);
  g.fillRect(0, 0, w, lineY);
  g.fillStyle = blend(g, 0, lineY, 0, h, [0, '#c98f82'], [0.3, '#5f5a80'], [1, '#1d2238']);
  g.fillRect(0, lineY, w, h);
  for (let i = 0; i < 9; i++) {
    g.fillStyle = `rgba(255,226,196,${0.1 + r() * 0.16})`;
    g.beginPath();
    g.ellipse(r() * w, h * (0.2 + r() * 0.3), w * (0.14 + r() * 0.2), h * (0.008 + r() * 0.012), 0, 0, 7);
    g.fill();
  }
  for (const [c, a, b] of [['#7d6f92', 0.05, 0.09], ['#4a4668', 0.02, 0.15]] as const)
    for (let x = 0; x < w; ) {
      const q = 7 + r() * 17, t = h * (a + r() * (b - a));
      g.fillStyle = c;
      g.fillRect(x, lineY - t, q, t);
      for (let i = 0; i < 7; i++) {
        g.fillStyle = 'rgba(255,214,140,0.9)';
        if (r() < 0.55) g.fillRect(x + 1.5 + r() * (q - 4), lineY - r() * t, 1.8, 1.8);
      }
      x += q + r() * 3;
    }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(255,206,138,${0.12 + r() * 0.3})`;
    g.fillRect(r() * w, lineY + r() * h * 0.12, 2, 6 + r() * 22);
  }
  // the rail, and the two of them at it, seen from behind against the light
  const body = (x: number, s: number, coat: string, hair: string, long: boolean) => {
    const foot = h * 0.985, H = h * 0.52 * s, top = foot - H, q = H * 0.066;
    g.fillStyle = '#171a28';
    g.fillRect(x - H * 0.062, foot - H * 0.42, H * 0.052, H * 0.42);
    g.fillRect(x + H * 0.012, foot - H * 0.42, H * 0.052, H * 0.42);
    g.fillStyle = coat;
    g.beginPath();
    g.moveTo(x - H * 0.045, top + H * 0.145);
    g.quadraticCurveTo(x - H * 0.125, top + H * 0.16, x - H * 0.13, top + H * 0.25);
    g.lineTo(x - H * 0.115, foot - H * (long ? 0.26 : 0.4));
    g.lineTo(x + H * 0.115, foot - H * (long ? 0.26 : 0.4));
    g.lineTo(x + H * 0.13, top + H * 0.25);
    g.quadraticCurveTo(x + H * 0.125, top + H * 0.16, x + H * 0.045, top + H * 0.145);
    g.fill();
    g.fillStyle = '#c99a7c';
    g.fillRect(x - H * 0.022, top + H * 0.1, H * 0.044, H * 0.05);
    g.fillStyle = hair;
    g.beginPath();
    g.ellipse(x, top + q * 1.1, q * 0.86, q * 1.1, 0, 0, 7);
    g.fill();
    if (long) {
      g.beginPath();
      g.moveTo(x - q * 0.92, top + q);
      g.quadraticCurveTo(x - q * 1.25, top + H * 0.22, x - q * 0.7, top + H * 0.25);
      g.lineTo(x + q * 0.7, top + H * 0.25);
      g.quadraticCurveTo(x + q * 1.25, top + H * 0.22, x + q * 0.92, top + q);
      g.fill();
    }
    // the light's edge on the shoulder
    g.strokeStyle = 'rgba(255,214,160,0.75)';
    g.lineWidth = Math.max(1.2, H * 0.008);
    g.beginPath();
    g.moveTo(x + H * 0.05, top + H * 0.148);
    g.quadraticCurveTo(x + H * 0.12, top + H * 0.162, x + H * 0.128, top + H * 0.25);
    g.lineTo(x + H * 0.114, foot - H * 0.42);
    g.stroke();
  };
  body(w * 0.38, 1, '#38435e', '#14131a', false);
  body(w * 0.64, 0.91, '#b9694e', '#2a1c18', true);
  g.fillStyle = '#10131f';
  g.fillRect(0, h * 0.79, w, h * 0.012);
  for (let x = 4; x < w; x += 15) g.fillRect(x, h * 0.79, 2.4, h * 0.21);
  words(g, w, h, title, sub, '#fff8ea', 0.1, 0.115);
};

/** A film sheet for a cinema's wall. */
const film = (seed: number, title: string): Draw => (g, w, h) => {
  const r = rng(seed);
  g.fillStyle = '#151a22';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(${90 + r() * 120},${80 + r() * 70},${60 + r() * 60},${0.05 + r() * 0.12})`;
    g.beginPath();
    g.arc(r() * w, r() * h, h * (0.1 + r() * 0.35), 0, 7);
    g.fill();
  }
  for (const [x, s] of [[0.3, 1], [0.52, 1.12], [0.74, 0.96]] as const) {
    const y = h * 0.42, a = h * 0.1 * s;
    g.fillStyle = '#0a0c10';
    g.beginPath();
    g.ellipse(w * x, y, a * 0.72, a, 0, 0, 7);
    g.fill();
    g.beginPath();
    g.moveTo(w * x - a * 1.9, h * 0.82);
    g.quadraticCurveTo(w * x - a * 1.7, y + a * 1.2, w * x, y + a * 0.8);
    g.quadraticCurveTo(w * x + a * 1.7, y + a * 1.2, w * x + a * 1.9, h * 0.82);
    g.fill();
  }
  g.fillStyle = '#efe9da';
  g.textAlign = 'center';
  g.font = `900 ${h * 0.09}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillText(title, w / 2, h * 0.9);
};

export const PAGE: [number, number] = [2048, 3072];
export function drawSigns(p: SignPage) {
  const W = '#f4f3ef', K = '#22252a';
  // 양화로
  p.text('bank', '너희은행', 60, W, { bg: '#24427c', pad: 20 });
  p.text('mc', '맥로날드', 62, '#f0b428', { bg: '#a32a24', pad: 16 });
  p.text('pc', 'PC방 3F', 48, W, { bg: '#2c3e8c', pad: 14 });
  p.text('song', '노래연습장', 48, W, { bg: '#7d2a52', pad: 14 });
  p.text('hof', '호프 2F', 48, K, { bg: '#e2b53c', pad: 14 });
  // 홍익로, 와우산로
  p.text('mwo_v', 'MWOSINSA BEAUTY', 40, W, { bg: '#c2674f', pad: 12, vertical: true });
  p.text('book1', '골목서점', 60, W);
  p.text('book2', '새 책 헌 책', 44, W);
  p.text('rent', '임대', 60, '#b8322c', { bg: '#f0e7b8', pad: 10 });
  // pictures
  // the big screen over 양화로: a cold drink on a bar at night, bottle, plate and town lights behind
  p.put('ad_drink', 384, 500, (g, w, h) => {
    const r = rng(505), bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0f1420');
    bg.addColorStop(0.62, '#1e1a26');
    bg.addColorStop(0.74, '#3a2016');
    bg.addColorStop(1, '#170d0a');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const glow = (x: number, y: number, q: number, c: string, a: number) => {
      const v = g.createRadialGradient(x, y, 0, x, y, q);
      v.addColorStop(0, c);
      v.addColorStop(0.7, c);
      v.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = a;
      g.fillStyle = v;
      g.beginPath();
      g.arc(x, y, q, 0, 7);
      g.fill();
      g.globalAlpha = 1;
    };
    // the town out of focus
    for (let i = 0; i < 46; i++) glow(r() * w, 150 + r() * 190, 7 + r() * 17, ['#e8a24a', '#f0c878', '#c8543c', '#5c86b8', '#e8dcc0'][Math.floor(r() * 5)], 0.1 + r() * 0.24);
    // the bar's top, lights lying in its varnish
    const bar = g.createLinearGradient(0, 372, 0, h);
    bar.addColorStop(0, '#7a4326');
    bar.addColorStop(0.12, '#4a2616');
    bar.addColorStop(1, '#1c0e09');
    g.fillStyle = bar;
    g.fillRect(0, 372, w, h - 372);
    for (let i = 0; i < 12; i++) {
      g.globalAlpha = 0.05 + r() * 0.1;
      g.fillStyle = '#ffce86';
      g.fillRect(r() * w, 374, 8 + r() * 26, 40 + r() * 80);
    }
    g.globalAlpha = 1;
    // the bottle: dark glass lit from behind, a cream label
    const bottle = () => {
      g.beginPath();
      g.moveTo(222, 412);
      g.lineTo(222, 236);
      g.bezierCurveTo(222, 200, 246, 196, 247, 164);
      g.lineTo(247, 118);
      g.lineTo(275, 118);
      g.lineTo(275, 164);
      g.bezierCurveTo(276, 196, 300, 200, 300, 236);
      g.lineTo(300, 412);
      g.quadraticCurveTo(261, 424, 222, 412);
      g.closePath();
    };
    const glass = g.createLinearGradient(222, 0, 300, 0);
    for (const [t, c] of [[0, '#1a0d06'], [0.14, '#a8622a'], [0.24, '#4a240e'], [0.62, '#7a3f18'], [0.86, '#c98238'], [1, '#1c0e07']] as [number, string][]) glass.addColorStop(t, c);
    g.fillStyle = glass;
    bottle();
    g.fill();
    g.fillStyle = '#c9a45e';
    g.fillRect(244, 104, 34, 18);
    const label = g.createLinearGradient(222, 0, 300, 0);
    label.addColorStop(0, '#8c8270');
    label.addColorStop(0.3, '#efe6d0');
    label.addColorStop(0.75, '#e4d9c0');
    label.addColorStop(1, '#7c7262');
    g.fillStyle = label;
    g.fillRect(222, 272, 78, 92);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#7a1f1c';
    g.font = '900 34px Pretendard, "Noto Sans KR", sans-serif';
    g.fillText('보리', 261, 306);
    g.fillStyle = '#4a4034';
    g.font = '700 12px Pretendard, sans-serif';
    g.fillText('BORI  0.0', 261, 338);
    g.fillStyle = 'rgba(255,236,200,0.55)';
    g.fillRect(229, 220, 4, 188);
    // the glass: amber, a head of foam, beads of water down it
    const cup = (y0: number, y1: number, in0: number, in1: number) => {
      g.beginPath();
      g.moveTo(66 + in0, y0);
      g.lineTo(190 - in0, y0);
      g.lineTo(190 - in1, y1);
      g.quadraticCurveTo(128, y1 + 12, 66 + in1, y1);
      g.closePath();
    };
    glow(128, 330, 130, '#e88a24', 0.28);
    const beer = g.createLinearGradient(66, 0, 190, 0);
    for (const [t, c] of [[0, '#8a4508'], [0.12, '#f0a22c'], [0.34, '#d97c12'], [0.7, '#f3ac34'], [0.9, '#ffd069'], [1, '#8f4a0c']] as [number, string][]) beer.addColorStop(t, c);
    g.fillStyle = beer;
    cup(240, 424, 1, 14);
    g.fill();
    g.fillStyle = '#f6ecd6';
    cup(214, 246, 0, 1);
    g.fill();
    for (let i = 0; i < 26; i++) {
      g.fillStyle = i % 3 ? '#fff8ea' : '#e8dabc';
      g.beginPath();
      g.arc(70 + i * 4.6, 214 + Math.sin(i * 1.9) * 4, 7 + r() * 5, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 150; i++) {
      const y = 256 + r() * 156, x = 78 + r() * 100;
      g.fillStyle = r() < 0.5 ? 'rgba(255,240,206,0.65)' : 'rgba(110,52,8,0.4)';
      g.beginPath();
      g.arc(x, y, 0.8 + r() * 1.9, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(255,250,236,0.5)';
    g.fillRect(82, 252, 6, 156);
    // a plate of something fried, skewers
    g.fillStyle = '#d8d2c6';
    g.beginPath();
    g.ellipse(318, 446, 88, 24, 0, 0, 7);
    g.fill();
    g.fillStyle = '#a9a294';
    g.beginPath();
    g.ellipse(318, 448, 70, 16, 0, 0, 7);
    g.fill();
    for (let i = 0; i < 26; i++) {
      g.fillStyle = ['#b8681e', '#d98a2e', '#8a4412', '#e8a848'][i % 4];
      g.beginPath();
      g.ellipse(268 + r() * 100, 440 - r() * 30, 13 + r() * 7, 9 + r() * 5, r() * 3, 0, 7);
      g.fill();
    }
    // the words
    g.textAlign = 'left';
    g.fillStyle = '#f6f2e8';
    g.font = '900 44px Pretendard, "Noto Sans KR", sans-serif';
    g.fillText('밤은 길고,', 26, 46);
    g.fillStyle = '#f3c342';
    g.fillText('잔은 차갑게.', 26, 92);
    g.fillStyle = 'rgba(246,242,232,0.75)';
    g.font = '600 13px Pretendard, "Noto Sans KR", sans-serif';
    g.fillText('무알코올 보리음료', 28, 128);
  });
  p.put('ad_tour', 260, 420, drama('좋은 날', '새 드라마, 매주 금토 밤'));
  // the outer screen of a folding telephone: two lenses, the hour, a hill at dusk; and the inside of its other half
  p.put('ad_phone', 300, 330, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [t, c] of [[0, '#26345e'], [0.45, '#8a6f9c'], [0.7, '#e79a78'], [1, '#f6d3a0']] as [number, string][]) sky.addColorStop(t, c);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fbe6b8';
    g.beginPath();
    g.arc(204, 206, 27, 0, 7);
    g.fill();
    const r = rng(77), hill = (y: number, a: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) g.lineTo(x, y - Math.sin(x * 0.012 + a) * 26 - Math.sin(x * 0.05 + a * 3) * 6);
      g.lineTo(w, h);
      g.fill();
    };
    hill(236, 0.4, '#8d6a86');
    hill(262, 2.1, '#5d4a72');
    // the tower on it
    g.fillStyle = '#43375e';
    g.fillRect(104, 158, 5, 80);
    g.fillRect(98, 184, 17, 10);
    g.fillRect(105.5, 128, 2, 34);
    hill(292, 4.0, '#322a50');
    for (let i = 0; i < 70; i++) {
      g.fillStyle = ['#ffd98c', '#ffb870', '#fff0cc'][i % 3];
      g.fillRect(r() * w, 292 + r() * 34, 2.4, 2);
    }
    for (const x of [44, 104]) {
      g.fillStyle = '#0b0c10';
      g.beginPath();
      g.arc(x, 48, 23, 0, 7);
      g.fill();
      g.strokeStyle = '#8b8f98';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#27345a';
      g.beginPath();
      g.arc(x - 4, 44, 8, 0, 7);
      g.fill();
    }
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffffff';
    g.font = '700 54px Pretendard, sans-serif';
    g.fillText('10:28', 284, 50);
    g.font = '600 16px Pretendard, "Noto Sans KR", sans-serif';
    g.fillText('11월 5일 목요일', 284, 90);
  });
  p.put('ad_fold', 150, 165, (g, w, h) => {
    const v = g.createLinearGradient(0, 0, w, h);
    for (const [t, c] of [[0, '#d98a3a'], [0.5, '#b7502e'], [1, '#4d2438']] as [number, string][]) v.addColorStop(t, c);
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = `rgba(255,226,180,${0.5 - i * 0.07})`;
      g.lineWidth = 7 - i;
      g.beginPath();
      g.arc(w * 0.72, h * 0.3, 18 + i * 17, 0, 7);
      g.stroke();
    }
  });
  p.put('ad_face1', 200, 300, thing('scent', 'GLOW', '새 향수 봄 빛', ['#d98f80', '#f8dfd2'], '#fffaf6'));
  p.put('ad_face2', 200, 300, thing('tint', 'TINT', '세 가지 새 색', ['#c4808e', '#f4d8d6'], '#fffafa'));
  p.put('ad_face3', 200, 300, thing('cream', 'CARE', '물빛 크림', ['#7fb0be', '#dff0f2'], '#1f3f4a'));
  p.put('film_wall', 408, 504, thing('scent', 'GLOW', '새 향수 봄 빛', ['#d98f80', '#f8dfd2'], '#fffaf6'));
  p.put('film1', 200, 280, film(3, '새벽 열차'));
  p.put('film2', 200, 280, film(9, '강 건너'));
  // what hangs and stands in the shops and on the piers (corner.ts)
  const type = (g: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, fill: string, o: { w?: number; max?: number; al?: CanvasTextAlign; font?: string } = {}) => {
    g.font = `${o.w ?? 800} ${px}px ${o.font ?? 'Pretendard, "Noto Sans KR", sans-serif'}`;
    g.fillStyle = fill;
    g.textAlign = o.al ?? 'left';
    g.textBaseline = 'middle';
    g.fillText(t, x, y, o.max);
  };
  p.put('menu', 512, 100, (g, w, h) => {
    g.fillStyle = '#2a211c';
    g.fillRect(0, 0, w, h);
    const r = rng(7), item = ['아메리카노', '카페라떼', '바닐라라떼', '콜드브루', '자몽에이드', '녹차라떼', '치즈케이크', '크루아상', '베이글'];
    for (let c = 0; c < 4; c++) {
      g.fillStyle = c === 1 ? '#7a1f22' : '#3a2e27';
      g.fillRect(c * 128 + 4, 4, 120, h - 8);
      if (c % 2) {
        g.fillStyle = ['#c98f55', '#8a4a30'][c >> 1];
        g.beginPath();
        g.ellipse(c * 128 + 64, 40, 30, 24, 0, 0, 7);
        g.fill();
        type(g, item[6 + (c >> 1)], c * 128 + 64, 82, 14, '#f3e7d2', { al: 'center' });
      } else for (let i = 0; i < 6; i++) type(g, item[(i + c) % 9], c * 128 + 12, 16 + i * 14, 11, '#efe3cf', { w: 600 }), type(g, (4 + r() * 3).toFixed(1), c * 128 + 116, 16 + i * 14, 11, '#efc98a', { al: 'right', w: 600 });
    }
  });
  p.put('film_sea', 680, 592, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h);
    s.addColorStop(0, '#0d1b33');
    s.addColorStop(0.55, '#24456e');
    s.addColorStop(0.72, '#5b86ad');
    s.addColorStop(1, '#12304f');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    const r = rng(41);
    for (let i = 0; i < 260; i++) {
      const y = h * (0.7 + 0.3 * r()), l = 12 + (y / h - 0.65) * 220 * r();
      g.fillStyle = `rgba(${170 + r() * 80},${200 + r() * 50},230,${0.05 + r() * 0.16})`;
      g.fillRect(r() * w - l / 2, y, l, 1 + (y / h - 0.65) * 6);
    }
    g.fillStyle = '#0a1220';
    g.beginPath();
    g.moveTo(w * 0.56, h * 0.74);
    g.lineTo(w * 0.94, h * 0.74);
    g.lineTo(w * 0.88, h * 0.8);
    g.lineTo(w * 0.6, h * 0.8);
    g.fill();
    g.fillRect(w * 0.7, h * 0.62, w * 0.12, h * 0.12);
    g.fillRect(w * 0.755, h * 0.48, 4, h * 0.14);
    type(g, '겨울 항해', w * 0.08, h * 0.24, h * 0.17, '#f2f4f2', { w: 900 });
    type(g, 'THE WINTER CROSSING', w * 0.085, h * 0.365, h * 0.042, '#c9d6e2', { w: 600 });
    type(g, '1월 대개봉', w * 0.08, h * 0.92, h * 0.085, '#f2f4f2', { w: 900 });
  });
  p.put('plate_fin', 180, 60, (g, w, h) => {
    g.fillStyle = '#dbe2ea';
    g.fillRect(0, 0, w, h);
    type(g, '서교동 종합금융센터', w / 2, 20, 17, '#27303c', { al: 'center', w: 600 });
    type(g, '입구 (2F) →', w / 2, 44, 15, '#27303c', { al: 'center', w: 600 });
  });
  p.put('plate_hours', 180, 60, (g, w, h) => {
    g.fillStyle = '#dbe2ea';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#17181c';
    g.fillRect(12, 14, 62, 34);
    type(g, '9-6', 43, 32, 22, '#f0a63c', { al: 'center' });
    type(g, '영업시간', 126, 20, 15, '#27303c', { al: 'center', w: 600 });
    type(g, '9am - 6pm', 126, 42, 15, '#27303c', { al: 'center', w: 600 });
  });
  p.put('ticker', 640, 32, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, '#e0461e');
    s.addColorStop(0.5, '#f08a24');
    s.addColorStop(1, '#d92f3c');
    g.fillStyle = s;
    g.fillRect(0, 0, w, h);
    type(g, 'WELCOME / BASE CAMP / PC CAFE / CONSOLE / SNACK / GOODS / OPEN /', 8, h / 2 + 1, 19, '#fff6ea', { max: w - 16 });
  });
  p.put('camp_sub', 320, 20, (g, w, h) => {
    g.fillStyle = '#d2202a';
    g.fillRect(0, 0, w, h);
    type(g, 'E-SPORTS · GAMING · FOOD · SHOP  B1', w / 2, h / 2 + 1, 15, '#ffffff', { al: 'center', max: w - 12 });
  });
  p.put('town', 300, 48, (g, w, h) => {
    g.fillStyle = '#0d0f10';
    g.fillRect(0, 0, w, h);
    const r = rng(3);
    g.lineWidth = 1.5;
    for (let i = 0; i < 46; i++) {
      g.strokeStyle = `rgba(210,220,215,${0.25 + r() * 0.5})`;
      g.beginPath();
      g.arc(r() * w, r() * h, 3 + r() * 9, r() * 6, r() * 6 + 4);
      g.stroke();
    }
    type(g, 'HONGDAE TOWN', w / 2, h / 2 + 1, 31, '#0d0f10', { al: 'center', w: 900, max: w - 30 });
    g.lineWidth = 3;
    g.strokeStyle = '#37d6a0';
    g.strokeText('HONGDAE TOWN', w / 2, h / 2 + 1, w - 30);
  });
  p.put('neon_town', 512, 92, (g, w, h) => {
    g.lineJoin = 'round';
    for (const [t, y, px] of [['MOON', h * 0.3, 40], ['HONGDAE TOWN', h * 0.68, 50]] as const) {
      g.font = `900 ${px}px Pretendard, sans-serif`;
      g.textBaseline = 'middle';
      g.lineWidth = 3;
      g.strokeStyle = '#f4fbff';
      g.strokeText(t, t === 'MOON' ? w * 0.14 : w * 0.06, y, w * 0.9);
    }
  });
  p.put('mural', 420, 300, (g, w, h) => {
    g.fillStyle = '#e8963c';
    g.fillRect(0, 0, w, h);
    const r = rng(29), C = ['#2f5b46', '#c9502c', '#f3c65a', '#20303a', '#f4e3c4', '#8aa04a'];
    for (let i = 0; i < 34; i++) {
      g.fillStyle = C[Math.floor(r() * C.length)];
      g.beginPath();
      const x = r() * w, y = r() * h * 0.8, a = 16 + r() * 46;
      if (i % 3) g.ellipse(x, y, a, a * (0.3 + r() * 0.5), r() * 3, 0, 7);
      else g.moveTo(x, y), g.quadraticCurveTo(x + a, y - a, x + a * 1.6, y + a * 0.4), g.quadraticCurveTo(x + a * 0.5, y + a, x, y);
      g.fill();
    }
    type(g, '마법 톤업', w * 0.1, h * 0.66, 52, '#fdf6e6', { w: 900 });
    type(g, '레시피 탐구', w * 0.1, h * 0.86, 44, '#20303a', { w: 900 });
  });
  // goods on shelves, cut out: four rows of 2.4 m, stood on the row's foot
  const goods = (id: string, seed: number, one: (g: CanvasRenderingContext2D, r: () => number, x: number, y: number, h: number) => number) =>
    p.put(id, 512, 256, (g, w, h) => {
      const r = rng(seed);
      for (let v = 0; v < 4; v++) {
        const foot = ((v + 1) * h) / 4;
        for (let x = 2; x < w - 14; ) {
          // the same thing several times over, as shops stand them
          const n = 2 + Math.floor(r() * 5), k = Math.floor(r() * 1e6);
          for (let i = 0; i < n && x < w - 14; i++) x += one(g, rng(k), x, foot, 60) + 1;
          x += r() * 5;
        }
      }
    });
  const box = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string, lab: string) => {
    g.fillStyle = c;
    g.fillRect(x, y - h, w, h);
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.fillRect(x + w - 2, y - h, 2, h);
    g.fillStyle = lab;
    g.fillRect(x + w * 0.18, y - h * 0.62, w * 0.64, h * 0.12);
    g.fillRect(x + w * 0.18, y - h * 0.42, w * 0.4, h * 0.06);
  };
  goods('g_beauty', 5, (g, r, x, y) => {
    const C = ['#f3f0ea', '#f7e3df', '#e7f0e6', '#dfe8f0', '#f6ecd2', '#d98f94', '#7fae8b', '#c9d7de', '#3b3f47', '#e9b7a4'];
    const c = C[Math.floor(r() * C.length)], q = r(), dark = c === '#3b3f47' ? '#d9d4c6' : '#6b6a6a';
    if (q < 0.42) {
      const w = 11 + r() * 9, h = 26 + r() * 24;
      box(g, x, y, w, h, c, dark);
      return w;
    }
    // a bottle with its cap
    const w = 8 + r() * 6, h = 24 + r() * 22;
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y - h * 0.76, w, h * 0.76, 3);
    g.fill();
    g.fillStyle = ['#f4f4f2', '#c9a15a', '#34363c', '#d8d8d6'][Math.floor(r() * 4)];
    g.fillRect(x + w * 0.24, y - h, w * 0.52, h * 0.26);
    g.fillStyle = dark;
    g.fillRect(x + w * 0.2, y - h * 0.46, w * 0.6, h * 0.08);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x + 1.5, y - h * 0.72, 1.5, h * 0.66);
    return w;
  });
  goods('g_game', 8, (g, r, x, y) => {
    const C = ['#c22b30', '#1f62a8', '#f0efe9', '#2c2e34', '#e2a43a', '#3f8f63', '#6a3f8e'], c = C[Math.floor(r() * C.length)], w = 16 + r() * 12, h = 30 + r() * 20;
    box(g, x, y, w, h, c, c === '#f0efe9' ? '#c22b30' : '#f0efe9');
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.arc(x + w / 2, y - h * 0.8, w * 0.22, 0, 7);
    g.fill();
    return w;
  });
  goods('g_bakery', 13, (g, r, x, y) => {
    const w = 14 + r() * 14, h = 12 + r() * 18;
    g.fillStyle = ['#c98f4f', '#a8692f', '#e4c08a', '#6f4326', '#f2e6cf'][Math.floor(r() * 5)];
    g.beginPath();
    g.ellipse(x + w / 2, y - h / 2, w / 2, h / 2, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,240,210,0.35)';
    g.fillRect(x + w * 0.25, y - h * 0.8, w * 0.4, 2);
    return w;
  });
  // what the phone shops show: our own drawings of a phone's back and of headphones
  p.put('dev_a', 300, 220, (g, w, h) => {
    g.fillStyle = '#f3f3f1';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1c1e';
    g.font = '700 26px Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillText('새 전화 열여섯', w / 2, 40);
    const q = g.createLinearGradient(100, 60, 200, 200);
    q.addColorStop(0, '#a9c9d2');
    q.addColorStop(1, '#6f98a8');
    g.fillStyle = q;
    g.beginPath();
    g.roundRect(104, 62, 92, 190, 20);
    g.fill();
    g.fillStyle = '#8fb3bf';
    g.beginPath();
    g.roundRect(114, 72, 44, 74, 16);
    g.fill();
    for (const y of [92, 126]) {
      g.fillStyle = '#23282c';
      g.beginPath();
      g.arc(136, y, 13, 0, 7);
      g.fill();
      g.fillStyle = '#4b6470';
      g.beginPath();
      g.arc(136, y, 6, 0, 7);
      g.fill();
    }
  });
  p.put('dev_b', 300, 220, (g, w, h) => {
    g.fillStyle = '#0e0f12';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 14;
    g.strokeStyle = '#c98fa6';
    g.beginPath();
    g.arc(w / 2, 120, 62, Math.PI, 0);
    g.stroke();
    for (const [x, c] of [[w / 2 - 62, '#c98fa6'], [w / 2 + 62, '#7fa6a0']] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x - 20, 106, 40, 66, 16);
      g.fill();
    }
    g.fillStyle = '#e9e6e2';
    g.font = '600 20px Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillText('소리만 남기다', w / 2, 34);
  });
  // a shrub as seen from the side, cut out: leaves thick at the heart, twigs at the edge
  p.put('shrub', 256, 220, (g, w, h) => {
    const r = rng(37);
    // (a dozen boughs, each its own clump, so the outline is ragged and the sky shows through)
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
