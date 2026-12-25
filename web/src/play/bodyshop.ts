// 새얼굴공업사: a repair and paint shop, one booth beside a petrol station here and there (loaded
// with the other side activities, sidejobs.ts). Drive in, pick a colour (number keys), G: the screen
// goes dark for a moment and the car comes out straightened, repainted, on other plates, facing the road. The police
// give up on the old description only if none of them has the player in sight at that moment
// (Play.sighted). The places are baked by tools/world/bodyshop_sites.mjs
// (public/data/seoul.bodyshops.json: x, z, yaw out of the booth's mouth).
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Play } from './play';
import { level } from './level';
import { bmMaterial } from '../render/bmtex';
import { PAINT_SHARE, TAXI_SHARE } from '../render/cars';
import { damageTotal } from '../render/damage';
import { CAR_HALF, type CarInst } from '../render/traffic';
import { snowTop } from '../render/topsnow';
import { JobLine, paint, toLocal, toWorld, won } from './jobkit';
import { records } from './jobrecords';

export interface ShopDeps {
  game: Game;
  play: Play;
  scene: THREE.Scene;
  /** The parked cars (CarLayer): none may stand where a booth goes up. */
  cars: { readonly parkedCars: readonly CarInst[]; takeParked(c: CarInst): void };
  toast: (t: string, ms?: number) => void;
}

/** Every number of the shop in one place. */
export const SHOP = {
  /** Paint and plates, a wreck's worth of dents on top, and per star when the police are looking. */
  base: 80000,
  dents: 180000,
  star: 60000,
  /** Seconds: into the dark, in the dark, out again. */
  fade: [0.6, 2.2, 0.7] as [number, number, number],
  build: 260,
  drop: 400,
};
/** Outer half width and half length, height (bodyshop_sites.mjs uses the first two). */
export const BOOTH = { hw: 2.7, hl: 4.4, h: 3.5, wall: 0.16 };

interface Site { x: number; z: number; yaw: number; group: THREE.Group | null; solid: boolean; bad: boolean }

export class BodyShop {
  sites: Site[] = [];
  private t = 0;
  private wait = 0;
  private near: Site | null = null;
  private line = new JobLine();
  private work: { site: Site; t: number; done: boolean; cost: number; color: number; plate: string; cleared: boolean; seen: boolean } | null = null;
  /** The shades on offer for the car that stands in the booth, and the one picked. */
  private shades: number[] = [];
  private pick = 0;
  private card: HTMLDivElement | null = null;
  private dark: HTMLDivElement | null = null;
  private bad = 0;
  private mats: ReturnType<typeof makeMats> | null = null;
  /** The last job (debug). */
  last: { cost: number; from: number; to: number; plate: string; cleared: boolean; seen: boolean; stars: number } | null = null;

  constructor(private d: ShopDeps, private placed: (list: { x: number; z: number }[]) => void) {
    void fetch('data/seoul.bodyshops.json')
      .then((r) => (r.ok ? (r.json() as Promise<{ shops: number[] }>) : { shops: [] }))
      .then((j) => {
        for (let k = 0; k + 2 < j.shops.length; k += 3) this.sites.push({ x: j.shops[k], z: j.shops[k + 1], yaw: j.shops[k + 2], group: null, solid: false, bad: false });
        placed(this.sites);
      })
      .catch(() => undefined);
  }

  get busy() {
    return !!this.work;
  }

  /** What it costs for this car now (the stars count only while they can be shaken off). */
  cost() {
    const { play } = this.d;
    return this.repair() + (play.sighted ? 0 : play.stars * SHOP.star);
  }

  /** Paint, plates and dents alone. */
  private repair() {
    const c = this.d.play.car!;
    const hurt = Math.min(1, damageTotal(c) / 3 + (c.eng ?? 0) / 250 + (c.glassBits || c.glassWeb ? 0.15 : 0));
    return Math.round((SHOP.base + SHOP.dents * hurt) / 1000) * 1000;
  }

  private refuses(): string | null {
    const c = this.d.play.car!;
    if (c.t === 4 || c.t === 5) return '큰 차는 들어가지 않습니다';
    if (c.t >= 12) return '자전거는 받지 않습니다';
    if (c.t === 0 && c.route === 1) return '경찰차는 받지 않습니다';
    if (c.fireT !== undefined) return '불이 난 차는 받지 않습니다';
    return null;
  }

