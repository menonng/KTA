// The surveyed buildings of one stretch of street as a handful of meshes: the outsides (they take
// snow), the rooms and what stands about in one mesh whose second half is left out far off, the
// sign boards with a texture of their own, and the glass.
import * as THREE from 'three';
import { MB } from './geo';
import { buildSite, type Site, type Solid } from './build';
import { SignSheet } from './signs';
import type { Surveyed } from './data';
import { snowTop } from '../topsnow';
import { padOf, terrainOn, terrainT } from '../terrain';

/** Light of the shops' own (`uOwn`): x by day, y after dark, already mixed by the hour. */
export const OWN = { value: 0.3 };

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
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aTint;\nattribute float aLay;\nvarying vec4 vTint;\nvarying vec3 vFUV;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTint = vec4(pow(aTint.rgb, vec3(2.2)), aTint.a * 6.375);\nvFUV = vec3(uv, aLay);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;\nuniform sampler2DArray tFront;\nuniform float uOwn;\nvarying vec4 vTint;\nvarying vec3 vFUV;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec4 fTex = texture(tFront, vFUV);\nif (fTex.a < 0.16) discard;\ndiffuseColor.rgb *= fTex.rgb * vTint.rgb;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= fTex.a;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vTint.a * uOwn;');
  };
  m.customProgramCacheKey = () => 'kta-fronts-1';
  if (snow) snowTop(m);
  return (l[snow ? 1 : 0] = m);
}
let glassM: THREE.MeshStandardMaterial | null = null;
/** Shop glass, seen from both sides; drawn last. */
const glass = () => (glassM ??= new THREE.MeshStandardMaterial({ color: 0xb4cbc8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));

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
  const mk = () => new MB();
  const skin = mk(), room = mk(), near = mk(), sg = mk(), gl = mk(), all = [skin, room, near, sg, gl];
  const sheet = new SignSheet(px * 2);
  const gaps: number[] = [], solids: (Solid & { level: number })[] = [];
  let x = 0, z = 0;
  for (const s of list) {
    const pad = terrainOn() ? padOf(s.pts.flat()) : 0;
    for (const m of all) (m.pad = pad), (m.padded = terrainOn());
    const own: Solid[] = [];
    const S: Site = { skin, room, near, sg, gl, sheet, gaps, solids: own, free: w.free, ground: (a, b) => (terrainOn() ? terrainT(a, b) : 0) + w.pave(a, b) - pad };
    yield* buildSite(s, S);
    for (const q of own) solids.push({ ...q, level: q.top + pad });
    x += s.pts[0][0] / list.length;
    z += s.pts[0][1] / list.length;
  }
  const signTex = yield* sheet.paint();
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
  const base = room.P.length / 3;
  for (const k of ['P', 'N', 'T', 'C', 'L', 'D'] as const) for (const v of near[k]) room[k].push(v);
  for (const i of near.I) room.I.push(i + base);
  yield;
  const inner = add(room.build(), material(tex, false), 'rooms', true);
  yield;
  add(sg.build(), material(signTex, false), 'signs', false);
  if (gl.tris) add(gl.build(), glass(), 'glass', false).renderOrder = 3;
  group.updateMatrixWorld(true);
  const total = skin.tris + room.tris + sg.tris + gl.tris;
  return {
    group, gaps, solids, x, z,
    tris: { all: total, far: total - (room.tris - roomTris) },
    near(on) {
      inner.geometry.setDrawRange(0, on ? Infinity : roomTris * 3);
      inner.castShadow = on;
    },
    dispose() {
      group.removeFromParent();
      for (const o of group.children) (o as THREE.Mesh).geometry.dispose();
      for (const m of mats.get(signTex) ?? []) m?.dispose();
      mats.delete(signTex);
      signTex.dispose();
    },
  };
}
