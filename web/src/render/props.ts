// Street kit rendering: streamed prop cells (merged meshes built by the Rust
// core around the player), overhead wires, crosswalks, lamp light pools.

import { SURVEYED } from './fronts/data';
import { Q } from '../settings';
import * as THREE from 'three';
import { afterStart } from './afterstart';
import { lampLighting, setLamps } from './lampgrid';
import { SURFACE } from './surface';
import { detail } from './detail';
import { weather } from './weathering';
import { objTex } from './objtex';
import { snowTop } from './topsnow';
import { snowOver } from './snowtracks';
import type { Game } from '../wasm/kta_wasm.js';
import { ModelLayer } from './models';
import { instancedByCell, splitSegmentsByCell } from './lean';

const CELL = 128;

/**
 * Near end of the overhead lines (start, end of the fade in metres from the camera): inside it
 * the kit's cable tubes hang instead (render/kit/wires.ts). (0, 0): lines everywhere.
 */
export const WIRE_NEAR = { value: new THREE.Vector2(0, 0) };

/** Receiver of the kit records (core model ids 64 and up) of the prop cells. */
export interface KitSink {
  load(key: string, recs: Float32Array): void;
  drop(key: string): void;
}

function disposeArray(this: THREE.BufferAttribute) {
  (this as unknown as { array: unknown }).array = null;
}

/** The records (8 numbers: what, x, y, z, ...) without those on the walls of a building that
 * render/fronts/ draws from a survey: shutters, meters, pipes, outdoor units. */
function offSurveyed(flat: Float32Array): Float32Array {
  if (!SURVEYED.list.length) return flat;
  let m = 0;
  for (let i = 0; i + 7 < flat.length; i += 8)
    if (!SURVEYED.near(flat[i + 1], flat[i + 3], 0.45)) {
      if (m !== i) flat.copyWithin(m, i, i + 8);
      m += 8;
    }
  return m === flat.length ? flat : flat.slice(0, m);
}

/** What the core still draws of a few primitives though the kit has the real thing: refuse bags
 * (three icosahedra a pile) and scooters along a wall (three boxes). Kit ids of their places. */
export const K_HEAP = 100, K_SCOOTER = 101;
/** Vertex alphas of the bag film and of the scooter's saddle (kta_core::props `tl`: 254 - layer). */
const A_BAG = 254 - 40, A_SADDLE = 254 - 43;

/** Those primitives taken out of a cell's triangles, and kit records for where they were. */
function takeCrude(pos: Float32Array, nrm: Int8Array, col: Uint8Array, idx: Uint32Array): { idx: Uint32Array<ArrayBuffer>; recs: number[] } | null {
  const n = pos.length / 3, dead = new Uint8Array(n), recs: number[] = [];
  const mid = (a: number, b: number) => {
    let x = 0, z = 0;
    for (let v = a; v < b; v++) (x += pos[v * 3]), (z += pos[v * 3 + 2]);
    return [x / (b - a), z / (b - a)];
  };
  for (let v = 0; v < n; ) {
    const a = col[v * 4 + 3];
    // (20 faces of 3 vertices a bag; 6 of 4 a box, the first two facing +z and -z of its own)
    const len = a === A_BAG ? 180 : a === A_SADDLE ? 24 : 0;
    if (!len || v + len > n || (a === A_SADDLE && (v < 24 || v + 48 > n))) {
      v++;
      continue;
    }
    const [x, z] = mid(v, v + len);
    if (a === A_BAG) recs.push(K_HEAP, x, 0, z, 0, 0, 0, 0);
    else recs.push(K_SCOOTER, x, 0, z, Math.atan2(nrm[v * 3], nrm[v * 3 + 2]), 0, 0, 0);
    dead.fill(1, a === A_BAG ? v : v - 24, a === A_BAG ? v + len : v + 48);
    v += a === A_BAG ? len : 48;
  }
  if (!recs.length) return null;
  const out: number[] = [];
  for (let i = 0; i < idx.length; i += 3) if (!dead[idx[i]]) out.push(idx[i], idx[i + 1], idx[i + 2]);
  return { idx: Uint32Array.from(out), recs };
}

