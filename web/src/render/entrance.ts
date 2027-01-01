// Street entrances of the subway station, modelled on Seoul's open-stair exits: a 3 m stair
// opening in the pavement walled by granite-clad parapets, a steel-framed glass canopy with a
// barrel roof over it, the exit number on the canopy's front fascia, yellow warning blocks before
// the top step, and the slab's portal where the stair passes under the street.
//
// Local frame per entrance (matches the core): x across the stair, z down it (open end at
// -OPEN/2, portal at +OPEN/2), y up. Every surface carries its own texture (no flat colours).
import * as THREE from 'three';
import { nearFirst } from './afterstart';
import { Builder, canvasTex, rng } from './station';
import { glass as glazing } from './weathering';
import { dropAfterUpload, splitByCell } from './lean';
import type { Game } from '../wasm/kta_wasm.js';
import { ownCanopy } from './aqsite';
import { lookOf } from '../sim/stationlooks';
import { stationDef } from '../sim/stations';

/** Must match crates/kta-core/src/subway.rs (ENT_*). */
export const ENT = { OPEN: 6.4, HW: 1.5, WALL: 0.3, PARAPET: 1.05, SOFFIT: -0.55 };
const EAVE = 2.72; // underside of the eave beams
const RISE = 0.36; // barrel roof rise over the eaves
const FRONT = 0.58; // canopy overhang before the open end
const BACK = 0.42; // and past the back parapet

export interface EntranceInfo { x: number; z: number; yaw: number; no: number; /** Half the opening's width. */ hw: number }

/** The entrances last built, for the layers that need an opening's own width. */
let built: EntranceInfo[] = [];
/** Half the width of the opening at (x, z): the station plan's, or the usual one. */
export const entranceHalf = (x: number, z: number) => built.find((e) => Math.hypot(e.x - x, e.z - z) < 0.5)?.hw ?? ENT.HW;

// ------------------------------------------------------------------ textures
/** Flamed grey granite ashlar, 0.6 x 0.3 m stones in running bond (texture spans 1.2 m). */
function claddingTex() {
  return canvasTex(512, 512, (g) => {
    const r = rng(41);
    const base = [138, 136, 132];
    const rowH = 512 / 4, colW = 512 / 2;
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? colW / 2 : 0;
      for (let k = -1; k < 3; k++) {
        const x0 = k * colW + off;
        const s = 0.9 + r() * 0.16;
        g.fillStyle = `rgb(${base[0] * s},${base[1] * s},${base[2] * s})`;
        g.fillRect(x0, row * rowH, colW, rowH);
        // speckle: black mica, white feldspar, a little warm quartz
        for (let i = 0; i < 1400; i++) {
          const v = r();
          const c = v < 0.45 ? 0.45 + r() * 0.25 : v < 0.9 ? 1.1 + r() * 0.2 : 1.0;
          const warm = v >= 0.9 ? 18 : 0;
          g.fillStyle = `rgba(${Math.min(255, base[0] * s * c + warm)},${base[1] * s * c},${base[2] * s * c - warm * 0.4},0.75)`;
          g.fillRect(x0 + r() * colW, row * rowH + r() * rowH, 1 + r() * 2.4, 1 + r() * 2.4);
        }
      }
    }
    // rain streaks from the coping, grime near the foot
    for (let i = 0; i < 40; i++) {
      const x = r() * 512;
      const grd = g.createLinearGradient(0, 0, 0, 180 + r() * 200);
      grd.addColorStop(0, 'rgba(40,38,34,0.16)');
      grd.addColorStop(1, 'rgba(40,38,34,0)');
      g.fillStyle = grd;
      g.fillRect(x, 0, 3 + r() * 6, 400);
    }
    g.strokeStyle = 'rgba(70,68,64,0.85)';
    g.lineWidth = 3;
    for (let row = 0; row <= 4; row++) { g.beginPath(); g.moveTo(0, row * rowH); g.lineTo(512, row * rowH); g.stroke(); }
    for (let row = 0; row < 4; row++) {
      const off = row % 2 ? colW / 2 : 0;
      for (let k = 0; k < 3; k++) { const x = k * colW + off; g.beginPath(); g.moveTo(x, row * rowH); g.lineTo(x, (row + 1) * rowH); g.stroke(); }
    }
  });
}

