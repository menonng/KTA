// 한강: the river in the 3D world, built after the first frames from two small files made by
// tools/world/river_geo.py out of OpenStreetMap (ODbL): data/<region>.riverbank.json (the banks'
// top edges, the low islands) and data/<region>.riversdf.png (signed distance to the bank top, 4 m
// a texel, and the riverside parks). The street-level ground is cut away over the river
// (render/riverground.ts in the ground shader); below it:
//
//   banks    a section swept along every bank (photos of 여의도·망원·이촌 한강공원, Wikimedia
//            Commons, looked at for the form only): a concrete coping with a pipe guard rail, a
//            1:2 slope of 식생블록 (concrete blocks with grass in the joints), a riverside walk,
//            three steps down to the water (계단식 호안), the bed below. The water is 8.5 m below
//            the street: the parks stay at street level as the map has them, so the real drop from
//            the levee road (about 8-15 m) is taken between the park and the water.
//   water    one plane over the river, its own shader: ripples of two scales drifting downstream,
//            sky and sun reflection by the standard lighting (Fresnel, the sky's environment map),
//            lighter and browner over the shallows near the banks, olive-grey in the channel.
//            At night the lamps on the bridges lay long flickering streaks on it.
//   islands  밤섬 and the other low islands as wooded mounds just above the water (willows).
//   bridges  every road and railway of the map that crosses the water becomes a bridge where it
//            crosses. A road bridge carries its own height from bank to bank, over the riverside
//            parks too (kta_core::riverdeck: on piers there, its walls the core's); the viaducts
//            along the banks are kept at the road's level, a raised metro line's at the level of
//            its viaducts on the banks (render/raillevel.ts): the deck slab and edge beams, girders
//            (concrete box, steel plate girders, haunched girders), piers standing in the water at
//            the span the bridge has (twin round columns with a cap beam, T piers, V piers, wall
//            piers, oval caissons), parapets with a guard rail; rail bridges carry ballast and rails,
//            한강철교 a Warren truss with a camel-back top chord, 당산철교 haunched white girders on
//            wall piers with catenary portals. Each bridge is matched by place to what its photos
//            show; anything not in the table is a generic concrete box-girder bridge.
//   behaviour  the guard rail along the banks and the parapets of every deck are solid (core
//            obstacles), so no car drives off into the water and bridges stay crossable;
//            pedestrians and traffic keep to their walkways and lanes, which cross only on bridges.
//            Both are low enough (1.15 m, 1.3 m) for the player to vault: past them the bank's
//            slope, walk and steps and the water itself are play/swim.ts's (bankFloor, piers,
//            islandFloor below), which swims, dives and climbs out.
import * as THREE from 'three';
import { Q } from '../settings';
import { SURFACE } from './surface';
import { setRiverField } from './riverground';
import { RailLevels } from './raillevel';
import { dropAfterUpload, instancedByCell, splitByCell } from './lean';
import { cutTris } from './mouth';
import { mirror, MIRROR_GLSL, MIRROR_ON, MIRROR_U } from './mirror';
import { leanAt, type RiverDecks } from './riverdecks';
import { vegTint, willowTint } from './seasonveg';
import { ballastTexture, concreteTexture, railingTexture, revetmentTexture, rippleTexture, steelTexture, streakTexture, willowTexture } from './hantex';
import { noteRailing } from '../sim/railings';

/** Water surface (m, street level 0). */
export const Y_WATER = -8.5;
const BED = -12;
/** Deck slab top: just under the road surface the core draws (5-8 cm up), clear of its depth. */
const DECK_TOP = -0.1;
const ONEWAY = 128;
/** Decks and rails further apart in height than this are not on one level (m). */
const STOREY = 1.6;
/** A deck's edge higher than this is a wall of the core's (kta_core::roadlevel::EDGE). */
const CORE_WALL = 1.0;
const idle = () => new Promise<void>((r) => setTimeout(r, 0));

/** The bank's section (buildBanks): coping, 1:2 slope, riverside walk, steps (a ramp on 낮음). */
const BANK = { top: -0.15, copeD: 0.86, walkY: -6.2, stepN: 4, stepW: 0.6, stepH: 0.55 };
const SLOPE_END = BANK.copeD + (BANK.top - BANK.walkY) * 2;
const WALK_END = SLOPE_END + 3;
/** Distance from the bank top (sdf) where the last step stands over the water. */
export const BANK_EDGE = WALK_END + BANK.stepN * BANK.stepW;
/** Floor height (m) of the bank's section at distance d past its top edge (into the river). */
export function bankFloor(d: number, low = Q.id === 'low'): number {
  if (d < BANK.copeD) return 0.03;
  if (d < SLOPE_END) return BANK.top - (d - BANK.copeD) * 0.5;
  if (d < WALK_END) return BANK.walkY;
  if (d < BANK_EDGE) {
    if (low) return BANK.walkY - ((d - WALK_END) / (BANK_EDGE - WALK_END)) * BANK.stepN * BANK.stepH;
    return BANK.walkY - BANK.stepH * (Math.floor((d - WALK_END) / BANK.stepW) + 1);
  }
  // the toe below the water, then the bed
  const toe = Y_WATER - 0.6;
  return d < BANK_EDGE + 6 ? toe + (BED - toe) * ((d - BANK_EDGE) / 6) : BED;
}

/**
 * Boat landings (선착장) on the map, where OpenStreetMap has them (amenity=ferry_terminal /
 * man_made=pier, fetched 2026-12-10): a floating pontoon at the foot of the bank's steps, the
 * guard rail open above it (a car can be driven down there and into the water).
 */
const DOCK_SITES: Record<string, [string, number, number][]> = {
  seoul: [
    ['여의도', 791, 3135],
    ['망원', -2719, 297],
    ['잠두봉', -1512, 1345],
    ['이촌', 3266, 4163],
  ],
};
/** A pontoon: centre, unit tangent along the bank, unit normal into the river, half sizes. */
export interface Dock {
  name: string;
  x: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  hl: number;
  hw: number;
}
/** Pontoon deck height. */
export const DOCK_TOP = Y_WATER + 0.35;

/** A pier footing in the water, as an oriented box (centre, unit across-deck axis, half sizes). */
export interface PierBox {
  x: number;
  z: number;
  ax: number;
  az: number;
  /** half size across the deck, along the deck (m) */
  ha: number;
  hb: number;
}

interface BankDoc {
  box: number[];
  cell: number;
  banks: number[][];
  closed: boolean[];
  low: number[][];
}

type P = [number, number];

/** The signed-distance raster (RGBA bytes, R: 128 + 4 d, B: park). */
export class RiverField {
  constructor(readonly px: Uint8ClampedArray, readonly w: number, readonly h: number, readonly x0: number, readonly z0: number, readonly cell: number) {}
  /** Signed distance to the bank top (m, > 0 over the river; -32 outside the raster). */
  sdf(x: number, z: number) {
    const fx = (x - this.x0) / this.cell - 0.5, fz = (z - this.z0) / this.cell - 0.5;
    if (!(fx >= 0 && fz >= 0 && fx < this.w - 1 && fz < this.h - 1)) return -32;
    const i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j;
    const R = this.px, w = this.w;
    const a = R[(j * w + i) * 4], b = R[(j * w + i + 1) * 4], c = R[((j + 1) * w + i) * 4], d = R[((j + 1) * w + i + 1) * 4];
    return ((a + (b - a) * tx) * (1 - tz) + (c + (d - c) * tx) * tz - 128) / 4;
  }
}

// ---------------------------------------------------------------------------------------------
// Geometry helpers

class Geo {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  get count() {
    return this.pos.length / 3;
  }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) {
    this.pos.push(x, y, z);
    this.nrm.push(nx, ny, nz);
    this.uv.push(u, v);
    return this.count - 1;
  }
  /** Two triangles a b c, b d c (a, b on one rail, c, d the next), wound to face normal n. */
  quad(a: number, b: number, c: number, d: number, n: [number, number, number]) {
    const p = this.pos;
    const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2];
    const vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) this.idx.push(a, b, c, b, d, c);
    else this.idx.push(a, c, b, b, c, d);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.count > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** A centreline with left unit normals and running length. */
interface Line {
  c: P[];
  n: P[];
  s: number[];
}

function lineOf(pts: P[], closed = false, smooth = 1): Line {
  const m = pts.length;
  const segN: P[] = [];
  for (let i = 0; i < (closed ? m : m - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % m];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    // left of the direction (x east, z south): (dz, -dx)
    segN.push([dz / l, -dx / l]);
  }
  const n: P[] = [];
  for (let i = 0; i < m; i++) {
    let x = 0, z = 0;
    for (let k = -smooth; k < smooth; k++) {
      let j = i + k;
      if (closed) j = (j + segN.length) % segN.length;
      else j = Math.max(0, Math.min(segN.length - 1, j));
      const w = k === -1 || k === 0 ? 2 : 1;
      x += segN[j][0] * w;
      z += segN[j][1] * w;
    }
    const l = Math.hypot(x, z) || 1;
    n.push([x / l, z / l]);
  }
  const s = [0];
  for (let i = 1; i < m; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  if (closed) {
    pts = [...pts, pts[0]];
    n.push(n[0]);
    s.push(s[m - 1] + Math.hypot(pts[0][0] - pts[m - 1][0], pts[0][1] - pts[m - 1][1]));
  }
  return { c: closed ? pts : pts.slice(), n, s };
}

/**
 * Sweep a cross-section along a line. `prof(i)` gives the section at sample i as (o, y) points,
 * o along the left normal; edges between consecutive points become strips. `up`: the outward
 * normal of an edge (do, dy) is (-dy, do) (true: a surface seen from above or the left, as the
 * banks) or (dy, -do) (false: a counter-clockwise closed section, as the decks).
 */
function sweep(g: Geo, L: Line, prof: (i: number) => [number, number][], closed: boolean, up: boolean, uS: number, vS: number, i0 = 0, i1 = L.c.length - 1) {
  const p0 = prof(i0);
  const ne = closed ? p0.length : p0.length - 1;
  for (let e = 0; e < ne; e++) {
    let prev: [number, number] | null = null;
    let vA = 0;
    for (let k = 0; k < e; k++) {
      const a = p0[k], b = p0[(k + 1) % p0.length];
      vA += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    for (let i = i0; i <= i1; i++) {
      const pr = i === i0 ? p0 : prof(i);
      const a = pr[e], b = pr[(e + 1) % pr.length];
      const [cx, cz] = L.c[i], [nx, nz] = L.n[i];
      let no = up ? -(b[1] - a[1]) : b[1] - a[1];
      let ny = up ? b[0] - a[0] : -(b[0] - a[0]);
      const l = Math.hypot(no, ny) || 1;
      no /= l;
      ny /= l;
      const wn: [number, number, number] = [nx * no, ny, nz * no];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = L.s[i] * uS;
      const ia = g.vert(cx + nx * a[0], a[1], cz + nz * a[0], ...wn, u, vA * vS);
      const ib = g.vert(cx + nx * b[0], b[1], cz + nz * b[0], ...wn, u, (vA + len) * vS);
      if (prev) g.quad(prev[0], prev[1], ia, ib, wn);
      prev = [ia, ib];
    }
  }
}

/** Fan cap of a convex-ish section at sample i (facing `dir`: -1 back, +1 forward). */
function cap(g: Geo, L: Line, i: number, pr: [number, number][], dir: number) {
  const [cx, cz] = L.c[i], [nx, nz] = L.n[i];
  const fwd: [number, number, number] = [-nz * dir, 0, nx * dir];
  const shape = pr.map(([o, y]) => new THREE.Vector2(o, y));
  const tris = THREE.ShapeUtils.triangulateShape(shape, []);
  const base = g.count;
  for (const [o, y] of pr) g.vert(cx + nx * o, y, cz + nz * o, ...fwd, o * 0.25, y * 0.25);
  for (const [a, b, c] of tris) {
    const p = g.pos;
    const ux = p[(base + b) * 3] - p[(base + a) * 3], uz = p[(base + b) * 3 + 2] - p[(base + a) * 3 + 2], uy = p[(base + b) * 3 + 1] - p[(base + a) * 3 + 1];
    const vx = p[(base + c) * 3] - p[(base + a) * 3], vz = p[(base + c) * 3 + 2] - p[(base + a) * 3 + 2], vy = p[(base + c) * 3 + 1] - p[(base + a) * 3 + 1];
    const crx = uy * vz - uz * vy, crz = ux * vy - uy * vx;
    if (crx * fwd[0] + crz * fwd[2] >= 0) g.idx.push(base + a, base + b, base + c);
    else g.idx.push(base + a, base + c, base + b);
  }
}

// ---------------------------------------------------------------------------------------------
// Materials: one triplanar program for the concrete, steel, revetment and island textures (its
// world-space projection keeps the texel size whatever the scale of an instanced pier), with the
// weed and silt stain of the water line.

function triMat(map: THREE.Texture, tint: THREE.ColorRepresentation, scale: number, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tint, map, roughness: 0.88, metalness: 0, ...o });
  const uS = { value: scale };
  m.onBeforeCompile = (s) => {
    s.uniforms.uTriS = uS;
    s.uniforms.uYW = { value: Y_WATER };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHW;\nvarying vec3 vHN;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        {
          vec4 hp = vec4(transformed, 1.0);
          vec3 hn = objectNormal;
          #ifdef USE_INSTANCING
            hp = instanceMatrix * hp;
            hn = mat3(instanceMatrix) * hn;
          #endif
          vHW = (modelMatrix * hp).xyz;
          vHN = normalize(mat3(modelMatrix) * hn);
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTriS;\nuniform float uYW;\nvarying vec3 vHW;\nvarying vec3 vHN;')
      .replace(
        '#include <map_fragment>',
        `{
          vec3 bw = pow(abs(normalize(vHN)), vec3(4.0));
          bw /= bw.x + bw.y + bw.z;
          vec3 P = vHW * uTriS;
          vec4 t = texture2D(map, P.zy) * bw.x + texture2D(map, P.xz) * bw.y + texture2D(map, P.xy) * bw.z;
          diffuseColor *= t;
          // wet, silt- and weed-stained at and below the water line
          float wet = 1.0 - smoothstep(uYW - 0.3, uYW + 1.1, vHW.y);
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.4, 0.45, 0.36), wet);
        }`,
      );
  };
  m.customProgramCacheKey = () => 'han-tri-1';
  return m;
}

function railMat(color: THREE.ColorRepresentation) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.6, alphaMap: railingTexture(), alphaTest: 0.5, side: THREE.DoubleSide });
}