export class PropStreamer {
  private available = new Map<string, [number, number]>();
  private loaded = new Map<string, { mesh: THREE.Mesh | null; bytes: number }>();
  models: ModelLayer | null = null;
  kit: KitSink | null = null;
  private material: THREE.MeshStandardMaterial;
  private timer = 0;
  bytes = 0;

  constructor(private game: Game, private memory: WebAssembly.Memory, private scene: THREE.Scene, night: { value: number }, private radius = 230 * Math.min(1.25, Math.max(0.5, Q.lod))) {
    const c = game.prop_cells();
    for (let i = 0; i < c.length; i += 3) this.available.set(`${c[i]},${c[i + 1]}`, [c[i], c[i + 1]]);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.0 });
    m.onBeforeCompile = (s) => {
      s.uniforms.uNight = night;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNight;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\ntotalEmissiveRadiance += vColor.rgb * (1.0 - step(0.5, vColor.a)) * mix(0.15, 3.0, uNight);\n#endif',
        );
    };
    m.customProgramCacheKey = () => 'kta-props-1';
    weather(m, 1, 'props');
    detail(m);
    // the core marks what each primitive is made of in its vertex alpha (props.rs `tl`)
    objTex(m);
    snowTop(m);
    this.material = m;
  }

  get cellCount() {
    return this.loaded.size;
  }

  update(x: number, z: number, dt: number, force = false) {
    this.timer -= dt;
    if (this.timer > 0 && !force) return;
    this.timer = 0.25;
    const want: [string, number][] = [];
    for (const [key, [cx, cz]] of this.available) {
      const d = Math.hypot((cx + 0.5) * CELL - x, (cz + 0.5) * CELL - z) - CELL * 0.7;
      if (d < this.radius && !this.loaded.has(key)) want.push([key, d]);
    }
    want.sort((a, b) => a[1] - b[1]);
    for (const [key] of want.slice(0, force ? want.length : 2)) this.load(key);
    this.models?.flush();
    for (const [key, v] of this.loaded) {
      const [cx, cz] = this.available.get(key)!;
      const d = Math.hypot((cx + 0.5) * CELL - x, (cz + 0.5) * CELL - z) - CELL * 0.7;
      if (d > this.radius + 70) this.drop(key, v);
    }
  }

  private drop(key: string, v: { mesh: THREE.Mesh | null; bytes: number }) {
    if (v.mesh) {
      this.scene.remove(v.mesh);
      v.mesh.geometry.dispose();
    }
    this.models?.remove('cell:' + key);
    this.kit?.drop(key);
    this.bytes -= v.bytes;
    this.loaded.delete(key);
  }

  /** Make the loaded cells touching [x0, z0, x1, z1] again (the core's buildings there have other pads). */
  reload([x0, z0, x1, z1]: readonly number[]) {
    for (const [key, v] of [...this.loaded]) {
      const [cx, cz] = this.available.get(key)!;
      if (cx * CELL > x1 || (cx + 1) * CELL < x0 || cz * CELL > z1 || (cz + 1) * CELL < z0) continue;
      this.drop(key, v);
      this.load(key);
    }
    this.models?.flush();
  }

  private load(key: string) {
    const [cx, cz] = this.available.get(key)!;
    const flat = offSurveyed(this.game.prop_cell_instances(cx, cz));
    // kit records (ids 64 and up) go to the kitbash layer, the rest are models
    let nk = 0, recs: Float32Array | null = null;
    for (let i = 0; i + 7 < flat.length; i += 8) if (flat[i] >= 64) nk++;
    if (nk) {
      const kit = new Float32Array(nk * 8), rest = new Float32Array(flat.length - nk * 8);
      let a = 0, b = 0;
      for (let i = 0; i + 7 < flat.length; i += 8) {
        if (flat[i] >= 64) kit.set(flat.subarray(i, i + 8), (a++) * 8);
        else rest.set(flat.subarray(i, i + 8), (b++) * 8);
      }
      this.models?.set('cell:' + key, ModelLayer.fromFlat(rest));
      recs = kit;
    } else {
      this.models?.set('cell:' + key, ModelLayer.fromFlat(flat));
    }
    const d = this.game.build_prop_cell(cx, cz);
    if (d[1] === 0) {
      if (recs) this.kit?.load(key, recs);
      this.loaded.set(key, { mesh: null, bytes: 0 });
      return;
    }
    const buf = this.memory.buffer;
    const pos = new Float32Array(buf, d[0], d[1]).slice();
    const nrm = new Int8Array(buf, d[2], d[3]).slice();
    const col = new Uint8Array(buf, d[4], d[5]).slice();
    let idx32: Uint32Array = new Uint32Array(buf, d[6], d[7]);
    if (this.kit && Q.kit > 0) {
      const t = takeCrude(pos, nrm, col, idx32);
      if (t) {
        const all = new Float32Array((recs?.length ?? 0) + t.recs.length);
        if (recs) all.set(recs);
        all.set(t.recs, recs?.length ?? 0);
        recs = all;
        idx32 = t.idx;
      }
    }
    if (recs) this.kit?.load(key, recs);
    const idx = pos.length / 3 < 65536 ? Uint16Array.from(idx32) : idx32.slice();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true).onUpload(disposeArray));
    g.setAttribute('color', new THREE.BufferAttribute(col, 4, true).onUpload(disposeArray));
    // (on sloping land: what is on a building goes up with it, render/terrain.ts)
    if (d[9]) g.setAttribute('ktaPad', new THREE.BufferAttribute(new Float32Array(buf, d[8], d[9]).slice(), 2).onUpload(disposeArray));
    g.setIndex(new THREE.BufferAttribute(idx, 1).onUpload(disposeArray));
    g.computeBoundingSphere();
    (g.getAttribute('position') as THREE.BufferAttribute).onUpload(disposeArray);
    (g.getAttribute('position') as THREE.BufferAttribute).onUpload(disposeArray);
    const mesh = new THREE.Mesh(g, this.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    mesh.name = 'surface:props'; // render/viewcull.ts
    this.scene.add(mesh);
    const bytes = pos.byteLength + nrm.byteLength + col.byteLength + idx.byteLength;
    this.bytes += bytes;
    this.loaded.set(key, { mesh, bytes });
  }
}

