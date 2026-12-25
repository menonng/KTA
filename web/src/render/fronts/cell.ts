// The surveyed buildings of one stretch of street as a handful of meshes: the outsides (they take
// snow), the rooms and what stands about in one mesh whose second half is left out far off, the
// sign boards with a texture of their own, and the glass.
import * as THREE from 'three';
import { MB } from './geo';
import { buildSite, type Site, type Solid } from './build';
import { SignSheet } from './signs';
import type { Surveyed } from './data';
import { OPENINGS, OPENINGS_BAY } from '../openings';
import { snowTop } from '../topsnow';
import { padOf, terrainOn, terrainT } from '../terrain';

/** Light of the shops' own (`uOwn`): x by day, y after dark, already mixed by the hour. */
export const OWN = { value: 0.3 };

/** A city shop's front folds away where a room one can walk into stands (render/openings.ts). */
const YIELD = `#include <begin_vertex>\nif (aBay.z > 0.0 && kOpenBay(aBay.xy, aBay.z)) transformed = vec3(0.0);`;
const YIELD_HEAD = `#include <common>\nattribute vec3 aBay;\n${OPENINGS_BAY}`;

const mats = new Map<THREE.Texture, THREE.MeshStandardMaterial[]>();
/** One program for all of them: the layer picks the picture, the vertex its tint and light. */
function material(tex: THREE.Texture, snow: boolean): THREE.MeshStandardMaterial {
  const l = mats.get(tex) ?? [];
  mats.set(tex, l);
  const had = l[snow ? 1 : 0];
  if (had) return had;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.tFront = { value: tex };
    s.uniforms.uOwn = OWN;
    Object.assign(s.uniforms, OPENINGS);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', YIELD_HEAD + '\nattribute vec4 aTint;\nattribute float aLay;\nvarying vec4 vTint;\nvarying vec3 vFUV;')
      .replace('#include <begin_vertex>', YIELD)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTint = vec4(pow(aTint.rgb, vec3(2.2)), aTint.a * 6.375);\nvFUV = vec3(uv, aLay);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray tFront;\nuniform float uOwn;\nvarying vec4 vTint;\nvarying vec3 vFUV;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 fTex = texture(tFront, vFUV);\nif (fTex.a < 0.16) discard;\ndiffuseColor.rgb *= fTex.rgb * vTint.rgb;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= fTex.a;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vTint.a * uOwn;');
  };
  m.customProgramCacheKey = () => 'kta-fronts-2';
  if (snow) snowTop(m);
  return (l[snow ? 1 : 0] = m);
}
let glassM: THREE.MeshStandardMaterial | null = null;
/** Shop glass, seen from both sides; drawn last. */
function glass() {
  if (glassM) return glassM;
  const m = (glassM = new THREE.MeshStandardMaterial({ color: 0xb4cbc8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, OPENINGS);
    s.vertexShader = s.vertexShader.replace('#include <common>', YIELD_HEAD).replace('#include <begin_vertex>', YIELD);
  };
  m.customProgramCacheKey = () => 'kta-fronts-glass';
  return m;
}

export interface CellWorld {
  /** Pavement height over the land at x, z. */
  pave: (x: number, z: number) => number;
  free: (x: number, z: number, r: number) => boolean;
}
export interface Cell {
  group: THREE.Group;
  gaps: number[];
  solids: (Solid & { level: number })[];
  /** Middle, for the distance. */
  x: number;
  z: number;
  tris: { all: number; far: number };
  near(on: boolean): void;
  dispose(): void;
}

export function* buildCell(list: readonly Surveyed[], tex: THREE.Texture, px: number, w: CellWorld, name: string): Generator<void, Cell> {
  const P = parts(), sheet = new SignSheet(px * 2);
  const gaps: number[] = [], solids: (Solid & { level: number })[] = [];
  let x = 0, z = 0;
  for (const s of list) {
    const pad = terrainOn() ? padOf(s.pts.flat()) : 0, own: Solid[] = [];
    yield* buildSite(s, site(P, pad, sheet, gaps, own, w));
    for (const q of own) solids.push({ ...q, level: q.top + pad });
    x += s.pts[0][0] / list.length;
    z += s.pts[0][1] / list.length;
  }
  return yield* assemble(P, sheet, tex, name, { gaps, solids, x, z });
}
export type Parts = Record<'skin' | 'room' | 'near' | 'sg' | 'gl', MB>;
export const parts = (): Parts => ({ skin: new MB(), room: new MB(), near: new MB(), sg: new MB(), gl: new MB() });
/** The parts of a building whose foot is at `pad`. */
export function site(P: Parts, pad: number, sheet: SignSheet, gaps: number[], solids: Solid[], w: CellWorld): Site {
  for (const m of Object.values(P)) (m.pad = pad), (m.padded = terrainOn());
  return { ...P, sheet, gaps, solids, free: w.free, ground: (a, b) => (terrainOn() ? terrainT(a, b) : 0) + w.pave(a, b) - pad };
}
/** The meshes. `quiet`: only the outsides cast shadows. */
export function* assemble(P: Parts, sheet: SignSheet | null, tex: THREE.Texture, name: string, c: Pick<Cell, 'gaps' | 'solids' | 'x' | 'z'>, quiet = false): Generator<void, Cell> {
  const { skin, room, near, sg, gl } = P;
  const signTex = sheet && sg.tris ? yield* sheet.paint() : null;
  const group = new THREE.Group();
  group.name = name;
  const add = (g: THREE.BufferGeometry, m: THREE.Material, n: string, cast: boolean) => {
    const o = new THREE.Mesh(g, m);
    o.name = `${name}:${n}`;
    o.castShadow = cast;
    o.receiveShadow = true;
    o.matrixAutoUpdate = false;
    group.add(o);
    return o;
  };
  const roomTris = room.tris;
  add(skin.build(), material(tex, true), 'skin', true);
  yield;
  // (rooms first, the small things after them: one draw, cut short from afar)
  room.append(near);
  yield;
  const inner = add(room.build(), material(tex, false), 'rooms', !quiet);
  yield;
  if (signTex) add(sg.build(), material(signTex, false), 'signs', false);
  if (gl.tris) add(gl.build(), glass(), 'glass', false).renderOrder = 3;
  group.updateMatrixWorld(true);
  const total = skin.tris + room.tris + sg.tris + gl.tris;
  return {
    group, ...c,
    tris: { all: total, far: total - (room.tris - roomTris) },
    near(on) {
      inner.geometry.setDrawRange(0, on ? Infinity : roomTris * 3);
      inner.castShadow = on && !quiet;
    },
    dispose() {
      group.removeFromParent();
      for (const o of group.children) (o as THREE.Mesh).geometry.dispose();
      if (!signTex) return;
      for (const m of mats.get(signTex) ?? []) m?.dispose();
      mats.delete(signTex);
      signTex.dispose();
    },
  };
}
