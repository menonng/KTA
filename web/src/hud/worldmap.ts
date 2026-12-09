// Full-screen map (M or click on the minimap): one continuous map, no separate
// district/city views. Zoomed in it shows the playable district in detail (roads,
// buildings, subway exits, the player); zooming out, the same map keeps going into the
// game's whole world: Seoul with its 구, the Han river and its riverside expressways,
// the hills, Gimpo and Incheon with the airport island.
//
// The world follows Seoul's large-scale geography but is not a 1:1 copy: river, coast,
// hills, city limits and expressways are smoothed stylised shapes laid through roughly
// the real positions, and every neighbourhood sits at its real relative position and
// bearing, so north of the river stays north, Gimpo stays west of Hongdae, and so on.
// Everything is drawn in game metres (x east, z south) around the district origin.

import { badgeOf, type MinimapData } from './hud';

export interface Place {
  /** Region id (open regions can be travelled to from the map). */
  id?: string;
  /** The region being played. */
  here?: boolean;
  name: string;
  lat: number;
  lon: number;
  state: 'open' | 'next' | 'planned';
}

/** Neighbourhoods and airports in the plan (real WGS84 positions). */
let PLACES: Place[] = [
  { name: '홍대', lat: 37.5563, lon: 126.9236, state: 'open' },
  { name: '명동·시청·을지로', lat: 37.5636, lon: 126.985, state: 'next' },
  { name: '종로·광화문', lat: 37.5759, lon: 126.9768, state: 'planned' },
  { name: '신촌', lat: 37.5552, lon: 126.9368, state: 'planned' },
  { name: '이태원', lat: 37.5345, lon: 126.9946, state: 'planned' },
  { name: '여의도', lat: 37.5219, lon: 126.9245, state: 'planned' },
  { name: '성수', lat: 37.5446, lon: 127.0557, state: 'planned' },
  { name: '강남', lat: 37.4979, lon: 127.0276, state: 'planned' },
  { name: '잠실', lat: 37.5133, lon: 127.1001, state: 'planned' },
  { name: '김포공항', lat: 37.5583, lon: 126.7906, state: 'planned' },
  { name: '인천국제공항', lat: 37.4602, lon: 126.4407, state: 'planned' },
];

/** 구 / 시 labels (approximate centres). */
const AREAS: [string, number, number][] = [
  ['종로구', 37.585, 126.979], ['중구', 37.561, 126.997], ['용산구', 37.531, 126.98], ['성동구', 37.556, 127.04], ['광진구', 37.545, 127.083],
  ['동대문구', 37.58, 127.05], ['중랑구', 37.603, 127.093], ['성북구', 37.598, 127.018], ['강북구', 37.64, 127.013], ['도봉구', 37.668, 127.035],
  ['노원구', 37.652, 127.075], ['은평구', 37.613, 126.927], ['서대문구', 37.578, 126.937], ['마포구', 37.566, 126.9], ['양천구', 37.522, 126.856],
  ['강서구', 37.556, 126.83], ['구로구', 37.495, 126.871], ['금천구', 37.46, 126.9], ['영등포구', 37.519, 126.905], ['동작구', 37.503, 126.95],
  ['관악구', 37.474, 126.947], ['서초구', 37.478, 127.025], ['강남구', 37.505, 127.06], ['송파구', 37.505, 127.11], ['강동구', 37.545, 127.137],
  ['김포', 37.63, 126.7], ['인천', 37.47, 126.69], ['부천', 37.5, 126.78], ['고양', 37.66, 126.84], ['광명', 37.47, 126.86], ['영종도', 37.49, 126.5],
];

// The world is laid out in the first region's frame (홍대입구역); another region's own frame is
// that one shifted by its origin (WorldMap.setOrigin), close enough at city scale.
const LAT0 = 37.557293;
const LON0 = 126.925489;
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const KZ = 110574;
/** WGS84 -> game metres (the same projection the district data uses). */
const proj = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX, -(lat - LAT0) * KZ];
const P = (pts: [number, number][]) => pts.map(([lon, lat]) => proj(lat, lon));

