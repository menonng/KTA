// Landmarks: the buildings a district is known by, modelled one by one in Blender
// (tools/asset-pipeline/blender/landmarks.py -> models/lm_<id>.glb) and stood where the real
// ones stand (data/<region>.landmarks.json, written by kta-datatool from the OSM outlines).
//
// The models carry material names only; the surfaces are bound here to the shared CC0 photo
// textures (stone, granite, brick, slate, roof tile, plaster, timber), with the baked vertex AO
// on top. Name boards are drawn on canvases at the models' `sign:` anchors, collision boxes come
// from each model's sidecar JSON, and at night lamps light the ones that have them, as the real ones
// are.
import { padTree, terrainT } from './terrain';
import * as THREE from 'three';
import { afterStart } from './afterstart';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadGlb } from '../net';
import { dropTreeAfterUpload } from './lean';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Game } from '../wasm/kta_wasm';
import { bmMaterial, bmMaterialGrey, canvasTexture, type BmTexId } from './bmtex';
import type { ModelInst } from './models';
import { buildPlazas } from './plazas';
import { loadDowntown } from './downtown';
import { buildDeoksu } from './deoksu';
import { asmMaterial } from './assemblytex';
import { floodlit, rowsFor } from './floodlight';
import { buildGyeongbok, gwhMaterial, gwhPad, gwhSurfaces } from './gyeongbok';
import { polySurface, type Surface } from '../play/climb';
import { buildElevated } from './elevated';
import { AQ, aqColliders, aqPad, aqTrees } from './aqsite';
import type { AqBuilt } from './aqtower';

export interface Landmark {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
}

/** Shown from this far (m); the far plane and the haze hide the pop. */
const SHOW = 900;
/** A landmark's model is fetched within this far (m), ahead of SHOW, and let go beyond DROP. */
const LOAD = 1500, DROP = 2600;

/** Landmarks whose walls are smooth dressed granite. */
const DRESSED = new Set(['bok', 'cityhall_old', 'station_old']);

/** Landmarks built after the same form share one model. */
const MODEL_OF: Record<string, string> = { heungnyemun: 'geunjeongmun', yeongchumun: 'geonchunmun', sinmumun: 'geonchunmun' };
const modelOf = (id: string) => MODEL_OF[id] ?? id;
/** Name tablets: hanja, and what is drawn without a font for it. */
const PLAQUES: Record<string, [string, string]> = {
  sungnyemun: ['崇禮門', '숭례문'],
  gwanghwamun: ['光化門', '광화문'],
  daehanmun: ['大漢門', '대한문'],
  geunjeongjeon: ['勤政殿', '근정전'],
  geunjeongmun: ['勤政門', '근정문'],
  heungnyemun: ['興禮門', '흥례문'],
  geonchunmun: ['建春門', '건춘문'],
  yeongchumun: ['迎秋門', '영추문'],
  sinmumun: ['神武門', '신무문'],
};

/** True when the browser has a font with these characters (hanja on a name tablet). */
export function canDraw(text: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const ink = (ch: string) => {
    g.clearRect(0, 0, 32, 32);
    g.font = '24px serif';
    g.textBaseline = 'top';
    g.fillText(ch, 2, 2);
    return g.getImageData(0, 0, 32, 32).data.join(',');
  };
  // A missing glyph draws the same box whatever the character.
  const missing = ink('￿');
  return [...text].every((ch) => ink(ch) !== missing);
}

const NONE: Surface[] = [];

/** 숭례문's model has the city wall going straight on east of the gate; it turns south there (render/placesungnye.ts). */
function cutEast(mesh: THREE.Mesh) {
  const g = mesh.geometry, ix = g.index, p = g.attributes.position, v = new THREE.Vector3();
  if (!ix) return;
  mesh.updateWorldMatrix(true, false);
  const past = (q: THREE.Vector3) => q.y < 6.7 && q.x > 16.08 - 0.088 * Math.max(0, q.y); // (the base leans in as it rises)
  const out = Array.from({ length: p.count }, (_, i) => past(v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld))), keep: number[] = [];
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2);
    if (!(out[a] || out[b] || out[c])) keep.push(a, b, c);
  }
  if (keep.length < ix.count) g.setIndex(keep);
}

