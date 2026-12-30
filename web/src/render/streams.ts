// The streams: 도림천, 불광천, 홍제천, 안양천, 여의도 샛강 (kta_core::channel, data/<region>.streams.json from
// tools/world/streams_geo.py). The core decides every height and everything solid; this draws it:
//
//   the channel   retaining walls or slopes, the pitched low bank, the terraces with their walks,
//                 the reed ground, the bed and its water, lofted through the core's sections
//   what is over  the streets' slabs where they overhang (도림천 at Daerim) with their columns,
//                 bridges' slabs, beams and columns, footbridges
//   the edge      concrete parapets with a light steel railing, stairs down, stepping stones
//   plants        reed, silver grass, shrubs and weeds as crossed cards, boulders at the water; the
//                 willows of a wide valley (streamtrees.ts); the planted verge outside the parapet
//
//   청계천        (form 3) dressed granite walls with a planted ledge over them, granite steps at the
//                 water by the square and its falls, a planted edge further down, black railings
//
// Pieces of about 84 m are built near the camera in slices (STEP_MS a frame) and let go when far.
// The street is cut open over a piece only while it is there (overpass.ts draws the cut mask with
// `maskInto`). Everything solid is one material: an array texture (streamtex.ts) with a layer a
// vertex, relief from the layer's height, the season and the snow of render/seasonveg.ts.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { CUTTINGS, CUTTINGS_LIB, cuttingDiscard } from './streetstyle';
import { SURFACE } from './surface';
import { rippleSteps } from './hantex';
import { cutTris, type RiverShape } from './mouth';
import type { SkyUniforms } from './world';
import { VEG, VEG_HEAD, WORLD_VARYING, vegGround } from './seasonveg';
import { L, LAYERS, RELIEF, TILE } from './streampaint';
import { cardWood, nearWood, woodKit, type WoodTree } from './streamtrees';
import { balusterTexture, plantTexture, streamArray } from './streamtex';

const STEP_MS = 1.5;
/** Sections (12 m) a piece. */
const PIECE = 7;
/** Pieces are built within BUILD m of the camera and let go past DROP; plants, rails and stairs NEAR / FAR. */
const BUILD = Q.id === 'low' ? 420 : 860;
const DROP = BUILD + 120;
const NEAR = Q.id === 'low' ? 110 : Q.id === 'ultra' ? 260 : 190;
const FAR = NEAR + 40;
/** Channels this much further off (m) come before the plants and rails of a near one. */
const LOOK = 350;
/** Rows of the loft between two sections. */
const ROWS = 3;
const SEC = 45;
/** Underside of the slabs over the channel, and of the bridges. */
const SLAB = -0.9;
const DECK = -1.0;

/** `mouth`: metres along it where it opens into the Han. */
interface Stream { mouth?: number; form: number; n: number; c: Float32Array; s: Float32Array; path: number; bank: number }
interface Deck { stream: number; kind: number; l: number; r: number; pts: number[] }
interface Stair { stream: number; s: number; side: number; dir: number }
/** A planted strip outside the parapet: from s0 along the stream, its width every 3 m. */
interface Verge { side: number; s0: number; w: number[] }
interface Piece {
  k: number; a: number; b: number; x: number; z: number; r: number;
  rails: { style: number; p: number[] }[]; cols: number[][]; decks: { d: Deck; i: number }[]; stairs: Stair[]; stones: number[]; trees: WoodTree[]; verges: Verge[]; far: THREE.Mesh | null;
  loft: THREE.Group | null; near: THREE.Group | null;
}

const LAYER_VERT = 'attribute float aLayer;\nflat varying float vLay;\nvarying vec2 vLuv;\nvarying vec3 vVegW;';
const f1 = (a: number[]) => a.map((v) => v.toFixed(4)).join(', ');
const LAYER_FRAG = /* glsl */ `
uniform mediump sampler2DArray tStream;
flat varying float vLay;
varying vec2 vLuv;
varying vec3 vVegW;
const float kRelief[${LAYERS}] = float[${LAYERS}](${f1(RELIEF)});
${VEG_HEAD}`;

/** Grown quads for the layered material. */
class Buf {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  lay: number[] = [];
  idx: number[] = [];
  /** Four corners in order round the face (counter-clockwise seen from its front), uv in metres. */
  quad(p: ArrayLike<number>, uv: ArrayLike<number>, layer: number, c: number | [number, number, number] = 1, ao?: ArrayLike<number>) {
    const ax = p[3] - p[0], ay = p[4] - p[1], az = p[5] - p[2], bx = p[9] - p[0], by = p[10] - p[1], bz = p[11] - p[2];
    const dx = p[6] - p[0], dy = p[7] - p[1], dz = p[8] - p[2];
    // (the diagonals' cross product: right for bent quads and for ones with a side closed up)
    const ex = bx - ax, ey = by - ay, ez = bz - az;
    let nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    const b = this.pos.length / 3, t = TILE[layer];
    for (let i = 0; i < 4; i++) {
      this.pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      this.nrm.push(nx, ny, nz);
      this.uv.push(uv[i * 2] / t[0], uv[i * 2 + 1] / t[1]);
      const k = ao ? ao[i] : 1;
      if (typeof c === 'number') this.col.push(c * k, c * k, c * k);
      else this.col.push(c[0] * k, c[1] * k, c[2] * k);
      this.lay.push(layer);
    }
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** A box: centre, yaw (local z along (sin, cos)), half sizes, bottom and top; faces as wanted. */
  box(x: number, z: number, yaw: number, hx: number, hz: number, y0: number, y1: number, layer: number, c: number | [number, number, number] = 1, bottom = false, aoLow = 1) {
    const s = Math.sin(yaw), k = Math.cos(yaw);
    const P = (u: number, v: number, y: number) => [x + u * hx * k + v * hz * s, y, z - u * hx * s + v * hz * k];
    const face = (a: number[], b: number[], w: number, o: number) => this.quad([...a, ...b, b[0], y1, b[2], a[0], y1, a[2]], [o, y0, o + w, y0, o + w, y1, o, y1], layer, c, [aoLow, aoLow, 1, 1]);
    const q = [P(-1, 1, y0), P(1, 1, y0), P(1, -1, y0), P(-1, -1, y0)];
    face(q[0], q[1], hx * 2, 0);
    face(q[1], q[2], hz * 2, hx * 2);
    face(q[2], q[3], hx * 2, hx * 2 + hz * 2);
    face(q[3], q[0], hz * 2, hx * 4 + hz * 2);
    this.quad([...P(-1, 1, y1), ...P(1, 1, y1), ...P(1, -1, y1), ...P(-1, -1, y1)], [0, 0, hx * 2, 0, hx * 2, hz * 2, 0, hz * 2], layer, c);
    if (bottom) this.quad([...P(-1, -1, y0), ...P(1, -1, y0), ...P(1, 1, y0), ...P(-1, 1, y0)], [0, 0, hx * 2, 0, hx * 2, hz * 2, 0, hz * 2], layer, c, [aoLow, aoLow, aoLow, aoLow]);
  }
  /** An upright round (oval) shaft. */
  shaft(x: number, z: number, yaw: number, hx: number, hz: number, y0: number, y1: number, layer: number, c: number, n = 14) {
    const s = Math.sin(yaw), k = Math.cos(yaw), per = Math.PI * (hx + hz);
    const P = (i: number) => {
      const a = (i / n) * Math.PI * 2, u = Math.cos(a) * hx, v = -Math.sin(a) * hz;
      return [x + u * k + v * s, z - u * s + v * k, Math.cos(a), -Math.sin(a)];
    };
    const b = this.pos.length / 3, t = TILE[layer];
    for (let i = 0; i <= n; i++) {
      const p = P(i);
      const nl = Math.hypot(p[2] / hx, p[3] / hz), nu = p[2] / hx / nl, nv = p[3] / hz / nl;
      for (const y of [y0, y1]) {
        this.pos.push(p[0], y, p[1]);
        this.nrm.push(nu * k + nv * s, 0, -nu * s + nv * k);
        this.uv.push(((i / n) * per) / t[0], y / t[1]);
        const q = y === y0 ? c * 0.72 : c;
        this.col.push(q, q, q);
        this.lay.push(layer);
      }
      if (i < n) this.idx.push(b + i * 2, b + i * 2 + 2, b + i * 2 + 3, b + i * 2, b + i * 2 + 3, b + i * 2 + 1);
    }
  }
  /** Leaves out what stands over the river's bank and bed: the river is the deeper there. */
  *cut(r: RiverShape): Generator<void, void> {
    this.idx = yield* cutTris([[this.pos, 3], [this.nrm, 3], [this.uv, 2], [this.col, 3], [this.lay, 1]], this.idx, (x, y, z) => r.floor(x, z) - y, (x, z, l) => (r.sdf(x, z) < -1 - l ? 1 : 0), 2);
  }
  *build(): Generator<void, THREE.BufferGeometry> {
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', this.pos, 3], ['normal', this.nrm, 3], ['uv', this.uv, 2], ['color', this.col, 3], ['aLayer', this.lay, 1]] as [string, number[], number][]) {
      g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
      yield;
    }
    g.setIndex(this.idx);
    yield;
    g.computeBoundingSphere();
    return g;
  }
}

