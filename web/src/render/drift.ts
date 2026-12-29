// What drifts through the air of a street (quality field `drift`, 높음·최상): leaves coming down in
// autumn, blossom in April, the spray that tyres throw up from a wet road, the smoke of tyres that slide.
//
// Two pools of a fixed size, filled round and round: nothing is made or thrown away while the game
// runs. Each pool is one instanced draw (one picture for both, painted once), and an empty pool is not
// drawn at all.
//
//   leaves  from the crowns that stand near the camera (render/seasonveg.ts knows where, and the
//           phenology what falls that day), so a bare alley has none. They sway and turn as they fall, go
//           with the wind, lie a while and are gone. Gusts lift some that lie.
//   mist    soft puffs behind wheels: water from about 20 km/h on a wet road, more with speed; pale
//           smoke from a wheel that locks or spins. They grow, slow down and thin out.
// The numbers are estimates from watching footage, not measurements.
import * as THREE from 'three';
import { Q } from '../settings';

export const DRIFT_ON = Q.drift > 0;
const LEAVES = Math.round(360 * Q.drift), MIST = Math.round(520 * Q.drift);
const RANGE = 45;

export interface Crown { x: number; z: number; d: number; cell: number }
/** What comes down from a kind of tree today: how much (0..1) and its colour (linear). */
export interface Fall { rate: number; col: THREE.Color; petal: boolean }
export interface Wheel { x: number; y: number; z: number; vx: number; vz: number; half: number; long: number; yaw: number; slide: number }

