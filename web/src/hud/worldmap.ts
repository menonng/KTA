// Full-screen map (M or click on the minimap).
//
// Two views:
//  - 동네: the whole current district (roads, buildings, subway exits, the player),
//    pan with drag, zoom with the wheel.
//  - 서울: the world of the game. Seoul and its surroundings are drawn as a
//    stylised map: the river, coast and hills are simplified shapes (similar
//    geography, not the real outline), while every neighbourhood sits at its
//    real relative position and bearing (projected from its real coordinates),
//    so north of the river stays north, Gimpo stays west of Hongdae, and so on.
//    Playable neighbourhoods are highlighted, planned ones are listed.

import type { MinimapData } from './hud';

interface Place {
  name: string;
  lat: number;
  lon: number;
  state: 'open' | 'next' | 'planned';
  note?: string;
  /** Label offset in screen px (avoid overlaps). */
  dy?: number;
}

/** Real coordinates (WGS84) of the neighbourhoods and airports in the plan. */
const PLACES: Place[] = [
  { name: '홍대', lat: 37.5563, lon: 126.9236, state: 'open', note: '서교·동교·연남·합정·상수' },
  { name: '중구 (명동·시청·을지로)', lat: 37.5636, lon: 126.985, state: 'next' },
  { name: '종로·광화문', lat: 37.5759, lon: 126.9768, state: 'planned' },
  { name: '신촌', lat: 37.5552, lon: 126.9368, state: 'planned', dy: -14 },
  { name: '이태원', lat: 37.5345, lon: 126.9946, state: 'planned' },
  { name: '여의도', lat: 37.5219, lon: 126.9245, state: 'planned' },
  { name: '성수', lat: 37.5446, lon: 127.0557, state: 'planned' },
  { name: '강남', lat: 37.4979, lon: 127.0276, state: 'planned' },
  { name: '잠실', lat: 37.5133, lon: 127.1001, state: 'planned' },
  { name: '김포공항', lat: 37.5583, lon: 126.7906, state: 'planned' },
  { name: '인천국제공항', lat: 37.4602, lon: 126.4407, state: 'planned' },
];

const LAT0 = 37.54;
const LON0 = 126.86;
/** km per degree at Seoul. */
const KX = 88.2;
const KY = 111.0;
const proj = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX, -(lat - LAT0) * KY];

// Stylised geography (km in the projected frame): a smoothed river through
// roughly the real latitudes, a simplified west coast with the airport island,
// and hill masses north and south. Smooth curves on purpose: same layout, not
// the real outline.
const RIVER: [number, number][] = [
  [126.6, 37.66], [126.72, 37.625], [126.81, 37.585], [126.88, 37.556], [126.935, 37.533], [126.985, 37.517],
  [127.03, 37.519], [127.075, 37.526], [127.125, 37.534], [127.2, 37.555],
].map(([lon, lat]) => proj(lat, lon));
const COAST: [number, number][] = [
  [126.62, 37.75], [126.6, 37.66], [126.62, 37.55], [126.6, 37.45], [126.64, 37.36], [126.66, 37.28],
].map(([lon, lat]) => proj(lat, lon));
const ISLAND: [number, number][] = [
  [126.38, 37.5], [126.47, 37.505], [126.5, 37.47], [126.47, 37.42], [126.39, 37.43], [126.36, 37.47],
].map(([lon, lat]) => proj(lat, lon));
const HILLS: { c: [number, number]; r: number; name: string }[] = [
  { c: proj(37.66, 126.98), r: 6, name: '북쪽 산지' },
  { c: proj(37.44, 126.96), r: 4.5, name: '남쪽 산지' },
  { c: proj(37.55, 126.99), r: 1.4, name: '' },
];

