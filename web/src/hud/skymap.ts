// The map from the air: the city itself (render/farview.ts, every building of the map in its light of
// the hour) seen from a height, with the names of the stations and landmarks over it. A click picks
// a destination exactly as on the drawn map. Opened from the map's own bar.
import * as THREE from 'three';
import type { WorldMap } from './worldmap';
import type { MapLayers } from './maplayers';

const LOW = 320, HIGH = 11000;

export interface SkyMapDeps {
  map: WorldMap;
  layers: MapLayers;
  pins: () => { x: number; z: number; k: string; name: string }[];
  areas: () => { x: number; z: number; name: string }[];
  /** The land's drawn height. */
  height: (x: number, z: number) => number;
  /** May the city be looked at from the air now (not from a cellar or a station)? */
  can: () => boolean;
}

export class SkyMap {
  on = false;
  /** Looked at, how far the eye is from it, and from which side. */
  view = { x: 0, z: 0, dist: 2600, yaw: 0 };
  private to = { ...this.view };
  private el: HTMLElement;
  private cv: HTMLCanvasElement;
  private btn: HTMLButtonElement;
  private cam = new THREE.PerspectiveCamera(42, 1, 1, 60000);
  private ray = new THREE.Vector3();
  private drag: { x: number; y: number; turn: boolean; moved: number } | null = null;