/**
 * Wire spans (ax, ay, az, bx, by, bz, sag, pieces per span) as line segments: each span sags by
 * `sag` at mid-span (parabola), drawn as `pieces` straight pieces (Props::wire_segments in the core).
 */
function wireSegments(spans: Float32Array): Float32Array {
  let n = 0;
  for (let i = 7; i < spans.length; i += 8) n += spans[i];
  const out = new Float32Array(n * 6);
  let o = 0;
  for (let i = 0; i + 7 < spans.length; i += 8) {
    const ax = spans[i], ay = spans[i + 1], az = spans[i + 2];
    const bx = spans[i + 3], by = spans[i + 4], bz = spans[i + 5];
    const sag = spans[i + 6], k = spans[i + 7];
    let px = ax, py = ay, pz = az;
    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t - sag * 4 * t * (1 - t), z = az + (bz - az) * t;
      out[o++] = px; out[o++] = py; out[o++] = pz;
      out[o++] = x; out[o++] = y; out[o++] = z;
      px = x; py = y; pz = z;
    }
  }
  return out;
}

/** Head height of a street lamp (props.rs, m). */
const LAMP_H = 7.9;
const CONE_CAP = 160;
const CONE_CELL = 32;
const CONE_REACH = 56;
let lampCones: { mesh: THREE.InstancedMesh; lp: Float32Array; byCell: Map<number, number[]>; cellOf: (x: number, z: number) => number; x: number; z: number } | null = null;
const coneM4 = new THREE.Matrix4();
const coneQ = new THREE.Quaternion();
const coneP = new THREE.Vector3();
const coneS = new THREE.Vector3();