  key(code: string): boolean {
    if (this.work) return code !== 'Escape' && code !== 'KeyP';
    if (!this.near || !this.d.play.car) return false;
    if (/^Digit[1-9]$/.test(code) && this.shades.length) {
      this.choose(Number(code.slice(5)) - 1);
      return true;
    }
    if (code !== 'KeyG') return false;
    const no = this.refuses();
    if (no) {
      this.d.toast(no, 2000);
      return true;
    }
    if (Math.abs(this.d.play.car.v) > 1.5) {
      this.d.toast('차를 세워 주세요', 1600);
      return true;
    }
    const cost = this.cost();
    if (this.d.play.money < cost) {
      this.d.toast(`돈이 모자랍니다 · ${won(cost)}`, 2200);
      return true;
    }
    const color = this.shades[this.pick] ?? this.d.play.car.color;
    // (no plate in the country starts with 00)
    const plate = `00${'가나다라마거너더러머고노도로모'[Math.floor(Math.random() * 15)]} ${1000 + Math.floor(Math.random() * 9000)}`;
    this.work = { site: this.near, t: 0, done: false, cost: this.repair(), color, plate, cleared: false, seen: false };
    this.line.set(null);
    this.offer(null);
    return true;
  }

  /** The colours painted for this car (a taxi stays a taxi), one other than its own picked to start with. */
  private offer(c: CarInst | null) {
    if (!c) {
      this.shades = [];
      if (this.card) this.card.style.display = 'none';
      return;
    }
    this.shades = c.t === 3 ? TAXI_SHARE.flatMap(([, l]) => l) : PAINT_SHARE.map(([, l]) => l[l.length >> 1]);
    const others = this.shades.map((_, i) => i).filter((i) => apart(this.shades[i], c.color) >= 90);
    if (!this.card) {
      this.card = document.createElement('div');
      this.card.style.cssText = 'position:absolute;left:50%;top:110px;transform:translateX(-50%);gap:8px;padding:9px 13px;border-radius:12px;background:rgba(18,22,26,0.82);pointer-events:none;z-index:6;font:700 12px/1 Pretendard,sans-serif;color:#dfe5ea';
      (document.getElementById('hud') ?? document.body).appendChild(this.card);
    }
    this.card.style.display = 'flex';
    this.choose(others[Math.floor(Math.random() * others.length)] ?? 0);
  }

  private choose(i: number) {
    if (i >= this.shades.length) return;
    this.pick = i;
    this.card!.innerHTML = this.shades
      .map((h, k) => `<div style="text-align:center"><div style="width:34px;height:34px;border-radius:8px;margin-bottom:6px;background:linear-gradient(160deg,rgba(255,255,255,0.35),rgba(255,255,255,0) 45%),#${h.toString(16).padStart(6, '0')};box-shadow:0 0 0 ${k === i ? '3px #e4b866' : '1px rgba(255,255,255,0.3)'}"></div>${k + 1}</div>`)
      .join('');
  }

  update(dt: number, pv: ArrayLike<number>, quiet: boolean) {
    this.t += dt;
    if (this.work) return this.step(dt);
    if (this.t >= this.wait) {
      this.wait = this.t + 0.6;
      this.stream(pv[0], pv[2]);
    }
    let at: Site | null = null;
    const c = this.d.play.car;
    if (c && !quiet && !this.d.play.boarding && level.same(c.y, 0))
      for (const s of this.sites) {
        if (!s.group || Math.abs(s.x - c.x) > 12 || Math.abs(s.z - c.z) > 12) continue;
        const [lx, lz] = toLocal(s, c.x, c.z);
        if (Math.abs(lx) < BOOTH.hw && lz > -BOOTH.hl && lz < BOOTH.hl - 1.2) at = s;
      }
    if (at) {
      const { play } = this.d, no = this.refuses();
      if (no) this.offer(null);
      else if (!this.shades.length) this.offer(play.car);
      this.line.set(no ? `새얼굴공업사 · ${no}` : `새얼굴공업사 · 숫자 키: 색 · G: 판금·도색·번호판 (${won(this.cost())})${play.stars ? (play.sighted ? ' · 경찰이 보고 있어 수배는 풀리지 않습니다' : ' · 수배도 풀립니다') : ''}`, !!play.stars && play.sighted);
    } else if (this.near) {
      this.line.set(null);
      this.offer(null);
    }
    this.near = at;
  }