/** The brook's surface: ripples of two sizes drifting with the flow (uv: across and along, 5 m a
 *  tile), the sky and the banks mirrored in it the more the flatter one looks, and the bed through
 *  it from above. The vertex colour: how much sky is over the water (little under a bridge), and
 *  in green the same times how much of this water there is (it thins out into the river's), in
 *  blue the same times how far it has turned into the river's own (deep, dark: hanriver.ts). */
function waterMaterial(ripple: THREE.Texture, sky: SkyUniforms) {
  const m = new THREE.MeshStandardMaterial({ color: 0x4a4b36, roughness: 0.09, metalness: 0, normalMap: ripple, transparent: true, opacity: 0.8, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = SURFACE.uTime;
    s.uniforms.uTop = sky.uTop;
    s.uniforms.uHorizon = sky.uHorizon;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWW;').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uTop;\nuniform vec3 uHorizon;\nvarying vec3 vWW;')
      .replace(
        '#include <normal_fragment_maps>',
        `vec2 kQ = vNormalMapUv;
        // (a wide slow sample bends the crests' lines and lays ruffled and slick lanes along the flow)
        vec2 kLane = texture2D(normalMap, kQ * vec2(0.17, 0.05) + uTime * vec2(0.001, -0.004)).xy * 2.0 - 1.0;
        vec2 kG = (texture2D(normalMap, kQ * vec2(0.8, 0.5) + kLane * 0.12 + uTime * vec2(0.003, -0.024)).xy * 2.0 - 1.0) * 0.5
          + (texture2D(normalMap, kQ * vec2(2.1, 1.5) + kLane * 0.2 + uTime * vec2(-0.004, -0.061)).xy * 2.0 - 1.0) * 0.4;
        kG *= clamp(0.55 + 3.0 * kLane.x, 0.15, 1.1);
        normal = normalize(tbn * vec3(kG * 0.42, 1.0));`,
      )
      // (the room's own mirror image is given below: the sky's map has the dark ground in it)
      .replace('#include <color_fragment>', 'float kHan = clamp(vColor.b / max(vColor.r, 0.01), 0.0, 1.0);\ndiffuseColor = mix(vec4(diffuseColor.rgb * vColor.r, diffuseColor.a), vec4(0.034, 0.042, 0.034, 1.0), kHan);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectSpecular )\nradiance *= 0.0;\n#endif')
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 kV = normalize(ktaCam - vWW), kN = inverseTransformDirection(normal, viewMatrix);
          float kF = 0.03 + 0.97 * pow(1.0 - clamp(dot(kN, kV), 0.0, 1.0), 4.0);
          float kUp = abs(reflect(-kV, kN).y);
          vec3 kSky = mix(uHorizon, uTop, pow(kUp, 0.55));
          // the reeds and trees of the far bank stand in the lowest rays, broken up by the ripples
          float kBank = 0.7 * (1.0 - smoothstep(0.06, 0.3, kUp + kLane.y * 0.35));
          kSky = mix(kSky, uHorizon * vec3(0.32, 0.31, 0.17), kBank);
          kF *= 1.0 - 0.82 * kHan;
          outgoingLight = mix(outgoingLight, kSky * 0.72 * vColor.r, kF);
          diffuseColor.a = mix(diffuseColor.a, 1.0, kF) * clamp(vColor.g / max(vColor.r, 0.01), 0.0, 1.0);
        }
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'stream-water';
  return m;
}

