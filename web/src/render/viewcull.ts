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
import { terrainRange, terrainT, warpedFrustum } from './terrain';

/** Top-level names of layers that are wholly at or above the street. */
const SURFACE_NAMES = ['hanriver', 'heroes', 'hillside', 'railway', 'roadside', 'lane-marks', 'boats', 'facilities', 'landmarks', 'kta-skyline-filler', 'park', 'complex', 'rooftop', 'street store', 'kit', 'plinths', 'surface:'];

/** Mark an object (and everything under it) as part of the street, hidden while below it out of sight. */
export function markSurface<T extends THREE.Object3D>(o: T, name?: string): T {
  o.userData.surface = true;
  if (name && !o.name) o.name = 'surface:' + name;
  return o;
}

/** `y`: the floor of a doorway on to a road off the ground (a deck, an underpass); none: it lies in the street. */
interface Hole { cx: number; cz: number; yaw: number; hx: number; hz: number; y?: number }

/** How far (m, xz) an opening may be and still matter: the longest straight sight underground. */
const UNDER_REACH = 420;
/** From the street: the farthest a hall is ever shown (station.ts PEEK, more from a roof). */
const STREET_REACH = 700;
/** Camera heights (local frame, m): below BELOW it is in the ground, above ABOVE over it. */
const BELOW = -2.5, ABOVE = 0.5;

export class PlaceCull {
  /** Debug and tests: off draws everything (?nocull starts it off). */
  enabled = true;
  /** What the last frame hid: 0 nothing, 1 the street, 2 the stations, 3 the street but what an
   * opening shows, 4 the stations but what an opening shows. */
  state = 0;
  /** Frames that hid the street / the stations since the start. */
  readonly counts = { street: 0, station: 0, portal: 0, frames: 0 };
  private hidden: THREE.Object3D[] = [];
  private boxes: THREE.Box3[] = [];
  private holeCount = -1;
  private readonly frustum = new THREE.Frustum();
  private readonly pm = new THREE.Matrix4();
  private readonly isSurface = new WeakMap<THREE.Object3D, boolean>();
  private readonly seen: THREE.Box3[] = [];
  private readonly portal = new THREE.Frustum();
  private readonly sub = new THREE.Matrix4();
  private readonly tmpSphere = new THREE.Sphere();
  private readonly rng: [number, number] = [0, 0];
  /** Last frame: things hidden, and the time begin() took (ms). */
  readonly last = { hidden: 0, ms: 0 };
  private shadowOwed = false;

