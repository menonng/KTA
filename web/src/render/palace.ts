// 경복궁 behind its outer wall: the halls, the corridors round the courts, the inner walls, courts,
// and ponds, from data/<region>.palace.json (tools/world/palace_halls.py: the outlines and their
// names are OpenStreetMap's, ODbL); lawns, woods and trees are render/parks.ts's. 근정전 and the gates are landmark models
// (render/landmarks.ts); the wall itself is render/gyeongbok.ts.
//
//   - A roof covers exactly the mapped outline (OSM draws the eaves). Its form follows the kind of
//     building on the city's aerial and street photographs: plain gables (맞배) over corridors and
//     wings, hipped gables (팔작) over the named halls, hollow slopes, corners turned up, lime on
//     the ridges of the greater ones. Heights, bays and overhang are rules on the depth of the
//     roof (estimates: OSM has none).
//   - Corridors: an open row of red posts to the court, squared stones and a coral panel with an
//     eight-sided window outside.
//   - Each surface has its own canvas texture (roof tiles with a normal map).
//   - Built cell by cell (CELL m) near the player in slices of a frame, merged by material, let go far off.
//     Halls stand level on one pad; corridors and walls bend with the land.
//   - On High and Ultra the buildings within NEAR m take a near form of real rafters, tiles, brackets
//     and joinery (render/palacefine.ts), built one at a time; the far form's part of the merged
//     meshes is left out while it stands (`mask`). `?nofine`: never.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { polySurface, type Climb, type Surface } from '../play/climb';
import { canvasTexture } from './bmtex';
import { gwhMaterial } from './gyeongbok';
import { canDraw } from './landmarks';
import { Fine, fineHall, floors, halfLen, rise, SPECS, TREAD, turnUp, type FineHall, type FM, type RoofForm as Roof, type Spec } from './palacefine';
import { blockTex, courtTex, gateFloorTex, netTex, PalaceArt, slabTex, wayTex } from './palacetex';
import { Q } from '../settings';
import { dropAfterUpload } from './lean';
import { padOf, PAD_ON } from './terrain';
import { snowTop } from './topsnow';
import { snowFloor } from './snowtracks';

const CELL = 110, BUILD = 760, DROP = 1100, MS = 1.5, ROUND = 700, LOW = 11, NEAR = 62, NEAR_OFF = 84;
type V3 = [number, number, number];
type G = CanvasRenderingContext2D;
/** cx, cz, ux, uz, half length, half depth (eaves), kind, open side, lime on the ridges. */
type Hall = [number, number, number, number, number, number, number, number, number];
interface Doc {
  park: [number, number][];
  halls: Hall[];
  walls: [number, number][][];
  ground: [number, [number, number][], [number, number][][]][];
  names: [number, number, string][];
}

const inRing = (p: [number, number][], x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---------------------------------------------------------------- textures

const P = { green: '#35806a', deep: '#1c5445', coral: '#c06a4c', red: '#7e3325', cream: '#e6dcc4', paper: '#cfc6ae', ink: '#26241f' };

function wrap(t: THREE.Texture) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Height (0..1) of the tiled roof at u (across: 4 rolls) and v (down the slope: 4 courses). */
function tileH(u: number, v: number) {
  const a = (((u * 4) % 1) + 1) % 1, d = Math.abs(a - 0.5);
  const roll = d < 0.21 ? 0.35 + 0.65 * Math.sqrt(1 - (d / 0.21) ** 2) : 0.3 * (1 - Math.sqrt(1 - ((0.5 - d) / 0.29 - 1) ** 2)) * 0.4;
  const c = (((v * 4 + (d < 0.21 ? 0 : 0.5)) % 1) + 1) % 1;
  return roll * 0.86 + 0.14 * c;
}
const TN = 256;
function tileTex() {
  return wrap(
    canvasTexture(TN, TN, (g) => {
      const r = rng(7), im = g.createImageData(TN, TN), d = im.data;
      const tone = Array.from({ length: 64 }, () => 0.84 + r() * 0.3);
      for (let y = 0; y < TN; y++)
        for (let x = 0; x < TN; x++) {
          const u = x / TN, v = 1 - y / TN, h = tileH(u, v);
          const lap = (((v * 4 + (h > 0.4 ? 0 : 0.5)) % 1) + 1) % 1;
          const k = (0.5 + 0.62 * h) * tone[(Math.floor(u * 8) * 8 + Math.floor(v * 4 + (h > 0.4 ? 0 : 0.5))) & 63] * (lap < 0.07 ? 0.6 : 1) * (0.95 + r() * 0.1);
          const i = (y * TN + x) * 4;
          d[i] = 92 * k;
          d[i + 1] = 89 * k;
          d[i + 2] = 86 * k;
          d[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    }),
  );
}
function tileNormal() {
  const t = wrap(
    canvasTexture(TN, TN, (g) => {
      const im = g.createImageData(TN, TN), d = im.data, e = 1 / TN;
      for (let y = 0; y < TN; y++)
        for (let x = 0; x < TN; x++) {
          const u = x / TN, v = 1 - y / TN;
          // (1.2 m a repeat, the rolls 0.09 m high)
          const nx = ((tileH(u - e, v) - tileH(u + e, v)) * 0.09) / (2 * e * 1.2), ny = ((tileH(u, v - e) - tileH(u, v + e)) * 0.09) / (2 * e * 1.2);
          const l = Math.hypot(nx, ny, 1), i = (y * TN + x) * 4;
          d[i] = 127.5 + (127.5 * nx) / l;
          d[i + 1] = 127.5 + (127.5 * ny) / l;
          d[i + 2] = 127.5 + 127.5 / l;
          d[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    }),
  );
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** The edge of the eaves, 0.6 m a repeat: round tile ends over the painted ends of the rafters. */
const edgeTex = () =>
  wrap(
    canvasTexture(128, 96, (g) => {
      g.fillStyle = '#3a3b3e';
      g.fillRect(0, 0, 128, 96);
      for (let k = 0; k < 2; k++) {
        const x = 32 + k * 64;
        g.fillStyle = '#4c4e52';
        g.beginPath();
        g.ellipse(x + 32, 22, 26, 20, 0, 0, Math.PI);
        g.ellipse(x - 32, 22, 26, 20, 0, 0, Math.PI);
        g.fill();
        for (const [r, c] of [[17, '#5e6066'], [12, '#46484d'], [6, '#676a70']] as const) {
          g.fillStyle = c;
          g.beginPath();
          g.arc(x, 20, r, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = '#5b2a20';
      g.fillRect(0, 44, 128, 52);
      for (let k = 0; k < 2; k++) {
        const x = 12 + k * 64;
        g.fillStyle = P.deep;
        g.fillRect(x, 50, 40, 40);
        g.strokeStyle = P.coral;
        g.lineWidth = 4;
        g.strokeRect(x + 3, 53, 34, 34);
        g.fillStyle = P.cream;
        g.beginPath();
        g.arc(x + 20, 70, 7, 0, 7);
        g.fill();
      }
    }),
  );

/** Under the eaves, 0.8 m along by 1 m deep: green rafters, pale boards between. */
const underTex = () =>
  wrap(
    canvasTexture(128, 128, (g) => {
      g.fillStyle = '#a56a50';
      g.fillRect(0, 0, 128, 128);
      for (let k = 0; k < 2; k++) {
        const x = 10 + k * 64, q = g.createLinearGradient(x, 0, x + 38, 0);
        q.addColorStop(0, '#1d4f42');
        q.addColorStop(0.45, '#4c9a80');
        q.addColorStop(1, '#1a473b');
        g.fillStyle = 'rgba(30,18,14,0.5)';
        g.fillRect(x + 38, 0, 9, 128);
        g.fillStyle = q;
        g.fillRect(x, 0, 38, 128);
        g.fillStyle = P.cream;
        g.fillRect(x, 98, 38, 4);
        g.fillStyle = P.coral;
        g.fillRect(x, 102, 38, 9);
      }
    }),
  );

const wood = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = 'rgba(20,14,10,0.45)';
  g.fillRect(x - 1, y - 1, w + 4, h + 4);
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/** One bay of doors (four leaves): fine lattice on paper over a boarded foot. */
const doorTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      g.fillStyle = P.red;
      g.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 4; k++) {
        const x = 6 + k * 62;
        wood(g, x, 12, 58, 232, P.green);
        g.fillStyle = P.paper;
        g.fillRect(x + 7, 20, 44, 152);
        g.fillStyle = '#2c6d5a';
        for (let i = 0; i < 6; i++) g.fillRect(x + 7 + i * 8.4, 20, 2.4, 152);
        for (const y0 of [22, 82, 146]) for (let i = 0; i < 4; i++) g.fillRect(x + 7, y0 + i * 7, 44, 2.4);
        g.fillStyle = P.deep;
        g.fillRect(x + 7, 182, 44, 54);
        g.fillStyle = '#4a8f78';
        g.fillRect(x + 11, 186, 36, 46);
        g.fillStyle = 'rgba(20,14,10,0.6)';
        g.fillRect(x + 27, 128, 4, 10);
      }
    }),
  );

/** One bay of a corridor's outer wall: squared stones, a coral panel, an eight-sided window. */
const outerTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(31);
      g.fillStyle = '#cbc6bc';
      g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 6; j++)
        for (let i = -1; i < 9; i++) {
          const k = 0.84 + r() * 0.18;
          g.fillStyle = `rgb(${182 * k},${176 * k},${166 * k})`;
          g.fillRect(i * 30 + (j % 2) * 15 + 2, 128 + j * 21 + 2, 26, 17);
        }
      g.fillStyle = P.red;
      g.fillRect(0, 118, 256, 9);
      g.fillStyle = '#c9b294';
      g.fillRect(0, 8, 256, 110);
      g.strokeStyle = '#3b4d47';
      g.lineWidth = 3;
      g.strokeRect(10, 16, 236, 94);
      g.fillStyle = '#c08a70';
      g.fillRect(15, 21, 226, 84);
      g.fillStyle = P.red;
      g.fillRect(0, 0, 256, 8);
      const oct = (s: number) => {
        g.beginPath();
        for (let k = 0; k < 8; k++) g.lineTo(128 + s * Math.cos((k + 0.5) * (Math.PI / 4)) * 1.25, 63 + s * Math.sin((k + 0.5) * (Math.PI / 4)));
        g.closePath();
      };
      oct(39);
      g.fillStyle = P.deep;
      g.fill();
      oct(33);
      g.fillStyle = '#29332f';
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = P.green;
      for (let k = 0; k < 14; k++) g.fillRect(84 + k * 7, 20, 3, 90);
      g.fillRect(80, 60, 100, 4);
      g.restore();
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = `rgba(60,50,40,${r() * 0.1})`;
        g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2);
      }
    }),
  );