  private step(dt: number) {
    const w = this.work!, { play } = this.d, c = play.car;
    const [a, b, e] = SHOP.fade;
    w.t += dt;
    if (!c || play.state !== 'play') {
      this.shade(0, '');
      this.work = null;
      return;
    }
    // Held where it stands; turned to face the road while it is dark.
    c.v = 0;
    c.vx = c.vz = c.w = 0;
    c.steer = 0;
    if (!w.done && w.t > a + b * 0.8) {
      w.done = true;
      const from = c.color, stars = play.stars;
      // Did anyone watch it happen? (Never cleared under a policeman's eyes, nor paid for then.)
      // (the stars are those of this moment: more may have come, or a patrol lost the car, since G)
      w.seen = play.sighted;
      const shake = stars > 0 && !w.seen && play.money >= w.cost + stars * SHOP.star;
      if (shake) w.cost += stars * SHOP.star;
      c.dmg = undefined;
      c.eng = 0;
      c.fireT = undefined;
      c.glassBits = 0;
      c.glassWeb = 0;
      c.color = w.color;
      const [x, z] = toWorld(w.site, 0, 0.4);
      Object.assign(c, { x, z, yaw: w.site.yaw });
      play.money -= w.cost;
      play.events.push({ k: 'cash' });
      if (shake) {
        play.loseHeat();
        w.cleared = true;
        records.shop.cleared++;
      }
      records.shop.visits++;
      records.shop.spent += w.cost;
      this.last = { cost: w.cost, from, to: w.color, plate: w.plate, cleared: w.cleared, seen: w.seen, stars };
      this.d.toast(`새 번호판 ${w.plate} · ${won(w.cost)}${stars ? (w.cleared ? ' · 수배 해제' : w.seen ? ' · 경찰이 보고 있었습니다, 수배는 그대로입니다' : ' · 돈이 모자라 수배는 그대로입니다') : ''}`, 4200);
    }
    const k = w.t < a ? w.t / a : w.t < a + b ? 1 : Math.max(0, 1 - (w.t - a - b) / e);
    this.shade(k, w.plate);
    if (w.t >= a + b + e) {
      this.shade(0, '');
      this.work = null;
    }
  }

  /** The dark screen with the work sheet on it. */
  private shade(k: number, plate: string) {
    if (!this.dark) {
      if (k <= 0) return;
      this.dark = document.createElement('div');
      this.dark.style.cssText = 'position:absolute;inset:0;background:#07090b;pointer-events:none;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;font:600 15px/1.5 Pretendard,sans-serif;color:#b9c4cc';
      (document.getElementById('hud') ?? document.body).appendChild(this.dark);
    }
    this.dark.style.display = k > 0 ? 'flex' : 'none';
    this.dark.style.opacity = String(k);
    if (plate && this.dark.dataset.plate !== plate) {
      this.dark.dataset.plate = plate;
      this.dark.innerHTML =
        `<div style="letter-spacing:0.08em">새얼굴공업사</div>` +
        `<div style="background:#f3f3ee;color:#15171a;border:3px solid #15171a;outline:3px solid #f3f3ee;border-radius:7px;text-shadow:none;padding:6px 26px;font:800 44px/1.15 Pretendard,sans-serif;letter-spacing:0.04em">${plate}</div>` +
        `<div>판금 · 도색 · 번호판 교체</div>`;
    }
  }

  // ------------------------------------------------------------------ the booths
  private stream(px: number, pz: number) {
    for (const s of this.sites) {
      const q = Math.hypot(s.x - px, s.z - pz);
      if (s.group && q > SHOP.drop) {
        this.d.scene.remove(s.group);
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
      } else if (s.group) {
        if (q < 90) this.clear(s);
      } else if (!s.bad && q < SHOP.build) {
        this.build(s);
        return;
      }
    }
  }