// Stylised geography (smooth curves on purpose: same layout, not the real outline).
const RIVER = P([
  [126.6, 37.66], [126.72, 37.625], [126.81, 37.585], [126.88, 37.556], [126.935, 37.533], [126.985, 37.517],
  [127.03, 37.519], [127.075, 37.526], [127.125, 37.534], [127.2, 37.555],
]);
const COAST = P([[126.7, 38.2], [126.66, 37.9], [126.62, 37.75], [126.6, 37.66], [126.62, 37.55], [126.6, 37.45], [126.64, 37.36], [126.66, 37.28], [126.75, 37.0], [126.8, 36.7]]);
const ISLAND = P([[126.38, 37.5], [126.47, 37.505], [126.5, 37.47], [126.47, 37.42], [126.39, 37.43], [126.36, 37.47]]);
const SEOUL = P([
  [126.765, 37.575], [126.84, 37.64], [126.9, 37.655], [126.97, 37.69], [127.05, 37.7], [127.11, 37.66], [127.12, 37.6],
  [127.18, 37.55], [127.14, 37.48], [127.07, 37.46], [127.02, 37.43], [126.95, 37.44], [126.88, 37.45], [126.82, 37.48], [126.8, 37.53],
]);
const HILLS: { c: [number, number]; r: number }[] = [
  { c: proj(37.66, 126.98), r: 6000 },
  { c: proj(37.44, 126.96), r: 4500 },
  { c: proj(37.55, 126.99), r: 1400 },
  { c: proj(37.6, 126.95), r: 1800 },
];
/** Expressways (stylised): riverside roads, the inner ring, the routes west and south. */
const ROADS: [number, number][][] = [
  P([[126.8, 37.598], [126.85, 37.578], [126.89, 37.561], [126.935, 37.539], [126.985, 37.524], [127.03, 37.527], [127.08, 37.533], [127.13, 37.543]]), // 강변북로
  P([[126.8, 37.585], [126.85, 37.566], [126.88, 37.549], [126.932, 37.525], [126.985, 37.509], [127.03, 37.512], [127.08, 37.518], [127.13, 37.527]]), // 올림픽대로
  P([[126.903, 37.55], [126.915, 37.585], [126.96, 37.604], [127.02, 37.607], [127.05, 37.585], [127.045, 37.55]]), // 내부순환로
  P([[126.89, 37.526], [126.83, 37.5], [126.76, 37.49], [126.68, 37.475]]), // 경인고속도로
  P([[126.82, 37.58], [126.74, 37.57], [126.62, 37.53], [126.5, 37.475]]), // 인천공항고속도로
  P([[127.01, 37.525], [127.03, 37.48], [127.05, 37.44], [127.07, 37.4]]), // 경부고속도로
];

const smooth = (c: CanvasRenderingContext2D, pts: [number, number][], closed = false) => {
  const n = pts.length;
  if (closed) {
    const m0 = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2];
    c.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    c.closePath();
    return;
  }
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(pts[n - 1][0], pts[n - 1][1]);
};

export class WorldMap {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private data: MinimapData | null = null;
  private bounds = { x0: 0, z0: 0, x1: 1, z1: 1 };
  /** Centre (game metres) and zoom (canvas px per metre). */
  private view = { cx: 0, cz: 0, scale: 1 };
  private player = { x: 0, z: 0, yaw: 0 };
  private drag: { x: number; y: number } | null = null;
  // Building outlines in 128 m tiles, made when the map is first drawn: one Path2D of the whole
  // map's buildings took minutes to build (it grows worse than linearly), freezing the page.
  private buildingTiles: { x0: number; z0: number; path: Path2D }[] | null = null;
  /** The played region's origin in the world frame (m). */
  private off: [number, number] = [0, 0];
  private river: { water: Path2D; islands: Path2D } | null = null;
  /** The river's surface and its islands in game metres (data/<region>.river.json). */
  setRiver(water: Path2D, islands: Path2D) {
    this.river = { water, islands };
  }
  private pins: { x: number; z: number; k: string; name: string }[] = [];
  private markets: { x: number; z: number }[] = [];
  open = false;
  onToggle: ((open: boolean) => void) | null = null;