/** One bay of a wall: a stone foot, then plaster between red timbers. */
const plasterTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(53);
      g.fillStyle = '#d5c7a6';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#c8c3b8';
      g.fillRect(0, 176, 256, 80);
      for (let j = 0; j < 4; j++)
        for (let i = -1; i < 9; i++) {
          const k = 0.82 + r() * 0.2;
          g.fillStyle = `rgb(${178 * k},${171 * k},${160 * k})`;
          g.fillRect(i * 30 + (j % 2) * 15 + 2, 178 + j * 20, 26, 16);
        }
      g.fillStyle = P.red;
      for (const y of [0, 78, 168]) g.fillRect(0, y, 256, 11);
      for (const x of [80, 168]) g.fillRect(x, 0, 9, 170);
      for (let i = 0; i < 1400; i++) {
        g.fillStyle = `rgba(70,55,40,${r() * 0.09})`;
        g.fillRect(r() * 256, r() * 256, 1 + r() * 4, 1 + r() * 3);
      }
    }),
  );

/** The museum's walls, 6 m a repeat: pale stone panels, a pair of small dark latticed windows. */
const museumTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(61);
      g.fillStyle = '#a49c8e';
      g.fillRect(0, 0, 256, 256);
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 4; i++) {
          const k = 0.93 + r() * 0.1;
          g.fillStyle = `rgb(${201 * k},${193 * k},${180 * k})`;
          g.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30);
        }
      for (const x of [62, 142]) {
        g.fillStyle = '#5d564b';
        g.fillRect(x - 4, 108, 60, 68);
        g.fillStyle = '#23282a';
        g.fillRect(x, 112, 52, 60);
        g.fillStyle = '#6d6353';
        for (let q = 1; q < 6; q++) (g.fillRect(x + q * 8.7, 112, 2, 60), g.fillRect(x, 112 + q * 10, 52, 2));
      }
    }),
  );

/** Red boards with studs: gable boards, gate leaves. 1.2 m a repeat. */
const boardTex = () =>
  wrap(
    canvasTexture(128, 128, (g) => {
      const r = rng(17);
      for (let k = 0; k < 5; k++) {
        const t = 0.86 + r() * 0.22;
        g.fillStyle = `rgb(${122 * t},${50 * t},${38 * t})`;
        g.fillRect(k * 25.6, 0, 25.6, 128);
        g.fillStyle = 'rgba(20,8,6,0.6)';
        g.fillRect(k * 25.6, 0, 2, 128);
      }
      for (let i = 0; i < 300; i++) {
        g.fillStyle = `rgba(30,12,8,${r() * 0.16})`;
        g.fillRect(r() * 128, r() * 128, 1, 6 + r() * 20);
      }
    }),
  );

/** Lime over the ridge tiles. */
const limeTex = () =>
  wrap(
    canvasTexture(128, 128, (g) => {
      const r = rng(23);
      g.fillStyle = '#b4afa3';
      g.fillRect(0, 0, 128, 128);
      // (weathered: grey runs down the lime)
      for (let i = 0; i < 60; i++) ((g.fillStyle = `rgba(82,78,70,${r() * 0.22})`), g.fillRect(r() * 128, r() * 60, 1 + r() * 4, 20 + r() * 70));
      for (let i = 0; i < 700; i++) {
        const k = r();
        g.fillStyle = k < 0.7 ? `rgba(110,102,88,${r() * 0.12})` : `rgba(255,255,250,${r() * 0.25})`;
        g.fillRect(r() * 128, r() * 128, 2 + r() * 9, 1 + r() * 4);
      }
    }),
  );

/** Still pond water with a little sky and murk in it, 8 m a repeat. */
const pondTex = () =>
  wrap(
    canvasTexture(256, 256, (g) => {
      const r = rng(101);
      g.fillStyle = '#39473a';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = r() < 0.5 ? `rgba(92,112,98,${r() * 0.16})` : `rgba(20,28,20,${r() * 0.18})`;
        const x = r() * 256, y = r() * 256, w = 14 + r() * 50, h = 1 + r() * 4;
        for (const o of [0, -256]) g.fillRect(x + o, y, w, h);
      }
    }),
  );

type Mat = 'tile' | 'edge' | 'under' | 'door' | 'outer' | 'plaster' | 'museum' | 'board' | 'lime' | 'red' | 'beam' | 'wall' | 'stone' | 'court' | 'pond' | 'sand' | 'pave' | 'way' | 'floor';

class Mats {
  private m = new Map<Mat, THREE.MeshStandardMaterial>();
  private night = 0;
  get(k: Mat) {
    let m = this.m.get(k);
    if (!m) this.m.set(k, (m = this.make(k)));
    this.glow(m, k);
    return m;
  }
  private make(k: Mat): THREE.MeshStandardMaterial {
    const pic = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.85, envMapIntensity: 0.5, vertexColors: true, ...o });
    // (the park layer's lawns lie at 2 and 3: the bare sand under them, courts, water and the way over them)
    const off = (k: number) => ({ polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k });
    const own = (n: string) => gwhMaterial(n, false)!.m;
    // (the terraces' granite has gone brown with age)
    const worn = (m: THREE.MeshStandardMaterial) => (m.color.setRGB(0.88, 0.81, 0.69), m);
    switch (k) {
      case 'tile': return snowTop(pic(tileTex(), { normalMap: tileNormal(), roughness: 0.78 }));
      case 'edge': return pic(edgeTex());
      case 'under': return pic(underTex(), { envMapIntensity: 0.9 });
      case 'door': return pic(doorTex());
      case 'outer': return pic(outerTex());
      case 'plaster': return pic(plasterTex());
      case 'museum': return pic(museumTex());
      case 'board': return pic(boardTex());
      case 'lime': return snowTop(pic(limeTex()));
      case 'red': {
        const t = own('gwh_red');
        t.color.setRGB(t.color.r * 1.2, t.color.g * 1.15, t.color.b * 1.1); // (석간주 posts read dark red, not black, in the eaves' shade)
        return t;
      }
      case 'beam': return own('gwh_beam');
      case 'wall': return own('gwh_wall');
      case 'stone': return worn(own('gwh_old'));
      case 'court': return snowFloor(pic(courtTex(), off(5)));
      case 'pond': return pic(pondTex(), { roughness: 0.12, envMapIntensity: 1.1, ...off(5) });
      case 'sand': {
        const t = Object.assign(own('gwh_sand'), off(1));
        t.color.setRGB(1.28, 1.06, 0.78); // (마사토 of the courts is yellower than the terrace's)
        return t;
      }
      case 'pave':
      case 'way': return snowFloor(pic(wayTex(), off(7)));
      case 'floor': return snowTop(pic(gateFloorTex()));
    }
  }
  /** The lamps in the courts at night: walls and timber glow a little, warm, as from below. */
  private glow(m: THREE.MeshStandardMaterial, k: Mat) {
    const lit = { under: 0.5, door: 0.42, outer: 0.34, plaster: 0.34, museum: 0.2, beam: 0.45, wall: 0.45, red: 0.4, edge: 0.3 }[k as string];
    if (!lit) return;
    if (!m.emissiveMap) {
      m.emissiveMap = m.map;
      m.emissive.setHex(0xffd9a8).multiply(m.color);
    }
    // (a little by day as well: under deep eaves the light comes up from the pale ground)
    m.emissiveIntensity = lit * this.night + (k === 'under' || k === 'beam' || k === 'wall' ? 0.07 : 0.03) * (1 - this.night);
  }
  setNight(n: number) {
    this.night = n;
    for (const [k, m] of this.m) this.glow(m, k);
  }
}

// ---------------------------------------------------------------- geometry

export class Buf {
  p: number[] = [];
  n: number[] = [];
  t: number[] = [];
  c: number[] = [];
  pad: number[] = [];
}

