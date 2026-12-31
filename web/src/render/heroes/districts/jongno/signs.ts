// 종로·인사동·익선동: the page of printed signs, posters and screens (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 1024];
type C2 = CanvasRenderingContext2D;
const type = (g: C2, t: string, x: number, y: number, px: number, fill: string, o: { w?: number; al?: CanvasTextAlign; max?: number } = {}) => {
  g.font = `${o.w ?? 700} ${px}px Pretendard, "Noto Sans KR", sans-serif`;
  g.fillStyle = fill;
  g.textAlign = o.al ?? 'left';
  g.textBaseline = 'middle';
  g.fillText(t, x, y, o.max);
};
/** A cinema's painted hoarding for a film that never was: a sky, a shape against it, a title. */
const film = (t: string, sub: string, sky: [string, string], ink: string, shape: (g: C2, w: number, h: number) => void) => (g: C2, w: number, h: number) => {
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, sky[0]);
  v.addColorStop(1, sky[1]);
  g.fillStyle = v;
  g.fillRect(0, 0, w, h);
  shape(g, w, h);
  type(g, t, w / 2, h * 0.79, w * 0.2, ink, { w: 900, al: 'center', max: w * 0.88 });
  type(g, sub, w / 2, h * 0.91, w * 0.07, ink, { w: 600, al: 'center', max: w * 0.86 });
};
export function drawSigns(p: SignPage) {
  p.put('jn_film1', 200, 280, film('마지막 전차', '은막극장 단독 상영', ['#d9c7b8', '#a8747c'], '#40222c', (g, w, h) => {
    // a tram coming out of the haze
    g.fillStyle = 'rgba(70,44,56,0.85)';
    g.fillRect(w * 0.3, h * 0.24, w * 0.4, h * 0.36);
    g.fillStyle = '#e8d6b0';
    for (const x of [0.34, 0.47, 0.6]) g.fillRect(w * x, h * 0.29, w * 0.09, h * 0.13);
    g.beginPath(), g.arc(w * 0.5, h * 0.52, w * 0.05, 0, 7), g.fill();
    g.strokeStyle = 'rgba(64,34,44,0.7)', g.lineWidth = 3;
    for (const s of [-1, 1]) g.beginPath(), g.moveTo(w * (0.5 + s * 0.1), h * 0.6), g.lineTo(w * (0.5 + s * 0.42), h * 0.74), g.stroke();
  }));
  p.put('jn_film2', 200, 280, film('밤의 악단', '토요일 저녁 일곱 시', ['#2c2430', '#5c3a34'], '#e2b878', (g, w, h) => {
    // a double bass in a spot of light
    g.fillStyle = 'rgba(226,184,120,0.25)', g.beginPath(), g.moveTo(w * 0.5, 0), g.lineTo(w * 0.86, h * 0.7), g.lineTo(w * 0.14, h * 0.7), g.fill();
    g.fillStyle = '#a4643a';
    for (const [y, r] of [[0.38, 0.13], [0.55, 0.19]]) g.beginPath(), g.ellipse(w * 0.5, h * y, w * r, h * r * 0.62, 0, 0, 7), g.fill();
    g.fillStyle = '#241a1c', g.fillRect(w * 0.48, h * 0.08, w * 0.04, h * 0.4);
  }));
  p.put('jn_film3', 200, 280, film('바다로 간 우체부', '하루 네 번 상영', ['#b9ccc8', '#5f8f94'], '#1f3a40', (g, w, h) => {
    // waves, a boat, a bird
    g.fillStyle = '#e9e2d0', g.beginPath(), g.arc(w * 0.68, h * 0.24, w * 0.12, 0, 7), g.fill();
    g.fillStyle = '#31565c';
    for (let i = 0; i < 4; i++) { g.beginPath(), g.moveTo(0, h * (0.5 + i * 0.06)); for (let x = 0; x <= w; x += 10) g.lineTo(x, h * (0.5 + i * 0.06) + Math.sin(x * 0.06 + i) * 5); g.lineTo(w, h * 0.72), g.lineTo(0, h * 0.72), g.globalAlpha = 0.45, g.fill(), (g.globalAlpha = 1); }
    g.fillStyle = '#7a3e34', g.beginPath(), g.moveTo(w * 0.22, h * 0.48), g.lineTo(w * 0.6, h * 0.48), g.lineTo(w * 0.52, h * 0.55), g.lineTo(w * 0.29, h * 0.55), g.fill();
    g.fillStyle = '#efe6d2', g.beginPath(), g.moveTo(w * 0.41, h * 0.2), g.lineTo(w * 0.41, h * 0.46), g.lineTo(w * 0.58, h * 0.46), g.fill();
  }));
}
