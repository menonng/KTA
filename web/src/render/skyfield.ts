// Daylight in the streets (품질 필드 skyField, 높음·최상): how much sky each place sees and what
// light the walls and the ground round it give back, for every lit surface. Without it the sky's
// light is the same at the bottom of an alley as on a roof.
//
// A grid of points (2 m apart, 14 heights to 90 m, 512 m round the player) is worked out by a
// worker (skyfieldWorker.ts, skycalc.ts) in blocks of 128 m, and kept in one 3D texture that wraps
// round: as the player moves on, only the rows that come in are replaced. Per point: the mean of
// the returned light (RGB) and of the open sky over the sphere, and their first moments. The
// sky's own light stays the game's (hemisphere light + image-based light): it is dimmed to the
// open share on the side the surface faces, and the returned light is added. Past the grid a
// coarser map (8 m cells, 2 km), the last layer of the same texture, says how open the sky is.
//
// One texture unit in all: the façade program already reads 14, and WebGL2 promises 16
// (tools/checks/samplers.mjs). Reached like the lamps' light (render/lampgrid.ts): the lighting
// chunk is extended once, so no program is added. After dark the sky's part is left as it was, and
// the grid carries the light of the lit shop fronts, boards and windows (skycalc.ts GLOW): it falls on
// the pavement, the people and the walls across, and stops at corners. Below the street, in shops and lobbies the old light stays (`indoors`).
import * as THREE from 'three';
import { Q } from '../settings';
import { BLOCK, BLOCK_M, DEPTH, FAR_CELL, FAR_H, FAR_N, HEIGHTS, LAYERS, NCELL, SIDE, type Light, type Strip } from './skycalc';
import type { Answer, Ask } from './skyfieldWorker';
import { NIGHT_MIX } from './nightlight';
import { shopPlanAt } from './world';
import { materialUniforms, terrainForSky } from './terrain';
import type { Game } from '../wasm/kta_wasm';

export const SKY_ON = Q.skyField && typeof Worker !== 'undefined';

const tex = new THREE.Data3DTexture(null, NCELL, NCELL, DEPTH);
tex.format = THREE.RGBAFormat;
tex.type = THREE.HalfFloatType;
tex.minFilter = tex.magFilter = THREE.LinearFilter;
tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
tex.generateMipmaps = false;
tex.unpackAlignment = 1;

/** What the streets lose of the sky is made up for in part, as a camera set for the street does: under a high sun, and under a low one (when the sky is nearly all their light). */
const GAIN = 1.3, GAIN_LOW = 1.75;
export const SKY_U = {
  ktaSky: { value: tex },
  /** The part of the grid that may be read: x0, z0, x1, z1. */
  ktaSkyR: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** Middle of the far map (x, z), strength (0 by night), gain. */
  ktaSkyF: { value: new THREE.Vector4(0, 0, 0, GAIN) },
  /** Light returned by the city past the grid, on a wall; strength of all returned light. */
  ktaSkyB: { value: new THREE.Vector4() },
  /** The part of that strength that is the street's own light after dark. */
  ktaSkyN: { value: 0 },
};

const v4 = (f: (i: number) => number, o: number) => `vec4(${[0, 1, 2, 3].map((k) => f(o + k).toFixed(3)).join(', ')})`;
// The layer at a height: each interval's share summed, four at a time (13 intervals).
const lowOf = (i: number) => HEIGHTS[Math.min(i, LAYERS - 1)], perOf = (i: number) => (i < LAYERS - 1 ? 1 / (HEIGHTS[i + 1] - HEIGHTS[i]) : 0);
const layerGLSL = [0, 4, 8, 12].map((o) => `dot(clamp((y - ${v4(lowOf, o)}) * ${v4(perOf, o)}, 0.0, 1.0), vec4(1.0))`).join(' + ');

const PARS = /* glsl */ `
uniform highp sampler3D ktaSky;
uniform highp vec4 ktaSkyR;
uniform highp vec4 ktaSkyF;
uniform vec4 ktaSkyB;
uniform float ktaSkyN;
uniform float ktaIn;
vec4 ktaSkyTap(vec3 q, float group) { return textureLod(ktaSky, vec3(q.xy, (q.z + group * ${LAYERS.toFixed(1)}) / ${DEPTH.toFixed(1)}), 0.0); }
`;