/** Triangles by material in one building's frame: x along its length, z across, y over its ground. */
export class Bag<M extends string = Mat> {
  readonly b = new Map<M, Buf>();
  private o = [0, 0, 1, 0, 0, 0];
  /** Origin (x, z), axis and pad (null: bends with the land). */
  frame(x: number, z: number, ux: number, uz: number, pad: number | null) {
    this.o = [x, z, ux, uz, pad ?? 0, pad === null ? 0 : PAD_ON];
  }
  tri(m: M, A: V3, B: V3, C: V3, ua: number[], ub: number[], uc: number[], k = 1, N?: V3[]) {
    let b = this.b.get(m);
    if (!b) this.b.set(m, (b = new Buf()));
    const [ox, oz, ux, uz, pad, on] = this.o;
    const nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]), nz = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-7) return;
    const uv = [ua, ub, uc];
    [A, B, C].forEach((q, i) => {
      const n = N ? N[i] : ([nx / l, ny / l, nz / l] as V3);
      b!.p.push(ox + ux * q[0] - uz * q[2], q[1], oz + uz * q[0] + ux * q[2]);
      b!.n.push(ux * n[0] - uz * n[2], n[1], uz * n[0] + ux * n[2]);
      b!.t.push(uv[i][0], uv[i][1]);
      b!.c.push(k, k, k);
      b!.pad.push(pad, on);
    });
  }
  /** Corners in turn, seen anticlockwise. */
  quad(m: M, A: V3, B: V3, C: V3, D: V3, ua: number[], ub: number[], uc: number[], ud: number[], k = 1, N?: V3[]) {
    this.tri(m, A, B, C, ua, ub, uc, k, N && [N[0], N[1], N[2]]);
    this.tri(m, A, C, D, ua, uc, ud, k, N && [N[0], N[2], N[3]]);
  }
  /** An upright face from (x0, z0) to (x1, z1), its outside on the right of that run; texture n times along, once up (or `tile` m). */
  face(m: M, x0: number, z0: number, x1: number, z1: number, y0: number, y1: number, n = 1, tile = 0, k = 1) {
    const L = Math.hypot(x1 - x0, z1 - z0), u = tile ? L / tile : n, v0 = tile ? y0 / tile : 0, v1 = tile ? y1 / tile : 1;
    if (!this.o[5] && L > 7) {
      // (what bends with the land bends in short lengths)
      const q = Math.ceil(L / 5);
      for (let i = 0; i < q; i++) {
        const a = i / q, b = (i + 1) / q, A: V3 = [x0 + (x1 - x0) * a, y0, z0 + (z1 - z0) * a], C: V3 = [x0 + (x1 - x0) * b, y0, z0 + (z1 - z0) * b];
        this.quad(m, A, C, [C[0], y1, C[2]], [A[0], y1, A[2]], [u * a, v0], [u * b, v0], [u * b, v1], [u * a, v1], k);
      }
      return;
    }
    this.quad(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [0, v0], [u, v0], [u, v1], [0, v1], k);
  }
  /** Four faces round a box, and its top. */
  box(m: M, x: number, z: number, hx: number, hz: number, y0: number, y1: number, tile = 2.4, k = 1, top: M | null = m) {
    this.face(m, x - hx, z + hz, x + hx, z + hz, y0, y1, 1, tile, k);
    this.face(m, x + hx, z + hz, x + hx, z - hz, y0, y1, 1, tile, k);
    this.face(m, x + hx, z - hz, x - hx, z - hz, y0, y1, 1, tile, k);
    this.face(m, x - hx, z - hz, x - hx, z + hz, y0, y1, 1, tile, k);
    if (top && !this.o[5] && hx > 4) {
      const q = Math.ceil(hx / 2.5);
      for (let i = 0; i < q; i++) {
        const a = x - hx + (2 * hx * i) / q, b = x - hx + (2 * hx * (i + 1)) / q;
        this.quad(top, [a, y1, z + hz], [b, y1, z + hz], [b, y1, z - hz], [a, y1, z - hz], [a / tile, 0], [b / tile, 0], [b / tile, (2 * hz) / tile], [a / tile, (2 * hz) / tile], k);
      }
    } else if (top) this.quad(top, [x - hx, y1, z + hz], [x + hx, y1, z + hz], [x + hx, y1, z - hz], [x - hx, y1, z - hz], [0, 0], [(2 * hx) / tile, 0], [(2 * hx) / tile, (2 * hz) / tile], [0, (2 * hz) / tile], k);
  }
  /** A bar from p to q, w wide and h high over that line. */
  bar(m: M, p: V3, q: V3, w: number, h: number, k = 1) {
    const dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sx = (-dz / l) * (w / 2), sz = (dx / l) * (w / 2), L = Math.hypot(l, q[1] - p[1]);
    const c = (o: V3, s: number, y: number): V3 => [o[0] + sx * s, o[1] + y, o[2] + sz * s];
    this.quad(m, c(p, 1, 0), c(q, 1, 0), c(q, 1, h), c(p, 1, h), [0, 0], [L, 0], [L, h], [0, h], k);
    this.quad(m, c(q, -1, 0), c(p, -1, 0), c(p, -1, h), c(q, -1, h), [0, 0], [L, 0], [L, h], [0, h], k);
    this.quad('tile' as M, c(p, 1, h), c(q, 1, h), c(q, -1, h), c(p, -1, h), [0, 0.1], [L / 1.2, 0.1], [L / 1.2, 0.15], [0, 0.15]);
    for (const [o, s] of [[p, -1], [q, 1]] as const) this.quad(m, c(o, s, 0), c(o, -s, 0), c(o, -s, h), c(o, s, h), [0, 0], [w, 0], [w, h], [0, h], k * 0.9);
  }
  post(x: number, z: number, y0: number, y1: number, r: number, m: M = 'red' as M, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = (-i / n) * Math.PI * 2, b = (-(i + 1) / n) * Math.PI * 2;
      const na: V3 = [Math.cos(a), 0, Math.sin(a)], nb: V3 = [Math.cos(b), 0, Math.sin(b)];
      const p = (q: V3, y: number): V3 => [x + q[0] * r, y, z + q[2] * r];
      this.quad(m, p(na, y0), p(nb, y0), p(nb, y1), p(na, y1), [i / n, y0 / 1.2], [(i + 1) / n, y0 / 1.2], [(i + 1) / n, y1 / 1.2], [i / n, y1 / 1.2], 1, [na, nb, nb, na]);
    }
  }
}

/** A convex piece of ground (x, z) cut into the same half squares as the open ground near the camera (terrainground.ts, 8 m). */
const GRID = 8;
export function* cutByGrid(poly: number[][]): Generator<number[][]> {
  const clip = (p: number[][], f: (q: number[]) => number) => {
    const out: number[][] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], fa = f(a), fb = f(b);
      if (fa >= 0) out.push(a);
      if (fa >= 0 !== fb >= 0) out.push([a[0] + ((b[0] - a[0]) * fa) / (fa - fb), a[1] + ((b[1] - a[1]) * fa) / (fa - fb)]);
    });
    return out;
  };
  const xs = poly.map((p) => p[0]), z0 = Math.floor(Math.min(...poly.map((p) => p[1])) / GRID), z1 = Math.ceil(Math.max(...poly.map((p) => p[1])) / GRID);
  for (let i = Math.floor(Math.min(...xs) / GRID); i < Math.ceil(Math.max(...xs) / GRID); i++) {
    const col = clip(clip(poly, (p) => p[0] - i * GRID), (p) => (i + 1) * GRID - p[0]);
    if (col.length < 3) continue;
    for (let j = z0; j < z1; j++) {
      const c = clip(clip(col, (p) => p[1] - j * GRID), (p) => (j + 1) * GRID - p[1]);
      if (c.length < 3) continue;
      const d = (p: number[]) => p[0] - i * GRID + p[1] - (j + 1) * GRID;
      for (const h of [clip(c, d), clip(c, (p) => -d(p))]) if (h.length > 2) yield h;
    }
  }
}

