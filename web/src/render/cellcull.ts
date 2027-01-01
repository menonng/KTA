// Whole blocks of the city passed over at once.
//
// three.js tests every visible mesh against the view, and again against the sun's shadow box:
// some 5,000 meshes each, 4 ms a frame on a fast desktop CPU, though nearly all of them (walls,
// signs, stair wells, wires, plinths) never move and stand in blocks that are out of sight as a
// whole. Here those are sorted into cells of CELL metres. Just before each draw every cell's box
// is tested once against the view and the shadow lights; the meshes of a cell outside all of them
// are taken off the camera's layer, which three.js checks first, for both passes. The meshes of the
// other cells are tested one by one as before, so what is drawn does not change.
//
// Only plain or instanced meshes with a fixed matrix under the layers named in STATIC take part;
// a mesh not (yet) sorted is simply tested by itself. Their bounds are looked at again every SCAN
// draws. ?nocells turns it off; __kta.walk.check() compares it with three.js's own test.
import * as THREE from 'three';
import { liftedSphere } from './terrain';

const CELL = 96;
/** The larger pieces (wires, signals and exits are cut by 512 m) go by cells of this side. */
const WIDE = 512;
const SCAN = 30;
const LIGHTS = 300;
const STATIC = new Set(['surface:buildings', 'surface:signs', 'surface:props', 'surface:wires', 'surface:signals', 'surface:ground-tiles', 'entrances', 'plinths', 'hanriver', 'surface:docks', 'surface:passages', 'surface:fronts', 'surface:cityfronts', 'streams', 'surface:palace', 'surface:places', 'heroes', 'surface:cityface', 'surface:alley-dress', 'surface:ground']);
const isStatic = (name: string) => STATIC.has(name) || name.startsWith('surface:uses ');
/** Metres kept round a cell's box and the shadow box (bounds that changed since the last scan). */
const MARGIN = 2;

/**
 * A layer's group while it is drawn: its children are only those of the cells in the picture and the ones in no
 * cell, so the draw does not even walk over the others. Whole again after the draw.
 */
interface Fold { all: THREE.Object3D[]; n: number; loose: THREE.Object3D[]; on: THREE.Object3D[] }
const folds = new Map<THREE.Object3D, Fold>();
/** Something came or went: the group is drawn whole until the next scan. */
const stale = (e: { target: THREE.Object3D }) => {
  const f = folds.get(e.target);
  if (f) f.n = -1;
};
const heard = new WeakSet<THREE.Object3D>();
/** What of `o`'s children the matrix walk (scenewalk.ts) has to look at: the sorted ones never move. */
export const looseOf = (o: THREE.Object3D) => {
  const f = folds.size ? folds.get(o) : undefined;
  return f && f.all === o.children && f.n === o.children.length ? f.loose : o.children;
};

interface Cell {
  items: THREE.Object3D[];
  x0: number; y0: number; z0: number; x1: number; y1: number; z1: number;
  on: boolean;
}

export class CellCull {
  readonly stats = { cells: 0, off: 0, items: 0, itemsOff: 0 };
  private cells = new Map<number, Cell>();
  private draws = 0;
  private readonly pm = new THREE.Matrix4();
  private readonly lm = new THREE.Matrix4();
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly fr = [new THREE.Frustum(), new THREE.Frustum(), new THREE.Frustum(), new THREE.Frustum()];

  /** Every light that may cast shadows, hidden ones too (looked for every LIGHTS draws). */
  private lights: THREE.Light[] = [];

  /** Set: whether this draw also fills the sun's wide far shadow (render/farshadow.ts): nothing is passed over then. */
  wide: (() => boolean) | null = null;

  constructor(private scene: THREE.Scene) {
    if (new URLSearchParams(location.search).has('nocells')) return;
    const prev = scene.onBeforeRender;
    scene.onBeforeRender = (...args) => {
      prev.apply(scene, args);
      this.unfold();
      this.update(args[2] as THREE.Camera);
      this.fold();
    };
    const after = scene.onAfterRender;
    scene.onAfterRender = (...args) => {
      this.unfold();
      after.apply(scene, args);
    };
  }

  /** Some cell has been switched since the groups' lists were made. */
  private turned = true;
  private folded = false;
  private fold() {
    if (this.turned) {
      this.turned = false;
      for (const f of folds.values()) f.on = f.loose.slice();
      for (const c of this.cells.values()) if (c.on) for (const o of c.items) folds.get(o.parent!)?.on.push(o);
    }
    for (const [g, f] of folds) {
      if (g.children !== f.all || f.all.length !== f.n) continue; // (something came or went since the last scan: all of them, until the next)
      g.children = f.on;
    }
    this.folded = true;
  }
  private unfold() {
    if (!this.folded) return;
    this.folded = false;
    for (const [g, f] of folds) if (g.children === f.on) g.children = f.all;
  }

