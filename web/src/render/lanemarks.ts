import { snowOver } from './snowtracks';
import { CUTTINGS, CUTTINGS_LIB, cuttingDiscard } from './streetstyle';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { STREET } from './streetstyle';
import { canvas, rng } from './roadside';
import { GUIDE_FIRST_SLOT, GUIDE_SLOTS, paintGuideSlots } from './guidelines';

/**
 * Painted lane markings near the camera (docs/implementation-plan.md 2026-12-10 (33)): the core's
 * lane plan (kta_core::lanes, the lanes render/traffic.ts drives) as one instanced decal layer.
 * Centre lines, lane and edge lines, stop lines, arrows, tapers and gore hatching come from the
 * core per 512 m streaming cell; this keeps the 2 x 2 cells round the player and tells the road
 * shader (world.ts, STREET.uLaneMk) to leave its own lines off the marked roads inside them.
 * Farther out the shader's lines stay: there a 0.12 m line is under a pixel anyway.
 *
 * The decals are lit like the road (standard material) and widen to at least about a pixel and a
 * half with distance, fading by as much, so thin far lines do not crawl. Built after the first
 * frames (main.ts), the atlas is a canvas drawn then: nothing on the first screen.
 */

/** Atlas slots (kta_core::lanes::tile): white paint, yellow paint, ahead, left, ahead + left,
 *  ahead + right, right, left + right, then the colour guide lines (render/guidelines.ts, 8-17), the
 *  speed limit in figures (18); slots of
 *  128 x 640 px (1 m x 5 m for the arrows). */
const SPEED50 = GUIDE_FIRST_SLOT + GUIDE_SLOTS;
const SLOTS = SPEED50 + 1;
const TW = 128;
const TH = 640;

/** Paint colours (KS road-marking paint, white and the centre-line yellow), set here. */
const WHITE = [236, 236, 230];
const YELLOW = [224, 170, 48];

function paintSlot(g: CanvasRenderingContext2D, x0: number, rgb: number[], seed: number) {
  const r = rng(seed);
  g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  g.fillRect(x0, 0, TW, TH);
  // grit and tyre-darkened streaks
  for (let i = 0; i < 2400; i++) {
    const v = 0.72 + 0.28 * r();
    g.fillStyle = `rgba(${Math.round(rgb[0] * v)},${Math.round(rgb[1] * v)},${Math.round(rgb[2] * v)},0.8)`;
    g.fillRect(x0 + r() * TW, r() * TH, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(60,58,54,${0.05 + 0.08 * r()})`;
    g.fillRect(x0 + r() * TW, r() * TH, 6 + r() * 30, 30 + r() * 120);
  }
}

/** Arrow pointing down the canvas (the decal's +z, the direction of travel); canvas right is the
 *  driver's left (world.ts decal frame: x east, z south, seen from above). */
function arrowSlot(g: CanvasRenderingContext2D, x0: number, kind: number, seed: number) {
  const c = `rgb(${WHITE[0]},${WHITE[1]},${WHITE[2]})`;
  g.save();
  g.translate(x0, 0);
  g.strokeStyle = c;
  g.fillStyle = c;
  g.lineWidth = 18;
  g.lineJoin = 'round';
  g.lineCap = 'butt';
  const head = (x: number, y: number, dx: number, dy: number, w: number, l: number) => {
    const n = Math.hypot(dx, dy);
    const ux = dx / n, uy = dy / n;
    g.beginPath();
    g.moveTo(x + ux * l, y + uy * l);
    g.lineTo(x - uy * w, y + ux * w);
    g.lineTo(x + uy * w, y - ux * w);
    g.closePath();
    g.fill();
  };
  const stem = (pts: number[]) => {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke();
  };
  const mid = TW / 2;
  if (kind === 2) {
    // ahead
    stem([mid, 24, mid, 470]);
    head(mid, 466, 0, 1, 54, 150);
  } else if (kind === 3) {
    // left: the stem bends towards the driver's left (canvas right)
    stem([34, 24, 34, 360, 74, 452]);
    head(70, 444, 0.55, 0.83, 50, 140);
  } else if (kind === 6) {
    // right: the left arrow's mirror
    stem([94, 24, 94, 360, 54, 452]);
    head(58, 444, -0.55, 0.83, 50, 140);
  } else if (kind === 7) {
    // left and right from one stem (the foot of a T)
    stem([mid, 24, mid, 300]);
    for (const s of [1, -1]) {
      stem([mid, 290, mid + s * 28, 400]);
      head(mid + s * 26, 392, s * 0.5, 0.86, 32, 120);
    }
  } else {
    // ahead with a branch: left (canvas right) or right (canvas left)
    const s = kind === 4 ? 1 : -1;
    stem([mid, 24, mid, 470]);
    head(mid, 466, 0, 1, 40, 140);
    stem([mid, 250, mid + s * 34, 330]);
    head(mid + s * 32, 326, s * 0.55, 0.83, 30, 90);
  }
  g.restore();
  // worn paint
  const r = rng(seed);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${0.2 + 0.6 * r()})`;
    g.fillRect(x0 + r() * TW, r() * TH, 1 + r() * 3, 1 + r() * 3);
  }
  g.restore();
}

/** '50' as the driver reads it: tall figures, their tops to +z. */
function speedSlot(g: CanvasRenderingContext2D, x0: number) {
  g.save();
  g.translate(x0 + TW / 2, TH / 2);
  g.rotate(Math.PI);
  g.fillStyle = `rgb(${WHITE[0]},${WHITE[1]},${WHITE[2]})`;
  g.font = '700 100px Arial, "Liberation Sans", sans-serif';
  g.textAlign = 'center';
  g.scale(118 / g.measureText('50').width, 590 / 72);
  g.fillText('50', 0, 36);
  g.restore();
  const r = rng(61);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(0,0,0,${0.2 + 0.6 * r()})`;
    g.fillRect(x0 + r() * TW, r() * TH, 1 + r() * 3, 1 + r() * 3);
  }
  g.restore();
}

function atlas() {
  const { c, g } = canvas(TW * SLOTS, TH);
  paintSlot(g, 0, WHITE, 11);
  paintSlot(g, TW, YELLOW, 12);
  for (let k = 2; k <= 7; k++) arrowSlot(g, TW * k, k, 20 + k);
  paintGuideSlots(g, TW, TH);
  speedSlot(g, TW * SPEED50);
  // paint wear on the line slots: small chips out of the film
  const r = rng(7);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(0,0,0,${0.3 + 0.6 * r()})`;
    g.fillRect(r() * TW * 2, r() * TH, 1 + r() * 4, 1 + r() * 4);
  }
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  return t;
}

