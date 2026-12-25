// 애겸타워: the mall-office-hotel tower over the airport and Gyeongui line platforms of
// 홍대입구, between exits 4 and 5 (where it stands, its collision and trees: render/aqsite.ts).
// Built here in code, a slice at a time, when the player comes near (render/landmarks.ts); this
// module is its own chunk, not in the first download.
//
// After the reference photographs (Panoramax 2019 from the south-east, Wikimedia Commons
// 2019-2024 of the exits; looked at only) and OpenStreetMap's outline (ODbL):
//  - a five-floor mall over the whole 110 x 33 m plot, its ground floor set back all round under
//    it on round cream columns: the public walkway at the north-west end (floor in a rail motif)
//    with exit 4 before the doors, an arcade along the forest trail, the mall's and the hotel's
//    doors on the south-east lane, the parking tower's yard on 신촌로2길; the ground floor's glass
//    is clear, the shops behind it are render/aqmall.ts';
//  - its long sides in tall pale panels with a shallow fold, green glass panels, a sunk balcony and
//    square black louvres; a big dark window on the south-east end;
//  - the north-west front after the user's street photo (2026-08, looked at only): grey-white
//    stone, a deep picture frame holding a big yellow LED board over a strip of glazing, the AQ
//    PLAZA letter box above it, a thick canopy slab across the front at the third floor and the
//    tenants' names in two rows under it;
//  - the 94 x 21 m slab set back 8 m from the north-east side, its front nearly flush with the
//    mall's: a plant floor behind louvres, the hotel lobby floor, nine upper floors in light
//    blue-grey banded curtain wall (1.5 m modules, a dark spandrel band each floor); on the front's
//    north-east side a white stone mass with a column of sawtooth bay windows up its side; the
//    rooftop name 애겸 and the round mark at the front's top edge;
//  - at its south-east end the lower pale blue-grey panel mass with the black glass slit;
//  - the 17th floor's glass volume set back for the roof terrace (deck, planting, glass rails),
//    the plant screen and the obstruction lamps above;
//  - band signs AQ& at both ends, the hotel's upright sign on the north-east face;
//  - exits 4 and 5 under curved steel canopies with glass sides and granite name posts.
// Estimated (no source found): the window layout of each face, the mall's glazing, the hotel
// door's place on its side, the spacing of the columns, the night lighting, the roof plant.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { AQ, AQ_LIVE, BOLLARDS, BOLLARD_R, CAR_LIFTS, COLUMNS, GROUND, GROVE, H, LAWN_Y, P, PARK, PARK_BOLLARDS, PLANTERS, POST_X, POST_Z, SCULPTURES, SOFFIT, STANDS, TACTILE, TREE_PIT, WELLS, aqLocal, aqWorld, doorPosts, fitY, ownCanopy, parkExitZones, parkRail, pitTrees } from './aqsite';
import { padGeometry, wallBase } from './terrain';
import * as T from './aqtex';
import { ENT, entranceHalf } from './entrance';
import { glass as glazing } from './weathering';
import { NIGHT_MIX } from './nightlight';
import { dropAfterUpload } from './lean';
import { vegGround } from './seasonveg';
import { Q } from '../settings';

type V2 = [number, number];
type V3 = [number, number, number];

