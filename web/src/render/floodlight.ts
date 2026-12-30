// Night floodlighting of the landmarks: lamps that stand where the photographs show them, and light
// only what they shine on. Before, a floodlit wall glowed with its own picture as an emissive map,
// evenly from kerb to cornice and a little by day too: a white building was one white lamp (국회의사당
// above all; the user's words, December 2026: "하얀색 건물 죄다 하얀색 광원으로 만든 거 수정하고").
//
// A `Row` is a run of like lamps along the walls (or round a dome): so high, so far out from the
// face, so far apart, aimed up or down along it. For a lit pixel the nearest lamp of the row is worked
// out from the wall it lies on, and the light falls off with the distance, the lamp's cone and the
// angle to the surface: pools at the foot, streaks up the pilasters, a dome bright at its rim and dark
// at its crown. What faces away gets none. No light objects and no textures: a few lines in the
// landmarks' own materials, at night only.
//
// Where the lamps stand is read off photographs; docs/implementation-plan.md (139) names them, and
// lists the landmarks no night photograph was found for: those keep the dark.
import * as THREE from 'three';

export interface Row {
  /** Height of the lamps over the landmark's own ground (m). */
  y: number;
  /** Distance from the face they light (m); with `r`: they stand in a circle of this radius round the middle instead. */
  out: number;
  r?: number;
  /** Metres between lamps (0: a continuous strip). */
  gap: number;
  color: [number, number, number];
  power: number;
  /** Sharpness of the cone (0 wide .. 40 a thin beam) and where it points: 1 straight up, -1 down, 0 at the wall. */
  cone: number;
  aim: number;
  /** Only faces that look out (1) or in towards the middle (-1). */
  side?: 1 | -1;
  /** Only between these heights. */
  from?: number;
  to?: number;
  /** Only within so far of the middle, in the landmark's own frame (m along x, z): a wall behind columns, not the columns. */
  within?: [number, number];
  /** Names of the materials it lights (a prefix each); missing: all. */
  on?: string[];
}

/** The wall of the National Assembly by night, median of the 2024 photograph's lit stone (#d1b18b) and of 2007's (#977559). */
const SODIUM: Row['color'] = [1, 0.62, 0.29];
const CREAM: Row['color'] = [1, 0.86, 0.64], WHITE: Row['color'] = [1, 0.95, 0.86], GOLD: Row['color'] = [1, 0.62, 0.26], MINT: Row['color'] = [0.9, 1, 0.92], ICE: Row['color'] = [0.72, 0.9, 1], LANTERN: Row['color'] = [1, 0.9, 0.55];