/** Cards and flat sheets: position, normal, uv (and a colour a vertex, where one is given). */
class Sheet {
  col: number[] = [];
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  quad(p: number[], uv: number[], n: [number, number, number]) {
    const b = this.pos.length / 3;
    this.pos.push(...p);
    this.uv.push(...uv);
    for (let i = 0; i < 4; i++) this.nrm.push(...n);
    this.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  *build(): Generator<void, THREE.BufferGeometry> {
    const g = new THREE.BufferGeometry();
    for (const [n, a, k] of [['position', this.pos, 3], ['normal', this.nrm, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as [string, number[], number][]) {
      if (!a.length) continue;
      g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
      yield;
    }
    g.setIndex(this.idx);
    yield;
    g.computeBoundingSphere();
    return g;
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const RAIL: [number, number, number] = [0.62, 0.74, 0.8], DARK: [number, number, number] = [0.13, 0.135, 0.14];
/** 청계천: metres from the falls to where the paved banks end, and to where the slabs of its walk do. */
const STEPS_TO = 250, SLABS_TO = 700;

export class Streams {
  readonly group = new THREE.Group();
  readonly stats = { pieces: 0, built: 0, near: 0, tris: 0, stepMax: 0, maskMs: 0 };
  /** Asks overpass.ts to draw the cut mask again (set by main.ts). */
  redraw: (() => void) | null = null;
  private streams: Stream[] = [];
  private pieces: Piece[] = [];
  private on = new Uint32Array(0);
  private dirty = false;
  private doomed: Piece[] = [];
  private job: Generator<void, void> | null = null;
  private solid!: THREE.MeshStandardMaterial;
  private water!: THREE.MeshStandardMaterial;
  private plants!: THREE.MeshStandardMaterial;
  private rail!: THREE.MeshStandardMaterial;
  private tex: Generator<boolean, THREE.DataArrayTexture> | null = null;
  private ready = false;
  private railCols: number[] = [];
  /** The Han, once it is there, and the pieces of the streams that open into it. */
  private river: RiverShape | null = null;
  private mouth: Piece[] = [];
  /** Told whether the channels at the mouths stand (render/hanriver.ts `openMouths`). */
  onMouth: ((open: boolean) => void) | null = null;

  constructor(private game: Game, flat: number[], names: string[], private sky: SkyUniforms, private compile?: (o: THREE.Object3D) => unknown) {
    this.group.name = 'streams';
    this.parse(flat, names);
  }

  // ---------- data ----------

  private parse(f: number[], names: string[]) {
    let at = 0;
    const decks: Deck[] = [];
    const ns = f[at++];
    for (let k = 0; k < ns; k++) {
      const form = f[at], n = f[at + 1];
      at += 2;
      const c = new Float32Array(n * 13), s = new Float32Array(n);
      for (let i = 0; i < n * 13; i++) c[i] = f[at + i];
      for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(c[i * 13] - c[i * 13 - 13], c[i * 13 + 1] - c[i * 13 - 12]);
      at += n * 13;
      this.streams.push({ form, n, c, s, path: form === 3 ? L.CONC : names[k] === '도림천' ? L.PATH_A : names[k] === '불광천' || names[k] === '창릉천' ? L.PATH_C : L.PATH_B, bank: form === 3 ? L.GRASS : names[k] === '구파발천' ? L.BLOCK : L.GRASS }); // (구파발천's banks: planted block walls)
    }
    const nd = f[at++];
    for (let i = 0; i < nd; i++) {
      const n = f[at + 4];
      decks.push({ stream: f[at], kind: f[at + 1], l: f[at + 2], r: f[at + 3], pts: f.slice(at + 5, at + 5 + n * 2) });
      at += 5 + n * 2;
    }
    const grid = new Map<number, [number, number, number, Piece][]>();
    const key = (x: number, z: number) => Math.floor(x / 64) * 100003 + Math.floor(z / 64);
    this.streams.forEach((st, k) => {
      for (let a = 0; a + 1 < st.n; a += PIECE) {
        const b = Math.min(st.n - 1, a + PIECE), m = (a + b) >> 1;
        const p: Piece = { k, a, b, x: st.c[m * 13], z: st.c[m * 13 + 1], r: 0, rails: [], cols: [], decks: [], stairs: [], stones: [], trees: [], verges: [], far: null, loft: null, near: null };
        for (let i = a; i <= b; i++) p.r = Math.max(p.r, Math.hypot(st.c[i * 13] - p.x, st.c[i * 13 + 1] - p.z) + Math.max(st.c[i * 13 + 6], st.c[i * 13 + 7]));
        this.pieces.push(p);
        for (let i = a; i < b; i++) {
          const q = key(st.c[i * 13], st.c[i * 13 + 1]);
          let l = grid.get(q);
          if (!l) grid.set(q, (l = []));
          l.push([st.c[i * 13], st.c[i * 13 + 1], 0, p]);
        }
      }
    });
    const owner = (x: number, z: number, m = 1) => {
      let best: Piece | null = null, d = 1e9;
      for (let i = -m; i <= m; i++)
        for (let j = -m; j <= m; j++)
          for (const e of grid.get(key(x + i * 64, z + j * 64)) ?? []) {
            const q = Math.hypot(e[0] - x, e[1] - z);
            if (q < d) [d, best] = [q, e[3]];
          }
      return best;
    };
    const pieceOf = (k: number, s: number) => {
      const st = this.streams[k];
      let i = 0;
      while (i + 2 < st.n && st.s[i + 1] <= s) i++;
      return this.pieces.find((p) => p.k === k && i >= p.a && i < p.b)!;
    };
    const nt = f[at++];
    for (let i = 0; i < nt; i++, at += 4) pieceOf(f[at], f[at + 1])?.stairs.push({ stream: f[at], s: f[at + 1], side: f[at + 2] & 1, dir: f[at + 3] });
    const no = f[at++];
    for (let i = 0; i < no; i++, at += 2) pieceOf(f[at], f[at + 1])?.stones.push(f[at + 1]);
    at += 1 + f[at] * 3; // (the buildings taken out: the core's)
    // verges: stream, side, start, count, widths (cm) every 3 m; a stretch for each piece
    const nv = f[at++] ?? 0;
    for (let i = 0; i < nv; i++) {
      const [k, side, s0, n] = [f[at], f[at + 1], f[at + 2], f[at + 3]];
      const w = f.slice(at + 4, at + 4 + n).map((v) => v / 100);
      for (let a = 0; a + 1 < n; ) {
        const p = pieceOf(k, s0 + a * 3);
        let b = a + 1;
        while (b + 1 < n && s0 + b * 3 < this.streams[k].s[p.b]) b++;
        p.verges.push({ side, s0: s0 + a * 3, w: w.slice(a, b + 1) });
        a = b;
      }
      at += 4 + n;
    }
    const nm = f[at++] ?? 0;
    for (let i = 0; i < nm; i++, at += 3) {
      const st = this.streams[f[at]];
      st.mouth = Math.min(f[at + 1], f[at + 2]);
      this.mouth.push(...this.pieces.filter((p) => p.k === f[at] && st.s[p.b] > st.mouth! - 30));
    }
    for (const d of decks)
      for (let i = 0; i + 3 < d.pts.length; i += 2) {
        const p = owner((d.pts[i] + d.pts[i + 2]) / 2, (d.pts[i + 1] + d.pts[i + 3]) / 2);
        p?.decks.push({ d, i });
      }
    // parapets, a run of points at a time
    const pr = this.game.stream_parapets();
    for (let i = 0; i < pr.length; ) {
      const style = pr[i], n = pr[i + 1];
      for (let a = 0; a + 1 < n; a += 8) {
        const b = Math.min(n - 1, a + 8), m = (a + b) >> 1;
        const p = owner(pr[i + 2 + m * 2], pr[i + 3 + m * 2]);
        p?.rails.push({ style, p: Array.from(pr.subarray(i + 2 + a * 2, i + 4 + b * 2)) });
      }
      i += 2 + n * 2;
    }
    const tr = this.game.stream_trees();
    // (none in a road's cutting through the valley)
    const roots = new Float32Array((tr.length / 5) * 2);
    for (let i = 0; i < tr.length; i += 5) roots.set([tr[i], tr[i + 1]], (i / 5) * 2);
    const cut = this.game.tunnel_over(roots, 1);
    for (let i = 0; i < tr.length; i += 5) if (!cut[i / 5]) owner(tr[i], tr[i + 1], 3)?.trees.push({ x: tr[i], y: NaN, z: tr[i + 1], h: tr[i + 2], kind: tr[i + 3], r: tr[i + 4] });
    const rp = this.game.rail_piers();
    for (let i = 0; i < rp.length; i += 6) for (const k of rp[i + 4] > 7 ? [-4.5, 4.5] : [0]) this.railCols.push(rp[i] + rp[i + 3] * k, rp[i + 1] - rp[i + 2] * k);
    const cl = this.game.stream_columns();
    for (let i = 0; i < cl.length; i += 7) {
      const c = Array.from(cl.subarray(i, i + 7));
      // (the metro's own shafts go down to the bed: render/railway.ts)
      if (c[6] === 4 && this.isRailCol(c[0], c[1])) continue;
      owner(c[0], c[1])?.cols.push(c);
    }
    this.stats.pieces = this.pieces.length;
  }

  /** The Han stands: the channels that open into it are cut to it (built again if they were there). */
  setRiver(r: RiverShape) {
    this.river = r;
    for (const p of this.mouth)
      if (p.loft && !this.doomed.includes(p)) {
        this.doomed.push(p);
        this.dirty = true;
      }
  }

  /** Each stream's water for the maps: x, z and width at every section. */
  waterLines() {
    return this.streams.map((st) => Array.from({ length: st.n }, (_, i) => [st.c[i * 13], st.c[i * 13 + 1], st.c[i * 13 + 11] * 2]));
  }

  private isRailCol(x: number, z: number) {
    const r = this.railCols;
    for (let i = 0; i < r.length; i += 2) if (Math.abs(r[i] - x) < 0.6 && Math.abs(r[i + 1] - z) < 0.6) return true;
    return false;
  }

  /** A point of a stream's frame, and the opening there. */
  private at(k: number, s: number, d: number, side = d < 0 ? 0 : 1) {
    const st = this.streams[k], c = st.c;
    let i = 0;
    while (i + 2 < st.n && st.s[i + 1] <= s) i++;
    const t = Math.max(0, Math.min(1, (s - st.s[i]) / (st.s[i + 1] - st.s[i] || 1))), a = i * 13, b = a + 13;
    return { x: mix(c[a], c[b], t) + mix(c[a + 2], c[b + 2], t) * d, z: mix(c[a + 1], c[b + 1], t) + mix(c[a + 3], c[b + 3], t) * d, nx: mix(c[a + 2], c[b + 2], t), nz: mix(c[a + 3], c[b + 3], t), o: mix(c[a + 4 + side], c[b + 4 + side], t), w: mix(c[a + 6 + side], c[b + 6 + side], t) };
  }

  // ---------- materials ----------

  private *materials(): Generator<void, void> {
    const solid = (this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, metalness: 0 }));
    solid.envMapIntensity = 0.35;
    const uni = { tStream: { value: null as THREE.Texture | null } };
    solid.userData.uni = uni;
    solid.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, VEG, uni, CUTTINGS);
      s.vertexShader = s.vertexShader
        .replace('#include <common>', `#include <common>\n${LAYER_VERT}`)
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvLay = aLayer;\nvLuv = uv;')
        .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>\n${WORLD_VARYING}`);
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\n${CUTTINGS_LIB}\n${LAYER_FRAG}`)
        .replace(
          '#include <map_fragment>',
          `// (a road's cutting goes on through the bank)
          ${cuttingDiscard('vVegW.xz')}
          vec4 kTx = texture(tStream, vec3(vLuv, vLay));
          int kL = int(vLay + 0.5);
          vec2 kGu = vVegW.xz * vec2(${(1 / TILE[L.GRASS][0]).toFixed(4)}, ${(1 / TILE[L.GRASS][1]).toFixed(4)}), kGx = dFdx(kGu), kGy = dFdy(kGu);
          float kTurf = 0.0;
          if (kL == ${L.STONE}) {
            // the turf over the pitching's upper edge: a ragged line, tufts first in the joints
            float kIn = vLuv.x * ${TILE[L.STONE][0].toFixed(4)};
            float kEdge = 0.15 + 2.1 * kVegN(vVegW.xz * 0.55) * kVegN(vVegW.zx * 0.21 + 7.0) + 0.7 * kVegN(vVegW.xz * 2.7);
            kTurf = 1.0 - smoothstep(-0.12, 0.2, kIn - kEdge + (kTx.a - 0.5) * 0.35);
            kTx = mix(kTx, textureGrad(tStream, vec3(kGu, ${L.GRASS}.0), kGx, kGy), kTurf);
          }
          diffuseColor.rgb *= kTx.rgb;
          // broad patches, so the tiles do not read as tiles
          float kBig = kVegN(vVegW.xz * 0.11 + vVegW.y * 0.23) * 0.6 + kVegN(vVegW.xz * 0.43 + vVegW.y * 0.61) * 0.4;
          diffuseColor.rgb *= 0.82 + 0.36 * kBig;
          if (kL == ${L.GRASS} || kL == ${L.BLOCK} || kL == ${L.STONE}) {
            float gr = kL == ${L.GRASS} ? 1.0 : max(kTurf, smoothstep(0.02, 0.09, kTx.r - kTx.b));
            diffuseColor.rgb = mix(diffuseColor.rgb, kVegGrass(diffuseColor.rgb, vec2(1.0, 0.25)), gr);
          }`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `{
            // relief from the layer's height (fades where a texel is under a pixel by the mips)
            vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition);
            float hh = kTx.a * kRelief[kL];
            vec2 dh = vec2(dFdx(hh), dFdy(hh));
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1);
            vec3 g = sign(det) * (dh.x * r1 + dh.y * r2);
            normal = normalize(abs(det) * normal + g);
          }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = roughness;
          // rain on what lies open, the wet foot of everything by the water
          vec3 kUp = normalize(cross(dFdx(vVegW), dFdy(vVegW)));
          float kFlat = smoothstep(0.55, 0.9, abs(kUp.y));
          float kWet = uWet * (0.35 + 0.65 * kFlat);
          diffuseColor.rgb *= 1.0 - 0.35 * kWet;
          roughnessFactor = mix(roughnessFactor, 0.45, kWet);
          if (kFlat > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, kVegSnow(diffuseColor.rgb, vVegW.xz), kFlat * step(0.2, vColor.r));`,
        )
        .replace('void main() {', 'uniform float uWet;\nvoid main() {');
      s.uniforms.uWet = SURFACE.uWet;
    };
    solid.customProgramCacheKey = () => 'stream-solid';

    yield;
    const ripple = yield* rippleSteps();
    yield;
    this.water = waterMaterial(ripple, this.sky);
    yield;
    this.plants = new THREE.MeshStandardMaterial({ map: yield* plantTexture(), alphaTest: 0.38, side: THREE.DoubleSide, roughness: 0.95 });
    this.plants.envMapIntensity = 0.3;
    vegGround(this.plants, 0.95, 0.2);
    // lit from the sky whichever side is seen (a turned back face would be black in the sun)
    const veg = this.plants.onBeforeCompile;
    this.plants.onBeforeCompile = (s, r) => {
      veg(s, r);
      Object.assign(s.uniforms, CUTTINGS);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${CUTTINGS_LIB}`).replace('#include <map_fragment>', `${cuttingDiscard('vVegW.xz')}\n#include <map_fragment>`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    this.plants.customProgramCacheKey = () => 'stream-plants';
    yield;
    this.rail = new THREE.MeshStandardMaterial({ map: yield* balusterTexture(), alphaTest: 0.4, vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.25 });
    this.rail.envMapIntensity = 0.5;
  }

  // ---------- pieces ----------

  /** The channel itself, its overhangs, bridges, columns and parapets. */
  private *loft(p: Piece): Generator<void, void> {
    const g = this.game, st = this.streams[p.k], B = new Buf(), W = new Sheet();
    const sec = g.stream_sections(p.k, p.a, p.b);
    const ns = p.b - p.a;
    yield;
    // rows across: per side 8 profile points and the walk's two edges set into the terrace
    const N = 10;
    const rows: { s: number; d: Float32Array[]; y: Float32Array[]; x: Float32Array[]; z: Float32Array[]; ao: Float32Array[]; o: number[]; walk: boolean[]; wy: [number, number]; wc: number; c: number[]; sky: number }[] = [];
    for (let i = 0; i <= ns * ROWS; i++) {
      const a = Math.min(ns - 1, Math.floor(i / ROWS)), t = i / ROWS - a, A = a * SEC, Z = A + SEC;
      const v = (q: number) => mix(sec[A + q], sec[Z + q], t);
      const row = { s: mix(st.s[p.a + a], st.s[p.a + a + 1], t), d: [] as Float32Array[], y: [] as Float32Array[], x: [] as Float32Array[], z: [] as Float32Array[], ao: [] as Float32Array[], o: [v(4), v(5)], walk: [] as boolean[], wy: [0, 0] as [number, number], wc: v(8), c: [v(0), v(1), v(2), v(3)], sky: g.stream_void(v(0), v(1)) ? 1 : 0.2 };
      for (let k = 0; k < 2; k++) {
        const q = 9 + k * 18, sg = k ? 1 : -1;
        const d = new Float32Array(N), y = new Float32Array(N), x = new Float32Array(N), z = new Float32Array(N), ao = new Float32Array(N);
        const has = sec[A + q + 16] >= 0 && sec[Z + q + 16] >= 0;
        const D = (j: number) => v(q + j * 2), Y = (j: number) => v(q + j * 2 + 1);
        for (let j = 0; j < 5; j++) [d[j], y[j]] = [D(j), Y(j)];
        const lo = D(4), hi = D(5);
        d[5] = has ? Math.min(hi - 0.02, Math.max(lo + 0.02, v(q + 16))) : lo + (hi - lo) * 0.34;
        d[6] = has ? Math.min(hi - 0.01, Math.max(d[5] + 0.01, v(q + 17))) : lo + (hi - lo) * 0.67;
        for (const j of [5, 6]) y[j] = mix(Y(4), Y(5), (d[j] - lo) / Math.max(1e-3, hi - lo));
        for (let j = 5; j < 8; j++) [d[j + 2], y[j + 2]] = [D(j), Y(j)];
        const xz = new Float32Array(16);
        for (let j = 0; j < N; j++) {
          x[j] = row.c[0] + row.c[2] * d[j] * sg;
          z[j] = row.c[1] + row.c[3] * d[j] * sg;
          if (j < 8) {
            xz[j * 2] = x[j];
            xz[j * 2 + 1] = z[j];
          }
        }
        const h = g.stream_heights(xz, false);
        for (let j = 0; j < 8; j++) if (Number.isFinite(h[j]) && Math.abs(h[j] - y[j]) < 0.6) y[j] = h[j];
        for (let j = 0; j < N; j++) {
          // how open to the sky: dark under the overhanging street and under bridges
          const over = d[j] - row.o[k];
          let f = over > -1.5 && st.form === 0 && D(7) - row.o[k] > 1.5 ? mix(0.95, 0.34, Math.min(1, (over + 1.5) / 9)) : 1;
          if (f > 0.5 && d[j] < row.o[k] - 0.3 && !g.stream_void(x[j], z[j])) f = 0.5;
          ao[j] = f;
        }
        row.d.push(d);
        row.y.push(y);
        row.x.push(x);
        row.z.push(z);
        row.ao.push(ao);
        row.walk.push(has);
        row.wy[k] = Y(1) + (v(8) - Y(0));
      }
      rows.push(row);
      if (i % 2) yield;
    }
    const lay = st.form === 0
      ? [L.BED, L.BED, L.GRASS, L.STONE, L.GRASS, -1, L.GRASS, L.BLOCK, L.WALL]
      : st.form === 3 ? [L.BED, L.BED, L.GRASS, L.ROCK, L.GRASS, -1, L.COPE, L.ASHLAR, L.GRASS]
      : [L.BED, L.STONE, L.GRASS, L.STONE, L.GRASS, -1, L.GRASS, L.BLOCK, st.bank];
    for (let i = 0; i + 1 < rows.length; i++) {
      const a = rows[i], b = rows[i + 1];
      for (let k = 0; k < 2; k++) {
        for (let j = 0; j + 1 < N; j++) {
          const walk = j === 5;
          let layer: number = walk ? (a.walk[k] && b.walk[k] ? st.path : L.GRASS) : lay[j];
          if (st.form === 3) {
            if (j > 6) layer = Math.abs(a.y[k][j + 1] - a.y[k][j]) > 1.4 * (a.d[k][j + 1] - a.d[k][j]) ? L.ASHLAR : L.GRASS;
            else if (a.s < STEPS_TO) layer = j < 2 ? L.BED : j < 5 ? L.TREAD : L.SLABS;
            else if (walk && a.s < SLABS_TO) layer = L.SLABS;
          }
          const A = [a.x[k][j], a.y[k][j], a.z[k][j]], Bq = [b.x[k][j], b.y[k][j], b.z[k][j]], C = [b.x[k][j + 1], b.y[k][j + 1], b.z[k][j + 1]], Dq = [a.x[k][j + 1], a.y[k][j + 1], a.z[k][j + 1]];
          // u across (along the slope), v along; upright walls: u along, v up
          let uv: number[];
          if (layer === L.WALL || layer === L.ASHLAR) uv = [a.s, A[1], b.s, Bq[1], b.s, C[1], a.s, Dq[1]];
          else if (walk && layer !== L.GRASS) {
            const w = TILE[layer][0];
            uv = [0, a.s, 0, b.s, w, b.s, w, a.s];
          } else {
            const la = Math.hypot(a.d[k][j + 1] - a.d[k][j], a.y[k][j + 1] - a.y[k][j]), d0 = a.d[k][j] * (k ? 1 : -1);
            uv = [d0, a.s, d0, b.s, d0 + la, b.s, d0 + la, a.s];
            // (stone pitching: metres below its upper edge, where the turf creeps over it; none on the bed's)
            if (layer === L.STONE) {
              const lb = Math.hypot(b.d[k][j + 1] - b.d[k][j], b.y[k][j + 1] - b.y[k][j]), up = j === 3 ? 0 : 50;
              uv = [up + la, a.s, up + lb, b.s, up, b.s, up, a.s];
            }
          }
          const ao = [a.ao[k][j], b.ao[k][j], b.ao[k][j + 1], a.ao[k][j + 1]];
          if (!k) B.quad([...A, ...Bq, ...C, ...Dq].slice(), uv, layer, 1, ao);
          else B.quad([...Dq, ...C, ...Bq, ...A], [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]], layer, 1, [ao[3], ao[2], ao[1], ao[0]]);
        }
        // the street's slab over the channel: its face along the opening, the underside
        const oa = a.o[k], ob = b.o[k], wa = a.d[k][9], wb = b.d[k][9], sg = k ? 1 : -1;
        const X = (r: typeof a, d: number, y: number) => [r.c[0] + r.c[2] * d * sg, y, r.c[1] + r.c[3] * d * sg];
        if (st.form === 0 && (wa - oa > 0.3 || wb - ob > 0.3)) {
          const face = [...X(a, oa + 0.06, SLAB), ...X(b, ob + 0.06, SLAB), ...X(b, ob + 0.06, 0.06), ...X(a, oa + 0.06, 0.06)], fu = [a.s, SLAB, b.s, SLAB, b.s, 0.06, a.s, 0.06];
          const under = [...X(a, wa, SLAB), ...X(b, wb, SLAB), ...X(b, ob, SLAB), ...X(a, oa, SLAB)], uu = [wa, a.s, wb, b.s, ob, b.s, oa, a.s];
          const rev = (p: number[], n: number) => [3, 2, 1, 0].flatMap((q) => p.slice(q * n, q * n + n));
          if (!k) {
            B.quad(face, fu, L.COPE, 0.9);
            B.quad(under, uu, L.SOFFIT, 1, [0.35, 0.35, 0.7, 0.7]);
          } else {
            B.quad(rev(face, 3), rev(fu, 2), L.COPE, 0.9);
            B.quad(rev(under, 3), rev(uu, 2), L.SOFFIT, 1, [0.7, 0.7, 0.35, 0.35]);
          }
        }
        // water
        const da = a.d[k][2], db = b.d[k][2];
        const w = [...X(a, 0, a.wc), ...X(b, 0, b.wc), ...X(b, db, b.wy[k]), ...X(a, da, a.wy[k])], T = 5;
        const u = [0, a.s / T, 0, b.s / T, (db * sg) / T, b.s / T, (da * sg) / T, a.s / T];
        if (!k) W.quad(w, u, [0, 1, 0]);
        else W.quad([...w.slice(9), ...w.slice(6, 9), ...w.slice(3, 6), ...w.slice(0, 3)], [...u.slice(6), ...u.slice(4, 6), ...u.slice(2, 4), ...u.slice(0, 2)], [0, 1, 0]);
        for (const r of [a, b, b, a]) {
          const e = st.mouth === undefined ? 0 : Math.max(0, Math.min(1, (r.s - st.mouth) / 450 + 1));
          W.col.push(r.sky, r.sky, r.sky * e * e * (3 - 2 * e));
        }
      }
      if (i % 2) yield;
    }
    // bridges
    for (const { d, i } of p.decks) {
      this.deck(B, d, i);
      yield;
    }
    // the ends: a headwall across, where the brook comes out from under the street (none at the Han)
    for (const i of [p.a === 0 ? 0 : -1, p.b === st.n - 1 && st.mouth === undefined ? rows.length - 1 : -1]) {
      if (i < 0) continue;
      const r = rows[i], last = i > 0, head = st.form === 3 ? L.ASHLAR : L.WALL;
      for (let k = 0; k < 2; k++)
        for (let j = 0; j + 1 < N; j++) {
          const A = [r.x[k][j], r.y[k][j] - 0.3, r.z[k][j]], C = [r.x[k][j + 1], r.y[k][j + 1] - 0.3, r.z[k][j + 1]], sg = k ? 1 : -1;
          if (Math.min(A[1], C[1]) > -0.35) continue;
          const f = [...A, ...C, C[0], 0.05, C[2], A[0], 0.05, A[2]], u = [r.d[k][j] * sg, A[1], r.d[k][j + 1] * sg, C[1], r.d[k][j + 1] * sg, 0, r.d[k][j] * sg, 0];
          // (from both sides: which one faces the brook hangs on how the map runs it)
          B.quad(f, u, head, 0.92);
          B.quad([3, 2, 1, 0].flatMap((q) => f.slice(q * 3, q * 3 + 3)), [3, 2, 1, 0].flatMap((q) => u.slice(q * 2, q * 2 + 2)), head, 0.92);
        }
      if (st.form === 3 && !last) this.falls(B, W, r);
      yield;
    }
    // the verges outside the parapets: earth and grass behind a kerb
    for (const v of p.verges) {
      for (let i = 0; i + 1 < v.w.length; i++) {
        const sg = v.side ? 1 : -1, a = this.at(p.k, v.s0 + i * 3, 0, v.side), b = this.at(p.k, v.s0 + i * 3 + 3, 0, v.side);
        const Q = (q: typeof a, d: number, y: number) => [q.x + q.nx * (q.o + d) * sg, y, q.z + q.nz * (q.o + d) * sg];
        const s0 = v.s0 + i * 3, s1 = s0 + 3, wa = 0.33 + v.w[i], wb = 0.33 + v.w[i + 1], KW = 0.12, Y = 0.11;
        const quad = (f: number[], u: number[], l: number, c = 1) => (!v.side ? B.quad([3, 2, 1, 0].flatMap((q) => f.slice(q * 3, q * 3 + 3)), [3, 2, 1, 0].flatMap((q) => u.slice(q * 2, q * 2 + 2)), l, c) : B.quad(f, u, l, c));
        quad([...Q(a, wa - KW, Y - 0.02), ...Q(b, wb - KW, Y - 0.02), ...Q(b, 0.3, Y - 0.02), ...Q(a, 0.3, Y - 0.02)].slice(), [wa, s0, wb, s1, 0.3, s1, 0.3, s0], L.GRASS);
        quad([...Q(a, wa, Y), ...Q(b, wb, Y), ...Q(b, wb - KW, Y), ...Q(a, wa - KW, Y)], [0, s0, 0, s1, KW, s1, KW, s0], L.COPE);
        quad([...Q(a, wa, -0.05), ...Q(b, wb, -0.05), ...Q(b, wb, Y), ...Q(a, wa, Y)], [s0, 0, s1, 0, s1, 0.16, s0, 0.16], L.COPE, 0.9);
      }
      yield;
    }
    // columns
    for (const [x, z, yaw, hx, hz, top, kind] of p.cols) {
      const y = g.stream_heights(new Float32Array([x, z]), false)[0];
      if (!Number.isFinite(y)) continue;
      const t = Math.max(0.3, kind === 4 ? 0.3 : top);
      if (kind === 5) B.box(x, z, yaw, hx, hz, top - 0.3, top, L.COPE, 0.7, true); // (the lid of a station's shaft)
      else if (kind === 0) B.box(x, z, yaw, hx, hz, y - 0.4, SLAB, L.COLUMN, 0.8, false, 0.6);
      else if (kind === 2) B.shaft(x, z, yaw, hx, hz, y - 0.4, DECK, L.COLUMN, 0.95);
      else if (kind === 4) B.box(x, z, yaw, hx, hz, y - 0.4, t, L.COLUMN, 0.85, false, 0.7);
      else B.shaft(x, z, yaw, hx, hz, y - 0.4, DECK - 0.3, L.COLUMN, 0.75);
    }
    yield;
    // parapets: a concrete upstand (the railing on it with the near things)
    for (const r of p.rails) {
      const low = r.style === 0 && st.form > 0;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [x0, z0, x1, z1] = [r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]], l = Math.hypot(x1 - x0, z1 - z0);
        if (l < 0.02) continue;
        B.box((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), 0.17, l / 2 + 0.03, low ? -0.3 : SLAB + 0.02, low ? 0.16 : 0.42, L.COPE, 1);
      }
      yield;
    }
    const river = this.mouth.includes(p) ? this.river : null;
    if (river) {
      yield* B.cut(river);
      yield;
      // the water thins out over the river's own, a hand over it: to the stream's end and its sides
      W.idx = yield* cutTris([[W.pos, 3], [W.nrm, 3], [W.uv, 2], [W.col, 3]], W.idx, () => 1, (x, z, l) => (river.sdf(x, z) < -4 - l ? 1 : 0), 5);
      const end = st.s[st.n - 1], half = st.c[(st.n - 1) * 13 + 11], on = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
      for (let i = 0; i < W.pos.length / 3; i++) {
        const d = river.sdf(W.pos[i * 3], W.pos[i * 3 + 2]), side = Math.abs(W.uv[i * 2]) * 5, s = W.uv[i * 2 + 1] * 5;
        W.pos[i * 3 + 1] += 0.05 * on((d + 4) / 3);
        W.col[i * 3 + 1] = W.col[i * 3] * mix(1, on((end - s) / 110) * on((half - side) / 30), on((d + 1) / 24));
      }
      yield;
    }
    const grp = new THREE.Group();
    const m = new THREE.Mesh(yield* B.build(), this.solid);
    m.castShadow = m.receiveShadow = true;
    yield;
    const w = new THREE.Mesh(yield* W.build(), this.water);
    w.receiveShadow = true;
    w.renderOrder = 1;
    grp.add(m, w);
    if (p.trees.length) {
      if (Number.isNaN(p.trees[0].y)) {
        const h = g.stream_heights(new Float32Array(p.trees.flatMap((t) => [t.x, t.z])), false);
        p.trees.forEach((t, i) => (t.y = Number.isFinite(h[i]) ? h[i] : -6));
      }
      yield;
      p.far = cardWood(p.trees, true);
      if (p.far) grp.add(p.far);
      yield;
    }
    grp.visible = false; // (until the street is open: `update`)
    this.finish(grp);
    p.loft = grp;
    this.stats.built++;
  }

  /** The falls under the square: two sheets of water over granite sills across the head of 청계천. */
  private falls(B: Buf, W: Sheet, r: { c: number[]; wy: [number, number] }) {
    const [cx, cz, nx, nz] = r.c, ux = nz, uz = -nx, w = 3.4, y = (r.wy[0] + r.wy[1]) / 2, mid = y + 1.7, top = -0.55, yaw = Math.atan2(nx, nz);
    const P = (d: number, e: number, h: number) => [cx + nx * d + ux * e, h, cz + nz * d + uz * e];
    const [sx, , sz] = P(0, 0.75, 0), [tx, , tz] = P(0, 0.2, 0);
    B.box(sx, sz, yaw, 0.75, w + 0.5, y - 0.6, mid - 0.05, L.ASHLAR, 0.9);
    B.box(tx, tz, yaw, 0.2, w + 0.2, mid - 0.1, top - 0.05, L.ASHLAR, 0.85);
    const q = (e0: number, h0: number, e1: number, h1: number, n: [number, number, number], v: number) => {
      const l = Math.hypot(e1 - e0, h1 - h0) / 5;
      W.quad([...P(w, e1, h1), ...P(-w, e1, h1), ...P(-w, e0, h0), ...P(w, e0, h0)], [w / 5, v - l, -w / 5, v - l, -w / 5, v, w / 5, v], n);
      for (let i = 0; i < 4; i++) W.col.push(1.9, 1.9, 0);
    };
    q(1.62, y, 1.52, mid, [ux, 0.15, uz], 0);
    q(1.52, mid, 0.44, mid, [0, 1, 0], -0.4);
    q(0.5, mid, 0.42, top, [ux, 0.15, uz], -0.6);
  }

  private finish(g: THREE.Group) {
    g.traverse((o) => {
      o.matrixAutoUpdate = false;
      const m = o as THREE.Mesh;
      if (m.isMesh) this.stats.tris += (m.geometry.index?.count ?? 0) / 3;
    });
    this.group.add(g);
  }

  /** A bridge's slab, edge and beams between two of its points. */
  private deck(B: Buf, d: Deck, i: number) {
    const [x0, z0, x1, z1] = [d.pts[i], d.pts[i + 1], d.pts[i + 2], d.pts[i + 3]];
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l < 0.2) return;
    const ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = uz, nz = -ux, yaw = Math.atan2(ux, uz);
    const foot = d.kind === 1, lay = foot ? L.STEEL : L.COPE, c: number | [number, number, number] = foot ? [0.36, 0.45, 0.4] : 0.82;
    const at = (o: number) => [(x0 + x1) / 2 + nx * o, (z0 + z1) / 2 + nz * o];
    // edge beams (just inside the cut's edge), slab underside, beams under it
    for (const o of [d.l - 0.2, -d.r + 0.2]) {
      const [x, z] = at(o);
      B.box(x, z, yaw, 0.2, l / 2, foot ? -0.75 : DECK, 0.02, lay, c, true, 0.7);
    }
    const P = (o: number, e: number, y: number) => [mix(x0, x1, e) + nx * o, y, mix(z0, z1, e) + nz * o];
    const y = foot ? -0.35 : -0.55;
    B.quad([...P(d.l, 0, y), ...P(-d.r, 0, y), ...P(-d.r, 1, y), ...P(d.l, 1, y)], [0, 0, d.l + d.r, 0, d.l + d.r, l, 0, l], L.SOFFIT, 0.5);
    if (foot) return;
    const n = Math.max(1, Math.round((d.l + d.r) / 2.6));
    for (let k = 1; k < n; k++) {
      const [x, z] = at(d.l - ((d.l + d.r) * k) / n);
      B.box(x, z, yaw, 0.28, l / 2, DECK - 0.25, y, L.SOFFIT, 0.62, true, 0.8);
    }
  }

  /** What is only seen close by: railings, stairs, stepping stones, boulders and plants. */
  private *close(p: Piece): Generator<void, void> {
    const g = this.game, st = this.streams[p.k], B = new Buf(), R = new Sheet(), V = new Sheet();
    for (const r of p.rails) {
      let u = 0;
      const y0 = r.style === 0 && st.form > 0 ? 0.16 : 0.42, steel = st.form === 3 ? DARK : RAIL;
      for (let i = 0; i + 3 < r.p.length; i += 2) {
        const [x0, z0, x1, z1] = [r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3]], l = Math.hypot(x1 - x0, z1 - z0);
        if (l < 0.02) continue;
        const yaw = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
        B.box(mx, mz, yaw, 0.03, l / 2 + 0.01, 1.05, 1.1, L.STEEL, steel, true);
        B.box(mx, mz, yaw, 0.02, l / 2, y0 + 0.06, y0 + 0.1, L.STEEL, steel, true);
        if (!(i % 4)) B.box(x0, z0, yaw, 0.03, 0.03, y0, 1.06, L.STEEL, steel);
        R.quad([x0, y0 + 0.09, z0, x1, y0 + 0.09, z1, x1, 1.05, z1, x0, 1.05, z0], [u, 0, u + l / 1.2, 0, u + l / 1.2, 1, u, 1], [Math.cos(yaw), 0, -Math.sin(yaw)]);
        for (let e = 0; e < 4; e++) R.col.push(steel === DARK ? 0.22 : 1, steel === DARK ? 0.22 : 1, steel === DARK ? 0.23 : 1);
        u += l / 1.2;
      }
      yield;
    }
    for (const q of p.stairs) yield* this.stair(B, q);
    // stepping stones: a row across the water
    for (const s of p.stones) {
      const a = this.at(p.k, s, 0), i = Math.min(st.n - 1, Math.round((s / st.s[st.n - 1]) * (st.n - 1))), wat = st.c[i * 13 + 11] + 1.2;
      const yaw = Math.atan2(a.nx, a.nz);
      for (let d = -wat; d <= wat; d += 0.78) {
        const x = a.x + a.nx * d, z = a.z + a.nz * d;
        const j = Math.sin(d * 57.3 + s) * 0.06;
        const h = g.stream_heights(new Float32Array([x, z, a.x, a.z]), false);
        if (!Number.isFinite(h[0])) continue;
        const top = Math.max(h[0] + 0.1, h[1] + g.stream_wade(a.x, a.z) + 0.16);
        B.box(x + j, z - j, yaw + j, 0.42, 0.29, h[0] - 0.1, top, L.ROCK, 0.95 + j);
      }
      yield;
    }
    // boulders along the water and plants: places by a hash of the ground cell
    const H = (x: number, y: number, s: number) => {
      let h = Math.imul(x + 40000, 374761393) ^ Math.imul(y + 40000, 668265263) ^ Math.imul(s, 1274126177);
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
    };
    const s0 = st.s[p.a], s1 = st.s[p.b];
    const river = this.mouth.includes(p) ? this.river : null;
    const drowned = (x: number, y: number, z: number) => !!river && river.floor(x, z) < y - 0.15;
    const wide = Q.id === 'low' ? 2.4 : Q.id === 'ultra' ? 1.05 : 1.45;
    for (let k = 0; k < 2; k++) {
      const sg = k ? 1 : -1;
      const sec = g.stream_sections(p.k, p.a, p.b);
      const D = (s: number, j: number) => {
        let i = p.a;
        while (i + 2 <= p.b && st.s[i + 1] <= s) i++;
        const t = (s - st.s[i]) / (st.s[i + 1] - st.s[i] || 1), a = (i - p.a) * SEC + 9 + k * 18 + j;
        return mix(sec[a], sec[a + SEC], t);
      };
      const rockN = Math.floor((s1 - s0) / (Q.id === 'low' ? 1.6 : 0.62));
      for (let i = 0; i < rockN; i++) {
        const s = s0 + ((i + H(i, p.a, 3 + k)) * (s1 - s0)) / rockN;
        // (in heaps with gaps between, a few big ones)
        if (st.form === 3 && s < STEPS_TO) continue;
        if (H(Math.floor(s / 6), k, 29) < 0.42 && H(i, p.a, 31 + k) < 0.85) continue;
        const size = 0.1 + H(i, p.a, 5 + k) ** 3 * 0.42, d = D(s, 4) - 0.35 + (H(i, p.a, 7 + k) - 0.5) * 1.5;
        const a = this.at(p.k, s, d * sg), y = g.stream_heights(new Float32Array([a.x, a.z]), false)[0];
        if (Number.isFinite(y) && !drowned(a.x, y, a.z)) this.rock(B, a.x, y + size * 0.25, a.z, size, H(i, p.a, 9 + k));
        if (i % 8 === 7) yield;
      }
      // bands: reed at the water, grasses over the low ground, weeds and shrubs on the terrace's edges
      const nS = Math.floor((s1 - s0) / wide);
      for (let i = 0; i < nS; i++) {
        const sm = s0 + ((i + 0.5) * (s1 - s0)) / nS;
        const d2 = D(sm, 4), d3 = D(sm, 6), d4 = D(sm, 8), d5 = D(sm, 10), d7 = D(sm, 14), wk = [D(sm, 16), D(sm, 17)];
        const half = st.form > 0, town = st.form === 3;
        // (청계천: a hedge on the ledge over the wall, none where a stair takes its place)
        if (town && d7 - d5 > 0.7)
          for (const e of [0.34, 0.72]) {
            const h = H(i, k, 53 + e * 10), a = this.at(p.k, sm + (h - 0.5) * wide, mix(d5, d7, e) * sg), y = g.stream_heights(new Float32Array([a.x, a.z]), false)[0];
            if (Number.isFinite(y) && h < 0.9) this.plant(V, a.x, y - 0.05, a.z, h < 0.62 ? 2 : h < 0.8 ? 1 : 3, h / 0.9, g.stream_void(a.x, a.z), 0.62);
          }
        if (town && sm < STEPS_TO) continue;
        const end = town ? d5 - 0.2 : half ? d7 - 0.6 : d5 + 0.4;
        const o = this.at(p.k, sm, 1, k).o;
        const line: number[] = [];
        const kind: number[] = [];
        for (let d = d2 - 0.1; d < end; d += wide * (d > d4 ? 1.35 : 1)) {
          const h = H(i, Math.round(d * 7), 11 + k), dd = d + (H(i, Math.round(d * 7), 13 + k) - 0.5) * wide;
          if (dd > o + 1.5 && !half) break; // (nothing grows under the street)
          const onWalk = wk[0] >= 0 && dd > wk[0] - 0.45 && dd < wk[1] + 0.45;
          const clump = H(Math.floor(sm / 7), Math.floor(dd / 5), 17 + k);
          let c = -1;
          if (dd < d3 + 0.3) c = clump < 0.16 ? (h < 0.4 ? 3 : -1) : clump < 0.62 ? (h < 0.92 ? 0 : 1) : h < 0.6 ? 1 : 3;
          else if (dd < d4) c = h < 0.4 ? 3 : h < 0.55 ? 1 : -1;
          else if (!onWalk && dd < d5) c = h < 0.2 ? 3 : h < 0.25 ? 2 : -1;
          else if (!onWalk && st.form === 2 && clump < 0.34) c = h < 0.5 ? 0 : h < 0.62 ? 1 : -1; // (reed in the glades)
          else if (!onWalk) c = h < 0.16 ? 3 : h < 0.22 ? 2 : -1;
          if (c < 0) continue;
          const a = this.at(p.k, sm + (H(i, Math.round(d * 7), 19) - 0.5) * wide, dd * sg);
          line.push(a.x, a.z);
          kind.push(c, H(i, Math.round(d * 7), 23));
        }
        if (line.length) {
          const h = g.stream_heights(new Float32Array(line), true);
          for (let j = 0; j < h.length; j++) if (Number.isFinite(h[j]) && !drowned(line[j * 2], h[j], line[j * 2 + 1])) this.plant(V, line[j * 2], h[j], line[j * 2 + 1], kind[j * 2], kind[j * 2 + 1], g.stream_void(line[j * 2], line[j * 2 + 1]));
        }
        if (i % 2) yield;
      }
    }
    // the verges: a clipped hedge, weeds before it
    for (const v of p.verges) {
      const sg = v.side ? 1 : -1;
      for (let i = 0; i < (v.w.length - 1) * 5; i++) {
        const s = v.s0 + (i + 0.5) * 0.6, w = v.w[Math.min(v.w.length - 1, Math.round(i / 5))], j = Math.round(s * 10);
        for (let q = 0; q < (w > 1.3 ? 2 : 1); q++) {
          const h = H(j, p.a + q, 41 + v.side), a = this.at(p.k, s, 0, v.side), d = (a.o + 0.33 + w * (q ? 0.7 : 0.32) + (h - 0.5) * 0.2) * sg;
          if (H(j, p.a, 47 + q) < 0.12) continue;
          this.plant(V, a.x + a.nx * d, 0.1, a.z + a.nz * d, q || w < 0.7 ? 3 : 2, h, true, q || w < 0.7 ? 0.62 : 0.72);
        }
      }
      yield;
    }
    const grp = new THREE.Group();
    if (B.idx.length) {
      const m = new THREE.Mesh(yield* B.build(), this.solid);
      m.castShadow = m.receiveShadow = true;
      grp.add(m);
      yield;
    }
    if (R.idx.length) grp.add(new THREE.Mesh(yield* R.build(), this.rail));
    if (V.idx.length) {
      const m = new THREE.Mesh(yield* V.build(), this.plants);
      m.receiveShadow = true;
      grp.add(m);
    }
    yield;
    // (from close by the willows have trunks and curtains; the poplars stay cards)
    if (p.trees.length && Q.id !== 'low') {
      for (const o of nearWood(p.trees)) grp.add(o);
      const c = cardWood(p.trees, false);
      if (c) grp.add(c);
      yield;
    }
    grp.visible = !!p.loft?.visible;
    if (p.far && Q.id !== 'low') p.far.visible = !grp.visible;
    this.finish(grp);
    p.near = grp;
    this.stats.near++;
  }

  private plant(V: Sheet, x: number, y: number, z: number, c: number, r: number, open: boolean, k0 = 1) {
    if (!open && r > 0.35) return;
    const h = [2.3, 1.75, 1.15, 0.62][c] * (0.62 + 0.62 * ((r * 7.13) % 1)) * k0, w = [1.5, 1.9, 1.5, 1.0][c] * (0.8 + 0.4 * r) * 0.5;
    const a = r * 6.28, e = 0.004;
    for (let k = 0; k < 2; k++) {
      const s = Math.sin(a + k * 1.57) * w, q = Math.cos(a + k * 1.57) * w;
      V.quad([x - s, y - 0.06, z - q, x + s, y - 0.06, z + q, x + s, y + h, z + q, x - s, y + h, z - q], [c / 4 + e, 0, (c + 1) / 4 - e, 0, (c + 1) / 4 - e, 1, c / 4 + e, 1], [0, 1, 0]);
    }
  }

  /** A boulder: a box pulled in at the top, turned and tilted. */
  private rock(B: Buf, x: number, y: number, z: number, r: number, h: number) {
    const a = h * 6.28, n = 6, t = 0.55 + 0.25 * ((h * 5.3) % 1), hh = r * (0.5 + 0.4 * ((h * 3.7) % 1));
    const ring = (f: number, yy: number, j: number) => {
      const o: number[][] = [];
      for (let i = 0; i < n; i++) {
        const q = a + (i / n) * 6.283, k = r * f * (0.78 + 0.44 * ((h * (13.1 + i * 7.7 + j)) % 1));
        o.push([x + Math.cos(q) * k * 1.25, yy + (((h * (5.1 + i * 3.3)) % 1) - 0.5) * 0.2 * hh, z - Math.sin(q) * k]);
      }
      return o;
    };
    const lo = ring(1, y - r * 0.5, 0), hi = ring(t, y + hh, 1), c = 0.6 + 0.5 * ((h * 9.7) % 1);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      B.quad([...lo[i], ...lo[j], ...hi[j], ...hi[i]], [i * 0.3, 0, i * 0.3 + 0.3, 0, i * 0.3 + 0.3, 0.4, i * 0.3, 0.4], L.ROCK, c, [0.7, 0.7, 1, 1]);
    }
    B.quad([...hi[0], ...hi[1], ...hi[2], ...hi[3]], [0, 0, 0.3, 0, 0.3, 0.3, 0, 0.3], L.ROCK, c);
    B.quad([...hi[0], ...hi[3], ...hi[4], ...hi[5]], [0, 0, 0.3, 0, 0.3, 0.3, 0, 0.3], L.ROCK, c);
  }

  /** Stairs: treads and risers on the core's own flight, a stringer wall and a rail. */
  private *stair(B: Buf, q: Stair): Generator<void, void> {
    const g = this.game, st = this.streams[q.stream], sg = q.side ? 1 : -1;
    const T = 0.3;
    const pts: { a: number[]; b: number[]; y: number; g: number }[] = [];
    const probe = new Float32Array(2);
    const H = (x: number, z: number, stairs: boolean) => {
      probe[0] = x;
      probe[1] = z;
      return g.stream_heights(probe, stairs)[0];
    };
    const wall = st.form === 0 || st.form === 3, steel = st.form === 3 ? DARK : RAIL;
    if (wall) {
      let y = 0;
      for (let e = -2.2; e < 26; e += T) {
        const s = q.s + q.dir * (1.1 + e + T / 2), c = this.at(q.stream, s, 0, q.side);
        const P = (inn: number, ds: number) => {
          const v = this.at(q.stream, s + ds * q.dir, 0, q.side), d = (v.o - inn) * sg;
          return [v.x + v.nx * d, v.z + v.nz * d];
        };
        const m = [c.x + c.nx * (c.o - 1.3) * sg, c.z + c.nz * (c.o - 1.3) * sg];
        const h = H(m[0], m[1], true), f = H(m[0], m[1], false);
        if (!Number.isFinite(h)) break;
        if (e > 0.5 && h - f < 0.04) break;
        y = e < 0 ? 0.04 : h;
        pts.push({ a: [...P(0.2, -T / 2), ...P(0.2, T / 2)], b: [...P(2.4, -T / 2), ...P(2.4, T / 2)], y, g: f });
        if (pts.length % 6 === 0) yield;
      }
    } else {
      const c = this.at(q.stream, q.s, 0, q.side);
      const tx = -c.nz, tz = c.nx;
      for (let e = -0.6; e < 26; e += T) {
        const P = (t: number, de: number) => {
          const d = (c.w - e - T / 2 - de) * sg;
          return [c.x + c.nx * d + tx * t * sg, c.z + c.nz * d + tz * t * sg];
        };
        const m = P(0, 0), h = H(m[0], m[1], true);
        const n = P(0, 1.2), h2 = H(n[0], n[1], true);
        const y = Number.isFinite(h) ? h + 0.05 : 0.04;
        pts.push({ a: [...P(1.3, -T / 2), ...P(1.3, T / 2)], b: [...P(-1.3, -T / 2), ...P(-1.3, T / 2)], y, g: y - 0.5 });
        if (e > 1 && Number.isFinite(h) && Number.isFinite(h2) && Math.abs(h - h2) < 0.12) break;
        if (pts.length % 6 === 0) yield;
      }
    }
    // which way round the treads are: seen from above, counter-clockwise
    const area = pts.length ? (pts[0].b[0] - pts[0].a[0]) * (pts[0].a[3] - pts[0].a[1]) - (pts[0].b[1] - pts[0].a[1]) * (pts[0].a[2] - pts[0].a[0]) : 1;
    const flip = area < 0;
    const quad = (p: number[], uv: number[], l: number, c: number, turn: boolean) => {
      if (turn) B.quad([...p.slice(9), ...p.slice(6, 9), ...p.slice(3, 6), ...p.slice(0, 3)], [...uv.slice(6), ...uv.slice(4, 6), ...uv.slice(2, 4), ...uv.slice(0, 2)], l, c);
      else B.quad(p, uv, l, c);
    };
    let was = 0.04;
    for (const t of pts) {
      const [a, b, y] = [t.a, t.b, t.y], w = Math.hypot(b[0] - a[0], b[1] - a[1]);
      quad([a[0], y, a[1], a[2], y, a[3], b[2], y, b[3], b[0], y, b[1]], [0, 0, 0, T, w, T, w, 0], L.TREAD, 1, flip);
      if (Math.abs(was - y) > 0.01) quad([a[0], y, a[1], b[0], y, b[1], b[0], was, b[1], a[0], was, a[1]], [0, 0, w, 0, w, was - y, 0, was - y], L.TREAD, 0.8, flip);
      // stringers
      for (const [e, turn] of [[b, flip], [a, !flip]] as [number[], boolean][]) {
        if (y - t.g > 0.03) quad([e[0], t.g - 0.2, e[1], e[2], t.g - 0.2, e[3], e[2], y, e[3], e[0], y, e[1]], [0, t.g, T, t.g, T, y, 0, y], st.form === 3 ? L.ASHLAR : L.WALL, 0.95, turn);
      }
      was = y;
    }
    yield;
    // rails on the open side (both sides of a flight down a slope)
    for (const e of wall ? [1] : [0, 1]) {
      for (let i = 0; i + 4 < pts.length; i += 4) {
        const [p, n] = [pts[i], pts[i + 4]], a = e ? p.b : p.a, b = e ? n.b : n.a;
        const [x0, z0, x1, z1] = [a[0], a[1], b[0], b[1]], yaw = Math.atan2(x1 - x0, z1 - z0);
        B.box(x0, z0, yaw, 0.025, 0.025, p.y - 0.1, p.y + 0.95, L.STEEL, steel);
        for (const h of [0.93, 0.5]) {
          const w = 0.028, cx = Math.cos(yaw) * w, cz = -Math.sin(yaw) * w;
          const y0 = p.y + h, y1 = n.y + h;
          B.quad([x0 - cx, y0, z0 - cz, x1 - cx, y1, z1 - cz, x1 + cx, y1, z1 + cz, x0 + cx, y0, z0 + cz], [0, 0, 1, 0, 1, 0.05, 0, 0.05], L.STEEL, steel);
          for (const k of [1, -1]) {
            const Q4 = [x0 + cx * k, y0 - 0.05, z0 + cz * k, x1 + cx * k, y1 - 0.05, z1 + cz * k, x1 + cx * k, y1, z1 + cz * k, x0 + cx * k, y0, z0 + cz * k];
            if (k < 0) B.quad(Q4, [0, 0, 1, 0, 1, 0.05, 0, 0.05], L.STEEL, steel);
            else B.quad([...Q4.slice(9), ...Q4.slice(6, 9), ...Q4.slice(3, 6), ...Q4.slice(0, 3)], [0, 0, 1, 0, 1, 0.05, 0, 0.05], L.STEEL, steel);
          }
        }
      }
    }
  }

  // ---------- each frame ----------

  /** The openings of the pieces standing now, drawn into a cut mask of n x n cells of `cell` m. */
  maskInto(d: Uint8Array, x0: number, z0: number, n: number, cell: number) {
    if (!this.on.length) return;
    const t0 = performance.now();
    const m = this.game.stream_mask(x0, z0, n, cell, cell * 2, this.on);
    for (let i = 0; i < m.length; i++) if (m[i] > d[i]) d[i] = m[i];
    this.stats.maskMs = performance.now() - t0;
  }

  /** Any piece standing (else no far window is needed). */
  get active() {
    return this.on.length > 0;
  }

  private drop(g: THREE.Group) {
    this.group.remove(g);
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      this.stats.tris -= (m.geometry.index?.count ?? 0) / 3;
      if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose(); // (the geometry is shared)
      else m.geometry.dispose();
    });
  }

  /** `frame`: ms since the last frame as it was (`dt` is capped by the game): under 10 fps a
   * twentieth of it goes into building. `ms`: this many ms instead. */
  update(dt: number, x: number, z: number, frame = 0, ms = frame > 100 ? Math.min(50, frame / 20) : STEP_MS) {
    if (this.ready) {
      this.water.roughness = 0.09 + 0.2 * SURFACE.uRain.value;
    }
    const t0 = performance.now();
    do {
      if (this.job) {
        if (this.job.next().done) this.job = null;
      } else if (!this.next(x, z)) break;
    } while (performance.now() - t0 < ms && !this.waiting);
    this.waiting = false;
    if (dt > 0) this.stats.stepMax = Math.max(this.stats.stepMax, performance.now() - t0);
    // the street opens (and closes) over what was built (or is to go), a batch at a time
    // (as they come, but the mask not more than every fifth of a second; till then they are not shown:
    // a channel never stands under a closed street)
    if (this.dirty && (t0 - this.since > 200 || !this.job) && (this.batch > 0 || this.doomed.length > 0)) {
      this.since = t0;
      this.dirty = false;
      this.batch = 0;
      const on: number[] = [];
      for (const p of this.pieces) {
        if (!p.loft || this.doomed.includes(p)) continue;
        for (let i = p.a; i < p.b; i++) on.push((p.k << 16) | i);
        p.loft.visible = true;
        if (p.near) p.near.visible = true;
        if (p.far && Q.id !== 'low') p.far.visible = !p.near;
      }
      this.on = Uint32Array.from(on);
      this.redraw?.();
      for (const p of this.doomed) {
        if (p.near) this.drop(p.near);
        if (p.loft) this.drop(p.loft);
        if (p.near) this.stats.near--;
        this.stats.built--;
        p.near = p.loft = p.far = null;
      }
      this.doomed = [];
      if (this.mouth.length) this.onMouth?.(!!this.river && this.mouth.every((p) => p.loft?.visible));
    }
  }
  /** Channels built since the street was last opened, and when that was. */
  private batch = 0;
  private since = -1e9;
  private waiting = false;

  /** Starts the next thing to build (nearest first); false when there is none. */
  private next(x: number, z: number) {
    let best: Piece | null = null, bd = 1e9, near = false;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - x, p.z - z) - p.r;
      if (p.loft && d > DROP) {
        if (!this.doomed.includes(p)) {
          this.doomed.push(p);
          this.dirty = true;
        }
        continue;
      }
      if (p.near && d > FAR) {
        this.drop(p.near);
        p.near = null;
        if (p.far) p.far.visible = true;
        this.stats.near--;
      }
      if (!p.loft && d < BUILD && d < bd) [best, bd, near] = [p, d, false];
      // (the channels first, as far as one looks along them; what grows in them after)
      else if (p.loft && !p.near && d < NEAR && d + LOOK < bd) [best, bd, near] = [p, d + LOOK, true];
    }
    if (!best) return false;
    if (!this.ready) {
      this.job = this.prepare();
      return true;
    }
    this.job = near ? this.close(best) : this.open(best);
    return true;
  }

  private *open(p: Piece): Generator<void, void> {
    yield* this.loft(p);
    this.dirty = true;
    this.batch++;
  }

  /** Materials and textures, the first time a stream is near. */
  private *prepare(): Generator<void, void> {
    yield* this.materials();
    yield;
    this.tex = streamArray(Q.id === 'low' ? 128 : 512);
    for (;;) {
      const r = this.tex.next();
      if (r.done) {
        (this.solid.userData.uni as { tStream: { value: THREE.Texture } }).tStream.value = r.value;
        break;
      }
      this.waiting = r.value; // (without holding the frame)
      yield;
    }
    this.tex = null;
    const wood = this.streams.some((s) => s.form >= 2);
    if (wood) yield* woodKit();
    // programs ready before anything is shown
    if (this.compile) {
      const all: THREE.Object3D[] = [], geo = new Buf();
      geo.quad([0, 0, 0, 1, 0, 0, 1, 0, -1, 0, 0, -1], [0, 0, 1, 0, 1, 1, 0, 1], 0);
      const b = yield* geo.build();
      for (const m of [this.solid, this.water, this.plants, this.rail]) {
        const o = new THREE.Mesh(b, m);
        o.receiveShadow = true;
        o.castShadow = m === this.solid;
        all.push(o);
      }
      const t: WoodTree[] = wood ? [{ x: 0, y: 0, z: 0, h: 1, kind: 0, r: 0 }, { x: 0, y: 0, z: 0, h: 1, kind: 1, r: 0 }] : [];
      for (const o of [...nearWood(t), cardWood(t, false)]) if (o) all.push(o);
      // (one at a time: each is four programs' sources handed to the driver)
      for (const o of all) {
        let done = false;
        void Promise.resolve(this.compile(o)).then(() => (done = true), () => (done = true));
        while (!done) {
          this.waiting = true; // (without holding the frame)
          yield;
        }
      }
    }
    this.ready = true;
  }

  /** Debug and shots: builds all there is to build round a place now. */
  async buildNow(x: number, z: number) {
    for (let i = 0; i < 4000; i++) {
      this.update(0, x, z, 0, 40);
      if (!this.job && !this.dirty && this.ready && !this.next(x, z)) break;
      if (!this.ready) await new Promise((r) => setTimeout(r, 25));
    }
    this.update(0, x, z, 0, 0);
    return { ...this.stats };
  }
}