function roof(B: Bag, R: Roof, bodyA: number, bodyB: number) {
  const { a, b, y, tg } = R, ns = Math.max(4, Math.min(26, Math.round(a / 0.9)));
  const ts = tg > 0 ? [0, tg * 0.33, tg * 0.66, tg - 1e-6, tg, (tg + 1) / 2, 1] : [0, 0.33, 0.66, 1];
  const at = (t: number, s: number): V3 => [s * halfLen(R, t), y + rise(R, t) + turnUp(R, t, s), b * (1 - t)];
  for (const sg of [1, -1]) {
    // (sg -1: turned half round, so the winding stays)
    const T = (p: V3): V3 => [p[0] * sg, p[1], p[2] * sg];
    let v = 0;
    for (let i = 0; i + 1 < ts.length; i++) {
      const t0 = ts[i], t1 = ts[i + 1];
      if (t1 - t0 < 1e-5) continue;
      const dv = Math.hypot(b * (t1 - t0), rise(R, t1) - rise(R, t0)) / 1.2;
      const e = 0.02, nm = (t: number): V3 => {
        const g = (rise(R, Math.min(1, t + e)) - rise(R, Math.max(0, t - e))) / (Math.min(1, t + e) - Math.max(0, t - e)) / b, l = Math.hypot(g, 1);
        return [0, 1 / l, (g / l) * sg];
      };
      const n0 = nm(t0), n1 = nm(t1);
      for (let j = 0; j < ns; j++) {
        const s0 = (j / ns) * 2 - 1, s1 = ((j + 1) / ns) * 2 - 1, A = at(t0, s0), Q = at(t0, s1), C = at(t1, s1), D = at(t1, s0);
        B.quad('tile', T(A), T(Q), T(C), T(D), [A[0] / 1.2, v], [Q[0] / 1.2, v], [C[0] / 1.2, v + dv], [D[0] / 1.2, v + dv], 1, [n0, n0, n1, n1]);
      }
      v += dv;
    }
    const zi = bodyB, ti = 1 - zi / b, yi = y + rise(R, Math.max(0, ti)) - 0.34;
    for (let j = 0; j < ns; j++) {
      const s0 = (j / ns) * 2 - 1, s1 = ((j + 1) / ns) * 2 - 1, A = at(0, s0), Q = at(0, s1);
      const lo = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]];
      B.quad('edge', T(lo(A, 0.4)), T(lo(Q, 0.4)), T(lo(Q, -0.04)), T(lo(A, -0.04)), [A[0] / 0.6, 0], [Q[0] / 0.6, 0], [Q[0] / 0.6, 1], [A[0] / 0.6, 1]);
      const k0 = Math.max(-bodyA, Math.min(bodyA, A[0])), k1 = Math.max(-bodyA, Math.min(bodyA, Q[0]));
      B.quad('under', T([k0, yi, zi]), T([k1, yi, zi]), T(lo(Q, 0.4)), T(lo(A, 0.4)), [A[0] / 0.8, 1], [Q[0] / 0.8, 1], [Q[0] / 0.8, 0], [A[0] / 0.8, 0]);
    }
    // the ends
    const x1 = R.r - 0.1;
    if (tg > 0) {
      const ne = Math.max(3, Math.round(b / 1.2)), m = [0, tg * 0.33, tg * 0.66, tg];
      const ae = (t: number, s: number): V3 => [a - ((a - x1) * t) / tg, y + rise(R, t) + turnUp(R, t, s), -s * b * (1 - t)];
      const g = Math.atan2(rise(R, tg), a - x1), n: V3 = [Math.sin(g) * sg, Math.cos(g), 0];
      let w = 0;
      for (let i = 0; i < 3; i++) {
        const dv = Math.hypot(((a - x1) * tg) / 3 / tg, rise(R, m[i + 1]) - rise(R, m[i])) / 1.2;
        for (let j = 0; j < ne; j++) {
          const s0 = (j / ne) * 2 - 1, s1 = ((j + 1) / ne) * 2 - 1, A = ae(m[i], s0), Q = ae(m[i], s1), C = ae(m[i + 1], s1), D = ae(m[i + 1], s0);
          B.quad('tile', T(A), T(Q), T(C), T(D), [-A[2] / 1.2, w], [-Q[2] / 1.2, w], [-C[2] / 1.2, w + dv], [-D[2] / 1.2, w + dv], 1, [n, n, n, n]);
          if (i) continue;
          const lo = (p: V3, d: number): V3 => [p[0], p[1] - d, p[2]];
          B.quad('edge', T(lo(A, 0.4)), T(lo(Q, 0.4)), T(lo(Q, -0.04)), T(lo(A, -0.04)), [A[2] / 0.6, 0], [Q[2] / 0.6, 0], [Q[2] / 0.6, 1], [A[2] / 0.6, 1]);
          const c0 = Math.max(-bodyB, Math.min(bodyB, A[2])), c1 = Math.max(-bodyB, Math.min(bodyB, Q[2]));
          B.quad('under', T([bodyA, yi, c0]), T([bodyA, yi, c1]), T(lo(Q, 0.4)), T(lo(A, 0.4)), [A[2] / 0.8, 1], [Q[2] / 0.8, 1], [Q[2] / 0.8, 0], [A[2] / 0.8, 0]);
        }
        w += dv;
      }
    }
    // the gable, boarded, and the lime or tile bars on its edges
    const gx = tg > 0 ? x1 - 0.05 : bodyA + 0.12, gt = tg > 0 ? [tg, (tg + 1) / 2, 1] : [0.02, 0.33, 0.66, 1], foot = tg > 0 ? y + rise(R, tg) - 0.1 : 0;
    for (let i = 0; i + 1 < gt.length; i++) {
      const y0 = y + rise(R, gt[i]) - 0.1, y1 = y + rise(R, gt[i + 1]) - 0.1, z0 = b * (1 - gt[i]), z1 = b * (1 - gt[i + 1]);
      // (맞배: the boards hang a little under the eaves, longest in the middle)
      const f0 = tg > 0 ? foot : y - 0.15 - 0.5 * gt[i], f1 = tg > 0 ? foot : y - 0.15 - 0.5 * gt[i + 1];
      B.quad('board', T([gx, f0, z0]), T([gx, f1, z1]), T([gx, y1, z1]), T([gx, y0, z0]), [-z0 / 1.2, f0 / 1.2], [-z1 / 1.2, f1 / 1.2], [-z1 / 1.2, y1 / 1.2], [-z0 / 1.2, y0 / 1.2]);
      B.quad('board', T([gx, f1, -z1]), T([gx, f0, -z0]), T([gx, y0, -z0]), T([gx, y1, -z1]), [z1 / 1.2, f1 / 1.2], [z0 / 1.2, f0 / 1.2], [z0 / 1.2, y0 / 1.2], [z1 / 1.2, y1 / 1.2]);
    }
    const rm: Mat = R.white ? 'lime' : 'stone', k = R.white ? 1 : 0.42, w = R.white ? 0.42 : 0.3, h = R.white ? 0.5 : 0.24;
    const ex = tg > 0 ? R.r + 0.2 : a - 0.2;
    for (const q of [1, -1]) {
      const V = (t: number): V3 => T([ex, y + rise(R, t) + 0.02 + (tg > 0 ? 0 : R.lift), q * b * (1 - t)]);
      const vt = tg > 0 ? [tg, (tg + 1) / 2, 0.97] : [0.04, 0.5, 0.97];
      B.bar(rm, V(vt[0]), V(vt[1]), w * 0.85, h * 0.8, k);
      B.bar(rm, V(vt[1]), V(vt[2]), w * 0.85, h * 0.8, k);
      if (tg > 0) {
        const c = (t: number): V3 => T([halfLen(R, t) - 0.1, y + rise(R, t) + turnUp(R, t, 1) + 0.02, q * (b * (1 - t) - 0.1)]);
        const us = [0.02, tg * 0.4, tg * 0.98];
        B.bar(rm, c(us[0]), c(us[1]), w * 0.85, h * 0.8, k);
        B.bar(rm, c(us[1]), c(us[2]), w * 0.85, h * 0.8, k);
        if (R.white) for (let i = 0; i < 4; i++) {
          const p = c(tg * (0.05 + i * 0.05));
          B.box('stone', p[0], p[2], 0.07, 0.07, p[1] + h * 0.7, p[1] + h * 0.7 + 0.42, 1, 0.4);
        }
      }
    }
  }
  if (R.bent) return; // (무량갓: no ridge)
  // the ridge, sagging a little, with a finial at each end of the greater roofs
  const rm: Mat = R.white ? 'lime' : 'stone', k = R.white ? 1 : 0.42, rx = tg > 0 ? R.r + 0.3 : a - 0.1, h = R.white ? 0.75 : 0.36, N = Math.max(6, Math.ceil(a / 2.5));
  const top = (s: number): V3 => [s * rx, y + R.H - 0.1 + (R.white ? 0.3 : 0.12) * s * s + (tg > 0 ? 0 : R.lift * s ** 4), 0];
  for (let i = 0; i < N; i++) B.bar(rm, top((i / N) * 2 - 1), top(((i + 1) / N) * 2 - 1), R.white ? 0.5 : 0.36, h, k);
  if (R.white) for (const s of [-1, 1]) {
    B.box('stone', s * (rx - 0.15), 0, 0.42, 0.24, top(1)[1] + 0.3, top(1)[1] + 1.35, 1, 0.36);
    B.box('stone', s * (rx - 0.45), 0, 0.22, 0.2, top(1)[1] + 1.3, top(1)[1] + 1.75, 1, 0.36);
  }
}

export interface PalaceDeps {
  game: Game;
  scene: THREE.Scene;
  climb?: Climb;
  compile?: (o: THREE.Object3D) => Promise<unknown>;
}
interface Cell { meshes: Map<Mat, THREE.Mesh>; parts: Map<Hall, Map<Mat, [number, number]>>; key: string; x: number; z: number; halls: Hall[]; walls: [number, number, number, number][]; group: THREE.Group | null; busy: boolean; tris: number }

/** Kinds of `halls` in the data. */
const K = { wing: 0, hall: 1, gate: 2, pavilion: 3, hex: 4, museum: 5 };
const isHip = (k: number) => k === K.hall || k === K.pavilion || k === K.museum;

/** Halls with a form of their own, and the names on the gates' boards. */
const named = new Map<Hall, string>();
const BOARDS: Record<string, [string, string, string]> = { 사정문: ['思政門', '사정문', 'white'], 향오문: ['嚮五門', '향오문', 'white'], 양의문: ['兩儀門', '양의문', 'white'] };
const specOf = (h: Hall): Spec | undefined => SPECS[named.get(h) ?? ''];
/** Gates standing in the middle of a corridor the map draws in one: name, on the axis at x, near z (from photographs; widths estimated). */
const GATES: [string, number, number, number][] = [['향오문', 4547.0, -2424.2, 5.6], ['양의문', 4547.9, -2475.05, 5.6]];

/** What a hall stands on and how high its eaves are, by its kind and depth (rules, not surveys). */
function heights(h: Hall) {
  const b = h[5], k = h[6], s = specOf(h);
  if (s) return { base: s.base, body: s.body, ov: s.ov };
  if (k === K.pavilion) return { base: 0.9, body: 9.3, ov: 2.6 };
  if (k === K.museum) return { base: 1.6, body: Math.min(6.2, 4 + b * 0.18), ov: Math.min(1.6, b * 0.2) };
  if (k === K.gate) return { base: 0.35, body: Math.min(4.6, 3.0 + b * 0.28), ov: Math.min(1.4, b * 0.34) };
  if (k === K.hall) return { base: b > 6 ? 1.2 : 0.8, body: Math.min(5.2, 2.7 + b * 0.27), ov: Math.min(2.4, 0.9 + b * 0.13) };
  return { base: 0.35, body: h[7] ? 3.55 : Math.min(3.3, 2.2 + b * 0.28), ov: Math.min(1.25, b * 0.3) };
}

