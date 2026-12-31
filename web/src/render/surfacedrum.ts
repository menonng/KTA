// The round drum on the front of a ground-level station's building (Yongsan): five storeys of dark
// blue glass ringed with thin white fins, standing on round stone columns half over the steps,
// a wide canopy with a pale green edge about its foot, a round concrete stair tower before it and
// the station's name in lit letters. Circle and canopy: the arcs of OpenStreetMap's outlines
// (ways 210309806 and the crescent beside it); heights scaled from photographs by the circle's
// diameter (Wikimedia Commons, looked at only), so good to about 2 m; columns ESTIMATED.
import * as THREE from 'three';
import { lazyCanvasTexture } from './bmtex';
import { rng } from './station';

/** A station's frame: its origin, the way u runs (v to the left of it seen from above). */
interface Frame { name: string; at: number[]; yaw: number }
const onMap = (s: Frame, u: number, v: number): [number, number] => {
  const sn = Math.sin(s.yaw), c = Math.cos(s.yaw);
  return [s.at[0] + sn * u - c * v, s.at[1] + c * u + sn * v];
};
/** Frames the drums below are measured in, for a station built from a plan. */
const FRAMES: Frame[] = [{ name: '용산', at: [3414, 3057], yaw: 2.3066434 }];
export const drumFrame = (name: string) => FRAMES.find((f) => f.name === name);

interface Drum {
  /** Middle in the station's frame, radius of the glass, of the canopy, of the core under it. */
  u: number; v: number; r: number; skirt: number;
  /** Underside, top, storeys of glass. */
  y0: number; y1: number; storeys: number;
  /** The canopy runs over these directions (degrees: 0 = towards -u, 90 = the square). */
  arc: [number, number];
  /** Columns' directions, their circle; the stair tower's direction, circle, radius, top. */
  legs: number[]; legR: number;
  tower: [number, number, number, number];
  /** Direction of the name's middle. */
  sign: number;
  /** Foot of the belly that hangs out of the underside down to the front canopy's level. */
  belly?: number;
}
const DRUMS: Record<string, Drum> = {
  용산: { u: 43.4, v: 101.5, r: 22.2, skirt: 28.2, y0: 20.2, y1: 48.5, storeys: 5, arc: [-42, 128], legs: [-28, 2, 30, 58, 100, 126], legR: 19, tower: [31.1, 41.2, 2.35, 31], sign: 62, belly: 13.9 },
};
/** The drum's middle on the map, the radius of its belly at the canopy, and its legs and tower: place, radius. */
export function drumPlan(s: Frame) {
  const d = DRUMS[s.name], on = (t: number, r: number) => onMap(s, ...at(d, t, r));
  return { at: on(0, 0), r: 21.5, legs: d.legs.map((t) => [...on(t, d.legR), 1.05] as [number, number, number]), tower: [...on(d.tower[0], d.tower[1]), d.tower[2]] as [number, number, number] };
}
/** Whether the station has one, and the solid boxes of its legs (x, z, yaw, half sizes, height each). */
export function drumBoxes(s: Frame): number[] {
  const d = DRUMS[s.name];
  if (!d) return [];
  const out: number[] = [];
  const put = (t: number, r: number, h: number, y: number) => {
    const [x, z] = onMap(s, ...at(d, t, r));
    out.push(x, z, s.yaw, h, h, y);
  };
  for (const t of d.legs) put(t, d.legR, 0.95, d.y0);
  put(d.tower[0], d.tower[1], d.tower[2] * 0.86, d.tower[3]);
  return out;
}
const at = (d: Drum, deg: number, r: number): [number, number] => {
  const t = (deg * Math.PI) / 180;
  return [d.u - Math.cos(t) * r, d.v + Math.sin(t) * r];
};

