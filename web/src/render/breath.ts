// Breath in the cold (입김): a pale puff in front of the mouth of the protagonist and the people
// near the camera at each out-breath, drifting forward and up with the wind and fading in about
// a second and a half.
//
// How visible: by the air (sim/climate.ts), from about 7 °C down (a trace) to full below -3 °C,
// more in damp air; quicker breathing when running. Breathing every 3.2-4.6 s (rest; per person,
// seeded), the out-breath a third of it. The mouth: the head point of the walker (crowd heights
// from the core), 10 cm forward. Estimates from photographs and the physics of condensation (the
// dew point of exhaled air), not measurements.
//
// One small THREE.Points (a pool of puffs) built the first time it is cold enough, so the first
// screen has no program of its own for it; drawn only near the camera.
import * as THREE from 'three';

const POOL = 360;
/** People breathing visibly: the nearest this many to the camera (and the protagonist). */
const PEOPLE = 40;
const RANGE = 28;
const LIFE = 1.5;

export interface BreathAir {
  temp: number;
  humidity: number;
  wind: number;
  windTo: number;
}

export class Breath {
  readonly group = new THREE.Group();
  private pts: THREE.Points | null = null;
  private pos = new Float32Array(POOL * 3);
  private vel = new Float32Array(POOL * 3);
  private age = new Float32Array(POOL).fill(LIFE);
  private seed = new Float32Array(POOL);
  private aPos!: THREE.BufferAttribute;
  private aAge!: THREE.BufferAttribute;
  private next = 0;
  /** Per person: time to the next puff (crowd index -> s); the protagonist at -1. */
  private due = new Map<number, number>();
  private u = {
    uLight: { value: 1 },
    uScale: { value: 400 },
    uStrength: { value: 0 },
  };
  /** How visible breath is now, 0..1 (debug). */
  k = 0;
  /** Puffs started (debug). */
  puffs = 0;
  private since: number | undefined;

  constructor() {
    this.group.name = 'surface:breath';
  }

