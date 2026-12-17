// Precipitation around the camera: rain streaks (line segments) and snow
// flakes (points), both animated entirely in the vertex shader inside a box
// that wraps around the camera, so the CPU cost is a few uniform updates.
// How much falls follows the air (sim/climate.ts): the number of drops and
// flakes drawn and how bright they are by the rate, sleet as both at once,
// the slant and drift by the wind.

import { Q } from '../settings';
import * as THREE from 'three';

const BOX = 50; // horizontal extent (m)
const TOP = 24; // height of the volume (m)

export class Precipitation {
  readonly group = new THREE.Group();
  private rain: THREE.LineSegments;
  private snow: THREE.Points;
  private u = {
    uTime: { value: 0 },
    uCam: { value: new THREE.Vector3() },
    uLight: { value: 1 },
    /** Wind at drop height (m/s, world x and z): the slant of the streaks. */
    uWind: { value: new THREE.Vector2(1.2, 0.4) },
    /** Where that wind has carried the air so far (m): the wind may change without the drops jumping. */
    uDrift: { value: new THREE.Vector2() },
    /** Brightness of the rain streaks and size of the snow flakes, by how hard it comes down. */
    uRainA: { value: 1 },
    uFlake: { value: 1 },
  };
  private rainN = 0;
  private snowN = 0;
  private wind = new THREE.Vector2(1.2, 0.4);

