// Overhead cables near the camera as real tubes hanging in a catenary-like sag (a parabola is
// within a centimetre of it for these spans), one instanced draw: every span is the same tube of
// t = 0..1 bent in the vertex shader between its two ends. Telephone and cable-TV lines hang in
// bundles, so their spans get thinner companions with their own sag: four to six cables a span in
// the photographs, the later ones hung slack, with a black splice case on every other. Past `range` the tubes
// dither out while the one-pixel coverage lines of props.ts (WIRE_NEAR) dither in.

import * as THREE from 'three';
import { WIRE_NEAR } from '../props';
import { objTex, TEX } from '../objtex';
import { snowTop } from '../topsnow';
import { kHsAt } from './place';

const SEG = 14;
const RAD = 5;

function tubeGeometry() {
  const g = new THREE.InstancedBufferGeometry();
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++) {
    for (let j = 0; j < RAD; j++) {
      const a = (j / RAD) * Math.PI * 2;
      pos.push(i / SEG, Math.cos(a), Math.sin(a));
    }
  }
  for (let i = 0; i < SEG; i++)
    for (let j = 0; j < RAD; j++) {
      const a = i * RAD + j, b = i * RAD + ((j + 1) % RAD), c = a + RAD, d = b + RAD;
      idx.push(a, c, b, b, c, d);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const VERT_PARS = /* glsl */ `
attribute vec4 aA;
attribute vec4 aB;
uniform vec2 uWireFade;
varying float vWFade;
`;
const VERT_NORMAL = /* glsl */ `
float kt = position.x;
vec3 kD = aB.xyz - aA.xyz;
vec3 kP = aA.xyz + kD * kt;
kP.y -= aB.w * 4.0 * kt * (1.0 - kt);
vec3 kT = kD;
kT.y -= aB.w * 4.0 * (1.0 - 2.0 * kt);
kT = normalize(kT);
vec3 kSide = normalize(cross(kT, vec3(0.0, 1.0, 0.0)) + vec3(1e-4, 0.0, 1e-4));
vec3 kUp = cross(kSide, kT);
vec3 kN = kSide * position.y + kUp * position.z;
vec3 objectNormal = kN;
vWFade = 1.0 - smoothstep(uWireFade.x, uWireFade.y, distance(kP, ktaCam));
`;
const VERT_BEGIN = /* glsl */ `
vec3 transformed = kP + kN * aA.w;
`;
const FRAG = /* glsl */ `
if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > vWFade) discard;
`;

export class WireTubes {
  readonly mesh: THREE.Mesh;
  private geom = tubeGeometry();
  private aA!: THREE.InstancedBufferAttribute;
  private aB!: THREE.InstancedBufferAttribute;
  private cap = 0;
  private at: [number, number] = [Infinity, Infinity];
  private ver = -1;
  private fade = new THREE.Vector2();
  count = 0;

  constructor(private range: number) {
    const m = new THREE.MeshStandardMaterial({ color: 0x1c1e21, roughness: 0.5, metalness: 0 });
    this.fade.set(range - 14, range);
    m.onBeforeCompile = (s) => {
      s.uniforms.uWireFade = { value: this.fade };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
        .replace('#include <beginnormal_vertex>', VERT_NORMAL)
        .replace('#include <begin_vertex>', VERT_BEGIN);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vWFade;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${FRAG}`);
    };
    m.customProgramCacheKey = () => 'kta-wire-tube-1';
    objTex(m, { layer: TEX.CABLE, scale: 3 });
    snowTop(m, true);
    this.alloc(256);
    this.mesh = new THREE.Mesh(this.geom, m);
    this.mesh.name = 'kit:wires';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    // the coverage lines fade in where the tubes fade out
    WIRE_NEAR.value.set(range - 14, range);
  }

  private alloc(cap: number) {
    this.cap = cap;
    this.aA = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.aB = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    this.aA.setUsage(THREE.DynamicDrawUsage);
    this.aB.setUsage(THREE.DynamicDrawUsage);
    this.geom.setAttribute('aA', this.aA);
    this.geom.setAttribute('aB', this.aB);
  }

  /** Spans per prop cell: 7 floats each (a xyz, b xyz, sag); `ver` changes when cells do. */
  update(cx: number, cz: number, spans: Map<string, Float32Array>, ver: number, force = false) {
    const moved = (this.at[0] - cx) ** 2 + (this.at[1] - cz) ** 2 > 36;
    if (!force && !moved && ver === this.ver) return;
    this.at = [cx, cz];
    this.ver = ver;
    const R = this.range + 6;
    const list: number[] = [];
    const add = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, sag: number, r: number) => list.push(ax, ay, az, r, bx, by, bz, sag);
    for (const s of spans.values()) {
      for (let i = 0; i + 6 < s.length; i += 7) {
        const ax = s[i], ay = s[i + 1], az = s[i + 2], bx = s[i + 3], by = s[i + 4], bz = s[i + 5], sag = s[i + 6];
        // distance from the camera to the span (in plan)
        const dx = bx - ax, dz = bz - az;
        const l2 = dx * dx + dz * dz;
        const t = l2 > 1e-6 ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / l2)) : 0;
        if (Math.hypot(ax + dx * t - cx, az + dz * t - cz) > R) continue;
        const drop = Math.abs(ay - by) > 1;
        if (drop) {
          add(ax, ay, az, bx, by, bz, sag, 0.007);
        } else if (ay < 8.2) {
          // telecom bundle: the main cable and two thinner ones hanging a little lower
          const l = Math.sqrt(l2) || 1;
          const px = (-dz / l) * 0.07, pz = (dx / l) * 0.07;
          add(ax, ay, az, bx, by, bz, sag, 0.017);
          add(ax + px, ay - 0.05, az + pz, bx + px, by - 0.05, bz + pz, sag * 1.12, 0.01);
          add(ax - px, ay - 0.12, az - pz, bx - px, by - 0.12, bz - pz, sag * 1.3, 0.008);
          if (l > 8) {
            const h = (k: number) => kHsAt((ax + bx) / 2, (az + bz) / 2, k);
            const n = 1 + Math.floor(h(61) * 3);
            for (let q = 0; q < n; q++) {
              const o = (h(62 + q) - 0.5) * 5, dy = 0.1 + 0.14 * q, sl = sag * (1.5 + 1.1 * h(66 + q)) + 0.12;
              add(ax + px * o, ay - dy, az + pz * o, bx - px * o * 0.6, by - dy * 0.7, bz - pz * o * 0.6, sl, 0.006 + 0.006 * h(70 + q));
            }
            if (h(74) < 0.5) {
              // the splice case, slung under the main cable near a pole
              const t0 = 1.6 / l, t1 = t0 + 0.55 / l, at = (u: number) => ay + (by - ay) * u - sag * 4 * u * (1 - u) - 0.07;
              add(ax + dx * t0, at(t0), az + dz * t0, ax + dx * t1, at(t1), az + dz * t1, 0, 0.062);
            }
          }
        } else {
          add(ax, ay, az, bx, by, bz, sag, ay > 9.5 ? 0.011 : 0.014);
        }
      }
    }
    const n = list.length / 8;
    if (n > this.cap) {
      let c = this.cap;
      while (c < n) c *= 2;
      this.alloc(c);
    }
    const A = this.aA.array as Float32Array, B = this.aB.array as Float32Array;
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        A[i * 4 + k] = list[i * 8 + k];
        B[i * 4 + k] = list[i * 8 + 4 + k];
      }
    }
    this.aA.clearUpdateRanges();
    this.aA.addUpdateRange(0, n * 4);
    this.aA.needsUpdate = true;
    this.aB.clearUpdateRanges();
    this.aB.addUpdateRange(0, n * 4);
    this.aB.needsUpdate = true;
    this.geom.instanceCount = n;
    this.count = n;
    this.mesh.visible = n > 0;
  }

  /** Triangles drawn (all spans in range, before culling). */
  get tris() {
    return this.count * SEG * RAD * 2;
  }

  dispose() {
    WIRE_NEAR.value.set(0, 0);
    this.geom.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