// The share of the sky and the returned light on a surface facing n. The first moment alone is the
// exact answer when all the light comes from the surface's own side, and never more than it; with
// the mean it is exact under an even sky: the larger of the two (a slot of sky over an alley: 0.24
// where the plain sum says 0.18).
const BODY = /* glsl */ `
#if defined( RE_IndirectDiffuse )
if (ktaSkyB.w > 0.001 && ktaIn < 0.5) {
  mat3 ktaV = transpose(mat3(viewMatrix));
  vec3 ktaWs = ktaLocal(cameraPosition + ktaV * geometryPosition);
  float ktaE = smoothstep(-3.0, -2.0, ktaWs.y);
  if (ktaE > 0.0) {
    vec3 ktaNs = ktaV * geometryNormal;
    vec3 ktaRs = ktaV * reflect(-geometryViewDir, geometryNormal);
    float y = ktaWs.y;
    // past the grid
    vec3 fo = textureLod(ktaSky, vec3(ktaWs.xz / ${(FAR_N * FAR_CELL).toFixed(1)}, ${((DEPTH - 0.5) / DEPTH).toFixed(6)}), 0.0).rgb;
    float open = y < ${FAR_H[1].toFixed(1)} ? mix(fo.r, fo.g, clamp((y - ${FAR_H[0].toFixed(1)}) / ${(FAR_H[1] - FAR_H[0]).toFixed(1)}, 0.0, 1.0))
      : mix(mix(fo.g, fo.b, clamp((y - ${FAR_H[1].toFixed(1)}) / ${(FAR_H[2] - FAR_H[1]).toFixed(1)}, 0.0, 1.0)), 1.0, clamp((y - ${FAR_H[2].toFixed(1)}) / 45.0, 0.0, 1.0));
    vec2 fd = abs(ktaWs.xz - ktaSkyF.xy);
    ktaE *= 1.0 - smoothstep(${(FAR_N * FAR_CELL * 0.5 - 200).toFixed(1)}, ${(FAR_N * FAR_CELL * 0.5 - 40).toFixed(1)}, max(fd.x, fd.y));
    float ktaK = ktaSkyF.z * ktaE, ktaB = ktaSkyB.w * ktaE;
    float vis = open, ray = open * clamp(0.5 + 0.8 * ktaRs.y, 0.0, 1.0);
    vec3 back = ktaSkyB.rgb * (1.1 - 0.4 * ktaNs.y), backR = ktaSkyB.rgb * 0.6366;
    vec2 e2 = min(ktaWs.xz - ktaSkyR.xy, ktaSkyR.zw - ktaWs.xz);
    float near = smoothstep(2.0, 26.0, min(e2.x, e2.y));
    if (near > 0.0) {
      // (read a little way off the surface, clear of the wall's own cells)
      y = max(y + ktaNs.y * 0.8, 0.0);
      vec3 q = vec3((ktaWs.xz + ktaNs.xz * 1.2) / ${(NCELL * 2).toFixed(1)}, 0.5 + ${layerGLSL});
      vec4 m = ktaSkyTap(q, 0.0), gx = ktaSkyTap(q, 1.0), gy = ktaSkyTap(q, 2.0), gz = ktaSkyTap(q, 3.0);
      vec4 g = gx * ktaNs.x + gy * ktaNs.y + gz * ktaNs.z;
      vec4 e = max(max(m + 2.0 * g, 4.0 * g), 0.0);
      vec4 r = max(m + 2.0 * (gx * ktaRs.x + gy * ktaRs.y + gz * ktaRs.z), 0.0);
      // (what the game's own sky light gives in the open: half on a wall, all of it on the ground)
      vis = mix(vis, min(e.a / max(0.5 + 0.5 * ktaNs.y, 0.25), 1.15), near);
      ray = mix(ray, r.a, near);
      if (ktaSkyN > 0.0) {
        // After dark the light comes low, from one side: the sum above gives the ground half as much
        // again as it should. The mean spread by how one-sided the light is (a lobe that is flat for
        // an even light and a cosine for a single lamp; its direction by the luminance).
        const vec3 W = vec3(0.3, 0.55, 0.15);
        float m0 = max(dot(m.rgb, W), 1e-6);
        vec3 d1 = vec3(dot(gx.rgb, W), dot(gy.rgb, W), dot(gz.rgb, W)) / m0;
        float r1 = clamp(length(d1), 1e-4, 0.999), p1 = 1.0 + 2.0 * r1, a1 = (1.0 - r1) / (1.0 + r1);
        float lobe = a1 + (1.0 - a1) * (p1 + 1.0) * pow(clamp(0.5 + 0.5 * dot(ktaNs, d1) / r1, 0.0, 1.0), p1);
        e.rgb = mix(m.rgb * lobe, e.rgb, clamp(1.0 - ktaSkyN / ktaSkyB.w, 0.0, 1.0));
      }
      back = mix(back, e.rgb * PI, near);
      backR = mix(backR, r.rgb, near);
    }
    irradiance = irradiance * mix(1.0, vis * ktaSkyF.w, ktaK) + back * ktaB;
    #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
      iblIrradiance *= mix(1.0, vis * ktaSkyF.w, ktaK);
      #if defined( RE_IndirectSpecular )
        float sees = smoothstep(0.06, 0.42, ray);
        // (by day in place of the sky a wall hides, after dark on top of what little there is)
        float ktaN = ktaSkyN * ktaE;
        radiance = mix(radiance, radiance * sees + backR * (1.0 - sees), ktaK) + backR * ktaN;
        #ifdef USE_CLEARCOAT
          clearcoatRadiance = mix(clearcoatRadiance, clearcoatRadiance * sees + backR * (1.0 - sees), ktaK) + backR * ktaN;
        #endif
      #endif
    #endif
  }
}
#endif
`;

