// The street and the stations hide each other. Below the street (a concourse, a platform, a
// tunnel, a train) nothing of the city can be seen but up a stair well, and from the street
// nothing of a station but down one: the ground and the halls' ceilings are opaque everywhere
// else. Frustum culling does not know that, so a concourse drew the signs, the river, the parks,
// the cars and the shop props of the street overhead, and the street drew the halls under it.
//
// Every frame, just before the draw: if the camera is below the street and none of the street
// stair openings is in the view, the street things registered here are hidden for that draw; if
// the camera is above the street and none of the openings is in the view, the station is. Their
// visibility is put back right after the draw, so nothing else (raycasts, the minimap, photo
// cameras, the game's own culling) ever sees the difference. Hiding changes no program (lights and
// materials stay as they are).
//
// "Street things" are those marked with `markSurface` or named in SURFACE_NAMES. Anything not
// marked stays drawn: new layers are safe by default and only cost what they cost before. The
// station entrances are not street things: their stair walls go down to the portals.
//
// Underground the sun's shadow map is not redrawn while the street is hidden (it would lose the
// city's shadows); it is redrawn on the first frame the street shows again.
import * as THREE from 'three';
import { warpedFrustum } from './terrain';

/** Top-level names of layers that are wholly at or above the street. */
const SURFACE_NAMES = ['hanriver', 'railway', 'roadside', 'lane-marks', 'boats', 'facilities', 'landmarks', 'kta-skyline-filler', 'park', 'complex', 'rooftop', 'street store', 'kit', 'surface:'];

/** Mark an object (and everything under it) as part of the street, hidden while below it out of sight. */
export function markSurface<T extends THREE.Object3D>(o: T, name?: string): T {
  o.userData.surface = true;
  if (name && !o.name) o.name = 'surface:' + name;
  return o;
}

interface Hole { cx: number; cz: number; yaw: number; hx: number; hz: number }

/** How far (m, xz) an opening may be and still matter: the longest straight sight underground. */
const UNDER_REACH = 420;
/** From the street: the farthest a hall is ever shown (station.ts PEEK, more from a roof). */
const STREET_REACH = 700;
/** Camera heights (local frame, m): below BELOW it is in the ground, above ABOVE over it. */
const BELOW = -2.5, ABOVE = 0.5;

export class PlaceCull {
  /** Debug and tests: off draws everything (?nocull starts it off). */
  enabled = true;
  /** What the last frame hid: 0 nothing, 1 the street, 2 the stations. */
  state = 0;
  /** Frames that hid the street / the stations since the start. */
  readonly counts = { street: 0, station: 0, frames: 0 };
  private hidden: THREE.Object3D[] = [];
  private boxes: THREE.Box3[] = [];
  private holeCount = -1;
  private readonly frustum = new THREE.Frustum();
  private readonly pm = new THREE.Matrix4();
  private readonly isSurface = new WeakMap<THREE.Object3D, boolean>();
  private shadowOwed = false;

  constructor(
    private scene: THREE.Scene,
    private renderer: THREE.WebGLRenderer,
    private holes: () => Hole[],
    private stationGroup: () => THREE.Object3D | null,
  ) {}

  private surface(o: THREE.Object3D) {
    let s = this.isSurface.get(o);
    if (s === undefined) {
      s = o.userData.surface === true || (!!o.name && SURFACE_NAMES.some((n) => o.name.startsWith(n)));
      this.isSurface.set(o, s);
    }
    return s;
  }

  private rebuild() {
    const hs = this.holes();
    this.holeCount = hs.length;
    this.boxes = hs.map((h) => {
      // the opening's rectangle, generous: 2 m round it, from well below the street to above a canopy
      const c = Math.abs(Math.cos(h.yaw)), s = Math.abs(Math.sin(h.yaw));
      const ex = c * h.hx + s * h.hz + 2, ez = s * h.hx + c * h.hz + 2;
      return new THREE.Box3(new THREE.Vector3(h.cx - ex, -8, h.cz - ez), new THREE.Vector3(h.cx + ex, 6, h.cz + ez));
    });
  }

  /** Whether a street opening within `reach` of the camera is in its view. */
  private openingInView(camera: THREE.Camera, reach: number) {
    if (this.holes().length !== this.holeCount) this.rebuild();
    const p = camera.position;
    warpedFrustum(this.frustum, camera, this.pm);
    for (const b of this.boxes) {
      const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
      if (dx * dx + dz * dz > reach * reach) continue;
      if (this.frustum.intersectsBox(b)) return true;
    }
    return false;
  }

  /**
   * Before the frame's draw. `below`: the player is in the underground (a station, a tunnel, a
   * train); `cellar`: somewhere else under the street with its own openings (left alone);
   * `showAll`: the stations are being looked at from anywhere (debug shots).
   */
  begin(camera: THREE.PerspectiveCamera, below: boolean, cellar: boolean, showAll: boolean) {
    this.state = 0;
    this.counts.frames++;
    if (!this.enabled) return this.owe();
    const y = camera.position.y;
    if (below && !cellar && y < BELOW) {
      if (this.openingInView(camera, UNDER_REACH)) return this.owe();
      for (const o of this.scene.children) if (o.visible && this.surface(o)) this.hide(o);
      this.state = 1;
      this.counts.street++;
      // the shadow map keeps the city's shadows until the street is seen again
      if (this.renderer.shadowMap.needsUpdate) {
        this.renderer.shadowMap.needsUpdate = false;
        this.shadowOwed = true;
      }
      return;
    }
    this.owe();
    if (!below && !showAll && y > ABOVE) {
      const g = this.stationGroup();
      if (!g || !g.visible || !g.parent || this.openingInView(camera, STREET_REACH)) return;
      this.hide(g);
      this.state = 2;
      this.counts.station++;
    }
  }

  /** Debug: the street stair openings, nearest to (x, z) first. */
  openings(x: number, z: number, n = 5) {
    return [...this.holes()].sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z)).slice(0, n);
  }

  /**
   * Debug: street things that reach below the street (a mistake in what is marked would hide
   * them underground): [top-level name, mesh name, lowest y] for every mesh lower than `y`.
   */
  audit(y = -1.5) {
    const out: [string, string, number][] = [];
    const box = new THREE.Box3();
    for (const top of this.scene.children) {
      if (!this.surface(top)) continue;
      top.updateMatrixWorld(true);
      top.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh && !(o as THREE.LineSegments).isLineSegments) return;
        if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) {
          const im = m as unknown as THREE.InstancedMesh;
          if (im.count === 0) return;
          // (instance matrices are often let go after upload: then the bounds kept from before)
          if (im.boundingBox) box.copy(im.boundingBox);
          else if (im.boundingSphere) im.boundingSphere.getBoundingBox(box);
          else {
            try {
              im.computeBoundingBox();
              box.copy(im.boundingBox!);
            } catch {
              out.push([top.name, m.name, NaN]);
              return;
            }
          }
        } else {
          if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
          box.copy(m.geometry.boundingBox!);
        }
        box.applyMatrix4(m.matrixWorld);
        if (box.min.y < y) out.push([top.name, m.name, +box.min.y.toFixed(2)]);
      });
    }
    return out;
  }

  /** After the frame's draw: everything as it was. */
  end() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }

  private hide(o: THREE.Object3D) {
    o.visible = false;
    this.hidden.push(o);
  }

  private owe() {
    if (this.shadowOwed) {
      this.shadowOwed = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
  }
}