export class WorldMap {
  readonly el: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tab: 'local' | 'seoul' = 'local';
  private data: MinimapData | null = null;
  private bounds = { x0: 0, z0: 0, x1: 1, z1: 1 };
  private view = { cx: 0, cz: 0, scale: 1 };
  private player = { x: 0, z: 0, yaw: 0 };
  private drag: { x: number; y: number } | null = null;
  open = false;
  onToggle: ((open: boolean) => void) | null = null;

  constructor(root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'wmap';
    this.el.innerHTML = `
      <div class="wmap-bar">
        <button data-t="local">동네 지도</button><button data-t="seoul">서울 전체</button>
        <span class="wmap-hint">드래그 이동 · 휠 확대 · M 또는 Esc 닫기</span>
      </div>
      <canvas></canvas>
      <div class="wmap-legend"></div>`;
    root.appendChild(this.el);
    this.canvas = this.el.querySelector('canvas')!;
    this.ctx = this.canvas.getContext('2d')!;
    this.el.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = (b as HTMLElement).dataset.t as 'local' | 'seoul';
        this.fit();
        this.draw();
      }),
    );
    this.canvas.addEventListener('pointerdown', (e) => (this.drag = { x: e.clientX, y: e.clientY }));
    window.addEventListener('pointerup', () => (this.drag = null));
    window.addEventListener('pointermove', (e) => {
      if (!this.drag || !this.open) return;
      this.view.cx -= (e.clientX - this.drag.x) / this.view.scale;
      this.view.cz -= (e.clientY - this.drag.y) / this.view.scale;
      this.drag = { x: e.clientX, y: e.clientY };
      this.draw();
    });
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.view.scale *= e.deltaY > 0 ? 0.88 : 1.14;
        this.draw();
      },
      { passive: false },
    );
    window.addEventListener('resize', () => this.open && (this.fit(), this.draw()));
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
    this.bounds = { x0, z0, x1, z1 };
  }

  toggle(px: number, pz: number, pyaw: number) {
    this.open = !this.open;
    this.el.classList.toggle('on', this.open);
    this.player = { x: px, z: pz, yaw: pyaw };
    if (this.open) {
      this.fit();
      this.draw();
    }
    this.onToggle?.(this.open);
  }

  private fit() {
    const W = (this.canvas.width = this.canvas.clientWidth * Math.min(2, devicePixelRatio));
    const H = (this.canvas.height = this.canvas.clientHeight * Math.min(2, devicePixelRatio));
    if (this.tab === 'local') {
      const b = this.bounds;
      this.view = { cx: this.player.x, cz: this.player.z, scale: Math.min(W / (b.x1 - b.x0), H / (b.z1 - b.z0)) * 1.6 };
    } else {
      const c = proj(37.53, 126.86);
      this.view = { cx: c[0], cz: c[1], scale: Math.min(W / 75, H / 48) };
    }
  }

  private draw() {
    if (this.tab === 'local') this.drawLocal();
    else this.drawSeoul();
  }

  private begin() {
    const c = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#161a1f';
    c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2);
    c.scale(this.view.scale, this.view.scale);
    c.translate(-this.view.cx, -this.view.cz);
    return c;
  }

  private drawLocal() {
    const d = this.data;
    if (!d) return;
    const c = this.begin();
    c.lineCap = 'round';
    c.lineJoin = 'round';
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
          c.strokeStyle = '#3355bb';
          c.lineWidth = width;
          c.stroke();
        } else if (pass === (major ? 1 : 0) && kind !== 10) {
          c.strokeStyle = kind === 6 ? '#7a5e54' : kind === 7 ? '#4d555c' : major ? '#a9b1b8' : '#6c757d';
          c.lineWidth = Math.max(width, 2);
          c.stroke();
        }
      }
    }
    c.fillStyle = '#323a42';
    const b = d.buildings;
    c.beginPath();
    for (let i = 0; i < b.length; ) {
      const n = b[i++];
      for (let k = 0; k < n; k++) {
        if (k === 0) c.moveTo(b[i], b[i + 1]);
        else c.lineTo(b[i], b[i + 1]);
        i += 2;
      }
      c.closePath();
    }
    c.fill();
    const s = 1 / this.view.scale;
    for (const e of d.entrances) {
      c.beginPath();
      c.arc(e.x, e.z, 7 * s, 0, Math.PI * 2);
      c.fillStyle = '#39c5bb';
      c.fill();
      c.fillStyle = '#0d1114';
      c.font = `700 ${10 * s}px Pretendard, sans-serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(String(e.no), e.x, e.z + 0.5 * s);
    }
    // Player.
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
    c.fillStyle = '#ff7e00';
    c.strokeStyle = '#fff';
    c.lineWidth = 2;
    c.fill();
    c.stroke();
    c.restore();
    this.legend(['<b>홍대입구 일대</b>', '<span style="color:#39c5bb">●</span> 지하철 출구', '<span style="color:#3355bb">━</span> 중앙버스전용차로', '<span style="color:#ff7e00">▲</span> 현재 위치']);
  }

  private drawSeoul() {
    const c = this.begin();
    const s = 1 / this.view.scale;
    // Sea and land.
    c.fillStyle = '#1d2a36';
    c.beginPath();
    c.moveTo(-200, -200);
    for (const p of COAST) c.lineTo(p[0], p[1]);
    c.lineTo(-200, 200);
    c.closePath();
    c.fill();
    c.fillStyle = '#262c33';
    c.beginPath();
    ISLAND.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
    c.closePath();
    c.fill();
    for (const h of HILLS) {
      const g = c.createRadialGradient(h.c[0], h.c[1], 0, h.c[0], h.c[1], h.r);
      g.addColorStop(0, 'rgba(85,187,68,0.32)');
      g.addColorStop(1, 'rgba(85,187,68,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(h.c[0], h.c[1], h.r, 0, Math.PI * 2);
      c.fill();
    }
    // River: smooth curve through the control points.
    c.strokeStyle = '#2b4a63';
    c.lineWidth = 1.1;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(RIVER[0][0], RIVER[0][1]);
    for (let i = 1; i < RIVER.length - 1; i++) {
      const m = [(RIVER[i][0] + RIVER[i + 1][0]) / 2, (RIVER[i][1] + RIVER[i + 1][1]) / 2];
      c.quadraticCurveTo(RIVER[i][0], RIVER[i][1], m[0], m[1]);
    }
    c.lineTo(RIVER[RIVER.length - 1][0], RIVER[RIVER.length - 1][1]);
    c.stroke();
    // Places.
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    for (const p of PLACES) {
      const [x, y] = proj(p.lat, p.lon);
      const col = p.state === 'open' ? '#55bb44' : p.state === 'next' ? '#ffcc11' : '#8b949c';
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
      c.fillText(p.name, x + 10 * s, y + (p.dy ?? 0) * s);
    }
    // North arrow and scale bar (km).
    c.setTransform(1, 0, 0, 1, 0, 0);
    const W = this.canvas.width;
    c.fillStyle = '#fff';
    c.font = '700 16px Pretendard, sans-serif';
    c.textAlign = 'center';
    c.fillText('N ↑', W - 40, 40);
    const km = 5 * this.view.scale;
    c.fillRect(W - 30 - km, this.canvas.height - 40, km, 3);
    c.font = '500 12px Pretendard, sans-serif';
    c.textAlign = 'right';
    c.fillText('5 km', W - 30, this.canvas.height - 52);
    this.legend([
      '<b>서울과 수도권</b> (지형은 단순화, 동네 위치·방위는 실제 기준)',
      '<span style="color:#55bb44">●</span> 플레이 가능',
      '<span style="color:#ffcc11">●</span> 다음 지역',
      '<span style="color:#8b949c">●</span> 계획',
    ]);
  }

  private legend(lines: string[]) {
    (this.el.querySelector('.wmap-legend') as HTMLElement).innerHTML = lines.join('<br>');
  }
}
