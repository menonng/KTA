// Frame budget meter (debug, __kta.budget): what a frame costs in the units a GPU budget is set in,
// measured or computed the same way on any machine, so a software renderer can still tell whether a
// change moves the numbers that decide the frame time on a real graphics chip.
//
//  - overdraw: fragments shaded per screen pixel with the game's own draw order and an ideal early
//    depth test (each draw drawn with one additive white material), and the same with the opaque
//    draws sorted strictly front to back (what perfect ordering would give), and with no depth test
//    (every rasterised fragment);
//  - traffic: the memory a frame must at least move (every full-screen input read once, every output
//    written once, the scene's colour and depth once per shaded fragment, the sun's shadow map once
//    per shaded fragment of it), per pass, from the sizes and formats of the targets in use;
//  - time at two memory speeds: that traffic over the bandwidth of a laptop's integrated graphics
//    (i5-1240P, Iris Xe, dual-channel LPDDR5-4800, 76.8 GB/s) and of a desktop card (RX 9070 XT,
//    640 GB/s; its 64 MB Infinity Cache can hold a whole 1440p target, so this is a ceiling).
//    A floor for the frame time from memory alone; shading, texture fetches and the cache are not in it.
import * as THREE from 'three';

export const BANDWIDTH = { igpu: 76.8e9, dgpu: 640e9 } as const;

export interface Pass {
  pass: string;
  MB: number;
}

export interface Overdraw {
  /** Shaded fragments per pixel: game order + depth test, ideal front-to-back, no depth test. */
  game: number;
  sorted: number;
  raster: number;
  /** Share of the screen covered at all (sky excluded). */
  covered: number;
  draws: number;
}

/**
 * Count shaded fragments per pixel for the current view (renders the scene three times into a small
 * float target with an additive override material; the game's frame is not touched).
 */
export function measureOverdraw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, w = 480, h = 270, gameSort: ((a: THREE.RenderItem, b: THREE.RenderItem) => number) | null = null): Overdraw {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false });
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthTest: true, depthWrite: true, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const prevOverride = scene.overrideMaterial;
  const prevTarget = renderer.getRenderTarget();
  const prevAuto = renderer.autoClear;
  const prevClear = renderer.getClearColor(new THREE.Color());
  const prevAlpha = renderer.getClearAlpha();
  const prevBg = scene.background;
  const px = new Float32Array(w * h * 4);
  const run = (depthTest: boolean, sort: ((a: THREE.RenderItem, b: THREE.RenderItem) => number) | null) => {
    mat.depthTest = depthTest;
    mat.depthWrite = depthTest;
    if (sort) renderer.setOpaqueSort(sort);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, true, false);
    renderer.render(scene, camera);
    if (sort) renderer.setOpaqueSort(gameSort);
    renderer.readRenderTargetPixels(rt, 0, 0, w, h, px);
    let sum = 0, cov = 0;
    for (let i = 0; i < px.length; i += 4) {
      sum += px[i];
      if (px[i] > 0.5) cov++;
    }
    return { per: sum / Math.max(1, cov), cov: cov / (w * h) };
  };
  let out: Overdraw;
  try {
    scene.overrideMaterial = mat;
    scene.background = null;
    renderer.autoClear = false;
    renderer.info.reset();
    const g = run(true, gameSort);
    const draws = renderer.info.render.calls;
    const s = run(true, (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.z - b.z || a.id - b.id);
    const r = run(false, null);
    out = { game: +g.per.toFixed(2), sorted: +s.per.toFixed(2), raster: +r.per.toFixed(2), covered: +g.cov.toFixed(3), draws };
  } finally {
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    renderer.autoClear = prevAuto;
    renderer.setClearColor(prevClear, prevAlpha);
    renderer.setRenderTarget(prevTarget);
    rt.dispose();
    mat.dispose();
  }
  return out;
}