export class LaneMarks {
  private game!: Game;
  private cell = 512;
  private mat!: THREE.MeshStandardMaterial;
  private mesh: THREE.Mesh | null = null;
  private scene!: THREE.Scene;
  private cache = new Map<string, Float32Array>();
  /** the 2 x 2 block shown (lower-left cell) and the one being gathered */
  private shown: [number, number] | null = null;
  private want: [number, number] | null = null;
  private px = { value: 0.002 };
  stats = { decals: 0, cells: 0, buildMs: 0, swaps: 0 };

  build(game: Game, scene: THREE.Scene) {
    this.game = game;
    this.scene = scene;
    this.cell = game.lane_cell_size();
    const mat = new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.72, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uPx = this.px;
      Object.assign(s.uniforms, CUTTINGS);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 iA;\nattribute vec4 iB;\nuniform float uPx;\nvarying float vFade;\nvarying vec3 vLm;')
        .replace(
          '#include <begin_vertex>',
          `// decal: centre iA.xyz, yaw iA.w (local +z along), width iB.x, length iB.y, slot iB.z
float lmMin = distance(iA.xyz, ktaCam) * uPx * 1.5;
float lmW = max(iB.x, lmMin);
vFade = iB.x / lmW;
vec3 transformed = vec3(position.x * lmW, 0.0, position.z * max(iB.y, lmMin));
float lmC = cos(iA.w), lmS = sin(iA.w);
transformed = vec3(transformed.x * lmC + transformed.z * lmS, 0.0, -transformed.x * lmS + transformed.z * lmC) + iA.xyz;
vLm = transformed;
vMapUv = vec2((iB.z + 0.02 + uv.x * 0.96) / ${SLOTS}.0, uv.y);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying float vFade;\nvarying vec3 vLm;\n${CUTTINGS_LIB}`)
        .replace('#include <map_fragment>', `// (a street's lines stop where an underpass cuts it away; those down on its road stay)\nif (abs(vLm.y) < 0.15) ${cuttingDiscard('vLm.xz')}\n#include <map_fragment>\ndiffuseColor.a *= vFade;`);
    };
    this.mat = snowOver(mat, true);
  }

  /** The pieces of median rail of a cell (kta_core::lanes::tile::RAIL), for render/streetsigns.ts. */
  rails(cx: number, cz: number): Float32Array {
    this.cellData(cx, cz);
    return this.posts.get(`${cx},${cz}`) ?? new Float32Array(0);
  }
  private posts = new Map<string, Float32Array>();

  private cellData(cx: number, cz: number) {
    const k = `${cx},${cz}`;
    let v = this.cache.get(k);
    if (!v) {
      // (the rail comes in the same list: set apart, it is not paint)
      const all = this.game.lane_marks_cell(cx, cz);
      const rail: number[] = [];
      let n = 0;
      for (let i = 0; i < all.length; i += 8) {
        if (all[i + 6] < 0) rail.push(...all.subarray(i, i + 8));
        else {
          if (n < i) all.copyWithin(n, i, i + 8);
          n += 8;
        }
      }
      v = all.slice(0, n);
      if (rail.length) this.posts.set(k, new Float32Array(rail));
      this.cache.set(k, v);
      if (this.cache.size > 16) this.cache.delete(this.cache.keys().next().value as string);
    }
    return v;
  }

  /** Follow the player (x, z); `fov` (deg) and the drawing height (px) set the far-line width. */
  update(x: number, z: number, fov: number, height: number) {
    if (!this.mat) return;
    this.px.value = (2 * Math.tan((fov * Math.PI) / 360)) / Math.max(1, height);
    const C = this.cell;
    // keep the block while the player is at least 128 m inside it
    if (this.shown) {
      const [bx, bz] = this.shown;
      const lo = 128;
      if (x > bx * C + lo && x < (bx + 2) * C - lo && z > bz * C + lo && z < (bz + 2) * C - lo) {
        this.want = null;
        return;
      }
    }
    const nx = Math.round(x / C) - 1;
    const nz = Math.round(z / C) - 1;
    if (!this.want || this.want[0] !== nx || this.want[1] !== nz) this.want = [nx, nz];
    // one new cell a frame
    const t0 = performance.now();
    for (let i = 0; i < 4; i++) {
      const cx = nx + (i & 1), cz = nz + (i >> 1);
      if (!this.cache.has(`${cx},${cz}`)) {
        this.cellData(cx, cz);
        this.stats.buildMs = Math.max(this.stats.buildMs, performance.now() - t0);
        return;
      }
    }
    this.swap(nx, nz);
  }

  /** Debug (A/B against the road shader's own lines): hide the decals and give the lines back. */
  show(on: boolean) {
    if (this.mesh) this.mesh.visible = on;
    const C = this.cell;
    const s = this.shown;
    if (on && s) STREET.uLaneMk.value.set(s[0] * C, s[1] * C, (s[0] + 2) * C, (s[1] + 2) * C);
    else STREET.uLaneMk.value.set(0, 0, -1, -1);
  }

  private swap(nx: number, nz: number) {
    const parts = [0, 1, 2, 3].map((i) => this.cellData(nx + (i & 1), nz + (i >> 1)));
    const n = parts.reduce((a, p) => a + p.length / 8, 0);
    const a = new Float32Array(n * 4);
    const b = new Float32Array(n * 4);
    let o = 0;
    for (const p of parts) {
      for (let i = 0; i < p.length; i += 8, o += 4) {
        a[o] = p[i];
        a[o + 1] = p[i + 1];
        a[o + 2] = p[i + 2];
        a[o + 3] = p[i + 3];
        b[o] = p[i + 4];
        b[o + 1] = p[i + 5];
        b[o + 2] = p[i + 6];
        b[o + 3] = p[i + 7];
      }
    }
    const base = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    g.setAttribute('normal', base.getAttribute('normal'));
    g.setAttribute('uv', base.getAttribute('uv'));
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4));
    g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4));
    g.instanceCount = n;
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = g;
    } else {
      this.mesh = new THREE.Mesh(g, this.mat);
      this.mesh.frustumCulled = false;
      this.mesh.receiveShadow = true;
      this.mesh.name = 'lane-marks';
      this.scene.add(this.mesh);
    }
    const C = this.cell;
    STREET.uLaneMk.value.set(nx * C, nz * C, (nx + 2) * C, (nz + 2) * C);
    this.shown = [nx, nz];
    this.want = null;
    this.stats.decals = n;
    this.stats.cells = this.cache.size;
    this.stats.swaps++;
  }
}