/** Honed coping and plinth granite (darker, finer), spans 1.2 m. */
function copingTex(dark: boolean) {
  return canvasTex(256, 256, (g) => {
    const r = rng(dark ? 53 : 59);
    const b = dark ? [72, 72, 74] : [176, 172, 166];
    g.fillStyle = `rgb(${b[0]},${b[1]},${b[2]})`;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const c = r() < 0.5 ? 0.6 + r() * 0.2 : 1.12 + r() * 0.16;
      g.fillStyle = `rgba(${b[0] * c},${b[1] * c},${b[2] * c},0.7)`;
      g.fillRect(r() * 256, r() * 256, 1 + r() * 1.6, 1 + r() * 1.6);
    }
    g.strokeStyle = 'rgba(50,50,48,0.7)';
    g.lineWidth = 2;
    for (const x of [0, 128]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  });
}

/** Powder-coated steel: fine orange-peel, faint run marks and edge wear. */
function paintedSteelTex(base: [number, number, number], seed: number) {
  return canvasTex(256, 256, (g) => {
    const r = rng(seed);
    g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const c = 0.9 + r() * 0.2;
      g.fillStyle = `rgba(${base[0] * c},${base[1] * c},${base[2] * c},0.5)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    for (let i = 0; i < 14; i++) {
      g.fillStyle = 'rgba(30,28,24,0.08)';
      g.fillRect(r() * 256, 0, 2 + r() * 4, 256);
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = 'rgba(210,210,205,0.12)';
      g.fillRect(r() * 256, r() * 256, 4 + r() * 10, 1);
    }
  });
}

/** Aluminium composite fascia panels (1.2 m modules, recessed joints). */
function fasciaTex() {
  return canvasTex(512, 256, (g) => {
    const r = rng(67);
    for (let k = 0; k < 2; k++) {
      const s = 0.97 + r() * 0.05;
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, `rgb(${84 * s},${88 * s},${92 * s})`);
      grd.addColorStop(1, `rgb(${70 * s},${73 * s},${77 * s})`);
      g.fillStyle = grd;
      g.fillRect(k * 256, 0, 256, 256);
    }
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`;
      g.fillRect(r() * 512, r() * 256, 2, 1);
    }
    g.fillStyle = 'rgba(25,26,28,0.9)';
    g.fillRect(0, 0, 4, 256);
    g.fillRect(254, 0, 4, 256);
  });
}

/** Brushed stainless (handrails, base plates, nosing). */
export function brushedTex() {
  return canvasTex(128, 128, (g) => {
    const r = rng(71);
    g.fillStyle = '#b9bdc0';
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) {
      const c = 150 + r() * 90;
      g.fillStyle = `rgba(${c},${c + 2},${c + 4},0.35)`;
      g.fillRect(0, r() * 128, 128, 1);
    }
  });
}