/** The lit-air cones of the lamps near the camera (call while they are shown; refills every 6 m moved). */
export function updateLampCones(cx: number, cz: number) {
  const L = lampCones;
  if (!L || Math.hypot(cx - L.x, cz - L.z) < 6) return;
  L.x = cx;
  L.z = cz;
  const near: [number, number][] = [];
  for (let gz = cz - CONE_REACH; gz <= cz + CONE_REACH + CONE_CELL; gz += CONE_CELL)
    for (let gx = cx - CONE_REACH; gx <= cx + CONE_REACH + CONE_CELL; gx += CONE_CELL) {
      const list = L.byCell.get(L.cellOf(gx, gz));
      if (!list) continue;
      for (const i of list) {
        const d = Math.hypot(L.lp[i * 3] - cx, L.lp[i * 3 + 1] - cz);
        if (d < CONE_REACH) near.push([d, i]);
      }
    }
  if (near.length > CONE_CAP) near.sort((a, b) => a[0] - b[0]);
  const n = Math.min(CONE_CAP, near.length);
  for (let k = 0; k < n; k++) {
    const i = near[k][1];
    const h = L.lp[i * 3 + 2];
    coneM4.compose(coneP.set(L.lp[i * 3], h - 0.08, L.lp[i * 3 + 1]), coneQ, coneS.setScalar(Math.min(h, LAMP_H) / LAMP_H));
    L.mesh.setMatrixAt(k, coneM4);
  }
  L.mesh.count = n;
  L.mesh.instanceMatrix.needsUpdate = true;
}

export function buildStreetDetails(game: Game, scene: THREE.Scene, night: { value: number }) {
  // Overhead wires: in culled pieces. The core hands the spans over once (it keeps none) and each
  // span becomes its catenary of straight pieces here, outside the WASM memory.
  const spans = game.take_wire_spans();
  // GL lines are one pixel wide at any distance: a 2-3 cm cable far off would be a solid line that
  // breaks up and crawls as it slides between pixel rows. Its opacity follows the pixel coverage a
  // cable that thick really has (about 1000 px tall view assumed), never below a faint trace.
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1b1d20, transparent: true });
  wireMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWireNear = WIRE_NEAR;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vCover;\nuniform vec2 uWireNear;')
      .replace(
        '#include <project_vertex>',
        // (near the camera the kit's tubes hang instead: hand over across the fade band)
        '#include <project_vertex>\nvCover = clamp(0.025 * projectionMatrix[1][1] * 500.0 / max(-mvPosition.z, 0.1), 0.2, 1.0);\nif (uWireNear.y > 0.0) vCover *= smoothstep(uWireNear.x, uWireNear.y, length(mvPosition.xyz));',
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCover;')
      .replace('#include <opaque_fragment>', 'diffuseColor.a *= vCover;\n#include <opaque_fragment>');
  };
  // In pieces by map cell (render/lean.ts): as one object every wire on the map (1.4 million
  // pieces on the full map) went through the vertex stage in every frame, wherever the camera was.
  // (a third of a second for the map: after the first frames, render/afterstart.ts)
  let wires = 0;
  afterStart(() => {
    const w = wireSegments(spans);
    wires = w.length / 6;
    for (const part of splitSegmentsByCell(w)) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.BufferAttribute(part, 3));
      wg.computeBoundingSphere();
      (wg.getAttribute('position') as THREE.BufferAttribute).onUpload(disposeArray);
      const mesh = new THREE.LineSegments(wg, wireMat);
      mesh.matrixAutoUpdate = false;
      mesh.name = 'surface:wires';
      scene.add(mesh);
    }
  });

  // Crosswalks: instanced flat quads with stripe discard.
  const cw = game.crosswalks();
  const nCw = cw.length / 5;
  const cg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const widths = new Float32Array(nCw);
  const cm = new THREE.MeshStandardMaterial({ color: 0xe8e8e2, roughness: 0.7 });
  cm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aW;\nvarying float vX;\nvarying vec3 vCw;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvX = uv.x * aW;\nvCw = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vX;
