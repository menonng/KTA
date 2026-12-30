// A true mirror picture of the city for flat water (quality field `planar`, 최상): the scene drawn once
// more from under the surface, at a share of the picture's size.
//
// The wet street already reflects what is on the screen (post.ts, screen space): what stands above the
// picture's edge, behind a passing bus or behind the eye was missing and gave way to plain sky. The river
// had only the prefiltered sky, without its bridges and the towers on the far bank. Here the eye is
// mirrored in one plane, and the picture serves
//   - the Han (render/hanriver.ts, the water's shader), when some of it is in view; or
//   - the wet street round the player, in the land's own slope: post.ts takes the screen-space hit where
//     there is one and this picture where there is none.
// Nothing is drawn when it is dry and no water is in view, underground or indoors. Water that is in the
// picture's cone but behind a rail, a bank or houses counts as out of view: the graphics card says whether
// a pixel of it passed the depth test (an occlusion query round its own draw), a few frames late.
//
// Only what shows in a mirror at that size is drawn: LAYERS. People, clutter and window frames within a
// few metres are the screen-space reflection's work. The near plane is laid into the mirror (Lengyel's
// oblique projection), so nothing under the water comes into its picture. The sun's shadow map is the
// last frame's; it is not drawn again.
import * as THREE from 'three';
import { Q } from '../settings';
import { liftedSphere, terrainOn, terrainT, terrainW } from './terrain';

export const MIRROR_ON = Q.planar > 0 && Q.shader >= 2;
/** Top-level layers (names, or their beginnings) the mirror shows, besides the lights and the sky. */
const LAYERS = ['surface:buildings', 'surface:signs', 'surface:props', 'surface:models', 'surface:cars', 'surface:signals', 'surface:cityface', 'surface:frontage', 'surface:vista', 'surface:redroad', 'surface:stations-above', 'surface:spill', 'kta-skyline-filler', 'landmarks', 'hanriver', 'facilities', 'railway', 'boats', 'entrances', 'plinths', 'park', 'complex', 'heroes', 'tower:', 'towerRoof'];
/** Water further off than this keeps the sky alone (m); a wet street is mirrored round the player only. */
const REACH = 900;

/** For the shaders: the picture, world to its place in it, strength on water, on the street, the water's height as drawn. */
export const MIRROR_U = {
  tKtaMir: { value: null as THREE.Texture | null },
  uKtaMirVP: { value: new THREE.Matrix4() },
  uKtaMir: { value: new THREE.Vector4(0, 0, 0, 0) },
  uKtaMirN: { value: new THREE.Vector4(0, 1, 0, 0) },
};
{
  const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.needsUpdate = true;
  MIRROR_U.tKtaMir.value = t;
}

/** What the water's shader needs: kMirror(point in the plane, shift, level) = colour, share known. */
export const MIRROR_GLSL = /* glsl */ `
uniform sampler2D tKtaMir;
uniform mat4 uKtaMirVP;
uniform vec4 uKtaMir;
uniform vec4 uKtaMirN;
vec4 kMirror(vec3 p, vec2 shift, float lod) {
  vec4 q = uKtaMirVP * vec4(p, 1.0);
  if (q.w <= 0.0) return vec4(0.0);
  vec2 uv = q.xy / q.w + shift;
  vec2 e = smoothstep(vec2(0.0), vec2(0.03), uv) * smoothstep(vec2(0.0), vec2(0.03), 1.0 - uv);
  return vec4(min(textureLod(tKtaMir, clamp(uv, 0.002, 0.998), lod).rgb, vec3(40.0)), e.x * e.y);
}
`;

type Water = { mesh: THREE.Mesh; y: number; q: WebGLQuery | null; waiting: boolean; open: boolean; seen: boolean };