/** Yellow warning tactile blocks (점형블록): 0.3 m tiles of 6 x 6 domes; texture spans 0.6 m. */
export function tactileTex() {
  return canvasTex(256, 256, (g) => {
    const r = rng(79);
    const T = 128;
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      const s = 0.93 + r() * 0.08;
      g.fillStyle = `rgb(${226 * s},${180 * s},${36 * s})`;
      g.fillRect(tx * T, ty * T, T, T);
      // wear and dirt
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(90,80,50,${0.05 + r() * 0.08})`;
        g.fillRect(tx * T + r() * T, ty * T + r() * T, 2 + r() * 4, 2 + r() * 4);
      }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const cx = tx * T + (i + 0.5) * (T / 6), cy = ty * T + (j + 0.5) * (T / 6);
        const grd = g.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, 8);
        grd.addColorStop(0, `rgb(${250 * s},${214 * s},${88 * s})`);
        grd.addColorStop(0.7, `rgb(${214 * s},${168 * s},${30 * s})`);
        grd.addColorStop(1, `rgb(${150 * s},${116 * s},${22 * s})`);
        g.fillStyle = grd;
        g.beginPath(); g.arc(cx, cy, 7.5, 0, Math.PI * 2); g.fill();
      }
    }
    g.strokeStyle = 'rgba(80,70,40,0.7)';
    g.lineWidth = 2;
    for (const p of [0, T, 256]) {
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
    }
  });
}

/** Yellow guidance blocks (선형블록): 0.3 m tiles of four raised bars along the walking line;
 * texture spans 0.6 m. */
export function tactileLineTex(stone = false) {
  return canvasTex(256, 256, (g) => {
    const r = rng(83);
    const T = 128;
    // (yellow, or the pale granite of some passages)
    const ink = (y: [number, number, number], s: number) => { const l = (0.3 * y[0] + 0.55 * y[1] + 0.15 * y[2]) * 1.02; return stone ? `rgb(${l * s},${l * 0.985 * s},${l * 0.95 * s})` : `rgb(${y[0] * s},${y[1] * s},${y[2] * s})`; };
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      const s = 0.93 + r() * 0.08;
      g.fillStyle = ink([226, 180, 36], s);
      g.fillRect(tx * T, ty * T, T, T);
      for (let i = 0; i < 260; i++) {
        g.fillStyle = `rgba(90,80,50,${0.05 + r() * 0.08})`;
        g.fillRect(tx * T + r() * T, ty * T + r() * T, 2 + r() * 4, 2 + r() * 4);
      }
      for (let i = 0; i < 4; i++) {
        const cx = tx * T + (i + 0.5) * (T / 4);
        const grd = g.createLinearGradient(cx - 9, 0, cx + 9, 0);
        grd.addColorStop(0, ink([150, 116, 22], s));
        grd.addColorStop(0.3, ink([250, 214, 88], s));
        grd.addColorStop(0.75, ink([214, 168, 30], s));
        grd.addColorStop(1, ink([150, 116, 22], s));
        g.fillStyle = grd;
        g.beginPath();
        g.roundRect(cx - 9, ty * T + 10, 18, T - 20, 8);
        g.fill();
      }
    }
    g.strokeStyle = 'rgba(80,70,40,0.7)';
    g.lineWidth = 2;
    for (const p of [0, T, 256]) {
      g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke();
      g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke();
    }
  });
}

/** LED batten: diffuser with a bright core (colour) / emissive mask. */
function ledTex(emissive: boolean) {
  return canvasTex(64, 16, (g) => {
    g.fillStyle = emissive ? '#000' : '#d8dadb';
    g.fillRect(0, 0, 64, 16);
    const grd = g.createLinearGradient(0, 2, 0, 14);
    const c = emissive ? '255,255,255' : '250,250,246';
    grd.addColorStop(0, `rgba(${c},0)`);
    grd.addColorStop(0.5, `rgba(${c},1)`);
    grd.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = grd;
    g.fillRect(0, 2, 64, 12);
  });
}

/**
 * The small parts of an entrance (cappings, rails, paving blocks, the inner cladding down the
 * stair): a few pixels at most from SMALL_FAR metres, and each kind is a draw call per map cell.
 */
const SMALL = new Set(['cladIn', 'coping', 'plinth', 'stainless', 'tactile', 'tline']);
const SMALL_FAR = 320;
const small: { mesh: THREE.Mesh; x: number; z: number; r: number }[] = [];

/** Every frame: the entrances' small parts are drawn only near the camera. */
export function updateEntrances(cx: number, cz: number) {
  for (const s of small) s.mesh.visible = Math.hypot(s.x - cx, s.z - cz) < SMALL_FAR + s.r;
}

/** Every exit of the map, as the core has them. */
export function entranceList(game: Game): EntranceInfo[] {
  const e = game.entrances(), halves = game.entrance_halves(), list: EntranceInfo[] = [];
  for (let i = 0; i < e.length; i += 4) list.push({ x: e[i], z: e[i + 1], yaw: e[i + 2], no: e[i + 3], hw: halves[i / 4] });
  return list;
}

// ------------------------------------------------------------------ build
export function* buildEntrances(game: Game, scene: THREE.Scene, night: { value: number }, from: readonly [number, number] = [0, 0]): Generator<void, void> {
  const list = entranceList(game);
  built = list;
  if (!list.length) return;
  const { OPEN, WALL, PARAPET, SOFFIT } = ENT;
  // Road ribbons lie a few cm above the ground (mesh.rs road_y by kind): pavement furniture on
  // a pedestrian street or footway must sit on top of them, or the ribbon covers it.
  const ROAD_Y: Record<number, number> = { 1: 0.08, 2: 0.072, 3: 0.064, 4: 0.054, 5: 0.05, 6: 0.058, 7: 0.046, 8: 0.068, 10: 0.082 };
  const roads: { y: number; h: number; pts: number[] }[] = [];
  {
    const R = game.minimap_roads();
    for (let i = 0; i < R.length; ) {
      const n = R[i], kind = R[i + 1] & 15, w = R[i + 2];
      roads.push({ y: (ROAD_Y[kind] ?? 0.03) + 0.006, h: w / 2, pts: Array.from(R.subarray(i + 3, i + 3 + n * 2)) });
      i += 3 + n * 2;
    }
  }
  // The ribbon pieces by 32 m cell (every piece in each cell its bounds reach): looking through
  // every road of the whole map for each point took tens of seconds while loading.
  // (The answer is the highest ribbon over the point, so the order looked in does not matter.)
  const C = 32;
  yield;
  const seg = new Map<number, number[]>(); // y, half width, ax, az, bx, bz per piece
  const cell = (i: number, j: number) => (i + 4096) * 8192 + (j + 4096);
  for (const r of roads) {
    for (let k = 0; k + 3 < r.pts.length; k += 2) {
      const ax = r.pts[k], az = r.pts[k + 1], bx = r.pts[k + 2], bz = r.pts[k + 3];
      const m = r.h + 0.1;
      for (let i = Math.floor((Math.min(ax, bx) - m) / C); i <= Math.floor((Math.max(ax, bx) + m) / C); i++) {
        for (let j = Math.floor((Math.min(az, bz) - m) / C); j <= Math.floor((Math.max(az, bz) + m) / C); j++) {
          const key = cell(i, j);
          let v = seg.get(key);
          if (!v) seg.set(key, (v = []));
          v.push(r.y, r.h, ax, az, bx, bz);
        }
      }
    }
  }
  const surfaceY = (x: number, z: number) => {
    let y = Math.max(0, game.ground_y(x, z));
    const v = seg.get(cell(Math.floor(x / C), Math.floor(z / C)));
    if (!v) return y;
    for (let k = 0; k < v.length; k += 6) {
      if (v[k] <= y) continue;
      const ax = v[k + 2], az = v[k + 3], bx = v[k + 4], bz = v[k + 5];
      const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < v[k + 1] + 0.05) y = v[k];
    }
    return y;
  };

  yield;
  const cladT = claddingTex();
  const M = {
    clad: new THREE.MeshStandardMaterial({ map: cladT, roughness: 0.82 }),
    // inner faces down the stair: drawn over the station's own stair walls there
    cladIn: new THREE.MeshStandardMaterial({ map: cladT, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    coping: (yield, new THREE.MeshStandardMaterial({ map: copingTex(false), roughness: 0.45 })),
    plinth: new THREE.MeshStandardMaterial({ map: copingTex(true), roughness: 0.5 }),
    steel: (yield, new THREE.MeshStandardMaterial({ map: paintedSteelTex([92, 96, 100], 83), roughness: 0.48, metalness: 0.55 })),
    fascia: new THREE.MeshStandardMaterial({ map: fasciaTex(), roughness: 0.38, metalness: 0.5 }),
    stainless: (yield, new THREE.MeshStandardMaterial({ map: brushedTex(), roughness: 0.28, metalness: 0.9 })),
    tactile: new THREE.MeshStandardMaterial({ map: tactileTex(), roughness: 0.75 }),
    tline: (yield, new THREE.MeshStandardMaterial({ map: tactileLineTex(), roughness: 0.75 })),
    led: new THREE.MeshStandardMaterial({ map: ledTex(false), emissiveMap: ledTex(true), emissive: new THREE.Color(1, 0.97, 0.9), emissiveIntensity: 1, roughness: 0.4 }),
    glass: (yield, glazing({ key: 'entrance', tint: 0x5d6d69, dirt: 0.55 })),
    roof: (yield, glazing({ key: 'entrance-roof', tint: 0x6f7c78, dirt: 0.8 })),
    // the green sheet of the older barrel roofs (숙대입구)
    roofGreen: (yield, glazing({ key: 'entrance-roof-green', tint: 0x2f8f78, dirt: 0.6 })),
  };
  M.roof.side = M.roofGreen.side = THREE.DoubleSide;
  // Lights burn dimly by day and full at night.
  M.led.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(0.35, 2.4, uNight);');
  };

  const floorAt = (lz: number) => -Math.max(0, lz + OPEN / 2) * 0.5; // 1:2 stair from the open end
  const zF = -OPEN / 2 - FRONT, zB = OPEN / 2 + WALL + BACK;

  // The canopy each exit wears goes by its station (the nearest station point's look).
  const stops: { x: number; z: number; style: 'barrel' | 'green' | 'slope' }[] = [];
  const F = game.under_features();
  for (let k = 0; k < F.length; k += 7) if (F[k] === 0) stops.push({ x: F[k + 1], z: F[k + 3], style: lookOf(stationDef(game.map_name(F[k + 6])).name, F[k + 5]).exit ?? 'barrel' });
  const styleAt = (x: number, z: number) => {
    let best = Infinity, style: 'barrel' | 'green' | 'slope' = 'barrel';
    for (const q of stops) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < best) { best = d; style = q.style; } }
    return style;
  };

  // In the core's ground-cell order: the walking-surface heights asked here come from a cache of
  // a few cells while the game sets up (each cell is built once).
  const order = game.ground_order(Float32Array.from(list.flatMap((en) => [en.x, en.z])));
  // (an elevated station's exits climb to its concourse: aboveground.ts draws their stairs)
  const up = new Set<number>();
  const U = game.up_exits();
  for (let k = 0; k < U.length; k += 4) up.add(U[k]);
  const group = new THREE.Group();
  group.name = 'entrances';
  scene.add(group);
  // (those round the start at once, the others square by square after the first frames: render/afterstart.ts)
  const all = list.slice(); // (the caller sorts its own)
  const raise = (ids: number[]) => {
  const B = Object.fromEntries(Object.keys(M).map((k) => [k, new Builder()])) as Record<keyof typeof M, Builder>;
  for (const id of ids) {
    const i = order[id];
    if (up.has(i)) continue;
    const en = all[i];
    const HW = en.hw;
    const ox = HW + WALL / 2; // parapet / column line
    const RW = ox + 0.28; // roof half width
    const roofY = (x: number) => EAVE + 0.14 + RISE * (1 - (x / RW) ** 2);
    const sn = Math.sin(en.yaw), cs = Math.cos(en.yaw);
    const W = (lx: number, lz: number): [number, number] => [en.x + cs * lx + sn * lz, en.z - sn * lx + cs * lz];
    const P = (lx: number, y: number, lz: number) => { const [x, z] = W(lx, lz); return [x, y, z]; };
    const box = (b: Builder, lx: number, y: number, lz: number, sx: number, sy: number, sz: number, uv = 1.2) => {
      const [x, z] = W(lx, lz);
      b.box(x, y, z, en.yaw, sx, sy, sz, uv);
    };
    /** Box between two local points (a beam), any direction. */
    const beam = (b: Builder, a: number[], c: number[], w: number, h: number) => {
      const pa = P(a[0], a[1], a[2]), pc = P(c[0], c[1], c[2]);
      const d = new THREE.Vector3(pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]);
      const len = d.length();
      const g = new THREE.BoxGeometry(w, h, len).toNonIndexed();
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      const pos = g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getZ(i) + pos.getX(i)) / 1.2, pos.getY(i) / 1.2);
      const yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y / len);
      g.rotateX(pitch).rotateY(yaw).translate((pa[0] + pc[0]) / 2, (pa[1] + pc[1]) / 2, (pa[2] + pc[2]) / 2);
      b.extra.push(g);
    };

    // ---- parapets: side walls (run past the portal to meet the back wall) and the back wall
    const sideLen = OPEN + WALL;
    for (const sx of [-1, 1]) {
      box(B.clad, sx * ox, PARAPET / 2, WALL / 2, WALL, PARAPET, sideLen);
      box(B.coping, sx * ox, PARAPET + 0.03, WALL / 2, WALL + 0.06, 0.06, sideLen + 0.06);
      box(B.plinth, sx * (ox + 0.02), 0.06, WALL / 2 + 0.01, WALL, 0.12, sideLen + 0.04);
    }
    box(B.clad, 0, PARAPET / 2, OPEN / 2 + WALL / 2, 2 * HW, PARAPET, WALL);
    box(B.coping, 0, PARAPET + 0.03, OPEN / 2 + WALL / 2, 2 * HW, 0.06, WALL + 0.06);
    box(B.plinth, 0, 0.06, OPEN / 2 + WALL / 2 + 0.02, 2 * HW, 0.12, WALL);
    // inner faces down the stair, in 0.8 m strips following the flight
    const n = 8;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < n; k++) {
        const z0 = -OPEN / 2 + (k * OPEN) / n, z1 = -OPEN / 2 + ((k + 1) * OPEN) / n;
        const b0 = floorAt(z0) - 0.32, b1 = floorAt(z1) - 0.32;
        const a = P(sx * HW, b0, z0), b = P(sx * HW, b1, z1), c = P(sx * HW, 0, z1), d = P(sx * HW, 0, z0);
        const uv = (z: number, y: number) => [z / 1.2, y / 1.2];
        // facing into the stair (+x on the left wall, -x on the right)
        if (sx > 0) B.cladIn.quad(a, b, c, d, uv(z0, b0), uv(z1, b1), uv(z1, 0), uv(z0, 0));
        else B.cladIn.quad(b, a, d, c, uv(z1, b1), uv(z0, b0), uv(z0, 0), uv(z1, 0));
      }
    }
    // portal: the slab edge over the stair where it goes under the street
    {
      const z = OPEN / 2;
      B.cladIn.quad(P(HW, SOFFIT, z), P(-HW, SOFFIT, z), P(-HW, 0, z), P(HW, 0, z), [2 * HW / 1.2, SOFFIT / 1.2], [0, SOFFIT / 1.2], [0, 0], [2 * HW / 1.2, 0]);
      box(B.stainless, 0, SOFFIT + 0.02, z - 0.03, 2 * HW, 0.04, 0.06);
    }

    // ---- canopy frame (not at the exits that take a building's own canopy: render/aqsite.ts)
    // (a labelled block, not re-indented, so the change stays two lines)
    canopy: {
    if (ownCanopy(en.x, en.z, en.no)) break canopy;
    const style = styleAt(en.x, en.z);
    if (style === 'slope') {
      // Lines 5-6: a dark steel frame whose flat glass roof comes down with the stair, a deep
      // portal in front with the sign on it, close cross bars under the glass
      const zs = [-OPEN / 2 + 0.1, -OPEN / 6, OPEN / 6, OPEN / 2 + WALL / 2];
      const hF = 3.36, hB = 1.95;
      const top = (z: number) => hF + ((hB - hF) * (z - zF)) / (zB - zF);
      for (const sx of [-1, 1]) {
        for (const z of zs) {
          const h = top(z) - PARAPET - 0.06;
          box(B.steel, sx * ox, PARAPET + 0.06 + h / 2, z, 0.1, h, 0.16);
        }
        beam(B.steel, [sx * ox, hF, zF], [sx * ox, hB, zB], 0.12, 0.2);
        for (let k = 0; k < zs.length - 1; k++) {
          const z0 = zs[k] + 0.08, z1 = zs[k + 1] - 0.08, y0 = PARAPET + 0.1, yA = top(z0) - 0.1, yB = top(z1) - 0.1, X = sx * ox;
          const a = P(X, y0, z0), b = P(X, y0, z1), c = P(X, yB, z1), d = P(X, yA, z0);
          B.glass.quad(a, b, c, d, [z0 / 2, 0], [z1 / 2, 0], [z1 / 2, (yB - y0) / 2], [z0 / 2, (yA - y0) / 2]);
          B.glass.quad(b, a, d, c, [z1 / 2, 0], [z0 / 2, 0], [z0 / 2, (yA - y0) / 2], [z1 / 2, (yB - y0) / 2]);
        }
        box(B.stainless, sx * ox, PARAPET + 0.09, WALL / 2, 0.07, 0.05, sideLen - 0.1);
      }
      for (let k = 1; k < 9; k++) {
        const z = zF + ((zB - zF) * k) / 9;
        box(B.steel, 0, top(z) - 0.02, z, 2 * ox, 0.12, 0.06);
      }
      const yb = top(OPEN / 2 + WALL / 2) - 0.1;
      box(B.glass, 0, (PARAPET + 0.1 + yb) / 2, OPEN / 2 + WALL / 2, 2 * ox - 0.12, yb - PARAPET - 0.1, 0.024);
      box(B.steel, 0, hB, zB, 2 * ox + 0.12, 0.2, 0.12);
      const e = ox + 0.06;
      B.roof.quad(P(-e, hB + 0.12, zB), P(e, hB + 0.12, zB), P(e, hF + 0.12, zF), P(-e, hF + 0.12, zF), [-e / 2, zB / 2], [e / 2, zB / 2], [e / 2, zF / 2], [-e / 2, zF / 2]);
      // the portal, and the sign's light box standing off it
      box(B.steel, 0, 3.06, zF - 0.03, 2 * ox + 0.16, 0.76, 0.2);
      for (const sx of [-1, 1]) box(B.steel, sx * ox, 1.36, zF + 0.02, 0.14, 2.72, 0.1);
      box(B.steel, 0, 3.06, zF - 0.2, 2.0, 0.7, 0.12);
      for (const sx of [-1, 1]) beam(B.led, [sx * 0.55, top(-OPEN / 2 + 0.3) - 0.12, -OPEN / 2 + 0.3], [sx * 0.55, top(OPEN / 2 - 0.3) - 0.12, OPEN / 2 - 0.3], 0.09, 0.03);
      break canopy;
    }
    const BR = style === 'green' ? B.roofGreen : B.roof;
    const colZ = [-OPEN / 2 + 0.1, 0, OPEN / 2 + WALL / 2];
    const colH = EAVE - PARAPET - 0.06;
    for (const sx of [-1, 1]) for (const z of colZ) {
      box(B.steel, sx * ox, PARAPET + 0.06 + colH / 2, z, 0.14, colH, 0.14);
      box(B.stainless, sx * ox, PARAPET + 0.07, z, 0.26, 0.02, 0.26);
    }
    // eave beams with gutters, the ribs of the barrel roof, crown purlin
    for (const sx of [-1, 1]) {
      box(B.steel, sx * ox, EAVE + 0.07, (zF + zB) / 2, 0.16, 0.14, zB - zF);
      box(B.steel, sx * RW, EAVE + 0.1, (zF + zB) / 2, 0.1, 0.12, zB - zF);
    }
    const ribs = [zF + 0.04, ...colZ, zB - 0.04];
    const seg = 10;
    for (const z of ribs) {
      for (let k = 0; k < seg; k++) {
        const x0 = -RW + (2 * RW * k) / seg, x1 = -RW + (2 * RW * (k + 1)) / seg;
        beam(B.steel, [x0, roofY(x0) - 0.03, z], [x1, roofY(x1) - 0.03, z], 0.08, 0.1);
      }
    }
    box(B.steel, 0, roofY(0) - 0.02, (zF + zB) / 2, 0.08, 0.08, zB - zF);
    // glass side and back panels on the parapets, in channels
    const gy0 = PARAPET + 0.1, gy1 = EAVE - 0.02;
    for (const sx of [-1, 1]) {
      for (let k = 0; k < colZ.length - 1; k++) {
        const z0 = colZ[k] + 0.09, z1 = colZ[k + 1] - 0.09;
        box(B.glass, sx * ox, (gy0 + gy1) / 2, (z0 + z1) / 2, 0.024, gy1 - gy0, z1 - z0);
      }
      box(B.stainless, sx * ox, PARAPET + 0.09, WALL / 2, 0.07, 0.05, sideLen - 0.1);
    }
    box(B.glass, 0, (gy0 + gy1) / 2, OPEN / 2 + WALL / 2, 2 * ox - 0.18, gy1 - gy0, 0.024);
    box(B.stainless, 0, PARAPET + 0.09, OPEN / 2 + WALL / 2, 2 * ox - 0.1, 0.05, 0.07);
    // barrel roof glazing and the back gable under it
    for (let k = 0; k < seg; k++) {
      const x0 = -RW + (2 * RW * k) / seg, x1 = -RW + (2 * RW * (k + 1)) / seg;
      const y0 = roofY(x0) + 0.03, y1 = roofY(x1) + 0.03;
      BR.quad(P(x0, y0, zB), P(x1, y1, zB), P(x1, y1, zF), P(x0, y0, zF), [x0 / 2, zB / 2], [x1 / 2, zB / 2], [x1 / 2, zF / 2], [x0 / 2, zF / 2]);
      const ye = EAVE + 0.14;
      const zg = colZ[2];
      B.glass.quad(P(x0, ye, zg), P(x1, ye, zg), P(x1, roofY(x1) - 0.06, zg), P(x0, roofY(x0) - 0.06, zg), [x0 / 2, 0], [x1 / 2, 0], [x1 / 2, 0.2], [x0 / 2, 0.2]);
    }
    // front fascia carrying the exit sign (sign itself comes from the sign layer)
    box(B.fascia, 0, 3.06, zF - 0.07, 2 * RW + 0.12, 0.72, 0.14, 2.4);
    box(B.fascia, 0, EAVE + 0.06, zB, 2 * RW + 0.12, 0.2, 0.08, 2.4);
    // the exit sign's light box, standing off the fascia (the face is the sign layer's)
    box(B.steel, 0, 3.06, zF - 0.2, 2.0, 0.7, 0.12);
    // LED battens under the roof, either side of the crown
    for (const sx of [-1, 1]) box(B.led, sx * 0.55, roofY(0.55) - 0.1, 0, 0.09, 0.03, OPEN - 0.6, 1);
    }
    // handrail brackets on the inner faces (the rails are the station's)
    for (const sx of [-1, 1]) for (let z = -OPEN / 2 + 0.5; z < OPEN / 2; z += 1.5) {
      box(B.stainless, sx * (HW - 0.045), floorAt(z) + 0.86, z, 0.09, 0.025, 0.025);
    }

    // ---- warning blocks before the top step, stainless nosing on it
    {
      // two rows of 0.3 m blocks set 0.3 m back from the edge, standing a little proud
      // Set on the walking surface actually there (a raised pavement buried them at some exits).
      const gy = (lx: number, lz: number) => surfaceY(...W(lx, lz));
      const yW = Math.max(gy(-HW, -OPEN / 2 - 0.6), gy(0, -OPEN / 2 - 0.6), gy(HW, -OPEN / 2 - 0.6));
      box(B.tactile, 0, yW + 0.008, -OPEN / 2 - 0.6, 2 * HW, 0.06, 0.6, 0.6);
      // the guidance line from the pavement's main line up to the warning blocks (one block
      // wide, on the stair's centre line), as laid at every exit: 0.3 m tiles, each on the ground
      for (let k = 0; k < 10; k++) {
        const lz = -OPEN / 2 - 1.05 - k * 0.3;
        box(B.tline, 0, gy(0, lz) + 0.008, lz, 0.3, 0.06, 0.3, 0.6);
      }
      box(B.stainless, 0, -0.004, -OPEN / 2 + 0.03, 2 * HW, 0.012, 0.06);
    }
  }

  for (const k of Object.keys(M) as (keyof typeof M)[]) {
    const g = B[k].geometry();
    // (the builder's number lists are several times the size of the mesh made from them)
    B[k].free();
    if (!g) continue;
    const see = k === 'glass' || k.startsWith('roof') || k === 'tactile' || k === 'tline' || k === 'led';
    // In pieces by map cell: one mesh for every entrance on the map was drawn whole in every
    // frame and shadow pass (570,000 triangles on the full map) and all of it sat on the GPU.
    for (const piece of splitByCell(g)) {
      dropAfterUpload(piece);
      const mesh = new THREE.Mesh(piece, M[k]);
      mesh.castShadow = !see;
      mesh.receiveShadow = k !== 'glass' && !k.startsWith('roof');
      if (k === 'glass' || k.startsWith('roof')) mesh.renderOrder = 2;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
      if (SMALL.has(k)) {
        const b = piece.boundingSphere!;
        small.push({ mesh, x: b.center.x, z: b.center.z, r: b.radius });
      }
    }
  }
  };
  // The road index serves the heights asked above. Closures made here (material hooks) outlive
  // this call and hold its variables with them: emptied, not just dropped (29 MB on the full map).
  nearFirst(order.length, (n) => all[order[n]].x, (n) => all[order[n]].z, from, raise, () => {
    seg.clear();
    roads.length = 0;
  });
}