/** Left half: a leaf (alpha cut), right half: a soft lumpy puff. */
function picture() {
  const s = 128, c = document.createElement('canvas');
  c.width = s * 2;
  c.height = s;
  const g = c.getContext('2d')!;
  g.translate(s / 2, s / 2);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(0, -56);
  g.bezierCurveTo(44, -40, 46, 14, 4, 44);
  g.lineTo(3, 60);
  g.lineTo(-3, 60);
  g.lineTo(-4, 44);
  g.bezierCurveTo(-46, 14, -44, -40, 0, -56);
  g.fill();
  g.strokeStyle = 'rgba(120,120,120,0.55)';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = -2; i < 3; i++) (g.moveTo(0, 14 * i + 16), g.lineTo(28, 14 * i - 6), g.moveTo(0, 14 * i + 16), g.lineTo(-28, 14 * i - 6));
  g.moveTo(0, -48);
  g.lineTo(0, 50);
  g.stroke();
  let seed = 11;
  const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  g.setTransform(1, 0, 0, 1, s * 1.5, s / 2);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 30, R = 12 + r() * 20;
    const k = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, R);
    k.addColorStop(0, 'rgba(255,255,255,0.16)');
    k.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = k;
    g.fillRect(-64, -64, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Drift {
  readonly group = new THREE.Group();
  readonly stats = { leaves: 0, mist: 0 };
  private lf: THREE.InstancedMesh | null = null;
  private mi: THREE.InstancedMesh | null = null;
  private tex: THREE.Texture | null = null;
  // leaves: place, speed, age (< 0: gone), rest (s it has lain), seed, size
  private L = new Float32Array(LEAVES * 9).fill(-1);
  private nextL = 0;
  private dueL = 0;
  // mist: place, speed, age, life, size, kind (0 water, 1 smoke)
  private M = new Float32Array(MIST * 10).fill(-1);
  private nextM = 0;
  private aM: THREE.InstancedBufferAttribute | null = null;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private t = 0;
  private u = { uLight: { value: new THREE.Color(1, 1, 1) } };

  constructor() {
    this.group.name = 'surface:drift';
    this.group.matrixAutoUpdate = false;
  }

  private build() {
    this.tex = picture();
    const quad = (u0: number) => {
      const g = new THREE.PlaneGeometry(1, 1), uv = g.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * 0.5);
      return g;
    };
    const lm = new THREE.MeshStandardMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
    this.lf = new THREE.InstancedMesh(quad(0), lm, LEAVES);
    this.lf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LEAVES * 3).fill(1), 3);
    this.lf.receiveShadow = true;
    const mm = new THREE.ShaderMaterial({
      uniforms: { ...this.u, map: { value: this.tex } },
      transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        #include <kta_warp_vertex>
        attribute vec4 aM; // size, alpha, turn, kind
        varying vec2 vUv; varying vec2 vK; varying vec3 vC;
        void main() {
          vUv = uv; vK = vec2(aM.y, aM.w);
          vec4 mv = viewMatrix * ktaBend(vec4(instanceMatrix[3].xyz, 1.0));
          float c = cos(aM.z), s = sin(aM.z);
          vec2 off = mat2(c, s, -s, c) * position.xy * aM.x;
          mv.xy += off;
          // (how high this corner is over the road: a card must be gone before the road cuts it)
          vC = vec3(position.xy * 2.0, instanceMatrix[3].y + off.y);
          vK.x *= smoothstep(0.6, 2.2, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D map; uniform vec3 uLight;
        varying vec2 vUv; varying vec2 vK; varying vec3 vC;
        void main() {
          float a = texture2D(map, vUv).a * vK.x * (1.0 - smoothstep(0.55, 1.0, length(vC.xy))) * smoothstep(0.0, 0.35, vC.z);
          if (a < 0.004) discard;
          gl_FragColor = vec4(uLight * mix(vec3(0.5, 0.53, 0.56), vec3(0.8, 0.79, 0.77), vK.y), a);
        }`,
    });
    const g = quad(0.5);
    this.aM = new THREE.InstancedBufferAttribute(new Float32Array(MIST * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aM', this.aM);
    this.mi = new THREE.InstancedMesh(g, mm, MIST);
    this.mi.renderOrder = 4;
    for (const o of [this.lf, this.mi]) {
      o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      o.frustumCulled = false;
      o.count = 0;
      o.visible = false;
      this.group.add(o);
    }
  }

  /**
   * Each frame. `crowns`: the trees near the camera (looked up now and then), `fall`: what their kinds
   * shed today, `wind` in m/s (x, z), `wheels`: cars near the camera, `wet` 0..1, `light` the air's.
   */
  update(dt: number, cam: THREE.Vector3, crowns: Crown[], fall: (cell: number) => Fall | null, wind: THREE.Vector2, wheels: Wheel[], wet: number, light: THREE.Color, floor: (x: number, z: number) => number) {
    if (dt <= 0) return;
    this.t += dt;
    this.u.uLight.value.copy(light);
    const gust = 0.6 + 0.4 * Math.sin(this.t * 0.7) * Math.sin(this.t * 0.23 + 1.3), w = Math.hypot(wind.x, wind.y);
    // Leaves let go: a tree in full fall sheds about one a second in a breeze.
    if (crowns.length) {
      this.dueL += dt * Math.min(crowns.length, 14) * (0.6 + 0.3 * w * gust);
      for (; this.dueL >= 1; this.dueL--) {
        const c = crowns[Math.floor(Math.random() * crowns.length)], f = c.d < RANGE ? fall(c.cell) : null;
        if (!f || Math.random() > f.rate) continue;
        if (!this.lf) this.build();
        const i = this.nextL, o = i * 9, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 2.4;
        this.nextL = (i + 1) % LEAVES;
        this.L.set([c.x + Math.cos(a) * r, floor(c.x, c.z) + 3 + Math.random() * 3.5, c.z + Math.sin(a) * r, 0, 0, 0, 0, Math.random(), f.petal ? 0.02 + Math.random() * 0.012 : 0.05 + Math.random() * 0.04], o);
        this.lf!.instanceColor!.setXYZ(i, f.col.r * (0.75 + Math.random() * 0.4), f.col.g * (0.75 + Math.random() * 0.4), f.col.b);
        this.lf!.instanceColor!.needsUpdate = true;
      }
    }
    for (const c of wheels) {
      const v = Math.hypot(c.vx, c.vz), water = wet * THREE.MathUtils.smoothstep(v, 5, 20), smoke = c.slide * (1 - wet);
      const per = (water * 64 + smoke * 34) * dt;
      for (let k = Math.floor(per + Math.random()); k > 0; k--) {
        if (!this.mi) this.build();
        const o = this.nextM * 10, side = Math.random() < 0.5 ? -1 : 1, sn = Math.sin(c.yaw), cs = Math.cos(c.yaw), kind = smoke > water ? 1 : 0;
        this.nextM = (this.nextM + 1) % MIST;
        const lx = side * c.half * 0.8, lz = -c.long * 0.72;
        this.M.set([
          c.x + lx * cs + lz * sn, c.y + 0.12, c.z - lx * sn + lz * cs,
          c.vx * (kind ? 0.2 : 0.5) + side * cs * 0.6 + (Math.random() - 0.5), kind ? 0.5 + Math.random() * 0.5 : 0.7 + v * 0.05 * Math.random(), c.vz * (kind ? 0.2 : 0.5) - side * sn * 0.6 + (Math.random() - 0.5),
          0, kind ? 1.6 + Math.random() : 0.5 + Math.random() * 0.5, kind ? 0.5 : 0.35 + v * 0.012, kind,
        ], o);
      }
    }
    this.moveLeaves(dt, cam, wind, gust, floor);
    this.moveMist(dt, wind);
  }

  private moveLeaves(dt: number, cam: THREE.Vector3, wind: THREE.Vector2, gust: number, floor: (x: number, z: number) => number) {
    if (!this.lf) return;
    const L = this.L;
    let n = 0, top = 0;
    for (let i = 0; i < LEAVES; i++) {
      const o = i * 9;
      if (L[o + 5] < 0) continue;
      const seed = L[o + 7], rest = L[o + 6], far = Math.hypot(L[o] - cam.x, L[o + 2] - cam.z);
      L[o + 5] += dt;
      if (rest > 14 + seed * 10 || far > RANGE * 1.4) {
        L[o + 5] = -1;
        this.lf.setMatrixAt(i, this.m.makeScale(0, 0, 0));
        top = i + 1;
        continue;
      }
      n++;
      top = i + 1;
      const a = L[o + 5] * (2.2 + seed * 1.6) + seed * 40;
      const y0 = floor(L[o], L[o + 2]) + 0.015;
      if (rest <= 0) {
        // falling: it swings from side to side and drops fastest in the middle of a swing
        L[o] += (wind.x * gust * 0.55 + Math.cos(seed * 50) * Math.cos(a) * 1.1) * dt;
        L[o + 2] += (wind.y * gust * 0.55 + Math.sin(seed * 50) * Math.cos(a) * 1.1) * dt;
        L[o + 1] -= (0.55 + 0.75 * Math.abs(Math.cos(a))) * dt;
        if (L[o + 1] <= y0) (L[o + 1] = y0), (L[o + 6] = 1e-3);
      } else {
        L[o + 6] += dt;
        const g = Math.hypot(wind.x, wind.y) * gust;
        if (g > 3 && Math.random() < dt * (g - 3) * 0.25) (L[o + 6] = 0), (L[o + 1] += 0.35);
        else L[o + 1] = y0;
      }
      const lying = L[o + 6] > 0, end = Math.min(1, (24 - rest) * 0.5, 14 + seed * 10 - rest + 0.2);
      this.e.set(lying ? -Math.PI / 2 + (seed - 0.5) * 0.3 : a * 0.9, seed * 6.283 + (lying ? 0 : a * 0.35), lying ? seed * 9 : Math.sin(a) * 1.1);
      this.m.compose(this.p.set(L[o], L[o + 1], L[o + 2]), this.q.setFromEuler(this.e), this.s.setScalar(L[o + 8] * Math.max(0, end)));
      this.lf.setMatrixAt(i, this.m);
    }
    this.stats.leaves = n;
    this.lf.count = top;
    this.lf.visible = n > 0;
    this.lf.instanceMatrix.needsUpdate = true;
  }

  private moveMist(dt: number, wind: THREE.Vector2) {
    if (!this.mi) return;
    const M = this.M, el = this.mi.instanceMatrix.array as Float32Array;
    let n = 0;
    for (let i = 0; i < MIST; i++) {
      const o = i * 10;
      if (M[o + 6] < 0) continue;
      const t = (M[o + 6] += dt) / M[o + 7], kind = M[o + 9];
      if (t >= 1) {
        M[o + 6] = -1;
        continue;
      }
      const drag = Math.exp(-dt * (kind ? 1.6 : 2.6));
      M[o + 3] = wind.x * 0.4 + (M[o + 3] - wind.x * 0.4) * drag;
      M[o + 5] = wind.y * 0.4 + (M[o + 5] - wind.y * 0.4) * drag;
      M[o + 4] -= (kind ? -0.2 : 1.6) * dt;
      M[o] += M[o + 3] * dt;
      M[o + 1] = Math.max(M[o + 1] + M[o + 4] * dt, 0.02);
      M[o + 2] += M[o + 5] * dt;
      const k = n * 16;
      el[k] = el[k + 5] = el[k + 10] = el[k + 15] = 1;
      el[k + 12] = M[o];
      el[k + 13] = M[o + 1];
      el[k + 14] = M[o + 2];
      this.aM!.setXYZW(n, M[o + 8] * (1 + t * (kind ? 4.5 : 2.6)), Math.min(1, t * 12) * (1 - t) ** 1.4 * 0.5, i * 1.7 + t, kind);
      n++;
    }
    this.stats.mist = n;
    this.mi.count = n;
    this.mi.visible = n > 0;
    this.mi.instanceMatrix.needsUpdate = true;
    this.aM!.needsUpdate = true;
  }
}
