// The scene's matrices, brought up to date without walking what is not drawn.
//
// Before every draw three.js walks the whole scene and works out the matrix of every object,
// hidden ones too. On the whole map that is about 20,000 objects of which 6,000 are visible (the
// police and fire stations alone keep 9,700 hidden ones), 6 ms a frame on a fast desktop CPU: a
// quarter of the frame, for matrices nothing reads.
//
// Here a hidden object and all under it are passed over and marked with three's own
// `matrixWorldNeedsUpdate`: the first walk that finds it visible again works out its matrix and
// everything below it, in the same draw. Anything else that wants the matrix of a hidden object
// asks for it as before (`updateMatrixWorld`, `updateWorldMatrix`, `getWorldPosition`): only the
// scene's own per-frame walk is changed. ?nowalk keeps three.js's.
import * as THREE from 'three';
import { looseOf } from './cellcull';

const base = THREE.Object3D.prototype.updateMatrixWorld;

export const sceneWalk = {
  /** Objects visited, and hidden branches passed over, in the last walk. */
  visited: 0,
  skipped: 0,
};

/** Layers whose things never move once they are in: each one's own matrix is made the first time it is met. */
const STILL = new Set(['hanriver', 'surface:cityface']);
const made = new WeakSet<THREE.Object3D>();

function walkStill(o: THREE.Object3D, force: boolean) {
  sceneWalk.visited++;
  if (o.matrixAutoUpdate && !made.has(o)) {
    made.add(o);
    o.updateMatrix();
  }
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate) o.matrixWorld.multiplyMatrices(o.parent!.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  for (const c of force ? o.children : looseOf(o)) {
    if (c.visible) walkStill(c, force);
    else {
      c.matrixWorldNeedsUpdate = true;
      sceneWalk.skipped++;
    }
  }
}

function walk(o: THREE.Object3D, force: boolean) {
  // (skinned meshes, cameras and helpers have their own: theirs, whole)
  if (o.updateMatrixWorld !== base) {
    o.updateMatrixWorld(force);
    return;
  }
  sceneWalk.visited++;
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) {
    if (o.matrixWorldAutoUpdate) {
      if (o.parent === null) o.matrixWorld.copy(o.matrix);
      else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    }
    o.matrixWorldNeedsUpdate = false;
    force = true;
  }
  const ch = force ? o.children : looseOf(o);
  for (let i = 0, n = ch.length; i < n; i++) {
    const c = ch[i];
    if (c.visible) walk(c, force);
    else {
      c.matrixWorldNeedsUpdate = true;
      sceneWalk.skipped++;
    }
  }
}

/** Make the scene's per-draw matrix walk pass over what is hidden. */
export function installSceneWalk(scene: THREE.Scene) {
  if (new URLSearchParams(location.search).has('nowalk')) return;
  scene.updateMatrixWorld = function (this: THREE.Scene, force?: boolean) {
    // (a forced call wants everything: three.js's own)
    if (force) return base.call(this, true);
    sceneWalk.visited = sceneWalk.skipped = 0;
    if (this.matrixAutoUpdate) this.updateMatrix();
    const f = this.matrixWorldNeedsUpdate;
    if (f) {
      this.matrixWorld.copy(this.matrix);
      this.matrixWorldNeedsUpdate = false;
    }
    for (const c of this.children) {
      if (c.visible) (STILL.has(c.name) ? walkStill : walk)(c, f);
      else {
        c.matrixWorldNeedsUpdate = true;
        sceneWalk.skipped++;
      }
    }
  };
}

/**
 * Debug: visible objects whose world matrix is not what a full walk gives (should be none):
 * [name, largest difference].
 */
export function checkSceneWalk(scene: THREE.Scene) {
  const vis: [THREE.Object3D, THREE.Matrix4][] = [];
  scene.updateMatrixWorld();
  scene.traverseVisible((o) => void vis.push([o, o.matrixWorld.clone()]));
  base.call(scene, true);
  const bad: [string, number][] = [];
  for (const [o, m] of vis) {
    let d = 0;
    for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(m.elements[i] - o.matrixWorld.elements[i]));
    if (d > 1e-6) bad.push([o.name || o.parent?.name || o.type, d]);
  }
  return { visible: vis.length, bad };
}