  constructor(private d: SkyMapDeps) {
    const root = (this.el = d.map.el);
    this.cv = document.createElement('canvas');
    this.cv.className = 'wmap-sky';
    root.insertBefore(this.cv, root.querySelector('.wmap-legend'));
    this.btn = document.createElement('button');
    this.btn.textContent = '하늘에서 보기';
    this.btn.addEventListener('click', () => this.set(!this.on));
    root.querySelector('.wmap-nav')!.before(this.btn);
    const cv = this.cv;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      this.drag = { x: e.clientX, y: e.clientY, turn: e.button === 2 || e.shiftKey, moved: 0 };
    });
    cv.addEventListener('pointermove', (e) => {
      const g = this.drag;
      if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      g.x = e.clientX, g.y = e.clientY;
      g.moved += Math.abs(dx) + Math.abs(dy);
      if (g.turn) this.to.yaw -= dx * 0.005;
      else {
        const k = (this.to.dist * 0.77) / cv.clientHeight, s = Math.sin(this.to.yaw), c = Math.cos(this.to.yaw), a = -dx * k, b = -dy * k * 1.35;
        this.to.x += a * c + b * s;
        this.to.z += -a * s + b * c;
      }
      this.keep();
    });
    cv.addEventListener('pointerup', (e) => {
      const g = this.drag;
      this.drag = null;
      if (!g || g.turn || g.moved > 6) return;
      const p = this.at(e.offsetX, e.offsetY);
      if (p) (d.map.onPick ?? d.map.onNavPick)?.(p[0], p[1]);
    });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.to.dist *= e.deltaY > 0 ? 1.18 : 0.85;
      this.keep();
    }, { passive: false });
  }

  private keep() {
    const t = this.to;
    t.dist = Math.max(LOW, Math.min(HIGH, t.dist));
    t.x = Math.max(-9000, Math.min(16000, t.x));
    t.z = Math.max(-15000, Math.min(13000, t.z));
  }

  set(on: boolean) {
    if (on && !this.d.can()) {
      this.d.map.hint('땅 위로 나가야 하늘에서 볼 수 있습니다');
      return;
    }
    this.on = on;
    this.el.classList.toggle('sky', on);
    this.btn.classList.toggle('on', on);
    this.btn.textContent = on ? '지도로 보기' : '하늘에서 보기';
    if (!on) return;
    const p = this.d.map.where();
    // (from the south over the player, and down on to him from higher up)
    this.to = { x: p.x, z: p.z, dist: 2400, yaw: 0 };
    this.view = { ...this.to, dist: 5200 };
    this.d.map.hint('누르면 길찾기 · 드래그 이동 · 오른쪽 드래그 돌리기 · 휠 높낮이', 6000);
  }

  /** Move the frame's camera up there (heights are of the drawn, bent world: `lift` is taken off). */
  place(camera: THREE.PerspectiveCamera, dt: number, lift: (x: number, y: number, z: number) => number) {
    const v = this.view, t = this.to, k = 1 - Math.exp(-dt * 7);
    v.x += (t.x - v.x) * k, v.z += (t.z - v.z) * k, v.yaw += (t.yaw - v.yaw) * k;
    v.dist *= Math.pow(t.dist / v.dist, k);
    // lower down one looks more along the city, higher up more on to it
    const u = Math.log(v.dist / LOW) / Math.log(HIGH / LOW), pitch = 0.42 + 0.62 * u, y0 = this.d.height(v.x, v.z);
    const x = v.x + Math.sin(v.yaw) * Math.cos(pitch) * v.dist, z = v.z + Math.cos(v.yaw) * Math.cos(pitch) * v.dist;
    const y = Math.max(y0 + Math.sin(pitch) * v.dist, this.d.height(x, z) + 120);
    const c = this.cam;
    c.fov = camera.fov = 42;
    c.aspect = camera.aspect;
    c.position.set(x, y, z);
    c.lookAt(v.x, y0, v.z);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    camera.far = 60;
    camera.updateProjectionMatrix();
    camera.position.set(x, y, z);
    camera.quaternion.copy(c.quaternion);
    camera.position.y -= lift(x, y, z);
  }

  /** The place on the ground under a point of the picture. */
  private at(px: number, py: number): [number, number] | null {
    const o = this.cam.position, r = this.ray.set((px / this.cv.clientWidth) * 2 - 1, 1 - (py / this.cv.clientHeight) * 2, 0.5).unproject(this.cam).sub(o).normalize();
    if (r.y > -0.02) return null;
    let s = -o.y / r.y;
    for (let k = 0; k < 12; k++) s = (this.d.height(o.x + r.x * s, o.z + r.z * s) - o.y) / r.y;
    return [o.x + r.x * s, o.z + r.z * s];
  }

  /** Names, the way and the player over the picture. */
  draw() {
    const cv = this.cv, k = Math.min(2, devicePixelRatio), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * k) || cv.height !== Math.round(H * k)) cv.width = Math.round(W * k), cv.height = Math.round(H * k);
    const g = cv.getContext('2d')!, q = this.ray, o = this.cam.position;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    g.lineJoin = g.lineCap = 'round';
    const put = (x: number, z: number, up = 0): [number, number, number] | null => {
      q.set(x, this.d.height(x, z) + up, z).project(this.cam);
      return q.z > 1 || Math.abs(q.x) > 1.1 || Math.abs(q.y) > 1.1 ? null : [(q.x * 0.5 + 0.5) * W, (0.5 - q.y * 0.5) * H, Math.hypot(x - o.x, z - o.z)];
    };
    for (const l of this.d.map.navLines) {
      g.beginPath();
      let pen = false;
      for (let i = l.i0; i <= l.i1; i++) {
        const p = put(l.pts[i * 2], l.pts[i * 2 + 1], 3);
        if (p) pen ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
        pen = !!p;
      }
      g.setLineDash(l.dash ? [9, 8] : []);
      g.strokeStyle = 'rgba(8,12,18,0.7)', g.lineWidth = 7, g.stroke();
      g.strokeStyle = l.color, g.lineWidth = 4, g.stroke();
    }
    g.setLineDash([]);
    const taken: number[][] = [];
    const free = (x: number, y: number, w: number, h: number) => {
      if (x < 2 || y < 2 || x + w > W - 2 || y + h > H - 2 || taken.some((t) => x < t[2] && x + w > t[0] && y < t[3] && y + h > t[1])) return false;
      taken.push([x - 5, y - 3, x + w + 5, y + h + 3]);
      return true;
    };
    const tag = (x: number, z: number, name: string, size: number, color: string, dots: string[], reach: number) => {
      const p = put(x, z, 12);
      if (!p || p[2] > reach) return;
      g.font = `700 ${size}px Pretendard, sans-serif`;
      const pole = 16 + size, w = g.measureText(name).width + dots.length * 11 + 14, h = size + 9, bx = p[0] - w / 2, by = p[1] - pole - h;
      if (!free(bx, by, w, h)) return;
      g.strokeStyle = 'rgba(235,240,245,0.55)', g.lineWidth = 1;
      g.beginPath(), g.moveTo(p[0], p[1]), g.lineTo(p[0], p[1] - pole), g.stroke();
      g.fillStyle = 'rgba(12,16,22,0.72)';
      g.beginPath(), g.roundRect(bx, by, w, h, 4), g.fill();
      dots.forEach((c, i) => ((g.fillStyle = c), g.beginPath(), g.arc(bx + 11 + i * 11, by + h / 2, 4, 0, 7), g.fill()));
      g.fillStyle = color;
      g.textBaseline = 'middle', g.textAlign = 'left';
      g.fillText(name, bx + 7 + dots.length * 11, by + h / 2 + 0.5);
    };
    const me = this.d.map.where(), here = put(me.x, me.z, 2);
    if (here) {
      const n = put(me.x + Math.sin(me.yaw) * 60, me.z + Math.cos(me.yaw) * 60, 2) ?? here, a = Math.atan2(n[1] - here[1], n[0] - here[0]);
      taken.push([here[0] - 14, here[1] - 14, here[0] + 14, here[1] + 14]);
      g.save(), g.translate(here[0], here[1]), g.rotate(a);
      g.beginPath(), g.moveTo(13, 0), g.lineTo(-9, 8), g.lineTo(-5, 0), g.lineTo(-9, -8), g.closePath();
      g.fillStyle = '#f3a33a', g.strokeStyle = '#1a1208', g.lineWidth = 2, g.fill(), g.stroke();
      g.restore();
    }
    const dest = this.d.map.navDest ?? this.d.map.mark;
    if (dest) tag(dest.x, dest.z, dest.label, 15, '#f2d08a', [], 1e9);
    const D = this.view.dist;
    if (D > 3500) for (const a of this.d.areas()) tag(a.x, a.z, a.name, 16, '#ffffff', [], 1e9);
    for (const p of this.d.pins()) if (p.k === 'landmark') tag(p.x, p.z, p.name, 13, '#f0dcb0', [], D * 2.6);
    if (D < 6500) for (const s of this.d.layers.stations) tag(s.x, s.z, s.name, 13, '#e8eef4', s.lines.map((l) => l.color), D * 2.2);
  }
}