export class Mirror {
  /** What the last frame drew: 0 nothing, 1 the river's mirror, 2 the street's. */
  state = 0;
  readonly counts = { river: 0, street: 0 };
  /** Debug: off draws none. */
  enabled = true;
  private rt: THREE.WebGLRenderTarget | null = null;
  private cam = new THREE.PerspectiveCamera();
  private water: Water[] = [];
  /** Fades the river's picture in when it comes into view. */
  private k = 0;
  /** The mirror's picture reaches this much past the frame, for ripples at its edge. */
  private static GUARD = 0.87;
  private frustum = new THREE.Frustum();
  private pm = new THREE.Matrix4();
  private sphere = new THREE.Sphere();
  private n = new THREE.Vector3();
  private at = new THREE.Vector3();
  private eye = new THREE.Vector3();
  private look = new THREE.Vector3();
  private rot = new THREE.Matrix4();
  private plane = new THREE.Plane();
  private clip = new THREE.Vector4();
  private q = new THREE.Vector4();
  private hidden: THREE.Object3D[] = [];
  private bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  /** Water in one level plane, at local height `y`. */
  addWater(mesh: THREE.Mesh, y: number) {
    const w: Water = { mesh, y, q: null, waiting: false, open: false, seen: true };
    this.water.push(w);
    mesh.onBeforeRender = (r) => {
      const gl = r.getContext() as WebGL2RenderingContext;
      if (!gl.createQuery || w.open) return;
      w.q ??= gl.createQuery();
      if (!w.q) return;
      if (w.waiting && gl.getQueryParameter(w.q, gl.QUERY_RESULT_AVAILABLE)) {
        w.seen = !!gl.getQueryParameter(w.q, gl.QUERY_RESULT);
        w.waiting = false;
      }
      if (w.waiting) return;
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, w.q);
      w.open = true;
    };
    mesh.onAfterRender = (r) => {
      if (!w.open) return;
      const gl = r.getContext() as WebGL2RenderingContext;
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);
      w.open = false;
      w.waiting = true;
    };
  }

  setSize(w: number, h: number) {
    this.rt?.dispose();
    this.rt = new THREE.WebGLRenderTarget(Math.max(1, Math.round(w * Q.planar)), Math.max(1, Math.round(h * Q.planar)), {
      type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter,
    });
  }

  /**
   * Before the scene is drawn (camera and lights as drawn, on the land): the mirror's picture, if there
   * is something to show. `wet`: the street's; `outdoors`: the player is in the open, above ground.
   */
  draw(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera, wet: number, outdoors: boolean) {
    const u = MIRROR_U.uKtaMir.value;
    u.set(0, 0, 0, 0);
    this.state = 0;
    if (!this.enabled || !outdoors || !this.rt) return;
    this.eye.setFromMatrixPosition(cam.matrixWorld);
    this.frustum.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    // The nearest water in view.
    let best = REACH, y = 0, wx = 0, wz = 0;
    for (const w of this.water) {
      if (!w.seen || !w.mesh.visible || !w.mesh.parent?.visible) continue;
      const k = liftedSphere(w.mesh), d = Math.hypot(k[17] - this.eye.x, k[19] - this.eye.z) - k[20];
      if (d >= best || !this.frustum.intersectsSphere(this.sphere.set(this.at.set(k[17], k[18], k[19]), k[20]))) continue;
      best = d;
      [y, wx, wz] = [w.y, k[17], k[19]];
    }
    const e = this.eye;
    this.k = best < REACH ? Math.min(1, this.k + 0.12) : 0;
    if (best < REACH && (best < 150 || wet < 0.05)) {
      const top = y + (terrainOn() ? terrainW(wx, y, wz) : 0);
      if (e.y < top + 0.3) return;
      this.n.set(0, 1, 0);
      this.at.set(e.x, top, e.z);
      u.set(this.k, 0, top, 0);
      this.state = 1;
      this.counts.river++;
    } else if (wet > 0.05) {
      // The street's own slope, from the land's height a few metres either way.
      const t = (x: number, z: number) => (terrainOn() ? terrainT(x, z) : 0), S = 6;
      const h = t(e.x, e.z);
      if (e.y < h + 0.2 || e.y > h + 9) return;
      this.n.set((t(e.x - S, e.z) - t(e.x + S, e.z)) / (2 * S), 1, (t(e.x, e.z - S) - t(e.x, e.z + S)) / (2 * S)).normalize();
      this.at.set(e.x, h + 0.05, e.z);
      u.set(0, 1, h, 0);
      this.state = 2;
      this.counts.street++;
    } else return;
    MIRROR_U.uKtaMirN.value.set(this.n.x, this.n.y, this.n.z, -this.n.dot(this.at));
    this.reflect(cam);
    this.render(r, scene);
  }

  /** The mirrored eye, its near plane in the mirror. */
  private reflect(cam: THREE.PerspectiveCamera) {
    const c = this.cam, n = this.n, me = cam.matrixWorld.elements;
    const flip = (v: THREE.Vector3) => v.addScaledVector(n, -2 * v.dot(n));
    c.position.copy(this.eye).sub(this.at);
    flip(c.position).add(this.at);
    this.look.set(-me[8], -me[9], -me[10]);
    flip(this.look).add(c.position);
    c.up.set(me[4], me[5], me[6]);
    flip(c.up);
    c.matrixAutoUpdate = true;
    c.lookAt(this.look);
    c.near = cam.near;
    c.far = cam.far;
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    c.projectionMatrix.copy(cam.projectionMatrix);
    c.projectionMatrix.elements[0] *= Mirror.GUARD;
    c.projectionMatrix.elements[5] *= Mirror.GUARD;
    // (a mirrored picture: its left is the picture's left, so x is turned over in the matrix below)
    MIRROR_U.uKtaMirVP.value.copy(this.bias).multiply(this.rot.copy(c.projectionMatrix)).multiply(c.matrixWorldInverse);
    this.plane.setFromNormalAndCoplanarPoint(n, this.at).applyMatrix4(c.matrixWorldInverse);
    const p = c.projectionMatrix.elements, k = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant);
    const q = this.q.set((Math.sign(k.x) + p[8]) / p[0], (Math.sign(k.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    k.multiplyScalar(2 / k.dot(q));
    p[2] = k.x;
    p[6] = k.y;
    p[10] = k.z + 1;
    p[14] = k.w;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  private render(r: THREE.WebGLRenderer, scene: THREE.Scene) {
    const hid = this.hidden;
    hid.length = 0;
    for (const o of scene.children) {
      if (!o.visible || (o as THREE.Light).isLight || o.renderOrder === 1000 || LAYERS.some((l) => o.name.startsWith(l))) continue;
      if (o.type === 'Object3D' && !o.children.length) continue;
      o.visible = false;
      hid.push(o);
    }
    for (const w of this.water) if (w.mesh.visible) (w.mesh.visible = false), hid.push(w.mesh);
    const sm = r.shadowMap, need = sm.needsUpdate, auto = sm.autoUpdate, prev = r.getRenderTarget(), info = r.info.autoReset;
    sm.needsUpdate = false;
    sm.autoUpdate = false;
    r.setRenderTarget(this.rt);
    r.render(scene, this.cam);
    r.setRenderTarget(prev);
    sm.needsUpdate = need;
    sm.autoUpdate = auto;
    r.info.autoReset = info;
    for (const o of hid) o.visible = true;
    MIRROR_U.tKtaMir.value = this.rt!.texture;
  }
}
/** The one mirror of the game (null on the tiers without). */
export const mirror = MIRROR_ON ? new Mirror() : null;