  private hintT = 0;
  /** A short message in the map's own bar (the HUD toast is hidden behind the map). */
  hint(text: string, ms = 3000) {
    const el = this.el.querySelector('.wmap-hint') as HTMLElement;
    const base = (el.dataset.base ??= el.textContent ?? '');
    el.textContent = text;
    el.style.color = '#f2d08a';
    clearTimeout(this.hintT);
    this.hintT = window.setTimeout(() => {
      el.textContent = base;
      el.style.color = '';
    }, ms);
  }

  /** Origin (WGS84) of the region being played: its local metres are drawn from there. */
  setOrigin(lat: number, lon: number) {
    this.off = proj(lat, lon);
  }

  /** Facilities and landmarks (the same pins as the minimap). */
  setPins(list: { x: number; z: number; k: string; name: string }[]) {
    this.pins = list;
    if (this.open) this.draw();
  }

  /** Black markets the player knows of. */
  setMarkets(list: { x: number; z: number }[]) {
    this.markets = list;
    if (this.open) this.draw();
  }

  /** Places from the world manifest (world/world.ts) replace the built-in list. */
  setPlaces(list: Place[]) {
    if (list.length) PLACES = list;
  }

  constructor(root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'wmap';
    this.el.innerHTML = `
      <div class="wmap-bar">
        <b>지도</b>
        <button data-z="here">현재 위치</button><button data-z="all">전체 보기</button>
        <span class="wmap-hint">드래그 이동 · 휠 확대/축소 · M 또는 Esc 닫기</span>
      </div>
      <canvas></canvas>
      <div class="wmap-legend"></div>`;
    root.appendChild(this.el);
    this.canvas = this.el.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.el.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        this.fit((b as HTMLElement).dataset.z as 'here' | 'all');
        this.draw();
      }),
    );
    this.canvas.addEventListener('pointerdown', (e) => {
      this.drag = { x: e.clientX, y: e.clientY };
    });
    window.addEventListener('pointerup', () => (this.drag = null));
    window.addEventListener('pointermove', (e) => {
      if (!this.drag || !this.open) return;
      const k = this.dpr() / this.view.scale;
      this.view.cx -= (e.clientX - this.drag.x) * k;
      this.view.cz -= (e.clientY - this.drag.y) * k;
      this.drag = { x: e.clientX, y: e.clientY };
      this.draw();
    });
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // Zoom about the cursor: the point under it stays put.
        const r = this.canvas.getBoundingClientRect();
        const d = this.dpr();
        const mx = (e.clientX - r.left) * d - this.canvas.width / 2, my = (e.clientY - r.top) * d - this.canvas.height / 2;
        const wx = this.view.cx + mx / this.view.scale, wz = this.view.cz + my / this.view.scale;
        this.view.scale = Math.min(8, Math.max(this.canvas.width / 140000, this.view.scale * (e.deltaY > 0 ? 0.85 : 1.18)));
        this.view.cx = wx - mx / this.view.scale;
        this.view.cz = wz - my / this.view.scale;
        this.draw();
      },
      { passive: false },
    );
    window.addEventListener('resize', () => this.open && (this.resize(), this.draw()));
  }

  private dpr() {
    return Math.min(2, devicePixelRatio);
  }

  setData(d: MinimapData) {
    this.data = d;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    const b = d.buildings;
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      for (let k = 0; k < n; k++) {
        x0 = Math.min(x0, b[i]);
        x1 = Math.max(x1, b[i]);
        z0 = Math.min(z0, b[i + 1]);
        z1 = Math.max(z1, b[i + 1]);
        i += 2;
      }
    }
    this.buildingTiles = null;
    this.bounds = { x0, z0, x1, z1 };
  }

  /** The building outlines by 128 m tile (by each building's first corner). */
  private tiles() {
    if (this.buildingTiles || !this.data) return this.buildingTiles ?? [];
    const T = 128;
    const byKey = new Map<number, { x0: number; z0: number; path: Path2D }>();
    const b = this.data.buildings;
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      const tx = Math.floor(b[i] / T), tz = Math.floor(b[i + 1] / T);
      const key = (tx + 4096) * 8192 + (tz + 4096);
      let t = byKey.get(key);
      if (!t) byKey.set(key, (t = { x0: tx * T, z0: tz * T, path: new Path2D() }));
      for (let k = 0; k < n; k++) {
        if (k === 0) t.path.moveTo(b[i], b[i + 1]);
        else t.path.lineTo(b[i], b[i + 1]);
        i += 2;
      }
      t.path.closePath();
    }
    this.buildingTiles = [...byKey.values()];
    return this.buildingTiles;
  }

  toggle(px: number, pz: number, pyaw: number) {
    this.open = !this.open;
    this.el.classList.toggle('on', this.open);
    this.player = { x: px, z: pz, yaw: pyaw };
    if (this.open) {
      this.resize();
      this.fit('here');
      this.draw();
    }
    this.onToggle?.(this.open);
  }

  private resize() {
    this.canvas.width = this.canvas.clientWidth * this.dpr();
    this.canvas.height = this.canvas.clientHeight * this.dpr();
  }

  private fit(z: 'here' | 'all') {
    const W = this.canvas.width, H = this.canvas.height;
    if (z === 'here') {
      const b = this.bounds;
      this.view = { cx: this.player.x, cz: this.player.z, scale: Math.min(W / (b.x1 - b.x0), H / (b.z1 - b.z0)) * 1.6 };
    } else {
      const c = proj(37.545, 126.82);
      this.view = { cx: c[0] - this.off[0], cz: c[1] - this.off[1], scale: Math.min(W / 72000, H / 44000) };
    }
  }

  private draw() {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    const sc = this.view.scale;
    const s = this.dpr() / sc; // one CSS pixel in metres
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#20262c';
    c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2);
    c.scale(sc, sc);
    c.translate(-this.view.cx, -this.view.cz);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    // Sea, the airport island, the city limits and the hills (world frame).
    c.save();
    c.translate(-this.off[0], -this.off[1]);
    c.fillStyle = '#17222c';
    c.beginPath();
    c.moveTo(-400000, -400000);
    for (const p of COAST) c.lineTo(p[0], p[1]);
    c.lineTo(-400000, 400000);
    c.closePath();
    c.fill();
    c.fillStyle = '#262d34';
    c.beginPath();
    smooth(c, ISLAND, true);
    c.fill();
    c.fillStyle = '#252c33';
    c.beginPath();
    smooth(c, SEOUL, true);
    c.fill();
    for (const h of HILLS) {
      const g = c.createRadialGradient(h.c[0], h.c[1], 0, h.c[0], h.c[1], h.r);
      g.addColorStop(0, 'rgba(96,142,96,0.26)');
      g.addColorStop(1, 'rgba(96,142,96,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(h.c[0], h.c[1], h.r, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.lineWidth = 1.5 * s;
    c.setLineDash([6 * s, 5 * s]);
    c.beginPath();
    smooth(c, SEOUL, true);
    c.stroke();
    c.setLineDash([]);
    // The Han river (about 1 km wide through the city).
    c.strokeStyle = '#2b4a63';
    c.lineWidth = Math.max(900, 3 * s);
    c.beginPath();
    smooth(c, RIVER);
    c.stroke();
    // Expressways.
    c.strokeStyle = 'rgba(226,170,86,0.6)';
    c.lineWidth = Math.max(40, 2 * s);
    for (const r of ROADS) {
      c.beginPath();
      smooth(c, r);
      c.stroke();
    }
    c.restore();

    // The playable district in detail.
    const d = this.data;
    if (d && sc > 0.02) {
      const b = this.bounds;
      c.fillStyle = '#2e353c';
      c.fillRect(b.x0 - 60, b.z0 - 60, b.x1 - b.x0 + 120, b.z1 - b.z0 + 120);
      // The river as surveyed (the stylised one above only shows beyond the district).
      if (this.river) {
        c.fillStyle = '#2b4a63';
        c.fill(this.river.water);
        c.fillStyle = '#34403a';
        c.fill(this.river.islands);
      }
      const r = d.roads;
      for (const pass of [0, 1]) {
        for (let i = 0; i < r.length; ) {
          const n = r[i++];
          const kind = r[i++] & 0x7f;
          const width = r[i++];
          c.beginPath();
          for (let k = 0; k < n; k++) {
            const x = r[i++], z = r[i++];
            if (k === 0) c.moveTo(x, z);
            else c.lineTo(x, z);
          }
          const major = kind <= 3 || kind === 8;
          if (pass === 0 && kind === 10) {
            c.strokeStyle = '#2f6fe0';
            c.lineWidth = width;
            c.stroke();
          } else if (pass === (major ? 1 : 0) && kind !== 10) {
            c.strokeStyle = kind === 6 ? '#7a5e54' : kind === 7 ? '#4d555c' : major ? '#a9b1b8' : '#6c757d';
            c.lineWidth = Math.max(width, 2 * s);
            c.stroke();
          }
        }
      }
      if (sc > 0.12) {
        c.fillStyle = '#3a434c';
        // only the tiles on screen (a building reaches at most ~150 m past its tile's corner)
        const v = this.view, W = this.canvas.width, H = this.canvas.height;
        const hw = W / 2 / v.scale + 160, hh = H / 2 / v.scale + 160;
        for (const t of this.tiles()) {
          if (t.x0 > v.cx + hw || t.x0 + 128 < v.cx - hw || t.z0 > v.cz + hh || t.z0 + 128 < v.cz - hh) continue;
          c.fill(t.path);
        }
      }
      if (sc > 0.3) {
        for (const e of d.entrances) {
          c.beginPath();
          c.arc(e.x, e.z, 7 * s, 0, Math.PI * 2);
          c.fillStyle = '#1fa8d6';
          c.fill();
          c.fillStyle = '#0d1114';
          c.font = `700 ${10 * s}px Pretendard, sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(e.no), e.x, e.z + 0.5 * s);
        }
      }
      // Facilities and landmarks: the minimap's badges; names once there is room for them.
      if (sc > 0.16) {
        const r0 = Math.min(9, 5 + sc * 5) * s;
        for (const f of this.pins) {
          const [bg, fg, glyph] = badgeOf(f.k);
          c.beginPath();
          c.arc(f.x, f.z, r0, 0, Math.PI * 2);
          c.fillStyle = bg;
          c.fill();
          c.lineWidth = s;
          c.strokeStyle = 'rgba(0,0,0,0.5)';
          c.stroke();
          c.fillStyle = fg;
          c.font = `700 ${(glyph.length > 1 ? 0.78 : 1.15) * r0}px Pretendard, sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(glyph, f.x, f.z + 0.06 * r0);
          if (f.k === 'landmark' ? sc > 0.3 : sc > 0.75) {
            c.font = `${f.k === 'landmark' ? 700 : 500} ${11 * s}px Pretendard, sans-serif`;
            c.textAlign = 'left';
            c.lineWidth = 3 * s;
            c.strokeStyle = 'rgba(20,24,28,0.85)';
            c.strokeText(f.name, f.x + r0 + 3 * s, f.z);
            c.fillStyle = f.k === 'landmark' ? '#f6e7c1' : '#dfe4e8';
            c.fillText(f.name, f.x + r0 + 3 * s, f.z);
          }
        }
        for (const m of this.markets) {
          c.beginPath();
          c.arc(m.x, m.z, r0, 0, Math.PI * 2);
          c.fillStyle = '#14171a';
          c.fill();
          c.lineWidth = 1.5 * s;
          c.strokeStyle = '#d9b36a';
          c.stroke();
          c.fillStyle = '#d9b36a';
          c.font = `800 ${1.05 * r0}px Pretendard, sans-serif`;
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('암', m.x, m.z + 0.06 * r0);
        }
      }
    }

    // Area and place names (screen-size text, world frame).
    c.save();
    c.translate(-this.off[0], -this.off[1]);
    c.textBaseline = 'middle';
    if (sc < 0.25 && sc > this.canvas.width / 70000) {
      c.textAlign = 'center';
      c.font = `500 ${12 * s}px Pretendard, sans-serif`;
      c.fillStyle = 'rgba(214,220,226,0.55)';
      for (const [name, lat, lon] of AREAS) {
        const [x, z] = proj(lat, lon);
        c.fillText(name, x, z);
      }
      c.font = `700 ${12 * s}px Pretendard, sans-serif`;
      c.fillStyle = 'rgba(122,170,204,0.8)';
      const [hx, hz] = proj(37.527, 126.97);
      c.fillText('한강', hx, hz);
    }
    c.textAlign = 'left';
    for (const p of PLACES) {
      if (p.here && sc > 0.05) continue; // the district itself is on screen
      const [x, y] = proj(p.lat, p.lon);
      const col = p.state === 'open' ? '#3fbf6f' : p.state === 'next' ? '#f2b84b' : '#8b949c';
      c.beginPath();
      c.arc(x, y, (p.state === 'open' ? 7 : 5) * s, 0, Math.PI * 2);
      c.fillStyle = col;
      c.fill();
      if (p.state === 'open') {
        c.strokeStyle = '#fff';
        c.lineWidth = 2 * s;
        c.stroke();
      }
      c.font = `${p.state === 'planned' ? 500 : 700} ${13 * s}px Pretendard, sans-serif`;
      c.fillStyle = p.state === 'planned' ? '#c6ccd2' : '#fff';
      c.fillText(p.name, x + 10 * s, y);
    }
    c.restore();

    // Player (fixed screen size at any zoom).
    c.save();
    c.translate(this.player.x, this.player.z);
    c.rotate(Math.atan2(Math.cos(this.player.yaw), Math.sin(this.player.yaw)) + Math.PI / 2);
    c.scale(s, s);
    c.beginPath();
    c.moveTo(0, -12);
    c.lineTo(9, 10);
    c.lineTo(0, 5);
    c.lineTo(-9, 10);
    c.closePath();
    c.fillStyle = '#ff9f1c';
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    c.restore();

    // North arrow and a scale bar with a round length.
    c.setTransform(1, 0, 0, 1, 0, 0);
    const dp = this.dpr();
    c.fillStyle = '#fff';
    c.font = `700 ${16 * dp}px Pretendard, sans-serif`;
    c.textAlign = 'center';
    c.fillText('N ↑', W - 40 * dp, 30 * dp);
    const target = (140 * dp) / sc;
    const nice = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find((v) => v >= target * 0.5) ?? 50000;
    const px = nice * sc;
    c.fillRect(W - 30 * dp - px, H - 30 * dp, px, 3 * dp);
    c.font = `500 ${12 * dp}px Pretendard, sans-serif`;
    c.textAlign = 'right';
    c.fillText(nice >= 1000 ? `${nice / 1000} km` : `${nice} m`, W - 30 * dp, H - 42 * dp);
    this.legend([
      '<b>지도</b> · 확대하면 동네, 축소하면 서울과 수도권 (지형은 단순화, 동네 위치·방위는 실제 기준)',
      '<span style="color:#ff9f1c">▲</span> 현재 위치 · <span style="color:#1fa8d6">●</span> 지하철 출구 · <span style="color:#2f6fe0">━</span> 중앙버스전용차로 · <span style="color:#f2b84b">━</span> 도시고속도로',
      '★ 랜드마크 · 警 경찰 · 119 소방 · ✚ 병원 · 校 학교 · <span style="color:#d9b36a">암</span> 찾아낸 암시장',
      '<span style="color:#3fbf6f">●</span> 플레이 가능(전부 이어진 한 맵) · <span style="color:#f2b84b">●</span> 다음 지역 · <span style="color:#8b949c">●</span> 계획 · ┄ 서울 경계',
    ]);
  }

  private legend(lines: string[]) {
    (this.el.querySelector('.wmap-legend') as HTMLElement).innerHTML = lines.join('<br>');
  }
}