/** Non-indexed triangles with normals and UVs, for one material. */
class Geo {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  extra: THREE.BufferGeometry[] = [];
  tri(a: V3, b: V3, c: V3, ta: V2, tb: V2, tc: V2) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.n.push(nx, ny, nz);
    this.t.push(...ta, ...tb, ...tc);
  }
  /** a, b, c, d counter-clockwise seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, ta: V2, tb: V2, tc: V2, td: V2) {
    this.tri(a, b, c, ta, tb, tc);
    this.tri(a, c, d, ta, tc, td);
  }
  /** A vertical wall from (ax, az) to (bx, bz), facing (-dz, dx); UVs in metres / (su, sv) from vBase. */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, su: number, sv: number, s0 = 0, vBase = y0) {
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-3 || y1 - y0 < 1e-3) return;
    const u0 = s0 / su, u1 = (s0 + len) / su, v0 = (y0 - vBase) / sv, v1 = (y1 - vBase) / sv;
    this.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
  }
  /** Walls round a ring of points (closed), outward; `skip(i)` leaves edge i out. */
  ring(pts: V2[], y0: number, y1: number, su: number, sv: number, vBase = y0, skip?: (i: number) => boolean) {
    pts = outward(pts);
    let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (!skip?.(i)) this.wall(a[0], a[1], b[0], b[1], y0, y1, su, sv, s, vBase);
      s += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
  }
  /** A flat polygon at height y facing up (or down), with holes; UVs in metres / s. */
  cap(pts: V2[], y: number, s: number, down = false, holes: V2[][] = []) {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, down ? v : -v)));
    for (const h of holes) shape.holes.push(new THREE.Path(h.map(([u, v]) => new THREE.Vector2(u, down ? v : -v))));
    const g = new THREE.ShapeGeometry(shape).toNonIndexed();
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
    g.translate(0, y, 0);
    const pos = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / s, pos.getZ(i) / s);
    this.extra.push(g);
  }
  /** An axis-aligned box (all six faces), UVs in metres / s. */
  box(u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, s = 1, bottom = false) {
    this.ring([[u0, v1], [u1, v1], [u1, v0], [u0, v0]], y0, y1, s, s);
    this.cap([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y1, s);
    if (bottom) this.cap([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], y0, s, true);
  }
  /** A box between two points (a beam or a strut), w wide and h tall across it. */
  beam(a: V3, b: V3, w: number, h: number, s = 1) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    if (len < 1e-3) return;
    const g = new THREE.BoxGeometry(w, h, len).toNonIndexed();
    const uv = g.getAttribute('uv') as THREE.BufferAttribute, pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + pos.getX(i)) / s, pos.getY(i) / s);
    g.rotateX(-Math.asin(d.y / len)).rotateY(Math.atan2(d.x, d.z)).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    this.extra.push(g);
  }
  /** An upright cylinder (columns), UV u once round, v in metres / sv. */
  cylinder(u: number, v: number, r: number, y0: number, y1: number, sv: number, seg = 20) {
    const g = new THREE.CylinderGeometry(r, r, y1 - y0, seg, 1, true).toNonIndexed();
    const uv = g.getAttribute('uv') as THREE.BufferAttribute, pos = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) + (y1 - y0) / 2) / sv);
    g.translate(u, (y0 + y1) / 2, v);
    this.extra.push(g);
  }
  geometry(): THREE.BufferGeometry | null {
    const parts: THREE.BufferGeometry[] = [];
    if (this.p.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
      parts.push(g);
    }
    for (const e of this.extra) {
      for (const k of Object.keys(e.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') e.deleteAttribute(k);
      parts.push(e);
    }
    this.p = [];
    this.n = [];
    this.t = [];
    this.extra = [];
    if (!parts.length) return null;
    const g = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
    for (const p of parts) if (p !== g) p.dispose();
    return g;
  }
}

/** The ring ordered so that walls built along it face out (see Geo.wall). */
function outward(pts: V2[]): V2[] {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a > 0 ? [...pts].reverse() : pts;
}

/**
 * The ground floor's shop names over the glass: name, board colour, the piece of `GROUND`, how far
 * along it the middle is and how wide (the shops behind: render/aqmall.ts).
 */
const SHOP_SIGNS: [string, [number, number, number], number, number, number][] = [
  ['올리브올드', [36, 65, 74], 2, 4.6, 5.2],
  ['올리브올드', [36, 65, 74], 3, 5.2, 6.0],
  ['스타덕스', [59, 42, 34], 3, 16.7, 6.0],
  ['이달의 팝업', [150, 74, 60], 3, 31.2, 7.0],
  ['오븐앞수달', [70, 92, 110], 3, 45.4, 6.0],
  ['SQ텔레콤', [176, 86, 46], 5, 5.8, 6.0],
  ['포도창고', [84, 42, 52], 5, 16.6, 5.0],
  ['GG24', [40, 84, 120], 5, 28.4, 6.0],
  ['GG24', [40, 84, 120], 6, 5.2, 6.0],
  ['우산정류장', [62, 88, 84], 13, 3.6, 4.4],
  ['키링정거장', [196, 150, 70], 17, 8.0, 6.0],
  ['기가커피', [58, 52, 48], 17, 22.4, 6.0],
  ['한입도넛', [186, 108, 104], 17, 34.4, 6.0],
];

const idle = () => new Promise<void>((r) => setTimeout(r, 0));

/** The stone masses at the slab's front stand out to these v (north-east, south-west). */
const FRONT_V0 = -10.4, FRONT_V1 = 16.2;
/** The slab's glass mass: an L round the panel mass at the south-east end. */
const GLASS_MASS: V2[] = [[P.s0, P.sv1], [P.panelU, P.sv1], [P.panelU, P.panelV], [P.s1, P.panelV], [P.s1, P.sv0], [P.s0, P.sv0]];
const PANEL_MASS: V2[] = [[P.panelU, P.sv1], [P.s1, P.sv1], [P.s1, P.panelV], [P.panelU, P.panelV]];
const inPanel = (u: number, v: number) => u > P.panelU - 0.01 && u < P.s1 + 0.01 && v > P.panelV - 0.01 && v < P.sv1 + 0.01;
const inGlassCorner = (u: number, v: number) =>
  (Math.abs(u - P.panelU) < 0.01 && v > P.panelV - 0.01 && v < P.sv1 + 0.01) || (Math.abs(v - P.panelV) < 0.01 && u > P.panelU - 0.01 && u < P.s1 + 0.01);
/** Edge i of the outward ring lies against the panel mass. */
function besidePanel(pts: V2[], i: number) {
  const r = outward(pts), a = r[i], b = r[(i + 1) % r.length];
  return inGlassCorner(a[0], a[1]) && inGlassCorner(b[0], b[1]) && inPanel((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
}
/** Edge i of the panel mass' outward ring lies against the glass mass. */
function besideGlass(pts: V2[], i: number) {
  const r = outward(pts), a = r[i], b = r[(i + 1) % r.length];
  return inGlassCorner(a[0], a[1]) && inGlassCorner(b[0], b[1]);
}

export interface AqBuilt {
  /** At the map origin; the building inside it is placed and turned. */
  group: THREE.Group;
  /** Triangles and canvas texture bytes (debug). */
  stats: { tris: number; texBytes: number; nearTris: number; farTris: number };
  /** Night (0..1): lamps, signs, lit rooms. */
  tick(night: number): void;
  dispose(): void;
}

/**
 * Builds the tower. `night`: the landmarks' night uniform (render/landmarks.ts), read by the lit
 * rooms of the curtain wall. `entrances`: Game.entrances() (x, z, yaw, exit number each).
 */
export async function buildAqTower(night: { value: number }, entrances: ArrayLike<number>): Promise<AqBuilt> {
  const tex = new T.TexSet(Q.texSkip >= 2 ? 0.5 : 1);
  const hi = Q.shader >= 2;
  const mats: THREE.Material[] = [];
  const keep = <M extends THREE.Material>(m: M) => (mats.push(m), m);

  // ---------------------------------------------------------------- materials
  const curtainT = tex.make(512, 512, T.curtain);
  await idle();
  /**
   * Curtain wall: reflective blue-grey glass; behind each pane after dark a room lit or not by
   * the hour (nightlight.ts' shares, weighted per use: offices and hotel rooms, the lobby floor,
   * the roof lounge). On 높음 and up each pane leans a hair differently, as real glass does, so
   * the reflection breaks pane by pane.
   */
  const curtainMat = (tint: number, y0: number, floor: number, w: [number, number, number, number], gain: number) => {
    const m = keep(new THREE.MeshStandardMaterial({ map: curtainT, color: tint, roughness: hi ? 0.16 : 0.34, metalness: hi ? 0.45 : 0.18, envMapIntensity: hi ? 1.1 : 1.0 }));
    const u = { uAqNight: night, uAqW: { value: new THREE.Vector4(...w) }, uAqFloor: { value: new THREE.Vector2(y0, floor) }, uAqGain: { value: gain } };
    if (hi) m.defines = { AQ_JITTER: '' };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAqNight = u.uAqNight;
      sh.uniforms.uAqW = u.uAqW;
      sh.uniforms.uAqFloor = u.uAqFloor;
      sh.uniforms.uAqGain = u.uAqGain;
      sh.uniforms.uNightMix = NIGHT_MIX;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAqP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvAqP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAqP;\nuniform float uAqNight;\nuniform float uAqGain;\nuniform vec4 uAqW;\nuniform vec2 uAqFloor;\nuniform vec4 uNightMix;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          #ifdef AQ_JITTER
          {
            vec2 pc = floor(vec2(vMapUv.x * 4.0, vMapUv.y * 2.0));
            float j = fract(sin(dot(pc, vec2(12.9898, 78.233))) * 43758.5453);
            float j2 = fract(j * 91.7);
            normal = normalize(normal + vec3(j - 0.5, j2 - 0.5, 0.0) * 0.06);
          }
          #endif`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          {
            // AQ_PANE: the vision panes of render/aqtex.ts' curtain (4 modules, 2 floors a repeat)
            float fu = fract(vMapUv.x * 4.0), fv = fract(vMapUv.y * 2.0);
            float pane = step(0.04, fu) * step(fu, 0.96) * step(${(T.CURTAIN_SPANDREL + 0.02).toFixed(3)}, fv) * step(fv, 0.975);
            vec3 cell = floor(vec3(vAqP.x / 3.0, (vAqP.y - uAqFloor.x) / uAqFloor.y, vAqP.z / 3.0));
            float h = fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
            float h2 = fract(h * 57.31);
            float share = dot(vec4(uNightMix.xyz, 1.0), uAqW);
            float on = step(h, share);
            float shade = 0.72 + 0.28 * sin(vAqP.y * 2.3 + h2 * 6.283) * sin((vAqP.x - vAqP.z) * 1.7 + h * 6.283);
            totalEmissiveRadiance += mix(vec3(1.0, 0.76, 0.48), vec3(0.96, 0.93, 0.86), h2) * (0.4 + 0.55 * h2) * shade * on * pane * uAqNight * uAqGain;
          }`,
        );
    };
    m.customProgramCacheKey = () => 'kta-aq-curtain';
    return m;
  };
  const M = {
    // offices and hotel rooms (half lit by the office hour, half by the home hour)
    curtain: curtainMat(0xffffff, H.f7, 3.5, [0.5, 0.5, 0, 0], 1),
    // the hotel lobby and the group's shared floor, kept lit
    curtain7: curtainMat(0xf2f6f8, H.f6, 5.5, [0, 0, 0, 0.85], 1.2),
    // the roof lounge: lighter glass, lit while the shops are open
    top: curtainMat(0xe8f0f2, H.f16, 7, [0, 0, 0.85, 0.08], 1.5),
    panel: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.panel), roughness: 0.5, metalness: 0.25, envMapIntensity: 0.8 })),
    stone: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.stone), roughness: 0.62, metalness: 0.02 })),
    // the pale glazing under the LED board
    frit: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.frit), roughness: 0.3, metalness: 0.1, envMapIntensity: 0.7 })),
    slit: keep(new THREE.MeshStandardMaterial({ map: tex.make(64, 256, T.slit), roughness: 0.06, metalness: 0.8, envMapIntensity: 1.3 })),
    podium: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.podium(false)), emissiveMap: tex.make(256, 256, T.podium(true)), emissive: 0xffd9a8, emissiveIntensity: 0, roughness: 0.3, metalness: 0.35, envMapIntensity: 0.9 })),
    shop: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.shop(false)), emissiveMap: tex.make(256, 256, T.shop(true)), emissive: 0xffe2b8, emissiveIntensity: 0.15, roughness: 0.12, metalness: 0.3, envMapIntensity: 1.0 })),
    grille: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.grille), roughness: 0.5, metalness: 0.55 })),
    roof: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.roofPaver), roughness: 0.9 })),
    deck: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.deck), roughness: 0.75 })),
    column: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 512, T.column), roughness: 0.62 })),
    soffit: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.soffit(false)), emissiveMap: tex.make(128, 128, T.soffit(true)), emissive: 0xfff0dc, emissiveIntensity: 0.3, color: 0x55585c, roughness: 0.6, metalness: 0.15, envMapIntensity: 0.35, side: THREE.DoubleSide })),
    paving: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.paving), roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    // (under the building: darker than the open pavement, as the deep entrance reads in the photo)
    rails: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.rails), color: 0x74777c, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })),
    granite: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.granite), roughness: 0.55 })),
    tactile: keep(new THREE.MeshStandardMaterial({ map: tex.make(64, 64, T.tactile(false)), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })),
    tactileDot: keep(new THREE.MeshStandardMaterial({ map: tex.make(64, 64, T.tactile(true)), roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })),
    bollard: keep(new THREE.MeshStandardMaterial({ map: tex.make(64, 64, T.bollardBand), roughness: 0.35, metalness: 0.6 })),
    shrub: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.shrub), roughness: 0.95 })),
    louver: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 128, T.louver), roughness: 0.2, metalness: 0.4, envMapIntensity: 1.0 })),
    brick: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.brick), roughness: 0.85 })),
    // (on the season: straw in winter, snow lying; render/seasonveg.ts)
    lawn: keep(seasonLawn(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.lawn), roughness: 0.96, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))),
    steel: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.steel), roughness: 0.4, metalness: 0.6 })),
    tall: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 512, T.tall), roughness: 0.48, metalness: 0.3, envMapIntensity: 0.8 })),
    green: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.green), roughness: 0.14, metalness: 0.4, envMapIntensity: 1.1 })),
    perf: keep(new THREE.MeshStandardMaterial({ map: tex.make(512, 512, T.perforated(false)), emissiveMap: tex.make(256, 256, T.perforated(true)), emissive: 0xfff0dc, emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide })),
    bronze: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 128, T.bronze), roughness: 0.38, metalness: 0.6 })),
    carDoor: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 320, T.carDoor), roughness: 0.5, metalness: 0.4 })),
    grate: keep(new THREE.MeshStandardMaterial({ map: tex.make(256, 256, T.grate, { repeat: false }), roughness: 0.7, metalness: 0.35 })),
    hazard: keep(new THREE.MeshStandardMaterial({ map: tex.make(32, 128, T.hazard), roughness: 0.6 })),
    tunnel: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 128, T.tunnel), emissiveMap: null, roughness: 0.9 })),
    sculpture: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 128, T.sculpture), roughness: 0.45, metalness: 0.6 })),
    post: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 128, T.postSide), roughness: 0.7 })),
    postFace: keep(new THREE.MeshStandardMaterial({ map: tex.make(64, 256, T.namePost, { repeat: false, full: true }), roughness: 0.7 })),
    lamp: keep(new THREE.MeshStandardMaterial({ map: tex.make(32, 32, T.lamp, { full: true }), emissive: 0xff2a1a, emissiveIntensity: 0.4, roughness: 0.3 })),
    // glass as in the exit canopies (same program: render/weathering.ts, key 'entrance')
    glass: keep(glazing({ key: 'entrance', tint: 0x5d6d69, dirt: 0.55 })),
    // the ground floor's shop glass, clearer; the glass rails round the terraces
    shopGlass: keep(glazing({ key: 'entrance', tint: 0x9fb0ac, dirt: 0.2 })),
    rail: keep(glazing({ key: 'entrance', tint: 0x6a7e7c, dirt: 0.35 })),
  };
  M.rail.side = THREE.DoubleSide;
  M.shopGlass.side = THREE.DoubleSide;
  M.glass.side = THREE.DoubleSide;
  M.tunnel.side = THREE.DoubleSide;
  await idle();
  /** Signs: own canvas each; letters glow at night. */
  const sign = (w: number, h: number, day: T.Draw, lit: T.Draw) =>
    keep(new THREE.MeshStandardMaterial({ map: tex.make(w, h, day, { repeat: false, full: true }), emissiveMap: tex.make(w / 2, h / 2, lit, { repeat: false, full: true }), emissive: 0xffffff, emissiveIntensity: 0.1, roughness: 0.45, metalness: 0.2 }));
  const S: Record<string, THREE.MeshStandardMaterial> = {
    band: sign(1024, 134, T.aqBand(false), T.aqBand(true)),
    hotel: sign(128, 744, T.hotelSign(false), T.hotelSign(true)),
    hotelDoor: sign(512, 64, T.wordStrip('WEEKDAY INN EXPRESS', '위크데이 인 익스프레스 홍대', false, false), T.wordStrip('WEEKDAY INN EXPRESS', '위크데이 인 익스프레스 홍대', false, true)),
    terrace: sign(768, 94, T.wordStrip('MWOSINSA TERRACE', '', true, false), T.wordStrip('MWOSINSA TERRACE', '', true, true)),
    board: sign(192, 366, T.board(false), T.board(true)),
    mark: sign(96, 96, T.mark, T.mark),
    word: sign(256, 64, T.wordStrip('AQ PLAZA', '', true, false), T.wordStrip('AQ PLAZA', '', true, true)),
    balcony: sign(256, 64, T.wordStrip('5F 하늘마당', '', true, false), T.wordStrip('5F 하늘마당', '', true, true)),
    ...Object.fromEntries(SHOP_SIGNS.map(([name, bg], i) => [`shop${i}`, sign(256, 32, T.fascia(name, bg, false), T.fascia(name, bg, true))])),
    address: keep(new THREE.MeshStandardMaterial({ map: tex.make(128, 102, T.address, { repeat: false, full: true }), roughness: 0.4 })),
    parking: sign(128, 180, T.parking, T.parking),
    windows: sign(1024, 512, T.windowSigns(false), T.windowSigns(true)),
    names: sign(384, 256, T.nameCubes(false), T.nameCubes(true)),
    plaza: sign(384, 192, T.aqPlaza(false), T.aqPlaza(true)),
    tenants: sign(2048, 232, T.tenants(false), T.tenants(true)),
    roofName: sign(256, 64, T.roofName(false), T.roofName(true)),
    roofMark: sign(128, 128, T.roofMark(false), T.roofMark(true)),
    billboard: sign(192, 648, T.billboard(false), T.billboard(true)),
    drugstore: sign(512, 48, T.fascia('올리브올드', [36, 65, 74], false), T.fascia('올리브올드', [36, 65, 74], true)),
    cinema: sign(384, 96, T.fascia('CZV', [42, 52, 66], false), T.fascia('CZV', [42, 52, 66], true)),
    cafe: sign(512, 48, T.fascia('스타덕스', [59, 42, 34], false), T.fascia('스타덕스', [59, 42, 34], true)),
    // the LED board: lit by day too (its own tick); one picture for its colour and its light
    led: (() => {
      const t = tex.make(384, 228, T.led, { repeat: false, full: true });
      return keep(new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.45, metalness: 0.2 }));
    })(),
  };
  await idle();

  // ---------------------------------------------------------------- the building, local frame
  const G = Object.fromEntries([...Object.keys(M), ...Object.keys(S).map((k) => 's_' + k)].map((k) => [k, new Geo()])) as Record<string, Geo>;
  /** The same materials for what stands on the land rather than on the level tower (`fitY`). */
  const L = Object.fromEntries(Object.keys(G).map((k) => [k, new Geo()])) as Record<string, Geo>;
  /** Painted shops behind the ground floor's glass, and a dark floor behind the big window, until the mall is built (play/mall.ts). */
  const shut = { ground: new Geo(), upper: new Geo() };
  const { u0, u1, v0, v1 } = P;
  // Outline with the north corner cut on the diagonal, as surveyed.
  const outline: V2[] = [[u0, v1], [u1, v1], [u1, v0], [P.notchU, v0], [-42, P.notchV], [u0, P.notchV]];

  // The ground floor: glass in steel frames between the doors, shop names over the transom, the
  // doors' leaves standing open, the yard's walls; all of it on the land, up to the level soffit.
  {
    const F = SOFFIT;
    GROUND.forEach((w, wi) => {
      const [ua, va, ub, vb, kind] = w, l = Math.hypot(ub - ua, vb - va), du = (ub - ua) / l, dv = (vb - va) / l;
      // (outward: -dv, du)
      const at = (s: number, o = 0): V2 => [ua + du * s - dv * o, va + dv * s + du * o];
      const slab = (g: Geo, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, k = 1) => {
        g.ring([at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)], y0, y1, k, k);
        g.cap([at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)], y1, k);
        if (y0 > 0.5) g.cap([at(s0, o0), at(s1, o0), at(s1, o1), at(s0, o1)], y0, k, true);
      };
      if (kind === 'yard') {
        L.granite.wall(ua, va, ub, vb, 0, 1.2, 1, 1);
        L.panel.wall(ua, va, ub, vb, 1.2, F, 6, 6);
        return;
      }
      if (kind === 'stone') {
        slab(L.granite, 0, l, 0, 3.4, -0.1, 0.1);
        slab(L.bronze, 0, l, 3.4, F, -0.1, 0.1);
        // the plaza's name on the stone, the shops' lit cubes beside it
        const put = (g: Geo, s0: number, s1: number, y0: number, y1: number, o: number) => {
          const p = (s: number, y: number): [number, number, number] => [at(s, o)[0], y, at(s, o)[1]];
          g.quad(p(s0, y0), p(s1, y0), p(s1, y1), p(s0, y1), [0, 0], [1, 0], [1, 1], [0, 1]);
        };
        put(L.s_plaza, l * 0.5 - 2.6, l * 0.5 + 0.8, 1.55, 3.25, 0.108);
        slab(L.steel, l * 0.5 + 1.2, l * 0.5 + 2.9, 1.95, 3.08, 0.1, 0.26);
        put(L.s_names, l * 0.5 + 1.2, l * 0.5 + 2.9, 1.95, 3.08, 0.264);
        return;
      }
      const a = at(0), b = at(l), shade = [at(l, -1.3), at(0, -1.3)];
      shut.ground.wall(shade[1][0], shade[1][1], shade[0][0], shade[0][1], 0, F, 6, 5.3);
      if (kind === 'glass') {
        const n = Math.max(1, Math.round(l / 2.1));
        slab(L.granite, 0, l, 0, 0.22, -0.08, 0.08);
        L.shopGlass.wall(a[0], a[1], b[0], b[1], 0.22, F - 0.15, 1.5, 3);
        for (let k = 0; k <= n; k++) slab(L.steel, (l * k) / n - 0.035, (l * k) / n + 0.035, 0.2, F, -0.08, 0.08);
        slab(L.bronze, 0, l, 3.45, 4.35, -0.06, 0.1, 1);
      } else {
        const p = doorPosts(w), m = l / (p.length - 1);
        slab(L.bronze, -0.25, l + 0.25, 2.65, 4.35, -0.5, 0.55, 1);
        L.shopGlass.wall(a[0], a[1], b[0], b[1], 4.35, F - 0.15, 1.5, 3);
        for (let k = 0; k < p.length; k++) {
          const s = k * m;
          slab(L.bronze, s - 0.05, s + 0.05, 0, 2.65, -0.09, 0.09);
          // the leaf turned open on the post, in and out
          for (const o of [-1, 1]) {
            const q0 = at(s, o * 0.1), q1 = at(s, o * 0.45 * 1.0);
            L.shopGlass.wall(q0[0], q0[1], q1[0], q1[1], 0.1, 2.5, 1, 1);
            slab(L.bronze, s - 0.025, s + 0.025, 0.05, 2.55, o < 0 ? -0.47 : 0.41, o < 0 ? -0.41 : 0.47);
          }
        }
        // the round mark over the doors
        if (wi !== 9) {
          const c = at(l > 6 ? l / 2 : l * 0.22, 0.58), R = 0.62, N = 24;
          for (let k = 0; k < N; k++) {
            const t0 = (k / N) * Math.PI * 2, t1 = ((k + 1) / N) * Math.PI * 2;
            const q = (t: number): V3 => [c[0] + du * Math.cos(t) * R, 3.5 + Math.sin(t) * R, c[1] + dv * Math.cos(t) * R];
            L.s_mark.tri([c[0], 3.5, c[1]], q(t0), q(t1), [0.5, 0.5], [0.5 + Math.cos(t0) / 2, 0.5 + Math.sin(t0) / 2], [0.5 + Math.cos(t1) / 2, 0.5 + Math.sin(t1) / 2]);
          }
        }
        const word = wi === 9 ? L.s_hotelDoor : L.s_word, side = wi === 9 ? [0.2, l - 0.2] : l > 6 ? [l / 2 + 0.9, l - 0.2] : [l * 0.22 + 0.8, l - 0.15];
        const c0 = at(side[0], 0.57), c1 = at(side[1], 0.57), hh = ((side[1] - side[0]) * (wi === 9 ? 64 / 512 : 0.25)) / 2;
        word.quad([c0[0], 3.5 - hh, c0[1]], [c1[0], 3.5 - hh, c1[1]], [c1[0], 3.5 + hh, c1[1]], [c0[0], 3.5 + hh, c0[1]], [0, 0], [1, 0], [1, 1], [0, 1]);
      }
      SHOP_SIGNS.forEach(([, , gi, mid, wide], i) => {
        if (gi !== wi) return;
        const p = at(mid - wide / 2, 0.12), q = at(mid + wide / 2, 0.12), hh = wide / 16;
        L[`s_shop${i}`].quad([p[0], 3.9 - hh, p[1]], [q[0], 3.9 - hh, q[1]], [q[0], 3.9 + hh, q[1]], [p[0], 3.9 + hh, p[1]], [0, 0], [1, 0], [1, 1], [0, 1]);
      });
    });
    // the yard on 신촌로2길: the parking tower's three doors, posts with a chain between them, the
    // pay machine, a loading dock with its shutter in the south-east wall
    for (const u of CAR_LIFTS) {
      L.bronze.box(u - 1.55, u + 1.55, 0, 3.35, -6.12, -5.9, 1);
      L.carDoor.quad([u + 1.3, 0.05, -6.14], [u - 1.3, 0.05, -6.14], [u - 1.3, 3.1, -6.14], [u + 1.3, 3.1, -6.14], [0, 0], [1, 0], [1, 1], [0, 1]);
      L.lamp.box(u + 1.6, u + 1.75, 3.0, 3.15, -6.2, -6.05, 0.3);
    }
    L.s_parking.quad([5.9, 3.6, -6.13], [4.5, 3.6, -6.13], [4.5, 5.6, -6.13], [5.9, 5.6, -6.13], [0, 0], [1, 0], [1, 1], [0, 1]);
    for (const u of [6.6, 14.75, 23.25, 31]) {
      L.hazard.cylinder(u, -8.2, 0.09, 0, 0.95, 0.95, 10);
      L.hazard.cap(Array.from({ length: 10 }, (_, k) => [u + Math.cos(k * 0.628) * 0.09, -8.2 - Math.sin(k * 0.628) * 0.09] as V2), 0.95, 1);
    }
    for (const [a, b] of [[4.2, 6.6], [31, 33.8]]) for (let k = 0; k < 6; k++) {
      const q = (t: number): V3 => [a + (b - a) * t, 0.82 - 0.22 * Math.sin(Math.PI * t), -8.2];
      L.hazard.beam(q(k / 6), q((k + 1) / 6), 0.035, 0.035, 0.3);
    }
    L.steel.box(31.2, 32.2, 0, 1.6, -8.4, -7.6, 1);
    L.s_board.quad([32.1, 0.7, -8.41], [31.3, 0.7, -8.41], [31.3, 1.5, -8.41], [32.1, 1.5, -8.41], [0, 0.5], [1, 0.5], [1, 0.95], [0, 0.95]);
    L.granite.box(32.6, 34, 0, 1.0, -13.6, -9.4, 1); // the dock
    L.grille.quad([33.88, 1.0, -13.4], [33.88, 1.0, -9.6], [33.88, 4.0, -9.6], [33.88, 4.0, -13.4], [0, 0], [1.9, 0], [1.9, 1.5], [0, 1.5]);
    for (const v of [-13.2, -9.8]) L.hazard.box(32.5, 32.62, 0.2, 0.9, v - 0.12, v + 0.12, 1);
  }
  await idle();
  // The mall over it: a band of white panels and a stone cornice round its foot, tall pale panels
  // on the long sides with the shallow fold, the green glass panels towards the south-east, the
  // sunk balcony, the square louvres; on the south-east end the big dark window.
  {
    const front = (i: number) => frontEdge(outline, i);
    const Y0 = H.piloti, YB = 8.0, YC = 8.35, YT = H.podiumTop;
    G.panel.ring(outline, Y0, YB, 3, 3, Y0, front);
    G.stone.box(P.front, u1 + 0.3, YB, YC, v1, v1 + 0.3, 3, true);
    G.stone.box(P.notchU, u1 + 0.3, YB, YC, v0 - 0.3, v0, 3, true);
    G.stone.box(u0, P.front, YB, YC, v1, v1 + 0.3, 3, true);
    G.stone.box(u1, u1 + 0.3, YB, YC, v0, v1, 3, true);
    G.stone.ring(outline, Y0, YT, 6, 6, 0, (i) => !front(i) || outwardIndex(outline, i) === 'nw');
    G.roof.cap(outline, YT, 4);
    const tw = 4.2, th = 9.8;
    // along the forest trail
    const B = { u0: 22, u1: 33, y0: 16.9, y1: 25.6, d: 2.2 };
    G.tall.wall(u0, v1, B.u0, v1, YC, YT, tw, th, 0, YC);
    G.tall.wall(B.u0, v1, B.u1, v1, YC, B.y0, tw, th, B.u0 - u0, YC);
    G.tall.wall(B.u0, v1, B.u1, v1, B.y1, YT, tw, th, B.u0 - u0, YC);
    G.tall.wall(B.u1, v1, 38, v1, YC, YT, tw, th, B.u1 - u0, YC);
    G.green.wall(38, v1, u1, v1, YC, YT, 3, 4.9, 0, YC);
    // the fold: two planes leaning out to 1 m at the top corner
    {
      const a = -22, b = 12, o = 1.0, e = 0.03;
      const uv = (u: number, y: number): V2 => [(u - u0) / tw, (y - YC) / th];
      const A: V3 = [a, YC, v1 + e], C: V3 = [b, YC, v1 + e], D: V3 = [b, YT, v1 + o], E: V3 = [a, YT, v1 + e];
      G.tall.tri(A, C, D, uv(a, YC), uv(b, YC), uv(b, YT));
      G.tall.tri(A, D, E, uv(a, YC), uv(b, YT), uv(a, YT));
      G.tall.tri(C, [b, YT, v1], D, [0, 0], [0, 2], [0.25, 2]);
      G.steel.tri([a, YT, v1 - 0.2], D, [b, YT, v1 - 0.2], [0, 0], [8, 1], [8, 0]);
    }
    // the sunk balcony over two floors: its glass front, sides, floor, name, rail
    {
      const vb = v1 - B.d;
      G.podium.wall(B.u0, vb, B.u1, vb, B.y0, B.y1, 6, 5.3, 0, B.y0);
      G.tall.wall(B.u1, vb, B.u1, v1, B.y0, B.y1, tw, th);
      G.tall.wall(B.u0, v1, B.u0, vb, B.y0, B.y1, tw, th);
      const q: V2[] = [[B.u0, vb], [B.u1, vb], [B.u1, v1], [B.u0, v1]];
      G.perf.cap(q, B.y1, 3, true);
      G.deck.cap(q, B.y0, 2);
      G.deck.box(B.u0, B.u1, B.y0 + 4.6, B.y0 + 4.9, vb, v1 - 0.4, 2, true);
      G.rail.wall(B.u0, v1 - 0.06, B.u1, v1 - 0.06, B.y0, B.y0 + 1.15, 1.5, 1.15);
      G.rail.wall(B.u0, v1 - 0.46, B.u1, v1 - 0.46, B.y0 + 4.9, B.y0 + 6.0, 1.5, 1.15);
      G.steel.beam([B.u0, B.y0 + 1.17, v1 - 0.06], [B.u1, B.y0 + 1.17, v1 - 0.06], 0.06, 0.05);
      G.s_balcony.quad([25.5, 24.0, vb + 0.06], [29.5, 24.0, vb + 0.06], [29.5, 25.0, vb + 0.06], [25.5, 25.0, vb + 0.06], [0, 0], [1, 0], [1, 1], [0, 1]);
    }
    // 신촌로2길's side: the tall panels, ribbon windows in the middle floors, a green panel field
    G.tall.wall(u1, v0, 34, v0, YC, YT, tw, th, 0, YC);
    G.green.wall(34, v0, 4, v0, YC, 13.2, 3, 4.9, 0, YC);
    G.podium.wall(34, v0, 4, v0, 13.2, 23.8, 6, 5.3, 0, 13.2);
    G.tall.wall(34, v0, 4, v0, 23.8, YT, tw, th, 24.3, YC);
    G.tall.wall(4, v0, P.notchU, v0, YC, YT, tw, th, 54.3, YC);
    // the square black louvres near the top
    const sq = (a: V3, b: V3) => {
      G.steel.quad(a, b, [b[0], b[1] + 2.7, b[2]], [a[0], a[1] + 2.7, a[2]], [0, 0], [2, 0], [2, 2], [0, 2]);
      const m = (p: V3, q: V3, t: number, y: number, o: number): V3 => {
        const l = Math.hypot(q[0] - p[0], q[2] - p[2]), nx = -(q[2] - p[2]) / l, nz = (q[0] - p[0]) / l;
        return [p[0] + (q[0] - p[0]) * t + nx * o, p[1] + y, p[2] + (q[2] - p[2]) * t + nz * o];
      };
      G.slit.quad(m(a, b, 0.04, 0.1, 0.03), m(a, b, 0.96, 0.1, 0.03), m(a, b, 0.96, 2.6, 0.03), m(a, b, 0.04, 2.6, 0.03), [0, 0], [1, 0], [1, 1], [0, 1]);
      for (let k = 0; k < 7; k++) G.steel.beam(m(a, b, 0.05, 0.4 + k * 0.33, 0.08), m(a, b, 0.95, 0.4 + k * 0.33, 0.08), 0.1, 0.04);
    };
    for (const u of [-46, -31, 15.5, 41, 50.5]) sq([u, 23.6, v1 + 0.05], [u + 2.7, 23.6, v1 + 0.05]);
    for (const u of [52, 41, -8, -22]) sq([u, 23.6, v0 - 0.05], [u - 2.7, 23.6, v0 - 0.05]);
    sq([u1 + 0.05, 18.6, -10.6], [u1 + 0.05, 18.6, -13.3]);
    // the south-east end: tall panels at the south corner, the window over three floors with the
    // mall's lounges behind it, green panels beside it
    const w0 = 13.6, w1 = 1.4, wy = 21.9;
    G.tall.wall(u1, v1, u1, w0, YC, YT, tw, th, 0, YC);
    G.tall.wall(u1, w0, u1, w1, wy, YT, tw, th, v1 - w0, YC);
    G.green.wall(u1, w1, u1, v0, YC, YT, 3, 4.9, 0, YC);
    G.rail.wall(u1, w0, u1, w1, YC, wy, 1.5, 1.5);
    // the shops' names stuck to that glass: two bays wide, a floor each
    for (const [i, b, y] of [[0, 1, 17.2], [1, 4, 12.6], [2, 0, 9.4], [3, 5, 17.4]]) {
      const bay = (w0 - w1) / 8, a = w0 - b * bay - 0.06, e = a - bay * 2 + 0.12, U = (i % 2) / 2, V = i < 2 ? 0.5 : 0, x = u1 + 0.12;
      G.s_windows.quad([x, y, a], [x, y, e], [x, y + 1.46, e], [x, y + 1.46, a], [U, V], [U + 0.5, V], [U + 0.5, V + 0.5], [U, V + 0.5]);
    }
    shut.upper.wall(u1 - 0.4, w0, u1 - 0.4, w1, YC, wy, 2.5, 7);
    for (let v = w1; v <= w0 + 0.01; v += (w0 - w1) / 8) G.bronze.box(u1 - 0.08, u1 + 0.1, YC, wy, v - 0.05, v + 0.05, 1);
    for (const y of [YC, 11.6, 16.5, 21.4]) G.bronze.box(u1 - 0.1, u1 + 0.12, y - 0.06, y + (y === YC ? 0.14 : 0.5), w1, w0, 1, true);
    // soffits: dark fins over the walkway, white perforated panels over the arcades and the yard
    const hole = ([a, b, c, d]: (typeof WELLS)[number]): V2[] => [[a, c], [b, c], [b, d], [a, d]];
    G.soffit.cap([[u0, P.notchV], [-42, P.notchV], [P.notchU, v0], [P.front, v0], [P.front, v1], [u0, v1]], H.piloti, 3, true, [hole(WELLS[0])]);
    G.perf.cap([[P.front, 12.5], [54, 12.5], [54, v0], [u1, v0], [u1, v1], [P.front, v1]], H.piloti, 3, true, [hole(WELLS[1])]);
    G.perf.cap([[4, v0], [34, v0], [34, -6], [4, -6]], H.piloti, 3, true);
    // (and over the shops, over their own ceiling: no sky through the glass before they are built)
    G.perf.cap([[P.front, 12.5], [54, 12.5], [54, -6], [P.front, -6]], H.piloti, 3, true, [WELLS[2], [11.2, 16.2, -5.2, -3.3] as (typeof WELLS)[number]].map(hole));
    for (const [a, b] of [[P.front, 4], [34, 54]]) G.perf.cap([[a, -6], [b, -6], [b, -14.6], [a, -14.6]], H.piloti, 3, true);
    for (const [a, b] of [[P.front, 4], [34, 54]]) G.perf.cap([[a, v0], [b, v0], [b, -14.6], [a, -14.6]], H.piloti, 3, true);
  }
  await idle();
  // The north-west front (u = u0, facing north-west; v from the cut corner to the south-west side):
  // the tenants' band under the canopy slab, the stone wall above it with the deep frame, the LED
  // board and the glazing in the frame. Proportions read off the street photo (estimated: depths).
  {
    const nv = P.notchV, y0 = H.piloti, yc0 = H.canopy0, yc1 = H.canopy1, yt = H.podiumTop;
    const F = { v0: -2.2, v1: 12.6, y0: 12.6, y1: 26.0, d: 1.8, rim: 0.9, out: 0.55 };
    // tenants' band (its canvas carries the stone and the names)
    G.s_tenants.quad([u0, y0, nv], [u0, y0, v1], [u0, yc0, v1], [u0, yc0, nv], [0, 0], [1, 0], [1, 1], [0, 1]);
    // the canopy slab across the whole front, a little past both corners
    G.stone.box(u0 - 3.0, u0 + 0.05, yc0, yc1, nv - 0.6, v1 + 0.8, 3, true);
    G.steel.box(u0 - 3.04, u0 - 2.98, yc0 + 0.1, yc0 + 0.22, nv - 0.6, v1 + 0.8, 1);
    // the stone wall round the frame's opening
    G.stone.wall(u0, nv, u0, F.v0, yc1, yt, 6, 6, 0, 0);
    G.stone.wall(u0, F.v1, u0, v1, yc1, yt, 6, 6, F.v1 - nv, 0);
    G.stone.wall(u0, F.v0, u0, F.v1, yc1, F.y0, 6, 6, F.v0 - nv, 0);
    G.stone.wall(u0, F.v0, u0, F.v1, F.y1, yt, 6, 6, F.v0 - nv, 0);
    // the frame's raised rim (jambs, head, sill) standing out from the wall
    const r = F.rim, o = F.out;
    G.stone.box(u0 - o, u0, F.y0 - r, F.y1 + r, F.v0 - r, F.v0, 2);
    G.stone.box(u0 - o, u0, F.y0 - r, F.y1 + r, F.v1, F.v1 + r, 2);
    G.stone.box(u0 - o, u0, F.y1, F.y1 + r, F.v0, F.v1, 2, true);
    G.stone.box(u0 - o, u0, F.y0 - r, F.y0, F.v0, F.v1, 2);
    // the recess: sides, head soffit, sill, the back wall; glazing strip low on the back
    const ub = u0 + F.d;
    G.stone.wall(u0, F.v0, ub, F.v0, F.y0, F.y1, 2, 6);
    G.stone.wall(ub, F.v1, u0, F.v1, F.y0, F.y1, 2, 6);
    G.stone.cap([[u0, F.v0], [ub, F.v0], [ub, F.v1], [u0, F.v1]], F.y1, 2, true);
    G.stone.cap([[u0, F.v0], [ub, F.v0], [ub, F.v1], [u0, F.v1]], F.y0, 2);
    G.frit.wall(ub, F.v0, ub, F.v1, F.y0, F.y0 + 5.0, 4.2, 5.0, 0, F.y0);
    G.grille.wall(ub, F.v0, ub, F.v1, F.y0 + 5.0, F.y1, 2, 2);
    // the LED board on its dark steel case, hung in the recess over the glazing
    const L = { u: u0 + 0.85, v0: -1.3, v1: 11.7, y0: 17.9, y1: 25.5 };
    G.steel.box(L.u, L.u + 0.5, L.y0 - 0.22, L.y1 + 0.22, L.v0 - 0.22, L.v1 + 0.22, 1, true);
    G.s_led.quad([L.u - 0.01, L.y0, L.v0], [L.u - 0.01, L.y0, L.v1], [L.u - 0.01, L.y1, L.v1], [L.u - 0.01, L.y1, L.v0], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  await idle();
  // The slab: plant floor louvres, the lobby floor, nine floors of curtain wall; the panel mass
  // at the south-east end; the 17th floor; the roof and its plant.
  {
    const slabGlass = GLASS_MASS;
    const panelMass = PANEL_MASS;
    const slab: V2[] = [[P.s0, P.sv1], [P.s1, P.sv1], [P.s1, P.sv0], [P.s0, P.sv0]];
    // the plant floor is set back 0.6 m behind louvres
    G.grille.ring(slab.map(([u, v]) => [u + (u < 0 ? 0.6 : -0.6), v + (v < 0 ? 0.6 : -0.6)] as V2), H.podiumTop, H.f6, 2, 2);
    // glass mass (an L round the panel mass): the faces it shares with the panel mass are
    // hidden up to that mass' top
    // (its north-west face, the last edge, is drawn with the front below)
    const nw = slabGlass.length - 1;
    const hid = (i: number) => i === nw || besidePanel(slabGlass, i);
    G.curtain7.ring(slabGlass, H.f6, H.f7, 6, 11, H.f6, hid);
    G.curtain.ring(slabGlass, H.f7, H.panelTop, 6, 7, H.f7, hid);
    G.curtain.ring(slabGlass, H.panelTop, H.f16, 6, 7, H.f7, (i) => i === nw);
    // the panel mass, down to the low roof, the black slit up its south-east face near the glass
    G.panel.ring(panelMass, H.podiumTop, H.panelTop, 6, 6, H.podiumTop, (i) => besideGlass(panelMass, i));
    G.panel.cap(panelMass, H.panelTop + 0.0, 6);
    G.roof.cap([[P.panelU + 0.4, P.panelV + 0.4], [P.s1 - 0.4, P.panelV + 0.4], [P.s1 - 0.4, P.sv1 - 0.4], [P.panelU + 0.4, P.sv1 - 0.4]], H.panelTop + 0.02, 4);
    G.slit.wall(P.s1 + 0.04, P.panelV + 4.2, P.s1 + 0.04, P.panelV + 1.7, 38, 64.5, 2.5, 7, 0, 38);
    // the low roof's own band where the slab steps back, and the slab roof (terrace and roof)
    G.roof.cap(slabGlass, H.f16, 4);
    // terrace decking round the 17th floor
    G.deck.cap([[P.s0 + 0.5, P.sv0 + 0.5], [P.t0, P.sv0 + 0.5], [P.t0, P.sv1 - 0.5], [P.s0 + 0.5, P.sv1 - 0.5]], H.f16 + 0.06, 2);
    G.deck.cap([[P.t0, P.sv0 + 0.5], [P.t1, P.sv0 + 0.5], [P.t1, P.tv0], [P.t0, P.tv0]], H.f16 + 0.06, 2);
    // the 17th floor: glass, flush with the slab's south-west face
    const top: V2[] = [[P.t0, P.sv1], [P.t1, P.sv1], [P.t1, P.tv0], [P.t0, P.tv0]];
    G.top.ring(top, H.f16, H.f17, 6, 14, H.f16);
    G.panel.ring(top, H.f17, H.roof + 0.8, 6, 6);
    G.roof.cap(top, H.roof + 0.4, 4);
    // plant screen and the obstruction lamps at its corners
    const scr: V2[] = [[-12, 10], [22, 10], [22, 0], [-12, 0]];
    G.grille.ring(scr, H.roof + 0.4, H.top, 2, 2);
    G.grille.cap(scr, H.top, 2);
    for (const [u, v] of scr) G.lamp.box(u - 0.2, u + 0.2, H.top, H.top + 0.35, v - 0.2, v + 0.2, 0.4);
    for (const [u, v] of top) G.lamp.box(u - 0.15, u + 0.15, H.roof + 0.8, H.roof + 1.1, v - 0.15, v + 0.15, 0.3);
    // a few roof units outside the screen
    for (const u of [-28, -20, 28]) G.grille.box(u - 1.6, u + 1.6, H.roof + 0.4, H.roof + 2.2, 3, 7, 2);
    // planters on the terrace (low granite boxes of shrubs)
    for (const [ua, ub, va, vb] of [[-44, -37, P.sv1 - 2.4, P.sv1 - 0.9], [-44, -37, P.sv0 + 0.9, P.sv0 + 2.2], [-20, 30, P.sv0 + 0.9, P.sv0 + 1.9]]) {
      G.granite.ring([[ua, vb], [ub, vb], [ub, va], [ua, va]], H.f16, H.f16 + 0.6, 1, 1);
      G.shrub.cap([[ua, va], [ub, va], [ub, vb], [ua, vb]], H.f16 + 0.55, 2);
      G.shrub.ring([[ua + 0.1, vb - 0.1], [ub - 0.1, vb - 0.1], [ub - 0.1, va + 0.1], [ua + 0.1, va + 0.1]], H.f16 + 0.6, H.f16 + 0.95, 2, 2);
    }
    // glass rails: round the slab roof (but where the 17th floor rises flush), round the
    // panel mass' roof, round the low roof's edge
    const rail = (a: V2, b: V2, y: number) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const nx = (-dz / l) * 0.02, nz = (dx / l) * 0.02;
      G.rail.wall(a[0] - nx, a[1] - nz, b[0] - nx, b[1] - nz, y, y + 1.15, 1.5, 1.15);
      G.steel.beam([a[0], y + 1.17, a[1]], [b[0], y + 1.17, b[1]], 0.06, 0.05, 1);
    };
    rail([P.s0, P.sv0], [P.s0, P.sv1], H.f16);
    rail([P.s1, P.sv0], [P.s0, P.sv0], H.f16);
    rail([P.s1, P.panelV], [P.s1, P.sv0], H.f16);
    rail([P.panelU, P.panelV], [P.s1, P.panelV], H.f16);
    rail([P.s0, P.sv1], [P.t0, P.sv1], H.f16);
    rail([P.t1, P.sv1], [P.panelU, P.sv1], H.f16);
    rail([P.panelU, P.sv1], [P.panelU, P.panelV], H.f16);
    rail([P.panelU, P.sv1], [P.s1, P.sv1], H.panelTop);
    rail([P.s1, P.sv1], [P.s1, P.panelV], H.panelTop);
    const lowEdge = outward(outline);
    // (none along the stone front: its parapet is the stone itself)
    for (let i = 0; i < lowEdge.length; i++) if (!frontEdge(outline, i)) rail(lowEdge[i], lowEdge[(i + 1) % lowEdge.length], H.podiumTop);
    // the low roof's garden along the north-east side: planter strip with a deck path inside it
    G.granite.ring([[-32, -9.4], [44, -9.4], [44, -15.2], [-32, -15.2]], H.podiumTop, H.podiumTop + 0.55, 1, 1);
    G.shrub.cap([[-32, -15.2], [44, -15.2], [44, -9.4], [-32, -9.4]], H.podiumTop + 0.5, 2);
    G.deck.cap([[-32, -9.3], [44, -9.3], [44, P.sv0 + 0.1], [-32, P.sv0 + 0.1]], H.podiumTop + 0.05, 2);
    // AQ& band sign high on the mall's south-east end, on a steel frame (the north-west front
    // has its LED board and letter box instead)
    const by0 = 22.8, by1 = 25.4, bv0 = -7.5, bv1 = 12.5;
    G.steel.box(u1, u1 + 0.12, by0 - 0.2, by1 + 0.2, bv0 - 0.2, bv1 + 0.2, 1);
    G.s_band.quad([u1 + 0.13, by0, bv1], [u1 + 0.13, by0, bv0], [u1 + 0.13, by1, bv0], [u1 + 0.13, by1, bv1], [0, 0], [1, 0], [1, 1], [0, 1]);
    // The front of the slab (the street photo of 2026-08, read left to right): a stone pier a
    // sixth of the width, then ribbon glazing all the way to a thin stone edge on the right, ten
    // bands of it over the AQ PLAZA letter box; stone at the plant floor below and a stone band
    // at the top. The pier is the front of the stone mass on the north-east side, whose side
    // steps out in sawtooth bays floor by floor. The rooftop name and the round mark.
    {
      // (the front reads nearly as wide as the mall's in the photo: it stands out past the
      // slab's 21 m on both sides)
      const s0 = P.s0, uf = s0 - 0.2, top = H.f16 + 1.2, wv = -6.4, sw = FRONT_V1 - 0.8;
      G.stone.box(uf, s0 + 0.7, H.podiumTop, H.f6, wv, FRONT_V1, 6);
      // the glazing, one plane from the pier to the edge strip
      G.curtain7.wall(uf, wv, uf, sw, H.f6, H.f7, 6, 11, 0, H.f6);
      G.curtain.wall(uf, wv, uf, sw, H.f7, H.f16 - 0.6, 6, 7, 0, H.f7);
      // the return on the south-west side where the front stands out past the slab: glass like
      // the front, a stone strip at the corner and at the back
      const pier: V2[] = [[uf, FRONT_V1], [s0 + 6, FRONT_V1], [s0 + 6, P.sv1], [uf, P.sv1]];
      G.stone.ring(pier, H.podiumTop, H.f6, 6, 6, H.podiumTop, (i) => i >= 2);
      G.curtain7.wall(s0 + 0.6, FRONT_V1, s0 + 5.4, FRONT_V1, H.f6, H.f7, 6, 11, 0, H.f6);
      G.curtain.wall(s0 + 0.6, FRONT_V1, s0 + 5.4, FRONT_V1, H.f7, H.f16 - 0.6, 6, 7, 0, H.f7);
      G.stone.wall(uf, FRONT_V1, s0 + 0.6, FRONT_V1, H.f6, top, 6, 6, 0, H.f6);
      G.stone.wall(s0 + 5.4, FRONT_V1, s0 + 6, FRONT_V1, H.f6, top, 6, 6, 0, H.f6);
      G.stone.wall(s0 + 0.6, FRONT_V1, s0 + 5.4, FRONT_V1, H.f16 - 0.6, top, 6, 6, 0, H.f6);
      G.stone.wall(s0 + 6, FRONT_V1, s0 + 6, P.sv1, H.f6, top, 6, 6, 0, H.f6);
      G.stone.wall(uf, sw, uf, FRONT_V1, H.f6, top, 6, 6, 0, H.f6);
      G.stone.cap(pier, top, 6);
      // (the parapet's inner faces over the slab roof)
      G.stone.wall(s0 + 6, P.sv1, s0 + 0.6, P.sv1, H.f16, top, 6, 6);
      G.stone.box(uf, s0 + 0.6, H.f16 - 0.6, top, wv, sw, 6);
      const mass: V2[] = [[uf, wv], [s0 + 14, wv], [s0 + 14, FRONT_V0], [uf, FRONT_V0]];
      G.stone.ring(mass, H.podiumTop, top, 6, 6, H.podiumTop);
      G.stone.cap(mass, top, 6);
      // the letter box: stone, its face the sign
      G.stone.box(s0 - 1.0, s0 - 0.2, H.podiumTop, 31.6, 1.4, 9.0, 2);
      G.s_plaza.quad([s0 - 1.02, 27.9, 1.6], [s0 - 1.02, 27.9, 8.8], [s0 - 1.02, 31.4, 8.8], [s0 - 1.02, 31.4, 1.6], [0, 0], [1, 0], [1, 1], [0, 1]);
      // sawtooth bays on the mass' north-east side: a dark window facing the front, the slanted
      // stone face back to the wall, two per floor
      // (white boxes stepping out, their glass on the slanted face away from the front)
      const w = FRONT_V0, out = 1.3;
      for (let y = H.f6 + 0.5; y + 3.0 < top; y += 3.5) {
        for (const ua of [s0 + 1.6, s0 + 7.6]) {
          const ub = ua + 3.4, ya = y, yb = y + 2.6;
          G.stone.wall(ua, w - out, ua, w, ya, yb, 2, 6, 0, ya);
          G.curtain7.wall(ub, w, ua, w - out, ya, yb, 6, 7, 0, ya - 0.9);
          G.stone.cap([[ua, w], [ua, w - out], [ub, w]], yb, 2);
          G.stone.cap([[ua, w], [ua, w - out], [ub, w]], ya, 2, true);
        }
      }
      // rooftop name on a steel frame, and the round mark to its left (seen from the front)
      const ur = s0 + 0.3, yr = top;
      for (const v of [2.6, 5.6, 8.6]) G.steel.beam([ur + 0.2, yr, v], [ur + 0.2, yr + 2.2, v], 0.12, 0.12, 1);
      G.steel.box(ur + 0.1, ur + 0.3, yr + 0.15, yr + 2.25, 2.3, 8.9, 1);
      G.s_roofName.quad([ur, yr + 0.3, 2.4], [ur, yr + 0.3, 8.8], [ur, yr + 2.1, 8.8], [ur, yr + 2.1, 2.4], [0, 0], [1, 0], [1, 1], [0, 1]);
      const mc: V3 = [ur - 0.05, yr + 1.5, 0.6], mr = 1.35, n = 24;
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
        const P0: V3 = [mc[0], mc[1] + Math.sin(a0) * mr, mc[2] + Math.cos(a0) * mr], P1: V3 = [mc[0], mc[1] + Math.sin(a1) * mr, mc[2] + Math.cos(a1) * mr];
        G.s_roofMark.tri(mc, P0, P1, [0.5, 0.5], [0.5 + Math.cos(a0) / 2, 0.5 + Math.sin(a0) / 2], [0.5 + Math.cos(a1) / 2, 0.5 + Math.sin(a1) / 2]);
        G.steel.quad(P0, [mc[0] + 0.25, P0[1], P0[2]], [mc[0] + 0.25, P1[1], P1[2]], P1, [0, 0], [1, 0], [1, 1], [0, 1]);
      }
      G.steel.beam([ur + 0.2, yr, 0.6], [ur + 0.2, yr + 0.3, 0.6], 0.16, 0.16, 1);
    }
    // the roof terrace's board on the 17th floor's north-west face
    G.s_terrace.quad([P.t0 - 0.08, 72.0, -1], [P.t0 - 0.08, 72.0, 8], [P.t0 - 0.08, 73.1, 8], [P.t0 - 0.08, 73.1, -1], [0, 0], [1, 0], [1, 1], [0, 1]);
  }
  await idle();

  // ---------------------------------------------------------------- the walkway under the north-west end
  {
    for (const [u, v, r] of COLUMNS) {
      L.column.cylinder(u, v, r, 0, SOFFIT, 5.4, hi ? 28 : 16);
      L.granite.cylinder(u, v, r + 0.04, 0, 0.12, 1, hi ? 28 : 16);
    }
    // the directory boards on the pavement
    for (const [u, v, hu, hv, h] of STANDS) {
      L.bronze.box(u - hu, u + hu, 0, h, v - hv, v + hv, 1);
      if (hu < hv) L.s_board.quad([u - hu - 0.01, 0.1, v - hv + 0.05], [u - hu - 0.01, 0.1, v + hv - 0.05], [u - hu - 0.01, h - 0.05, v + hv - 0.05], [u - hu - 0.01, h - 0.05, v - hv + 0.05], [0, 0], [1, 0], [1, 1], [0, 1]);
      else for (const q of [-1, 1]) L.s_board.quad([u - q * (hu - 0.05), 0.1, v + q * (hv + 0.01)], [u + q * (hu - 0.05), 0.1, v + q * (hv + 0.01)], [u + q * (hu - 0.05), h - 0.05, v + q * (hv + 0.01)], [u - q * (hu - 0.05), h - 0.05, v + q * (hv + 0.01)], [0, 0], [1, 0], [1, 1], [0, 1]);
    }
    // the address number on the column by exit 4
    {
      const [u, v] = COLUMNS[1];
      const a = Math.atan2(-1, -0.3), cx = u + Math.cos(a) * (COLUMNS[1][2] + 0.02), cz = v + Math.sin(a) * (COLUMNS[1][2] + 0.02);
      const tx = -Math.sin(a) * 0.25, tz = Math.cos(a) * 0.25;
      L.s_address.quad([cx + tx, 2.0, cz + tz], [cx - tx, 2.0, cz - tz], [cx - tx, 2.4, cz - tz], [cx + tx, 2.4, cz + tz], [0, 0], [1, 0], [1, 1], [0, 1]);
    }
    // the paving's trees: a grating over each pit, a stone rim
    // (over the paving's own bends on the land, as the guide lines are)
    for (const [u, v] of pitTrees()) {
      const q = TREE_PIT, e = q + 0.09;
      L.grate.quad([u - q, 0.062, v + q], [u + q, 0.062, v + q], [u + q, 0.062, v - q], [u - q, 0.062, v - q], [0, 0], [1, 0], [1, 1], [0, 1]);
      for (const [a, b, c, d] of [[-e, e, -e, -q], [-e, e, q, e], [-e, -q, -q, q], [q, e, -q, q]]) L.granite.box(u + a, u + b, 0, 0.075, v + c, v + d, 1);
    }
    // planters with benches along their walkway sides, and the sculptures
    for (const [u, v, hu, hv] of PLANTERS) {
      L.granite.ring([[u - hu, v + hv], [u + hu, v + hv], [u + hu, v - hv], [u - hu, v - hv]], 0, 0.75, 1, 1);
      L.shrub.cap([[u - hu, v - hv], [u + hu, v - hv], [u + hu, v + hv], [u - hu, v + hv]], 0.7, 2);
      L.shrub.ring([[u - hu + 0.1, v + hv - 0.1], [u + hu - 0.1, v + hv - 0.1], [u + hu - 0.1, v - hv + 0.1], [u - hu + 0.1, v - hv + 0.1]], 0.75, 1.15, 2, 2);
      // timber seat on the planter's long side
      L.deck.box(u - hu + 0.1, u + hu - 0.1, 0.44, 0.5, v - hv - 0.45, v - hv, 2, true);
    }
    for (const [i, [u, v]] of SCULPTURES.entries()) {
      // an abstract steel figure: a leaning ring on a plinth (the mall's mascot-like pieces)
      L.granite.box(u - 0.8, u + 0.8, 0, 0.4, v - 0.8, v + 0.8, 1);
      const n = 18, R = 1.25, cy = 1.85, lean = i ? 0.4 : -0.3;
      for (let k = 0; k < n; k++) {
        const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
        const p = (a: number): V3 => [u + Math.cos(a) * R * Math.cos(lean), cy + Math.sin(a) * R, v + Math.cos(a) * R * Math.sin(lean)];
        L.sculpture.beam(p(a0), p(a1), 0.28, 0.28, 0.5);
      }
      L.sculpture.beam([u, 0.4, v], [u, cy - R + 0.1, v], 0.24, 0.24, 0.5);
    }
  }
  await idle();

  // the hotel's upright sign on the slab's north-east face, 7th floor and up
  G.s_hotel.quad([5.2, H.f6 + 1.5, P.sv0 - 0.12], [2.8, H.f6 + 1.5, P.sv0 - 0.12], [2.8, H.f6 + 15.5, P.sv0 - 0.12], [5.2, H.f6 + 15.5, P.sv0 - 0.12], [0, 0], [1, 0], [1, 1], [0, 1]);
  G.steel.box(2.7, 5.3, H.f6 + 1.4, H.f6 + 15.6, P.sv0 - 0.1, P.sv0, 1);

  // ---------------------------------------------------------------- ground: pavement round it, the walkway's rail floor
  // Holes where the two exits' stairs open (render/entrance.ts frame: x across, z down the stair).
  const ents: { x: number; z: number; yaw: number; no: number }[] = [];
  for (let i = 0; i + 3 < entrances.length; i += 4) if (ownCanopy(entrances[i], entrances[i + 1], entrances[i + 3])) ents.push({ x: entrances[i], z: entrances[i + 1], yaw: entrances[i + 2], no: entrances[i + 3] });
  const entLocal = (en: (typeof ents)[number], lx: number, lz: number): V2 => {
    const sn = Math.sin(en.yaw), cs = Math.cos(en.yaw);
    return aqLocal(en.x + cs * lx + sn * lz, en.z - sn * lx + cs * lz);
  };
  const holes = ents.map((en) => {
    const X = entranceHalf(en.x, en.z) + ENT.WALL, Z0 = -ENT.OPEN / 2, Z1 = ENT.OPEN / 2 + ENT.WALL;
    return [entLocal(en, -X, Z0), entLocal(en, X, Z0), entLocal(en, X, Z1), entLocal(en, -X, Z1)];
  });
  const inPoly = (p: V2, poly: V2[]) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  };
  {
    // pavement: out to the kerbs of 신촌로2길, the forest trail's lane, 양화로's footway and the
    // south-east lane (measured off the map's road lines), clear of the neighbours' walls
    const pave: V2[] = [[-68, -14], [-40, -14], [-38, -17.6], [-27, -17.6], [-25, -19.5], [61, -19.5], [61, 19.3], [-68, 19.3]];
    const walk: V2[] = [[u0, P.notchV], [-42, P.notchV], [P.notchU, v0], [P.front, v0], [P.front, v1], [u0, v1]];
    const inside = (h: V2[]) => h.every((p) => inPoly(p, pave));
    // a stair reaching past the pavement's edge (exit 5 by the kerb): its hole stops at the edge
    const keepIn = (h: V2[]) => h.map(([u, v]) => [Math.min(60.95, Math.max(-67.95, u)), Math.min(19.25, Math.max(-19.45, v))] as V2);
    L.paving.cap(pave, 0.03, 4.8, false, holes.map(keepIn).filter(inside));
    // the walkway floor: the exit stair's hole cut where it reaches in
    const walkHoles = holes.filter((h) => h.some((p) => inPoly(p, walk)));
    if (walkHoles.length) {
      // the stair crosses the walkway's north-west edge: take the walkway's edge round it
      const clip = (h: V2[]) => h.map(([u, v]) => [Math.max(u, u0 + 0.05), v] as V2);
      L.rails.cap(walk, 0.045, 9.6, false, walkHoles.map(clip));
    } else L.rails.cap(walk, 0.045, 9.6);
    // tactile guide lines (0.3 m blocks, bars along the walk) with stop blocks at ends and turns
    const TW = 0.3, TY = 0.06;
    const strip = (a: V2, b: V2) => {
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
      const nx = (-dz / l) * (TW / 2), nz = (dx / l) * (TW / 2);
      L.tactile.quad([a[0] + nx, TY, a[1] + nz], [b[0] + nx, TY, b[1] + nz], [b[0] - nx, TY, b[1] - nz], [a[0] - nx, TY, a[1] - nz], [0, 0], [l / TW, 0], [l / TW, 1], [0, 1]);
    };
    const stop = ([u, v]: V2) => L.tactileDot.cap([[u - TW, v - TW], [u + TW, v - TW], [u + TW, v + TW], [u - TW, v + TW]], TY + 0.002, TW);
    for (const line of TACTILE) {
      for (let i = 0; i + 1 < line.length; i++) {
        const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        // stop short of the stop blocks at either end
        const ta = TW / l, tb = 1 - TW / l;
        strip([a[0] + (b[0] - a[0]) * ta, a[1] + (b[1] - a[1]) * ta], [a[0] + (b[0] - a[0]) * tb, a[1] + (b[1] - a[1]) * tb]);
      }
      for (const p of line) stop(p);
    }
    // stone bollards with a steel band
    for (const [u, v] of [...BOLLARDS, ...PARK_BOLLARDS]) {
      L.granite.cylinder(u, v, BOLLARD_R, 0, 0.62, 1, 10);
      L.bollard.cylinder(u, v, BOLLARD_R + 0.005, 0.62, 0.78, 0.16, 10);
      L.granite.cylinder(u, v, BOLLARD_R, 0.78, 0.85, 1, 10);
      const oct: V2[] = Array.from({ length: 10 }, (_, k) => [u + Math.cos((k / 10) * Math.PI * 2) * BOLLARD_R, v - Math.sin((k / 10) * Math.PI * 2) * BOLLARD_R] as V2);
      L.granite.cap(oct, 0.85, 0.5);
    }
  }
  await idle();

  // ---------------------------------------------------------------- 경의선숲길공원 across 양화로
  // The paved walk over the park's first 60 m, the lawn raised in a granite kerb under the pines
  // (render/aqsite.ts plants them), a low steel rail round it; exit 3's stair is left open.
  {
    const zones = parkExitZones(entrances);
    const cut = (poly: V2[]) => zones.reduce<V2[][]>((acc, z) => acc.flatMap((p) => minusQuad(p, z)), [poly]).filter((p) => p.length >= 3 && Math.abs(area(p)) > 0.05);
    for (const p of cut(PARK)) L.paving.cap(p, 0.05, 4.8);
    for (const p of cut(GROVE)) {
      L.granite.ring(p, 0.03, LAWN_Y, 1, 1);
      L.lawn.cap(p, LAWN_Y, 4);
    }
    for (const [a, b] of parkRail(entrances)) {
      L.steel.beam([a[0], 0.62, a[1]], [b[0], 0.62, b[1]], 0.05, 0.05, 1);
      L.steel.beam([a[0], 0.32, a[1]], [b[0], 0.32, b[1]], 0.035, 0.035, 1);
      for (const q of [a, b]) L.steel.box(q[0] - 0.04, q[0] + 0.04, LAWN_Y - 0.05, 0.66, q[1] - 0.04, q[1] + 0.04, 1);
    }
  }
  await idle();

  const beside = new Map<string, Geo>();
  // ---------------------------------------------------------------- the neighbours' details
  // What the facade table (data/seoul.facades.json) cannot say, after the street photos: the
  // officetel across 양화로 by exit 3 (map building 247) with its green louvre strip, the tall
  // billboard on its brick core round the corner toward the park, the drugstore's fascia; the
  // cinema's name high on the tower south-west of the trail (map building 69018), the corner
  // cafe's fascia north-east of the tower. Faces from the map's outlines, in this local frame.
  {
    /** A quad on the wall line p -> q (its outward side to the left: Geo.wall's facing). */
    const onFace = (k: string, p: V2, q: V2, s0: number, s1: number, y0: number, y1: number, off: number, su = 0, sv = 0) => {
      const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz), tx = dx / l, tz = dz / l, nx = -tz * off, nz = tx * off;
      const A: V3 = [p[0] + tx * s0 + nx, y0, p[1] + tz * s0 + nz], B: V3 = [p[0] + tx * s1 + nx, y0, p[1] + tz * s1 + nz];
      const uw = su ? (s1 - s0) / su : 1, vh = sv ? (y1 - y0) / sv : 1;
      // (each on the building it is on: hung at the tower's height they stood off their walls)
      const [ax, az] = aqWorld((p[0] + q[0]) / 2 + (tz * 0.6), (p[1] + q[1]) / 2 - tx * 0.6);
      const pad = Math.round(wallBase(ax, az, y0, ax, az) * 100) / 100, id = `${k}|${pad}`;
      let g = beside.get(id);
      if (!g) beside.set(id, (g = new Geo()));
      g.quad(A, B, [B[0], y1, B[2]], [A[0], y1, A[2]], [0, 0], [uw, 0], [uw, vh], [0, vh]);
    };
    const se: [V2, V2] = [[-113.9, 50.3], [-110.5, 11.6]];
    const ne: [V2, V2] = [[-110.5, 11.6], [-117.5, 10.7]];
    // (the louvres up the crossing face's north-east end, the brick core round the corner with
    // the billboard hung on it, toward the park)
    onFace('louver', ...se, 33.2, 38.6, 7.5, 53.5, 0.3, 2, 2);
    onFace('s_drugstore', ...se, 18, 33, 3.5, 4.5, 0.2);
    onFace('brick', ...ne, 0.2, 6.9, 7.5, 55.2, 0.15, 2, 2);
    onFace('steel', ...ne, 0.8, 6.3, 11.6, 34.4, 0.3, 1, 1);
    onFace('s_billboard', ...ne, 1.0, 6.1, 12, 34, 0.45);
    onFace('s_cinema', [-62.4, 24.9], [-64.1, 51.4], 4, 14, 63.5, 66.0, 0.3);
    // the cafe on the corner block north-east of the tower (map building 69030), on 양화로
    onFace('s_cafe', [-60.9, -34.8], [-62.1, -22.9], 1.5, 11, 3.7, 4.6, 0.25);
    onFace('steel', [-62.4, 24.9], [-64.1, 51.4], 3.8, 14.2, 63.3, 66.2, 0.2, 1, 1);
  }
  await idle();

  // ---------------------------------------------------------------- the exits' curved steel canopies
  // In the entrance's own frame (render/entrance.ts: x across, z down the stair, open end at
  // -OPEN/2): the roof runs level from the open end, then sweeps down in a curve to the back
  // parapet; glass side walls with diagonal steel bracing under the curve; granite name posts
  // either side of the open end (photographs of exits 4 and 7, 2019 and 2024).
  const canopy = new Geo(), canopyGlass = new Geo(), posts = new Geo(), postFaces = new Geo();
  for (const en of ents) {
    // (as wide as the opening: a planned station's exit has its own width)
    const { OPEN, WALL, PARAPET } = ENT, HW = entranceHalf(en.x, en.z);
    const sn = Math.sin(en.yaw), cs = Math.cos(en.yaw);
    const W = (lx: number, y: number, lz: number): V3 => {
      const [u, v] = aqLocal(en.x + cs * lx + sn * lz, en.z - sn * lx + cs * lz);
      return [u, y, v];
    };
    const ox = HW + WALL / 2, RW = ox + 0.45;
    const zF = -OPEN / 2 - 0.7, zK = 0.6, zB = OPEN / 2 + WALL + 0.25;
    const top = 3.55, low = PARAPET + 0.1;
    // the roof line: level to zK, then a quarter ellipse down to the back
    const yAt = (z: number) => (z <= zK ? top : low + (top - low) * Math.sqrt(Math.max(0, 1 - ((z - zK) / (zB - zK)) ** 2)));
    const N = 14;
    const zs = Array.from({ length: N + 1 }, (_, k) => zF + ((zB - zF) * k) / N);
    for (let k = 0; k < N; k++) {
      const za = zs[k], zb = zs[k + 1], ya = yAt(za), yb = yAt(zb);
      // glass roof between the steel edge beams, then the side glass under it
      canopyGlass.quad(W(-RW, ya, za), W(-RW, yb, zb), W(RW, yb, zb), W(RW, ya, za), [0, za / 2], [0, zb / 2], [RW, zb / 2], [RW, za / 2]);
      for (const sx of [-1, 1]) {
        const x = sx * ox;
        if (yb > low + 0.05 || ya > low + 0.05) canopyGlass.quad(W(x, low, za), W(x, low, zb), W(x, yb - 0.12, zb), W(x, ya - 0.12, za), [za / 2, 0], [zb / 2, 0], [zb / 2, yb / 2], [za / 2, ya / 2]);
        // the curved steel rib along the roof edge, deep fascia over the open end
        canopy.beam(W(sx * RW, ya, za), W(sx * RW, yb, zb), 0.16, 0.42, 1);
      }
      // purlins across the glass
      if (k % 2 === 0) canopy.beam(W(-RW, ya - 0.08, za), W(RW, ya - 0.08, za), 0.08, 0.12, 1);
    }
    for (const sx of [-1, 1]) {
      // diagonal bracing in the side glass, posts at the open end
      for (let k = 0; k + 2 <= N; k += 2) {
        const za = zs[k], zb = zs[k + 2];
        if (yAt(zb) < low + 0.4) break;
        canopy.beam(W(sx * ox, low + 0.05, za), W(sx * ox, yAt(zb) - 0.15, zb), 0.1, 0.1, 1);
      }
      canopy.beam(W(sx * ox, PARAPET, zF + 0.75), W(sx * ox, top, zF + 0.75), 0.18, 0.18, 1);
      // granite name posts beside the open end
      // (where render/aqsite.ts puts their collision)
      const pz = POST_Z, px = sx * POST_X;
      const a = W(px - 0.25, 0, pz - 0.25), b = W(px + 0.25, 0, pz - 0.25), c = W(px + 0.25, 0, pz + 0.25), d = W(px - 0.25, 0, pz + 0.25);
      const ring: V2[] = [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]], [d[0], d[2]]];
      posts.ring(ring, 0, 1.7, 1, 1);
      posts.cap(ring, 1.7, 1);
      // the face toward the street (open end) carries the name
      const fa = W(px + 0.25, 0, pz - 0.26), fb = W(px - 0.25, 0, pz - 0.26);
      postFaces.quad([fa[0], 0, fa[2]], [fb[0], 0, fb[2]], [fb[0], 1.7, fb[2]], [fa[0], 1.7, fa[2]], [0, 0], [1, 0], [1, 1], [0, 1]);
    }
    // the front fascia beam across the open end
    canopy.beam(W(-RW - 0.08, top - 0.1, zF), W(RW + 0.08, top - 0.1, zF), 0.2, 0.5, 1);
  }
  await idle();

  // ---------------------------------------------------------------- meshes
  const near = new THREE.Group();
  near.name = 'aq-near';
  let nearTris = 0;
  const add = (geo: THREE.BufferGeometry | null, mat: THREE.Material, shadow: boolean, parent = near) => {
    if (!geo) return null;
    dropAfterUpload(geo);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.matrixAutoUpdate = false;
    parent.add(m);
    nearTris += geo.getAttribute('position').count / 3;
    return m;
  };
  const shadowless = new Set(['paving', 'rails', 'tactile', 'tactileDot', 'lawn', 'glass', 'shopGlass', 'rail', 'shrub', 'tunnel', 'soffit', 'perf', 'lamp']);
  const clear = new Set(['glass', 'shopGlass', 'rail']);
  /** Standing on the land: heights over 3 m stretched to the level soffit. */
  const land = (g: THREE.BufferGeometry | null) => {
    if (!g) return null;
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 3) p.setY(i, fitY(...(([x, z]) => [x, p.getY(i), z] as [number, number, number])(aqWorld(p.getX(i), p.getZ(i)))));
    return g;
  };
  const onLand = (m: THREE.Mesh | null) => {
    if (m) m.userData.onLand = true;
    return m;
  };
  for (const k of Object.keys(M) as (keyof typeof M)[]) {
    const m = add(G[k].geometry(), M[k], !shadowless.has(k));
    if (m && clear.has(k)) m.renderOrder = 2;
    const q = onLand(add(land(L[k].geometry()), M[k], !shadowless.has(k)));
    if (q && clear.has(k)) q.renderOrder = 2;
    await idle();
  }
  for (const k of Object.keys(S)) {
    add(G['s_' + k].geometry(), S[k], false);
    onLand(add(land(L['s_' + k].geometry()), S[k], false));
  }
  for (const [id, g] of beside) {
    const [k, pad] = id.split('|'), geo = g.geometry()!;
    padGeometry(geo, +pad);
    onLand(add(geo, k.startsWith('s_') ? S[k.slice(2)] : M[k as keyof typeof M], false));
  }
  const shutGround = onLand(add(land(shut.ground.geometry()), M.shop, false)), shutUpper = add(shut.upper.geometry(), M.slit, false);
  const cm = add(canopy.geometry(), M.steel, true);
  const cg = add(canopyGlass.geometry(), M.glass, false);
  if (cg) cg.renderOrder = 2;
  const cp = add(posts.geometry(), M.post, true), cf = add(postFaces.geometry(), M.postFace, false);
  // (they stand at their stairs, which follow the land: the tower's one height sank them 4 m at exit 4)
  for (const m of [cm, cg, cp, cf]) if (m) m.userData.onLand = true;
  await idle();
  // Far: the masses alone, on the same materials (no new programs), for the skyline.
  const far = new THREE.Group();
  far.name = 'aq-far';
  let farTris = 0;
  {
    const f = { shop: new Geo(), tall: new Geo(), podium: new Geo(), panel: new Geo(), stone: new Geo(), curtain: new Geo(), top: new Geo(), roof: new Geo() };
    f.shop.ring([[P.front, 12.5], [54, 12.5], [54, -14.6], [P.front, -14.6]], 0, H.piloti, 6, 5.3);
    f.tall.ring(outline, H.piloti, H.podium, 4.2, 9.8, 0, (i) => frontEdge(outline, i));
    f.panel.ring(outline, H.podium, H.podiumTop, 6, 6, H.podium, (i) => frontEdge(outline, i));
    f.stone.ring(outline, H.piloti, H.podiumTop, 6, 6, 0, (i) => !frontEdge(outline, i));
    // (the front as near: the stone pier on the north-east side, glazing to the south-west edge)
    f.stone.box(P.s0 - 0.2, P.s0 + 14, H.podiumTop, H.f16 + 1.2, FRONT_V0, -6.4, 6);
    f.stone.box(P.s0 - 0.2, P.s0 + 0.6, H.podiumTop, H.f6, -6.4, FRONT_V1, 6);
    f.curtain.box(P.s0 - 0.2, P.s0 + 6, H.f6, H.f16 + 1.2, -6.4, FRONT_V1, 6);
    f.roof.cap(outline, H.podiumTop, 4);
    f.curtain.ring(GLASS_MASS, H.podiumTop, H.f16, 6, 7, H.f7);
    f.roof.cap(GLASS_MASS, H.f16, 4);
    f.panel.box(P.panelU, P.s1, H.podiumTop, H.panelTop, P.panelV, P.sv1, 6);
    f.top.ring([[P.t0, P.sv1], [P.t1, P.sv1], [P.t1, P.tv0], [P.t0, P.tv0]], H.f16, H.top, 6, 14, H.f16);
    f.roof.cap([[P.t0, P.sv1], [P.t1, P.sv1], [P.t1, P.tv0], [P.t0, P.tv0]], H.top, 4);
    for (const k of Object.keys(f) as (keyof typeof f)[]) {
      const geo = f[k].geometry();
      if (!geo) continue;
      dropAfterUpload(geo);
      const m = new THREE.Mesh(geo, M[k]);
      m.castShadow = true;
      m.matrixAutoUpdate = false;
      far.add(m);
      farTris += geo.getAttribute('position').count / 3;
    }
  }
  const lod = new THREE.LOD();
  lod.name = 'aqtower';
  lod.position.set(AQ.x, 0, AQ.z);
  lod.rotation.y = AQ.yaw;
  lod.addLevel(near, 0);
  lod.addLevel(far, 420);
  const group = new THREE.Group();
  group.name = 'aqtower-site';
  group.add(lod);
  group.updateMatrixWorld(true);
  near.traverse((o) => o.updateMatrix());
  far.traverse((o) => o.updateMatrix());
  group.updateMatrixWorld(true);

  const signs = Object.values(S).filter((m) => m !== S.address && m !== S.led) as THREE.MeshStandardMaterial[];
  return {
    group,
    stats: { tris: nearTris + farTris, texBytes: Math.round(tex.bytes), nearTris, farTris },
    tick(n: number) {
      const shopOpen = NIGHT_MIX.value.z;
      M.shop.emissiveIntensity = 0.12 + n * (0.25 + 1.35 * shopOpen);
      M.podium.emissiveIntensity = n * (0.15 + 1.1 * shopOpen);
      M.soffit.emissiveIntensity = 0.1 + n * 1.8;
      M.perf.emissiveIntensity = 0.25 + n * 2.2;
      if (shutGround) shutGround.visible = !AQ_LIVE.ground;
      if (shutUpper) shutUpper.visible = !AQ_LIVE.upper;
      M.lamp.emissiveIntensity = 0.5 + n * 3.5;
      // (dark letters on the stone by day: any light in them then makes them the stone's own grey)
      // (at night a lit face with a light ground, a poster box or the round mark, burns out sooner than letters on a dark one)
      for (const s of signs) s.emissiveIntensity = (s === S.tenants ? 0 : 0.08) + n * (s === S.board ? 0.4 : s === S.mark || s === S.parking || s === S.billboard ? 0.6 : s === S.tenants || s === S.plaza || s === S.names ? 1.1 : 1.6);
      // the LED board holds its own against daylight, a little softer after dark
      S.led.emissiveIntensity = 0.55 + n * 0.35;
    },
    dispose() {
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.geometry.dispose();
      });
      for (const m of mats) m.dispose();
      tex.dispose();
    },
  };
}

/** Signed area of a ring (u, v). */
function area(p: V2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const q = p[i], r = p[(i + 1) % p.length];
    a += q[0] * r[1] - r[0] * q[1];
  }
  return a / 2;
}
/** The part of a polygon left of the directed line a -> b (Sutherland-Hodgman). */
function clipHalf(poly: V2[], a: V2, b: V2): V2[] {
  const side = (p: V2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  const out: V2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q);
    if (sp >= 0) out.push(p);
    if (sp >= 0 !== sq >= 0) {
      const t = sp / (sp - sq);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}
/** A polygon less a convex quad: up to four pieces, one beyond each of the quad's edges. */
function minusQuad(poly: V2[], quad: V2[]): V2[][] {
  const q = area(quad) > 0 ? quad : [...quad].reverse();
  const out: V2[][] = [];
  let rest = poly;
  for (let i = 0; i < q.length && rest.length >= 3; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    const beyond = clipHalf(rest, b, a);
    if (beyond.length >= 3) out.push(beyond);
    rest = clipHalf(rest, a, b);
  }
  return out;
}

/** Edge i of the outward ring lies at the north-west end (the stone front and the cut corner). */
function frontEdge(pts: V2[], i: number) {
  const r = outward(pts), a = r[i], b = r[(i + 1) % r.length];
  return a[0] <= P.notchU + 0.01 && b[0] <= P.notchU + 0.01;
}

/** Which side of the building an edge of a ring faces, after `outward` (u east-ish, v south-ish). */
function outwardIndex(pts: V2[], i: number): 'se' | 'nw' | 'ne' | 'sw' | 'other' {
  const r = outward(pts);
  // Geo.ring walks the outward ring; map index back to that ring's edge
  const a = r[i], b = r[(i + 1) % r.length];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  // outward normal (-dz, dx)
  const nx = -dz, nz = dx;
  if (Math.abs(nx) > Math.abs(nz) * 2) return nx > 0 ? 'se' : 'nw';
  if (Math.abs(nz) > Math.abs(nx) * 2) return nz > 0 ? 'sw' : 'ne';
  return 'other';
}

function seasonLawn(m: THREE.MeshStandardMaterial) {
  vegGround(m, 0.3, 0.8);
  return m;
}
