import * as THREE from 'three';

// three.js draws an object with a transparent DoubleSide material twice (back faces, then front
// faces) and sets material.needsUpdate around each of the two draws. Every needsUpdate makes the
// renderer redo the whole program lookup (shader parameters and the long cache-key strings) for
// that draw, so the screen doors, glass roofs, contact shadows and river light streaks cost two
// lookups and two draws per object every frame, plus the garbage the lookup leaves behind
// (about 15 lookups a frame next to a station while driving, measured 2026-12-10).
//
// These materials are flat sheets, thin panes or single-colour decals: a sheet shows one face of
// each triangle at a time, and blending one colour twice gives the same result in either order,
// so drawing them in one pass looks the same. forceSinglePass reads true for every transparent
// DoubleSide material, made now or later; renderer.compile() asks the same question, so the
// programs warmed before the first frame are the ones drawn. Setting it to true still works.
const DOUBLE = THREE.DoubleSide;
const own = new WeakSet<THREE.Material>();
Object.defineProperty(THREE.Material.prototype, 'forceSinglePass', {
  configurable: true,
  get(this: THREE.Material) {
    return own.has(this) || (this.transparent && this.side === DOUBLE);
  },
  set(this: THREE.Material, v: boolean) {
    if (v) own.add(this);
    else own.delete(this);
  },
});
