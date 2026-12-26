// Sun shadows of the far street (높음·최상): a second, wider shadow cascade.
//
// The sun's shadow map covers a square of Q.shadowBox metres round the player at a couple of
// centimetres a texel. Past it nothing was shaded by the sun's occlusion: the far half of every
// street stood in full light on both sides. Here the same shadow map is made twice as wide; the
// left half is the near square as before, the right half a square of Q.farShadow metres. It is
// one texture because the walls' shader already uses all 16 texture slots.
//
// The near half is redrawn as before. The far half only when the player has moved on, the sun has
// turned, or a few seconds have passed (for what was built meanwhile): three.js clears the whole
// target before drawing, so a scissor keeps the far half on the other frames. Things that move
// (cars, people) and small things cast no far shadow: theirs would stand still between redraws.
//
// The shader side (choice of the half, the blend between them) is in render/ultramat.ts.
import * as THREE from 'three';
import { Q } from '../settings';

// (with the soft shadows the blend between the halves is noise, which only TAA averages out; the plain
// filtered lookup of 높음 mixes the two instead)
export const FAR_ON = Q.farShadow > Q.shadowBox && (Q.taa || !Q.pcss) && Q.shadow > 0;

/** Near shadow coordinates to far ones (a plain array: three's uniform cloning keeps the reference). */
export const farMatrix = new Float32Array(new THREE.Matrix4().elements);

/** Metres walked, radians turned, seconds passed before the far half is drawn again. */
const MOVE = 10, TURN = 0.0035, AGE = 6;
/** Bounding radius (m) below which a caster is left out of the far half. */
const SMALL = 1.2;
const DEPTH = 1400;
/** Depth span (m) of the far shadow camera, for the shader's biases. */
export const FAR_SPAN = DEPTH - 1;

class FarFrustum extends THREE.Frustum {
  intersectsObject(o: THREE.Object3D) {
    const g = (o as THREE.Mesh).geometry;
    const s = (o as unknown as THREE.InstancedMesh).boundingSphere ?? g?.boundingSphere;
    if (s && s.radius >= 0 && s.radius < SMALL && o.scale.x < 2) return false;
    return super.intersectsObject(o as THREE.Mesh);
  }
}

export interface FarShadow {
  /** The next shadow draw redraws the far half too. */
  due(): boolean;
  /** Redraw it at the next shadow draw whatever the rest says. */
  stale(): void;
  readonly stats: { near: number; far: number };
}

/** Give the sun its far half. `moving`: groups whose shadows stay out of it. */
export function installFarShadow(scene: THREE.Scene, sun: THREE.DirectionalLight, moving: () => (THREE.Object3D | null | undefined)[]): FarShadow | null {
  if (!FAR_ON) return null;
  const F = Q.farShadow;
  const cam = new THREE.OrthographicCamera(-F, F, F, -F, 1, DEPTH);
  const frustum = new FarFrustum();
  const far = new THREE.Matrix4(), inv = new THREE.Matrix4();
  const at = new THREE.Vector3(), dir = new THREE.Vector3(), oldAt = new THREE.Vector3(1e9, 0, 0), oldDir = new THREE.Vector3();
  const r = new THREE.Vector3(), u = new THREE.Vector3(), lp = new THREE.Vector3();
  const stats = { near: 0, far: 0 };
  let map: THREE.WebGLRenderTarget | null = null, mapW = 0, drawnAt = -1e9, both = false;
  let asked: boolean | null = null; // (the answer the block culling was given holds for the draw)
  const hid: THREE.Object3D[] = [];

  const sh = sun.shadow as THREE.DirectionalLightShadow & {
    _frameExtents: THREE.Vector2;
    _viewports: THREE.Vector4[];
    getViewportCount(): number;
    getCamera(i?: number): THREE.Camera;
    getFrustum(i?: number): THREE.Frustum;
    _updateMatrix(c: THREE.Camera, m: THREE.Matrix4, f: THREE.Frustum): void;
  };
  sh._frameExtents.set(2, 1);
  sh._viewports = [new THREE.Vector4(0, 0, 1, 1), new THREE.Vector4(1, 0, 1, 1)];

  const look = () => {
    at.setFromMatrixPosition(sun.target.matrixWorld);
    dir.setFromMatrixPosition(sun.matrixWorld).sub(at).normalize();
  };
  const due = () => {
    look();
    const m = sh.map as THREE.WebGLRenderTarget | null;
    return (asked = !m || m !== map || m.width !== mapW || Math.hypot(at.x - oldAt.x, at.z - oldAt.z) > MOVE || dir.angleTo(oldDir) > TURN || performance.now() - drawnAt > AGE * 1000);
  };
  sh.getViewportCount = () => {
    both = asked ?? due();
    asked = null;
    return both ? 2 : 1;
  };

  const nearUpdate = sh.updateMatrices.bind(sh);
  sh.updateMatrices = (light: THREE.Light) => {
    nearUpdate(light);
    const m = sh.map as THREE.WebGLRenderTarget;
    if (both) {
      map = m;
      mapW = m.width;
      drawnAt = performance.now();
      oldAt.copy(at);
      oldDir.copy(dir);
      // On whole texels of its own grid, so a redraw does not shift every edge.
      const texel = (2 * F) / sh.mapSize.x;
      r.set(dir.z, 0, -dir.x);
      if (r.lengthSq() > 1e-6) {
        r.normalize();
        u.crossVectors(dir, r);
        const a = at.dot(r), b = at.dot(u);
        at.addScaledVector(r, Math.round(a / texel) * texel - a).addScaledVector(u, Math.round(b / texel) * texel - b);
      }
      cam.position.copy(lp.copy(at).addScaledVector(dir, DEPTH / 2));
      cam.lookAt(at);
      cam.updateMatrixWorld();
      sh._updateMatrix(cam, far, frustum);
      stats.far++;
    }
    stats.near++;
    // What the coming clear may wipe: everything, or the near half.
    m.scissorTest = true;
    m.scissor.set(0, 0, both ? m.width : m.width / 2, m.height);
    farMatrix.set(inv.copy(sh.matrix).invert().premultiply(far).elements);
  };
  // (asked for once, right before each half is drawn)
  sh.getCamera = (i = 0) => {
    if (i !== 1) return sh.camera;
    for (const g of moving()) if (g?.visible) { g.visible = false; hid.push(g); }
    return cam;
  };
  sh.getFrustum = (i = 0) => (i === 1 ? frustum : (sh as unknown as { _frustum: THREE.Frustum })._frustum);

  const after = scene.onAfterRender;
  scene.onAfterRender = (...args) => {
    after.apply(scene, args);
    for (const g of hid) g.visible = true;
    hid.length = 0;
  };
  return { due, stats, stale: () => void (drawnAt = -1e9) };
}
