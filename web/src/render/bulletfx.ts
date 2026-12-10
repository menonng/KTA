// Rounds in flight and what they do where they land.
//
// A shot is decided at once (play/play.ts), but the eye needs to see it go: each round is drawn as
// a short bright streak that travels from the muzzle to where it ended at about the speed of a
// handgun round, and when the streak arrives the place answers by what was hit: dust and chips off
// a wall or the road, sparks off a car body, a dark red mist from a person. Nothing is drawn (and
// nothing compiled or uploaded) until the first shot.
import * as THREE from 'three';
import type { RoundHit } from '../play/play';

const STREAKS = 48, PUFFS = 220;
/** m/s: a 9 mm round, a little slowed so the streak can be followed. */
const SPEED = 330;
/** m: length of the streak behind the round. */
const TAIL = 7;

interface Streak {
  a: THREE.Vector3;
  d: THREE.Vector3;
  len: number;
  s: number;
  hit: RoundHit;
  landed: boolean;
}

interface Puff {
  p: THREE.Vector3;
  v: THREE.Vector3;
  t: number;
  life: number;
  r0: number;
  r1: number;
  g: number;
  drag: number;
  c: [number, number, number];
  a: number;
}

/** A soft streak: bright core fading to nothing at the sides and towards the tail. */
function streakTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 16;
  const g = c.getContext('2d')!;
  const img = g.createImageData(128, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 128; x++) {
      const u = x / 127, v = Math.abs((y + 0.5) / 16 - 0.5) * 2;
      // Head at u = 1; a hot dot at the very front.
      const along = Math.pow(u, 1.6) + Math.max(0, 1 - (1 - u) * 14) * 0.6;
      const across = Math.pow(Math.max(0, 1 - v), 1.8);
      const k = Math.min(1, along * across);
      const i = (y * 128 + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 226 + 20 * across;
      img.data[i + 2] = 168 + 60 * across * u;
      img.data[i + 3] = 255 * k;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A ragged soft blot (white; the vertex colour tints it). */
function puffTex() {
  const n = 64;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const img = g.createImageData(n, n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) & 0xffff) / 0xffff;
  const lobes = Array.from({ length: 7 }, () => ({ a: rnd() * Math.PI * 2, r: 0.12 + rnd() * 0.2, s: 0.2 + rnd() * 0.16 }));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) / n - 0.5, py = (y + 0.5) / n - 0.5;
      let k = Math.max(0, 1 - Math.hypot(px, py) / 0.3);
      for (const l of lobes) k = Math.max(k, 1 - Math.hypot(px - Math.cos(l.a) * l.r, py - Math.sin(l.a) * l.r) / l.s);
      k = Math.max(0, k) * Math.max(0, 1 - Math.hypot(px, py) * 2);
      const i = (y * n + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
      img.data[i + 3] = 255 * Math.min(1, k * k * 2.2);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A mesh of `n` loose quads whose corners are written each frame. */
function quads(n: number, colour: boolean) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage));
  const uv = new Float32Array(n * 8), idx = new Uint16Array(n * 6);
  for (let i = 0; i < n; i++) {
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (colour) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 16), 4).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setDrawRange(0, 0);
  return g;
}

export class BulletFx {
  private streaks: Streak[] = [];
  private puffs: Puff[] = [];
  private line: THREE.Mesh | null = null;
  private dust: THREE.Mesh | null = null;
  /** m/s the streak travels at (tests slow it to look at it). */
  speed = SPEED;
  /** Rounds drawn since start (debug). */
  fired = 0;
  /** Puffs by what was hit (debug). */
  readonly landed: Record<RoundHit, number> = { air: 0, wall: 0, ground: 0, car: 0, body: 0 };

  constructor(private scene: THREE.Scene) {}