  /** Sort the static meshes into cells afresh (those already sorted keep their state). */
  private scan() {
    const old = this.cells;
    const was = new Map<THREE.Object3D, boolean>();
    for (const c of old.values()) if (!c.on) for (const o of c.items) was.set(o, true);
    const cells = (this.cells = new Map<number, Cell>());
    folds.clear();
    const sorted = new Set<THREE.Object3D>();
    const add = (o: THREE.Object3D) => {
      if (!o.visible) return;
      const m = o as THREE.Mesh;
      if ((m.isMesh || (o as THREE.Line).isLine) && !m.matrixAutoUpdate && m.frustumCulled && !m.children.length && !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && (m.layers.mask === 1 || was.has(m)) && !m.matrixWorldNeedsUpdate) {
        const k = liftedSphere(m);
        const x = k[17], y = k[18], z = k[19], r = k[20];
        // (a mesh as large as a few of the wide cells, or without bounds, is tested by itself)
        if (!(r >= 0 && r < WIDE)) return;
        const S = r < CELL * 1.5 ? CELL : WIDE, key = (Math.floor(x / S) + 4096) * 16384 + (Math.floor(z / S) + 4096) * 2 + (S === WIDE ? 1 : 0);
        let c = cells.get(key);
        if (!c) cells.set(key, (c = { items: [], x0: Infinity, y0: Infinity, z0: Infinity, x1: -Infinity, y1: -Infinity, z1: -Infinity, on: true }));
        c.items.push(m);
        const g = m.parent!;
        let f = folds.get(g);
        if (!f) {
          folds.set(g, (f = { all: g.children, n: g.children.length, loose: [], on: [] }));
          if (!heard.has(g)) (heard.add(g), g.addEventListener('childadded', stale), g.addEventListener('childremoved', stale));
        }
        sorted.add(m);
        c.x0 = Math.min(c.x0, x - r); c.y0 = Math.min(c.y0, y - r); c.z0 = Math.min(c.z0, z - r);
        c.x1 = Math.max(c.x1, x + r); c.y1 = Math.max(c.y1, y + r); c.z1 = Math.max(c.z1, z + r);
        return;
      }
      for (const ch of o.children) add(ch);
    };
    for (const o of this.scene.children) if (isStatic(o.name)) add(o);
    for (const f of folds.values()) f.loose = f.all.filter((o) => !sorted.has(o));
    this.turned = true;
    // All start on the layer again; the test right after takes the unseen cells off.
    for (const o of was.keys()) o.layers.mask = 1;
    this.stats.cells = cells.size;
    this.stats.items = 0;
    for (const c of cells.values()) this.stats.items += c.items.length;
  }

  private static outside(f: THREE.Frustum, c: Cell) {
    for (const p of f.planes) {
      const n = p.normal;
      const d = n.x * (n.x > 0 ? c.x1 + MARGIN : c.x0 - MARGIN) + n.y * (n.y > 0 ? c.y1 + MARGIN : c.y0 - MARGIN) + n.z * (n.z > 0 ? c.z1 + MARGIN : c.z0 - MARGIN) + p.constant;
      if (d < 0) return true;
    }
    return false;
  }

  private update(camera: THREE.Camera) {
    if (this.draws % LIGHTS === 0) {
      this.lights.length = 0;
      this.scene.traverse((o) => void ((o as THREE.Light).isLight && (o as THREE.DirectionalLight).shadow && this.lights.push(o as THREE.Light)));
    }
    if (this.draws++ % SCAN === 0) this.scan();
    let n = 0;
    this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.fr[n++].setFromProjectionMatrix(this.pm, camera.coordinateSystem);
    let all = this.wide?.() ?? false;
    for (const l of this.lights) {
      if (!l.castShadow) continue;
      let shown = true;
      for (let o: THREE.Object3D | null = l; o && shown; o = o.parent) shown = o.visible;
      if (!shown) continue;
      const d = l as THREE.DirectionalLight;
      if (!d.isDirectionalLight || n >= this.fr.length) {
        all = true; // (a spot light: its cone is set up inside the shadow pass; leave everything on)
        break;
      }
      // the shadow camera as the shadow pass will place it
      this.a.setFromMatrixPosition(d.matrixWorld);
      this.b.setFromMatrixPosition(d.target.matrixWorld);
      const sc = d.shadow.camera;
      this.lm.lookAt(this.a, this.b, sc.up).setPosition(this.a).invert().premultiply(sc.projectionMatrix);
      this.fr[n++].setFromProjectionMatrix(this.lm, sc.coordinateSystem);
    }
    this.stats.off = this.stats.itemsOff = 0;
    for (const c of this.cells.values()) {
      let on = all;
      for (let i = 0; i < n && !on; i++) on = !CellCull.outside(this.fr[i], c);
      if (on !== c.on) {
        c.on = on;
        this.turned = true;
        const mask = on ? 1 : 0;
        for (const o of c.items) o.layers.mask = mask;
      }
      if (!on) {
        this.stats.off++;
        this.stats.itemsOff += c.items.length;
      }
    }
  }

  /** Debug: meshes taken off the layer that `sees` (three.js's own test) finds in the view. */
  check(sees: (o: THREE.Object3D) => boolean) {
    const bad: string[] = [];
    for (const c of this.cells.values()) if (!c.on) for (const o of c.items) if (o.visible && sees(o)) bad.push(o.name || o.parent?.name || o.type);
    return { ...this.stats, bad };
  }
}