/** Extend three's lighting chunks. Call once, before the first render (after installLampLighting). */
export function installSkyField() {
  if (!SKY_ON) return;
  THREE.ShaderChunk.lights_pars_begin += PARS;
  THREE.ShaderChunk.lights_fragment_maps += BODY;
  materialUniforms.push((m, u) => {
    Object.assign(u, SKY_U);
    u.ktaIn = { get value() { return m.userData.indoors ? 1 : 0; } } as THREE.IUniform;
  });
}

/** Rooms behind walls: they keep the old light (top-level names of the layers that build them). */
const ROOMS = /^(shop:|tower:|street store|piloti|above )/;

// Mean colour of a wall by its cladding (kta_core::facade: render, red brick, buff brick, tile,
// mosaic, concrete, metal panel, granite), linear, before the windows are taken in.
const WALL = [[0.42, 0.4, 0.36], [0.24, 0.12, 0.085], [0.25, 0.19, 0.14], [0.38, 0.36, 0.32], [0.41, 0.4, 0.37], [0.3, 0.3, 0.29], [0.35, 0.36, 0.37], [0.35, 0.33, 0.31]];
const GLASS = [0.1, 0.11, 0.125];
function wallColour(seed: number, out: Float32Array, o: number) {
  const type = Math.floor(seed / 256) % 32, curtain = type >> 3 === 3, w = curtain ? GLASS : WALL[type & 7];
  const k = curtain ? 1 : type >> 3 === 1 ? 0.5 : 0.32, tone = curtain ? 1 : 0.85 + ((seed & 255) / 255) * 0.3;
  for (let c = 0; c < 3; c++) out[o + c] = (w[c] * (1 - k) + GLASS[c] * k) * tone;
}

/** Kind of light behind a shop front by its trade (the plan code of render/world.ts, 0 not known). */
const LIGHT_OF = [6, 1, 2, 3, 4, 5];
/** The cells just inside the shop fronts of one building of `facade_cell` (its list starts at o). */
function shopGlow(d: ArrayLike<number>, o: number, out: number[]) {
  const n = d[o + 1], p = o + 14;
  for (let k = 0; k < n; k++) {
    if (d[p + k * 3 + 2] !== 1) continue;
    const a = p + k * 3, b = p + ((k + 1) % n) * 3, dx = d[b] - d[a], dz = d[b + 1] - d[a + 1], l = Math.hypot(dx, dz);
    if (l < 1.5) continue;
    for (let s = 0.75; s < l; s += 1.5) {
      const x = d[a] + (dx * s) / l, z = d[a + 1] + (dz * s) / l, kind = LIGHT_OF[shopPlanAt(x - dz / l, z + dx / l) & 7] ?? 6;
      for (const q of [0.4, 1.2, 2]) out.push(x - (dz / l) * q, z + (dx / l) * q, kind);
    }
  }
}