  private build() {
    this.line = new THREE.Mesh(
      quads(STREAKS, false),
      new THREE.MeshBasicMaterial({ map: streakTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    );
    this.dust = new THREE.Mesh(
      quads(PUFFS, true),
      new THREE.MeshBasicMaterial({ map: puffTex(), transparent: true, depthWrite: false, vertexColors: true, side: THREE.DoubleSide, fog: false }),
    );
    for (const m of [this.line, this.dust]) {
      m.frustumCulled = false;
      m.renderOrder = 6;
      m.visible = false;
      this.scene.add(m);
    }
  }

  /** A round from the muzzle `from` to where it ended, `to`. */
  fire(from: THREE.Vector3, to: THREE.Vector3, hit: RoundHit) {
    if (!this.line) this.build();
    const d = to.clone().sub(from);
    const len = d.length();
    if (len < 0.05) return;
    d.divideScalar(len);
    if (this.streaks.length >= STREAKS) this.land(this.streaks.shift()!);
    // A little way out already, so the first frame shows a streak and not a dot at the muzzle.
    this.streaks.push({ a: from.clone(), d, len, s: Math.min(len, 1.5), hit, landed: false });
    this.fired++;
  }

  private puff(p: THREE.Vector3, v: THREE.Vector3, life: number, r0: number, r1: number, g: number, drag: number, c: [number, number, number], a: number) {
    if (this.puffs.length >= PUFFS) this.puffs.shift();
    this.puffs.push({ p: p.clone(), v, t: 0, life, r0, r1, g, drag, c, a });
  }

  /** The round arrives: the place answers. */
  private land(s: Streak) {
    if (s.landed) return;
    s.landed = true;
    this.landed[s.hit]++;
    if (s.hit === 'air') return;
    const at = s.a.clone().addScaledVector(s.d, s.len);
    const back = s.d.clone().multiplyScalar(-1);
    const spray = (k: number, up = 0.5) => new THREE.Vector3((Math.random() - 0.5) * k, Math.random() * k * up, (Math.random() - 0.5) * k);
    if (s.hit === 'body') {
      // A dark mist out of the far side and a little back towards the gun, then drops that fall.
      const red: [number, number, number] = [0.3, 0.02, 0.03];
      for (let i = 0; i < 4; i++) this.puff(at, s.d.clone().multiplyScalar(0.8 + Math.random() * 1.6).add(spray(1.0)), 0.35 + Math.random() * 0.25, 0.05, 0.2 + Math.random() * 0.12, 2.5, 3, red, 0.75);
      for (let i = 0; i < 2; i++) this.puff(at, back.clone().multiplyScalar(0.5 + Math.random()).add(spray(0.8)), 0.3, 0.04, 0.14, 2.5, 3, red, 0.6);
      for (let i = 0; i < 6; i++) this.puff(at, s.d.clone().multiplyScalar(1 + Math.random() * 2.5).add(spray(2.2, 0.9)), 0.5 + Math.random() * 0.3, 0.022, 0.016, 9.8, 0.4, [0.24, 0.01, 0.02], 0.95);
      return;
    }
    if (s.hit === 'car') {
      // Sheet metal: sparks that fly and drop, and a wisp of paint dust.
      for (let i = 0; i < 9; i++) this.puff(at, back.clone().multiplyScalar(2 + Math.random() * 5).add(spray(5, 0.8)), 0.16 + Math.random() * 0.2, 0.03, 0.012, 9.8, 0.6, [1, 0.86, 0.6], 1);
      this.puff(at, back.clone().multiplyScalar(0.5).add(spray(0.4)), 0.4, 0.05, 0.22, -0.3, 2.5, [0.55, 0.55, 0.56], 0.4);
      return;
    }
    // Masonry or asphalt: a burst of dust back along the round's path that hangs and thins, and chips.
    const tone: [number, number, number] = s.hit === 'ground' ? [0.33, 0.32, 0.31] : [0.62, 0.59, 0.54];
    const out = s.hit === 'ground' ? new THREE.Vector3(0, 1, 0) : back;
    for (let i = 0; i < 5; i++) this.puff(at, out.clone().multiplyScalar(0.6 + Math.random() * 1.8).add(spray(1.1)), 0.55 + Math.random() * 0.5, 0.06, 0.32 + Math.random() * 0.25, -0.25, 2.6, tone, 0.5);
    for (let i = 0; i < 6; i++) this.puff(at, out.clone().multiplyScalar(1.5 + Math.random() * 3).add(spray(3.2, 0.9)), 0.35 + Math.random() * 0.3, 0.02, 0.014, 9.8, 0.5, [tone[0] * 0.6, tone[1] * 0.6, tone[2] * 0.6], 1);
  }

  /** Each frame: move the rounds on, let the puffs drift, face everything to the camera. */
  update(dt: number, camera: THREE.Camera) {
    if (!this.line || !this.dust) return;
    if (!this.streaks.length && !this.puffs.length) {
      this.line.visible = this.dust.visible = false;
      return;
    }
    const cam = camera.position;
    // ---- streaks
    {
      const pos = this.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      const head = new THREE.Vector3(), tail = new THREE.Vector3(), side = new THREE.Vector3(), to = new THREE.Vector3();
      let n = 0;
      for (let i = 0; i < this.streaks.length; ) {
        const s = this.streaks[i];
        s.s += this.speed * dt;
        if (s.s >= s.len) this.land(s);
        if (s.s - TAIL >= s.len) {
          this.streaks.splice(i, 1);
          continue;
        }
        i++;
        head.copy(s.a).addScaledVector(s.d, Math.min(s.s, s.len));
        tail.copy(s.a).addScaledVector(s.d, Math.max(0, Math.min(s.s - TAIL, s.len)));
        // Wide enough to cover a pixel and a half however far it is.
        const w = Math.max(0.03, to.copy(head).sub(cam).length() * 0.0024);
        side.crossVectors(s.d, to).normalize().multiplyScalar(w);
        const k = n * 12;
        arr[k] = tail.x - side.x; arr[k + 1] = tail.y - side.y; arr[k + 2] = tail.z - side.z;
        arr[k + 3] = head.x - side.x; arr[k + 4] = head.y - side.y; arr[k + 5] = head.z - side.z;
        arr[k + 6] = head.x + side.x; arr[k + 7] = head.y + side.y; arr[k + 8] = head.z + side.z;
        arr[k + 9] = tail.x + side.x; arr[k + 10] = tail.y + side.y; arr[k + 11] = tail.z + side.z;
        n++;
      }
      pos.needsUpdate = n > 0;
      this.line.geometry.setDrawRange(0, n * 6);
      this.line.visible = n > 0;
    }
    // ---- puffs
    {
      const pos = this.dust.geometry.getAttribute('position') as THREE.BufferAttribute;
      const col = this.dust.geometry.getAttribute('color') as THREE.BufferAttribute;
      const pa = pos.array as Float32Array, ca = col.array as Float32Array;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      let n = 0;
      for (let i = 0; i < this.puffs.length; ) {
        const p = this.puffs[i];
        p.t += dt;
        if (p.t >= p.life) {
          this.puffs.splice(i, 1);
          continue;
        }
        i++;
        p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt));
        p.v.y -= p.g * dt;
        p.p.addScaledVector(p.v, dt);
        const u = p.t / p.life;
        const r = p.r0 + (p.r1 - p.r0) * Math.sqrt(u);
        const a = p.a * (1 - u) * (1 - u);
        const k = n * 12;
        const sx = [-1, 1, 1, -1], sy = [-1, -1, 1, 1];
        for (let c = 0; c < 4; c++) {
          pa[k + c * 3] = p.p.x + (right.x * sx[c] + up.x * sy[c]) * r;
          pa[k + c * 3 + 1] = p.p.y + (right.y * sx[c] + up.y * sy[c]) * r;
          pa[k + c * 3 + 2] = p.p.z + (right.z * sx[c] + up.z * sy[c]) * r;
          ca[n * 16 + c * 4] = p.c[0];
          ca[n * 16 + c * 4 + 1] = p.c[1];
          ca[n * 16 + c * 4 + 2] = p.c[2];
          ca[n * 16 + c * 4 + 3] = a;
        }
        n++;
      }
      pos.needsUpdate = col.needsUpdate = n > 0;
      this.dust.geometry.setDrawRange(0, n * 6);
      this.dust.visible = n > 0;
    }
  }

  /** Debug: what is in the air now. */
  stats() {
    return { fired: this.fired, streaks: this.streaks.length, puffs: this.puffs.length, landed: { ...this.landed } };
  }
}