varying vec3 vCw;
float cwH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cwN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cwH(i), cwH(i + vec2(1.0, 0.0)), f.x), mix(cwH(i + vec2(0.0, 1.0)), cwH(i + 1.0), f.x), f.y); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float cwP = max(length(dFdx(vCw.xz)), length(dFdy(vCw.xz)));
if (fract(vX) > 0.5 + 0.03 * (cwN(vCw.xz * 9.0) - 0.5)) discard;
// Worn paint: whole crossings differ in age; within one it goes first in patches where wheels run,
// broken up at the asphalt's own grain, and what is left is filmed with rubber.
float cwAge = 0.25 + 0.6 * cwH(floor(vCw.xz / 42.0) + 7.0);
float cwPatch = 0.6 * cwN(vCw.xz * 0.9 + 3.0) + 0.4 * cwN(vCw.xz * 4.1);
// (grain under a pixel: its share of the paint, dithered)
float cwGrain = mix(0.15 + 0.7 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), 0.45 * cwN(vCw.xz * 38.0) + 0.55 * cwN(vCw.xz * 95.0), 1.0 - smoothstep(0.006, 0.03, cwP));
float cwGone = cwAge * smoothstep(0.35, 0.85, cwPatch);
if (cwGrain < cwGone * 0.85) discard;`)
  };
  const paint = cm.onBeforeCompile;
  cm.onBeforeCompile = (s, r) => {
    paint(s, r);
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.49, 0.47), clamp(0.8 * cwGone + 0.35 * smoothstep(0.4, 0.8, cwN(vCw.xz * 0.35 + 20.0)), 0.0, 0.85));`);
  };
  cm.customProgramCacheKey = () => 'kta-crosswalk-2';
  detail(cm, { kind: 'concrete', scale: 2.2, amount: 0.9 });
  snowOver(cm, true);
  const cross = new THREE.InstancedMesh(cg, cm, Math.max(1, nCw));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < nCw; i++) {
    const [x, z, yaw, width, len] = [cw[i * 5], cw[i * 5 + 1], cw[i * 5 + 2], cw[i * 5 + 3], cw[i * 5 + 4]];
    q.setFromAxisAngle(up, yaw);
    m.compose(new THREE.Vector3(x, 0.105, z), q, new THREE.Vector3(width - 1.0, 1, len));
    cross.setMatrixAt(i, m);
    widths[i] = width - 1.0;
  }
  cg.setAttribute('aW', new THREE.InstancedBufferAttribute(widths, 1));
  cross.count = nCw;
  cross.receiveShadow = true;
  cross.name = 'surface:crossings';
  scene.add(cross);

  // Tactile paving (점자블록): yellow 300 mm blocks, dots (warning) or bars
  // (guidance), raised studs faked with a normal pattern.
  const tp = game.tactile();
  const nT = tp.length / 7;
  const tg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const tSize = new Float32Array(nT * 3);
  const tm = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.6 });
  tm.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aT;\nvarying vec3 vT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT = vec3((uv - 0.5) * aT.xy, aT.z);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vT;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec2 q = vT.xy / 0.3;
          vec2 f = fract(q) - 0.5;
          vec2 g = vec2(0.0);
          float edge = min(0.5 - abs(f.x), 0.5 - abs(f.y));
          if (vT.z < 0.5) {
            // 점형: 6 x 6 studs per block.
            vec2 s = fract(q * 6.0) - 0.5;
            float d = length(s);
            g = d < 0.3 ? s / max(d, 1e-3) * smoothstep(0.18, 0.3, d) : vec2(0.0);
          } else {
            // 선형: four bars per block running along the walking direction.
            float s = fract(q.x * 4.0) - 0.5;
            g = vec2(abs(s) < 0.28 ? sign(s) * smoothstep(0.16, 0.28, abs(s)) : 0.0, 0.0);
          }
          vec3 nT = normalize(vec3(g * 0.9, 1.0));
          normal = normalize((viewMatrix * vec4(nT.x, nT.z, -nT.y, 0.0)).xyz);
          diffuseColor.rgb *= 0.85 + 0.15 * smoothstep(0.0, 0.03, edge);
        }`,
      );
  };
  tm.customProgramCacheKey = () => 'kta-tactile-1';
  detail(tm, { kind: 'concrete', scale: 3, amount: 0.6 });
  snowOver(tm, false);
  const tact = new THREE.InstancedMesh(tg, tm, Math.max(1, nT));
  for (let i = 0; i < nT; i++) {
    const o = i * 7;
    q.setFromAxisAngle(up, tp[o + 3]);
    m.compose(new THREE.Vector3(tp[o], tp[o + 1] + 0.006, tp[o + 2]), q, new THREE.Vector3(tp[o + 4], 1, tp[o + 5]));
    tact.setMatrixAt(i, m);
    tSize.set([tp[o + 4], tp[o + 5], tp[o + 6]], i * 3);
  }
  tg.setAttribute('aT', new THREE.InstancedBufferAttribute(tSize, 3));
  tact.count = nT;
  tact.receiveShadow = true;
  tact.name = 'surface:tactile';
  scene.add(tact);

  // Light pools under street lamps (night only, additive).
  const lp = game.lamps();
  const nL = lp.length / 3;
  // (a lamp of a bridge over the river stands on its deck: the head's height is the deck's too)
  const foot = (h: number) => (h > 8 ? h - LAMP_H : 0);
  const lg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const lm = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      #include <kta_warp_vertex>
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec4 mvPosition = viewMatrix * ktaBend(modelMatrix * instanceMatrix * vec4(position, 1.0));
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        // Light that scales with the surface albedo (blend: dst + dst * src): a lamp lights the
        // pavement, it does not lay a glowing disc over it. Seoul street lamps are white LED.
        float r = length(vUv - 0.5) * 2.0;
        // Wide and strong enough to read on dark asphalt: lit pools between stretches of shade are
        // what gives a night street its depth.
        float a = pow(max(1.0 - r, 0.0), 1.35) * (0.7 + 0.3 * smoothstep(0.6, 0.0, r)) * uNight * 8.5;
        vec3 c = vec3(1.0, 0.95, 0.86) * a;
        #ifdef USE_FOG
          float fogF = smoothstep(fogNear, fogFar, vFogDepth);
          c *= 1.0 - fogF;
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    fog: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.DstColorFactor,
    blendDst: THREE.OneFactor,
  });
  lm.uniforms.uNight = night;
  // By map cell (render/lean.ts): one instanced mesh of every pool in the city was drawn whole
  // from anywhere (two triangles each, but tens of thousands of them, blended).
  {
    const items: { m: THREE.Matrix4 }[] = [];
    for (let i = 0; i < nL; i++)
      items.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(lp[i * 3], 0.17 + foot(lp[i * 3 + 2]), lp[i * 3 + 1]), new THREE.Quaternion(), new THREE.Vector3(17, 1, 17).multiplyScalar(lp[i * 3 + 2] > 7 ? 1 : 0.7)) });
    // With real lamp lighting (lampgrid.ts) the painted pools are not drawn.
    const show = !lampLighting();
    for (const pools of instancedByCell(lg, lm, items)) {
      pools.renderOrder = 2;
      pools.visible = show;
      pools.name = 'surface:lamp-pools';
      scene.add(pools);
    }
  }
  setLamps(lp);

  // Lit air under each lamp head by night: a faint cone of haze, and in rain the drizzle in it.
  // Drops are thin bright streaks scrolling down inside the cone; its edges fade with the view
  // angle so it reads as lit air, not a solid. Seen up close only (fades out by ~45 m).
  const coneG = new THREE.CylinderGeometry(0.25, 3.2, 7.7, 20, 1, true).translate(0, -3.85, 0);
  const coneM = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      #include <kta_warp_vertex>
      varying vec3 vW;
      varying vec3 vN;
      varying float vY;
      varying vec2 vL;
      void main() {
        vec4 w = ktaBend(modelMatrix * instanceMatrix * vec4(position, 1.0));
        vW = w.xyz;
        vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
        vY = -position.y / 7.7;
        vL = vec2(atan(position.z, position.x), position.y);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uNight;
      uniform float uRain;
      uniform float uTime;
      varying vec3 vW;
      varying vec3 vN;
      varying float vY;
      varying vec2 vL;
      float h1(float n) { n = fract(n * 0.1031); n *= n + 33.33; n *= n + n; return fract(n); }
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        float edge = pow(abs(dot(normalize(vN), V)), 1.6);
        float d = length(cameraPosition - vW);
        float fade = (1.0 - smoothstep(18.0, 45.0, d)) * smoothstep(1.0, 0.6, vY) * smoothstep(0.0, 0.08, vY);
        // streaks: columns around the cone, each drop a short bright dash falling at ~9 m/s
        float col = floor(vL.x * 9.0 + 40.0);
        float y = vL.y + uTime * (8.0 + 3.0 * h1(col)) + h1(col + 3.1) * 20.0;
        float dash = smoothstep(0.82, 1.0, fract(y * 0.55)) * step(0.45, h1(col + floor(y * 0.55) * 7.7));
        float haze = 0.010 + 0.022 * (1.0 - vY);
        // Dry nights keep a fainter cone of lit haze (no drops); rain thickens it.
        float a = (haze * mix(0.55, 1.0, uRain) + 0.12 * dash * uRain) * edge * fade * mix(1.0, 0.35, vY) * uNight;
        gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.66), vec3(1.0, 0.95, 0.86), uRain) * a, 1.0);
      }`,
    uniforms: { uNight: night, uRain: SURFACE.uRain, uTime: SURFACE.uTime },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  // The cone fades out by 45 m, so only the lamps near the camera are ever in the mesh: every
  // lamp of the city in one instanced mesh was 40 triangles each (1.9 M on the full map) drawn
  // every night frame. A grid of lamp indices picks the near ones as the camera moves.
  const cones = new THREE.InstancedMesh(coneG, coneM, CONE_CAP);
  cones.count = 0;
  cones.renderOrder = 3;
  cones.frustumCulled = false;
  cones.name = 'surface:lamp-cones';
  scene.add(cones);
  // main.ts hides them by day and underground (no draw at all).
  cones.visible = false;
  scene.userData.lampCones = cones;
  const byCell = new Map<number, number[]>();
  const cellOf = (x: number, z: number) => (Math.floor(x / CONE_CELL) + 32768) * 65536 + (Math.floor(z / CONE_CELL) + 32768);
  for (let i = 0; i < nL; i++) {
    const k = cellOf(lp[i * 3], lp[i * 3 + 1]);
    const v = byCell.get(k);
    if (v) v.push(i);
    else byCell.set(k, [i]);
  }
  lampCones = { mesh: cones, lp, byCell, cellOf, x: Infinity, z: Infinity };

  return { get wireSegments() { return wires; }, crosswalks: nCw, lamps: nL, tactile: nT };
}
