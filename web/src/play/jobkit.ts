// Shared pieces of the side activities (play/taxijob.ts, races.ts, bodyshop.ts): speech bubbles over
// people and cars, free pavement beside a lane, the lanes ahead of a car, small painted textures and
// the pill at the top of the screen. Loaded with them, some seconds after the start.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { laneAt, type Lane } from '../render/traffic';

export const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;
export const wrap = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
/** Car frame (lx to the left, lz ahead) to the world. */
export const toWorld = (c: { x: number; z: number; yaw: number }, lx: number, lz: number): [number, number] => {
  const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [c.x + lx * cs + lz * sn, c.z - lx * sn + lz * cs];
};
/** World to the car frame. */
export const toLocal = (c: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] => {
  const dx = x - c.x, dz = z - c.z, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
  return [dx * cs - dz * sn, dx * sn + dz * cs];
};

type At = () => { x: number; y: number; z: number } | null;

/** What someone says, over a point that may move (the .say style of play/provoke.ts). */
export class Bubbles {
  private layer: HTMLDivElement | null = null;
  private list: { el: HTMLDivElement; at: At; t: number; life: number; who: unknown }[] = [];
  private v = new THREE.Vector3();
  readonly log: string[] = [];

  /** `who` says one thing at a time: a new line replaces their last. */
  say(who: unknown, text: string, at: At, tone = '') {
    if (!this.layer) {
      this.layer = document.createElement('div');
      this.layer.className = 'say-layer';
      (document.getElementById('hud') ?? document.body).appendChild(this.layer);
    }
    this.hush(who);
    const el = document.createElement('div');
    el.className = `say${tone ? ` say-${tone}` : ''}`;
    el.textContent = text;
    el.style.display = 'none';
    this.layer.appendChild(el);
    this.list.push({ el, at, t: 0, life: 2.2 + text.length * 0.09, who });
    this.log.push(text);
    if (this.log.length > 40) this.log.shift();
  }

  hush(who: unknown) {
    this.list = this.list.filter((b) => {
      if (b.who === who) b.el.remove();
      return b.who !== who;
    });
  }

  update(dt: number, camera: THREE.Camera) {
    if (!this.list.length) return;
    const w = window.innerWidth, h = window.innerHeight;
    this.list = this.list.filter((b) => {
      b.t += dt;
      const p = b.t < b.life ? b.at() : null;
      if (!p) {
        b.el.remove();
        return false;
      }
      this.v.set(p.x, p.y, p.z).project(camera);
      const vis = this.v.z < 1 && Math.abs(this.v.x) < 1.05 && Math.abs(this.v.y) < 1.05;
      b.el.style.display = vis ? '' : 'none';
      if (vis) {
        b.el.style.transform = `translate(${((this.v.x + 1) / 2) * w}px, ${((1 - this.v.y) / 2) * h}px) translate(-50%, -100%)`;
        b.el.style.opacity = String(Math.min(1, (b.life - b.t) * 3, b.t * 6 + 0.1));
      }
      return true;
    });
  }
}

const P = { x: 0, z: 0, dx: 0, dz: 0 };

export interface KerbSpot {
  x: number;
  z: number;
  /** Facing the road. */
  yaw: number;
  lane: number;
  s: number;
  /** Metres from the lane's middle. */
  off: number;
}

/**
 * Pavement just behind the kerb beside lane `li` at `s` (its right-hand side), clear of walls and
 * street furniture; null when that lane has none next to it (an inner lane, a flyover, a yard).
 */
export function kerbSpot(game: Game, lanes: readonly Lane[], li: number, s: number, reach = 7): KerbSpot | null {
  const L = lanes[li];
  if (!L || L.busOnly || L.tunnel) return null;
  laneAt(L, s, P);
  const { x: lx, z: lz, dx, dz } = P;
  const walk = (o: number) => {
    // (-dz, dx) is the lane's right-hand normal; pavement stands a kerb above the road
    const y = game.ground_y(lx - dz * o, lz + dx * o);
    return y >= 0.1 && y <= 0.2;
  };
  for (let o = 1.8; o <= reach; o += 0.35) {
    if (!walk(o)) continue;
    const off = o + 0.45;
    if (!walk(off)) return null;
    const x = lx - dz * off, z = lz + dx * off;
    const r = game.resolve_circle(x, z, 0.45);
    if (Math.abs(r[0] - Math.fround(x)) + Math.abs(r[1] - Math.fround(z)) > 1e-3) return null;
    return { x, z, yaw: Math.atan2(dz, -dx), lane: li, s, off };
  }
  return null;
}

/** The lane a car at (x, z) heading `yaw` is driving along (within `maxD`), its own direction only. */
export function laneUnder(lanes: readonly Lane[], x: number, z: number, yaw: number, maxD = 9): { lane: number; s: number; d: number } | null {
  let best: { lane: number; s: number; d: number } | null = null;
  const hx = Math.sin(yaw), hz = Math.cos(yaw);
  for (let li = 0; li < lanes.length; li++) {
    const L = lanes[li], p = L.pts;
    if (L.busOnly || L.tunnel || Math.abs(p[0] - x) > L.len + maxD || Math.abs(p[1] - z) > L.len + maxD) continue;
    for (let i = 0; i + 3 < p.length; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz) || 1;
      if ((dx * hx + dz * hz) / l < 0.35) continue;
      const u = Math.max(0, Math.min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (l * l)));
      const d = Math.hypot(p[i] + dx * u - x, p[i + 1] + dz * u - z);
      if (d < (best?.d ?? maxD)) best = { lane: li, s: L.cum[i >> 1] + u * l, d };
    }
  }
  return best;
}

/** Lane stretches between `lo` and `hi` metres ahead of a point on a lane, every way it can go. */
export function lanesAhead(lanes: readonly Lane[], from: { lane: number; s: number }, lo: number, hi: number) {
  const out: { lane: number; s0: number; s1: number; m: number }[] = [];
  const seen = new Set<number>();
  const q: [number, number][] = [[from.lane, -from.s]];
  while (q.length && seen.size < 220) {
    const [li, at] = q.shift()!;
    if (seen.has(li)) continue;
    seen.add(li);
    const L = lanes[li];
    if (L.busOnly || L.tunnel) continue;
    const s0 = Math.max(4, lo - at), s1 = Math.min(L.len - 6, hi - at);
    if (s1 > s0) out.push({ lane: li, s0, s1, m: at + s0 });
    if (at + L.len < hi) for (const n of L.next) q.push([n, at + L.len + 8]);
  }
  return out;
}

/** A small canvas painted once. */
export function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Lit signs and light columns: additive, no light of its own, no depth write. */
export const glow = (map: THREE.Texture, opacity = 1, side: THREE.Side = THREE.DoubleSide) =>
  new THREE.MeshBasicMaterial({ map, transparent: true, opacity, side, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

/** The pill at the top of the screen (style.css .job-line), under the delivery app's and the route bar. */
export class JobLine {
  private el: HTMLDivElement | null = null;
  text = '';
  set(text: string | null, warn = false) {
    if (text === null) {
      this.el?.classList.remove('on');
      this.text = '';
      return;
    }
    if (!this.el) {
      this.el = document.createElement('div');
      this.el.className = 'job-line';
      this.el.style.top = '72px';
      document.getElementById('hud')?.appendChild(this.el);
    }
    if (text !== this.text) this.el.textContent = this.text = text;
    this.el.classList.add('on');
    this.el.classList.toggle('late', warn);
  }
}