export class Landmarks {
  readonly group = new THREE.Group();
  readonly list: Landmark[] = [];
  private mats = new Map<string, THREE.Material>();
  private lamps: { m: THREE.MeshStandardMaterial; day: number; night: number }[] = [];
  /** How far into the night it is (0..1), for the lit windows. */
  private nightU = { value: 0 };
  /**
   * state 0: no model, 1: being fetched, 2: in the scene. `retry`: not before this time (ms) after
   * a failed fetch. `proc`: built in code (render/aqtower.ts) rather than fetched as a model,
   * shown out to `show` m (its own far form stands in for it at a distance).
   */
  private sites: { x: number; z: number; g: THREE.Group; id: string; state: 0 | 1 | 2; retry: number; model?: THREE.Object3D; proc?: boolean; show?: number; built?: AqBuilt }[] = [];
  /** Built-in-code landmarks wait this long after the first frame (ms), so the start stays light. */
  private procAt = 0;
  /** 서울광장 and 광화문광장 (render/plazas.ts), and the trees planted in them (for Models). */
  private plazas = new THREE.Group();
  trees: ModelInst[] = [];
  /** What one stands on at the landmarks (the terrace of 광화문), for play/climb.ts. */
  private sets = new Map<bigint, Surface[]>();
  private surf: { x: number; z: number; r: number; s: Surface[] }[] = [];
  /** Landmarks standing at a height of their own rather than the lowest land under them. */
  private pads = new Map<string, number>();
  /** Called with a model that has just been fetched, before it goes into the scene. */
  onModel?: (m: THREE.Object3D) => Promise<unknown>;

  constructor(private game: Game) {
    this.group.name = 'landmarks';
  }