/** The measures both forms of a building share. */
function form(h: Hall): FineHall {
  const [cx, cz, ux, uz, a, b, kind, open, white] = h, spec = specOf(h), { base, body, ov } = heights(h), hip = isHip(kind);
  const C = (s: number, t: number) => [cx + ux * a * s - uz * b * t, cz + uz * a * s + ux * b * t];
  // corridors bend with the land, the rest stands level
  const pad = kind === K.wing && a > 9 ? null : padOf([...C(-1, -1), ...C(1, -1), ...C(1, 1), ...C(-1, 1)]);
  const eave = spec?.eave ?? 0.25, y = base + body + eave, H = b * (hip ? 0.66 : 0.6), w = !!white || !!spec;
  const roof: Roof = hip
    ? { a, b, r: Math.max(a * 0.25, a - b * 0.62), tg: 0.46, H, y, lift: Math.min(1.1, 0.3 + b * 0.06), white: w, bent: spec?.bent }
    : { a, b, r: a, tg: 0, H, y, lift: 0.12, white: w };
  // (doors on the sunny side)
  const front = Math.abs(ux) > 0.7 ? (ux > 0 ? 1 : -1) : (Math.round(cx * 3) & 1 ? 1 : -1);
  return { a, b, ba: a - (hip ? ov : Math.min(0.75, a * 0.2)), bb: b - ov, base, body, eave, kind: kind === K.gate ? 'gate' : hip ? 'hall' : 'wing', open, front, seed: Math.round(cx * 7 + cz * 13), roof, spec, pad, x: cx, z: cz, ux, uz };
}

function hallMesh(B: Bag, h: Hall) {
  const [cx, cz, ux, uz, , b, kind, open] = h;
  if (kind === K.hex) return hexMesh(B, cx, cz);
  const { ba, bb, base, body, pad, roof: R } = form(h), hip = isHip(kind), eave = R.y;
  B.frame(cx, cz, ux, uz, pad);
  roof(B, R, ba, bb);
  // foundation
  const fa = ba + (hip ? 1.0 : 0.45), fb = bb + (hip ? 1.0 : 0.6);
  B.box('stone', 0, 0, fa, fb, -0.7, base, 2.4, 0.92);
  if (kind === K.museum) {
    for (const s of [1, -1]) {
      B.face('museum', -ba * s, bb * s, ba * s, bb * s, base, eave + 0.4, Math.max(1, Math.round((2 * ba) / 6)));
      B.face('museum', ba * s, bb * s, ba * s, -bb * s, base, eave + 0.4, Math.max(1, Math.round((2 * bb) / 6)));
    }
    return;
  }
  const n = Math.max(1, Math.round((2 * ba) / (hip ? 3.6 : 3.1))), nb = Math.max(1, Math.round((2 * bb) / 3.1));
  const y0 = base, y1 = base + body, top = y1 - 0.42;
  const xs = Array.from({ length: n + 1 }, (_, i) => -ba + (2 * ba * i) / n), zs = Array.from({ length: nb + 1 }, (_, i) => -bb + (2 * bb * i) / nb);
  const rr = Math.min(0.24, 0.13 + b * 0.012);
  // head beams, and the painted strip between them and the rafters
  const y2 = eave + rise(R, Math.max(0, 1 - bb / b)) - 0.3;
  for (const s of [1, -1]) {
    B.face('beam', -ba * s, bb * s, ba * s, bb * s, top, y1, n);
    B.face('beam', ba * s, bb * s, ba * s, -bb * s, top, y1, nb);
    B.face('wall', -ba * s, bb * s, ba * s, bb * s, y1, y2, n * 3);
    if (hip) B.face('wall', ba * s, bb * s, ba * s, -bb * s, y1, y2, nb * 3);
    else B.face('plaster', ba * s, bb * s, ba * s, -bb * s, y1, y2, nb);
  }
  for (let i = 0, q = Math.ceil(ba / 3); i < q; i++) {
    const p0 = -ba + (2 * ba * i) / q, p1 = -ba + (2 * ba * (i + 1)) / q;
    B.quad('under', [p0, y1 - 0.05, -bb], [p1, y1 - 0.05, -bb], [p1, y1 - 0.05, bb], [p0, y1 - 0.05, bb], [p0 / 0.8, 0], [p1 / 0.8, 0], [p1 / 0.8, 2 * bb], [p0 / 0.8, 2 * bb], 0.5);
  }
  if (kind === K.pavilion) {
    // 경회루: 48 stone posts under an open upper floor
    const f = base + 4.7;
    for (const x of xs) for (const z of zs) B.box('stone', x, z, 0.42, 0.42, base, f - 0.5, 2.4, 1);
    B.box('red', 0, 0, ba + 0.7, bb + 0.7, f - 0.55, f, 1.2, 0.8);
    B.quad('under', [-ba, f - 0.56, -bb], [ba, f - 0.56, -bb], [ba, f - 0.56, bb], [-ba, f - 0.56, bb], [0, 0], [40, 0], [40, 30], [0, 30], 0.6);
    for (const x of xs) for (const z of zs) B.post(x, z, f, top, 0.24);
    for (const s of [1, -1]) {
      // the inner rows of posts, and the lattice hung up under the ceiling between them
      B.face('door', -(ba - 3) * s, (bb - 3) * s, (ba - 3) * s, (bb - 3) * s, top - 1.1, top, n);
      B.face('door', (ba - 3) * s, (bb - 3) * s, (ba - 3) * s, -(bb - 3) * s, top - 1.1, top, nb);
      // the railing
      B.box('red', 0, (bb + 0.6) * s, ba + 0.7, 0.05, f + 0.85, f + 0.97, 1.2);
      B.box('red', (ba + 0.6) * s, 0, 0.05, bb + 0.7, f + 0.85, f + 0.97, 1.2);
      B.box('board', 0, (bb + 0.6) * s, ba + 0.65, 0.03, f, f + 0.45, 1.2);
      B.box('board', (ba + 0.6) * s, 0, 0.03, bb + 0.65, f, f + 0.45, 1.2);
    }
    return;
  }
  for (const x of xs) for (const s of [-1, 1]) B.post(x, bb * s, y0, top + 0.05, rr);
  for (const z of zs.slice(1, -1)) for (const s of [-1, 1]) B.post(ba * s, z, y0, top + 0.05, rr);
  // ends
  for (const s of [1, -1]) B.face(hip && nb > 2 ? 'door' : 'plaster', (ba - 0.05) * s, bb * s, (ba - 0.05) * s, -bb * s, y0, top, nb);
  if (kind === K.gate) {
    // leaves on the middle posts, folded back; the arrow rail over them
    for (const s of [1, -1]) B.face('plaster', -(ba - 0.12) * s, bb * s, -(ba - 0.12) * s, -bb * s, y0, top, nb);
    for (const x of xs) B.post(x, 0, y0, top + 0.05, rr);
    B.box('red', 0, 0, ba, 0.09, top - 0.75, top - 0.55, 1.2);
    for (let i = 0; i < n; i++) {
      const m = Math.max(3, Math.round((2 * ba) / n / 0.3));
      for (let q = 1; q < m; q++) B.box('red', xs[i] + ((xs[i + 1] - xs[i]) * q) / m, 0, 0.03, 0.03, top - 0.55, top, 1.2);
      const lw = Math.max(0.3, ((xs[i + 1] - xs[i]) / 2) * 0.9);
      for (const [x, d] of [[xs[i], 1], [xs[i + 1], -1]]) B.box('board', x + d * (rr + 0.08), -lw / 2 - 0.1, 0.045, lw / 2, y0 + 0.08, top - 0.76, 1.2);
    }
    return;
  }
  for (const s of [1, -1]) {
    // s: which long side; the open one (corridors) looks into the court
    if (open === s) continue;
    if (open) {
      B.face('outer', -ba * s, bb * s, ba * s, bb * s, y0 - 0.3, top, n);
      B.face('plaster', ba * s, (bb - 0.14) * s, -ba * s, (bb - 0.14) * s, y0, top, n);
      continue;
    }
    // doors on the sunny side, or on both of a hall; storerooms show plaster behind
    const south = Math.abs(ux) > 0.7 ? ux * s > 0 : (Math.round(cx * 3) & 1) * 2 - 1 === s;
    B.face(hip || south ? 'door' : 'plaster', -(ba - 0) * s, (bb - 0.05) * s, ba * s, (bb - 0.05) * s, y0, top, n);
    if (hip && south && base > 0.5) for (let q = 0; q < 4; q++) B.box('stone', 0, (fb + 0.17 + q * 0.34) * s, Math.min(3, ba * 0.35), 0.18, -0.6, base * (1 - (q + 1) / 5), 2.4);
  }
}

/** 향원정: six sides, two storeys, a pointed roof on an island. */
function hexMesh(B: Bag, cx: number, cz: number) {
  B.frame(cx, cz, 1, 0, padOf([cx - 4, cz - 4, cx + 4, cz - 4, cx + 4, cz + 4, cx - 4, cz + 4]));
  const p = (r: number, i: number, y: number): V3 => [r * Math.cos((-i * Math.PI) / 3), y, r * Math.sin((-i * Math.PI) / 3)];
  const ring = (m: Mat, r: number, y0: number, y1: number, n: number, k = 1) => {
    for (let i = 0; i < 6; i++) {
      const a = p(r, i, y0), b = p(r, i + 1, y0);
      B.face(m, a[0], a[2], b[0], b[2], y0, y1, n, 0, k);
    }
  };
  const slab = (r0: number, y0: number, r1: number, y1: number, m: Mat, lift: number, N = 4) => {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < N; j++) {
        const q = (r: number, y: number, f: number, l: number): V3 => {
          const a = p(r, i, 0), b = p(r, i + 1, 0);
          return [a[0] + (b[0] - a[0]) * f, y + l * (2 * f - 1) ** 4, a[2] + (b[2] - a[2]) * f];
        };
        const f0 = j / N, f1 = (j + 1) / N, A = q(r0, y0, f0, lift), Q = q(r0, y0, f1, lift), C = q(r1, y1, f1, 0), D = q(r1, y1, f0, 0);
        const w = (r: number, f: number) => (r * f) / 1.2;
        if (m === 'under') B.quad(m, D, C, Q, A, [w(r0, f0), 1], [w(r0, f1), 1], [w(r0, f1), 0], [w(r0, f0), 0]);
        else B.quad(m, A, Q, C, D, [w(r0, f0), 0], [w(r0, f1), 0], [w(r1, f1), 2], [w(r1, f0), 2]);
      }
  };
  ring('stone', 4.6, -0.6, 0.7, 2);
  slab(4.6, 0.7, 0.01, 0.7, 'stone', 0, 1);
  for (const [r, y0, y1, e, r1, rTop] of [[3.3, 0.7, 3.5, 5.2, 3.0, 4.75], [2.8, 4.9, 7.4, 4.6, 0.12, 10.6]] as const) {
    for (let i = 0; i < 6; i++) B.post(...([p(r, i, 0)[0], p(r, i, 0)[2]] as [number, number]), y0, y1, 0.15);
    ring('door', r - 0.12, y0, y1 - 0.35, 1);
    ring('beam', r, y1 - 0.35, y1, 1);
    ring('wall', r, y1, y1 + 0.55, 2);
    slab(e, y1 + 0.3, r1, rTop, 'tile', 0.4);
    slab(e, y1 - 0.02, r, y1 + 0.5, 'under', 0.4);
    ring('edge', e, y1, y1 + 0.32, 8);
  }
  B.post(0, 0, 10.4, 11.6, 0.2, 'stone');
}