  constructor(
    private scene: THREE.Scene,
    private renderer: THREE.WebGLRenderer,
    private holes: () => Hole[],
    private stationGroup: () => THREE.Object3D | null,
    private halls: () => { concourse: { x: number; z: number; y: number } }[] = () => [],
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
      // The opening in the street, 1 m round: every line of sight between the street and the
      // underground crosses the street's plane inside one (the land's lift is added when tested).
      const c = Math.abs(Math.cos(h.yaw)), s = Math.abs(Math.sin(h.yaw));
      const ex = c * h.hx + s * h.hz + 1, ez = s * h.hx + c * h.hz + 1;
      const [y0, y1] = h.y === undefined ? [-1, 1] : [h.y - 0.5, h.y + 4];
      return new THREE.Box3(new THREE.Vector3(h.cx - ex, y0, h.cz - ez), new THREE.Vector3(h.cx + ex, y1, h.cz + ez));
    });
  }

  /** The street openings within `reach` of the camera that are in its view (in `this.seen`). */
  private openingsInView(camera: THREE.Camera, reach: number) {
    if (this.holes().length !== this.holeCount) this.rebuild();
    const p = camera.position;
    warpedFrustum(this.frustum, camera, this.pm);
    this.seen.length = 0;
    for (const b of this.boxes) {
      const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
      if (dx * dx + dz * dz > reach * reach) continue;
      if (this.frustum.intersectsBox(b)) this.seen.push(b);
    }
    return this.seen.length;
  }

  /**
   * The part of the view seen through the openings in `this.seen` (their boxes' screen rectangle,
   * a little larger), as a frustum in `this.portal`: false when an opening is too near the eye to
   * project (on the stairs), when nothing is to be culled.
   */
  private portalFrustum() {
    const e = this.pm.elements;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const b of this.seen) {
      terrainRange((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) / 2, this.rng);
      for (let i = 0; i < 16; i++) {
        const x = i & 1 ? b.max.x : b.min.x, z = i & 2 ? b.max.z : b.min.z;
        const y = (i & 4 ? b.max.y : b.min.y) + this.rng[i & 8 ? 1 : 0];
        const w = e[3] * x + e[7] * y + e[11] * z + e[15];
        if (w < 0.5) return false;
        const cx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, cy = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
        x0 = Math.min(x0, cx);
        x1 = Math.max(x1, cx);
        y0 = Math.min(y0, cy);
        y1 = Math.max(y1, cy);
      }
    }
    // (a margin for what moved since the matrices were last updated, and for the land's lift)
    x0 = Math.max(-1, x0 - 0.06);
    x1 = Math.min(1, x1 + 0.06);
    y0 = Math.max(-1, y0 - 0.06);
    y1 = Math.min(1, y1 + 0.06);
    if (x0 >= x1 || y0 >= y1) return false;
    const sx = (x1 - x0) / 2, sy = (y1 - y0) / 2, cx = (x1 + x0) / 2, cy = (y1 + y0) / 2;
    this.sub.set(1 / sx, 0, 0, -cx / sx, 0, 1 / sy, 0, -cy / sy, 0, 0, 1, 0, 0, 0, 0, 1).multiply(this.pm);
    this.portal.setFromProjectionMatrix(this.sub);
    return true;
  }

  /** From the street: the eye, and the floor of the hall nearest to it (null: from below). */
  private down: { x: number; y: number; z: number; floor: number } | null = null;

  /**
   * From the street, whether nothing of a box (local frame) can be seen down an opening: every
   * line of sight crosses the street's plane inside one and goes on straight, so at depth d it lies
   * inside the opening's rectangle drawn out from the eye by 1 + d / eye height. What lies wholly
   * under the hall's floor is behind that floor, but for what stands next to the opening itself.
   */
  private sealed(q: THREE.Box3) {
    const e = this.down!, a = q.min, z = q.max;
    const d1 = 1 + Math.max(0, -a.y) / e.y, d0 = 1 + Math.max(0, -z.y) / e.y;
    const deep = z.y < e.floor - 0.5;
    for (let i = 0; i < this.seen.length; i++) {
      const b = this.seen[i];
      if (deep && (z.x < b.min.x - 25 || a.x > b.max.x + 25 || z.z < b.min.z - 25 || a.z > b.max.z + 25)) continue;
      const low = this.graze[i];
      if (low < 0 && (z.y < low || z.x < b.min.x - 8 || a.x > b.max.x + 8 || z.z < b.min.z - 8 || a.z > b.max.z + 8)) continue;
      const x0 = b.min.x - 1 - e.x, x1 = b.max.x + 1 - e.x, z0 = b.min.z - 1 - e.z, z1 = b.max.z + 1 - e.z;
      if (z.x < e.x + Math.min(x0 * d0, x0 * d1) || a.x > e.x + Math.max(x1 * d0, x1 * d1)) continue;
      if (z.z < e.z + Math.min(z0 * d0, z0 * d1) || a.z > e.z + Math.max(z1 * d0, z1 * d1)) continue;
      return false;
    }
    return true;
  }

  /**
   * For each opening in `seen`, how deep one sees down it from far off (local y; 0: no limit). A sight
   * flatter than 0.15 falls less than the stair under it (0.5) and its ceiling: it meets that
   * ceiling or the well's end wall within 8 m of the opening, at most this far down.
   */
  private readonly graze: number[] = [];
  private grazing(p: THREE.Vector3) {
    this.graze.length = 0;
    const up = terrainT(p.x, p.z);
    for (const b of this.seen) {
      const dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z), far = Math.hypot(dx, dz);
      const slope = (p.y + Math.max(0, up - terrainT((b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2))) / Math.max(far, 1);
      // (a doorway off the street is looked through sideways: no limit)
      this.graze.push(b.min.y === -1 && slope < 0.15 ? -(slope * (Math.hypot(b.max.x - b.min.x, b.max.z - b.min.z) + 8) + 0.6) : 0);
    }
  }

  /** A mesh's own box where it can be had (kept: the arrays go after the upload), else its sphere's. */
  private readonly own = new WeakMap<THREE.BufferGeometry, THREE.Box3 | null>();
  private readonly tmpBox = new THREE.Box3();
  private boxOf(o: THREE.Mesh, s: THREE.Sphere, world: THREE.Sphere) {
    if (!(o as unknown as THREE.InstancedMesh).isInstancedMesh && !(o as unknown as THREE.SkinnedMesh).isSkinnedMesh) {
      const g = o.geometry;
      let b = this.own.get(g);
      if (b === undefined) {
        b = g.boundingBox;
        const p = g.getAttribute('position') as THREE.BufferAttribute | undefined;
        if (!b && p?.array?.length) b = new THREE.Box3().setFromBufferAttribute(p);
        // (not a box that leaves out what the sphere was made for: moving parts, folded vertices)
        if (b && (b.isEmpty() || !Number.isFinite(b.min.y + b.max.y) || b.max.distanceTo(b.min) < s.radius * 0.9)) b = null;
        this.own.set(g, b);
      }
      if (b) return this.tmpBox.copy(b).applyMatrix4(o.matrixWorld);
    }
    return world.getBoundingBox(this.tmpBox);
  }

  /** Whether a drawable is outside the portal frustum (its bounds lifted as the land lifts it). */
  private outside(o: THREE.Object3D) {
    const m = o as THREE.Mesh;
    let s: THREE.Sphere | null;
    if ((m as unknown as THREE.InstancedMesh).isInstancedMesh) s = (m as unknown as THREE.InstancedMesh).boundingSphere;
    else {
      const g = m.geometry;
      if (!g) return false;
      if (!g.boundingSphere) g.computeBoundingSphere();
      s = g.boundingSphere;
    }
    if (!s || s.radius < 0 || !Number.isFinite(s.radius)) return false;
    const t = this.tmpSphere.copy(s).applyMatrix4(o.matrixWorld);
    if (this.down && this.sealed(this.boxOf(m, s, t))) return true;
    terrainRange(t.center.x, t.center.z, t.radius, this.rng);
    t.center.y += (this.rng[0] + this.rng[1]) / 2;
    t.radius += (this.rng[1] - this.rng[0]) / 2 + 1;
    return !this.portal.intersectsSphere(t);
  }

  /** Hide what under `o` (down to `depth` levels) is out of the portal. */
  private cullTree(o: THREE.Object3D, depth: number) {
    if (!o.visible) return;
    // (hidden until now: the per-frame walk passed it over, render/scenewalk.ts)
    if (o.matrixWorldNeedsUpdate) o.updateWorldMatrix(true, true);
    const d = o as THREE.Mesh;
    if (d.isMesh || (o as THREE.Line).isLine || (o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite) {
      if (o.frustumCulled && this.outside(o)) this.hide(o);
      return;
    }
    if ((o as THREE.LOD).isLOD || depth <= 0) return;
    for (const c of o.children) this.cullTree(c, depth - 1);
  }

  /**
   * Before the frame's draw. `below`: the player is in the underground (a station, a tunnel, a
   * train); `cellar`: somewhere else under the street with its own openings (left alone);
   * `showAll`: the stations are being looked at from anywhere (debug shots).
   */
  begin(camera: THREE.PerspectiveCamera, below: boolean, cellar: boolean, showAll: boolean) {
    const t0 = performance.now();
    this.state = 0;
    this.counts.frames++;
    if (!this.enabled) this.owe();
    else this.decide(camera, below, cellar, showAll);
    this.last.hidden = this.hidden.length;
    this.last.ms = performance.now() - t0;
  }

  private decide(camera: THREE.PerspectiveCamera, below: boolean, cellar: boolean, showAll: boolean) {
    const y = camera.position.y;
    if (below && !cellar && y < BELOW) {
      if (!this.openingsInView(camera, UNDER_REACH)) {
        for (const o of this.scene.children) if (o.visible && this.surface(o)) this.hide(o);
        this.state = 1;
        this.counts.street++;
      } else {
        // Up a stair well: only what is seen through the opening.
        if (!this.portalFrustum()) return this.owe();
        for (const o of this.scene.children) if (this.surface(o)) this.cullTree(o, 1);
        this.state = 3;
        this.counts.portal++;
      }
      // the shadow map keeps the city's shadows until the street is seen whole again
      if (this.renderer.shadowMap.needsUpdate) {
        this.renderer.shadowMap.needsUpdate = false;
        this.shadowOwed = true;
      }
      return;
    }
    this.owe();
    if (!below && !showAll && y > ABOVE) {
      const g = this.stationGroup();
      if (!g || !g.visible || !g.parent) return;
      if (!this.openingsInView(camera, STREET_REACH)) {
        this.hide(g);
        this.state = 2;
        this.counts.station++;
      } else {
        // Down a stair well: only the parts of the halls seen through the opening (right at it,
        // where its rectangle cannot be projected, what is in view and not `sealed`).
        if (!this.portalFrustum()) this.portal.copy(this.frustum);
        const p = camera.position;
        let floor = -Infinity, best = Infinity;
        for (const h of this.halls()) {
          const d = Math.hypot(h.concourse.x - p.x, h.concourse.z - p.z);
          if (d < best) (best = d), (floor = h.concourse.y);
        }
        // (a doorway at the street's side is looked through sideways: the screen rectangle alone then)
        this.down = this.seen.every((b) => b.min.y === -1) ? { x: p.x, y: p.y, z: p.z, floor } : null;
        if (this.down) this.grazing(p);
        this.cullTree(g, 4);
        this.down = null;
        this.state = 4;
        this.counts.portal++;
      }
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
    // The bounds a mesh keeps, or computed now (NaN: its arrays were let go after upload and no
    // bounds were kept, so it cannot be checked). A kept sphere alone is tested by its centre:
    // its box would reach a cell's radius below the street (128 m sign cells read as -84 m).
    const bounds = (m: THREE.Mesh) => {
      const im = m as unknown as THREE.InstancedMesh;
      try {
        if (im.isInstancedMesh) {
          if (im.boundingBox) return box.copy(im.boundingBox);
          if (im.boundingSphere) return box.set(im.boundingSphere.center, im.boundingSphere.center);
          im.computeBoundingBox();
          return box.copy(im.boundingBox!);
        }
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        return box.copy(m.geometry.boundingBox!);
      } catch {
        return null;
      }
    };
    for (const top of this.scene.children) {
      if (!this.surface(top)) continue;
      top.updateMatrixWorld(true);
      top.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh && !(o as THREE.LineSegments).isLineSegments) return;
        if ((m as unknown as THREE.InstancedMesh).isInstancedMesh && (m as unknown as THREE.InstancedMesh).count === 0) return;
        const b = bounds(m);
        if (!b) out.push([top.name, m.name, NaN]);
        else if (b.applyMatrix4(m.matrixWorld).min.y < y) out.push([top.name, m.name, +b.min.y.toFixed(2)]);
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