function waterMat(field: RiverField, tex: THREE.Texture, box: number[]) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.0, envMapIntensity: 1.0 });
  const ultra = Q.id === 'ultra';
  m.onBeforeCompile = (s) => {
    s.uniforms.tRip = { value: rippleTexture() };
    s.uniforms.tRiverW = { value: tex };
    s.uniforms.uRvBoxW = { value: new THREE.Vector4(box[0], box[1], 1 / (box[2] - box[0]), 1 / (box[3] - box[1])) };
    s.uniforms.uTime = SURFACE.uTime;
    if (MIRROR_ON) Object.assign(s.uniforms, MIRROR_U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWW;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tRip;\nuniform sampler2D tRiverW;\nuniform vec4 uRvBoxW;\nuniform float uTime;\nvarying vec3 vWW;\nvec2 kRipple = vec2(0.0);' + (MIRROR_ON ? MIRROR_GLSL : ''))
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          vec2 uv = clamp((vWW.xz - uRvBoxW.xy) * uRvBoxW.zw, 0.0, 1.0);
          float d = (texture2D(tRiverW, uv).r * 255.0 - 128.0) * 0.25;
          // shallows over the bank's toe: silty olive-brown; the channel: dark olive-grey
          float deep = smoothstep(14.0, 32.0, d);
          vec3 shallow = vec3(0.085, 0.082, 0.05);
          vec3 chan = vec3(0.026, 0.036, 0.032);
          vec2 q = vWW.xz * 0.004;
          float mott = 0.85 + 0.3 * texture2D(tRip, q + vec2(0.31, 0.17)).b;
          diffuseColor.rgb = mix(shallow, chan, deep) * mott;
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{
          float dist = length(vWW - ktaCam);
          vec2 p = vWW.xz;
          // A slow, wide sample of the same map does two jobs: it bends the sampling positions so crest
          // lines wander instead of running straight (straight crossing crests read as a lattice from
          // far off), and it sets wind lanes where the surface is rougher or slicker.
          vec2 lw = texture2D(tRip, vec2(p.x * 0.0023 + p.y * 0.0011, p.y * 0.0019 - p.x * 0.0009) + uTime * 0.0007, 3.0).rg * 2.0 - 1.0;
          vec2 pw = p + lw * 2.5;
          // each layer is turned off the texture's axes by its own angle, so the two tilings never line
          // up; the tangent-space slopes are turned back by the same angle
          const mat2 R1 = mat2(0.9336, 0.3584, -0.3584, 0.9336);
          const mat2 R2 = mat2(0.6157, -0.7880, 0.7880, 0.6157);
          vec3 n1 = texture2D(tRip, (R1 * pw) * 0.019 + uTime * vec2(0.0095, 0.0031)).xyz * 2.0 - 1.0;
          vec3 n2 = texture2D(tRip, (R2 * pw) * 0.0637 + uTime * vec2(-0.0042, 0.0118)).xyz * 2.0 - 1.0;
          vec2 g = (n1.xy * R1) * 0.32 + (n2.xy * R2) * 0.55;
          g *= 0.7 + 0.6 * clamp(0.5 + 4.0 * lw.x, 0.0, 1.0);
          ${ultra ? 'g += (texture2D(tRip, p * 0.23 + uTime * vec2(0.021, -0.017)).xy * 2.0 - 1.0) * 0.25 * (1.0 - smoothstep(20.0, 120.0, dist));' : ''}
          // far off the ripples are below a pixel: their slopes go into roughness instead, so the
          // surface reads as a broad sheen and not as sparkling crest lines
          float far = smoothstep(30.0, 500.0, dist);
          g *= mix(0.5, 0.06, far);
          // Specular antialiasing: where the slope changes a lot from one pixel to the next (ripples near
          // or under a pixel, and the creases between bilinear texels, which a mirror-sharp highlight
          // turns into a visible lattice), widen the highlight by that much instead.
          vec2 gdx = dFdx(g), gdy = dFdy(g);
          float rip = sqrt(dot(gdx, gdx) + dot(gdy, gdy));
          roughnessFactor = min(0.6, mix(roughnessFactor, 0.3, far) + rip * 1.5);
          kRipple = g;
          vec3 nw = normalize(vec3(g.x, 1.0, g.y));
          normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
        }`,
      );
    if (MIRROR_ON)
      // The bridges and the far bank in the water (render/mirror.ts), in place of the prefiltered sky's share.
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          // the low sun's road on the water: at a flat angle the highlight runs to dozens of times white, and the
          // bloom then lays a white pillar over the river. In photographs it is a string of gold glints.
          float kS = dot(reflectedLight.directSpecular, vec3(0.2126, 0.7152, 0.0722));
          reflectedLight.directSpecular /= 1.0 + kS / 0.8;
        }
        if (uKtaMir.x > 0.0) {
          float kD = length(vWW - ktaCam);
          // ripples shift the picture, up and down more than sideways, and smear it with distance
          vec4 kM = kMirror(vec3(vWW.x, uKtaMir.z, vWW.z), vec2(kRipple.x, kRipple.y * 1.6) * mix(0.09, 0.2, smoothstep(20.0, 300.0, kD)), 0.6 + 2.4 * smoothstep(20.0, 500.0, kD));
          // the share a rippled surface sends back on the whole (Bruneton 2010; slopes of about 0.15):
          // half of a flat one's at a low angle, where the wave fronts turn toward the eye
          vec3 kV = normalize(ktaCam - vWW);
          float kF = 0.02 + 0.98 * pow(1.0 - saturate(kV.y + dot(kRipple, kV.xz) * 0.5), 3.34) / 2.32;
          reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, kM.rgb * kF, kM.a * uKtaMir.x);
        }`,
      );
  };
  m.customProgramCacheKey = () => (MIRROR_ON ? 'han-water-7m' : 'han-water-5') + (ultra ? 'u' : '');
  void field;
  return m;
}