/** The inner walls: squared stones under a small tiled coping. */
function wallMesh(B: Bag, [x0, z0, x1, z1]: [number, number, number, number]) {
  const L = Math.hypot(x1 - x0, z1 - z0) / 2;
  if (L < 0.3) return;
  const ux = (x1 - x0) / 2 / L, uz = (z1 - z0) / 2 / L, h = 2.15, e = 0.62;
  B.frame((x0 + x1) / 2, (z0 + z1) / 2, ux, uz, null);
  const n = L / 1.6;
  for (const s of [1, -1]) {
    B.quad('outer', [-L * s, -0.2, 0.3 * s], [L * s, -0.2, 0.3 * s], [L * s, h, 0.3 * s], [-L * s, h, 0.3 * s], [0, 0], [n, 0], [n, 0.48], [0, 0.48]);
    B.quad('tile', [-L * s, h, e * s], [L * s, h, e * s], [L * s, h + 0.42, 0.08 * s], [-L * s, h + 0.42, 0.08 * s], [0, 0], [(2 * L) / 1.2, 0], [(2 * L) / 1.2, 0.55], [0, 0.55]);
    B.quad('board', [-L * s, h - 0.06, 0.3 * s], [L * s, h - 0.06, 0.3 * s], [L * s, h, e * s], [-L * s, h, e * s], [0, 0], [L, 0], [L, 0.3], [0, 0.3]);
    B.face('stone', L * s, 0.3 * s, L * s, -0.3 * s, -0.2, h + 0.3, 1, 2.4);
  }
  B.bar('stone', [-L, h + 0.38, 0], [L, h + 0.38, 0], 0.26, 0.2, 0.42);
}

// ---------------------------------------------------------------- the loader

export class Palace {
  readonly group = new THREE.Group();
  readonly mats = new Mats();
  cells: Cell[] = [];
  private surf: Surface[] = [];
  private job: Generator<void> | null = null;
  private night = -1;
  private box = [0, 0, 0, 0];
  stats = { cells: 0, tris: 0, maxMs: 0, filler: 0, near: 0, nearTris: 0 };

