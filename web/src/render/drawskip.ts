// Draws of nothing, skipped. An InstancedMesh with no instances in use (a car type with none on
// the road, an empty pool) or a geometry whose draw range is empty still costs a full draw in
// three.js: the program bound, every uniform uploaded, a draw call of zero instances, in the
// colour pass and again in the shadow pass. The car layer alone kept about 95 such draws in every
// frame, underground too. renderBufferDirect is where both passes end up; an empty draw returns
// there before any of that work.
//
// The warm-up draw (main.ts `precompile`) is the one place an empty draw is wanted: it builds the
// shadow-depth programs of everything at once, so `drawSkip.paused` lets it through.
//
// Draws not ready, put off. The first draw with a new shader program waits for the driver to finish
// it: up to seconds on Windows, and the whole game stands still that long, over and over while a
// street is being built. Here a thing whose material has never been drawn is left out until the
// driver says its program is done (KHR_parallel_shader_compile), and new materials (their shader
// text, their textures' upload) are taken a few milliseconds' worth a frame. A material that is
// already on screen and needs another program (dusk) is waited for as before: it must not vanish.
import * as THREE from 'three';
import { programLine } from './programline';
import { SAVING } from './savings';

export const drawSkip = {
  /** Draw empty things anyway (the warm-up pass that builds programs). */
  paused: false,
  /** Empty draws skipped since the start (debug: __kta.drawSkip). */
  skipped: 0,
  /** Programs may be waited for at all (the browser says when one is done). */
  gated: false,
  /** The scene whose things may wait. */
  scene: null as THREE.Scene | null,
  /** The game's own frame is being drawn: things may wait for their program (?nogate: never). A picture asked for by a tool waits for everything. */
  live: false,
  /** Milliseconds of first draws a frame may hold. */
  budget: 5,
  /** Draws put off in this frame (reset by `newFrame`), in all, and the time first draws took. */
  waiting: 0,
  put: 0,
  firstMs: 0,
  /** A shadow caster was among them: the shadow map is to be drawn again. */
  shadow: false,
};

const standIns = new WeakMap<THREE.Material, THREE.Material>();
/** Draw with `s` instead of leaving things of `m` out while its program is not done (render/standin.ts). */
export const standFor = (m: THREE.Material, s: THREE.Material) => (standIns.set(m, s), m);

/** ?standin: the stand-ins all the time, to look at them. */
const HOLD = typeof location !== 'undefined' && new URLSearchParams(location.search).has('standin');

/** Main loop, before anything is drawn. */
export function newFrame() {
  drawSkip.waiting = 0;
  drawSkip.firstMs = 0;
  drawSkip.live = true;
  programLine.pump();
}

/** Thrown out of three's own program lookup by a program that is not done yet. */
const WAIT = { wait: true };
let mayWait = false;
interface Prog { isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown; program: WebGLProgram }

/** What of an object makes another program of the same material: a bit per combination. */
const formOf = (o: THREE.InstancedMesh & THREE.SkinnedMesh) => 1 << ((o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0) + (o.isSkinnedMesh ? 3 : 0));
type Drawn = THREE.Material & { ktaForms?: number };

type Direct = (camera: THREE.Camera, scene: THREE.Scene | null, geometry: THREE.BufferGeometry, material: THREE.Material, object: THREE.Object3D, group: { start: number; count: number } | null) => void;

/**
 * Make `renderer` return early from draws that would draw nothing, and write no colour into a
 * shadow map (render/depthonly.ts): a draw without a scene is the shadow pass's.
 */
export function skipEmptyDraws(renderer: THREE.WebGLRenderer) {
  const r = renderer as unknown as { renderBufferDirect: Direct };
  const orig = r.renderBufferDirect;
  const programs = renderer.info.programs as unknown as Prog[] | null;
  const gated = !!programs && !!renderer.extensions.get('KHR_parallel_shader_compile') && !new URLSearchParams(location.search).has('nogate');
  drawSkip.gated = gated;
  const made = new WeakMap<WebGLProgram, Prog>();
  programLine.settle = (q) => {
    const p = made.get(q);
    if (p?.program === q && p.isReady()) (p.getUniforms(), p.getAttributes());
  };
  if (gated)
    // (every program three makes is put on this list as it is made)
    programs.push = function (this: Prog[], ...ps: Prog[]) {
      for (const p of ps) {
        const get = p.getUniforms;
        made.set(p.program, p);
        p.getUniforms = function (this: Prog) {
          if (mayWait && !this.isReady()) {
            programLine.want(this.program);
            throw WAIT;
          }
          this.getUniforms = get;
          return get.call(this);
        };
      }
      return Array.prototype.push.apply(this, ps);
    };
  r.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
    if (!drawSkip.paused) {
      const o = object as THREE.InstancedMesh;
      const g = geometry as THREE.InstancedBufferGeometry;
      if ((o.isInstancedMesh && o.count === 0) || (g.isInstancedBufferGeometry && g.instanceCount === 0) || g.drawRange.count === 0 || (group !== null && group.count === 0)) {
        drawSkip.skipped++;
        return;
      }
    }
    if (scene === null) material.colorWrite = !SAVING.shadowColor;
    const m = material as Drawn, form = formOf(object as THREE.InstancedMesh & THREE.SkinnedMesh);
    // (passes over the picture have no scene of their own to be missing from)
    if (((m.ktaForms ?? 0) & form) === 0 && (gated || HOLD) && drawSkip.live && !drawSkip.paused && (scene === null || drawSkip.scene === scene)) {
      const s = scene && standIns.get(material);
      const wait = () => {
        if (s) {
          // (not counted as missing; its own program is a few lines and is waited for)
          mayWait = false;
          s.side = material.side;
          orig.call(this, camera, scene, geometry, s, object, group);
          return;
        }
        drawSkip.waiting++;
        drawSkip.put++;
        if (scene === null) drawSkip.shadow = true;
      };
      if (drawSkip.firstMs > drawSkip.budget || (HOLD && s)) return wait();
      const t0 = performance.now();
      mayWait = true;
      try {
        orig.call(this, camera, scene, geometry, material, object, group);
        m.ktaForms = (m.ktaForms ?? 0) | form;
      } catch (e) {
        if (e !== WAIT) throw e;
        wait();
      } finally {
        mayWait = false;
        drawSkip.firstMs += performance.now() - t0;
      }
      return;
    }
    orig.call(this, camera, scene, geometry, material, object, group);
  };
}