  private build() {
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aAge = new THREE.BufferAttribute(new Float32Array(POOL * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos);
    g.setAttribute('aAge', this.aAge);
    const m = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `
        #include <kta_warp_vertex>
        uniform float uScale; uniform float uStrength;
        attribute vec2 aAge; // x: age / life (0..1, 1 = gone), y: seed
        varying float vA; varying vec2 vS;
        void main() {
          float t = aAge.x;
          vec4 mv = viewMatrix * ktaBend(vec4(position, 1.0));
          gl_Position = projectionMatrix * mv;
          // the puff grows from the lips (6 cm) to a loose cloud (40-55 cm)
          float size = mix(0.06, 0.42 + 0.13 * aAge.y, sqrt(t));
          gl_PointSize = t >= 1.0 ? 0.0 : clamp(size * uScale / -mv.z, 1.0, 220.0);
          // dense at first, thinning as it spreads
          vA = t >= 1.0 ? 0.0 : uStrength * smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.6) * 0.34;
          vA *= smoothstep(0.35, 1.2, -mv.z);
          vS = vec2(aAge.y * 6.2831, aAge.y * 3.7);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uLight; varying float vA; varying vec2 vS;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          // a soft, slightly lumpy blob (two offset lobes)
          float r = length(d);
          float r2 = length(d - 0.12 * vec2(cos(vS.x), sin(vS.x)));
          float a = exp(-r * r * 14.0) * 0.7 + exp(-r2 * r2 * 22.0) * 0.45;
          a *= smoothstep(0.5, 0.36, r);
          gl_FragColor = vec4(vec3(0.9, 0.92, 0.95) * uLight, a * vA);
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.pts = new THREE.Points(g, m);
    this.pts.frustumCulled = false;
    this.pts.renderOrder = 6;
    this.group.add(this.pts);
  }

  /** Strength of visible breath for this air: 0 (none) .. 1. */
  static visible(a: BreathAir) {
    const ss = (from: number, to: number, x: number) => THREE.MathUtils.smoothstep((x - from) / (to - from), 0, 1);
    return ss(7, -3, a.temp) * (0.55 + 0.45 * ss(0.3, 0.85, a.humidity)) * (1 - 0.5 * ss(6, 14, a.wind));
  }

  private emit(x: number, y: number, z: number, yaw: number, a: BreathAir, run: number) {
    const i = this.next;
    this.next = (this.next + 1) % POOL;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    this.pos[i * 3] = x + fx * 0.1;
    this.pos[i * 3 + 1] = y;
    this.pos[i * 3 + 2] = z + fz * 0.1;
    const out = 0.55 + 0.35 * Math.random() + 0.4 * run;
    // the street wind is slower among the buildings
    const w = Math.min(4, a.wind * 0.35);
    this.vel[i * 3] = fx * out + Math.cos(a.windTo) * w;
    this.vel[i * 3 + 1] = 0.05 + 0.1 * Math.random();
    this.vel[i * 3 + 2] = fz * out + Math.sin(a.windTo) * w;
    this.age[i] = 0;
    this.seed[i] = Math.random();
    this.puffs++;
  }

  /**
   * Each frame. `crowd`: 4 floats a person (x, z, yaw, -), `heads`: their feet heights (core);
   * `hero`: the protagonist's mouth and heading and speed, or null (driving, indoors).
   */
  update(dt: number, air: BreathAir, sheltered: boolean, cam: THREE.Vector3, night: number, crowd: Float32Array, feet: Float32Array, n: number, hero: { x: number; y: number; z: number; yaw: number; speed: number } | null) {
    const k = sheltered ? 0 : Breath.visible(air);
    this.k = k;
    // (not on the first screen: its program is made a while after the start)
    this.since ??= performance.now();
    if (!this.pts && (k <= 0.01 || performance.now() - this.since < 20000)) return;
    if (!this.pts) this.build();
    this.u.uStrength.value = Math.min(1, k * 1.15);
    this.u.uLight.value = THREE.MathUtils.lerp(1, 0.5, night);
    // gl_PointSize per metre at 1 m: the drawing buffer height over the view's tan(fov / 2) (set by the caller)
    if (k > 0.01) {
      const breathe = (key: number, x: number, y: number, z: number, yaw: number, run: number) => {
        let t = this.due.get(key);
        if (t === undefined) t = Math.random() * 3.5;
        t -= dt;
        if (t <= 0) {
          this.emit(x, y, z, yaw, air, run);
          // one puff now and a second a moment later in the same out-breath (a longer plume)
          t = run > 0.5 ? 1.1 + Math.random() * 0.6 : 3.2 + Math.random() * 1.4;
          if (Math.random() < 0.6) this.due.set(key - 0.5, 0.18);
        }
        this.due.set(key, t);
      };
      if (hero) breathe(-1, hero.x, hero.y, hero.z, hero.yaw, Math.min(1, Math.max(0, (hero.speed - 1.8) / 2)));
      // the second half of an out-breath (keys k - 0.5)
      for (const [key, t] of this.due) {
        if (Math.floor(key) === key) continue;
        const nt = t - dt;
        if (nt > 0) {
          this.due.set(key, nt);
          continue;
        }
        this.due.delete(key);
        const i = key + 0.5;
        if (i < 0) {
          if (hero) this.emit(hero.x, hero.y, hero.z, hero.yaw, air, 0);
        } else if (i < n) this.emit(crowd[i * 4], feet[i] + 1.5, crowd[i * 4 + 1], crowd[i * 4 + 2], air, 0);
      }
      // the nearest people to the camera
      const near: [number, number][] = [];
      for (let i = 0; i < n; i++) {
        const dx = crowd[i * 4] - cam.x, dz = crowd[i * 4 + 1] - cam.z;
        const d = dx * dx + dz * dz;
        if (d < RANGE * RANGE) near.push([d, i]);
      }
      if (near.length > PEOPLE) near.sort((a, b) => a[0] - b[0]).length = PEOPLE;
      for (const [, i] of near) breathe(i, crowd[i * 4], feet[i] + 1.5, crowd[i * 4 + 1], crowd[i * 4 + 2], 0);
      if (this.due.size > 400) this.due.clear();
    }
    // move the puffs: they slow as they mix with the air and rise a little (warm, damp air)
    const ageA = this.aAge.array as Float32Array;
    const drag = Math.exp(-dt * 2.2);
    let live = 0;
    for (let i = 0; i < POOL; i++) {
      if (this.age[i] >= LIFE) {
        ageA[i * 2] = 1;
        continue;
      }
      live++;
      this.age[i] += dt;
      this.vel[i * 3] *= drag;
      this.vel[i * 3 + 2] *= drag;
      this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * drag + 0.08 * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      ageA[i * 2] = Math.min(1, this.age[i] / LIFE);
      ageA[i * 2 + 1] = this.seed[i];
    }
    this.pts!.visible = live > 0;
    if (live > 0) {
      this.aPos.needsUpdate = true;
      this.aAge.needsUpdate = true;
    }
  }

  /** Point size scale: pixels for 1 m at 1 m (the drawing buffer height over 2 tan(fov / 2)). */
  setView(height: number, fovDeg: number) {
    this.u.uScale.value = height / (2 * Math.tan((fovDeg * Math.PI) / 360));
  }
}