  /** Street parking out of the booth and its drive (the alley bikes of sim/twowheel.ts are set
   * down as one walks, also after the booth is up); what the player or a service left stays. */
  private clear(s: Site) {
    const gone = this.d.cars.parkedCars.filter((c) => {
      if (Math.abs(c.x - s.x) > 14 || Math.abs(c.z - s.z) > 14 || this.d.play.solids().includes(c)) return false;
      const [lx, lz] = toLocal(s, c.x, c.z);
      return Math.abs(lx) < BOOTH.hw + 1 && lz > -BOOTH.hl - 1 && lz < BOOTH.hl + 6;
    });
    for (const c of gone) {
      this.d.cars.takeParked(c);
      if (c.t < 10) this.d.game.clear_footprint(c.x, c.z, CAR_HALF[c.t][1] + 0.35);
    }
  }

  private build(s: Site) {
    const { game, scene } = this.d, { hw, hl, h, wall } = BOOTH;
    if (!s.solid) {
      // Something else may have been built there since the places were baked (a complex, a park).
      for (const [lx, lz] of [[0, 0], [1.4, 2.6], [-1.4, 2.6], [1.4, -2.6], [-1.4, -2.6], [0, hl + 2]]) {
        const [x, z] = toWorld(s, lx, lz), r = game.resolve_circle(x, z, 0.8);
        if (Math.abs(r[0] - Math.fround(x)) + Math.abs(r[1] - Math.fround(z)) > 1e-3) {
          s.bad = true;
          // no such shop, then: off the maps and out of the phone
          this.sites = this.sites.filter((q) => q !== s);
          this.placed(this.sites);
          this.bad++;
          return;
        }
      }
    }
    this.clear(s);
    const M = (this.mats ??= makeMats());
    const g = new THREE.Group();
    g.name = 'surface:bodyshop';
    g.position.set(s.x, game.ground_y(s.x, s.z), s.z);
    g.rotation.y = s.yaw;
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, cast = false) => {
      const q = new THREE.Mesh(geo, m);
      q.position.set(x, y, z);
      q.castShadow = cast;
      q.receiveShadow = true;
      g.add(q);
      return q;
    };
    /** A box whose texture runs in metres (sx, sy per repeat). */
    const slab = (w: number, hh: number, l: number, sx: number, sy: number) => {
      const b = new THREE.BoxGeometry(w, hh, l), uv = b.attributes.uv, n = b.attributes.normal, p = b.attributes.position;
      for (let i = 0; i < uv.count; i++) {
        const top = Math.abs(n.getY(i)) > 0.5;
        const u = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i), v = top ? p.getZ(i) : p.getY(i) + hh / 2;
        uv.setXY(i, u / sx, v / sy);
      }
      return b;
    };
    const L = hl * 2, W = hw * 2;
    for (const sx of [-1, 1]) {
      // (their feet a little into the ground: long pieces follow the land less closely than it does)
      add(slab(wall, h + 0.2, L, 2.4, h + 0.2), M.panel, sx * (hw - wall / 2), h / 2 - 0.1, 0, true);
      // the white lining with its light tubes
      const lin = add(new THREE.PlaneGeometry(L - 0.2, h - 0.2), M.lining, sx * (hw - wall - 0.012), h / 2, 0);
      lin.rotation.y = -sx * (Math.PI / 2);
      const tube = add(new THREE.PlaneGeometry(L - 1.4, 0.62), M.tubes, sx * (hw - wall - 0.03), 2.55, 0);
      tube.rotation.y = -sx * (Math.PI / 2);
    }
    add(slab(W, h + 0.2, wall, 2.4, h + 0.2), M.panel, 0, h / 2 - 0.1, -hl + wall / 2, true);
    add(new THREE.PlaneGeometry(W - 2 * wall, h - 0.2), M.shelf, 0, h / 2, -hl + wall + 0.012);
    add(slab(W + 0.3, 0.18, L + 0.5, 1.2, 1.2), M.roof, 0, h + 0.09, 0.1, true);
    // (clear of the roof's underside: on a slope the two bend with the land in different pieces)
    const ceil = add(new THREE.PlaneGeometry(W - 2 * wall, L - 0.2), M.lining, 0, h - 0.07, 0);
    ceil.rotation.x = Math.PI / 2;
    for (const sx of [-1, 1]) {
      const tube = add(new THREE.PlaneGeometry(0.62, L - 1.4), M.tubesUp, sx * 1.3, h - 0.11, 0);
      tube.rotation.x = Math.PI / 2;
    }
    const floor = add(new THREE.PlaneGeometry(W - 2 * wall, L + 0.6), M.floor, 0, 0.035, 0.3);
    floor.rotation.x = -Math.PI / 2;
    // the rolled shutter over the mouth, the sign above it on both long sides' corner too
    const roll = add(new THREE.CylinderGeometry(0.2, 0.2, W - 0.3, 14), M.roll, 0, h - 0.24, hl - 0.24, true);
    roll.rotation.z = Math.PI / 2;
    add(new THREE.PlaneGeometry(W + 0.3, 1.02), M.sign, 0, h + 0.58, hl + 0.36);
    const back = add(slab(W + 0.3, 1.02, 0.1, 1.2, 1.2), M.roof, 0, h + 0.58, hl + 0.3, true);
    back.receiveShadow = false;
    for (const sx of [-1, 1]) add(slab(0.14, h, 0.14, 0.14, 1), M.post, sx * (hw - 0.07), h / 2, hl + 0.02);
    // worn tyres in the back corners and a stack by the mouth
    const tyre = (x: number, z: number, n: number, y0 = 0.03) => {
      for (let k = 0; k < n; k++) {
        const q = add(new THREE.TorusGeometry(0.24, 0.1, 10, 22), M.tyre, x + Math.sin(k * 2.1) * 0.03, y0 + 0.1 + k * 0.2, z + Math.cos(k * 2.9) * 0.03, k === n - 1);
        q.rotation.x = Math.PI / 2;
      }
    };
    tyre(-hw + 0.62, -hl + 0.62, 4);
    tyre(hw - 0.62, -hl + 0.62, 3);
    g.traverse((o) => {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    });
    scene.add(g);
    s.group = g;
    if (!s.solid) {
      const out: number[] = [];
      const box = (lx: number, lz: number, bx: number, bz: number, top: number) => out.push(...toWorld(s, lx, lz), s.yaw, bx, bz, top);
      for (const sx of [-1, 1]) box(sx * (hw - wall / 2), 0, wall / 2, hl, h);
      box(0, -hl + wall / 2, hw, wall / 2, h);
      for (const sx of [-1, 1]) box(sx * (hw - 0.62), -hl + 0.62, 0.32, 0.32, 0.8);
      game.add_obstacles(new Float32Array(out));
      s.solid = true;
    }
  }

  report() {
    const c = this.d.play.car;
    return {
      sites: this.sites.length, built: this.sites.filter((s) => s.group).length, bad: this.bad, inside: !!this.near, line: this.line.text, work: this.work ? +this.work.t.toFixed(2) : null, last: this.last,
      cost: c ? this.cost() : null, sighted: this.d.play.sighted, list: this.sites.map((s) => [s.x, s.z, s.yaw]),
    };
  }
}