/** Lamp reflections on the water at night: streaks stretched toward the eye, flickering. */
function streakMat() {
  return new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { tS: { value: null }, uNight: { value: 0 }, uTime: { value: 0 } }]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      attribute vec3 aCol;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vSeed;
      uniform float uTime;
      void main() {
        vec3 c = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec2 dir = c.xz - cameraPosition.xz;
        float dl = length(dir);
        dir = dl > 0.01 ? dir / dl : vec2(0.0, 1.0);
        vec2 side = vec2(-dir.y, dir.x);
        // the streak runs from the lamp's reflection point toward the eye, longer when seen flat
        float len = clamp(dl * 0.35, 6.0, 46.0);
        vec2 xz = c.xz - dir * (position.y + 0.5) * len + side * position.x * 1.7;
        vec4 mv = viewMatrix * vec4(xz.x, c.y, xz.y, 1.0);
        gl_Position = projectionMatrix * mv;
        vec4 mvPosition = mv;
        #include <fog_vertex>
        vUv = uv;
        vCol = aCol;
        vSeed = fract(sin(dot(c.xz, vec2(12.9898, 78.233))) * 43758.5453);
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D tS;
      uniform float uNight;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vSeed;
      void main() {
        float a = texture2D(tS, vUv).r;
        // broken into wavelets that slide along it
        float w = 0.55 + 0.45 * sin(vUv.y * 38.0 - uTime * 1.7 + vSeed * 30.0) * sin(vUv.y * 13.0 + uTime * 0.9 + vSeed * 11.0);
        vec3 c = vCol * a * w * uNight * 1.6;
        #ifdef USE_FOG
          float fogF = smoothstep(fogNear, fogFar, vFogDepth);
          c *= 1.0 - fogF;
        #endif
        gl_FragColor = vec4(c, 1.0);
      }`,
    fog: true,
    transparent: true,
    depthWrite: false,
    // the quad is laid out in the vertex shader, its winding seen from above flips with the view
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

// ---------------------------------------------------------------------------------------------
// Bridges: what the photographs show, matched by place (the deck's middle within `r` m).

type Girder = 'box' | 'plate' | 'haunch';
type Pier = 'twin' | 'tee' | 'vee' | 'wall' | 'oval';
interface Style {
  name: string;
  at?: P;
  r?: number;
  rail?: number;
  girder: Girder;
  /** steel paint (sRGB hex), or none for concrete */
  paint?: number;
  pier: Pier;
  span: number;
  /** girder depth at mid-span and (haunched) at the piers */
  depth: number;
  depthPier?: number;
  /** guard rail colour */
  guard: number;
  truss?: boolean;
  catenary?: boolean;
}

const STYLES: Style[] = [
  // 양화대교: green steel plate girders, white twin round columns with cap beams, short spans,
  // white ornamental railing (Commons: "Yanghwa Bridge1.jpg").
  { name: '양화대교', at: [-1780, 1420], r: 700, girder: 'plate', paint: 0x7f9a62, pier: 'twin', span: 42, depth: 2.3, guard: 0xe6e8e4 },
  // 서강대교: concrete girders on twin columns (its red arch over 밤섬 is not built).
  { name: '서강대교', at: [150, 1850], r: 600, girder: 'box', pier: 'twin', span: 58, depth: 2.6, guard: 0xb9bdbd },
  // 마포대교: two concrete decks side by side on pairs of round columns with wide caps ("Mapo Bridge 20240501173359.jpg").
  { name: '마포대교', at: [950, 2620], r: 600, girder: 'box', pier: 'twin', span: 48, depth: 2.4, guard: 0xb9bdbd },
  // 원효대교: haunched concrete box girder on V piers, long spans ("Night view of the Won-Hyo bridge").
  { name: '원효대교', at: [1750, 3370], r: 700, girder: 'haunch', pier: 'vee', span: 100, depth: 2.8, depthPier: 5.6, guard: 0xbfc2c0 },
  // 한강대교 (용산 side): grey steel girders on oval piers.
  { name: '한강대교', at: [3050, 4200], r: 350, girder: 'plate', paint: 0x8b949a, pier: 'oval', span: 60, depth: 2.4, guard: 0xb9bdbd },
  { name: '동작대교', at: [4970, 5150], r: 600, girder: 'box', pier: 'tee', span: 60, depth: 2.8, guard: 0xb9bdbd },
  { name: '반포대교', at: [6160, 4460], r: 500, girder: 'box', pier: 'tee', span: 50, depth: 2.6, guard: 0xb9bdbd },
  { name: '한남대교', at: [7570, 3120], r: 500, girder: 'box', pier: 'twin', span: 55, depth: 2.6, guard: 0xb9bdbd },
  // Railways. 당산철교 (line 2): white haunched steel girders on grooved wall piers with wide
  // footings, catenary portals ("Dangsan Railway Bridge.jpg").
  { name: '당산철교', rail: 2, girder: 'haunch', paint: 0xe9ebe8, pier: 'wall', span: 70, depth: 2.4, depthPier: 4.6, guard: 0x9aa0a2, catenary: true },
  // 한강철교 (경부선): green Warren through-truss, camel-back top chord, oval caisson piers
  // ("Hangang Railway Bridge.jpg", "Cityscape of Yeouido skyscrapers and Hangang Railway Bridge").
  { name: '한강철교', rail: 1, girder: 'plate', paint: 0x5c9e86, pier: 'oval', span: 62, depth: 1.3, guard: 0x5c9e86, truss: true },
  // 동작대교's middle (line 4)
  { name: '동작대교 철도', rail: 4, girder: 'box', pier: 'tee', span: 60, depth: 2.6, guard: 0x9aa0a2 },
];
// The 강변북로 / 올림픽대로 viaducts over the water along the banks (Commons: "Looking east along
// the north bank of the Han from Seogang Bridge.jpg"): T piers, short spans.
const VIADUCT: Style = { name: '강변 고가', girder: 'box', pier: 'tee', span: 34, depth: 2.0, guard: 0xb9bdbd };
const GENERIC: Style = { name: '다리', girder: 'box', pier: 'twin', span: 45, depth: 2.4, guard: 0xb9bdbd };
const GENERIC_RAIL: Style = { name: '철교', rail: -1, girder: 'box', pier: 'tee', span: 50, depth: 2.4, guard: 0x9aa0a2 };

interface Deck {
  L: Line;
  hw: number;
  style: Style;
  rail: boolean;
  /** tracks' offsets from the centreline (rail decks) */
  tracks: number[];
  /** Rail level over the street where the line comes over the river on viaducts (당산철교), per
   *  metre along the deck: the deck stands so much higher and nobody walks on it. */
  up?: (s: number) => number;
  /** Half the carriageway of a road with pavements. */
  pave?: number;
  /** A road bridge with a height of its own (kta_core::riverdeck): over the land, at each sample. */
  lift?: number[];
  piers: number[];
  name: string;
}

// ---------------------------------------------------------------------------------------------

export interface HanStats {
  ms: number;
  banks: number;
  bankVerts: number;
  decks: number;
  piers: number;
  obstacles: number;
  streaks: number;
  islands: number;
  trees: number;
  floating: number;
  bridges: Record<string, number>;
}

export class HanRiver {
  readonly group = new THREE.Group();
  readonly obstacles: number[] = [];
  decks: Deck[] = [];
  /** Pier footings in the water (swimmers and boats go round them). */
  readonly piers: PierBox[] = [];
  /** Boat landings (DOCK_SITES), placed on the bank by build(). */
  readonly docks: Dock[] = [];
  /** Height of a stream's channel (NaN outside every one), set before `build` (main.ts). */
  streamAt: ((x: number, z: number) => number) | null = null;
  /** The banks where a stream opens into the river: whole, and cut out where the stream's channel is
   *  the deeper (`openMouths`). */
  private mouths: { shut: THREE.Group; open: THREE.Group } | null = null;
  private mouthBox = [1e9, 1e9, -1e9, -1e9];
  /** The low islands' outlines with their bounds (islandFloor). */
  private isles: { ring: P[]; x0: number; z0: number; x1: number; z1: number }[] = [];
  /** The islands' willows by squares of 256 m, each in a near and a far form. */
  private trees: { near: THREE.InstancedMesh; far: THREE.InstancedMesh; wood: THREE.InstancedMesh; x: number; z: number; r: number }[] = [];
  stats: HanStats = { ms: 0, banks: 0, bankVerts: 0, decks: 0, piers: 0, obstacles: 0, streaks: 0, islands: 0, trees: 0, floating: 0, bridges: {} };
  private grid = new Map<number, number[]>();
  /** Every road's segments (ax, az, bx, bz, hw) on the same 32 m grid: does a road go on here? */
  private roadSegs: number[] = [];
  private roadGrid = new Map<number, number[]>();
  /** Carriageways only (half the road's width): rails and parapets give way to them. */
  private driveSegs: number[] = [];
  /** Those off the ground: x, z, height at both ends, half width. */
  private highSegs: number[] = [];
  private highGrid = new Map<number, number[]>();
  private driveGrid = new Map<number, number[]>();

  private constructor(readonly field: RiverField, readonly doc: BankDoc, readonly tex: THREE.Texture, readonly region = '') {
    this.group.name = 'hanriver';
  }

  /** Fetch the two files and put the ground cut in place; null if the region has no river. */
  static async load(region: string): Promise<HanRiver | null> {
    try {
      const [doc, blob] = await Promise.all([
        fetch(`data/${region}.riverbank.json`).then((r) => (r.ok ? (r.json() as Promise<BankDoc>) : null)),
        fetch(`data/${region}.riversdf.png`).then((r) => (r.ok ? r.blob() : null)),
      ]);
      if (!doc || !blob) return null;
      const bmp = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      const g = c.getContext('2d', { willReadFrequently: true })!;
      g.drawImage(bmp, 0, 0);
      const px = g.getImageData(0, 0, bmp.width, bmp.height).data;
      // (the texture and the field read the same bytes: a copy for the texture was 24 MB)
      const W = bmp.width, H = bmp.height;
      const tex = new THREE.DataTexture(new Uint8Array(px.buffer), W, H, THREE.RGBAFormat, THREE.UnsignedByteType);
      bmp.close();
      c.width = c.height = 0;
      tex.magFilter = tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.NoColorSpace;
      tex.needsUpdate = true;
      const field = new RiverField(px, W, H, doc.box[0], doc.box[1], doc.cell);
      return new HanRiver(field, doc, tex, region);
    } catch {
      return null;
    }
  }

  sdf(x: number, z: number) {
    return this.field.sdf(x, z);
  }

  /** The floor of a stream's channel at its mouth (NaN elsewhere). */
  mouthFloor(x: number, z: number) {
    const b = this.mouthBox;
    return x < b[0] || z < b[1] || x > b[2] || z > b[3] || !this.streamAt ? NaN : this.streamAt(x, z);
  }

  /** The streams' channels stand (or no longer) at their mouths: the bank lets them through. */
  openMouths(on: boolean) {
    if (!this.mouths) return;
    this.mouths.open.visible = on;
    this.mouths.shut.visible = !on;
  }

  /** Each frame: which form of the willows is drawn, from how far off they are (m, from the square's edge). */
  detail(x: number, z: number) {
    for (const t of this.trees) {
      const d = Math.hypot(t.x - x, t.z - z) - t.r, off = d > (t.far.visible ? 300 : 330);
      if (off === t.far.visible) continue;
      t.far.visible = off;
      t.near.visible = t.wood.visible = !off;
    }
  }

  /** Is (x, z) on a bridge deck (within `pad` m of its edge)? `at`: only on one at about that
   *  height over the land (feet on it, or a rail at street level it does not pass over). */
  onDeck(x: number, z: number, pad = 0, except?: Deck, at?: number) {
    return !!this.deckAt(x, z, pad, except, at);
  }

  private deckAt(x: number, z: number, pad = 0, except?: Deck, at?: number, within = false): Deck | null {
    const ids = this.grid.get(this.key(x, z));
    if (!ids) return null;
    for (const k of ids) {
      const d = this.decks[k >> 12], i = k & 4095;
      if (d === except) continue;
      const [ax, az] = d.L.c[i], [bx, bz] = d.L.c[i + 1];
      const dx = bx - ax, dz = bz - az;
      const u = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
      if (within) {
        const m = d.L.c.length - 1, past = (e: number, o: number) => {
          const [ex, ez] = d.L.c[e], [fx, fz] = d.L.c[o];
          return Math.hypot(x - ex, z - ez) < d.hw + 2 && (x - ex) * (ex - fx) + (z - ez) * (ez - fz) > 0;
        };
        if (past(0, 1) || past(m, m - 1)) continue;
      }
      const t = Math.max(0, Math.min(1, u));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) >= d.hw + pad) continue;
      if (at === undefined) return d;
      const h = d.lift ? d.lift[i] + (d.lift[i + 1] - d.lift[i]) * t : 0;
      if (Math.abs(h + (d.lift ? leanAt(ax + dx * t, az + dz * t, x, z, h) : 0) - at) < STOREY) return d;
    }
    return null;
  }

  /**
   * Ground height on or by a low island (the mound buildIslands draws, without its roughness; the
   * shallow shelf round it), or null away from every island.
   */
  islandFloor(x: number, z: number): number | null {
    for (const s of this.isles) {
      if (x < s.x0 - 18 || x > s.x1 + 18 || z < s.z0 - 18 || z > s.z1 + 18) continue;
      const d = distRing(s.ring, x, z);
      if (pip(s.ring, x, z)) return Y_WATER + Math.min(2.2, 0.15 + d * 0.12);
      if (d < 17) return Y_WATER - 0.4 - Math.min(2.5, d * 0.15);
    }
    return null;
  }

  /** Each landing on the bank: from its mapped point along the field to just off the steps. */
  private placeDocks() {
    const want = BANK_EDGE + 2.6;
    for (const [name, x0, z0] of DOCK_SITES[this.region] ?? []) {
      let x = x0, z = z0, ok = false;
      for (let i = 0; i < 400; i++) {
        const s = this.sdf(x, z);
        if (s <= -32) break;
        const gx = this.sdf(x + 1, z) - this.sdf(x - 1, z), gz = this.sdf(x, z + 1) - this.sdf(x, z - 1), l = Math.hypot(gx, gz);
        if (l < 1e-3) {
          // mid-river (the field is flat there): head for the nearest bank
          const [lx, lz] = this.landNear(x, z);
          const d = Math.hypot(lx - x, lz - z) || 1;
          x += ((lx - x) / d) * 2;
          z += ((lz - z) / d) * 2;
          continue;
        }
        if (Math.abs(s - want) < 0.3) {
          ok = !this.onDeck(x, z, 12);
          const nx = gx / l, nz = gz / l;
          if (ok) this.docks.push({ name, x, z, tx: -nz, tz: nx, nx, nz, hl: 7, hw: 2.2 });
          break;
        }
        const k = Math.max(-1.5, Math.min(1.5, (s - want) * 0.5));
        x -= (gx / l) * k;
        z -= (gz / l) * k;
      }
    }
  }

  /** Is (x, z) where the bank's rail is left open above a landing? */
  dockGap(x: number, z: number) {
    for (const d of this.docks) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx * d.tx + dz * d.tz) < 5 && Math.abs(dx * d.nx + dz * d.nz) < 40) return true;
    }
    return false;
  }

  /** The landing whose pontoon (x, z) is on, grown by r, or null. */
  dockAt(x: number, z: number, r = 0): Dock | null {
    for (const d of this.docks) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx * d.tx + dz * d.tz) < d.hl + r && Math.abs(dx * d.nx + dz * d.nz) < d.hw + r) return d;
    }
    return null;
  }

  /** The pier footing (x, z) is inside, grown by r, or null. */
  pierAt(x: number, z: number, r: number): PierBox | null {
    for (const p of this.piers) {
      const dx = x - p.x, dz = z - p.z;
      if (Math.abs(dx) > p.ha + p.hb + r + 1 || Math.abs(dz) > p.ha + p.hb + r + 1) continue;
      const a = dx * p.ax + dz * p.az, b = -dx * p.az + dz * p.ax;
      if (Math.abs(a) < p.ha + r && Math.abs(b) < p.hb + r) return p;
    }
    return null;
  }

  /** Index a road's segments that come within 20 m of the river. */
  private addRoad(pts: P[], hw: number, segs = this.roadSegs, grid = this.roadGrid, pad = 0) {
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(l / 8));
      const keys = new Set<number>();
      const e = hw + pad;
      for (let k = 0; k <= m; k++) {
        const x = ax + ((bx - ax) * k) / m, z = az + ((bz - az) * k) / m;
        if (this.sdf(x, z) < -20) continue;
        for (const dx of [-e, e]) for (const dz of [-e, e]) keys.add(this.key(x + dx, z + dz));
      }
      if (!keys.size) continue;
      const id = segs.length;
      segs.push(ax, az, bx, bz, hw);
      for (const key of keys) {
        const list = grid.get(key);
        if (list) list.push(id);
        else grid.set(key, [id]);
      }
    }
  }

  /** Within margin m of a carriageway (ends included: a joint between two ways is still road)? */
  private driveAt(x: number, z: number, m: number) {
    const R = this.driveSegs;
    for (const id of this.driveGrid.get(this.key(x, z)) ?? []) {
      const ax = R[id], az = R[id + 1], dx = R[id + 2] - ax, dz = R[id + 3] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < R[id + 4] + m) return true;
    }
    return false;
  }

  /** Carriageways up on a bridge or viaduct, for the edges of the decks beside them. */
  private addHigh(pts: P[], y: number[], hw: number) {
    for (let i = 0; i + 1 < pts.length; i++) {
      if (Math.max(y[i], y[i + 1]) < 0.3) continue;
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], keys = new Set<number>();
      const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8)), e = hw + 1;
      for (let k = 0; k <= m; k++) for (const dx of [-e, e]) for (const dz of [-e, e]) keys.add(this.key(ax + ((bx - ax) * k) / m + dx, az + ((bz - az) * k) / m + dz));
      const id = this.highSegs.length;
      this.highSegs.push(ax, az, y[i], bx, bz, y[i + 1], hw);
      for (const key of keys) {
        const list = this.highGrid.get(key);
        if (list) list.push(id);
        else this.highGrid.set(key, [id]);
      }
    }
  }

  /** On a carriageway off the ground at about height `at`? */
  private highAt(x: number, z: number, at: number) {
    const R = this.highSegs;
    for (const id of this.highGrid.get(this.key(x, z)) ?? []) {
      const ax = R[id], az = R[id + 1], dx = R[id + 3] - ax, dz = R[id + 4] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < R[id + 6] + 0.3 && Math.abs(R[id + 2] + (R[id + 5] - R[id + 2]) * t - at) < 1.5) return true;
    }
    return false;
  }

  /** On any road (by its width with pavements)? */
  private roadAt(x: number, z: number) {
    const R = this.roadSegs;
    for (const id of this.roadGrid.get(this.key(x, z)) ?? []) {
      const ax = R[id], az = R[id + 1], dx = R[id + 2] - ax, dz = R[id + 3] - az;
      // beside the segment only (not past its ends: a way that stops here does not go on)
      const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
      if (t >= 0 && t <= 1 && Math.hypot(x - ax - dx * t, z - az - dz * t) < R[id + 4]) return true;
    }
    return false;
  }

  /** The nearest point on the bank's land side (2.5 m in or more). */
  landNear(x: number, z: number): P {
    if (this.sdf(x, z) < -2) return [x, z];
    // Rings outwards (the field is clamped at 32 m, so mid-river it has no gradient to follow);
    // on the first ring that reaches land take its driest sample.
    for (let r = 4; r < 1600; r += 4) {
      const n = Math.max(12, Math.ceil((2 * Math.PI * r) / 4));
      let best = -1, bs = -2.5;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI, s = this.sdf(x + Math.cos(a) * r, z + Math.sin(a) * r);
        if (s < bs) (bs = s), (best = a);
      }
      if (best >= 0) return [x + Math.cos(best) * r, z + Math.sin(best) * r];
    }
    return [x, z];
  }

  private key(x: number, z: number) {
    return (Math.floor(x / 32) + 4096) * 8192 + (Math.floor(z / 32) + 4096);
  }

  private index(di: number) {
    const d = this.decks[di];
    for (let i = 0; i + 1 < d.L.c.length; i++) {
      const [ax, az] = d.L.c[i], [bx, bz] = d.L.c[i + 1];
      const r = d.hw + 2;
      const x0 = Math.floor((Math.min(ax, bx) - r) / 32), x1 = Math.floor((Math.max(ax, bx) + r) / 32);
      const z0 = Math.floor((Math.min(az, bz) - r) / 32), z1 = Math.floor((Math.max(az, bz) + r) / 32);
      for (let gx = x0; gx <= x1; gx++)
        for (let gz = z0; gz <= z1; gz++) {
          const k = (gx + 4096) * 8192 + (gz + 4096);
          let a = this.grid.get(k);
          if (!a) this.grid.set(k, (a = []));
          a.push((di << 12) | i);
        }
    }
  }

  /**
   * Build everything (a stage at a time, yielding between them). `roads` and `buildings` are the
   * minimap arrays (n, kind, width, points... / n, points...), `rails` Game.rails(), `tracks`
   * Game.rail_tracks() (the levels of the viaducts the rail decks carry on), `lamps`
   * Game.lamps() (x, z, r), `river` the road bridges with a height of their own (riverdecks.ts).
   */
  async build(scene: THREE.Scene, roads: Float32Array, rails: Float32Array, buildings: Float32Array, lamps: Float32Array, night: { value: number }, tracks: Float32Array, river: RiverDecks) {
    const t0 = performance.now();
    this.findDecks(roads, rails, new RailLevels(tracks), river);
    this.placeDocks();
    await idle();
    await this.buildBanks();
    await idle();
    this.buildWater();
    await idle();
    this.buildBridges(river.piers);
    await idle();
    this.buildIslands();
    this.buildFloating(buildings);
    this.buildStreaks(lamps, night);
    this.cullFiller(scene);
    scene.add(this.group);
    // the ground is cut away only now that what is below is there
    setRiverField(this.tex, this.doc.box);
    this.stats.ms = Math.round(performance.now() - t0);
    this.stats.decks = this.decks.length;
    this.stats.obstacles = this.obstacles.length / 6;
    console.log('[han]', JSON.stringify(this.stats));
  }

  // -------------------------------------------------------------------------------------------
  // Decks: the parts of roads and railways over the river.

  private findDecks(roads: Float32Array, rails: Float32Array, levels: RailLevels, river: RiverDecks) {
    const cand: { pts: P[]; hw: number; rail: boolean; line: number; tracks?: number[]; lift?: number[]; pave?: number }[] = [];
    for (let i = 0, ri = -1; i < roads.length; ) {
      ri++;
      const n = roads[i], k = roads[i + 1], w = roads[i + 2];
      const pts: P[] = [];
      for (let j = 0; j < n; j++) pts.push([roads[i + 3 + j * 2], roads[i + 4 + j * 2]]);
      i += 3 + n * 2;
      const kind = k & ~ONEWAY;
      const pav = kind === 1 ? 4.0 : kind === 2 ? 3.2 : kind === 3 ? 2.6 : 0;
      const hw = w / 2 + pav + (kind === 7 || kind === 6 ? 0.6 : 0.7);
      const own = river.ways.get(ri);
      if (own) for (const r of this.upRuns(own.pts, own.y)) cand.push({ ...r, hw, rail: false, line: 0, pave: pav ? w / 2 : undefined });
      else for (const run of this.wetRuns(pts)) cand.push({ pts: run, hw, rail: false, line: 0 });
      this.addRoad(pts, hw);
      const high = own ?? river.others.get(ri);
      if (high && kind !== 6 && kind !== 7) this.addHigh(high.pts, high.y, w / 2);
      // (motor roads: primary .. service and links, 1-5 and 8)
      if (!((kind >= 1 && kind <= 5) || kind === 8)) continue;
      if (!own) this.addRoad(pts, w / 2, this.driveSegs, this.driveGrid, 1);
      // (what passes over a rail is no road through it)
      else for (let k = 0; k + 1 < own.y.length; k++) if (Math.min(own.y[k], own.y[k + 1]) < STOREY) this.addRoad([own.pts[k], own.pts[k + 1]], w / 2, this.driveSegs, this.driveGrid, 1);
    }
    for (let i = 0; i < rails.length; ) {
      const line = rails[i], n = rails[i + 1];
      const pts: P[] = [];
      for (let j = 0; j < n; j++) pts.push([rails[i + 2 + j * 2], rails[i + 3 + j * 2]]);
      i += 2 + n * 2;
      // Lines 5 and 9 (and the airport line) pass under the river in tunnels.
      if (line !== 1 && line !== 2 && line !== 4) continue;
      // (carried on to where the track on the land starts: 12-22 m from the water)
      for (const run of this.wetRuns(pts, 45, -24)) cand.push({ pts: run, hw: 3.0, rail: true, line });
    }
    // Rail tracks side by side make one double-track deck, centred between them.
    const railC = cand.filter((c) => c.rail);
    const used = new Set<number>();
    const merged: typeof cand = cand.filter((c) => !c.rail);
    railC.forEach((a, ia) => {
      if (used.has(ia)) return;
      used.add(ia);
      const La = lineOf(a.pts);
      const offs = [0];
      railC.forEach((b, ib) => {
        if (used.has(ib)) return;
        const m = b.pts[b.pts.length >> 1];
        const { d, side } = distToLine(La, m);
        if (d < 7) {
          used.add(ib);
          offs.push(d * side);
        }
      });
      const mid = (Math.min(...offs) + Math.max(...offs)) / 2;
      const pts = La.c.map((p, i): P => [p[0] + La.n[i][0] * mid, p[1] + La.n[i][1] * mid]);
      const tracks = offs.length > 1 ? offs.map((o) => o - mid) : [-2, 2];
      merged.push({ pts, hw: Math.max(5.2, (Math.max(...tracks) - Math.min(...tracks)) / 2 + 3.2), rail: true, line: a.line, tracks });
    });
    // Widest first; a deck lying mostly on a wider one already placed (a footway along a road,
    // the bus lane between two carriageways) is part of it.
    merged.sort((a, b) => b.hw - a.hw);
    // (a river bridge's: only the stretches that are, a footway comes down beyond the bank)
    const own = (c: (typeof cand)[number]): typeof cand => {
      const { pts, lift } = c;
      if (!lift) return [c];
      const out: typeof cand = [];
      // (beside it, not past its end: the next way starts where that one stops)
      const free = pts.map(([x, z], i) => !this.deckAt(x, z, -0.3, undefined, lift[i], true));
      if (free.every((f) => f)) return [c];
      for (let i = 0; i < pts.length; i++) {
        if (!free[i]) continue;
        let j = i;
        while (j + 1 < pts.length && free[j + 1]) j++;
        const a = Math.max(0, i - 1), b = Math.min(pts.length, j + 2);
        if (b - a > 1) out.push({ ...c, pts: pts.slice(a, b), lift: lift.slice(a, b) });
        i = j;
      }
      return out;
    };
    for (const c0 of merged) for (const c of own(c0)) {
      // (each end a little into the next piece: at a bend a joint would open like a fan)
      const over = (p: P, q: P): P => {
        const l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
        return [p[0] + ((p[0] - q[0]) / l) * 0.4, p[1] + ((p[1] - q[1]) / l) * 0.4];
      };
      const m = c.pts.length - 1;
      const L = lineOf(c.lift ? c.pts.map((p, i) => (i === 0 ? over(p, c.pts[1]) : i === m ? over(p, c.pts[m - 1]) : p)) : densify(c.pts, 6), false, 2);
      const lv = c.rail ? L.c.map(([x, z]) => levels.over(x, z)) : [];
      const up = c.rail && lv.some((y) => y > 1.5) ? liftOf(L, lv) : undefined;
      let inside = 0, total = 0;
      for (let i = 0; !up && !c.lift && i < L.c.length; i++) {
        total++;
        if (this.onDeck(L.c[i][0], L.c[i][1], -0.3, undefined, 0)) inside++;
      }
      if (total && inside / total > 0.6) continue;
      const mid = L.c[L.c.length >> 1];
      const style = c.rail ? (STYLES.find((s) => s.rail === c.line) ?? GENERIC_RAIL) : this.styleAt(mid, L, !!c.lift);
      const d: Deck = { L, hw: c.hw, style, rail: c.rail, tracks: c.tracks ?? [], up, lift: c.lift, pave: c.pave, piers: [], name: style.name };
      this.decks.push(d);
      if (!up) this.index(this.decks.length - 1);
      this.stats.bridges[style.name] = (this.stats.bridges[style.name] ?? 0) + 1;
    }
  }

  private styleAt(mid: P, L: Line, across = false): Style {
    for (const s of STYLES) if (s.at && !s.rail && Math.hypot(mid[0] - s.at[0], mid[1] - s.at[1]) < (s.r ?? 500)) return s;
    // Along a bank rather than across the river: a riverside expressway's viaduct.
    let maxd = 0;
    for (const p of L.c) maxd = Math.max(maxd, this.sdf(p[0], p[1]));
    const len = L.s[L.s.length - 1];
    return !across && maxd < 90 && len > 120 ? VIADUCT : GENERIC;
  }

  /** The stretches of a river bridge's profile that are off the ground or over the water. */
  private upRuns(pts: P[], y: number[]): { pts: P[]; lift: number[] }[] {
    const n = pts.length, on = y.map((h, i) => h > 0.1 || this.sdf(pts[i][0], pts[i][1]) > 0);
    const out: { pts: P[]; lift: number[] }[] = [];
    for (let i = 0; i < n; i++) {
      if (!on[i]) continue;
      let j = i;
      while (j + 1 < n && on[j + 1]) j++;
      const a = Math.max(0, i - 1), b = Math.min(n - 1, j + 1);
      // (points closer than half a metre would turn the section round)
      const keep: number[] = [];
      for (let k = a; k <= b; k++) {
        const q = keep.length ? pts[keep[keep.length - 1]] : null;
        if (!q || Math.hypot(pts[k][0] - q[0], pts[k][1] - q[1]) > 0.5) keep.push(k);
        else if (k === b && keep.length > 1) keep[keep.length - 1] = k;
      }
      if (keep.length > 1) out.push({ pts: keep.map((k) => pts[k]), lift: keep.map((k) => y[k]) });
      i = j;
    }
    return out;
  }

  /** Runs of a polyline over the river, joined across short gaps and carried onto the land. */
  private wetRuns(pts: P[], reach = 16, inland = -4): P[][] {
    const smp: { p: P; s: number; d: number }[] = [];
    let s = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(l / 2));
      for (let k = 0; k < n; k++) {
        const t = k / n;
        const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        smp.push({ p, s: s + l * t, d: this.sdf(p[0], p[1]) });
      }
      s += l;
    }
    if (pts.length) {
      const p = pts[pts.length - 1];
      smp.push({ p, s, d: this.sdf(p[0], p[1]) });
    }
    if (!smp.some((q) => q.d > 0)) return [];
    // wet intervals in arc length
    const iv: [number, number][] = [];
    for (let i = 0; i < smp.length; i++) {
      if (smp[i].d <= 0) continue;
      let j = i;
      while (j + 1 < smp.length && smp[j + 1].d > 0) j++;
      iv.push([smp[i].s, smp[j].s]);
      i = j;
    }
    const join: [number, number][] = [];
    for (const v of iv) {
      const last = join[join.length - 1];
      if (last && v[0] - last[1] < 30) last[1] = v[1];
      else join.push([v[0], v[1]]);
    }
    const out: P[][] = [];
    for (const [a0, b0] of join) {
      if (b0 - a0 < 2) continue;
      // onto the land until well past the bank top (or `reach` m)
      let a = a0, b = b0;
      for (const q of smp) if (q.s < a0 && q.s >= a0 - reach && q.d > inland) a = Math.min(a, q.s);
      for (const q of smp) if (q.s > b0 && q.s <= b0 + reach && q.d > inland) b = Math.max(b, q.s);
      a = Math.max(0, a - 2);
      b = Math.min(s, b + 2);
      out.push(subLine(pts, a, b));
    }
    return out;
  }

  // -------------------------------------------------------------------------------------------
  // Banks

  private async buildBanks() {
    const atMouth = (L: Line, i: number) => {
      if (!this.streamAt) return false;
      const [ax, az] = L.c[i], [bx, bz] = L.c[i + 1], n = Math.ceil((L.s[i + 1] - L.s[i]) / 4);
      let is = false;
      for (let k = 0; k <= n; k++)
        for (const d of [-0.5, 8, 18]) {
          const x = ax + ((bx - ax) * k) / n + L.n[i][0] * d, z = az + ((bz - az) * k) / n + L.n[i][1] * d;
          if (Number.isNaN(this.streamAt(x, z))) continue;
          is = true;
          const b = this.mouthBox;
          this.mouthBox = [Math.min(b[0], x - 60), Math.min(b[1], z - 60), Math.max(b[2], x + 60), Math.max(b[3], z + 60)];
        }
      return is;
    };
    let mouth: [Geo, Geo, Geo, Geo, Geo] | null = null;
    const low = Q.id === 'low';
    const conc = triMat(concreteTexture(), 0xd6d3cb, 0.25);
    const revet = triMat(revetmentTexture(), 0xffffff, 0.5);
    const walkM = triMat(concreteTexture(), 0xc2beb4, 0.3);
    const rail = railMat(0x8d9296);
    const handM = new THREE.MeshStandardMaterial({ color: 0x9a9fa3, roughness: 0.4, metalness: 0.7 });
    // The section (d into the river, y): coping, slope, walk, steps, bed.
    const yW = Y_WATER;
    const top = -0.15, walkY = -6.2;
    const coping: [number, number][] = [[-0.7, 0.03], [0.8, 0.03], [0.86, top]];
    const slope: [number, number][] = [[0.86, top], [0.86 + (top - walkY) * 2, walkY]];
    const d0 = slope[1][0];
    const walk: [number, number][] = [[d0, walkY], [d0 + 3, walkY]];
    const steps: [number, number][] = [[d0 + 3, walkY]];
    let d = d0 + 3, y = walkY;
    if (!low) {
      for (let k = 0; k < 4; k++) {
        steps.push([d, y - 0.55]);
        y -= 0.55;
        steps.push([d + 0.6, y]);
        d += 0.6;
      }
    } else {
      steps.push([d + 2.4, y - 2.2]);
      d += 2.4;
      y -= 2.2;
    }
    const bed: [number, number][] = [[d, y], [d, yW - 0.6], [d + 6, BED]];
    const RAIL_D = 0.3;
    const chunks: { geo: [Geo, Geo, Geo, Geo, Geo]; n: number }[] = [];
    let cur = { geo: [new Geo(), new Geo(), new Geo(), new Geo(), new Geo()] as [Geo, Geo, Geo, Geo, Geo], n: 0 };
    const flush = () => {
      if (cur.n) chunks.push(cur);
      cur = { geo: [new Geo(), new Geo(), new Geo(), new Geo(), new Geo()], n: 0 };
    };
    for (let b = 0; b < this.doc.banks.length; b++) {
      const flat = this.doc.banks[b];
      const closed = this.doc.closed[b];
      const pts: P[] = [];
      for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
      const L = lineOf(pts, closed, 3);
      this.stats.banks++;
      // pieces of about 400 m (frustum culling)
      let i0 = 0;
      while (i0 < L.c.length - 1) {
        let i1 = i0 + 1;
        const own = atMouth(L, i0);
        while (i1 < L.c.length - 1 && L.s[i1] - L.s[i0] < 400 && atMouth(L, i1) === own) i1++;
        if (own) mouth ??= [new Geo(), new Geo(), new Geo(), new Geo(), new Geo()];
        const [gC, gS, gW, gR, gH] = own ? mouth! : cur.geo;
        sweep(gC, L, () => coping, false, true, 0.5, 0.5, i0, i1);
        sweep(gS, L, () => slope, false, true, 0.5, 0.5, i0, i1);
        sweep(gW, L, () => walk, false, true, 0.5, 0.5, i0, i1);
        sweep(gC, L, () => steps, false, true, 0.5, 0.5, i0, i1);
        sweep(gC, L, () => bed, false, true, 0.25, 0.25, i0, i1);
        // the guard rail on the coping, broken where a bridge crosses; its collision boxes
        let run: number[] = [];
        const flushRun = () => {
          if (run.length >= 2) {
            const sub: Line = { c: run.map((k) => L.c[k]), n: run.map((k) => L.n[k]), s: run.map((k) => L.s[k]) };
            sweep(gR, sub, () => [[RAIL_D, 0.03], [RAIL_D, 1.1]], false, true, 0.5, 1 / 1.07);
            sweep(gH, sub, () => [[RAIL_D - 0.03, 1.1], [RAIL_D + 0.03, 1.1], [RAIL_D + 0.03, 1.05]], false, true, 1, 1);
          }
          run = [];
        };
        for (let i = i0; i <= i1; i++) {
          const [cx, cz] = L.c[i], [nx, nz] = L.n[i];
          const x = cx + nx * RAIL_D, z = cz + nz * RAIL_D;
          // (and where a road runs down over the bank: a ramp to the riverside; a rail across it
          // was a wall in the lane; and a landing's open bank)
          if (this.onDeck(x, z, 0.4, undefined, 0) || this.dockGap(x, z) || this.driveAt(x, z, 0.6)) {
            flushRun();
            continue;
          }
          if (run.length) {
            const k = run[run.length - 1];
            const ax = L.c[k][0] + L.n[k][0] * RAIL_D, az = L.c[k][1] + L.n[k][1] * RAIL_D;
            // a segment that runs into a deck is split at the deck's edge
            // (as high as the rail drawn: low enough to vault over onto the slope)
            this.wall(ax, az, x, z, 0.15, 1.15);
            noteRailing(ax, az, x, z, nx, nz);
          }
          run.push(i);
        }
        flushRun();
        if (!own) cur.n += i1 - i0;
        if (cur.n > 600) flush();
        i0 = i1;
      }
    }
    flush();
    const mats = [conc, revet, walkM, rail, handM];
    const group = (geo: Geo[]) => {
      const g = new THREE.Group();
      geo.forEach((q, k) => q.idx.length && g.add(new THREE.Mesh(q.build(), mats[k])));
      g.children.forEach((m) => ((m as THREE.Mesh).receiveShadow = true));
      return g;
    };
    if (mouth) {
      const shut = group(mouth), at = this.streamAt!;
      const sky = (x: number, y: number, z: number) => {
        const h = at(x, z);
        return (Number.isNaN(h) ? 5 : h) - y;
      };
      const b = this.mouthBox, far = (x: number, z: number, l: number) => (x < b[0] + 40 - l || z < b[1] + 40 - l || x > b[2] - 40 + l || z > b[3] - 40 + l ? 1 : 0);
      for (const g of mouth as Geo[]) {
        const job = cutTris([[g.pos, 3], [g.nrm, 3], [g.uv, 2]], g.idx, sky, far, 2);
        for (let n = 0; ; n++) {
          const r = job.next();
          if (r.done) {
            g.idx = r.value;
            break;
          }
          if (n % 8 === 7) await idle();
        }
      }
      this.mouths = { shut, open: group(mouth) };
      this.mouths.open.visible = false;
      this.group.add(shut, this.mouths.open);
    }
    for (const c of chunks) {
      const [gC, gS, gW, gR, gH] = c.geo;
      const g = group(c.geo);
      this.stats.bankVerts += gC.count + gS.count + gW.count + gR.count + gH.count;
      this.group.add(g);
    }
  }

  /** A collision box along a to b (thickness 2 hw, height h), split where it crosses a deck. */
  private wall(ax: number, az: number, bx: number, bz: number, hw: number, h: number) {
    const l = Math.hypot(bx - ax, bz - az);
    if (l < 0.05) return;
    const n = Math.max(1, Math.ceil(l / 0.5));
    let s0 = -1;
    const emit = (t0: number, t1: number) => {
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const ll = Math.hypot(x1 - x0, z1 - z0);
      if (ll < 0.05) return;
      this.obstacles.push((x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0), hw, ll / 2 + 0.12, h);
    };
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
      const free = !this.onDeck(px, pz, 0.2, undefined, 0) && !this.driveAt(px, pz, 0.6) && !(this.mouthFloor(px, pz) < 0.02);
      if (free && s0 < 0) s0 = t;
      if ((!free || k === n) && s0 >= 0) {
        emit(s0, free ? t : Math.max(s0, t - 1 / n));
        s0 = -1;
      }
    }
  }

  // -------------------------------------------------------------------------------------------
  // Water

  private buildWater() {
    const f = this.field;
    const SQ = 50;
    const [bx0, bz0, bx1, bz1] = this.doc.box;
    const nx = Math.ceil((bx1 - bx0) / SQ), nz = Math.ceil((bz1 - bz0) / SQ);
    const chunks = new Map<string, Geo>();
    const step = f.cell, mouth = new Geo();
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x0 = bx0 + i * SQ, z0 = bz0 + j * SQ;
        let wet = false;
        for (let z = z0; z <= z0 + SQ && !wet; z += step) for (let x = x0; x <= x0 + SQ && !wet; x += step) if (f.sdf(x, z) > -3) wet = true;
        if (!wet) continue;
        const key = `${Math.floor(x0 / 1000)},${Math.floor(z0 / 1000)}`;
        let g = chunks.get(key);
        if (!g) chunks.set(key, (g = new Geo()));
        // (at a stream's mouth its own water goes on where the river's ends)
        if ([0, 0.5, 1].some((u) => [0, 0.5, 1].some((v) => !Number.isNaN(this.mouthFloor(x0 + SQ * u, z0 + SQ * v))))) g = mouth;
        const a = g.vert(x0, Y_WATER, z0, 0, 1, 0, x0, z0);
        const b = g.vert(x0 + SQ, Y_WATER, z0, 0, 1, 0, x0 + SQ, z0);
        const c = g.vert(x0, Y_WATER, z0 + SQ, 0, 1, 0, x0, z0 + SQ);
        const d = g.vert(x0 + SQ, Y_WATER, z0 + SQ, 0, 1, 0, x0 + SQ, z0 + SQ);
        g.quad(a, b, c, d, [0, 1, 0]);
      }
    const m = waterMat(f, this.tex, this.doc.box);
    if (mouth.count) {
      const job = cutTris([[mouth.pos, 3], [mouth.nrm, 3], [mouth.uv, 2]], mouth.idx, (x, _y, z) => f.sdf(x, z) + 1, (x, z, l) => (f.sdf(x, z) > l ? 1 : f.sdf(x, z) < -2 - l ? -1 : 0), 6);
      for (let r = job.next(); ; r = job.next())
        if (r.done) {
          mouth.idx = r.value;
          break;
        }
      chunks.set('mouth', mouth);
    }
    for (const g of chunks.values()) {
      if (!g.count) continue;
      const mesh = new THREE.Mesh(g.build(), m);
      // after the ground: what it hides is rejected by depth before the water shader runs
      mesh.renderOrder = 2;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      mirror?.addWater(mesh, Y_WATER);
    }
    // Where the river runs out of the box (the map's far east and west), a dark wall closes the
    // cut so the ground's edge does not show the sky through it.
    const wall = new Geo();
    for (const xEdge of [bx0 + 2, bx1 - 2]) {
      let z = bz0, inRun = -1;
      for (; z <= bz1; z += 2) {
        const w = f.sdf(xEdge, z) > -0.5;
        if (w && inRun < 0) inRun = z;
        if ((!w || z + 2 > bz1) && inRun >= 0) {
          const a = wall.vert(xEdge, 0.02, inRun, 1, 0, 0, inRun, 0), b = wall.vert(xEdge, BED, inRun, 1, 0, 0, inRun, 12);
          const c = wall.vert(xEdge, 0.02, z, 1, 0, 0, z, 0), d = wall.vert(xEdge, BED, z, 1, 0, 0, z, 12);
          wall.quad(a, b, c, d, [xEdge < 0 ? 1 : -1, 0, 0]);
          inRun = -1;
        }
      }
    }
    if (wall.count) this.group.add(new THREE.Mesh(wall.build(), triMat(concreteTexture(), 0x4a4d4f, 0.25, { side: THREE.DoubleSide })));
  }

  // -------------------------------------------------------------------------------------------
  // Bridges

  private buildBridges(parkPiers: Float32Array) {
    const concM = triMat(concreteTexture(), 0xcfcac0, 0.22);
    const paveM = triMat(concreteTexture(), 0xb9b5ab, 0.5);
    const steelMats = new Map<number, THREE.MeshStandardMaterial>();
    const steelOf = (c: number) => {
      let m = steelMats.get(c);
      if (!m) steelMats.set(c, (m = triMat(steelTexture(), c, 0.3, { roughness: 0.55, metalness: 0.25 })));
      return m;
    };
    const geoOf = new Map<THREE.Material, Geo>();
    const G = (m: THREE.Material) => {
      let g = geoOf.get(m);
      if (!g) geoOf.set(m, (g = new Geo()));
      return g;
    };
    const ballastM = new THREE.MeshStandardMaterial({ map: ballastTexture(), roughness: 0.95 });
    const railSteel = new THREE.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.35, metalness: 0.8 });
    const guardMats = new Map<number, THREE.MeshStandardMaterial>();
    const guardOf = (c: number) => {
      let m = guardMats.get(c);
      if (!m) guardMats.set(c, (m = railMat(c)));
      return m;
    };
    // Pier parts: instanced unit cylinders and boxes (scaled), steel members.
    type Inst = { m: THREE.Matrix4; c?: THREE.Color };
    const cyl: Inst[] = [], box: Inst[] = [], mem: Inst[] = [];
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const put = (list: Inst[], x: number, y0: number, y1: number, z: number, sx: number, sz: number, yaw: number) => {
      q.setFromAxisAngle(up, yaw);
      list.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, (y0 + y1) / 2, z), q, new THREE.Vector3(sx, y1 - y0, sz)) });
    };
    const member = (a: THREE.Vector3, b: THREE.Vector3, w: number, color: number) => {
      const d = b.clone().sub(a);
      const l = d.length();
      const qq = new THREE.Quaternion().setFromUnitVectors(up, d.divideScalar(l));
      mem.push({ m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), qq, new THREE.Vector3(w, l, w)), c: new THREE.Color(color) });
    };

    for (const deck of this.decks) {
      const { L, hw, style } = deck;
      const S = L.s, n = L.c.length;
      const len = S[n - 1];
      // the wet stretch and the piers along it
      let w0 = -1, w1 = -1;
      for (let i = 0; i < n; i++) if (this.sdf(L.c[i][0], L.c[i][1]) > 1) (w0 = w0 < 0 ? S[i] : w0), (w1 = S[i]);
      const piers: number[] = [];
      if (w0 >= 0 && w1 - w0 > 14) {
        const k = Math.max(1, Math.round((w1 - w0) / style.span));
        const sp = (w1 - w0) / k;
        for (let j = 1; j < k; j++) piers.push(w0 + sp * j);
        if (k === 1) piers.push((w0 + w1) / 2);
      }
      deck.piers = piers;
      const spanHalf = Math.max(10, (piers.length > 1 ? piers[1] - piers[0] : style.span) / 2);
      const depthAt = (s: number) => {
        if (style.girder !== 'haunch' || !piers.length) return style.depth;
        let dm = Infinity;
        for (const p of piers) dm = Math.min(dm, Math.abs(s - p));
        const t = Math.min(1, dm / spanHalf);
        return style.depth + ((style.depthPier ?? style.depth * 2) - style.depth) * (1 - t) * (1 - t);
      };
      // deck section (counter-clockwise in (o, y)): slab with edge beams, girders below
      const edgeH = deck.rail ? 0.9 : 0.75;
      const slab: [number, number][] = [[-hw, -edgeH], [hw, -edgeH], [hw, DECK_TOP], [-hw, DECK_TOP]];
      // (a raised rail deck: the whole section so much higher)
      // (a road bridge: so much higher at every sample, level across whatever the land does)
      const up1 = deck.lift, sample = new Map(up1 ? S.map((s, i) => [s, i]) : []);
      const lift =
        deck.up ??
        (up1
          ? (s: number) => {
              let i = 0;
              while (i + 2 < n && S[i + 1] < s) i++;
              return up1[i] + ((up1[i + 1] - up1[i]) * Math.max(0, Math.min(1, (s - S[i]) / (S[i + 1] - S[i] || 1))));
            }
          : () => 0);
      const at0 = (s: number, sec: [number, number][]): [number, number][] => {
        if (deck.up) return sec.map(([o, y]) => [o, y + lift(s)]);
        if (!up1) return sec;
        const i = sample.get(s)!, h = up1[i], [cx, cz] = L.c[i], [nx, nz] = L.n[i];
        return sec.map(([o, y]) => [o, y + h + leanAt(cx, cz, cx + nx * o, cz + nz * o, h)]);
      };
      sweep(G(concM), L, (i) => at0(S[i], slab), true, false, 0.25, 0.25);
      // (where the deck comes down on land the girder ends in it: it does not hang into a cutting beside)
      const girderAt = (i: number) => {
        const D = depthAt(S[i]);
        return up1 && this.sdf(L.c[i][0], L.c[i][1]) < -1 ? Math.min(D, Math.max(edgeH + 0.02, up1[i] + 0.3)) : D;
      };
      const steel = style.paint !== undefined ? steelOf(style.paint) : null;
      const gm = steel ?? concM;
      if (style.girder === 'plate') {
        const ng = Math.max(2, Math.round((hw * 2) / 3.2));
        for (let k = 0; k < ng; k++) {
          const o = -hw + 1.0 + ((hw * 2 - 2) * k) / (ng - 1);
          sweep(G(gm), L, (i) => {
            const D = girderAt(i);
            return at0(S[i], [[o - 0.25, -D], [o + 0.25, -D], [o + 0.25, -edgeH], [o - 0.25, -edgeH]]);
          }, true, false, 0.2, 0.2);
        }
      } else {
        // one box (two on a wide deck), inclined webs
        const boxes = hw > 9 ? [-hw * 0.48, hw * 0.48] : [0];
        const bw = hw > 9 ? hw * 0.3 : hw * 0.55;
        for (const o of boxes)
          sweep(G(gm), L, (i) => {
            const D = girderAt(i);
            return at0(S[i], [[o - bw * 0.78, -D], [o + bw * 0.78, -D], [o + bw, -edgeH], [o - bw, -edgeH]]);
          }, true, false, 0.2, 0.2);
      }
      // open ends over the water: close them
      for (const [i, dir] of [[0, -1], [n - 1, 1]] as [number, number][]) {
        // (a raised rail deck runs on into the line's viaduct, or its next piece)
        if (deck.up) continue;
        const [cx, cz] = L.c[i], [nx, nz] = L.n[i];
        // the next way of the same road goes on from here (a joint mid-river): no end, no barrier
        const ox = cx - nz * dir * 2, oz = cz + nx * dir * 2;
        const h = up1 ? up1[i] : 0;
        if (this.onDeck(ox, oz, 0, deck, h)) continue;
        const goesOn = !deck.rail && this.roadAt(ox, oz);
        const s = this.sdf(cx, cz);
        if (s > -1 || h > 0.3) cap(G(concM), L, i, at0(S[i], slab), dir);
        // a barrier only where the deck stops well out over the water; by the bank the road runs on
        if (s > 3 && !goesOn && h < CORE_WALL) this.obstacles.push(...boxAlong(cx - nx * hw, cz - nz * hw, cx + nx * hw, cz + nz * hw, 0.3, 1.6));
      }
      // parapets: a concrete upstand and a guard rail on both edges, over the water and the bank
      const g = guardOf(style.guard);
      for (const side of [-1, 1]) {
        const o = side * (hw - 0.2);
        let run: number[] = [];
        const flushRun = () => {
          if (run.length >= 2) {
            const sub: Line = { c: run.map((k) => L.c[k]), n: run.map((k) => L.n[k]), s: run.map((k) => S[k]) };
            sweep(G(concM), sub, (i) => at0(sub.s[i], [[o - 0.2, DECK_TOP], [o + 0.2, DECK_TOP], [o + 0.2, 0.5], [o - 0.2, 0.5]]), true, false, 0.5, 0.5);
            sweep(G(g), sub, (i) => at0(sub.s[i], [[o + 0.1 * side, 0.5], [o + 0.1 * side, 1.25]]), false, true, 0.5, 1 / 0.75);
            // the pavement, where the street's own (kta_core::kerb) stays below
            if (up1 && deck.pave)
              for (let a = 0; a < run.length; a++) {
                if (up1[run[a]] <= 0.3) continue;
                let b = a;
                while (b + 1 < run.length && up1[run[b + 1]] > 0.3) b++;
                const e0 = side * deck.pave, e1 = side * (hw - 0.3);
                if (b > a) sweep(G(paveM), sub, (i) => at0(sub.s[i], side > 0 ? [[e0, DECK_TOP], [e1, DECK_TOP], [e1, 0.12], [e0, 0.12]] : [[e1, DECK_TOP], [e0, DECK_TOP], [e0, 0.12], [e1, 0.12]]), true, false, 0.5, 0.5, a, b);
                a = b;
              }
            for (let k = 0; !deck.up && k + 1 < run.length; k++) {
              const a = run[k], b = run[k + 1];
              // (higher up the edge is the core's wall)
              if (up1 && Math.min(up1[a], up1[b]) > CORE_WALL) continue;
              this.obstacles.push(...boxAlong(L.c[a][0] + L.n[a][0] * o, L.c[a][1] + L.n[a][1] * o, L.c[b][0] + L.n[b][0] * o, L.c[b][1] + L.n[b][1] * o, 0.22, 1.3));
            }
          }
          run = [];
        };
        // just outside the edge, t of the way from sample k to the next
        const outside = (k: number, t: number, past = 0.6) => {
          const j = Math.min(n - 1, k + 1), off = o + side * past;
          const nx = L.n[k][0] + (L.n[j][0] - L.n[k][0]) * t, nz = L.n[k][1] + (L.n[j][1] - L.n[k][1]) * t;
          return [L.c[k][0] + (L.c[j][0] - L.c[k][0]) * t + nx * off, L.c[k][1] + (L.c[j][1] - L.c[k][1]) * t + nz * off];
        };
        for (let i = 0; i < n; i++) {
          if (deck.up) {
            run.push(i);
            continue;
          }
          // stop where another deck joins (a ramp merging; looked for half a sample either side,
          // a footway is narrower than the 6 m between samples), or well inland
          let other = false;
          for (const t of [-0.5, -0.25, 0, 0.25, 0.5]) {
            if ((t < 0 && i === 0) || (t > 0 && i === n - 1)) continue;
            const [x, z] = t < 0 ? outside(i - 1, 1 + t) : outside(i, t);
            if (this.onDeck(x, z, 0, deck, up1 ? up1[i] : 0)) {
              other = true;
              break;
            }
            // another road's carriageway crossing the parapet line (a ramp joining, a road
            // under the approach span: the core's walls have no height, so it was a wall there)
            const [ex, ez] = t < 0 ? outside(i - 1, 1 + t, 0) : outside(i, t, 0);
            if ((!(up1 && up1[i] >= STOREY) && this.driveAt(ex, ez, 0.3)) || (up1 && (this.highAt(ex, ez, up1[i]) || (deck.pave && this.highAt(...(outside(i, 0, -2.2) as P), up1[i]))))) {
              other = true;
              break;
            }
          }
          if (other || (!(up1 && up1[i] > 0.3) && this.sdf(L.c[i][0] + L.n[i][0] * o, L.c[i][1] + L.n[i][1] * o) < -1.5)) {
            flushRun();
            continue;
          }
          run.push(i);
        }
        flushRun();
      }
      // rail decks: ballast, rails
      if (deck.rail) {
        for (const t of deck.tracks.length ? deck.tracks : [0]) {
          sweep(G(ballastM), L, (i) => at0(S[i], [[t - 1.6, 0.25], [t + 1.6, 0.25]]), false, true, 0.25, 1 / 2.5 * (2.5 / 3.2));
          for (const r of [-0.72, 0.72]) sweep(G(railSteel), L, (i) => at0(S[i], [[t + r - 0.04, 0.25], [t + r + 0.04, 0.25], [t + r + 0.04, 0.42], [t + r - 0.04, 0.42]]), true, false, 1, 1);
        }
        if (style.catenary) {
          for (let s = 20; s < len - 10; s += 50) {
            const { p, nn, yaw } = at(L, s);
            if (this.sdf(p[0], p[1]) < -2) continue;
            for (const sd of [-1, 1]) put(box, p[0] + nn[0] * sd * (hw - 0.5), 0.5 + lift(s), 7.2 + lift(s), p[1] + nn[1] * sd * (hw - 0.5), 0.35, 0.35, yaw);
            q.setFromAxisAngle(up, yaw);
            box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], 6.9 + lift(s), p[1]), q, new THREE.Vector3(hw * 2 - 0.6, 0.35, 0.3)) });
          }
        }
        if (style.truss) this.truss(deck, member, style.paint ?? 0x5c9e86);
      }
      // piers
      for (const s of piers) {
        const { p, nn, yaw } = at(L, s);
        const D = depthAt(s);
        const soff = lift(s) - D;
        const W = hw * 2;
        {
          // the footing at the water line, for swimmers and boats
          const r = Math.max(0.8, Math.min(1.35, hw * 0.11)) * 1.7;
          const [ha, hb] =
            style.pier === 'twin' ? [hw < 5 ? r : hw * 0.5 + r, r] : style.pier === 'tee' ? [1.6, 1.1] : style.pier === 'vee' ? [2.1, 1.5] : style.pier === 'wall' ? [W * 0.575, 4.5] : [W * 0.2, 1.4];
          this.piers.push({ x: p[0], z: p[1], ax: nn[0], az: nn[1], ha, hb });
        }
        if (style.pier === 'twin') {
          const r = Math.max(0.8, Math.min(1.35, hw * 0.11));
          const cols = hw < 5 ? [0] : [-hw * 0.5, hw * 0.5];
          q.setFromAxisAngle(up, yaw);
          box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], soff - 0.8, p[1]), q, new THREE.Vector3(W * 0.9, 1.6, 2.4)) });
          for (const o of cols) {
            const x = p[0] + nn[0] * o, z = p[1] + nn[1] * o;
            put(cyl, x, BED, soff - 1.6, z, r, r, 0);
            put(cyl, x, Y_WATER - 0.8, Y_WATER + 0.5, z, r * 1.7, r * 1.7, 0);
          }
        } else if (style.pier === 'tee') {
          q.setFromAxisAngle(up, yaw);
          box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], soff - 0.9, p[1]), q, new THREE.Vector3(W * 0.82, 1.8, 2.2)) });
          // an oval column, wider across the deck
          const m = new THREE.Matrix4().compose(new THREE.Vector3(p[0], (BED + soff - 1.8) / 2, p[1]), q, new THREE.Vector3(Math.min(3.2, W * 0.18), soff - 1.8 - BED, 1.4));
          cyl.push({ m });
          put(cyl, p[0], Y_WATER - 0.8, Y_WATER + 0.4, p[1], 3.2, 2.2, yaw);
        } else if (style.pier === 'vee') {
          // two inclined legs from a footing to under the girder's edges
          const foot = new THREE.Vector3(p[0], Y_WATER + 0.4, p[1]);
          for (const sd of [-1, 1]) {
            const a = new THREE.Vector3(p[0] + nn[0] * sd * 1.2, Y_WATER + 0.4, p[1] + nn[1] * sd * 1.2);
            const b = new THREE.Vector3(p[0] + nn[0] * sd * hw * 0.42, soff, p[1] + nn[1] * sd * hw * 0.42);
            const d = b.clone().sub(a);
            const l = d.length();
            const qq = new THREE.Quaternion().setFromUnitVectors(up, d.divideScalar(l));
            const tw = new THREE.Quaternion().setFromAxisAngle(up, yaw);
            box.push({ m: new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), qq.multiply(tw), new THREE.Vector3(1.4, l, 2.6)) });
          }
          put(cyl, foot.x, BED, Y_WATER + 0.5, foot.z, 4.2, 3.0, yaw);
        } else if (style.pier === 'wall') {
          q.setFromAxisAngle(up, yaw);
          box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], (BED + soff) / 2, p[1]), q, new THREE.Vector3(W * 0.62, soff - BED, 3.4)) });
          box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], Y_WATER - 0.2, p[1]), q, new THREE.Vector3(W * 1.15, 0.9, 9)) });
        } else {
          // oval caisson with a cap
          q.setFromAxisAngle(up, yaw);
          cyl.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], (BED + soff - 0.8) / 2, p[1]), q, new THREE.Vector3(W * 0.4, soff - 0.8 - BED, 2.8)) });
          box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], soff - 0.4, p[1]), q, new THREE.Vector3(W * 0.86, 0.8, 3.4)) });
        }
        this.stats.piers++;
      }
    }
    // The piers on the land, where the core has their feet (Levels::piers): a cap beam under the
    // girders and one column, or two under a wide deck.
    for (let i = 0; i + 5 < parkPiers.length; i += 6) {
      const [x, z, dx, dz, half, h] = [0, 1, 2, 3, 4, 5].map((k) => parkPiers[i + k]);
      if (this.sdf(x, z) > -1.5) continue;
      const d = this.deckAt(x, z, 0, undefined, h);
      const top = h - (d ? d.style.depth : 1.4);
      if (top < 1.5) continue;
      const nx = dz, nz = -dx, yaw = Math.atan2(dx, dz);
      q.setFromAxisAngle(up, yaw);
      box.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, top - 0.6, z), q, new THREE.Vector3(half * 1.75, 1.2, 2.2)) });
      for (const f of half > 7 ? [-0.5, 0.5] : [0]) {
        put(cyl, x + nx * half * f, -0.4, top - 1.1, z + nz * half * f, 0.9, 0.9, 0);
        put(cyl, x + nx * half * f, -0.4, 0.25, z + nz * half * f, 1.2, 1.2, 0);
      }
      this.stats.piers++;
    }
    // In pieces by map cell (render/lean.ts): every deck of the river as one mesh, and every pier
    // as one instanced mesh, were drawn whole in every frame and shadow pass from anywhere.
    for (const [m, g] of geoOf) {
      for (const piece of splitByCell(g.build())) {
        dropAfterUpload(piece);
        const mesh = new THREE.Mesh(piece, m);
        mesh.castShadow = mesh.receiveShadow = true;
        this.group.add(mesh);
      }
    }
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Inst[]) => {
      for (const im of instancedByCell(geo, mat, list)) {
        im.castShadow = im.receiveShadow = true;
        this.group.add(im);
      }
    };
    // The piers get their own copy of the deck concrete: one material drawn by both plain and
    // instanced meshes swaps three.js programs (and redoes the program lookup) twice a frame.
    const concI = concM.clone();
    concI.onBeforeCompile = concM.onBeforeCompile;
    inst(new THREE.CylinderGeometry(1, 1, 1, 20, 1), concI, cyl);
    inst(new THREE.BoxGeometry(1, 1, 1), concI, box);
    inst(new THREE.BoxGeometry(1, 1, 1), triMat(steelTexture(), 0xffffff, 0.5, { roughness: 0.55, metalness: 0.25 }), mem);
  }

  /** Warren through-truss with a camel-back top chord over each span of a rail deck. */
  private truss(deck: Deck, member: (a: THREE.Vector3, b: THREE.Vector3, w: number, c: number) => void, color: number) {
    const { L, hw } = deck;
    const len = L.s[L.s.length - 1];
    // spans between the piers and the deck's wet ends
    let w0 = 0, w1 = len;
    for (let i = 0; i < L.c.length; i++) if (this.sdf(L.c[i][0], L.c[i][1]) > -1) { w0 = L.s[i]; break; }
    for (let i = L.c.length - 1; i >= 0; i--) if (this.sdf(L.c[i][0], L.c[i][1]) > -1) { w1 = L.s[i]; break; }
    const ends = [w0, ...deck.piers, w1];
    const o = hw - 0.4;
    const P3 = (s: number, side: number, y: number) => {
      const { p, nn } = at(L, s);
      return new THREE.Vector3(p[0] + nn[0] * side * o, y + (deck.up?.(s) ?? 0), p[1] + nn[1] * side * o);
    };
    for (let k = 0; k + 1 < ends.length; k++) {
      const a = ends[k], b = ends[k + 1];
      const span = b - a;
      if (span < 12) continue;
      const np = Math.max(4, Math.round(span / 7.5));
      const H = (t: number) => 0.25 + 6.5 + 3.5 * Math.sin(Math.PI * t);
      for (const side of [-1, 1]) {
        for (let j = 0; j < np; j++) {
          const t0 = j / np, t1 = (j + 1) / np, tm = (j + 0.5) / np;
          const b0 = P3(a + span * t0, side, 0.25), b1 = P3(a + span * t1, side, 0.25);
          const tp = P3(a + span * tm, side, H(tm));
          member(b0, tp, 0.42, color);
          member(tp, b1, 0.42, color);
          member(b0, b1, 0.55, color); // bottom chord
          if (j + 1 < np) {
            const tn = P3(a + span * ((j + 1.5) / np), side, H((j + 1.5) / np));
            member(tp, tn, 0.6, color); // top chord
          }
        }
        // end posts
        member(P3(a, side, 0.25), P3(a + span * (0.5 / np), side, H(0.5 / np)), 0.6, color);
      }
      // top lateral bracing and portals
      for (let j = 0; j < np; j++) {
        const tm = (j + 0.5) / np;
        member(P3(a + span * tm, -1, H(tm)), P3(a + span * tm, 1, H(tm)), 0.3, color);
      }
    }
  }

  // -------------------------------------------------------------------------------------------
  // Low islands (밤섬, 서래섬, sandbars): wooded mounds just above the water.

  private buildIslands() {
    const m = triMat(willowTexture(), 0xffffff, 0.12, { roughness: 0.95 });
    const crownM = triMat(willowTexture(), 0xc8d6b0, 0.3, { roughness: 0.9 });
    // on the season (render/seasonveg.ts): willows green first in spring and stand bare in winter;
    // the island grass browns in winter
    vegTint(crownM, willowTint());
    vegTint(m, (s) => {
      const g = s.grass, k = g < 0 ? -g * 0.8 : g;
      const to = g < 0 ? [1.35, 1.05, 0.6] : [0.9, 1.08, 0.85];
      return [1 + (to[0] - 1) * k, 1 + (to[1] - 1) * k, 1 + (to[2] - 1) * k];
    });
    const trunkM = triMat(concreteTexture(), 0x5a4c3e, 0.6);
    const crowns: THREE.Matrix4[] = [], trunks: THREE.Matrix4[] = [];
    const maxTrees = Q.id === 'low' ? 600 : 2600;
    const STEP = 5;
    for (const flat of this.doc.low) {
      const ring: P[] = [];
      for (let i = 0; i < flat.length; i += 2) ring.push([flat[i], flat[i + 1]]);
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [x, z] of ring) (x0 = Math.min(x0, x)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (z1 = Math.max(z1, z));
      this.isles.push({ ring, x0, z0, x1, z1 });
      x0 -= STEP * 2;
      z0 -= STEP * 2;
      const nx = Math.ceil((x1 + STEP * 2 - x0) / STEP) + 1, nz = Math.ceil((z1 + STEP * 2 - z0) / STEP) + 1;
      const H = new Float32Array(nx * nz), IN = new Uint8Array(nx * nz);
      for (let j = 0; j < nz; j++)
        for (let i = 0; i < nx; i++) {
          const x = x0 + i * STEP, z = z0 + j * STEP;
          const inside = pip(ring, x, z);
          const d = distRing(ring, x, z);
          const k = j * nx + i;
          IN[k] = inside ? 1 : 0;
          const rough = Math.sin(x * 0.11 + z * 0.07) * 0.25 + Math.sin(x * 0.031 - z * 0.05) * 0.35;
          H[k] = inside ? Y_WATER + Math.min(2.2, 0.15 + d * 0.12) + rough * Math.min(1, d / 10) : Y_WATER - 0.4 - Math.min(2.5, d * 0.15);
        }
      const g = new Geo();
      const vid = new Int32Array(nx * nz).fill(-1);
      const V = (i: number, j: number) => {
        const k = j * nx + i;
        if (vid[k] < 0) vid[k] = g.vert(x0 + i * STEP, H[k], z0 + j * STEP, 0, 1, 0, 0, 0);
        return vid[k];
      };
      for (let j = 0; j + 1 < nz; j++)
        for (let i = 0; i + 1 < nx; i++) {
          const k = j * nx + i;
          if (!(IN[k] | IN[k + 1] | IN[k + nx] | IN[k + nx + 1])) continue;
          g.quad(V(i, j), V(i + 1, j), V(i, j + 1), V(i + 1, j + 1), [0, 1, 0]);
        }
      if (!g.count) continue;
      const geo = g.build();
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, m);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.stats.islands++;
      // willows, about 9 m apart, kept off the edges
      let seed = (Math.abs(x0 * 13 + z0 * 7) | 0) + 1;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let z = z0; z < z1 + STEP * 2; z += 9)
        for (let x = x0; x < x1 + STEP * 2; x += 9) {
          if (crowns.length >= maxTrees) break;
          const px = x + (rnd() - 0.5) * 7, pz = z + (rnd() - 0.5) * 7;
          if (!pip(ring, px, pz) || distRing(ring, px, pz) < 3) continue;
          const i = Math.round((px - x0) / STEP), j = Math.round((pz - z0) / STEP);
          const y = H[Math.min(nz - 1, j) * nx + Math.min(nx - 1, i)];
          const s = 0.75 + rnd() * 0.6;
          const yaw = rnd() * 6.28;
          q0.setFromAxisAngle(UP, yaw);
          crowns.push(new THREE.Matrix4().compose(new THREE.Vector3(px, y + 4.2 * s, pz), q0, new THREE.Vector3(4.2 * s, 3.6 * s, 4.0 * s)));
          trunks.push(new THREE.Matrix4().compose(new THREE.Vector3(px, y + 1.4 * s, pz), q0, new THREE.Vector3(0.28 * s, 2.8 * s, 0.28 * s)));
        }
    }
    if (crowns.length) {
      const cg = new THREE.IcosahedronGeometry(1, 1);
      // drooping willow crowns: the lower half pulled in and down a little
      const p = cg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        if (y < 0) p.setXYZ(i, p.getX(i) * (1 + y * 0.15), y * 1.25, p.getZ(i) * (1 + y * 0.15));
      }
      cg.computeVertexNormals();
      // Far crowns (an 80-sided ball of a few pixels) go down to 20 sides, their trunks away: `detail`.
      const fg = new THREE.IcosahedronGeometry(1.06, 0);
      const items = crowns.map((m) => ({ m })), W = 256;
      const near = instancedByCell(cg, crownM, items, W), far = instancedByCell(fg, crownM, items, W);
      const wood = instancedByCell(new THREE.CylinderGeometry(1, 1.3, 1, 7), trunkM, trunks.map((m) => ({ m })), W);
      near.forEach((ci, i) => {
        ci.castShadow = ci.receiveShadow = far[i].receiveShadow = true;
        far[i].visible = false;
        this.group.add(ci, far[i], wood[i]);
        const c = ci.boundingSphere!;
        this.trees.push({ near: ci, far: far[i], wood: wood[i], x: c.center.x, z: c.center.z, r: c.radius });
      });
      this.stats.trees = crowns.length;
    }
  }

  // Buildings standing on the water (floating restaurants, ferry piers, 세빛섬): their walls carried
  // down to the water as a pontoon.
  private buildFloating(bld: Float32Array) {
    const g = new Geo();
    for (let i = 0; i < bld.length; ) {
      const n = bld[i];
      const pts: P[] = [];
      for (let j = 0; j < n; j++) pts.push([bld[i + 1 + j * 2], bld[i + 2 + j * 2]]);
      i += 1 + n * 2;
      if (n < 3) continue;
      let cx = 0, cz = 0;
      for (const [x, z] of pts) (cx += x), (cz += z);
      cx /= n;
      cz /= n;
      if (this.sdf(cx, cz) < 0.5) continue;
      // walls of the footprint, from the street level down into the water
      let area = 0;
      for (let k = 0; k < n; k++) area += pts[k][0] * pts[(k + 1) % n][1] - pts[(k + 1) % n][0] * pts[k][1];
      const sgn = area > 0 ? 1 : -1;
      let u = 0;
      for (let k = 0; k < n; k++) {
        const a = pts[k], b = pts[(k + 1) % n];
        const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        const nn: [number, number, number] = [(-dz / l) * sgn * -1, 0, (dx / l) * sgn * -1];
        const v0 = g.vert(a[0], 0.04, a[1], ...nn, u, 0), v1 = g.vert(a[0], Y_WATER - 0.5, a[1], ...nn, u, 2);
        u += l / 4;
        const v2 = g.vert(b[0], 0.04, b[1], ...nn, u, 0), v3 = g.vert(b[0], Y_WATER - 0.5, b[1], ...nn, u, 2);
        g.quad(v0, v1, v2, v3, nn);
      }
      this.stats.floating++;
    }
    if (g.count) this.group.add(new THREE.Mesh(g.build(), triMat(concreteTexture(), 0x7a7d80, 0.3, { side: THREE.DoubleSide })));
  }

  private buildStreaks(lamps: Float32Array, night: { value: number }) {
    const pick: P[] = [];
    for (let i = 0; i + 2 < lamps.length; i += 3) {
      const x = lamps[i], z = lamps[i + 1];
      if (this.sdf(x, z) > 2 && this.onDeck(x, z, 3)) pick.push([x, z]);
    }
    const max = Q.id === 'low' ? 0 : Q.id === 'ultra' ? 4000 : 2000;
    const list = pick.slice(0, max);
    if (!list.length) return;
    const geo = new THREE.PlaneGeometry(1, 1);
    const col = new Float32Array(list.length * 3);
    const m = streakMat();
    m.uniforms.tS.value = streakTexture();
    m.uniforms.uNight = night;
    m.uniforms.uTime = SURFACE.uTime;
    const im = new THREE.InstancedMesh(geo, m, list.length);
    const mm = new THREE.Matrix4();
    list.forEach(([x, z], i) => {
      mm.makeTranslation(x, Y_WATER + 0.03, z);
      im.setMatrixAt(i, mm);
      const warm = Math.sin(x * 0.37 + z * 0.11) > 0.3;
      col.set(warm ? [1.0, 0.72, 0.42] : [0.92, 0.95, 1.0], i * 3);
    });
    geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
    im.frustumCulled = false;
    im.renderOrder = 3;
    this.group.add(im);
    this.stats.streaks = list.length;
  }

  /** The low-detail filler city beyond the map must not stand in the river. */
  private cullFiller(scene: THREE.Scene) {
    const f = scene.getObjectByName('kta-skyline-filler') as THREE.InstancedMesh | undefined;
    if (!f) return;
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), qq = new THREE.Quaternion(), s = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < f.count; i++) {
      f.getMatrixAt(i, m);
      m.decompose(p, qq, s);
      const r = Math.hypot(s.x, s.z) / 2;
      if (this.sdf(p.x, p.z) > -r - 4) {
        m.compose(p, qq, new THREE.Vector3(0, 0, 0));
        f.setMatrixAt(i, m);
        n++;
      }
    }
    if (n) f.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------

const UP = new THREE.Vector3(0, 1, 0);
const q0 = new THREE.Quaternion();

function densify(pts: P[], max: number): P[] {
  const out: P[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.3) continue;
    const n = Math.max(1, Math.ceil(l / max));
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** The part of a polyline between arc lengths a and b. */
function subLine(pts: P[], a: number, b: number): P[] {
  const out: P[] = [];
  let s = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const s1 = s + l;
    if (s1 >= a && s <= b) {
      const t0 = Math.max(0, (a - s) / (l || 1)), t1 = Math.min(1, (b - s) / (l || 1));
      const A: P = [p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0];
      const B: P = [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1];
      if (!out.length) out.push(A);
      out.push(B);
    }
    s = s1;
  }
  return out;
}

/** Point, left normal and yaw at arc length s. */
function at(L: Line, s: number) {
  let i = 0;
  while (i + 2 < L.s.length && L.s[i + 1] < s) i++;
  const t = Math.max(0, Math.min(1, (s - L.s[i]) / (L.s[i + 1] - L.s[i] || 1)));
  const a = L.c[i], b = L.c[i + 1];
  const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
  const nn: P = [dz / l, -dx / l];
  return { p, nn, yaw: Math.atan2(dx, dz) };
}

/** How much higher a raised rail deck stands along L (levels at its points, NaN past the ends of
 *  the crossing: the nearest one's), its rails meeting render/railway.ts's (ballast 0.3 m up). */
function liftOf(L: Line, lv: number[]) {
  const y = lv.slice();
  for (let i = 1; i < y.length; i++) if (Number.isNaN(y[i])) y[i] = y[i - 1];
  for (let i = y.length - 2; i >= 0; i--) if (Number.isNaN(y[i])) y[i] = y[i + 1];
  return (s: number) => {
    let i = 0;
    while (i + 2 < L.s.length && L.s[i + 1] < s) i++;
    const t = Math.max(0, Math.min(1, (s - L.s[i]) / (L.s[i + 1] - L.s[i] || 1)));
    return y[i] + (y[i + 1] - y[i]) * t + 0.05;
  };
}

function distToLine(L: Line, m: P) {
  let best = Infinity, side = 1;
  for (let i = 0; i + 1 < L.c.length; i++) {
    const [ax, az] = L.c[i], [bx, bz] = L.c[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((m[0] - ax) * dx + (m[1] - az) * dz) / (dx * dx + dz * dz || 1)));
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(m[0] - px, m[1] - pz);
    if (d < best) {
      best = d;
      // left normal (dz, -dx): positive when m is on the left
      side = (m[0] - px) * dz + (m[1] - pz) * -dx >= 0 ? 1 : -1;
    }
  }
  return { d: best, side };
}

/** One collision box from a to b. */
function boxAlong(ax: number, az: number, bx: number, bz: number, hw: number, h: number) {
  const l = Math.hypot(bx - ax, bz - az);
  return [(ax + bx) / 2, (az + bz) / 2, Math.atan2(bx - ax, bz - az), hw, l / 2 + 0.1, h];
}

function pip(r: P[], x: number, z: number) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, zi] = r[i], [xj, zj] = r[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

function distRing(r: P[], x: number, z: number) {
  let d = Infinity;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [ax, az] = r[j], [bx, bz] = r[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return d;
}
