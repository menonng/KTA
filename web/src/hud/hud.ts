// DOM HUD: clock, money, place name, rotating minimap (vector, no bitmap
// cache), controls hint, attribution and a debug overlay.

import type { MapLayers } from './maplayers';
import { dongAt, guOf } from '../sim/dongs';
import { areas } from '../world/areas';
import west from '../data/west_areas.json';
import { skySvg } from './skyicon';
import type { Sky } from '../sim/weatherlife';
/** Subway stations in and around the region (game metres; OSM): an exit takes the nearest one's name. */
const STATIONS: [string, number, number][] = [
  ['홍대입구역', 0, 0], ['합정역', -1044, 881], ['상수역', -229, 1058], ['망원역', -1356, 141], ['신촌역', 1008, 238],
  ['서강대역', 856, 548], ['가좌역', -920, -1263], ['광흥창역', 571, 1090], ['대흥역', 1488, 1064], ['마포구청역', -1952, -695],
];
/** 중구 (origin 시청역). */
const STATIONS_JUNGGU: [string, number, number][] = [
  ['시청역', 0, 0], ['서울역', -400, 1040], ['회현역', 217, 631], ['명동역', 919, 388], ['을지로입구역', 587, -171], ['을지로3가역', 1454, -224],
  ['충무로역', 1614, 338], ['서대문역', -823, -154], ['광화문역', 83, -798], ['종각역', 637, -638],
];
/** 신촌·이대·아현 (origin midway between 홍대입구 and 시청). */
const STATIONS_SINCHON: [string, number, number][] = [
  ['신촌역', -1222, 370], ['신촌역(경의중앙선)', -741, -142], ['이대역', -434, 191], ['아현역', 474, 118], ['애오개역', 525, 561], ['충정로역', 1074, -99],
];
/** Station names follow the loaded region. */
export function setHudRegion(id: string) {
  if (areas().length > 1) {
    // The one world: all tables in the world frame; a station two tables share is kept once.
    const tables: Record<string, [string, number, number][]> = { hongdae: [...STATIONS], sinchon: STATIONS_SINCHON, junggu: STATIONS_JUNGGU };
    const all: [string, number, number][] = [];
    for (const a of areas())
      for (const [n, x, z] of tables[a.id] ?? []) {
        if (!all.some((q) => q[0] === n && Math.hypot(q[1] - x - a.x, q[2] - z - a.z) < 400)) all.push([n, x + a.x, z + a.z]);
      }
    // 영등포구·용산구·은평구 (tools/world/areas.py, OSM stations): already in the world frame.
    for (const s of west.stations) if (areas().some((a) => a.id === s.area) && !all.some((q) => q[0] === s.name && Math.hypot(q[1] - s.x, q[2] - s.z) < 400)) all.push([s.name, s.x, s.z]);
    STATIONS.splice(0, STATIONS.length, ...all);
    return;
  }
  if (id === 'junggu') STATIONS.splice(0, STATIONS.length, ...STATIONS_JUNGGU);
  if (id === 'sinchon') STATIONS.splice(0, STATIONS.length, ...STATIONS_SINCHON);
}
const stationAt = (x: number, z: number) => {
  let best = STATIONS[0], bd = Infinity;
  for (const s of STATIONS) {
    const d = Math.hypot(s[1] - x, s[2] - z);
    if (d < bd) [best, bd] = [s, d];
  }
  return best[0];
};

/** The nearest subway station to (x, z) and how far it is (m). */
export function stationNear(x: number, z: number): { name: string; d: number } {
  let best = STATIONS[0], bd = Infinity;
  for (const s of STATIONS) {
    const d = Math.hypot(s[1] - x, s[2] - z);
    if (d < bd) [best, bd] = [s, d];
  }
  return { name: best[0], d: bd };
}

/** How a news item names a spot: the station when one is close, else the 동 ('홍대입구역', '연남동'). */
export function placeName(x: number, z: number): string {
  const s = stationNear(x, z);
  return s.d < 450 ? s.name.replace(/\(.*\)$/, '') : dongAt(x, z);
}

const DAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

export interface MinimapData {
  buildings: Float32Array;
  roads: Float32Array;
  entrances: { x: number; z: number; no: number }[];
}

