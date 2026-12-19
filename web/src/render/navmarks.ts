// Route markers in the world (sim/nav.ts): chevrons on the ground along the next stretch of the
// route and a column of light over the destination. Both are made the first time a route is
// shown (no cost on the first screen), each with its own canvas texture.

import * as THREE from 'three';

const N = 28;
const STEP = 4.5;
const FIRST = 3;

function chevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  // a soft dark rim under a light chevron, readable on asphalt and on pale paving
  const path = () => {
    g.beginPath();
    g.moveTo(24, 92);
    g.lineTo(64, 40);
    g.lineTo(104, 92);
    g.lineTo(84, 92);
    g.lineTo(64, 66);
    g.lineTo(44, 92);
    g.closePath();
  };
  g.shadowColor = 'rgba(10,20,30,0.85)';
  g.shadowBlur = 10;
  g.fillStyle = 'rgba(10,20,30,0.6)';
  path();
  g.fill();
  g.shadowBlur = 0;
  const grad = g.createLinearGradient(0, 40, 0, 92);
  grad.addColorStop(0, '#e9f6ff');
  grad.addColorStop(1, '#8fd0f5');
  g.fillStyle = grad;
  path();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function beamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d')!;
  // bright at the foot, fading up; a faint banding so it reads as light, not a solid tube
  const v = g.createLinearGradient(0, 256, 0, 0);
  v.addColorStop(0, 'rgba(150,215,255,0.9)');
  v.addColorStop(0.25, 'rgba(150,215,255,0.45)');
  v.addColorStop(1, 'rgba(150,215,255,0)');
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const h = g.createLinearGradient(0, 0, 64, 0);
  h.addColorStop(0, 'rgba(0,0,0,0.15)');
  h.addColorStop(0.5, 'rgba(0,0,0,1)');
  h.addColorStop(1, 'rgba(0,0,0,0.15)');
  g.fillStyle = h;
  g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class NavMarks {
  readonly group = new THREE.Group();
  private chev: THREE.InstancedMesh | null = null;
  private beam: THREE.Mesh | null = null;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3(1, 1, 1);
  private e = new THREE.Euler();
  private t = 0;

  constructor() {
    this.group.name = 'surface:nav';
  }

  private build() {
    const geo = new THREE.PlaneGeometry(1.5, 1.5);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ map: chevronTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true });
    this.chev = new THREE.InstancedMesh(geo, mat, N);
    this.chev.name = 'nav chevrons';
    this.chev.frustumCulled = false;
    this.chev.count = 0;
    this.chev.renderOrder = 2;
    this.group.add(this.chev);
    const bg = new THREE.CylinderGeometry(1.1, 1.1, 60, 20, 1, true);
    bg.translate(0, 30, 0);
    const bm = new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    this.beam = new THREE.Mesh(bg, bm);
    this.beam.name = 'nav beacon';
    this.beam.visible = false;
    this.group.add(this.beam);
  }

  /**
   * Lay the chevrons from distance `from` along route points `pts` (x, z pairs, `cum` metres),
   * up to `end` (the end of the walking / driving leg); `y(x, z)` the ground height there.
   * `show` false hides them (underground, on a train, no route).
   */
  update(dt: number, show: boolean, pts: Float32Array | null, cum: Float32Array | null, from: number, end: number, y: (x: number, z: number) => number, dest: { x: number; z: number } | null, px: number, pz: number, camY: number) {
    this.t += dt;
    if (!show && !dest) {
      if (this.chev) this.chev.count = 0;
      if (this.beam) this.beam.visible = false;
      return;
    }
    if (!this.chev) this.build();
    const chev = this.chev!, beam = this.beam!;
    let k = 0;
    if (show && pts && cum) {
      const n = pts.length / 2;
      let i = 0;
      // first point past `from`
      while (i < n - 1 && cum[i + 1] < from + FIRST) i++;
      // the stride's phase follows the route, not the player, so the chevrons stay put
      let s = Math.ceil((from + FIRST) / STEP) * STEP;
      const lim = Math.min(end, from + FIRST + STEP * N);
      while (k < N && s < lim) {
        while (i < n - 1 && cum[i + 1] < s) i++;
        if (i >= n - 1) break;
        const seg = cum[i + 1] - cum[i] || 1;
        const u = (s - cum[i]) / seg;
        const x0 = pts[i * 2], z0 = pts[i * 2 + 1], x1 = pts[i * 2 + 2], z1 = pts[i * 2 + 3];
        const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
        const gy = y(x, z);
        // (chevron tip points along +z of the plane before rotation: yaw to the segment heading)
        this.e.set(0, Math.atan2(-(x1 - x0), -(z1 - z0)), 0);
        this.q.setFromEuler(this.e);
        // fade in near the player and towards the far end of the run
        const near = Math.min(1, (s - from) / 6), far = Math.min(1, (lim - s) / 12);
        const sc = 0.35 + 0.65 * Math.min(near, far);
        this.s.set(sc, 1, sc);
        this.m.compose(this.v.set(x, gy + 0.06, z), this.q, this.s);
        chev.setMatrixAt(k++, this.m);
        s += STEP;
      }
    }
    chev.count = k;
    chev.instanceMatrix.needsUpdate = true;
    if (dest) {
      const d = Math.hypot(dest.x - px, dest.z - pz);
      beam.visible = d > 8 && d < 900;
      beam.position.set(dest.x, y(dest.x, dest.z), dest.z);
      const pulse = 0.75 + 0.25 * Math.sin(this.t * 2.2);
      (beam.material as THREE.MeshBasicMaterial).opacity = pulse * Math.min(1, d / 30);
      // wider far away so it reads at a distance, never taller than the view needs
      const w = Math.max(1, d / 140);
      beam.scale.set(w, Math.max(1, (camY + 40) / 60), w);
    } else beam.visible = false;
  }
}
