// Draws of nothing, skipped. An InstancedMesh with no instances in use (a car type with none on
// the road, an empty pool) or a geometry whose draw range is empty still costs a full draw in
// three.js: the program bound, every uniform uploaded, a draw call of zero instances, in the
// colour pass and again in the shadow pass. The car layer alone kept about 95 such draws in every
// frame, underground too. renderBufferDirect is where both passes end up; an empty draw returns
// there before any of that work.
//
// The warm-up draw (main.ts `precompile`) is the one place an empty draw is wanted: it builds the
// shadow-depth programs of everything at once, so `drawSkip.paused` lets it through.
import type * as THREE from 'three';
import { SAVING } from './savings';

export const drawSkip = {
  /** Draw empty things anyway (the warm-up pass that builds programs). */
  paused: false,
  /** Empty draws skipped since the start (debug: __kta.drawSkip). */
  skipped: 0,
};

type Direct = (camera: THREE.Camera, scene: THREE.Scene | null, geometry: THREE.BufferGeometry, material: THREE.Material, object: THREE.Object3D, group: { start: number; count: number } | null) => void;

/**
 * Make `renderer` return early from draws that would draw nothing, and write no colour into a
 * shadow map (render/depthonly.ts): a draw without a scene is the shadow pass's.
 */
export function skipEmptyDraws(renderer: THREE.WebGLRenderer) {
  const r = renderer as unknown as { renderBufferDirect: Direct };
  const orig = r.renderBufferDirect;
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
    orig.call(this, camera, scene, geometry, material, object, group);
  };
}