type Ctx = CanvasRenderingContext2D;
const wrap = (t: THREE.Texture) => {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
/** One storey of glass, 12 x 5.7 m: eight panes, some lit within, a dark spandrel, silver mullions. */
const paneTex = (glow: boolean) => wrap(lazyCanvasTexture(1024, 512, (g: Ctx) => {
  const r = rng(941);
  g.fillStyle = glow ? '#05080b' : '#131d28';
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 8; i++) {
    const x = i * 128, on = r() < 0.42;
    const l = g.createLinearGradient(0, 40, 0, 400);
    if (glow) {
      l.addColorStop(0, on ? '#6e5a38' : '#0a0f14');
      l.addColorStop(1, on ? '#3b2f1e' : '#070a0d');
    } else {
      const k = r() * 14;
      l.addColorStop(0, `rgb(${46 + k},${72 + k},${96 + k})`);
      l.addColorStop(0.55, `rgb(${27 + k},${45 + k},${63 + k})`);
      l.addColorStop(1, `rgb(${34 + k},${52 + k},${66 + k})`);
    }
    g.fillStyle = l;
    g.fillRect(x + 4, 36, 120, 372);
    // ceiling lamps and what stands behind the glass
    if (on) for (let k = 0; k < 3; k++) {
      g.fillStyle = glow ? '#c9ad78' : 'rgba(210,190,140,0.5)';
      g.fillRect(x + 14 + k * 36, 58 + r() * 10, 18, 4);
    }
    g.fillStyle = glow ? 'rgba(0,0,0,0.55)' : 'rgba(8,14,20,0.45)';
    for (let k = 0; k < 4; k++) g.fillRect(x + 10 + r() * 90, 330 - r() * 60, 8 + r() * 26, 78 + r() * 10);
    if (!glow) {
      g.fillStyle = 'rgba(160,190,205,0.10)';
      g.beginPath();
      g.moveTo(x + 20, 36); g.lineTo(x + 66, 36); g.lineTo(x + 30, 408); g.lineTo(x + 4, 408); g.lineTo(x + 4, 200);
      g.fill();
      g.fillStyle = '#8b959b';
      g.fillRect(x, 0, 4, 512);
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(x + 4, 0, 2, 512);
    }
  }
  if (!glow) {
    g.fillStyle = '#1b242c';
    g.fillRect(0, 408, 1024, 104);
    g.fillStyle = '#7d878d';
    g.fillRect(0, 406, 1024, 5);
    g.fillRect(0, 32, 1024, 4);
  }
}));
/** White painted metal of the fins, underside and roof, 4 x 4 m: panel joints, rain streaks. */
const metalTex = () => wrap(lazyCanvasTexture(512, 512, (g: Ctx) => {
  const r = rng(947);
  g.fillStyle = '#c9cdcd';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? '96,100,98' : '240,243,243'},${0.03 + r() * 0.07})`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 5, 30 + r() * 190);
  }
  g.fillStyle = 'rgba(74,80,82,0.75)';
  for (const k of [0, 170, 341]) {
    g.fillRect(k, 0, 2, 512);
    g.fillRect(0, k, 512, 2);
  }
}));
/** Underside of the drum, 5 x 5 m: smooth panels with a downlight each. */
const underTex = (glow: boolean) => wrap(lazyCanvasTexture(512, 512, (g: Ctx) => {
  const r = rng(953);
  g.fillStyle = glow ? '#1d1e1f' : '#b9bebe';
  g.fillRect(0, 0, 512, 512);
  if (!glow) {
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(80,86,86,0.10)' : 'rgba(240,244,244,0.14)';
      g.fillRect(r() * 512, r() * 512, 2, 2);
    }
    g.fillStyle = 'rgba(70,76,78,0.7)';
    g.fillRect(0, 0, 512, 3);
    g.fillRect(0, 0, 3, 512);
    g.fillRect(256, 0, 2, 512);
  }
  for (const x of [128, 384]) {
    const l = g.createRadialGradient(x, 256, 4, x, 256, 26);
    l.addColorStop(0, '#fff8e8');
    l.addColorStop(0.5, glow ? '#a89a78' : '#efe6d0');
    l.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = l;
    g.fillRect(x - 28, 228, 56, 56);
  }
}));
/** The canopy's edge, 3 x 1.4 m: pale green glass fins over a grey gutter. */
const rimTex = () => wrap(lazyCanvasTexture(256, 128, (g: Ctx) => {
  const r = rng(967);
  g.fillStyle = '#9fb9ad';
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `rgba(${150 + r() * 40},${190 + r() * 30},${176 + r() * 30},0.8)`;
    g.fillRect(i * 32 + 3, 6, 26, 76);
    g.fillStyle = 'rgba(236,246,240,0.5)';
    g.fillRect(i * 32 + 6, 8, 5, 72);
    g.fillStyle = 'rgba(66,84,78,0.8)';
    g.fillRect(i * 32, 0, 3, 86);
  }
  g.fillStyle = '#8c9395';
  g.fillRect(0, 86, 256, 42);
  g.fillStyle = 'rgba(50,56,58,0.6)';
  g.fillRect(0, 86, 256, 3);
}));
/** Fair-faced concrete of the stair tower, 4 x 4 m: painted pale, lift joints, streaks, flakes. */
const towerTex = () => wrap(lazyCanvasTexture(512, 512, (g: Ctx) => {
  const r = rng(971);
  g.fillStyle = '#d6d7d1';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const v = 175 + r() * 60;
    g.fillStyle = `rgba(${v},${v},${v - 5},0.25)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 3, 1 + r() * 3);
  }
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(112,104,88,${0.03 + r() * 0.07})`;
    g.fillRect(r() * 512, r() * 200, 3 + r() * 16, 120 + r() * 200);
  }
  // flaking paint, a few places
  for (let i = 0; i < 14; i++) {
    const x = r() * 512, y = 330 + r() * 160;
    g.fillStyle = `rgba(134,126,110,${0.25 + r() * 0.3})`;
    for (let k = 0; k < 14; k++) g.fillRect(x + (r() - 0.5) * 40, y + (r() - 0.5) * 22, 2 + r() * 12, 1 + r() * 6);
  }
  g.fillStyle = 'rgba(96,94,88,0.5)';
  for (const k of [0, 256]) g.fillRect(0, k, 512, 3);
}));
const stoneTex = () => wrap(lazyCanvasTexture(512, 512, (g: Ctx) => {
  const r = rng(977);
  g.fillStyle = '#b9bab6';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8000; i++) {
    const v = 120 + r() * 120;
    g.fillStyle = `rgba(${v},${v},${v - 4},0.3)`;
    g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2);
  }
  g.fillStyle = 'rgba(70,72,70,0.8)';
  for (const y of [0, 256]) g.fillRect(0, y, 512, 3);
  for (const x of [0, 256]) g.fillRect(x, 0, 3, 512);
}));
const nameTex = (ko: string, en: string) => lazyCanvasTexture(1024, 300, (g: Ctx) => {
  g.clearRect(0, 0, 1024, 300);
  g.fillStyle = '#fbfdff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 178px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText([...`${ko}역`].join(' '), 512, 104);
  g.font = '66px "Pretendard", "Noto Sans KR", sans-serif';
  g.fillText(`${en} Station`, 512, 244);
});

/** Surface between two rings (radius, height) over directions a0..a1 (degrees), texture m x m metres; `tilt` lifts one side. */
function band(d: Drum, s: Frame, r0: number, y0: number, r1: number, y1: number, a0: number, a1: number, m: [number, number], out: Mesher, tilt = 0, unit = false) {
  const n = Math.max(3, Math.ceil((a1 - a0) / 3.75));
  const L = Math.hypot(r1 - r0, y1 - y0);
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n, w = (t * Math.PI) / 180, k = tilt * Math.sin(w + 0.7);
    const uu = unit ? i / n : (w * Math.max(r0, r1)) / m[0];
    for (const [r, y, q] of [[r0, y0, 0], [r1, y1, 1]] as const) {
      const [x, z] = onMap(s, ...at(d, t, r));
      out.pos.push(x, y + k, z);
      out.uv.push(uu, unit ? q : (q * L) / m[1]);
    }
    if (i < n) {
      const b = out.pos.length / 3 - 2;
      out.ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
}
interface Mesher { pos: number[]; uv: number[]; ix: number[] }

/** Build it into the station's group, a part at a time. */
export function* buildDrum(s: Frame, en: string, g: THREE.Group, mat: (key: string, make: () => THREE.Material) => THREE.Material): Generator<void, void, void> {
  const d = DRUMS[s.name];
  if (!d) return;
  const M: Record<string, Mesher> = {};
  const to = (k: string) => (M[k] ??= { pos: [], uv: [], ix: [] });
  const h = (d.y1 - d.y0) / d.storeys;
  for (let k = 0; k < d.storeys; k++) band(d, s, d.r, d.y0 + k * h, d.r, d.y0 + (k + 1) * h, 0, 360, [(2 * Math.PI * d.r) / 12, h], to('glass'));
  // (12 of the texture's 12 m widths round the drum)
  yield;
  // white fins: three a storey, thin and a little out of level one against another
  for (let k = 0; k < d.storeys; k++) for (const [q, w, i] of [[0.02, 0.75, 0], [0.3, 0.4, 1], [0.8, 0.4, 2]] as const) {
    const y = d.y0 + (k + q) * h, r1 = d.r + w, tilt = i ? (i === 1 ? 0.35 : -0.35) : 0;
    band(d, s, r1, y, r1, y + 0.2, 0, 360, [4, 4], to('metal'), tilt);
    band(d, s, r1, y + 0.2, d.r, y + 0.2, 0, 360, [4, 4], to('metal'), tilt);
    band(d, s, d.r, y, r1, y, 0, 360, [4, 4], to('metal'), tilt);
  }
  // parapet and the shallow roof
  band(d, s, d.r + 0.5, d.y1 - 0.5, d.r + 0.5, d.y1 + 1.1, 0, 360, [4, 4], to('metal'));
  band(d, s, d.r + 0.5, d.y1 + 1.1, d.r - 0.2, d.y1 + 1.1, 0, 360, [4, 4], to('metal'));
  for (const [r0, y0, r1, y1] of [[d.r - 0.2, 0.7, 14, 1.9], [14, 1.9, 7, 2.6], [7, 2.6, 0.01, 2.8]]) band(d, s, r0, d.y1 + y0, r1, d.y1 + y1, 0, 360, [4, 4], to('metal'));
  yield;
  // the underside swells down to the core
  for (const [r0, y0, r1, y1] of [[0.01, -1.6, 9, -1.55], [9, -1.55, 15, -1.2], [15, -1.2, 20, -0.5], [20, -0.5, d.r + 0.75, 0.02]]) band(d, s, r0, d.y0 + y0, r1, d.y0 + y1, 0, 360, [5, 5], to('under'));
  // the canopy ring
  const [a0, a1] = d.arc, sy = d.y0 - 0.3;
  band(d, s, d.r - 1.5, sy, d.skirt, sy + 0.25, a0, a1, [5, 5], to('under'));
  band(d, s, d.skirt, sy + 0.25, d.skirt, sy + 1.65, a0, a1, [3, 1.4], to('rim'));
  band(d, s, d.skirt, sy + 1.65, d.r - 0.1, sy + 1.2, a0, a1, [4, 4], to('metal'));
  // the belly: smooth panels rounding down to the level of the canopy over the steps
  const y0 = d.belly ?? d.y0;
  if (d.belly !== undefined) for (const [r0, h0, r1, h1] of [[0.01, 0, 19.6, 0], [19.6, 0, 21, 0.35], [21, 0.35, 22.4, 1.3], [22.4, 1.3, 24, 3], [24, 3, 25.4, 4.9], [25.4, 4.9, 26, 6.3]]) band(d, s, r0, y0 + h0, r1, y0 + h1, 0, 360, [5, 5], to(r1 > 20 ? 'metal' : 'under'));
  yield;
  const round = (k: string, t: number, r: number, rad: number, y0: number, y1: number, m: number) => {
    const [cu, cv] = at(d, t, r);
    band({ ...d, u: cu, v: cv }, s, rad, y0, rad, y1, 0, 360, [(2 * Math.PI * rad) / Math.max(1, Math.round((2 * Math.PI * rad) / m)), m], to(k));
  };
  for (const t of d.legs) {
    round('stone', t, d.legR, 1.05, -0.1, d.belly ?? d.y0 - 0.4, 2.4);
    if (d.belly === undefined) round('metal', t, d.legR, 1.3, d.y0 - 1.5, d.y0 - 0.2, 4);
  }
  const [tt, tr, rad, top] = d.tower;
  round('tower', tt, tr, rad, -0.1, top, 4);
  const [cu, cv] = at(d, tt, tr);
  // (two ledges round it, as in the photograph)
  for (const y of [4.6, 9.2]) for (const [r0, h0, r1, h1] of [[rad + 0.18, 0, rad + 0.18, 0.22], [rad + 0.18, 0.22, rad, 0.22], [rad, 0, rad + 0.18, 0]]) band({ ...d, u: cu, v: cv }, s, r0, y + h0, r1, y + h1, 0, 360, [4, 4], to('tower'));
  band({ ...d, u: cu, v: cv }, s, rad, top, 0.01, top + 0.15, 0, 360, [4, 4], to('tower'));
  // the name on the top storeys
  const half = (Math.asin(9 / (d.r + 1.2)) * 180) / Math.PI;
  band(d, s, d.r + 1.25, d.y1 - 6.3, d.r + 1.25, d.y1 - 1.1, d.sign - half, d.sign + half, [1, 1], to('name'), 0, true);
  yield;

  const std = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, ...o });
  const white = new THREE.Color(1, 1, 1);
  const make: Record<string, () => THREE.Material> = {
    glass: () => std(paneTex(false), { emissiveMap: paneTex(true), emissive: white, emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.35, envMapIntensity: 1.2 }),
    metal: () => std(metalTex(), { roughness: 0.5, metalness: 0.25 }),
    under: () => std(underTex(false), { emissiveMap: underTex(true), emissive: white, emissiveIntensity: 0.9, roughness: 0.6 }),
    rim: () => std(rimTex(), { roughness: 0.3 }),
    stone: () => std(stoneTex(), { roughness: 0.65 }),
    tower: () => std(towerTex(), { roughness: 0.9 }),
    name: () => { const t = nameTex(s.name, en); return std(t, { emissiveMap: t, emissive: white, emissiveIntensity: 0.9, transparent: true, alphaTest: 0.35, roughness: 0.5 }); },
  };
  for (const [k, q] of Object.entries(M)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
    geo.setIndex(q.ix);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat(`drum|${k}|${k === 'name' ? s.name : ''}`, make[k]));
    m.name = `drum ${k}`;
    m.castShadow = k !== 'name' && k !== 'under';
    m.receiveShadow = true;
    g.add(m);
    yield;
  }
}