const apart = (a: number, b: number) => Math.abs((a >> 16) - (b >> 16)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255));

/** Specks of `n` greys over what is there. */
function specks(g: CanvasRenderingContext2D, w: number, h: number, n: number, k: number, seed: number) {
  let s = seed;
  const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    const v = r() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${r() * k})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
  return r;
}

function makeMats() {
  const std = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.75, ...o });
  // Insulated wall panels: ribs, a slate band along the foot, rain streaks and rust at the joints.
  const panel = paint(512, 512, (g) => {
    g.fillStyle = '#c9ccca';
    g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 32) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      g.fillRect(x, 0, 3, 512);
      g.fillStyle = 'rgba(40,48,54,0.3)';
      g.fillRect(x + 20, 0, 3, 512);
    }
    g.fillStyle = '#40576b';
    g.fillRect(0, 372, 512, 140);
    g.fillStyle = '#d8d2bd';
    g.fillRect(0, 360, 512, 12);
    const r = specks(g, 512, 512, 2600, 0.07, 41);
    for (let k = 0; k < 34; k++) {
      const x = r() * 512, l = 50 + r() * 260, v = g.createLinearGradient(0, 0, 0, l);
      v.addColorStop(0, 'rgba(70,58,44,0.26)');
      v.addColorStop(1, 'rgba(70,58,44,0)');
      g.fillStyle = v;
      g.fillRect(x, 0, 2 + r() * 5, l);
    }
    g.fillStyle = 'rgba(20,24,28,0.6)';
    g.fillRect(0, 0, 3, 512);
  }, true);
  // Booth lining: white steel sheets, screws, a haze of old overspray low down.
  const lining = paint(512, 256, (g) => {
    g.fillStyle = '#e9ebe8';
    g.fillRect(0, 0, 512, 256);
    const r = specks(g, 512, 256, 900, 0.05, 77);
    for (let k = 0; k < 60; k++) {
      const x = r() * 512, y = 150 + r() * 100, q = 14 + r() * 46, v = g.createRadialGradient(x, y, 1, x, y, q);
      const c = ['138,44,42', '58,95,143', '110,116,122', '78,95,74', '40,42,46'][Math.floor(r() * 5)];
      v.addColorStop(0, `rgba(${c},0.12)`);
      v.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = v;
      g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    g.fillStyle = 'rgba(80,88,92,0.55)';
    for (let x = 0; x <= 512; x += 128) g.fillRect(x - 1, 0, 2, 256);
    for (let x = 8; x < 512; x += 128) for (let y = 10; y < 256; y += 40) g.fillRect(x, y, 4, 4);
  });
  const tubesOf = (w: number, h: number, up: boolean) =>
    paint(w, h, (g) => {
      g.fillStyle = '#9aa2a6';
      g.fillRect(0, 0, w, h);
      const n = 4, len = (up ? h : w) / n;
      for (let k = 0; k < n; k++)
        for (const o of [0.3, 0.7]) {
          const a = k * len + 8, l = len - 16, t = o * (up ? w : h) - 7;
          g.fillStyle = '#fbfdff';
          if (up) g.fillRect(t, a, 14, l);
          else g.fillRect(a, t, l, 14);
          g.fillStyle = 'rgba(228,240,248,0.5)';
          if (up) g.fillRect(t - 7, a, 28, l);
          else g.fillRect(a, t - 7, l, 28);
        }
    });
  // The back wall: shelves of paint cans, hoses and a masking-paper roll.
  const shelf = paint(512, 384, (g) => {
    g.fillStyle = '#dfe1dd';
    g.fillRect(0, 0, 512, 384);
    const r = specks(g, 512, 384, 900, 0.06, 5);
    const tins = ['#8c2a2a', '#2c4f86', '#6f747a', '#e8e6df', '#3d5a45', '#b9822f', '#1b1c1e', '#9da1a6'];
    for (const y of [120, 196, 272]) {
      g.fillStyle = '#6d7276';
      g.fillRect(56, y, 400, 9);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(56, y + 9, 400, 8);
      for (let x = 66; x < 436; ) {
        const w = 20 + r() * 14, h = 30 + r() * 20, c = tins[Math.floor(r() * tins.length)];
        g.fillStyle = '#c3c7c9';
        g.fillRect(x, y - h, w, h);
        g.fillStyle = c;
        g.fillRect(x, y - h * 0.78, w, h * 0.52);
        g.fillStyle = 'rgba(255,255,255,0.4)';
        g.fillRect(x + 3, y - h, 3, h);
        if (r() < 0.4) {
          g.fillStyle = c;
          g.fillRect(x + w * 0.4, y - h, 4, h * (0.3 + r() * 0.5));
        }
        x += w + 5 + r() * 16;
      }
    }
    for (const x of [48, 252, 456]) {
      g.fillStyle = '#575c60';
      g.fillRect(x, 60, 8, 324);
    }
    g.strokeStyle = '#8c2a2a';
    g.lineWidth = 5;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.arc(487, 200, 8 + k * 4, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#5d4a33';
    g.fillRect(90, 318, 150, 46);
    g.fillStyle = '#cdb892';
    g.fillRect(96, 322, 138, 38);
  });
  // Painted concrete, masking lines and years of overspray round where the cars stood.
  const floor = paint(512, 768, (g) => {
    g.fillStyle = '#7d8380';
    g.fillRect(0, 0, 512, 768);
    const r = specks(g, 512, 768, 5200, 0.12, 19);
    for (let k = 0; k < 220; k++) {
      const a = r() * Math.PI * 2, x = 256 + Math.cos(a) * (150 + r() * 70), y = 384 + Math.sin(a) * (270 + r() * 80), q = 8 + r() * 34;
      const c = ['138,44,42', '44,79,134', '232,230,223', '61,90,69', '27,28,30', '185,130,47'][Math.floor(r() * 6)];
      const v = g.createRadialGradient(x, y, 1, x, y, q);
      v.addColorStop(0, `rgba(${c},0.3)`);
      v.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = v;
      g.fillRect(x - q, y - q, q * 2, q * 2);
    }
    g.fillStyle = '#d9c98c';
    g.fillRect(62, 0, 9, 768);
    g.fillRect(441, 0, 9, 768);
    g.strokeStyle = 'rgba(20,22,24,0.5)';
    g.lineWidth = 2;
    for (let y = 0; y < 768; y += 192) g.strokeRect(-4, y, 520, 192);
  });
  const sign = paint(1024, 192, (g) => {
    g.fillStyle = '#23394b';
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#e4dcc3';
    g.fillRect(0, 150, 1024, 42);
    g.fillStyle = '#f7f4e8';
    g.font = '800 104px Pretendard, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.fillText('새얼굴공업사', 168, 78);
    g.fillStyle = '#23394b';
    g.font = '700 30px Pretendard, sans-serif';
    g.textAlign = 'center';
    g.fillText('판금 · 도색 · 유리 · 번호판  |  차 타고 들어오세요', 512, 172);
    // its mark: a door mirror with a smile
    g.fillStyle = '#d8a04c';
    g.beginPath();
    g.ellipse(88, 76, 52, 40, -0.18, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#23394b';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(88, 66, 24, 0.45, Math.PI - 0.45);
    g.stroke();
    g.fillStyle = '#e4dcc3';
    g.font = '700 44px Pretendard, sans-serif';
    g.textAlign = 'right';
    g.fillText('당일 출고', 990, 82);
  });
  const roll = paint(256, 64, (g) => {
    for (let x = 0; x < 256; x += 16) {
      const v = g.createLinearGradient(x, 0, x + 16, 0);
      v.addColorStop(0, '#71777b');
      v.addColorStop(0.5, '#b8bdc0');
      v.addColorStop(1, '#5d6266');
      g.fillStyle = v;
      g.fillRect(x, 0, 16, 64);
    }
    specks(g, 256, 64, 300, 0.12, 3);
  });
  const post = paint(64, 256, (g) => {
    g.fillStyle = '#d8b13c';
    g.fillRect(0, 0, 64, 256);
    g.fillStyle = '#222427';
    for (let k = -2; k < 8; k++) {
      g.beginPath();
      g.moveTo(0, k * 40 + 30);
      g.lineTo(64, k * 40);
      g.lineTo(64, k * 40 + 20);
      g.lineTo(0, k * 40 + 50);
      g.fill();
    }
    specks(g, 64, 256, 420, 0.25, 9);
  }, true);
  const tyre = paint(256, 64, (g) => {
    g.fillStyle = '#26282a';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = 'rgba(8,9,10,0.8)';
    for (let x = 0; x < 256; x += 9) g.fillRect(x, 0, 3, 26);
    g.fillStyle = 'rgba(150,146,136,0.18)';
    g.fillRect(0, 40, 256, 5);
    specks(g, 256, 64, 500, 0.16, 13);
  }, true);
  tyre.repeat.set(4, 1);
  return {
    panel: std(panel),
    lining: std(lining, { roughness: 0.55, emissive: 0xffffff, emissiveMap: lining, emissiveIntensity: 0.32 }),
    tubes: new THREE.MeshBasicMaterial({ map: tubesOf(1024, 64, false) }),
    tubesUp: new THREE.MeshBasicMaterial({ map: tubesOf(64, 1024, true) }),
    shelf: std(shelf, { emissive: 0xffffff, emissiveMap: shelf, emissiveIntensity: 0.28 }),
    floor: std(floor, { roughness: 0.6, emissive: 0xffffff, emissiveMap: floor, emissiveIntensity: 0.14, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }),
    roof: snowTop(bmMaterial('corrugated_iron_02', 1, 1, 0xb9bec0)),
    sign: std(sign, { roughness: 0.45, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.4 }),
    roll: std(roll, { metalness: 0.4, roughness: 0.5 }),
    post: std(post),
    tyre: std(tyre, { roughness: 0.95 }),
  };
}