/** Map badge of a facility kind: [disc, glyph colour, glyph]. */
export function badgeOf(k: string): [string, string, string] {
  return k === 'landmark' ? ['#6b4a1f', '#f6e7c1', '★'] : k === 'hospital' ? ['#f4f2ea', '#1f8a55', '✚'] : k === 'police' ? ['#17366e', '#f4f1e8', '警'] : k === 'fire' ? ['#b02a20', '#fff5e6', '119'] : k === 'race' ? ['#1c2a44', '#cfe3ff', '夜'] : k === 'bodyshop' ? ['#23394b', '#e4b866', '工'] : k === 'university' ? ['#5b2a22', '#f1e2c4', '大'] : k === 'fuel' ? ['#7a4d16', '#fbeed2', '油'] : k === 'market' ? ['#6d3340', '#f7e4df', '市'] : k === 'gu' || k === 'dong' ? ['#2c3a48', '#f1ede2', '官'] : k === 'library' ? ['#4a4a72', '#eeedf6', '書'] : k === 'heli' ? ['#34474f', '#eef0e6', 'H'] : k === 'dock' ? ['#205463', '#e3f1f2', '船'] : ['#3c5a3a', '#eef0e0', '校'];
}

export class Hud {
  private clock: HTMLElement;
  private day: HTMLElement;
  private money: HTMLElement;
  private place: HTMLElement;
  private rent: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  readonly debug: HTMLElement;
  // Building outlines bucketed into 64 m tiles: only tiles inside the 110 m
  // view circle are filled each redraw (about a tenth of the map).
  private bTiles = new Map<string, Path2D>();
  private last = { px: NaN, pz: NaN, pyaw: NaN, camYaw: NaN };
  private text = { clock: '', day: '', money: '', place: '', wx: '', wxT: '' };
  private wx: HTMLElement;
  private wxIcon: HTMLElement;
  private wxText: HTMLElement;
  private wxTemp: HTMLElement;
  private sky: Sky | null = null;
  private roadPaths: { path: Path2D; width: number; color: string }[] = [];
  private entrances: { x: number; z: number; no: number }[] = [];

  constructor(root: HTMLElement, attribution: string) {
    root.innerHTML = `
      <div class="hud-tr"><div class="hud-clock"></div><div class="hud-day"></div><div class="hud-wx"><span class="hud-wx-i"></span><span class="hud-wx-t"></span><b class="hud-wx-c"></b></div><div class="hud-money"></div><div class="hud-stars"></div><div class="hud-hp"><i></i></div><div class="hud-hp hud-armor"><i></i></div><div class="hud-rent"></div><div class="hud-weapon"></div></div>
      <div class="hud-toast"></div>
      <div class="hud-over"><div class="hud-over-t"></div><div class="hud-over-s"></div></div>
      <div class="hud-bl"><div class="hud-place"></div><canvas id="minimap" width="190" height="190"></canvas></div>
      <div class="hud-hint"></div>
      <div class="hud-reticle"></div><div class="hud-lock"></div><div class="hud-menu"></div>
      <div class="hud-credit"></div>
      <div class="hud-debug"></div>`;
    this.clock = root.querySelector('.hud-clock')!;
    this.day = root.querySelector('.hud-day')!;
    this.wx = root.querySelector('.hud-wx')!;
    this.wxIcon = root.querySelector('.hud-wx-i')!;
    this.wxText = root.querySelector('.hud-wx-t')!;
    this.wxTemp = root.querySelector('.hud-wx-c')!;
    this.money = root.querySelector('.hud-money')!;
    this.place = root.querySelector('.hud-place')!;
    this.rent = root.querySelector('.hud-rent')!;
    this.debug = root.querySelector('.hud-debug')!;
    const credit = root.querySelector('.hud-credit') as HTMLElement;
    credit.textContent = `지도 데이터 ${attribution} · `;
    // CC BY 4.0 vehicle models: authors and sources listed in the linked file.
    const cars = document.createElement('a');
    cars.href = 'licenses/vehicles-CREDITS.txt';
    cars.target = '_blank';
    cars.textContent = '차량 모델 CC BY 4.0';
    credit.appendChild(cars);
    // The lie of the land (data/<region>.terrain.bin): 국토지리정보원 1:5,000 contours and spot
    // heights, GEDTM30 (CC BY 4.0) where they do not reach (docs/licenses.md).
    const ngii = document.createElement('a');
    ngii.href = 'https://map.ngii.go.kr';
    ngii.target = '_blank';
    ngii.textContent = ' · 지형 국토지리정보원 수치지형도(수정함)';
    credit.appendChild(ngii);
    const land = document.createElement('a');
    land.href = 'https://doi.org/10.5281/zenodo.14900180';
    land.target = '_blank';
    land.textContent = ' · GEDTM30 CC BY 4.0(수정함)';
    credit.appendChild(land);
    // What covers the land past the map (data/<region>.far.png, tools/world/far_geo.py).
    const cover = document.createElement('a');
    cover.href = 'https://doi.org/10.5281/zenodo.7254221';
    cover.target = '_blank';
    cover.textContent = ' · © ESA WorldCover project, Contains modified Copernicus Sentinel data (2021) CC BY 4.0(수정함)';
    credit.appendChild(cover);
    // Spoken lines are machine-generated (Chatterbox on synthetic Supertonic-3 reference voices; OpenRAIL-M asks for this disclosure).
    const voice = document.createElement('a');
    voice.href = 'audio/CREDITS.md';
    voice.target = '_blank';
    voice.textContent = ' · 대사·안내방송 음성 AI 합성';
    credit.appendChild(voice);
    this.canvas = root.querySelector('#minimap')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.stars = root.querySelector('.hud-stars')!;
    this.hp = root.querySelector('.hud-hp i')!;
    this.armor = root.querySelector('.hud-armor i')!;
    this.toastEl = root.querySelector('.hud-toast')!;
    this.over = root.querySelector('.hud-over')!;
    this.reticle = root.querySelector('.hud-reticle')!;
    this.lock = root.querySelector('.hud-lock')!;
    this.weapon = root.querySelector('.hud-weapon')!;
    this.menu = root.querySelector('.hud-menu')!;
  }

