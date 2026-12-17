// 하늘기별's screen (loaded when the app is first opened; phone/weather.ts registers the icon).
//
//   now      the sky, the temperature and what it feels like, humidity, wind, fine dust, snow
//            lying and the state of the roads (the same ground the cars drive on)
//   hourly   the next 24 game hours: icon, temperature, chance of rain and amount
//   daily    the next five game days; each game day the calendar moves on `pace` days, so the
//            dates step by that much (a week a day by default) and the list says so
//   sun      sunrise and sunset for today's date (sim/climate.ts sunOf)
//
// The forecast is the weather itself asked about later hours (sim/climate.ts `ahead`), so it
// comes true; the "chance of rain" is the share of the two hours around each hour that are wet.
import { dateOf, describe, dustGrade, feelsLike, sunOf, type Air, type Climate } from '../sim/climate';
import { skyOf, type Sky } from '../sim/weatherlife';
import { skySvg } from '../hud/skyicon';
import type { WeatherAppDeps } from './weather';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
const COMPASS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];

const CSS = `
.ph-app-sky { color: #fff; font-size: 13px; overflow-y: auto; overflow-x: hidden; scrollbar-width: none; transition: background 1.2s; }
.ph-app-sky::-webkit-scrollbar { display: none; }
.hk-wait { display: grid; place-items: center; height: 100%; font-weight: 800; color: #fff; background: #2d5b93; }
.hk { padding: 46px 14px 18px; }
.hk-place { font-size: 12px; opacity: 0.85; font-weight: 600; }
.hk-now { display: flex; align-items: center; gap: 10px; margin: 6px 0 2px; }
.hk-now svg { filter: drop-shadow(0 2px 3px rgba(0,0,0,0.25)); }
.hk-temp { font-size: 52px; font-weight: 300; line-height: 1; letter-spacing: -2px; }
.hk-label { font-size: 17px; font-weight: 700; }
.hk-sub { font-size: 12px; opacity: 0.85; margin-top: 2px; }
.hk-card { background: rgba(255,255,255,0.14); border-radius: 14px; padding: 10px 11px; margin-top: 10px; backdrop-filter: blur(2px); }
.hk-card h5 { margin: 0 0 6px; font-size: 11px; font-weight: 700; opacity: 0.75; letter-spacing: 0.3px; }
.hk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 10px; }
.hk-grid div { display: flex; flex-direction: column; }
.hk-grid small { font-size: 10.5px; opacity: 0.72; }
.hk-grid b { font-size: 14px; font-weight: 700; }
.hk-dust { display: inline-block; padding: 0 7px; border-radius: 9px; font-size: 12px; line-height: 18px; color: #101418; font-weight: 800; }
.hk-hours { display: flex; gap: 2px; overflow-x: auto; scrollbar-width: thin; padding-bottom: 4px; }
.hk-h { flex: none; width: 40px; display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 11.5px; }
.hk-h b { font-size: 13px; }
.hk-h i { font-style: normal; font-size: 10px; color: #cfe6ff; min-height: 13px; }
.hk-h.night { opacity: 0.8; }
.hk-day { display: grid; grid-template-columns: 58px 26px 34px 1fr; align-items: center; gap: 4px; padding: 4px 0; border-top: 1px solid rgba(255,255,255,0.12); font-size: 12.5px; }
.hk-day:first-of-type { border-top: 0; }
.hk-day i { font-style: normal; font-size: 10.5px; color: #cfe6ff; }
.hk-bar { position: relative; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.18); }
.hk-bar span { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: linear-gradient(90deg, #8fd0f0, #f2c46a); }
.hk-range { display: flex; justify-content: space-between; font-size: 11.5px; margin-top: 2px; }
.hk-note { font-size: 10.5px; opacity: 0.7; margin-top: 6px; line-height: 1.4; }
.hk-warn { background: rgba(20,24,30,0.32); border-radius: 10px; padding: 6px 9px; margin-top: 8px; font-size: 12px; font-weight: 700; }
.hk-foot { text-align: center; font-size: 10px; opacity: 0.55; margin-top: 12px; }
`;

let styled = false;
const style = () => {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
};