export const FLOOD: Record<string, Row[]> = {
  // 2024-12-07 and 2007-12-12: the wall behind the columns lit cream from lamps between the two and in
  // the soffit, the columns' fronts nearly dark against it, the cornice white from far lamps on the
  // lawn, the dome from a ring of lamps on the roof: bright at the drum, its crown dark.
  assembly: [
    { y: 4.6, out: 3.4, gap: 4.4, color: SODIUM, power: 2000, cone: 26, aim: 0.985, within: [69.6, 49.2], on: ['asm_stone', 'asm_screen', 'asm_panel', 'paint_dark'], from: 3, to: 44 },
    { y: 38, out: 3.4, gap: 4.4, color: SODIUM, power: 1200, cone: 20, aim: -0.985, within: [69.6, 49.2], on: ['asm_stone', 'asm_screen'], from: 3, to: 40 },
    { y: 4.6, out: 3.2, gap: 4.4, color: SODIUM, power: 1000, cone: 26, aim: 0.985, side: -1, on: ['asm_stone', 'asm_fascia'], from: 4, to: 44 },
    { y: 44.6, out: 0, r: 36, gap: 5.5, color: MINT, power: 1500, cone: 0.6, aim: 0.45, on: ['asm_copper', 'asm_rib', 'asm_panel'], from: 44.4 },
    { y: 2, out: 46, gap: 0, color: CREAM, power: 1300, cone: 0, aim: 0, side: 1, on: ['asm_fascia'] },
  ],
  // Commons "Seoul City Hall At Night": gold lamps on the ground against the rusticated base, thin
  // white beams up every pilaster from its cornice, a string of light along the parapet.
  cityhall_old: [
    { y: 0.25, out: 1.1, gap: 3.1, color: GOLD, power: 17, cone: 1.5, aim: 0.5, side: 1, to: 5.2 },
    { y: 5.2, out: 0.45, gap: 2.55, color: WHITE, power: 260, cone: 40, aim: 0.985, side: 1, from: 5.1 },
    { y: 17.9, out: 0.25, gap: 0, color: WHITE, power: 0.09, cone: 0, aim: 0, side: 1, from: 17, to: 18.6 },
  ],
  // Several night views on one stock-photo page (colourbox, looked at only): a row of ground lamps along the
  // foot of the stone base, bright pools fading before the parapet; the brackets and the painted timber
  // lit yellow-white from behind the parapet and from the lower roof; the tiles dark.
  gwanghwamun: [
    { y: 0.12, out: 1.6, gap: 3.2, color: CREAM, power: 18, cone: 2.5, aim: 0.6, side: 1, on: ['gwh_stone', 'gwh_old', 'brick_dark', 'gwh_flower', 'gwh_lattice', 'gwh_door', 'paint_dark'], to: 8.1 },
    { y: 7.2, out: 2.2, gap: 2.4, color: LANTERN, power: 40, cone: 1, aim: 0.75, on: ['gwh_red', 'gwh_green', 'wood_coral', 'gwh_beam', 'gwh_wall', 'wood_dark'], from: 7.4 },
    { y: 12.6, out: 2, gap: 2.4, color: LANTERN, power: 32, cone: 1, aim: 0.75, on: ['gwh_red', 'gwh_green', 'wood_coral', 'gwh_beam', 'gwh_wall', 'wood_dark'], from: 12.4 },
  ],
  // Two night views on a stock-photo search page (Adobe Stock, looked at only), one in the snow: the stone
  // base golden from lamps on the grass at its foot, wings and all; the timber of both storeys lit
  // from the decks; the tiles and the eaves' edge paler, from lamps further out.
  sungnyemun: [
    { y: 0.2, out: 2.4, gap: 4.2, color: [1, 0.78, 0.46], power: 120, cone: 1.5, aim: 0.5, on: ['stone_block_wall', 'granite_wall', 'granite_tile', 'brick_dark'], to: 8.6 },
    { y: 8.2, out: 2.2, gap: 2.4, color: LANTERN, power: 120, cone: 1, aim: 0.75, on: ['wood_red', 'wood_green', 'dancheong', 'wood_dark'], from: 8.2 },
    { y: 14, out: 2, gap: 2.4, color: LANTERN, power: 95, cone: 1, aim: 0.75, on: ['wood_red', 'wood_green', 'dancheong', 'wood_dark'], from: 13.6 },
    { y: 12, out: 26, gap: 0, color: CREAM, power: 420, cone: 0, aim: 0, on: ['giwa', 'paint_white'] },
  ],
  // Commons "Night View of Geunjeongjeon (근정전)" and "Geunjeongjeon Hall in Gyeongbokgung Palace" (WLM
  // Korea): the red posts and the brackets of both storeys lit white from the terrace and from the
  // lower roof, the plaster of the ridges a pale line, tiles and terrace dark.
  geunjeongjeon: [
    { y: 3.3, out: 3.2, gap: 3, color: WHITE, power: 80, cone: 1, aim: 0.7, on: ['gwh_red', 'gwh_green', 'wood_coral', 'gwh_beam', 'gwh_wall', 'gwh_sash', 'gwh_door', 'wood_dark'], from: 2.8, to: 13 },
    { y: 13, out: 2.6, gap: 3, color: WHITE, power: 60, cone: 1, aim: 0.75, on: ['gwh_red', 'gwh_green', 'wood_coral', 'gwh_beam', 'gwh_wall', 'gwh_sash', 'wood_dark'], from: 13 },
    { y: 10, out: 26, gap: 0, color: WHITE, power: 700, cone: 0, aim: 0, on: ['paint_white'] },
  ],
  // Commons "Myeongdong Cathedral at night 20231223" (Nat4Eben): lamps at the foot of the buttresses and the
  // porch, warm, dying away up the brick; the foot of the spire icy blue; all the rest dark.
  cathedral: [
    { y: 0.3, out: 1.5, gap: 3.6, color: CREAM, power: 300, cone: 7, aim: 0.92, on: ['brick_wall_001', 'brick_dark'], to: 32 },
    { y: 33.6, out: 1.6, gap: 0, color: ICE, power: 9, cone: 1, aim: 0.7, on: ['slate'], from: 33.2 },
  ],
};

export const MAX_ROWS = 4;

/** The rows of a landmark that light a material (null: it stays dark, or the landmark has none). */
export function rowsFor(id: string, mat: string): Row[] | null {
  const r = (FLOOD[id] ?? []).filter((q) => !q.on || q.on.some((p) => mat.startsWith(p)));
  return r.length ? r.slice(0, MAX_ROWS) : null;
}