  constructor() {
    let seed = 9;
    const r = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    // Rain: two vertices per drop sharing a base position; aEnd marks the tail.
    const N = Math.round(12000 * Q.particles);
    const base = new Float32Array(N * 2 * 3);
    const end = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const x = r() * BOX, y = r() * TOP, z = r() * BOX;
      base.set([x, y, z, x, y, z], i * 6);
      end[i * 2 + 1] = 1;
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(base, 3));
    rg.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    const rm = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `
        #include <kta_warp_vertex>
        uniform float uTime; uniform vec3 uCam; uniform vec2 uWind; uniform vec2 uDrift;
        attribute float aEnd;
        varying float vA;
        varying float vEnd;
        void main() {
          vec3 p = position;
          float speed = 13.0 + fract(p.x * 7.13) * 4.0;
          p.y = mod(p.y - uTime * speed, ${TOP.toFixed(1)});
          p.xz = mod(p.xz + uDrift - uCam.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + uCam.xz;
          p.y += uCam.y - 6.0;
          p += aEnd * vec3(uWind.x, -speed, uWind.y) * 0.035;
          vA = 1.0 - smoothstep(14.0, 25.0, length(p.xz - uCam.xz));
          // drops right at the lens are a blur, not a line
          vA *= smoothstep(0.6, 2.5, length(p - uCam));
          vEnd = aEnd;
          gl_Position = projectionMatrix * viewMatrix * ktaBend(vec4(p, 1.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform float uLight; uniform float uRainA; varying float vA; varying float vEnd;
        // A falling drop seen over one frame: a faint motion-blurred streak, densest at the
        // head, its tail fading out; tinted by the ambient light rather than a flat white.
        void main() { gl_FragColor = vec4(vec3(0.7, 0.74, 0.8) * uLight, 0.17 * uRainA * vA * mix(0.15, 1.0, vEnd)); }`,
      transparent: true,
      depthWrite: false,
    });
    this.rain = new THREE.LineSegments(rg, rm);
    this.rain.frustumCulled = false;

    // Snow: soft round flakes drifting down with a sway.
    const M = 6000;
    const sp = new Float32Array(M * 3);
    for (let i = 0; i < M; i++) sp.set([r() * BOX, r() * TOP, r() * BOX], i * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const sm = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: /* glsl */ `
        #include <kta_warp_vertex>
        uniform float uTime; uniform vec3 uCam; uniform vec2 uDrift; uniform float uFlake;
        varying float vA;
        void main() {
          vec3 p = position;
          float ph = fract(p.x * 3.7 + p.z * 1.3) * 6.2831;
          p.y = mod(p.y - uTime * (0.9 + fract(p.z * 5.1) * 0.6), ${TOP.toFixed(1)});
          p.x += sin(uTime * 0.9 + ph) * 0.6;
          p.z += cos(uTime * 0.7 + ph) * 0.5;
          p.xz = mod(p.xz + uDrift * (0.7 + 0.3 * fract(ph * 1.7)) - uCam.xz, ${BOX.toFixed(1)}) - ${(BOX / 2).toFixed(1)} + uCam.xz;
          p.y += uCam.y - 6.0;
          vec4 mv = viewMatrix * ktaBend(vec4(p, 1.0));
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(55.0 * uFlake / -mv.z, 1.0, 9.0 * uFlake);
          vA = 1.0 - smoothstep(14.0, 25.0, length(p.xz - uCam.xz));
        }`,
      fragmentShader: /* glsl */ `
        uniform float uLight; varying float vA;
        void main() {
          vec2 d = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.15, length(d)) * vA * 0.9;
          gl_FragColor = vec4(vec3(0.95, 0.96, 1.0) * uLight, a);
        }`,
      transparent: true,
      depthWrite: false,
    });
    this.snow = new THREE.Points(sg, sm);
    this.snow.frustumCulled = false;
    this.group.add(this.rain, this.snow);
    this.rainN = N;
    this.snowN = M;
    this.set('clear');
  }

  /** One of the coarse states, at its usual strength (tools and tests; the game calls `setAir`). */
  set(kind: string) {
    this.setAir(kind === 'rain' ? 5 : kind === 'snow' ? 1.6 : 0, kind === 'snow' ? 1 : 0, 2.2, 0.32);
  }

  /**
   * What falls now: `rate` in mm/h of water, the share of it that is snow (sleet in between),
   * the wind in m/s and the direction it blows towards (radians, atan2(z, x)).
   */
  setAir(rate: number, snowShare: number, wind: number, windTo: number) {
    const ss = THREE.MathUtils.smoothstep;
    const rain = rate * (1 - snowShare), snow = rate * snowShare;
    // Drizzle is a few fine streaks, 5 mm/h the full set the box was tuned with; beyond that the
    // streaks only get brighter (a cloudburst reads as a wall of them, with the fog doing the rest).
    const rk = rain > 0 ? 0.1 + 0.9 * Math.pow(ss(rain, 0, 5), 0.7) : 0;
    this.rain.visible = rk > 0;
    this.rain.geometry.setDrawRange(0, Math.round(this.rainN * rk) * 2);
    this.u.uRainA.value = 0.7 + 0.3 * rk + 0.9 * ss(rain, 5, 30);
    // Snow: 1 mm/h of water is steady snow, 3 and over is the big wet flakes of 함박눈.
    const sk = snow > 0 ? 0.08 + 0.92 * Math.pow(ss(snow, 0, 2.5), 0.7) : 0;
    this.snow.visible = sk > 0;
    this.snow.geometry.setDrawRange(0, Math.round(this.snowN * sk));
    this.u.uFlake.value = 0.85 + 0.75 * ss(snow, 1, 4);
    // The 10 m wind is slower among the buildings.
    const v = Math.min(9, wind * 0.7);
    this.wind.set(Math.cos(windTo) * v, Math.sin(windTo) * v);
  }

  update(dt: number, cam: THREE.Vector3, night: number) {
    // (the slant follows a change of wind over a second or two)
    this.u.uWind.value.lerp(this.wind, Math.min(1, dt * 0.8));
    const d = this.u.uDrift.value;
    d.x = (d.x + this.u.uWind.value.x * dt) % BOX;
    d.y = (d.y + this.u.uWind.value.y * dt) % BOX;
    this.u.uTime.value += dt;
    this.u.uCam.value.copy(cam);
    this.u.uLight.value = THREE.MathUtils.lerp(1.0, 0.45, night);
  }
}