  constructor(readonly doc: Doc, private d: PalaceDeps) {
    this.group.name = 'surface:palace';
    d.scene.add(this.group);
    const xs = doc.park.map((p) => p[0]), zs = doc.park.map((p) => p[1]);
    this.box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
    named.clear();
    for (const [x, z, n] of doc.names) {
      if (!SPECS[n] && !BOARDS[n]) continue;
      const h = doc.halls.reduce((p, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(p[0] - x, p[1] - z) ? q : p));
      if (Math.hypot(h[0] - x, h[1] - z) < 5) named.set(h, n);
    }
    for (const [n, x, z, half] of GATES) this.cutGate(n, x, z, half);
    this.openGates();
    this.clearFiller();
    this.solids();
    const cells = new Map<string, Cell>();
    const cell = (x: number, z: number) => {
      const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = `palace:${i},${j}`;
      let c = cells.get(key);
      if (!c) cells.set(key, (c = { key, x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, halls: [], walls: [], group: null, busy: false, tris: 0, meshes: new Map(), parts: new Map() }));
      return c;
    };
    for (const h of doc.halls) cell(h[0], h[1]).halls.push(h);
    for (const w of doc.walls)
      for (let i = 0; i + 1 < w.length; i++) {
        const [a, b] = [w[i], w[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14));
        for (let k = 0; k < n; k++) {
          const q = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n] as [number, number, number, number];
          cell((q[0] + q[2]) / 2, (q[1] + q[3]) / 2).walls.push(q);
        }
      }
    this.cells = [...cells.values()];
  }

  static async load(region: string, d: PalaceDeps) {
    const doc = await fetch(`data/${region}.palace.json`).then((r) => (r.ok ? (r.json() as Promise<Doc>) : null)).catch(() => null);
    return doc && new Palace(doc, d);
  }

  /** The outline of every roof, x, z pairs (the maps draw them). */
  outlines() {
    return this.doc.halls.map(([x, z, ux, uz, a, b]) => [[-a, -b], [a, -b], [a, b], [-a, b]].flatMap(([p, q]) => [x + ux * p - uz * q, z + uz * p + ux * q]));
  }

  /**
   * The filler city beyond the map's edge must not stand in the palace; round it, where the city
   * keeps heights down (서촌·북촌, the height district of the palace), it is low: LOW m within ROUND m.
   */
  private clearFiller() {
    const f = this.d.scene.getObjectByName('kta-skyline-filler') as THREE.InstancedMesh | undefined;
    if (!f) return;
    const e = f.instanceMatrix.array as Float32Array;
    const [x0, z0, x1, z1] = this.box;
    for (let i = 0; i < f.count; i++) {
      const o = i * 16, x = e[o + 12], z = e[o + 14], w = Math.max(Math.hypot(e[o], e[o + 2]), Math.hypot(e[o + 8], e[o + 10])) / 2;
      const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
      if (d > ROUND) continue;
      if (e[o + 5] > LOW) e[o + 5] = LOW * (0.6 + 0.4 * (e[o + 5] % 1));
      if (d > w) continue;
      const near = inRing(this.doc.park, x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => inRing(this.doc.park, x + (w + 3) * Math.cos((k * Math.PI) / 4), z + (w + 3) * Math.sin((k * Math.PI) / 4)));
      if (!near) continue;
      for (let k = 0; k < 11; k++) if (k % 4 !== 3) e[o + k] = 0;
      this.stats.filler++;
    }
    f.instanceMatrix.needsUpdate = true;
  }

  /** Collision for all of it, and the floors one can step onto. */
  private solids() {
    const o: number[] = [], decks: number[] = [];
    for (const h of this.doc.halls) {
      const [x, z, ux, uz, a, b, kind, open] = h, yaw = Math.atan2(-uz, ux);
      const { base, body, ov } = heights(h);
      const hip = isHip(kind), ba = a - (hip ? ov : Math.min(0.75, a * 0.2)), bb = b - ov;
      const at = (p: number, q: number) => [x + ux * p - uz * q, z + uz * p + ux * q] as const;
      const top = base + body + 1;
      if (kind === K.hex) o.push(x, z, yaw, 4, 4, 11);
      else if (kind === K.gate || open) {
        const fa = ba + 0.45, fb = bb + 0.6;
        this.surf.push(polySurface('prop', new Float32Array([...at(-fa, -fb), ...at(fa, -fb), ...at(fa, fb), ...at(-fa, fb)]), base));
        if (kind === K.gate) for (const s of [-1, 1]) o.push(...at(ba * s, 0), yaw, 0.25, bb, top);
        else o.push(...at(0, -open * (bb - 0.05)), yaw, ba, 0.2, top);
        const n = Math.max(1, Math.round((2 * ba) / 3.1));
        for (let i = 0; i <= n; i++) for (const q of kind === K.gate ? [-bb, 0, bb] : [open * bb]) o.push(...at(-ba + (2 * ba * i) / n, q), yaw, 0.2, 0.2, top);
      } else if (kind === K.hall) {
        // the walls; the terrace and its steps are walked (an edge higher than a step keeps him out)
        o.push(x, z, yaw, ba + 0.1, bb + 0.1, top);
        const f = form(h), pad = f.pad!;
        for (const [x0, x1, z0, z1, y] of floors(f)) {
          const p = new Float32Array([...at(x0, z0), ...at(x1, z0), ...at(x1, z1), ...at(x0, z1)]);
          this.surf.push(polySurface('prop', p, y, { pad, ...(y > 0.6 && z1 - z0 > 1 ? { solid: y + 0.6, stand: true } : {}) }));
          decks.push(...p, pad + y);
        }
      } else o.push(x, z, yaw, ba + (hip ? 1 : 0.4), bb + (hip ? 1 : 0.55), top);
    }
    // (the people of the core stand on them too)
    if (decks.length) this.d.game.add_decks(new Float32Array(decks));
    for (const w of this.doc.walls)
      for (let i = 0; i + 1 < w.length; i++) {
        const [a, b] = [w[i], w[i + 1]];
        o.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.32, 2.6);
      }
    for (const [k, r] of this.doc.ground)
      if (k === 3)
        r.forEach((a, i) => {
          const b = r[(i + 1) % r.length];
          o.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.25, 1.2);
        });
    this.d.game.add_obstacles(new Float32Array(o));
    const [x0, z0, x1, z1] = this.box;
    this.d.climb?.providers.push((x, z) => (x > x0 && x < x1 && z > z0 && z < z1 ? this.surf.filter((s) => x > s.x0 - 12 && x < s.x1 + 12 && z > s.z0 - 12 && z < s.z1 + 12) : []));
  }

  private *grounds(): Generator<void> {
    const shapes: [Mat, number, number, [number, number][], [number, number][][]][] = [['sand', 3, 0.05, this.doc.park, []]];
    const M: [Mat, number, number][] = [['sand', 3, 0.065], ['court', 7.2, 0.085], ['court', 7.2, 0.085], ['pond', 8, 0.09]];
    for (const [k, r, holes] of this.doc.ground) shapes.push([...M[k], r, holes] as (typeof shapes)[number]);
    // the royal way from the front gate to 근정전 (three lanes; its width is an estimate)
    const way: [number, number][] = [[4533.4, -2075], [4536.7, -2164], [4538, -2192], [4540.4, -2250.5], [4541.3, -2269], [4543.3, -2309]];
    const by = new Map<Mat, Buf>();
    for (const [m, tile, y, ring, holes] of shapes) {
      const v = (p: [number, number][]) => p.map(([x, z]) => new THREE.Vector2(x, z));
      const R = v(ring), Hs = holes.map(v);
      if (THREE.ShapeUtils.isClockWise(R)) R.reverse();
      for (const h of Hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
      const all = [...R, ...Hs.flat()];
      let b = by.get(m);
      if (!b) by.set(m, (b = new Buf()));
      // cut along one grid for every layer (the land is drawn bent: only pieces cut alike lie on one another)
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(R, Hs)) {
        for (const c of cutByGrid([all[i], all[k], all[j]].map((q) => [q.x, q.y])))
          for (let n = 1; n + 1 < c.length; n++)
            for (const q of [c[0], c[n], c[n + 1]]) {
              b.p.push(q[0], y, q[1]);
              b.n.push(0, 1, 0);
              b.t.push(q[0] / tile, q[1] / tile);
              const v = m === 'sand' ? 0.9 : 1;
              b.c.push(v, v, v);
              b.pad.push(0, 0);
            }
        yield;
      }
      yield;
    }
    const kerbs = new Bag();
    for (const [k, ring, holes] of this.doc.ground)
      if (k === 3)
        for (const r of [ring, ...holes])
          r.forEach((a, i) => {
            const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
            if (L < 0.2) return;
            kerbs.frame((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[0] - a[0]) / L, (b[1] - a[1]) / L, null);
            kerbs.box('stone', 0, 0, L / 2 + 0.15, 0.3, -0.2, 0.32);
          });
    this.ways(kerbs, way);
    yield;
    // the rank stones (품계석) either side of the way before 근정전: twelve a side (spacing estimated)
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) {
      const z = -2305 + i * 2.9, x = 4543.2 + (z + 2309) * -0.05 + s * 6.4;
      kerbs.frame(x, z, 1, 0, null);
      kerbs.box('stone', 0, 0, 0.22, 0.13, 0, 0.95);
    }
    const g = new THREE.Group();
    g.name = 'palace:ground';
    for (const [m, b] of by) g.add(this.mesh(m, b, false));
    for (const [m, b] of kerbs.b) g.add(this.mesh(m, b, false));
    this.show(g);
  }

  /** The royal way and the ways to the halls' steps: slabs in three lanes, the middle one of the great way raised, kerbs along them. */
  private ways(B: Bag, great: [number, number][]) {
    const strip = (x0: number, z0: number, x1: number, z1: number, w: number, y: number, kerb: boolean) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / 1.6), ux = (x1 - x0) / L, uz = (z1 - z0) / L;
      // (x along the way; the lanes run with v)
      B.frame(x0, z0, ux, uz, null);
      for (let i = 0; i < n; i++) {
        const a = (L * i) / n, b = (L * (i + 1)) / n;
        B.quad('way', [a, y, w], [b, y, w], [b, y, -w], [a, y, -w], [1, a / 4.4], [1, b / 4.4], [0, b / 4.4], [0, a / 4.4]);
        for (const s of [1, -1]) {
          B.quad('way', [s > 0 ? a : b, y - 0.2, w * s], [s > 0 ? b : a, y - 0.2, w * s], [s > 0 ? b : a, y, w * s], [s > 0 ? a : b, y, w * s], [0.02, a / 4.4], [0.02, b / 4.4], [0.06, b / 4.4], [0.06, a / 4.4], 0.9);
          if (!kerb) continue;
          B.quad('stone', [a, y + 0.05, (w + 0.24) * s + 0.0], [b, y + 0.05, (w + 0.24) * s], [b, y + 0.05, w * s], [a, y + 0.05, w * s], [a / 2.4, 0], [b / 2.4, 0], [b / 2.4, 0.1], [a / 2.4, 0.1], 1.05);
          const e = (w + (s > 0 ? 0.24 : 0)) * s, f = (w + (s > 0 ? 0 : 0.24)) * s;
          for (const [q, d] of [[Math.max(e, f), 1], [Math.min(e, f), -1]]) B.quad('stone', [d > 0 ? a : b, -0.1, q], [d > 0 ? b : a, -0.1, q], [d > 0 ? b : a, y + 0.05, q], [d > 0 ? a : b, y + 0.05, q], [0, 0], [0.6, 0], [0.6, 0.08], [0, 0.08], 0.9);
        }
      }
    };
    for (let i = 0; i + 1 < great.length; i++) {
      const [a, b] = [great[i], great[i + 1]];
      strip(a[0], a[1], b[0], b[1], 4.4, 0.1, true);
      strip(a[0], a[1], b[0], b[1], 1.5, 0.15, false);
    }
    for (const h of this.doc.halls) {
      const s = specOf(h);
      if (!s?.way) continue;
      const f = form(h), z0 = f.bb + s.terrace[0] + (s.low?.[1] ?? 0) + TREAD * (Math.round((s.low?.[2] ?? s.base) / 0.24) - 1), at = (z: number) => [f.x - f.uz * z * f.front, f.z + f.ux * z * f.front] as const;
      strip(...at(z0), ...at(z0 + s.way[1]), s.way[0], 0.1, true);
    }
  }

  private mesh(m: Mat, b: Buf, cast = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.t, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setAttribute('ktaPad', new THREE.Float32BufferAttribute(b.pad, 2));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, this.mats.get(m));
    mesh.castShadow = cast && m !== 'under' && m !== 'wall' && m !== 'beam';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    this.stats.tris += b.p.length / 9;
    return mesh;
  }

  private show(g: THREE.Group, c?: Cell) {
    const add = () => {
      if (!c || c.group === g) this.group.add(g);
      g.traverse((o) => (o as THREE.Mesh).isMesh && dropAfterUpload((o as THREE.Mesh).geometry));
    };
    if (this.d.compile) void this.d.compile(g).catch(() => undefined).then(add);
    else add();
  }

  /** A gate in the middle of a corridor: the corridor in two, the gate between, its roof a little higher and deeper. */
  /** A corridor whose outline runs on through a gate ends on either side of it: its back wall stood in the way. */
  private openGates() {
    const H = this.doc.halls;
    for (const g of H.filter((h) => h[6] === K.gate)) {
      const i = H.findIndex((h) => {
        if (h[6] !== K.wing || Math.abs(h[2] * g[2] + h[3] * g[3]) < 0.98) return false;
        const dx = g[0] - h[0], dz = g[1] - h[1];
        return Math.abs(dx * h[3] - dz * h[2]) < 2 && Math.abs(dx * h[2] + dz * h[3]) < h[4] - g[4] - 1.5;
      });
      if (i < 0) continue;
      const [cx, cz, ux, uz, a, b, k, open, white] = H[i], at = (g[0] - cx) * ux + (g[1] - cz) * uz, half = g[4] - 0.55;
      const part = (p: number, q: number): Hall => [cx + (ux * (p + q)) / 2, cz + (uz * (p + q)) / 2, ux, uz, (q - p) / 2, b, k, open, white];
      const L = part(-a, at - half), R = part(at + half, a), n = named.get(H[i]);
      if (n) named.set(L[4] > R[4] ? L : R, n);
      H.splice(i, 1, L, R);
    }
  }
  private cutGate(name: string, x: number, z: number, half: number) {
    const i = this.doc.halls.findIndex((h) => h[6] === K.wing && Math.abs(h[1] - z) < 1.5 && Math.abs(h[0] - x) < h[4] - half - 2);
    if (i < 0) return;
    const [cx, cz, ux, uz, a, b, , open, white] = this.doc.halls[i], g = (x - cx) / ux;
    const part = (s0: number, s1: number, d: number, k: number, op: number, w: number): Hall => [cx + (ux * (s0 + s1)) / 2, cz + (uz * (s0 + s1)) / 2, ux, uz, (s1 - s0) / 2, d, k, op, w];
    const gate = part(g - half, g + half, b + 0.75, K.gate, 0, 1);
    // (the wings reach in under its gables)
    this.doc.halls.splice(i, 1, part(-a, g - half + 0.55, b, K.wing, open, white), part(g + half - 0.55, a, b, K.wing, open, white), gate);
    named.set(gate, name);
    this.doc.names.push([gate[0], gate[1], name]);
  }

  // ---- the near form

  private readonly fineOn = Q.relief > 0 ? !new URLSearchParams(location.search).has('nofine') : false;
  private near = new Map<Hall, { g: THREE.Group; tris: number; on: boolean }>();
  private art = new PalaceArt();
  private fmats = new Map<string, THREE.MeshStandardMaterial>();
  private fmat(k: FM) {
    if (k === 'floor' || k === 'tile' || k === 'lime' || k === 'outer' || k === 'red') return this.mats.get(k);
    let m = this.fmats.get(k);
    if (!m && k === 'net') {
      m = new THREE.MeshStandardMaterial({ map: netTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.5, vertexColors: true });
      this.fmats.set(k, m);
      return m;
    }
    if (!m) {
      const map = k === 'paint' ? this.art.paint : k === 'join' ? this.art.join : k === 'block' ? blockTex() : k === 'slab' ? slabTex() : null;
      m = map ? new THREE.MeshStandardMaterial({ map, roughness: 0.85, envMapIntensity: k === 'paint' || k === 'join' ? 0.8 : 0.5, vertexColors: true }) : gwhMaterial('gwh_old', false)!.m;
      if (!map) m.color.setRGB(0.88, 0.81, 0.69);
      if (k !== 'paint' && k !== 'join') snowTop(m);
      this.fmats.set(k, m);
      this.fglow();
    }
    return m;
  }
  /** Timber under the eaves is lit from the pale ground by day, by the courts' lamps at night. */
  private fglow() {
    for (const k of ['paint', 'join', 'board']) {
      const m = this.fmats.get(k);
      if (!m) continue;
      m.emissiveMap = m.map;
      m.emissive.setHex(0xffd9a8);
      const n = Math.max(0, this.night);
      m.emissiveIntensity = 0.42 * n + (k === 'paint' ? 0.2 : 0.09) * (1 - n);
    }
  }

  private far_(h: Hall, x: number, z: number) {
    const dx = x - h[0], dz = z - h[1];
    return Math.hypot(Math.max(0, Math.abs(dx * h[2] + dz * h[3]) - h[4]), Math.max(0, Math.abs(dz * h[2] - dx * h[3]) - h[5]));
  }

  private *buildNear(h: Hall): Generator<void> {
    if (!this.art.ready) yield* this.art.paintAll();
    const B = new Fine(), f = form(h), g = new THREE.Group();
    yield* fineHall(B, f);
    g.name = `palace:near:${named.get(h) ?? 'hall'}`;
    let tris = 0;
    for (const [k, b] of B.b) {
      const geo = b.geometry();
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, this.fmat(k));
      m.name = `palace:${k}`;
      m.castShadow = k !== 'paint' && k !== 'net';
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      tris += b.ni / 3;
      g.add(m);
      yield;
    }
    const plaque = f.spec?.plaque ?? BOARDS[named.get(h) ?? ''];
    if (plaque) g.add(this.board(f, plaque));
    const n = { g, tris, on: false };
    this.near.set(h, n);
    const add = () => {
      if (this.near.get(h) !== n) return;
      n.on = true;
      this.group.add(g);
      this.stats.near++;
      this.stats.nearTris += tris;
      this.mask(h);
      g.traverse((o) => (o as THREE.Mesh).isMesh && dropAfterUpload((o as THREE.Mesh).geometry));
    };
    if (this.d.compile) void this.d.compile(g).catch(() => undefined).then(add);
    else add();
  }

  /** The name board under the eaves, read right to left. */
  private board(f: FineHall, [hanja, hangul, how]: [string, string, string]) {
    const key = `board:${hanja}`, w = f.kind === 'gate' ? 1.5 : f.b > 6 ? 2.3 : 1.7, hgt = w * 0.42;
    let m = this.fmats.get(key);
    if (!m) {
      const gold = how === 'gold', map = canvasTexture(512, 216, (g) => {
        const W = 512, H = 216, t = [...(canDraw(hanja) ? hanja : hangul)].reverse();
        g.fillStyle = '#7c2f25';
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#3c7a66';
        g.fillRect(8, 8, W - 16, H - 16);
        for (let i = 0; i < 26; i++) for (const y of [12, H - 24]) ((g.fillStyle = i % 2 ? '#cf8d68' : '#dfd2b2'), g.fillRect(14 + i * 18.8, y, 11, 12));
        g.fillStyle = gold ? '#15120f' : '#ece7da';
        g.fillRect(28, 28, W - 56, H - 56);
        g.fillStyle = gold ? '#d9ae52' : '#1a1815';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = '700 126px "Noto Serif KR", "Noto Serif CJK KR", "Nanum Myeongjo", Batang, serif';
        t.forEach((c, i) => g.fillText(c, 28 + ((W - 56) * (i + 0.5)) / t.length, H / 2 + 4));
      });
      this.fmats.set(key, (m = new THREE.MeshStandardMaterial({ map, roughness: 0.6, vertexColors: true })));
    }
    // (leaning out at its top, hung before the brackets)
    const top = f.base + f.body, z0 = f.bb + (f.kind === 'gate' ? 0.32 : 0.62), y0 = top - 0.32, lean = hgt * 0.34, p: number[] = [], pad: number[] = [];
    const q = (x: number, y: number, z: number) => (p.push(f.x + (f.ux * x - f.uz * z) * f.front, y, f.z + (f.uz * x + f.ux * z) * f.front), pad.push(f.pad ?? 0, f.pad === null ? 0 : PAD_ON));
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) q((x * w) / 2, y0 + y * hgt, z0 + y * lean);
    for (const [x, y] of [[1, 0], [-1, 0], [-1, 1], [1, 1]]) q((x * w) / 2, y0 + y * hgt, z0 - 0.08 + y * lean);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0.01, 0, 0.01, 0.01, 0, 0.01], 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(24).fill(1), 3));
    g.setAttribute('ktaPad', new THREE.Float32BufferAttribute(pad, 2));
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  /** The far form without the buildings that stand in their near form: the rest of each merged mesh in as few runs as it takes. */
  private mask(h: Hall) {
    const c = this.cells.find((q) => q.halls.includes(h));
    if (!c?.group) return;
    for (const [m, mesh] of c.meshes) {
      const cut = c.halls.filter((q) => this.near.get(q)?.on).flatMap((q) => (c.parts.get(q)?.has(m) ? [c.parts.get(q)!.get(m)!] : [])).sort((a, b) => a[0] - b[0]);
      const g = mesh.geometry, all = g.attributes.position.count;
      g.clearGroups();
      let at = 0;
      for (const [s, n] of [...cut, [all, 0]]) {
        if (s > at) g.addGroup(at, s - at, 0);
        at = Math.max(at, s + n);
      }
      const own = this.mats.get(m);
      mesh.visible = g.groups.length > 0;
      mesh.material = cut.length ? [own] : own;
    }
  }

  private unNear(h: Hall) {
    const n = this.near.get(h)!;
    this.near.delete(h);
    if (n.on) {
      this.group.remove(n.g);
      this.stats.near--;
      this.stats.nearTris -= n.tris;
      this.mask(h);
    }
    n.g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }

  /** The nearest building still in its far form within NEAR m; those left behind go back to it. */
  private nextNear(px: number, pz: number) {
    if (!this.fineOn) return null;
    let best: Hall | null = null, bd = NEAR;
    for (const c of this.cells) {
      if (!c.group || Math.hypot(c.x - px, c.z - pz) > NEAR_OFF + CELL) {
        for (const h of c.halls) if (this.near.get(h)?.on) this.unNear(h);
        continue;
      }
      for (const h of c.halls) {
        if (h[6] > K.gate) continue;
        const d = this.far_(h, px, pz), has = this.near.has(h);
        if (has && d > NEAR_OFF && this.near.get(h)!.on) this.unNear(h);
        else if (!has && d < bd) (bd = d), (best = h);
      }
    }
    return best;
  }

  private *build(c: Cell): Generator<void> {
    const B = new Bag();
    c.meshes.clear();
    c.parts.clear();
    for (const h of c.halls) {
      const was = new Map([...B.b].map(([m, b]) => [m, b.p.length / 3])), part = new Map<Mat, [number, number]>();
      hallMesh(B, h);
      for (const [m, b] of B.b) if (b.p.length / 3 > (was.get(m) ?? 0)) part.set(m, [was.get(m) ?? 0, b.p.length / 3 - (was.get(m) ?? 0)]);
      c.parts.set(h, part);
      yield;
    }
    for (const w of c.walls) wallMesh(B, w);
    yield;
    const g = new THREE.Group();
    g.name = c.key;
    const t0 = this.stats.tris;
    for (const [m, b] of B.b) {
      const mesh = this.mesh(m, b);
      c.meshes.set(m, mesh);
      g.add(mesh);
      yield;
    }
    c.tris = this.stats.tris - t0;
    c.group = g;
    c.busy = false;
    this.stats.cells++;
    this.show(g, c);
  }

  private started = false;
  update(px: number, pz: number, night: number) {
    if (Math.abs(night - this.night) > 0.01) this.mats.setNight((this.night = night)), this.fglow();
    const t0 = performance.now();
    if (!this.job) {
      const [x0, z0, x1, z1] = this.box;
      const d = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1));
      this.group.visible = d < DROP;
      if (d > DROP) {
        for (const c of this.cells) if (c.group) this.drop(c);
        return;
      }
      if (!this.started && d < BUILD) {
        this.started = true;
        this.job = this.grounds();
      } else {
        let best: Cell | null = null, bd = BUILD;
        for (const c of this.cells) {
          const e = Math.hypot(c.x - px, c.z - pz);
          if (!c.group && e < bd) (bd = e), (best = c);
          else if (c.group && e > DROP) this.drop(c);
        }
        const h = best ? null : this.nextNear(px, pz);
        if (best) (best.busy = true), (this.job = this.build(best));
        else if (h) this.job = this.buildNear(h);
      }
    }
    while (this.job && performance.now() - t0 < MS) if (this.job.next().done) this.job = null;
    this.stats.maxMs = Math.max(this.stats.maxMs, performance.now() - t0);
  }

  private drop(c: Cell) {
    for (const h of c.halls) if (this.near.has(h)) this.unNear(h);
    this.group.remove(c.group!);
    c.group!.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    c.group = null;
    this.stats.cells--;
    this.stats.tris -= c.tris;
  }

  /** Everything within reach, now (debug, pictures). */
  buildNow(px: number, pz: number, night = Math.max(0, this.night)) {
    for (let i = 0; i < 1e5; i++) {
      this.update(px, pz, night);
      if (!this.job && this.started && !this.cells.some((c) => !c.group && Math.hypot(c.x - px, c.z - pz) < BUILD) && !this.nextNear(px, pz)) break;
    }
    return this.stats;
  }
}