/** `m` lit by `rows`, round the middle (`x`, `z`) of a landmark whose ground is at world height `y0`. */
export function floodlit(m: THREE.MeshStandardMaterial, rows: Row[], x: number, z: number, yaw: number, night: { value: number }) {
  const A: THREE.Vector4[] = [], B: THREE.Vector4[] = [], C: THREE.Vector4[] = [], D: THREE.Vector2[] = [];
  for (let i = 0; i < MAX_ROWS; i++) {
    const r = rows[i];
    A.push(new THREE.Vector4(r?.y ?? 0, r?.out ?? 1, r?.r ?? 0, r?.gap ?? 0));
    B.push(new THREE.Vector4((r?.color[0] ?? 0) * (r?.power ?? 0), (r?.color[1] ?? 0) * (r?.power ?? 0), (r?.color[2] ?? 0) * (r?.power ?? 0), r?.cone ?? 0));
    C.push(new THREE.Vector4(r?.aim ?? 0, r?.side ?? 0, r?.from ?? -1e3, r?.to ?? 1e3));
    D.push(new THREE.Vector2(r?.within?.[0] ?? 1e4, r?.within?.[1] ?? 1e4));
  }
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    prev.call(m, sh, r);
    Object.assign(sh.uniforms, { uFlA: { value: A }, uFlB: { value: B }, uFlC: { value: C }, uFlD: { value: D }, uFlRot: { value: new THREE.Vector2(Math.cos(yaw), Math.sin(yaw)) }, uFlN: { value: rows.length }, uFlMid: { value: new THREE.Vector2(x, z) }, uFlNight: night });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFlP;
uniform vec4 uFlA[${MAX_ROWS}], uFlB[${MAX_ROWS}], uFlC[${MAX_ROWS}];
uniform vec2 uFlD[${MAX_ROWS}], uFlRot;
uniform int uFlN;
uniform vec2 uFlMid;
uniform float uFlNight;
float face(vec3 N, vec3 B, vec3 L) {
  float g = max(dot(N, L), 0.0);
  return g * clamp(1.0 + 0.8 * (dot(B, L) - dot(N, L)) / (g + 0.35), 0.35, 1.7);
}
// ('N': the wall's own face; 'B': with its relief. A lamp that grazes the wall would turn every grain of
// the relief into a black speck beside a white one: only part of it counts there.)
vec3 floodAt(vec3 P, vec3 N, vec3 B) {
  vec3 sum = vec3(0.0);
  vec2 mid = P.xz - uFlMid;
  float rad = length(mid);
  vec2 own = abs(vec2(mid.x * uFlRot.x - mid.y * uFlRot.y, mid.x * uFlRot.y + mid.y * uFlRot.x));
  for (int i = 0; i < ${MAX_ROWS}; i++) {
    if (i >= uFlN) break;
    vec4 a = uFlA[i], b = uFlB[i], c = uFlC[i];
    if (P.y < c.z || P.y > c.w || own.x > uFlD[i].x || own.y > uFlD[i].y) continue;
    // the way out from the face: its own normal, laid level (a soffit's or a dome's: away from the middle)
    vec2 o = N.xz;
    float lev = length(o);
    vec2 outw = mid / max(rad, 1e-3);
    o = a.z > 0.0 ? outw : mix(outw * (c.y < 0.0 ? -1.0 : 1.0), o / max(lev, 1e-4), smoothstep(0.15, 0.4, lev));
    if (c.y != 0.0 && dot(o, outw) * c.y < 0.0) continue;
    float off = a.z > 0.0 ? max(a.z - rad, 0.3) : a.y;
    float along = a.z > 0.0 ? atan(mid.y, mid.x) * a.z : dot(P.xz, vec2(-o.y, o.x));
    float s = a.w > 0.0 ? (fract(along / a.w) - 0.5) * a.w : 0.0;
    vec3 L = vec3(o.x * off - o.y * s, a.x - P.y, o.y * off + o.x * s);
    float d2 = dot(L, L);
    L /= sqrt(d2);
    // the lamp's axis: up, down or at the wall
    vec3 ax = normalize(vec3(-o.x * (1.0 - abs(c.x)), c.x, -o.y * (1.0 - abs(c.x))));
    float beam = b.w > 0.0 ? pow(max(dot(-L, ax), 0.0), b.w) : 1.0;
    sum += b.rgb * beam * face(N, B, L) / (d2 + 0.05);
  }
  return sum;
}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
if (uFlNight > 0.01) reflectedLight.directDiffuse += diffuseColor.rgb * floodAt(vFlP, inverseTransformDirection(nonPerturbedNormal, viewMatrix), inverseTransformDirection(normal, viewMatrix)) * uFlNight * 0.3183;`);
  };
  m.customProgramCacheKey = () => 'kta-flood-lamps-3' + (prev ? prev.toString().length : 0);
}
