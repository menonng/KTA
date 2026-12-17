// Light of the cars on the road after dark: a headlamp beam laid on the asphalt ahead of each car
// near the camera and a faint red glow behind it. One instanced draw of ground quads with the
// same multiply-add blending as the painted lamp pools (dst + dst * src: the light scales with the
// surface it falls on, it is not a glowing decal). Built lazily, after the first frames, so the
// first frame's shader programs do not grow on any tier; drawn only by night.
import * as THREE from 'three';

const MAX = 192; // two pools per car (beam, tail)
const RANGE = 140; // m from the camera

export interface CarLike {
  x: number;
  z: number;
  yaw: number;
  t?: number;
}

export class CarLights {
  readonly mesh: THREE.InstancedMesh;
  private col: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);

  constructor(private night: { value: number }) {
    // Local x across (-0.5..0.5), z along (0..1) from the lamp forwards.
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    this.col = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
    this.col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aCol', this.col);
    const mat = new THREE.ShaderMaterial({
      name: 'KtaCarLights',
      vertexShader: /* glsl */ `
        #include <kta_warp_vertex>
        attribute vec4 aCol;
        varying vec2 vL;
        varying vec4 vCol;
        void main() {
          vL = position.xz;
          vCol = aCol;
          gl_Position = projectionMatrix * viewMatrix * ktaBend(modelMatrix * instanceMatrix * vec4(position, 1.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying vec2 vL;
        varying vec4 vCol;
        void main() {
          float across = abs(vL.x) * 2.0, along = vL.y;
          float a;
          if (vCol.w < 0.5) {
            // Low beam: narrow at the lamps, widening ahead, brightest a few metres out.
            float spread = mix(0.3, 1.0, sqrt(along));
            a = (1.0 - smoothstep(0.55, 1.0, across / spread)) * smoothstep(0.0, 0.1, along) * pow(1.0 - along, 1.4);
          } else {
            float r = length(vec2(vL.x * 2.0, along * 2.0 - 1.0));
            a = pow(max(1.0 - r, 0.0), 1.6);
          }
          gl_FragColor = vec4(vCol.rgb * a * uNight, 1.0);
        }`,
      uniforms: { uNight: night },
      transparent: true,
      depthWrite: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, MAX);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }

  /**
   * Lay the pools for the cars near (cx, cz); `y` is the road height. `share` (높음·최상): how much
   * of a car's headlamp light is already cast by a real beam (render/headbeams.ts), 0..1; its
   * painted pool keeps the rest, so cars passing in and out of the real-light set do not pop.
   */
  update(cars: Iterable<CarLike>, cx: number, cz: number, y = 0.18, share?: (c: CarLike) => number) {
    const on = this.night.value > 0.04;
    this.mesh.visible = on;
    if (!on) return;
    let n = 0;
    const c4 = this.col.array as Float32Array;
    for (const c of cars) {
      if (n + 2 > MAX) break;
      const dx = c.x - cx, dz = c.z - cz;
      if (dx * dx + dz * dz > RANGE * RANGE) continue;
      const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
      const big = c.t === 5 ? 1.6 : 1;
      const half = 2.3 * big;
      this.q.setFromAxisAngle(this.up, c.yaw);
      // Beam: from the front bumper 13 m ahead, 5 m wide at its end.
      const left = share ? 1 - share(c) : 1;
      if (left > 0.01) {
        this.p.set(c.x + fx * half, y, c.z + fz * half);
        this.s.set(5.2, 1, 13);
        this.m.compose(this.p, this.q, this.s);
        this.mesh.setMatrixAt(n, this.m);
        c4.set([2.2 * left, 2.1 * left, 1.95 * left, 0], n * 4);
        n++;
      }
      // Tail glow: a small red pool behind.
      this.p.set(c.x - fx * (half + 1.4), y, c.z - fz * (half + 1.4));
      this.s.set(2.6, 1, 2.8);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(n, this.m);
      c4.set([1.3, 0.12, 0.08, 1], n * 4);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.col.needsUpdate = true;
  }
}

let one: CarLights | null = null;
/** The single instance, made and added to `scene` on first use. */
export function carLightsFor(scene: THREE.Scene, night: { value: number }): CarLights {
  if (!one) {
    one = new CarLights(night);
    scene.add(one.mesh);
  }
  return one;
}
