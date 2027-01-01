// 청파동: the page of printed signs (letters alone are cut solid: names.json, Face.letters).
import type { SignPage } from '../../mats';

export const PAGE: [number, number] = [1024, 256];
const F = 'Pretendard, "Noto Sans KR", sans-serif';
export function drawSigns(p: SignPage) {
  // the cloths on the campus's lamps
  p.put('sd_cloth', 96, 248, (g, w, h) => {
    g.fillStyle = '#3c5f8e', g.fillRect(0, 0, w, h), (g.fillStyle = '#dfe2e0'), g.fillRect(0, h * 0.72, w, h * 0.28);
    (g.strokeStyle = '#a9bdd0'), (g.lineWidth = 3); for (let i = 0; i < 5; i++) { g.beginPath(), g.arc(w / 2, h * 0.3, 10 + i * 9, 0.4 * i, 0.4 * i + 4.2), g.stroke(); }
    (g.fillStyle = '#2f4a70'), (g.textAlign = 'center'), (g.textBaseline = 'middle'), (g.font = `800 19px ${F}`), g.fillText('숙정', w / 2, h * 0.81), (g.font = `600 12px ${F}`), g.fillText('여자대학교', w / 2, h * 0.91);
  });
}