  /** A landmark's surface by its name in the model; its own copy where the landmark's floodlamps reach it (render/floodlight.ts). */
  private material(name: string, site?: Landmarks['sites'][number]): THREE.Material {
    name = name.replace(/\.\d+$/, '');
    const rows = site && rowsFor(site.id, name);
    // 화강석 다듬돌: the halls of 1900-1930 are laid in smooth blocks (the model has them), not in the thin courses of the photo stone.
    if (name === 'granite_wall' && site && DRESSED.has(site.id)) name = site.id === 'cityhall_old' ? 'granite_dressed_grey' : 'granite_dressed';
    if (name === 'stone_block_wall' && site?.id === 'bok') name = 'granite_rough';
    if (name === 'granite_tile' && site && DRESSED.has(site.id)) name = 'granite_trim';
    if (name === 'copper' && site?.id === 'bok') name = 'copper_dull';
    const key = rows ? `${name}@${site.id}` : name;
    let m = this.mats.get(key);
    if (m) return m;
    const vc = { vertexColors: true };
    /** A photo-textured surface. */
    const photo = (id: BmTexId, tint: number, o: THREE.MeshStandardMaterialParameters = {}, grey = false) => {
      const p = (grey ? bmMaterialGrey : bmMaterial)(id, 1, 1, tint, { ...vc, ...o });
      p.envMapIntensity = 0.75;
      return p;
    };
    const paint = (color: number, rough = 0.6, metal = 0.2) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, vertexColors: true });
    switch (name) {
      case 'stone_block_wall':
        m = photo('stone_block_wall', 0xffffff);
        break;
      case 'granite_wall':
        // The photo is a buff stone: taken to greys, it reads as Korean granite (화강석).
        m = photo('granite_wall', 0xe2dfd6, {}, true);
        break;
      case 'granite_dressed':
      case 'granite_dressed_grey':
        m = photo('brushed_concrete', 0xffffff, {}, true);
        // (the photo is a mid grey and the model's shading is in its vertex colours: brought up to pale granite)
        (m as THREE.MeshStandardMaterial).color.setRGB(...(site?.id === 'cityhall_old' ? [1.46, 1.47, 1.48] : [1.62, 1.55, 1.42]) as [number, number, number]);
        break;
      case 'granite_rough':
        m = photo('brushed_concrete', 0xffffff, {}, true);
        (m as THREE.MeshStandardMaterial).color.setRGB(1.3, 1.24, 1.12);
        break;
      case 'granite_trim':
        m = photo('brushed_concrete', 0xffffff, {}, true);
        (m as THREE.MeshStandardMaterial).color.setRGB(1.75, 1.68, 1.54);
        break;
      case 'copper_dull':
        // (weathered nearly to the slate's grey, streaked green)
        m = photo('plastered_wall_04', 0x66766f, { metalness: 0.15 });
        break;
      case 'granite_tile':
        m = photo('granite_tile', 0xd4d1ca);
        break;
      case 'brushed_concrete':
        m = photo('brushed_concrete', 0xcfccc5);
        break;
      case 'brick_wall_001':
        m = photo('brick_wall_001', 0xffffff);
        break;
      case 'brick_dark':
        // Grey brick (전돌, and the cathedral's grey courses): the red brick photo, desaturated.
        m = photo('brick_wall_001', 0xa9adb3, {}, true);
        break;
      case 'slate':
        m = photo('roof_slates_02', 0xb9bec6);
        break;
      case 'giwa':
        m = photo('grey_roof_tiles_02', 0x7d7871);
        break;
      case 'plaster':
        m = photo('plastered_wall_04', 0xece4d2);
        break;
      case 'copper':
        // Verdigris: plaster's mottling under a copper-green tint.
        m = photo('plastered_wall_04', 0x6fb09c, { metalness: 0.15 });
        break;
      case 'wood_red':
        m = photo('wood_planks_grey', 0xa83c2a);
        break;
      case 'wood_green':
        m = photo('wood_planks_grey', 0x3c8a70);
        break;
      case 'wood_dark':
        m = photo('wood_planks_grey', 0x3d2e24);
        break;
      case 'dancheong': {
        const d = new THREE.MeshStandardMaterial({ map: dancheong(), roughness: 0.8, vertexColors: true, envMapIntensity: 0.3 });
        m = d;
        break;
      }
      case 'curtain':
        m = new THREE.MeshStandardMaterial({ map: curtain(), roughness: 0.16, metalness: 0.55, envMapIntensity: 1.25, vertexColors: true });
        break;
      case 'glass': {
        // Windows: by night rooms are lit behind most of them (offices working late, the halls
        // of a museum or a library kept lit for show), each pane a little different.
        const g = new THREE.MeshStandardMaterial({ color: 0x1c2b31, metalness: 0.7, roughness: 0.08, envMapIntensity: 1.4 });
        const u = this.nightU;
        g.onBeforeCompile = (sh) => {
          sh.uniforms.uLmNight = u;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLmP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLmP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
          sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vLmP;\nuniform float uLmNight;')
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
              {
                vec3 c = floor(vec3(vLmP.x / 1.7, vLmP.y / 2.6, vLmP.z / 1.7));
                float h = fract(sin(dot(c, vec3(127.1, 311.7, 74.7))) * 43758.5453);
                float h2 = fract(h * 57.31);
                float on = step(0.3, h);
                // a blind half drawn, a lamp nearer one side: the pane is not one flat colour
                float shade = 0.72 + 0.28 * sin(vLmP.y * 2.4 + h2 * 6.283) * sin((vLmP.x + vLmP.z) * 1.9 + h * 6.283);
                totalEmissiveRadiance += mix(vec3(1.0, 0.74, 0.44), vec3(1.0, 0.9, 0.74), h2) * (0.38 + 0.55 * h2) * shade * on * uLmNight;
              }`);
        };
        g.customProgramCacheKey = () => 'kta-lm-window';
        m = g;
        break;
      }
      case 'paint_white':
        m = paint(0xdcdad3);
        break;
      case 'paint_dark':
        m = paint(0x23262a, 0.45, 0.5);
        break;
      case 'letters':
        m = new THREE.MeshStandardMaterial({ color: 0xc8ad74, metalness: 0.85, roughness: 0.38, vertexColors: true });
        break;
      case 'emit_warm': {
        const e = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffc27a, emissiveIntensity: 0.25, roughness: 0.4 });
        this.lamps.push({ m: e, day: 0.25, night: 3.2 });
        m = e;
        break;
      }
      default: {
        const own: ReturnType<typeof asmMaterial> = gwhMaterial(name) ?? asmMaterial(name); // (광화문's paintings and stone: render/gyeongbok.ts; 국회's: render/assemblytex.ts)
        if (own) {
          if (own.tread) this.treads(own.m, own.tread);
          m = own.m;
          break;
        }
        m = new THREE.MeshStandardMaterial({ color: 0x888888, vertexColors: true });
      }
    }
    if (rows) floodlit(m as THREE.MeshStandardMaterial, rows, site.x, site.z, site.g.rotation.y, this.nightU);
    this.mats.set(key, m);
    return m;
  }

  /**
   * `tread`: the depth in metres of the stair treads this is. A sunny tread thinner than a pixel over
   * a riser in shade shows as broken white dashes; there it takes the tone of the riser instead.
   */
  private treads(m: THREE.MeshStandardMaterial, tread: number) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTread = { value: tread };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLmP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLmP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLmP;\nuniform float uTread;')
        .replace('#include <opaque_fragment>', 'float lmFoot = max(length(dFdx(vLmP.xz)), length(dFdy(vLmP.xz)));\noutgoingLight *= mix(0.16, 1.0, smoothstep(0.5, 1.5, uTread / max(lmFoot, 1e-4)));\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'kta-lm-tread';
  }

  /** The board at a sign anchor. */
  private sign(id: string, anchor: string, w: number, h: number): THREE.Material | null {
    const metal = (text: string, bg: string, fg: string) =>
      new THREE.MeshStandardMaterial({
        map: canvasTexture(1024, Math.max(32, Math.round((1024 * h) / w)), (g) => {
          const W = g.canvas.width, H = g.canvas.height;
          g.fillStyle = bg;
          g.fillRect(0, 0, W, H);
          g.fillStyle = fg;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          let px = H * 0.62;
          g.font = `700 ${px}px Pretendard, sans-serif`;
          const tw = g.measureText(text).width;
          if (tw > W * 0.9) px *= (W * 0.9) / tw;
          g.font = `700 ${px}px Pretendard, sans-serif`;
          // Letter-spaced, like cut metal letters on stone.
          g.fillText(text, W / 2, H / 2 + px * 0.04);
        }),
        roughness: 0.55,
        metalness: 0.3,
      });
    if (anchor === 'plaque') {
      // Name tablets: white characters on black inside a painted border. 숭례문's hangs
      // upright (read top to bottom), the others lie flat (read right to left); 광화문's letters
      // are gilt since 2023.
      const upright = h > w;
      const [hanja, hangul] = PLAQUES[id] ?? ['', ''];
      const text = canDraw(hanja) ? hanja : hangul;
      return new THREE.MeshStandardMaterial({
        map: canvasTexture(upright ? 256 : 640, upright ? 560 : 240, (g) => {
          const W = g.canvas.width, H = g.canvas.height;
          g.fillStyle = '#7d2a1e';
          g.fillRect(0, 0, W, H);
          g.strokeStyle = '#d9b45a';
          g.lineWidth = 6;
          g.strokeRect(9, 9, W - 18, H - 18);
          g.fillStyle = '#16130f';
          g.fillRect(24, 24, W - 48, H - 48);
          g.fillStyle = id === 'gwanghwamun' || id === 'geunjeongjeon' ? '#e3b758' : '#f1ede2';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          const chars = [...text];
          if (upright) {
            const step = (H - 70) / chars.length;
            g.font = `700 ${Math.min(step * 0.86, W * 0.62)}px "Noto Serif KR", "Nanum Myeongjo", Batang, serif`;
            chars.forEach((ch, i) => g.fillText(ch, W / 2, 35 + step * (i + 0.5)));
          } else {
            const step = (W - 70) / chars.length;
            g.font = `700 ${Math.min(step * 0.86, H * 0.62)}px "Noto Serif KR", "Nanum Myeongjo", Batang, serif`;
            chars.forEach((ch, i) => g.fillText(ch, W - 35 - step * (i + 0.5), H / 2));
          }
        }),
        roughness: 0.7,
      });
    }
    if (anchor !== 'name') return null;
    if (id === 'cityhall_new') return metal('서울특별시청', '#e6e4de', '#2a3138');
    if (id === 'cityhall_old') return metal('서울도서관', '#b9b5ac', '#2b2a27');
    if (id === 'station_old') return metal('서 울 역', '#c9c6be', '#2b2a27');
    if (id === 'bok') return metal('화폐박물관', '#c9c6be', '#2b2a27');
    return null;
  }

  async load(region: string) {
    const downtown = loadDowntown(region);
    const raw = await fetch(`data/${region}.landmarks.json`)
      .then((r) => (r.ok ? (r.json() as Promise<{ landmarks: Landmark[] }>) : { landmarks: [] }))
      .catch(() => ({ landmarks: [] as Landmark[] }));
    // Halls over a through road (elevated stations): decks on piers, the road running under.
    // Built from the map alone, so they do not wait for the landmark models below.
    const piers = buildElevated(this.game, this.group).obstacles;
    if (piers.length) this.game.add_obstacles(new Float32Array(piers));
    const obstacles: number[] = [];
    // Each landmark's place, forecourt and collision boxes are set up now; its model (1.7 to
    // 13 MB each, all of them 4 km and more from the start) is fetched when the
    // player comes within LOAD m and let go beyond DROP m (`update`).
    const sides = await Promise.all(
      raw.landmarks.map((l) => fetch(`models/lm_${modelOf(l.id)}.json`).then((r) => r.json() as Promise<{ colliders: number[][]; surfaces?: number[][] }>).catch(() => ({ colliders: [] as number[][], surfaces: undefined }))),
    );
    raw.landmarks.forEach((l, i) => {
      const g = new THREE.Group();
      g.position.set(l.x, 0, l.z);
      g.rotation.y = l.yaw;
      g.updateMatrixWorld(true);
      this.grounds(l, g);
      this.group.add(g);
      this.sites.push({ x: l.x, z: l.z, g, id: l.id, state: 0, retry: 0 });
      this.list.push(l);
      // Collision boxes: model metres (x right, y back, front at -y) to the world.
      const cs = Math.cos(l.yaw), sn = Math.sin(l.yaw);
      for (const [x, y, yaw, hx, hy, h] of sides[i].colliders) {
        if (l.id === 'sungnyemun' && x > 16) continue;
        const lx = x, lz = -y;
        obstacles.push(l.x + lx * cs + lz * sn, l.z - lx * sn + lz * cs, l.yaw + yaw, hx, hy, h);
      }
      this.decks(l, sides[i].surfaces);
    });
    const plazas = buildPlazas(region, this.plazas, (x, z, r) => this.free(x, z, r), this.game.crosswalks());
    this.group.add(this.plazas);
    this.trees = plazas.trees;
    obstacles.push(...plazas.obstacles);
    // 애겸타워 at 홍대입구 (render/aqsite.ts): its collision and trees now, its model built on approach.
    if (region === 'seoul') {
      const g = new THREE.Group();
      g.name = AQ.id;
      this.group.add(g);
      this.sites.push({ x: AQ.x, z: AQ.z, g, id: AQ.id, state: 0, retry: 0, proc: true, show: LOAD });
      this.list.push({ id: AQ.id, name: AQ.name, x: AQ.x, z: AQ.z, yaw: AQ.yaw });
      obstacles.push(...aqColliders(this.game.entrances()));
      this.trees.push(...aqTrees(this.game.entrances()));
    }
    // 덕수궁's and 경복궁's walls (data/<region>.downtown.json)
    const extras = await downtown;
    if (extras) {
      // (4 km from where a new game begins: after the first frames, render/afterstart.ts)
      afterStart(() => this.game.add_obstacles(new Float32Array(buildDeoksu(extras, this.plazas).obstacles)));
      afterStart(() => this.game.add_obstacles(new Float32Array(buildGyeongbok(extras, raw.landmarks.find((l) => l.id === 'gwanghwamun'), this.plazas).obstacles)));
    }
    if (obstacles.length) this.game.add_obstacles(new Float32Array(obstacles));
    return this.list;
  }

  /** What one stands on at a landmark: its terraces and steps, for the player (play/climb.ts) and the people of the core. */
  private decks(l: Landmark, boxes: number[][] | undefined) {
    let s: Surface[];
    if (l.id === 'gwanghwamun') {
      this.pads.set(l.id, gwhPad(l));
      s = gwhSurfaces(l);
    } else if (boxes?.length) {
      const c = Math.cos(l.yaw), n = Math.sin(l.yaw), at = (x: number, y: number) => [l.x + x * c - y * n, l.z - x * n - y * c];
      const ring = ([x0, x1, y0, y1]: number[]) => [...at(x0, y0), ...at(x1, y0), ...at(x1, y1), ...at(x0, y1)];
      // level with the middle of the land under its lowest step
      const f = ring(boxes[0]), pad = (terrainT(f[0], f[1]) + terrainT(f[2], f[3]) + terrainT(f[4], f[5]) + terrainT(f[6], f[7])) / 4;
      this.pads.set(l.id, pad);
      s = boxes.map((b) => polySurface('prop', new Float32Array(ring(b)), b[4], { pad, ...(b[4] > 0.6 && !b[5] ? { solid: b[4] + 0.6, stand: true } : {}) }));
    } else return;
    this.surf.push({ x: l.x, z: l.z, r: Math.max(...s.flatMap((q) => [Math.abs(q.x0 - l.x), Math.abs(q.x1 - l.x), Math.abs(q.z0 - l.z), Math.abs(q.z1 - l.z)])) + 25, s });
    // (not a deck a street passes under: the core would lift the people below onto it)
    this.game.add_decks(new Float32Array(s.flatMap((q, i) => (boxes?.[i]?.[5] ? [] : [...q.pts, q.pad! + q.top]))));
  }

  /** Surfaces to stand on near (x, z) (a provider of play/climb.ts). */
  surfaces(x: number, z: number): readonly Surface[] {
    // (neighbours reach over each other: all of those in reach, put together once for each set of them)
    let key = 0n, n = 0, only: Surface[] = NONE;
    for (let i = 0; i < this.surf.length; i++) {
      const g = this.surf[i];
      if (Math.abs(x - g.x) >= g.r || Math.abs(z - g.z) >= g.r) continue;
      key |= 1n << BigInt(i);
      n++;
      only = g.s;
    }
    if (n < 2) return only;
    let all = this.sets.get(key);
    if (!all) this.sets.set(key, (all = this.surf.flatMap((g, i) => ((key >> BigInt(i)) & 1n ? g.s : []))));
    return all;
  }

  /** Is a circle clear of carriageways (by 1 m) and of the map's walls and obstacles? */
  private free(x: number, z: number, r: number) {
    const o = this.game.roads_near(x, z, 40);
    for (let i = 0; i < o.length; ) {
      const k = o[i] & 127, w = o[i + 1], n = o[i + 2];
      if (k !== 7 && k !== 10)
        for (let j = i + 3; j + 3 < i + 3 + n * 2; j += 2) {
          const ax = o[j], az = o[j + 1], dx = o[j + 2] - ax, dz = o[j + 3] - az;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          if (Math.hypot(x - ax - dx * t, z - az - dz * t) - w / 2 < r + 1) return false;
        }
      i += 3 + n * 2;
    }
    const q = this.game.resolve_circle(x, z, r);
    return Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) < 1e-3;
  }

  /**
   * The ground a landmark stands in: the (숭례문's: render/placesungnye.ts) stone forecourts before 대한문
   * and the old station. Each patch spreads from its centre until it meets a carriageway or another building, so it fills the
   * space the map leaves there and no more.
   */
  private grounds(l: Landmark, site: THREE.Object3D) {
    // Centre ahead of the front (m), reach of the paving (m), lawn: 'island' | none.
    const plans: Record<string, { fwd: number; reach: number; lawn?: 'island' }> = {
      // (서울광장 before cityhall_old is laid from its real outline in render/plazas.ts, on the
      // city centre's light granite ground)
      daehanmun: { fwd: 14, reach: 26 },
      station_old: { fwd: 30, reach: 56 },
    };
    const plan = plans[l.id];
    if (!plan) return;
    const fx = Math.sin(l.yaw), fz = Math.cos(l.yaw), rx = Math.cos(l.yaw), rz = -Math.sin(l.yaw);
    const cx = l.x + fx * plan.fwd, cz = l.z + fz * plan.fwd;
    const o = this.game.roads_near(cx, cz, plan.reach + 60);
    const roads: { w: number; p: Float32Array }[] = [];
    for (let i = 0; i < o.length; ) {
      const k = o[i] & 127, w = o[i + 1], n = o[i + 2];
      // Footways (7) and bus-lane overlays (10) do not count.
      if (k !== 7 && k !== 10) roads.push({ w, p: o.subarray(i + 3, i + 3 + n * 2) });
      i += 3 + n * 2;
    }
    const clear = (x: number, z: number) => {
      let best = 1e9;
      for (const r of roads)
        for (let i = 0; i + 3 < r.p.length; i += 2) {
          const ax = r.p[i], az = r.p[i + 1], dx = r.p[i + 2] - ax, dz = r.p[i + 3] - az;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t) - r.w / 2);
        }
      if (best < 2.2) return false;
      const q = this.game.resolve_circle(x, z, 0.6);
      return Math.abs(q[0] - Math.fround(x)) + Math.abs(q[1] - Math.fround(z)) < 1e-3;
    };
    // Reach along each ray from the centre, then eased so the outline has no spikes.
    const N = 64;
    const raw = new Float32Array(N);
    for (let a = 0; a < N; a++) {
      const dx = Math.cos((a / N) * Math.PI * 2), dz = Math.sin((a / N) * Math.PI * 2);
      let d = 0;
      while (d + 1.5 <= plan.reach && clear(cx + dx * (d + 1.5), cz + dz * (d + 1.5))) d += 1.5;
      raw[a] = d;
    }
    const reach = new Float32Array(N);
    for (let a = 0; a < N; a++) reach[a] = Math.min(raw[a], (raw[(a + N - 1) % N] + raw[a] + raw[(a + 1) % N]) / 3);
    if (Math.max(...reach) < 8) return;
    // World ray a at distance d, in the landmark's frame (x right, y ahead).
    const at = (a: number, d: number): [number, number] => {
      const wx = cx + Math.cos((a / N) * Math.PI * 2) * d - l.x, wz = cz + Math.sin((a / N) * Math.PI * 2) * d - l.z;
      return [wx * rx + wz * rz, wx * fx + wz * fz];
    };
    const patch = (pts: [number, number][], tex: BmTexId, tile: number, rgb: [number, number, number], lift: number) => {
      const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
      const geo = new THREE.ShapeGeometry(shape);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
      geo.rotateX(Math.PI / 2);
      const m = bmMaterial(tex, 1, 1, 0xffffff, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      // The photos are darker than sunlit stone and turf: lifted here.
      m.color.setRGB(...rgb);
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.y = lift;
      mesh.receiveShadow = true;
      mesh.name = 'ground';
      site.add(mesh);
    };
    const STONE: [number, number, number] = [1.75, 1.74, 1.7], TURF: [number, number, number] = [0.8, 1.55, 1.5];
    patch(Array.from({ length: N }, (_, a) => at(a, reach[a])), 'granite_tile', 3.2, STONE, 0.03);
    if (plan.lawn === 'island') {
      const turf = Array.from({ length: N }, (_, a) => at(a, Math.max(0, Math.min(46, reach[a] - 7))));
      patch(turf, 'sparse_grass', 5, TURF, 0.05);
      // The stone walk through the gate, front to back.
      let y0 = 0, y1 = 0;
      for (const [x, y] of turf) if (Math.abs(x) < 6) (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y));
      if (y1 - y0 > 10) patch([[-3.6, y0], [3.6, y0], [3.6, y1], [-3.6, y1]], 'granite_tile', 3.2, STONE, 0.07);
    }
  }

  /** The landmark's model into its place (quantised and meshopt-compressed: tools/asset-pipeline/compress_landmarks.mjs). */
  private async fetchModel(s: Landmarks['sites'][number]) {
    s.state = 1;
    if (s.proc) return this.buildProc(s);
    try {
      const gltf = await loadGlb(new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), `models/lm_${modelOf(s.id)}.glb`);
      const m = gltf.scene;
      const anchors: THREE.Object3D[] = [];
      m.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) {
          if (s.id === 'sungnyemun') cutEast(mesh);
          mesh.material = this.material((mesh.material as THREE.Material).name, s);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
        } else if (/^sign/.test(o.name)) anchors.push(o);
      });
      // The decoded vertex data (60 MB for the seven) is only drawn: not kept once uploaded.
      dropTreeAfterUpload(m);
      // Boards go on after the walk, so they keep their own materials.
      for (const o of anchors) {
        const mat = this.sign(s.id, o.name.replace(/^sign:?/, ''), o.scale.x, o.scale.y);
        if (mat) {
          const board = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
          board.name = 'board';
          o.add(board);
        }
      }
      // one lift for all of it on the land's heights (render/terrain.ts)
      padTree(m, s.g, this.pads.get(s.id));
      // Its shader programs first (main.ts: every light combination), so showing it compiles nothing.
      if (this.onModel) await this.onModel(m);
      s.g.add(m);
      s.g.updateMatrixWorld(true);
      s.model = m;
      s.state = 2;
    } catch {
      s.state = 0;
      s.retry = performance.now() + 15000;
    }
  }

  /** A landmark built in code: its module (its own chunk) fetched, then built a slice at a time. */
  private async buildProc(s: Landmarks['sites'][number]) {
    try {
      const { buildAqTower } = await import('./aqtower');
      const b = await buildAqTower(this.nightU, this.game.entrances());
      padTree(b.group, s.g, aqPad());
      if (this.onModel) await this.onModel(b.group);
      s.g.add(b.group);
      s.built = b;
      s.model = b.group;
      s.state = 2;
    } catch (e) {
      console.warn('landmark', s.id, e);
      s.state = 0;
      s.retry = performance.now() + 15000;
    }
  }

  /** Triangles and texture bytes of the landmarks built in code (debug). */
  procStats() {
    return this.sites.filter((s) => s.built).map((s) => ({ id: s.id, ...s.built!.stats }));
  }

  /** The model out of the scene and off the GPU (shared materials stay; name boards go with it). */
  private dropModel(s: Landmarks['sites'][number]) {
    const m = s.model;
    if (!m) return;
    if (s.built) {
      s.g.remove(m);
      s.built.dispose();
      s.built = undefined;
      s.model = undefined;
      s.state = 0;
      return;
    }
    s.g.remove(m);
    m.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      if (mesh.name === 'board') {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.map?.dispose();
        mat.dispose();
      }
    });
    s.model = undefined;
    s.state = 0;
  }

  /** Which landmarks have their model in the scene (debug). */
  loaded() {
    return this.sites.filter((s) => s.state === 2).map((s) => s.id);
  }

  update(px: number, pz: number, night: number) {
    const now = performance.now();
    if (!this.procAt) this.procAt = now + 2000;
    for (const s of this.sites) {
      const d = Math.hypot(s.x - px, s.z - pz);
      s.g.visible = d < (s.show ?? SHOW);
      if (s.state === 0 && d < LOAD && now >= s.retry && (!s.proc || now >= this.procAt)) void this.fetchModel(s);
      else if (s.state === 2 && d > DROP) this.dropModel(s);
      s.built?.tick(night);
    }
    for (const l of this.lamps) l.m.emissiveIntensity = l.day + (l.night - l.day) * night;
    this.nightU.value = night;
  }
}

/** 단청: the painted band of brackets under a palace eave, one metre a repeat. */
function dancheong() {
  const t = canvasTexture(256, 256, (g) => {
    g.fillStyle = '#1f6a58';
    g.fillRect(0, 0, 256, 256);
    // Bracket arms stepping out: red-brown blocks edged in white, blue and green between.
    for (let i = 0; i < 4; i++) {
      const x = i * 64;
      g.fillStyle = '#8f2f22';
      g.fillRect(x + 6, 150, 52, 62);
      g.fillRect(x + 14, 96, 36, 46);
      g.fillRect(x + 20, 44, 24, 44);
      g.fillStyle = '#27508f';
      g.fillRect(x + 22, 160, 20, 42);
      g.fillStyle = '#e9e3d0';
      for (const [a, b, c, d] of [[6, 150, 52, 4], [14, 96, 36, 4], [20, 44, 24, 4], [6, 208, 52, 4]]) g.fillRect(x + a, b, c, d);
      g.fillStyle = '#d7a93a';
      g.beginPath();
      g.arc(x + 32, 119, 7, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#c2553d';
      g.beginPath();
      g.arc(x + 32, 66, 5, 0, Math.PI * 2);
      g.fill();
    }
    // Bands along the top and bottom: the purlin and the head beam.
    g.fillStyle = '#7d2a1e';
    g.fillRect(0, 0, 256, 30);
    g.fillRect(0, 226, 256, 30);
    g.fillStyle = '#e9e3d0';
    g.fillRect(0, 30, 256, 3);
    g.fillRect(0, 223, 256, 3);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#27508f' : '#1f6a58';
      g.fillRect(i * 32 + 4, 6, 24, 18);
      g.fillRect(i * 32 + 4, 232, 24, 18);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** A glass curtain wall: 7.8 m a repeat (two storeys of five panes), spandrels at the floors. */
function curtain() {
  const t = canvasTexture(512, 512, (g) => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let fl = 0; fl < 2; fl++) {
      for (let i = 0; i < 5; i++) {
        const x = (i * 512) / 5, y = fl * 256;
        const k = 0.86 + rnd() * 0.2;
        g.fillStyle = `rgb(${Math.round(64 * k)}, ${Math.round(98 * k)}, ${Math.round(112 * k)})`;
        g.fillRect(x, y, 512 / 5, 256);
        // Spandrel panel over the floor slab.
        g.fillStyle = `rgb(${Math.round(46 * k)}, ${Math.round(66 * k)}, ${Math.round(76 * k)})`;
        g.fillRect(x, y + 204, 512 / 5, 52);
      }
    }
    g.fillStyle = '#aab0b3';
    for (let i = 0; i <= 5; i++) g.fillRect((i * 512) / 5 - 2, 0, 4, 512);
    for (const y of [0, 204, 256, 460]) g.fillRect(0, y - 1.5, 512, 3);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