const hhmm = (h: number) => {
  const m = Math.round((((h % 24) + 24) % 24) * 60);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
const deg = (t: number) => `${Math.round(t)}°`;

/** Background of the screen by the sky now. */
function backdrop(s: Sky, night: boolean): string {
  if (s === 'storm') return 'linear-gradient(170deg, #2b313b, #4a5260 60%, #59606b)';
  if (s === 'rain' || s === 'shower' || s === 'sleet') return night ? 'linear-gradient(170deg, #1f262f, #3a4552)' : 'linear-gradient(170deg, #4d5a68, #75838f 60%, #8a96a0)';
  if (s === 'snow') return night ? 'linear-gradient(170deg, #2a3445, #4c5a6e)' : 'linear-gradient(170deg, #7b8aa0, #a9b5c4 60%, #c5ced8)';
  if (s === 'fog') return 'linear-gradient(170deg, #79828c, #a2a9b1)';
  if (s === 'dust') return 'linear-gradient(170deg, #8a7550, #b49a6c 60%, #c7ae80)';
  if (s === 'cloud') return night ? 'linear-gradient(170deg, #1d2431, #374252)' : 'linear-gradient(170deg, #5f7286, #8c9cad)';
  return night ? 'linear-gradient(170deg, #121a33, #24335a 60%, #33467a)' : 'linear-gradient(170deg, #2f6db8, #5a98d8 55%, #86b8e6)';
}

const dustColour = (g: string) => (g === '좋음' ? '#7cc0ef' : g === '보통' ? '#8fd39e' : g === '나쁨' ? '#f0bf62' : '#ef8a7c');

/** Wind from (Korean 8-point name): `windTo` points where it blows to (0 = east, pi/2 = south). */
function windFrom(a: Air): string {
  const tx = Math.cos(a.windTo), tz = Math.sin(a.windTo);
  const to = Math.atan2(tx, -tz); // bearing it blows towards, from north clockwise
  const from = ((to * 180) / Math.PI + 180 + 360) % 360;
  return `${COMPASS[Math.round(from / 45) % 8]}풍`;
}

/** Share of the two hours around game time `t` that are wet (a forecast's chance of rain). */
function chance(c: Climate, t: number): number {
  let wet = 0;
  for (let k = -4; k <= 4; k++) if (c.sample(t + k / 96).rate > 0.1) wet++;
  return Math.round((wet / 9) * 10) * 10;
}

const isNight = (doy: number, hour: number) => {
  const s = sunOf(doy);
  return hour < s.rise || hour > s.set;
};

export function openWeather(el: HTMLElement, d: WeatherAppDeps): { close(): void } {
  style();
  const c = d.climate;
  el.innerHTML = `<div class="hk"><div class="hk-place"></div><div class="hk-now"></div><div class="hk-sub"></div><div class="hk-warns"></div>
    <div class="hk-card"><div class="hk-grid"></div></div>
    <div class="hk-card"><h5>시간별 예보</h5><div class="hk-hours"></div></div>
    <div class="hk-card"><h5>날짜별 예보</h5><div class="hk-days"></div><div class="hk-note"></div></div>
    <div class="hk-foot">하늘기별 · 서울 평년값으로 만든 게임 속 날씨</div></div>`;
  const q = (s: string) => el.querySelector(s) as HTMLElement;
  const place = q('.hk-place'), now = q('.hk-now'), sub = q('.hk-sub'), warns = q('.hk-warns'), grid = q('.hk-grid'), hours = q('.hk-hours'), days = q('.hk-days'), note = q('.hk-note');
  let listAt = -1;

  const drawNow = () => {
    const a = c.air, g = c.ground, night = d.night();
    const sky = skyOf(a, night);
    el.style.background = backdrop(sky, night);
    const dt = c.date;
    place.textContent = `${d.place?.() ?? '서울'} · ${dt.month}월 ${dt.day}일`;
    now.innerHTML = `${skySvg(sky, 64)}<div><div class="hk-temp">${deg(a.temp)}</div><div class="hk-label">${describe(a)}</div></div>`;
    // Today's range from the forecast for the whole game day.
    let lo = Infinity, hi = -Infinity;
    const t0 = Math.floor(c.t);
    for (let h = 0; h < 24; h++) {
      const x = c.sample(t0 + h / 24).temp;
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    sub.textContent = `최고 ${deg(hi)} · 최저 ${deg(lo)} · 체감 ${deg(feelsLike(a))}`;
    const dg = dustGrade(a.pm10);
    const s = sunOf(c.doy);
    const rows: [string, string][] = [
      ['습도', `${Math.round(a.humidity * 100)}%`],
      ['바람', `${windFrom(a)} ${a.wind.toFixed(1)} m/s`],
      ['미세먼지', `<span class="hk-dust" style="background:${dustColour(dg)}">${dg}</span> <small>${Math.round(a.pm10)}㎍/㎥</small>`],
      ['강수', a.rate > 0 ? `${a.rate < 1 ? a.rate.toFixed(1) : Math.round(a.rate)} mm/h` : '없음'],
      ['해 뜸', hhmm(s.rise)],
      ['해 짐', hhmm(s.set)],
    ];
    if (g.snow >= 0.5) rows.push(['쌓인 눈', `${g.snow < 10 ? g.snow.toFixed(1) : Math.round(g.snow)} cm`]);
    if (a.yellow > 0.3) rows.push(['황사', a.yellow > 0.7 ? '강함' : '약함']);
    grid.innerHTML = rows.map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join('');
    const w: string[] = [];
    if (g.ice > 0.35) w.push('빙판길 주의 · 차가 잘 미끄러집니다');
    else if (g.roadSnow > 0.5) w.push('도로에 눈이 쌓였습니다 · 제동 거리가 깁니다');
    else if (g.puddle > 0.4) w.push('노면에 물이 고였습니다 · 빠르게 달리면 미끄러집니다');
    else if (g.wet > 0.5) w.push('노면이 젖어 있습니다');
    if (a.temp >= 33) w.push('폭염 · 한낮 바깥 활동을 줄이세요');
    else if (feelsLike(a) <= -12) w.push('한파 · 체감 온도가 매우 낮습니다');
    if (dg === '매우 나쁨' || dg === '나쁨') w.push('미세먼지 나쁨 · 마스크를 챙기세요');
    warns.innerHTML = w.map((x) => `<div class="hk-warn">${x}</div>`).join('');
  };

  const drawLists = () => {
    const hourNow = Math.floor(c.t * 24);
    if (hourNow === listAt) return;
    listAt = hourNow;
    const keep = hours.scrollLeft;
    let hh = '';
    for (let k = 0; k <= 24; k++) {
      const t = (hourNow + k) / 24;
      const a = k === 0 ? c.air : c.sample(t), doy = c.doyAt(t), hr = (((hourNow + k) % 24) + 24) % 24;
      const night = isNight(doy, hr + 0.5);
      const p = chance(c, t);
      const mm = a.rate >= 0.1 ? `${a.rate < 1 ? a.rate.toFixed(1) : Math.round(a.rate)}mm` : p >= 30 ? `${p}%` : '';
      hh += `<div class="hk-h${night ? ' night' : ''}"><span>${k === 0 ? '지금' : `${hr}시`}</span>${skySvg(skyOf(a, night), 24)}<b>${deg(a.temp)}</b><i>${mm}</i></div>`;
    }
    hours.innerHTML = hh;
    hours.scrollLeft = keep;
    // Game days: today and the next four.
    const dayRows: { label: string; sky: Sky; lo: number; hi: number; rain: number; p: number }[] = [];
    const wd0 = d.weekday?.() ?? c.day % 7;
    for (let k = 0; k < 5; k++) {
      const t0 = Math.floor(c.t) + k;
      let lo = Infinity, hi = -Infinity, rain = 0, wetH = 0, snow = 0, storm = 0, cloud = 0, fog = 0, dust = 0;
      for (let h = 0; h < 24; h++) {
        const a = c.sample(t0 + (h + 0.5) / 24);
        lo = Math.min(lo, a.temp);
        hi = Math.max(hi, a.temp);
        rain += a.rate;
        if (a.rate > 0.1) wetH++;
        snow += a.rate * a.snowShare;
        storm = Math.max(storm, a.storm);
        if (h >= 7 && h < 19) cloud += a.cloud / 12;
        fog = Math.max(fog, a.fog);
        dust = Math.max(dust, a.yellow);
      }
      const sky: Sky = rain >= 1 ? (snow > rain * 0.6 ? 'snow' : snow > rain * 0.2 ? 'sleet' : storm > 0.3 ? 'storm' : 'rain') : dust > 0.5 ? 'dust' : fog > 0.6 ? 'fog' : cloud < 0.25 ? 'sun' : cloud < 0.62 ? 'fewDay' : 'cloud';
      const dd = dateOf(c.doyAt(t0));
      const label = k === 0 ? '오늘' : `${dd.month}/${dd.day} ${DAYS[(wd0 + k) % 7]}`;
      dayRows.push({ label, sky, lo, hi, rain, p: Math.min(100, Math.round((wetH / 24) * 100 / 10) * 10 + (rain >= 1 ? 20 : 0)) });
    }
    const lo = Math.min(...dayRows.map((r) => r.lo)), hi = Math.max(...dayRows.map((r) => r.hi)), span = Math.max(1, hi - lo);
    days.innerHTML = dayRows
      .map(
        (r) => `<div class="hk-day"><span>${r.label}</span>${skySvg(r.sky, 22)}<i>${r.rain >= 1 ? `${Math.round(r.rain)}mm` : ''}</i>
        <div><div class="hk-bar"><span style="left:${(((r.lo - lo) / span) * 100).toFixed(0)}%;right:${(((hi - r.hi) / span) * 100).toFixed(0)}%"></span></div><div class="hk-range"><span>${deg(r.lo)}</span><span>${deg(r.hi)}</span></div></div></div>`,
      )
      .join('');
    const pace = c.pace;
    note.textContent = pace === 1 ? '게임 하루가 달력 하루입니다.' : `게임 하루에 달력이 ${Number.isInteger(pace) ? pace : pace.toFixed(1)}일씩 넘어가서 날짜가 ${Number.isInteger(pace) ? pace : pace.toFixed(1)}일 간격입니다. 설정의 '계절·날씨'에서 바꿉니다.`;
  };

  drawNow();
  drawLists();
  const tm = window.setInterval(() => {
    drawNow();
    drawLists();
  }, 1500);
  return { close: () => window.clearInterval(tm) };
}