  private reticle: HTMLElement;
  private lock: HTMLElement;
  private lockOn = false;
  private weapon: HTMLElement;
  private menu: HTMLElement;
  private weaponText = '';
  /** Aim reticle at the screen centre. */
  setReticle(on: boolean) {
    this.reticle.classList.toggle('on', on);
  }
  /** Mark on whoever a round from the hip would go to (screen pixels), or none. */
  setLock(at: { x: number; y: number } | null) {
    if (!at) {
      if (this.lockOn) this.lock.classList.remove('on');
      this.lockOn = false;
      return;
    }
    this.lock.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px)`;
    if (!this.lockOn) this.lock.classList.add('on');
    this.lockOn = true;
  }
  /** Weapon in hand and its rounds (empty: hidden). */
  setWeapon(t: string) {
    if (t === this.weaponText) return;
    this.weaponText = t;
    this.weapon.textContent = t;
  }
  /** Controls line at the bottom of the screen (HTML; null hides it). */
  setHint(html: string | null) {
    const el = this.menu.parentElement!.querySelector('.hud-hint') as HTMLElement;
    el.style.display = html === null ? 'none' : '';
    if (html !== null) el.innerHTML = html;
  }
  /** The M menu (inventory); null hides it. */
  setMenu(html: string | null) {
    this.menu.classList.toggle('on', html !== null);
    if (html !== null) this.menu.innerHTML = html;
  }

  private stars: HTMLElement;
  private hp: HTMLElement;
  private toastEl: HTMLElement;
  private over: HTMLElement;
  private starsKey = '';
  private hpKey = -1;
  private toastTimer = 0;

  /** Destination pin (a 가지마켓 meeting, ...): drawn on the minimap, at its rim when far. */
  private wp: { x: number; z: number } | null = null;
  /** The route (sim/nav.ts) on the minimap: runs of x, z pairs with their colour. */
  private navLines: { pts: Float32Array; i0: number; i1: number; color: string; dash: boolean }[] = [];
  setRoute(lines: { pts: Float32Array; i0: number; i1: number; color: string; dash: boolean }[]) {
    this.navLines = lines;
    this.last.px = NaN;
  }
  setWaypoint(p: { x: number; z: number } | null) {
    this.wp = p;
    this.last.px = NaN;
  }

  /** Wanted level: 0..5 stars; `flash` while the police can see the player. */
  setWanted(n: number, flash: boolean) {
    const key = `${n}|${flash}`;
    if (key === this.starsKey) return;
    this.starsKey = key;
    this.stars.innerHTML = n > 0 ? Array.from({ length: 5 }, (_, i) => `<b class="${i < n ? 'on' : ''}">★</b>`).join('') : '';
    this.stars.classList.toggle('flash', flash && n > 0);
  }

  /** 또롱이 rental line under the health bar (null hides it). */
  setRent(html: string | null) {
    if (this.rent.dataset.v === (html ?? '')) return;
    this.rent.dataset.v = html ?? '';
    this.rent.innerHTML = html ?? '';
    this.rent.style.display = html ? 'block' : 'none';
  }

  /** Health 0..100 (bar under the money). */
  private armor: HTMLElement;
  private arKey = -1;
  /** Body armour (방탄복) bar under the health bar; hidden at 0. */
  setArmor(v: number) {
    const k = Math.round(v);
    if (k === this.arKey) return;
    this.arKey = k;
    this.armor.style.width = `${Math.max(0, Math.min(100, k))}%`;
    this.armor.parentElement!.style.display = k > 0 ? 'block' : 'none';
  }

  setHealth(v: number) {
    const k = Math.round(v);
    if (k === this.hpKey) return;
    this.hpKey = k;
    this.hp.style.width = `${Math.max(0, Math.min(100, k))}%`;
    this.hp.parentElement!.classList.toggle('low', k < 30);
  }

  /** Short message in the middle of the screen. */
  toast(text: string, ms = 2600) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toastEl.classList.remove('on'), ms);
  }

  /** Full-screen death / arrest title, or null to clear. */
  overlay(kind: 'wasted' | 'busted' | null, sub = '') {
    this.over.className = `hud-over${kind ? ' on ' + kind : ''}`;
    (this.over.firstElementChild as HTMLElement).textContent = kind === 'wasted' ? 'wasted' : kind === 'busted' ? 'busted' : '';
    (this.over.lastElementChild as HTMLElement).textContent = sub;
  }

  /** Black-market doors (drawn as a small pistol mark on the minimap). */
  private markets: { x: number; z: number }[] = [];
  private facilities: { x: number; z: number; k: string; name: string }[] = [];
  /** Police, fire, hospital, school and campus pins. */
  setFacilities(f: { x: number; z: number; k: string; name: string }[]) {
    this.facilities = f;
    this.last.px = NaN;
  }

  setMarkets(m: { x: number; z: number }[]) {
    this.markets = m;
    this.last.px = NaN;
  }

  /** The river's surface and its islands (world metres), filled under the roads of the minimap. */
  setRiver(water: Path2D, islands: Path2D) {
    this.river = { water, islands };
    this.last.px = NaN;
  }
  private river: { water: Path2D; islands: Path2D } | null = null;
  /** Green areas, railways, tunnels, streams (hud/maplayers.ts). */
  layers: MapLayers | null = null;

  setMinimap(d: MinimapData) {
    const b = d.buildings;
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      const key = `${Math.floor(b[i] / 64)},${Math.floor(b[i + 1] / 64)}`;
      let path = this.bTiles.get(key);
      if (!path) this.bTiles.set(key, (path = new Path2D()));
      for (let k = 0; k < n; k++) {
        const x = b[i++];
        const z = b[i++];
        if (k === 0) path.moveTo(x, z);
        else path.lineTo(x, z);
      }
      path.closePath();
    }
    const groups = new Map<string, { path: Path2D; width: number; color: string }>();
    const r = d.roads;
    for (let i = 0; i < r.length; ) {
      const n = r[i++];
      const kind = r[i++];
      const width = r[i++];
      const color = kind === 6 ? '#8a6a5e' : kind === 7 ? '#5a636b' : kind <= 3 || kind === 8 ? '#9aa3ab' : '#717b84';
      const key = `${color}:${Math.round(width)}`;
      let g = groups.get(key);
      if (!g) groups.set(key, (g = { path: new Path2D(), width: Math.max(width, 2), color }));
      for (let k = 0; k < n; k++) {
        const x = r[i++];
        const z = r[i++];
        if (k === 0) g.path.moveTo(x, z);
        else g.path.lineTo(x, z);
      }
    }
    this.roadPaths = [...groups.values()].sort((a, b) => a.width - b.width);
    this.entrances = d.entrances;
  }

  /**
   * `air`: the date and the weather in a few words ("12월 11일 · 맑음 3°"), shown beside the weekday.
   * `inside`: the place he is in when that is not the street at (px, pz) (a station's hall, a train).
   */
  update(hours: number, dayIndex: number, money: number, px: number, pz: number, pyaw: number, camYaw: number, air = '', inside = '') {
    const h = Math.floor(hours) % 24;
    const m = Math.floor((hours % 1) * 60);
    // Touch the DOM only when a string changes (avoids per-frame style/layout).
    this.setText('clock', this.clock, `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    // "12월 11일 · 맑음 3°": the date goes beside the weekday, the weather under it with its icon.
    const cut = air.indexOf(' · ');
    const date = cut >= 0 ? air.slice(0, cut) : '';
    const wx = cut >= 0 ? air.slice(cut + 3) : air;
    this.setText('day', this.day, date ? `${date} ${DAYS[dayIndex % 7]}` : DAYS[dayIndex % 7]);
    const sp = wx.lastIndexOf(' ');
    const deg = sp >= 0 && /°$/.test(wx) ? wx.slice(sp + 1) : '';
    this.setText('wx', this.wxText, deg ? wx.slice(0, sp) : wx);
    this.setText('wxT', this.wxTemp, deg);
    this.wx.classList.toggle('on', !!wx);
    this.setText('money', this.money, `₩ ${money.toLocaleString('ko-KR')}`);
    let best = { d: Infinity, no: 0, x: 0, z: 0 };
    for (const e of this.entrances) {
      const d = Math.hypot(e.x - px, e.z - pz);
      if (d < best.d) best = { d, no: e.no, x: e.x, z: e.z };
    }
    this.setText('place', this.place, inside ? inside : best.d < 90 && best.no > 0 ? `${stationAt(best.x, best.z)} ${best.no}번 출구 부근` : `${guOf(dongAt(px, pz))} ${dongAt(px, pz)}`);
    // Redraw the minimap only when the view actually changed.
    const l = this.last;
    if (Math.abs(px - l.px) > 0.03 || Math.abs(pz - l.pz) > 0.03 || Math.abs(pyaw - l.pyaw) > 0.003 || Math.abs(camYaw - l.camYaw) > 0.002 || Number.isNaN(l.px)) {
      Object.assign(l, { px, pz, pyaw, camYaw });
      this.drawMinimap(px, pz, pyaw, camYaw);
    }
  }

  /** The weather icon beside the HUD's weather words (sim/weatherlife.ts picks it). */
  setSky(s: Sky) {
    if (s === this.sky) return;
    this.sky = s;
    this.wxIcon.innerHTML = skySvg(s, 20);
  }

  private setText(k: keyof Hud['text'], el: HTMLElement, v: string) {
    if (this.text[k] !== v) {
      this.text[k] = v;
      el.textContent = v;
    }
  }

  private drawMinimap(px: number, pz: number, pyaw: number, camYaw: number) {
    const c = this.ctx;
    const W = this.canvas.width;
    const scale = W / 2 / 110; // 110 m radius
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rot = -Math.PI / 2 - Math.atan2(fz, fx);
    c.save();
    c.fillStyle = '#1b2026';
    c.fillRect(0, 0, W, W);
    c.translate(W / 2, W / 2);
    c.rotate(rot);
    c.scale(scale, scale);
    c.translate(-px, -pz);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    if (this.river) {
      c.fillStyle = '#24405a';
      c.fill(this.river.water);
      c.fillStyle = '#1f2a27';
      c.fill(this.river.islands);
    }
    const near = { x0: px - 115, z0: pz - 115, x1: px + 115, z1: pz + 115 };
    this.layers?.minimapUnder(c, near);
    for (const g of this.roadPaths) {
      c.strokeStyle = g.color;
      c.lineWidth = g.width;
      c.stroke(g.path);
    }
    c.fillStyle = '#39424b';
    const tx = Math.floor(px / 64);
    const tz = Math.floor(pz / 64);
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        const p = this.bTiles.get(`${tx + dx},${tz + dz}`);
        if (p) c.fill(p);
      }
    }
    this.layers?.minimapOver(c, near);
    for (const e of this.entrances) {
      c.beginPath();
      c.arc(e.x, e.z, 5, 0, Math.PI * 2);
      c.fillStyle = '#1fa8d6';
      c.fill();
    }
    if (this.navLines.length) {
      for (const pass of [0, 1])
        for (const l of this.navLines) {
          c.beginPath();
          let on = false;
          for (let i = l.i0; i <= l.i1; i++) {
            const x = l.pts[i * 2], z = l.pts[i * 2 + 1];
            if (on) c.lineTo(x, z);
            else c.moveTo(x, z), (on = true);
          }
          c.setLineDash(l.dash && pass ? [14, 10] : []);
          c.strokeStyle = pass ? l.color : 'rgba(8,14,20,0.85)';
          c.lineWidth = pass ? 5 : 9;
          c.stroke();
        }
      c.setLineDash([]);
    }
    c.restore();
    // Public facilities within the minimap: a small badge each (cross, shield, flame, book, cap).
    for (const f of this.facilities) {
      const dx = f.x - px, dz = f.z - pz;
      if (dx * dx + dz * dz > 105 * 105) continue;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const sx = W / 2 + (dx * cs - dz * sn) * scale, sy = W / 2 + (dx * sn + dz * cs) * scale;
      const [bg, fg, glyph] = badgeOf(f.k);
      c.save();
      c.translate(sx, sy);
      c.beginPath();
      c.arc(0, 0, 8, 0, Math.PI * 2);
      c.fillStyle = bg;
      c.fill();
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(0,0,0,0.45)';
      c.stroke();
      c.fillStyle = fg;
      c.font = `700 ${glyph.length > 1 ? 7 : 10}px Pretendard, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(glyph, 0, 0.5);
      c.restore();
    }
    // Black markets within the minimap's 110 m: a dark disc with a pistol silhouette, upright.
    for (const m of this.markets) {
      const dx = m.x - px, dz = m.z - pz;
      if (dx * dx + dz * dz > 105 * 105) continue;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const sx = W / 2 + (dx * cs - dz * sn) * scale, sy = W / 2 + (dx * sn + dz * cs) * scale;
      c.save();
      c.translate(sx, sy);
      c.beginPath();
      c.arc(0, 0, 9, 0, Math.PI * 2);
      c.fillStyle = '#2a211a';
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#c98a4b';
      c.stroke();
      c.fillStyle = '#efe2cc';
      c.fillRect(-5, -3.5, 10, 3);
      c.fillRect(-4.5, -1, 3, 5);
      c.restore();
    }
    if (this.wp) {
      // Pin in screen space; clamped to the rim when outside the 110 m circle.
      const dx = this.wp.x - px, dz = this.wp.z - pz;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      let sx = (dx * cs - dz * sn) * scale, sy = (dx * sn + dz * cs) * scale;
      const r = Math.hypot(sx, sy), lim = W / 2 - 14;
      if (r > lim) {
        sx *= lim / r;
        sy *= lim / r;
      }
      c.save();
      c.translate(W / 2 + sx, W / 2 + sy);
      c.beginPath();
      c.arc(0, -9, 7, Math.PI, 0);
      c.lineTo(0, 2);
      c.closePath();
      c.fillStyle = '#7a3bd1';
      c.strokeStyle = '#ffffff';
      c.lineWidth = 1.5;
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(0, -9, 2.6, 0, Math.PI * 2);
      c.fillStyle = '#ffffff';
      c.fill();
      c.restore();
    }
    // Player arrow.
    const a = Math.atan2(Math.cos(pyaw), Math.sin(pyaw)) + rot;
    c.save();
    c.translate(W / 2, W / 2);
    c.rotate(a + Math.PI / 2);
    c.beginPath();
    c.moveTo(0, -9);
    c.lineTo(6.5, 7);
    c.lineTo(0, 3.5);
    c.lineTo(-6.5, 7);
    c.closePath();
    c.fillStyle = '#ff9f1c';
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.5;
    c.fill();
    c.stroke();
    c.restore();
    // North marker.
    const nx = W / 2 + Math.cos(rot - Math.PI / 2) * (W / 2 - 12);
    const ny = W / 2 + Math.sin(rot - Math.PI / 2) * (W / 2 - 12);
    c.font = '700 13px Pretendard, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.fillText('N', nx, ny);
  }
}
