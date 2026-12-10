// Water effects, made the first time something touches the water (no first-frame cost):
//   drops   thrown spray: billboards falling under gravity, additive white
//   rings   ripples spreading on the surface (a swimmer's strokes, a boat's wake, a splash),
//           fading as they grow
//   foam    flat patches of churned water left behind a boat or a sinking car
// Both textures are drawn here (canvas): a broken foam annulus and a soft spray blob.
import * as THREE from 'three';

const MAX_DROPS = 240, MAX_RINGS = 96;

function ringTexture() {
  const s = 128, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  const img = g.createImageData(s, s);
  // foam ring: brightest near r = 0.78, broken up by two octaves of angular noise
  const h = (a: number) => Math.sin(a * 12.9898) * 43758.5453 % 1;
  for (let y = 0; y < s; y++)
    for (let x = 0; x < s; x++) {
      const dx = (x + 0.5) / s * 2 - 1, dy = (y + 0.5) / s * 2 - 1;
      const r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const band = Math.exp(-(((r - 0.78) / 0.09) ** 2)) + 0.25 * Math.exp(-(((r - 0.55) / 0.12) ** 2));
      const n = 0.55 + 0.45 * Math.sin(a * 9 + Math.sin(a * 23) * 1.7) * Math.abs(h(Math.floor(a * 30) + 7));
      const v = Math.max(0, Math.min(1, band * n)) * (r < 1 ? 1 : 0);
      const i = (y * s + x) * 4;
      img.data[i] = 225;
      img.data[i + 1] = 236;
      img.data[i + 2] = 232;
      img.data[i + 3] = v * 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function dropTexture() {
  const s = 64, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  // a soft blob with a few specks: spray, not a disc
  const grd = g.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
  grd.addColorStop(0, 'rgba(240,246,244,0.95)');
  grd.addColorStop(0.45, 'rgba(214,228,226,0.45)');
  grd.addColorStop(1, 'rgba(200,215,214,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(250,252,251,0.9)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996, r = 6 + (i * 7) % 18;
    g.beginPath();
    g.arc(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Drop { x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; t: number; life: number; floor: number }
interface Ring { x: number; y: number; z: number; r0: number; r1: number; t: number; life: number; k: number; yaw: number; sx: number }

export class WaterFx {
  readonly group = new THREE.Group();
  private drops: Drop[] = [];
  private rings: Ring[] = [];
  private dropMesh: THREE.InstancedMesh;
  private ringMesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  private c = new THREE.Color();

  constructor(scene: THREE.Scene) {
    const dm = new THREE.MeshBasicMaterial({ map: dropTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    this.dropMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), dm, MAX_DROPS);
    const rm = new THREE.MeshBasicMaterial({ map: ringTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    this.ringMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), rm, MAX_RINGS);
    for (const im of [this.dropMesh, this.ringMesh]) {
      im.count = 0;
      im.frustumCulled = false;
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.setColorAt(0, new THREE.Color(1, 1, 1));
      im.renderOrder = 3;
      this.group.add(im);
    }
    scene.add(this.group);
  }

  /** A splash at (x, y, z) of strength k (0.2 a stroke ... 1 a body from a bridge, 2 a car). */
  splash(x: number, y: number, z: number, k: number, vx = 0, vz = 0) {
    const n = Math.min(MAX_DROPS - this.drops.length, Math.round(6 + 34 * k));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random() * 2.2) * (0.6 + k * 0.7);
      this.drops.push({ x: x + Math.cos(a) * 0.3 * k, y, z: z + Math.sin(a) * 0.3 * k, vx: Math.cos(a) * sp + vx * 0.3, vy: (1.5 + Math.random() * 3.5) * (0.5 + k * 0.6), vz: Math.sin(a) * sp + vz * 0.3, s: 0.12 + Math.random() * 0.25 * (0.5 + k), t: 0, life: 0.6 + Math.random() * 0.6 + k * 0.4, floor: y });
    }
    this.ring(x, y, z, 0.3 * k, 2 + 4 * k, 1.2 + k, Math.min(1, 0.5 + k * 0.4));
    if (k > 0.6) this.ring(x, y, z, 0.2, 1.2 + 2.5 * k, 0.9 + k * 0.6, 0.7);
  }

  /** A ripple from r0 to r1 metres over `life` seconds; sx stretches it along yaw (a wake). */
  ring(x: number, y: number, z: number, r0: number, r1: number, life: number, k = 0.6, yaw = 0, sx = 1) {
    if (this.rings.length >= MAX_RINGS) this.rings.shift();
    this.rings.push({ x, y, z, r0, r1, t: 0, life, k, yaw, sx });
  }

  update(dt: number, camera: THREE.Camera) {
    const g = 9.8;
    let n = 0;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.t += dt;
      d.vy -= g * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      if (d.t > d.life || (d.y < d.floor && d.vy < 0)) {
        if (d.y < d.floor && Math.random() < 0.15) this.ring(d.x, d.floor + 0.02, d.z, 0.05, 0.5, 0.6, 0.35);
        this.drops.splice(i, 1);
      }
    }
    for (const d of this.drops) {
      this.q.copy(camera.quaternion);
      const s = d.s * (1 + d.t);
      this.m.compose(new THREE.Vector3(d.x, d.y, d.z), this.q, new THREE.Vector3(s, s, s));
      this.dropMesh.setMatrixAt(n, this.m);
      const f = Math.max(0, 1 - d.t / d.life);
      this.dropMesh.setColorAt(n, this.c.setScalar(0.75 * f));
      n++;
    }
    this.dropMesh.count = n;
    this.dropMesh.instanceMatrix.needsUpdate = true;
    if (this.dropMesh.instanceColor) this.dropMesh.instanceColor.needsUpdate = true;
    n = 0;
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.t += dt;
      if (r.t > r.life) this.rings.splice(i, 1);
    }
    const up = new THREE.Vector3(0, 1, 0);
    for (const r of this.rings) {
      const u = r.t / r.life;
      const rad = r.r0 + (r.r1 - r.r0) * (1 - (1 - u) * (1 - u));
      this.q.setFromAxisAngle(up, r.yaw).multiply(this.flat);
      this.m.compose(new THREE.Vector3(r.x, r.y, r.z), this.q, new THREE.Vector3(rad * r.sx, rad, 1));
      this.ringMesh.setMatrixAt(n, this.m);
      this.ringMesh.setColorAt(n, this.c.setScalar(r.k * (1 - u) * 0.6));
      n++;
    }
    this.ringMesh.count = n;
    this.ringMesh.instanceMatrix.needsUpdate = true;
    if (this.ringMesh.instanceColor) this.ringMesh.instanceColor.needsUpdate = true;
  }
}