/** Sum a pass list and turn it into milliseconds at the two memory speeds. */
export function trafficSummary(passes: Pass[]) {
  const MB = passes.reduce((s, p) => s + p.MB, 0);
  const ms = (bw: number) => +((MB * 1048576) / bw * 1000).toFixed(2);
  return { MB: +MB.toFixed(1), igpuMs: ms(BANDWIDTH.igpu), dgpuMs: ms(BANDWIDTH.dgpu), passes };
}

/**
 * Count GL program switches and draw calls per frame (CPU-side state changes; three.js sorts the
 * opaque list by material, which keeps switches low but the depth order loose).
 */
export class GlCounter {
  useProgram = 0;
  draws = 0;
  constructor(gl: WebGL2RenderingContext) {
    const self = this;
    const up = gl.useProgram.bind(gl);
    gl.useProgram = (p: WebGLProgram | null) => {
      self.useProgram++;
      up(p);
    };
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'] as const) {
      const f = (gl[name] as (...a: unknown[]) => void).bind(gl);
      (gl as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
        self.draws++;
        f(...a);
      };
    }
  }
  reset() {
    this.useProgram = 0;
    this.draws = 0;
  }
}

/**
 * Opaque draw order with depth before material: draws fall into a few distance bands (front band
 * first), material order inside a band. three.js's own order puts material first, which keeps the
 * program switches few but lets far walls draw before the near ones that hide them. `bands`: band
 * edges in metres of view depth.
 */
export function bandedOpaqueSort(camera: THREE.PerspectiveCamera, bands = [12, 35, 90, 240]) {
  const band = (zn: number) => {
    // RenderItem.z: the object's origin in normalised device depth (-1..1); back to view metres
    const n = camera.near, f = camera.far;
    const d = (2 * n * f) / (f + n - zn * (f - n));
    let i = 0;
    while (i < bands.length && d > bands[i]) i++;
    return i;
  };
  return (a: THREE.RenderItem, b: THREE.RenderItem) =>
    a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || band(a.z) - band(b.z) || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
}

/**
 * Triangles a view draws, by top-level scene layer (the scene's direct children, named), for the
 * main camera and, if given, the sun's shadow camera (casters only). Frustum test as three.js does
 * it (bounding sphere); instanced meshes count their live instances; the terrain warp is ignored.
 */
export function triangleBreakdown(scene: THREE.Scene, camera: THREE.Camera, shadowCam?: THREE.Camera) {
  const frustum = (c: THREE.Camera) => {
    c.updateMatrixWorld();
    const m = new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    return new THREE.Frustum().setFromProjectionMatrix(m);
  };
  const fMain = frustum(camera), fSun = shadowCam ? frustum(shadowCam) : null;
  const main: Record<string, number> = {}, sun: Record<string, number> = {};
  const count = (o: THREE.Object3D) => {
    const m = o as THREE.Mesh;
    const g = m.geometry as THREE.BufferGeometry | undefined;
    if (!g || !(m as unknown as { isMesh?: boolean }).isMesh) return 0;
    const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0;
    const range = Math.min(n, g.drawRange.count);
    const inst = (m as THREE.InstancedMesh).isInstancedMesh ? (m as THREE.InstancedMesh).count : 1;
    return (range / 3) * inst;
  };
  for (const top of scene.children) {
    const name = (top.name || top.type).slice(0, 40);
    top.traverseVisible((o) => {
      const t = count(o);
      if (!t) return;
      const fc = o.frustumCulled;
      if (!fc || fMain.intersectsObject(o)) main[name] = (main[name] ?? 0) + t;
      if (fSun && o.castShadow && (!fc || fSun.intersectsObject(o))) sun[name] = (sun[name] ?? 0) + t;
    });
  }
  const sorted = (r: Record<string, number>) => {
    const e = Object.entries(r).sort((a, b) => b[1] - a[1]);
    return { total: Math.round(e.reduce((s, [, v]) => s + v, 0)), top: e.slice(0, 14).map(([k, v]) => [k, Math.round(v)] as [string, number]) };
  };
  return { main: sorted(main), shadow: fSun ? sorted(sun) : null };
}