export class SkyField {
  private worker: Worker;
  private ready = false;
  /** Light on a flat roof in the open, per colour, from the sky alone (measured: `probe`). */
  private readonly skyE = new THREE.Vector3();
  private probed = false;
  private asked: Light | null = null;
  private win: [number, number] | null = null;
  /** Which block each place of the texture holds. */
  private readonly held: string[] = new Array(SIDE * SIDE).fill('');
  private queue: Extract<Answer, { type: 'block' }>[] = [];
  private no = 0;
  private farAt: [number, number] | null = null;
  private farGot: Extract<Answer, { type: 'far' }> | null = null;
  private farOn = false;
  private readonly rect = [0, 0, 0, 0];
  private grow = 0;
  private seen = new WeakMap<THREE.Object3D, number>();
  private scanAt = 0;
  private probeAt = 0;
  private readonly slab: THREE.Data3DTexture;
  private readonly leaf: THREE.Data3DTexture;
  private readonly dst = new THREE.Vector3();
  private readonly dome = new THREE.Scene();
  private readonly cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  private readonly hemi = new THREE.HemisphereLight();
  private readonly rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, depthBuffer: false });
  private readonly px = new Float32Array(4);
  readonly stats = { blocks: 0, ms: 0, uploads: 0, orders: 0 };
  /** Debug: hold the effect off (before / after pictures). */
  off = false;

  constructor(private readonly game: Game, private readonly renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene) {
    tex.image.data = new Uint16Array(NCELL * NCELL * DEPTH * 4) as unknown as null;
    tex.needsUpdate = true;
    renderer.initTexture(tex);
    tex.image.data = null as unknown as null;
    const part = (w: number, d: number) => {
      const t = new THREE.Data3DTexture(null, w, w, d);
      t.format = THREE.RGBAFormat;
      t.type = THREE.HalfFloatType;
      return t;
    };
    this.slab = part(BLOCK, DEPTH - 1);
    this.leaf = part(FAR_N, 1);
    this.worker = new Worker(new URL('./skyfieldWorker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<Answer>) => {
      if (e.data.type === 'far') this.farGot = e.data;
      else if (e.data.no === this.no) this.queue.push(e.data), this.stats.blocks++, (this.stats.ms += e.data.ms);
    };
    this.worker.onerror = (e) => console.warn('street light grid:', e.message);
    // A white card facing up, lit by the sky's two lights alone: what the ground gets in the open.
    const card = new THREE.Mesh(new THREE.PlaneGeometry(4, 4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    card.material.userData.indoors = true;
    card.frustumCulled = false;
    card.position.y = 1000;
    this.dome.add(card, this.hemi);
    this.cam.position.set(0, 1005, 0);
    this.cam.lookAt(0, 1000, 0);
  }

  /** The city, handed over a piece at a time once the game is up. */
  *load(): Generator<void> {
    const g = this.game, bb = g.minimap_buildings(), n = g.building_count();
    yield;
    const h = g.building_heights(), tops = new Float32Array(n), rgb = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      tops[i] = h[i] + g.building_pad(i);
      wallColour(((i * 2654435761) >>> 24) + 256 * (i % 3 ? 0 : 1), rgb, i * 3);
    }
    yield;
    const cells = g.ground_cells(), glows: number[] = [];
    for (let c = 0; c < cells.length; c += 2) {
      const d = g.facade_cell(cells[c], cells[c + 1]);
      for (let o = 0; o < d.length; o += 14 + d[o + 1] * 3) {
        wallColour(d[o + 3], rgb, d[o] * 3);
        shopGlow(d, o, glows);
      }
      yield;
    }
    const roads: Strip[] = [], decks: Strip[] = [], mr = g.minimap_roads();
    for (let i = 0; i < mr.length; ) {
      const k = mr[i];
      if (mr[i + 2] > 4.5) roads.push({ pts: mr.slice(i + 3, i + 3 + k * 2), half: mr[i + 2] / 2 });
      i += 3 + k * 2;
    }
    const lv = g.road_levels();
    for (let i = 0; i < lv.length; ) {
      const k = lv[i + 2], pts = new Float32Array(k * 2), y = new Float32Array(k);
      let hi = 0;
      for (let p = 0; p < k; p++) {
        pts[p * 2] = lv[i + 3 + p * 3];
        y[p] = lv[i + 4 + p * 3];
        pts[p * 2 + 1] = lv[i + 5 + p * 3];
        hi = Math.max(hi, y[p]);
      }
      if (hi > 3.2) decks.push({ pts, half: lv[i + 1], y });
      i += 3 + k * 3;
    }
    const gl = Float32Array.from(glows);
    this.ask({ type: 'city', glows: gl, rings: bb, tops, rgb, roads, decks, land: terrainForSky() }, [bb.buffer, tops.buffer, rgb.buffer, gl.buffer]);
    this.ready = true;
  }

  private ask(m: Ask, t: Transferable[] = []) {
    this.worker.postMessage(m, t);
  }

  private probe(hemi: THREE.HemisphereLight) {
    const r = this.renderer, was = r.getRenderTarget();
    this.dome.environment = this.scene.environment;
    this.dome.environmentIntensity = this.scene.environmentIntensity;
    this.hemi.color.copy(hemi.color);
    this.hemi.groundColor.copy(hemi.groundColor);
    this.hemi.intensity = hemi.intensity;
    r.setRenderTarget(this.rt);
    r.render(this.dome, this.cam);
    r.setRenderTarget(was);
    void r.readRenderTargetPixelsAsync(this.rt, 0, 0, 1, 1, this.px).then(
      () => {
        this.skyE.set(this.px[0], this.px[1], this.px[2]).multiplyScalar(Math.PI);
        this.probed = true;
      },
      () => {},
    );
  }

  private indoors() {
    for (const o of this.scene.children) {
      if (!ROOMS.test(o.name)) continue;
      const n = o.children.length;
      if (this.seen.get(o) === n) continue;
      this.seen.set(o, n);
      o.traverse((c) => {
        const m = (c as THREE.Mesh).material;
        for (const x of Array.isArray(m) ? m : m ? [m] : []) x.userData.indoors = true;
      });
    }
  }

  private light(sun: THREE.DirectionalLight, dir: THREE.Vector3, night: number): Light {
    // (moonlight and the night sky come back too weakly to be seen: only the street's own lights count then)
    const c = sun.color, d = 1 - night, k = sun.intensity * d, s = this.skyE;
    return { sun: night < 1 ? [dir.x, dir.y, dir.z] : [0, 1, 0], sunE: [c.r * k, c.g * k, c.b * k], skyE: [s.x * d, s.y * d, s.z * d], glow: night };
  }
  /** Whether the light has changed enough to work the grid out again. */
  private changed(a: Light, b: Light) {
    const dot = a.sun[0] * b.sun[0] + a.sun[1] * b.sun[1] + a.sun[2] * b.sun[2];
    if (Math.abs((a.glow ?? 0) - (b.glow ?? 0)) > 0.1 || (a.glow ?? 0) >= 1 !== (b.glow ?? 0) >= 1) return true;
    if (dot < 0.99966) return true; // (1.5 degrees)
    const e = (l: Light) => l.sunE[1] * l.sun[1] + l.skyE[1];
    return Math.abs(e(a) - e(b)) > 0.04 * Math.max(e(a), e(b));
  }

  /** Every frame, before the picture is drawn. */
  update(dt: number, x: number, z: number, env: { sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; sunDirection: THREE.Vector3; night: { value: number }; twilight: number }, on: boolean) {
    this.last = [x, z, env, on];
    const day = 1 - env.night.value;
    const F = SKY_U.ktaSkyF.value, now = performance.now();
    if (now > this.scanAt) (this.scanAt = now + 400), this.indoors();
    this.grow = this.farOn && on && !this.off ? Math.min(1, this.grow + dt / 2) : 0;
    // (the last of the dusk is sky light too: in the alleys it goes out first)
    F.z = this.grow * Math.max(day, 0.7 * env.twilight);
    // (the shops still open: the light of the shut ones goes out with the hour)
    SKY_U.ktaSkyN.value = this.grow * (1 - day) * NIGHT_MIX.value.z;
    SKY_U.ktaSkyB.value.w = this.grow * day * F.w + SKY_U.ktaSkyN.value;
    // (after sunset nothing is made up for: the shops' light is to show)
    F.w = 1 + (THREE.MathUtils.lerp(GAIN_LOW, GAIN, THREE.MathUtils.smoothstep(env.sunDirection.y, 0.12, 0.36)) - 1) * day;
    if (!this.ready || !on) return;
    if (day > 0 && now > this.probeAt) (this.probeAt = now + 700), this.probe(env.hemi);
    if (!this.probed && day > 0) return;
    const L = this.light(env.sun, env.sunDirection, 1 - day);
    // (walls past the grid: a grey street half in the sun)
    for (let k = 0; k < 3; k++) SKY_U.ktaSkyB.value.setComponent(k, 0.2 * 0.5 * (L.skyE[k] * 0.55 + L.sunE[k] * (0.45 * L.sun[1] + 0.12)));

    const fx = Math.round(x / 256) * 32, fz = Math.round(z / 256) * 32;
    if (!this.farAt || Math.abs(x - this.farAt[0] * FAR_CELL) > 260 || Math.abs(z - this.farAt[1] * FAR_CELL) > 260) {
      this.farAt = [fx, fz];
      this.ask({ type: 'far', cx: fx, cz: fz });
    }
    if (this.farGot) {
      const f = this.farGot;
      this.farGot = null;
      this.put(this.leaf, f.data, 0, 0, DEPTH - 1);
      F.x = f.cx * FAR_CELL;
      F.y = f.cz * FAR_CELL;
      this.farOn = true;
    }

    // The window: moved when the player is more than 0.6 of a block off its middle.
    const w = this.win, mid = (v: number) => (v + SIDE / 2) * BLOCK_M;
    const moved = !w || Math.abs(x - mid(w[0])) > BLOCK_M * 0.6 || Math.abs(z - mid(w[1])) > BLOCK_M * 0.6;
    if (moved) this.win = [Math.round(x / BLOCK_M) - SIDE / 2, Math.round(z / BLOCK_M) - SIDE / 2];
    const busy = this.stats.orders > 0 && this.left > 0;
    if (moved || (!busy && this.asked && this.changed(this.asked, L))) this.order(x, z, L, !moved);
    this.land(dt);
  }

  private left = 0;
  private order(x: number, z: number, L: Light, all: boolean) {
    const [wx, wz] = this.win!, list: [number, number][] = [];
    for (let b = 0; b < SIDE; b++) for (let a = 0; a < SIDE; a++) if (all || this.held[this.slot(wx + a, wz + b)] !== `${wx + a},${wz + b}`) list.push([wx + a, wz + b]);
    const d = (b: [number, number]) => Math.hypot((b[0] + 0.5) * BLOCK_M - x, (b[1] + 0.5) * BLOCK_M - z);
    list.sort((p, q) => d(p) - d(q));
    this.queue = [];
    this.left = list.length;
    this.asked = L;
    this.stats.orders++;
    this.ask({ type: 'blocks', no: ++this.no, win: [wx, wz], light: L, list });
  }

  private slot(bx: number, bz: number) {
    return (((bz % SIDE) + SIDE) % SIDE) * SIDE + (((bx % SIDE) + SIDE) % SIDE);
  }

  private put(t: THREE.Data3DTexture, data: Uint16Array, x: number, y: number, z: number) {
    t.image.data = data as unknown as null;
    this.renderer.copyTextureToTexture(t, tex, null, this.dst.set(x, y, z));
    t.image.data = null as unknown as null;
    this.stats.uploads++;
  }

  /** The largest window-aligned box of blocks that are in, and the part of it shown so far. */
  private land(dt: number) {
    const [wx, wz] = this.win!, R = this.rect, V = SKY_U.ktaSkyR.value;
    const has = (a: number, b: number) => this.held[this.slot(a, b)] === `${a},${b}`;
    let best = 0, box = [0, 0, 0, 0];
    for (let b0 = 0; b0 < SIDE; b0++)
      for (let a0 = 0; a0 < SIDE; a0++)
        for (let b1 = b0; b1 < SIDE; b1++)
          for (let a1 = a0; a1 < SIDE; a1++) {
            const s = (a1 - a0 + 1) * (b1 - b0 + 1);
            if (s <= best) continue;
            let full = true;
            for (let b = b0; b <= b1 && full; b++) for (let a = a0; a <= a1 && full; a++) full = has(wx + a, wz + b);
            if (full) (best = s), (box = [wx + a0, wz + b0, wx + a1 + 1, wz + b1 + 1].map((v) => v * BLOCK_M));
          }
    if (!best) R[0] = R[1] = R[2] = R[3] = 0;
    else if (R[2] <= R[0] || R[0] >= box[2] || R[2] <= box[0] || R[1] >= box[3] || R[3] <= box[1]) {
      R[0] = R[2] = (box[0] + box[2]) / 2;
      R[1] = R[3] = (box[1] + box[3]) / 2;
      R[2] += 0.01;
      R[3] += 0.01;
    } else {
      // the edges move over the ground at 260 m/s: nothing jumps
      const s = Math.min(260 * dt, BLOCK_M);
      for (let k = 0; k < 4; k++) R[k] += Math.max(-s, Math.min(s, box[k] - R[k]));
    }
    V.set(R[0], R[1], R[2], R[3]);
    // One block a frame, and only where what it replaces is no longer read.
    const q = this.queue[0];
    if (!q) return;
    const k = this.slot(q.b[0], q.b[1]), old = this.held[k];
    if (old && old !== `${q.b[0]},${q.b[1]}`) {
      const [a, b] = old.split(',').map(Number);
      if (R[0] < (a + 1) * BLOCK_M && R[2] > a * BLOCK_M && R[1] < (b + 1) * BLOCK_M && R[3] > b * BLOCK_M) {
        this.held[k] = ''; // (not counted any more: the box draws back from it, then it is written)
        this.waits = old;
        return;
      }
    } else if (this.waits && !old) {
      const [a, b] = this.waits.split(',').map(Number);
      if (R[2] > R[0] && R[0] < (a + 1) * BLOCK_M && R[2] > a * BLOCK_M && R[1] < (b + 1) * BLOCK_M && R[3] > b * BLOCK_M) return;
    }
    this.waits = '';
    this.queue.shift();
    this.left--;
    this.put(this.slab, q.data, (((q.b[0] % SIDE) + SIDE) % SIDE) * BLOCK, (((q.b[1] % SIDE) + SIDE) % SIDE) * BLOCK, 0);
    this.held[k] = `${q.b[0]},${q.b[1]}`;
  }
  private waits = '';

  private last: [number, number, Parameters<SkyField['update']>[3], boolean] | null = null;
  /** Debug and pictures: wait until the grid is in and fully shown for the light and the place as they are. */
  async settle(ms = 120000) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (this.last) this.update(0.1, ...this.last);
      const R = this.rect, L = this.last;
      if (this.grow >= 1 && !this.left && R[2] - R[0] >= SIDE * BLOCK_M - 1 && R[3] - R[1] >= SIDE * BLOCK_M - 1 && this.asked && !this.changed(this.asked, this.light(L![2].sun, L![2].sunDirection, L![2].night.value))) break;
      await new Promise((r) => setTimeout(r, 5));
    }
    return this.state();
  }

  /** Debug and pictures: settled for the light and the place as they are (all blocks in, fully shown). */
  state() {
    return { left: this.left, far: this.farOn, shown: [...this.rect], strength: SKY_U.ktaSkyF.value.z, skyE: this.skyE.toArray(), light: this.asked, ...this.stats, avg: this.stats.blocks ? this.stats.ms / this.stats.blocks : 0 };
  }
}
