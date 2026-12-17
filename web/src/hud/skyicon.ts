// Weather icons drawn in code (inline SVG, 24 x 24): the HUD beside the date and the phone's
// weather app (phone/weatherApp.ts). Own drawings, not any weather service's icon set.
import type { Sky } from '../sim/weatherlife';

const SUN = '#f3b64a', SUN_RAY = '#f6c96c', MOON = '#e9dfb4', CLOUD = '#e3e7ec', CLOUD_DARK = '#9aa4ae', RAIN = '#86b8e6', BOLT = '#f2d45c', SNOW = '#ffffff', FOG = '#c8ced5', DUST = '#c9a46a';

const sun = (cx: number, cy: number, r: number) => {
  let rays = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
    rays += `<line x1="${(cx + c * (r + 1.8)).toFixed(1)}" y1="${(cy + s * (r + 1.8)).toFixed(1)}" x2="${(cx + c * (r + 3.6)).toFixed(1)}" y2="${(cy + s * (r + 3.6)).toFixed(1)}"/>`;
  }
  return `<g stroke="${SUN_RAY}" stroke-width="1.5" stroke-linecap="round">${rays}</g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${SUN}"/>`;
};
const moon = (cx: number, cy: number, r: number) =>
  `<path d="M${cx + r * 0.35} ${cy - r} a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.55} a${r * 0.85} ${r * 0.85} 0 0 1 -${r * 0.65} -${r * 1.55}z" fill="${MOON}"/>`;
const cloud = (dx: number, dy: number, s: number, fill: string) =>
  `<path transform="translate(${dx} ${dy}) scale(${s})" d="M6.5 18h11a4 4 0 0 0 .6-7.95A5.5 5.5 0 0 0 7.6 8.6 4.7 4.7 0 0 0 6.5 18z" fill="${fill}"/>`;
const drops = (n: number, y = 19.5) => {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = 8 + i * (8 / Math.max(1, n - 1));
    out += `<line x1="${x.toFixed(1)}" y1="${y}" x2="${(x - 1.2).toFixed(1)}" y2="${y + 3}"/>`;
  }
  return `<g stroke="${RAIN}" stroke-width="1.6" stroke-linecap="round">${out}</g>`;
};
const flakes = (xs: number[], y = 21) => xs.map((x) => `<circle cx="${x}" cy="${y}" r="1.25" fill="${SNOW}"/>`).join('');

const SVG: Record<Sky, string> = {
  sun: sun(12, 12, 4.6),
  moon: moon(11, 12, 6.5),
  fewDay: `<g transform="translate(-3 -3)">${sun(12, 10, 3.6)}</g>${cloud(2, 2, 0.9, CLOUD)}`,
  fewNight: `<g transform="translate(-2 -3)">${moon(11, 10, 5)}</g>${cloud(2, 2, 0.9, CLOUD)}`,
  cloud: `${cloud(-2, -3, 0.9, CLOUD_DARK)}${cloud(1, 0, 1, CLOUD)}`,
  rain: `${cloud(0, -3, 1, CLOUD_DARK)}${drops(3, 17)}`,
  shower: `<g transform="translate(-4 -5)">${sun(12, 10, 3.2)}</g>${cloud(1, -2, 0.95, CLOUD)}${drops(2, 17.5)}`,
  storm: `${cloud(0, -3.5, 1, CLOUD_DARK)}<path d="M12.6 14.2l-3 5h2.6l-1.5 4.4 4.6-6.1h-2.7l1.6-3.3z" fill="${BOLT}"/>${drops(2, 17)}`,
  sleet: `${cloud(0, -3.5, 1, CLOUD_DARK)}<g stroke="${RAIN}" stroke-width="1.6" stroke-linecap="round"><line x1="8.5" y1="17" x2="7.5" y2="20"/><line x1="15.5" y1="17" x2="14.5" y2="20"/></g>${flakes([12], 19.5)}`,
  snow: `${cloud(0, -3.5, 1, CLOUD)}${flakes([8, 12, 16], 19)}${flakes([10, 14], 22.2)}`,
  fog: `${cloud(0, -4, 0.95, CLOUD)}<g stroke="${FOG}" stroke-width="1.6" stroke-linecap="round"><line x1="4" y1="16.5" x2="20" y2="16.5"/><line x1="6" y1="19.5" x2="18" y2="19.5"/><line x1="8" y1="22.5" x2="16" y2="22.5"/></g>`,
  dust: `<circle cx="12" cy="11" r="5.2" fill="${DUST}" opacity="0.55"/><g stroke="${DUST}" stroke-width="1.6" stroke-linecap="round"><line x1="3" y1="17" x2="21" y2="17"/><line x1="5" y1="20.5" x2="17" y2="20.5"/></g>`,
};

/** The icon as an inline `<svg>` of the given size (px). */
export function skySvg(s: Sky, size = 18): string {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${SVG[s]}</svg>`;
}

export const SKY_NAME: Record<Sky, string> = {
  sun: '맑음', moon: '맑음', fewDay: '구름 조금', fewNight: '구름 조금', cloud: '흐림', rain: '비', shower: '소나기', storm: '뇌우', sleet: '진눈깨비', snow: '눈', fog: '안개', dust: '황사',
};
