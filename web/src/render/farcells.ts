// Cells of a still layer that drop out past a distance: what THREE.LOD does with a second, empty
// level, without its four objects a cell for the matrix walk and the culling to visit every frame
// (the overpasses, railways and roadsides of the whole map were 900 of them). A cell past its
// distance is simply not visible.
import * as THREE from 'three';

interface Cell { o: THREE.Object3D; x: number; z: number; far2: number }
const cells: Cell[] = [];

/** Freeze a group's matrices and show it only within `far` metres of (x, 0, z). */
export function farCell(o: THREE.Object3D, x: number, z: number, far: number) {
  o.traverse((c) => {
    c.updateMatrix();
    c.matrixAutoUpdate = false;
  });
  o.updateMatrixWorld(true);
  cells.push({ o, x, z, far2: far * far });
}

/** Before every draw of `scene` (after its matrix walk), as THREE.LOD chooses. */
export function installFarCells(scene: THREE.Scene) {
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = (...a) => {
    prev.apply(scene, a);
    const e = (a[2] as THREE.Camera).matrixWorld.elements, x = e[12], y2 = e[13] * e[13], z = e[14];
    for (const c of cells) {
      const on = (c.x - x) ** 2 + y2 + (c.z - z) ** 2 < c.far2;
      if (on === c.o.visible) continue;
      c.o.visible = on;
      if (on) c.o.updateWorldMatrix(true, true);
    }
  };
}
