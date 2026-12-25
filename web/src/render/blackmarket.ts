// Underground black markets (one per 동): a rusted steel door in a back alley opens as the player
// walks up to it, a narrow stair goes down behind it, and at its foot is a damp basement where a
// dealer behind a caged counter sells guns, ammunition, body armour and C4. Nothing like it exists
// in Korea; it is the game's Ammu-Nation, made musty and unpleasant: stained concrete, rusted sheet
// metal, flickering fluorescent tubes, a bare bulb.
//
// The basement is really under the alley: the core walks the stair and the room like a station
// (Game.set_under_rooms: a landing open to the street at the door, the flight, the room, and their
// walls), so going in and out is plain walking with no key, fade or cut, and the camera, sound and
// police treat it as below ground. Only the market of the 동 the player is near is drawn (one set
// of meshes, moved to its door). The building's wall still stands across the doorway in the city
// mesh: while the door is open and the camera is outside, a quad in the doorway resets the depth
// buffer there (drawn after the city, before the basement), so the stair shows through; the people
// are drawn after the basement then, so the hero in the doorway is not painted over.
//
// The basement is lit by its own lamps in its materials' shaders (see `lit`): adding point lights
// to the scene would change the light count of every lit program in the city and recompile them
// all as the player walks up to the door. Sun, sky and street lamps do not reach it; daylight
// falls in through the open door as one more lamp at the threshold, scaled by the time of day.
//
// Each 동 has several look-alike doors (rusted steel, small differences: stencils, bulbs, steps,
// notes); one of them is real. The others are locked and do not answer. The real one's lever is
// worn bright and there are fresh cigarette ends on its step; the tip-offs (가지마켓) put it on the
// map. Sites are chosen once, deterministically, from the building footprints: a wall 4-16 m long
// on a building at least 7 m deep, facing a narrow gap (an alley 3-10 m wide), not a shop front,
// away from the roads but reachable on foot, the basement clear of the stations' spaces.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Lane } from './traffic';
import type { Walker } from './humans';
import { DONGS } from '../sim/dongs';
import { bmMaterial, canvasTexture } from './bmtex';
import { weaponModel } from './handgun';
import { BLD_HEAD, storeysAt } from './storey';
import { groundClear, groundPlanAt } from './groundfloor';
import { look, walls, type Bld } from './kit/facade';

export interface MarketSite {
  dong: string;
  /** Door centre at the wall, ground height, and the wall's outward normal. */
  x: number;
  z: number;
  y: number;
  nx: number;
  nz: number;
  /** Look of the door (stencil, bulb, note, step), a small hash. */
  look: number;
}

// ------------------------------------------------------------------ layout
// Door frame: u across the door (to the right seen from the alley), v inward from the wall,
// y up from the alley floor. Room frame (the basement as built in `buildRoom`): x along v,
// x = -HW at the foot of the flight, z = u, y up from the basement floor.
const DOOR_HW = 0.52;
const PASS_HW = 0.6;
/** The landing reaches this far out into the alley (the core's stair entry). */
const OUT = 0.45;
const LAND = 1.3;
const DEPTH = 3.9;
const RUN = 5.6;
const V_ROOM = LAND + RUN;
const HW = 6, HD = 4.5, HH = 3.6;
const PASS_CLEAR = 2.45;
const COUNTER_X = 2.25;
const SHOP = { x: 1.75, z: 0 };
/** Solid boxes in the room (room x0, z0, x1, z1): desk, crates, drums, the crate pile. */
const SOLID: [number, number, number, number][] = [
  [-6, -4.5, -4.75, -2.9],
  [-3.4, -4.5, -1.0, -3.45],
  [-0.2, -4.5, 1.25, -3.3],
  [-6, 2.7, -4.5, 4.5],
];
const N_STEPS = 22;
/** Doors per 동, the real one included. */
const PER_DONG = 5;

const floorAt = (v: number) => (v <= LAND ? 0 : v >= V_ROOM ? -DEPTH : (-(v - LAND) / RUN) * DEPTH);
const ceilAt = (v: number) => Math.min(2.4, floorAt(v) + PASS_CLEAR);

/** (u, v) of a world point in a site's door frame. */
function toFrame(s: MarketSite, x: number, z: number): [number, number] {
  const dx = x - s.x, dz = z - s.z;
  return [dx * s.nz - dz * s.nx, -(dx * s.nx + dz * s.nz)];
}
/** World x, z of a door-frame point. */
function toWorld(s: MarketSite, u: number, v: number): [number, number] {
  return [s.x + u * s.nz - v * s.nx, s.z - u * s.nx - v * s.nz];
}
/** Room-frame x, z to door-frame u, v. */
const roomToFrame = (x: number, z: number): [number, number] => [z, x + V_ROOM + HW];

// ------------------------------------------------------------------ sites

function inPoly(x: number, z: number, b: Float32Array, i0: number, n: number) {
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = b[i0 + i * 2], zi = b[i0 + i * 2 + 1], xj = b[i0 + j * 2], zj = b[i0 + j * 2 + 1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

type Rect = { cx: number; cz: number; yaw: number; hx: number; hz: number };
/** Two oriented rectangles overlap (separating axes). */
function rectsOverlap(a: Rect, b: Rect, pad = 0) {
  const ax = [Math.cos(a.yaw), -Math.sin(a.yaw)], az = [Math.sin(a.yaw), Math.cos(a.yaw)];
  const bx = [Math.cos(b.yaw), -Math.sin(b.yaw)], bz = [Math.sin(b.yaw), Math.cos(b.yaw)];
  const d = [b.cx - a.cx, b.cz - a.cz];
  for (const n of [ax, az, bx, bz]) {
    const ra = (a.hx + pad) * Math.abs(ax[0] * n[0] + ax[1] * n[1]) + (a.hz + pad) * Math.abs(az[0] * n[0] + az[1] * n[1]);
    const rb = b.hx * Math.abs(bx[0] * n[0] + bx[1] * n[1]) + b.hz * Math.abs(bz[0] * n[0] + bz[1] * n[1]);
    if (Math.abs(d[0] * n[0] + d[1] * n[1]) > ra + rb) return false;
  }
  return true;
}

/** The ground plan of a site's stair and basement (world rectangles). */
function footprint(s: MarketSite): Rect[] {
  const yaw = Math.atan2(-s.nx, -s.nz);
  const at = (v: number) => toWorld(s, 0, v);
  const [lx, lz] = at((LAND - OUT) / 2), [fx, fz] = at(LAND + RUN / 2), [rx, rz] = at(V_ROOM + HW);
  return [
    { cx: lx, cz: lz, yaw, hx: PASS_HW, hz: (LAND + OUT) / 2 },
    { cx: fx, cz: fz, yaw, hx: PASS_HW, hz: RUN / 2 },
    { cx: rx, cz: rz, yaw, hx: HD, hz: HW },
  ];
}

/**
 * Candidate doors per 동 (near the first centroid listed for it), best first, at least 30 m apart,
 * the same in every game. Each can hold the market (its basement is clear of the stations' spaces
 * and of the other candidates' basements); the 동's real door is picked among them later.
 */
export function findSites(game: Game, buildings: Float32Array, lanes: Lane[], avoid: { x: number; z: number }[]): { dong: string; sites: MarketSite[] }[] {
  const g = siteSearch(game, buildings, lanes, avoid);
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

/** findSites in slices: yields after the preparation and after each 동, returns the list. */
export function* siteSearch(game: Game, buildings: Float32Array, lanes: Lane[], avoid: { x: number; z: number }[]): Generator<void, { dong: string; sites: MarketSite[] }[]> {
  // Lane points every ~4 m in a 16 m hash, for the distance to the nearest road.
  const CELL = 16;
  const hash = new Map<number, number[]>();
  const key = (cx: number, cz: number) => (cx + 4096) * 8192 + (cz + 4096);
  for (const L of lanes) {
    if (L.tunnel) continue;
    const p = L.pts;
    for (let k = 0; k + 3 < p.length; k += 2) {
      const x0 = p[k], z0 = p[k + 1], x1 = p[k + 2], z1 = p[k + 3];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 4));
      for (let i = 0; i <= n; i++) {
        const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
        const kk = key(Math.floor(x / CELL), Math.floor(z / CELL));
        let a = hash.get(kk);
        if (!a) hash.set(kk, (a = []));
        a.push(x, z);
      }
    }
  }
  yield;
  const laneDist = (x: number, z: number) => {
    let best = 99;
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
    for (let dz = -3; dz <= 3; dz++)
      for (let dx = -3; dx <= 3; dx++) {
        const a = hash.get(key(cx + dx, cz + dz));
        if (a) for (let i = 0; i < a.length; i += 2) best = Math.min(best, Math.hypot(a[i] - x, a[i + 1] - z));
      }
    return best;
  };
  const free = (x: number, z: number, r: number) => {
    const p = game.resolve_circle(x, z, r);
    return Math.abs(p[0] - Math.fround(x)) + Math.abs(p[1] - Math.fround(z)) < 1e-3;
  };
  // The stations' spaces from the street down past a basement's floor (rectangles).
  const under: Rect[] = [];
  {
    const S = game.under_spaces();
    for (let i = 0; i + 10 < S.length; i += 11) {
      const lo = Math.min(S[i + 6], S[i + 7]), hi = Math.max(S[i + 6], S[i + 7]) + S[i + 8];
      if (hi > -DEPTH - 0.6 && lo < 2.8) under.push({ cx: S[i + 1], cz: S[i + 2], yaw: S[i + 3], hx: S[i + 4], hz: S[i + 5] });
    }
  }
  // Shop fronts (facade kit's view of the buildings): walls with a shop are not used.
  const shopWalls = new Set<string>();
  const cellsDone = new Set<string>();
  const cellSize = game.ground_cell_size();
  const wallKey = (x: number, z: number) => `${Math.round(x * 10)},${Math.round(z * 10)}`;
  const loadShops = (x: number, z: number) => {
    const cx = Math.floor(x / cellSize), cz = Math.floor(z / cellSize);
    const k = `${cx},${cz}`;
    if (cellsDone.has(k)) return;
    cellsDone.add(k);
    const d = game.facade_cell(cx, cz);
    for (let o = 0; o < d.length; ) {
      const n = d[o + 1];
      // (nor a wall whose middle has a ground-floor window, an entrance or a shutter:
      // render/groundfloor.ts)
      const b: Bld = { id: d[o], n, h: d[o + 2], seed: d[o + 3], zone: Math.floor(d[o + 3] / 8192), kind: d[o + 4], style: d[o + 5], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), cx: 0, cz: 0, r: 0 };
      if (b.gf.on) {
        for (let i = 0; i < n; i++) (b.pts[i * 2] = d[o + BLD_HEAD + i * 3]), (b.pts[i * 2 + 1] = d[o + BLD_HEAD + i * 3 + 1]), (b.shop[i] = d[o + BLD_HEAD + i * 3 + 2]);
        const lk = look(b);
        // (no back door into a public building, a station, a flat or a school: kinds 3-5, zones 5-7)
        const barred = (b.kind >= 3 && b.kind <= 5) || b.zone >= 5;
        for (const w of walls(b)) if (w.len >= 4 && w.len <= 16 && (barred || !groundClear(b, lk, w, (w.u0 + w.u1) / 2, 0.8))) shopWalls.add(wallKey((w.ax + w.bx) / 2, (w.az + w.bz) / 2));
      }
      o += BLD_HEAD;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        // (1 a shop front; 2 an apartment block's gable end)
        if (d[o + i * 3 + 2] > 0.5 && d[o + i * 3 + 2] < 1.5) shopWalls.add(wallKey((d[o + i * 3] + d[o + j * 3]) / 2, (d[o + i * 3 + 1] + d[o + j * 3 + 1]) / 2));
      }
      o += n * 3;
    }
  };
  const out: { dong: string; sites: MarketSite[] }[] = [];
  const taken: Rect[] = [];
  let work = 0;
  const seen = new Set<string>();
  // Footprint centroids once, by 240 m cell (every 동 looks only at the cells round its centre).
  const R = 240;
  const foot: { i0: number; n: number; bx: number; bz: number }[] = [];
  const byCell = new Map<number, number[]>();
  for (let i = 0; i < buildings.length; ) {
    const n = buildings[i++];
    const i0 = i;
    i += n * 2;
    if (n < 3) continue;
    let bx = 0, bz = 0;
    for (let k = 0; k < n; k++) (bx += buildings[i0 + k * 2]), (bz += buildings[i0 + k * 2 + 1]);
    bx /= n;
    bz /= n;
    const kk = key(Math.floor(bx / R), Math.floor(bz / R));
    let a = byCell.get(kk);
    if (!a) byCell.set(kk, (a = []));
    a.push(foot.length);
    foot.push({ i0, n, bx, bz });
  }
  yield;
  for (const [dong, cx, cz] of DONGS) {
    if (seen.has(dong)) continue;
    seen.add(dong);
    const cand: { s: MarketSite; score: number }[] = [];
    const near: number[] = [];
    const gx = Math.floor(cx / R), gz = Math.floor(cz / R);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) near.push(...(byCell.get(key(gx + dx, gz + dz)) ?? []));
    near.sort((a, b) => a - b);
    for (const f of near) {
      if (++work % 32 === 0) yield;
      const { i0, n, bx, bz } = foot[f];
      const dc = Math.hypot(bx - cx, bz - cz);
      if (dc > R) continue;
      for (let k = 0; k < n; k++) {
        const ax = buildings[i0 + k * 2], az = buildings[i0 + k * 2 + 1];
        const k2 = (k + 1) % n;
        const ex = buildings[i0 + k2 * 2] - ax, ez = buildings[i0 + k2 * 2 + 1] - az;
        const len = Math.hypot(ex, ez);
        if (len < 4 || len > 16) continue;
        const mx = ax + ex / 2, mz = az + ez / 2;
        let nx = ez / len, nz = -ex / len;
        if (inPoly(mx + nx * 0.6, mz + nz * 0.6, buildings, i0, n)) (nx = -nx), (nz = -nz);
        // Deep enough for the stair inside the walls (its ceiling stays above ground to ~5 m in).
        if (!inPoly(mx - nx * 7, mz - nz * 7, buildings, i0, n) || !inPoly(mx - nx * 3.5 + (ez / len) * 0.9, mz - nz * 3.5 - (ex / len) * 0.9, buildings, i0, n) || !inPoly(mx - nx * 3.5 - (ez / len) * 0.9, mz - nz * 3.5 + (ex / len) * 0.9, buildings, i0, n)) continue;
        const qx = mx + nx * 1.0, qz = mz + nz * 1.0;
        if (!free(qx, qz, 0.45) || !free(mx + nx * 2.2, mz + nz * 2.2, 0.7)) continue;
        if (avoid.some((a) => Math.hypot(a.x - qx, a.z - qz) < 40)) continue;
        const gy = game.ground_y(qx, qz);
        if (Math.abs(gy) > 0.3 || Math.abs(gy - game.ground_y(mx + nx * 2.5, mz + nz * 2.5)) > 0.25) continue;
        const ld = laneDist(qx, qz);
        if (ld < 7 || ld > 45) continue;
        loadShops(mx, mz);
        if (shopWalls.has(wallKey(mx, mz))) continue;
        // The wall itself (collision), right behind the door point.
        const back = game.camera_clear(qx, gy + 1.2, qz, qx - nx * 1.8, gy + 1.2, qz - nz * 1.8) * 1.8;
        if (back > 1.4) continue;
        const width = game.camera_clear(qx, gy + 1.5, qz, qx + nx * 14, gy + 1.5, qz + nz * 14) * 14 + 1;
        let score = -Math.abs(width - 5.5) - Math.abs(ld - 15) * 0.12 - dc * 0.008 + (len > 6 ? 0.5 : 0);
        if (width > 11) score -= 4;
        const look = Math.floor(Math.abs(Math.sin(mx * 12.9898 + mz * 78.233) * 43758.5453) * 997) % 997;
        cand.push({ s: { dong, x: qx - nx * (back - 0.02), z: qz - nz * (back - 0.02), y: gy, nx, nz, look }, score });
      }
    }
    cand.sort((a, b) => b.score - a.score);
    const sites: MarketSite[] = [];
    for (const { s } of cand) {
      if (sites.length >= PER_DONG) break;
      if (sites.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < 30)) continue;
      const fp = footprint(s);
      if (fp.some((r) => under.some((u) => rectsOverlap(r, u, 1.0)) || taken.some((t) => rectsOverlap(r, t, 1.0)))) continue;
      sites.push(s);
      taken.push(...fp);
    }
    if (sites.length) out.push({ dong, sites });
    yield;
  }
  return out;
}

// ------------------------------------------------------------------ lighting

/** Lamps of the stair and basement (world positions, colours with intensity, ranges). */
const NL = 6;
const LIGHTS = {
  bmLP: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  bmLC: { value: Array.from({ length: NL }, () => new THREE.Color(0, 0, 0)) },
  bmLR: { value: new Array(NL).fill(1) },
  bmAmb: { value: new THREE.Color(0.16, 0.15, 0.125) },
};
const LIT_PARS = /* glsl */ `
uniform vec3 bmLP[${NL}];
uniform vec3 bmLC[${NL}];
uniform float bmLR[${NL}];
uniform vec3 bmAmb;
uniform float bmMinR;
`;
// After the lighting is done: the city's light (sun, sky, street lamps, reflections of the sky)
// is thrown away and the basement's own lamps and a constant murky bounce take its place.
const LIT_BODY = /* glsl */ `
{
  material.roughness = max(material.roughness, bmMinR);
  reflectedLight.directDiffuse = vec3(0.0);
  reflectedLight.directSpecular = vec3(0.0);
  reflectedLight.indirectDiffuse = bmAmb * BRDF_Lambert(material.diffuseColor);
  reflectedLight.indirectSpecular = bmAmb * 0.35 * material.specularColor;
  for (int i = 0; i < ${NL}; i++) {
    vec3 lv = (viewMatrix * vec4(bmLP[i], 1.0)).xyz - geometryPosition;
    float ld = length(lv);
    IncidentLight bl;
    bl.direction = lv / max(ld, 1e-3);
    bl.color = bmLC[i] * getDistanceAttenuation(ld, bmLR[i], 1.7);
    bl.visible = true;
    RE_Direct(bl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
  }
}
`;
/** Light a standard material by the basement's lamps only. `minR`: least roughness (no glints). */
export function lit<T extends THREE.Material>(m: T, minR = 0.04): T {
  const sm = m as unknown as THREE.MeshStandardMaterial;
  if (!sm.isMeshStandardMaterial) return m;
  const own = { value: minR };
  sm.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, LIGHTS, { bmMinR: own });
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n' + LIT_PARS).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + LIT_BODY);
  };
  sm.customProgramCacheKey = () => 'bm-lit';
  return m;
}

/** The depth reset in the doorway (see the header): writes the far plane, no colour. */
function maskMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: '#include <kta_warp_vertex>\nvoid main() { gl_Position = projectionMatrix * ktaMV(position); }',
    fragmentShader: 'void main() { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }',
    depthFunc: THREE.AlwaysDepth,
    depthWrite: true,
    colorWrite: false,
  });
}

// ------------------------------------------------------------------ meshes

const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, m: THREE.Material, g?: THREE.Object3D) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
  me.position.set(x, y, z);
  g?.add(me);
  return me;
};
const cylX = (r: number, l: number, x: number, y: number, z: number, m: THREE.Material, g: THREE.Object3D, axis: 'x' | 'z' | 'y' = 'x') => {
  const geo = new THREE.CylinderGeometry(r, r, l, 12);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  if (axis === 'z') geo.rotateX(Math.PI / 2);
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z);
  g.add(me);
  return me;
};

/** A handwritten note on paper (taped up crooked). */
function noteTex(lines: string[], ink = '#1d1b18', paper = '#d9d2bd', seed = 1) {
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  return canvasTexture(256, 192, (g) => {
    g.fillStyle = paper;
    g.fillRect(0, 0, 256, 192);
    // Damp stains and creases.
    for (let i = 0; i < 6; i++) {
      const rg = g.createRadialGradient(rnd() * 256, rnd() * 192, 4, rnd() * 256, rnd() * 192, 60 + rnd() * 60);
      rg.addColorStop(0, 'rgba(120,96,40,0.18)');
      rg.addColorStop(1, 'rgba(120,96,40,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 256, 192);
    }
    g.fillStyle = ink;
    g.font = 'bold 40px "Nanum Pen Script", "Pretendard", sans-serif';
    g.textAlign = 'center';
    lines.forEach((t, i) => {
      g.save();
      g.translate(128, 70 + i * 52 - (lines.length - 1) * 18);
      g.rotate((rnd() - 0.5) * 0.06);
      g.fillText(t, 0, 0);
      g.restore();
    });
    g.fillStyle = 'rgba(230,226,200,0.55)';
    g.fillRect(100, 0, 56, 14);
  });
}

/** A stencilled warning plate, weathered (one per wording). */
function signTex(lines: string[], bg: string, fg: string) {
  return canvasTexture(256, 128, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = fg;
    g.font = 'bold 34px Pretendard, sans-serif';
    g.textAlign = 'center';
    lines.forEach((t, i) => g.fillText(t, 128, 52 + i * 44 - (lines.length - 1) * 0 - (lines.length === 1 ? -22 : 0)));
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${60 + Math.random() * 60},${30 + Math.random() * 20},10,${Math.random() * 0.35})`;
      g.fillRect(Math.random() * 256, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  });
}

/** Cigarette ends trodden into a step (a small decal). */
function buttsTex() {
  return canvasTexture(128, 64, (g) => {
    g.clearRect(0, 0, 128, 64);
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(10 + Math.random() * 108, 8 + Math.random() * 48);
      g.rotate(Math.random() * Math.PI);
      g.fillStyle = '#e8e2d2';
      g.fillRect(-7, -1.6, 10, 3.2);
      g.fillStyle = '#c98a3d';
      g.fillRect(3, -1.6, 4, 3.2);
      g.restore();
    }
    g.fillStyle = 'rgba(40,36,30,0.35)';
    for (let i = 0; i < 30; i++) g.fillRect(Math.random() * 128, Math.random() * 64, 2, 2);
  });
}

type DoorMats = Record<'frame' | 'door' | 'worn' | 'rust' | 'bulbOn' | 'bulbOff' | 'step' | 'butts', THREE.Material> & { signs: THREE.Material[]; notes: THREE.Material[] };

/**
 * The alley door's frame and fittings (the leaf too, for a locked one): rusted steel in a plate
 * frame, a stencilled plate, a caged bulb, a threshold or a step, a note. `look` picks among them.
 */
function doorMesh(m: DoorMats, look: number, real: boolean) {
  const g = new THREE.Group();
  // Jambs and head round the opening (the opening itself stays clear for the real door).
  box(0.13, 2.4, 0.1, -DOOR_HW - 0.065, 1.2, 0.05, m.frame, g);
  box(0.13, 2.4, 0.1, DOOR_HW + 0.065, 1.2, 0.05, m.frame, g);
  box(DOOR_HW * 2, 0.26, 0.1, 0, 2.27, 0.05, m.frame, g);
  if (!real) {
    // (the real door's leaf swings, and is drawn with the stair: BlackMarket.place)
    const leaf = leafMesh(m, false, look);
    leaf.position.z = 0.03;
    const sign = look % 5;
    if (sign < m.signs.length) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), m.signs[sign]);
      p.position.set(0.05, 1.55, 0.027);
      leaf.add(p);
    }
    g.add(leaf);
  }
  // Caged bulb over the door, lit or dead.
  box(0.18, 0.04, 0.14, 0, 2.55, 0.12, m.frame, g);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), (look >> 3) % 3 === 0 && !real ? m.bulbOff : m.bulbOn);
  bulb.position.set(0, 2.49, 0.15);
  g.add(bulb);
  for (const a of [0, 1, 2, 3]) box(0.006, 0.1, 0.006, Math.cos(a * 1.57) * 0.06, 2.48, 0.15 + Math.sin(a * 1.57) * 0.06, m.frame, g);
  // A raised step on some locked doors, a flat steel threshold on the rest.
  if (!real && (look >> 5) % 3 === 0) box(1.5, 0.14, 0.7, 0, 0.07, 0.35, m.step, g);
  else box(1.3, 0.025, 0.32, 0, 0.0125, 0.16, m.frame, g);
  // Fresh cigarette ends on the real door's step (and now and then on a dead one).
  if (real || (look >> 7) % 4 === 0) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), m.butts);
    b.rotation.x = -Math.PI / 2;
    b.position.set(0.35, 0.03, 0.55);
    g.add(b);
  }
  return g;
}

/** The leaf: steel plate on a frame, a lever (worn bright on the real door), a hasp, a note. */
function leafMesh(m: DoorMats, real: boolean, look = 0) {
  const g = new THREE.Group();
  box(DOOR_HW * 2 - 0.02, 2.13, 0.05, 0, 1.075, 0, m.door, g);
  box(0.14, 0.025, 0.03, 0.38, 1.05, 0.04, real ? m.worn : m.rust, g);
  box(0.05, 0.08, 0.03, 0.43, 1.2, 0.035, m.frame, g);
  const notes = m.notes;
  const ni = (look >> 2) % (notes.length + 1);
  if (ni < notes.length) {
    const note = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), notes[ni]);
    note.position.set(-0.2, 1.22, 0.026);
    note.rotation.z = 0.08;
    g.add(note);
  }
  return g;
}

/** One shared set of door materials. */
function doorMaterials(): DoorMats {
  return {
    frame: bmMaterial('metal_plate', 1, 1, 0x4a4743, { metalness: 0.6 }),
    door: bmMaterial('green_metal_rust', 1, 2, 0x8a9184, { metalness: 0.4 }),
    worn: bmMaterial('metal_plate', 1, 1, 0xb8b4aa, { metalness: 0.85, roughness: 0.35 }),
    rust: bmMaterial('green_metal_rust', 1, 1, 0x7a5a40, { metalness: 0.4 }),
    bulbOn: new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffa54d, emissiveIntensity: 4, map: canvasTexture(16, 16, (q) => ((q.fillStyle = '#d8c8a8'), q.fillRect(0, 0, 16, 16))) }),
    bulbOff: new THREE.MeshStandardMaterial({ color: 0x5a5448, roughness: 0.4, map: canvasTexture(16, 16, (q) => ((q.fillStyle = '#7a7266'), q.fillRect(0, 0, 16, 16), (q.fillStyle = '#3a342c'), q.fillRect(5, 5, 6, 6))) }),
    step: bmMaterial('damaged_concrete_floor', 1, 0.5, 0x8c8a84),
    butts: new THREE.MeshStandardMaterial({ map: buttsTex(), transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 }),
    signs: [
      new THREE.MeshStandardMaterial({ map: signTex(['관계자 외', '출입금지'], '#7d2a22', '#e7dfcc'), roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: signTex(['사유지', '무단출입 금지'], '#e2ddd0', '#26231f'), roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: signTex(['창고'], '#3a4a3a', '#e8e4d8'), roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: signTex(['전기실', '위험'], '#d9b43a', '#1c1a16'), roughness: 0.8 }),
    ],
    notes: [
      new THREE.MeshStandardMaterial({ map: noteTex(['노크 세 번'], undefined, undefined, 3), roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ map: noteTex(['택배는', '경비실'], undefined, undefined, 5), roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ map: noteTex(['문 고장', '옆문 이용'], '#2a2a6a', undefined, 7), roughness: 0.9 }),
    ],
  };
}

/** A wall strip along v (at u, facing `face` = +1 towards +u) from the floor line up to the ceiling line. */
function passWall(u: number, face: number, vs: number[], lo: (v: number) => number, hi: (v: number) => number, tile: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  vs.forEach((v, i) => {
    pos.push(u, lo(v), -v, u, hi(v), -v);
    uv.push(v / tile, lo(v) / tile, v / tile, hi(v) / tile);
    if (i > 0) {
      const a = (i - 1) * 2;
      if (face > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A strip across the passage (from -w to w) along v at height y(v), facing down (ceiling) or up. */
function passStrip(w: number, vs: number[], y: (v: number) => number, down: boolean, tile: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  vs.forEach((v, i) => {
    pos.push(-w, y(v), -v, w, y(v), -v);
    uv.push(-w / tile, v / tile, w / tile, v / tile);
    if (i > 0) {
      const a = (i - 1) * 2;
      if (down) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class BlackMarket {
  /** Every 동's doors, its real one, and the door meshes built so far. */
  private dongs: { dong: string; sites: MarketSite[]; real: number; meshes: (THREE.Group | null)[] }[] = [];
  /** The real doors (one per 동): the fence, the tip-offs and the map use these. */
  sites: MarketSite[] = [];
  /** The door the player is in by (on the stair or down in the room), else null. */
  inside: MarketSite | null = null;
  /** Down in the room itself (past the foot of the stair). */
  inRoom = false;
  /** 0 at the door .. 1 down in the basement (for the light). */
  underK = 0;
  /** The core has the player below ground in this market's stair or room (the landing outside the door included). */
  here = false;
  /** What E does here: the counter, a locked door to knock on. */
  near: 'shop' | 'knock' | null = null;
  /** The market drawn now (its door the nearest real one), and the meshes of it. */
  private at: MarketSite | null = null;
  private readonly frame = new THREE.Group();
  private readonly interior = new THREE.Group();
  private readonly room = new THREE.Group();
  private readonly mask = new THREE.Group();
  private maskDoor!: THREE.Mesh;
  private maskStair!: THREE.Mesh;
  private pivot = new THREE.Group();
  private realDoor: THREE.Group | null = null;
  private doorOpen = 0;
  private mats!: DoorMats;
  private tubes: { mesh: THREE.Mesh; base: number; flick: boolean; t: number; on: number; li: number }[] = [];
  private tv!: { tex: THREE.CanvasTexture; g: CanvasRenderingContext2D; t: number };
  readonly dealer: Walker = { x: 0, y: 0, z: 0, yaw: 0, v: 0, u: 0, seed: 90417, scale: 1.04, civ: true };
  /** Extra people down there this frame (police on a raid), set by the game. */
  extras: Walker[] = [];
  private help: HTMLDivElement;
  private helpText = '';
  private built = false;
  /** Moves per 동 (a raided market moves on to its next door); restored from the save. */
  moves: Record<string, number> = {};
  private pendingKnown: string[] = [];
  private lockT = 0;
  private lockSaid = 0;
  private game: Game;
  onKnown: (() => void) | null = null;
  /** Something happened worth a word on the HUD (a locked door, a knock with no answer). */
  onToast: ((t: string) => void) | null = null;
  /** Sound cues: 'knock', 'rattle', 'door'. */
  onSound: ((k: string) => void) | null = null;
  /** Doors the player knows of (told by a tip-off, or found by walking in): on the map. */
  readonly known = new Set<MarketSite>();
  /** The people group: drawn after the basement while the doorway is open (see the header). */
  people: THREE.Object3D | null = null;

  constructor(private scene: THREE.Scene, game: Game) {
    this.game = game;
    const hud = document.getElementById('hud') ?? document.body;
    this.help = document.createElement('div');
    this.help.className = 'bm-help';
    hud.appendChild(this.help);
  }

  /** Doors found (after the first frames: it walks the footprints and asks the core about walls). */
  get ready() {
    return this.built;
  }

  /** Set the doors up (from findSites) and hand the real basements to the core. */
  /** Time spent finding the doors and setting up (ms, all slices) and the longest slice, for `__kta.bm`. */
  setupMs = 0;
  setupMaxMs = 0;

  setup(list: { dong: string; sites: MarketSite[] }[]) {
    this.dongs = list.map((d) => ({ ...d, real: 0, meshes: d.sites.map(() => null) }));
    this.mats = doorMaterials();
    this.buildInterior();
    this.frame.add(this.interior, this.mask);
    this.frame.visible = false;
    this.scene.add(this.frame);
    this.built = true;
    this.pickReal();
    for (const d of this.pendingKnown) this.learnDong(d);
    this.pendingKnown = [];
  }

  /** Doors on the map from the save (by 동 name); before `setup` they wait. */
  restoreKnown(dongs: string[]) {
    if (!this.built) this.pendingKnown.push(...dongs);
    else for (const d of dongs) this.learnDong(d);
  }
  private learnDong(dong: string) {
    const s = this.sites.find((q) => q.dong === dong);
    if (s) this.learn(s);
  }

  /** The real door of every 동 from `moves`, the meshes made again where it changed, the core told. */
  private pickReal() {
    for (const d of this.dongs) {
      const h = [...d.dong].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
      const r = (h + (this.moves[d.dong] ?? 0)) % d.sites.length;
      if (r !== d.real || !this.sites.length) {
        for (const i of [d.real, r]) {
          const mm = d.meshes[i];
          if (mm) {
            mm.removeFromParent();
            mm.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
            d.meshes[i] = null;
          }
        }
      }
      d.real = r;
    }
    this.sites = this.dongs.map((d) => d.sites[d.real]);
    this.at = null;
    const sp: number[] = [], w: number[] = [];
    for (const s of this.sites) {
      const yaw = Math.atan2(-s.nx, -s.nz);
      const y = s.y;
      for (const [r, y0, y1, clear, kind, open] of [
        [footprint(s)[0], y, y, 2.4, 2, 1],
        [footprint(s)[1], y, y - DEPTH, PASS_CLEAR + 0.1, 7, 0],
        [footprint(s)[2], y - DEPTH, y - DEPTH, HH, 7, 0],
      ] as [Rect, number, number, number, number, number][])
        sp.push(r.cx, r.cz, yaw, r.hx, r.hz, y0, y1, clear, kind, open);
      const bandP = [y - DEPTH - 0.1, y + 2.5], bandR = [y - DEPTH - 0.1, y - DEPTH + HH];
      const seg = (u0: number, v0: number, u1: number, v1: number, b: number[]) => {
        const [x0, z0] = toWorld(s, u0, v0), [x1, z1] = toWorld(s, u1, v1);
        w.push(x0, z0, x1, z1, b[0], b[1]);
      };
      seg(-PASS_HW, -OUT, -PASS_HW, V_ROOM, bandP);
      seg(PASS_HW, -OUT, PASS_HW, V_ROOM, bandP);
      // The room (in its own frame), with the gap where the flight comes in.
      const rseg = (x0: number, z0: number, x1: number, z1: number) => {
        const [u0, v0] = roomToFrame(x0, z0), [u1, v1] = roomToFrame(x1, z1);
        seg(u0, v0, u1, v1, bandR);
      };
      rseg(-HW, -HD, -HW, -PASS_HW);
      rseg(-HW, PASS_HW, -HW, HD);
      rseg(-HW, -HD, HW, -HD);
      rseg(-HW, HD, HW, HD);
      rseg(HW, -HD, HW, HD);
      rseg(COUNTER_X, -HD, COUNTER_X, HD);
      for (const [a, b, c, e] of SOLID) {
        rseg(a, b, c, b);
        rseg(c, b, c, e);
        rseg(c, e, a, e);
        rseg(a, e, a, b);
      }
    }
    this.game.set_under_rooms(new Float32Array(sp), new Float32Array(w));
  }

  /**
   * The police raided the market of `dong`: it moves to another of the 동's doors (the old one is
   * locked from now on) and drops off the map until it is found again.
   */
  relocate(dong: string) {
    const d = this.dongs.find((q) => q.dong === dong);
    if (!d || d.sites.length < 2) return;
    this.moves[dong] = (this.moves[dong] ?? 0) + 1;
    const old = d.sites[d.real];
    this.known.delete(old);
    this.pickReal();
    this.onKnown?.();
  }

  // ------------------------------------------------------------------ meshes

  private buildInterior() {
    const g = this.interior;
    const L = <T extends THREE.Material>(m: T, r?: number) => lit(m, r);
    // ---- the doorway masks (depth reset), and the passage
    const mm = maskMaterial();
    this.maskDoor = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_HW * 2, 2.14), mm);
    this.maskDoor.position.set(0, 1.07, 0.0);
    // Over the stair well at street level, facing up (a ground surface under the building would
    // cover the stair seen from the landing).
    this.maskStair = new THREE.Mesh(new THREE.PlaneGeometry(PASS_HW * 2, V_ROOM - 0.02), mm);
    this.maskStair.rotation.x = -Math.PI / 2;
    this.maskStair.position.set(0, 0.012, -(V_ROOM + 0.02) / 2);
    this.mask.add(this.maskDoor, this.maskStair);
    const conc = L(bmMaterial('concrete_wall_006', 1, 1, 0x8f8b80), 0.5);
    const floorM = L(bmMaterial('damaged_concrete_floor', 1, 1, 0x77746a, { normalScale: new THREE.Vector2(0.55, 0.55) }), 0.6);
    const ceilM = L(bmMaterial('concrete_wall_006', 1, 1, 0x5b5953), 0.6);
    const stepM = L(bmMaterial('damaged_concrete_floor', 1, 1, 0x86827a, { normalScale: new THREE.Vector2(0.5, 0.5) }), 0.6);
    const plate = L(bmMaterial('metal_plate', 1, 1, 0x6c6a66, { metalness: 0.65 }), 0.35);
    const rust = L(bmMaterial('green_metal_rust', 1, 1, 0x8a6a4c, { metalness: 0.5 }), 0.4);
    const vs = [0, LAND, LAND + 0.03, V_ROOM];
    const lo = (v: number) => floorAt(v) - 0.45;
    const add = (geo: THREE.BufferGeometry, m: THREE.Material) => {
      const me = new THREE.Mesh(geo, m);
      g.add(me);
      return me;
    };
    add(passWall(-PASS_HW, 1, vs, lo, ceilAt, 2.6), conc);
    add(passWall(PASS_HW, -1, vs, lo, ceilAt, 2.6), conc);
    add(passStrip(PASS_HW, vs, ceilAt, true, 2.6), ceilM);
    // Wall faces either side of the opening, between the passage walls and the door jambs.
    for (const s of [-1, 1]) box(PASS_HW - DOOR_HW, 2.4, 0.02, s * (PASS_HW + DOOR_HW) / 2, 1.2, -0.03, conc, g);
    box(PASS_HW * 2, 0.3, 0.02, 0, 2.29, -0.03, conc, g);
    // Landing floor, steps (tread + riser each, a steel nosing), a pipe rail.
    add(passStrip(PASS_HW, [-0.02, LAND], () => 0, false, 2.0), floorM);
    {
      const rise = DEPTH / N_STEPS, run = RUN / N_STEPS;
      const tp: number[] = [], tu: number[] = [], ti: number[] = [];
      const np: number[] = [], ni: number[] = [];
      const quad = (P: number[], I: number[], U: number[] | null, a: number[], b: number[], c: number[], d: number[], uvs?: number[]) => {
        const o = P.length / 3;
        P.push(...a, ...b, ...c, ...d);
        if (U && uvs) U.push(...uvs);
        I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      };
      let prev = 0;
      for (let k = 0; k < N_STEPS; k++) {
        const v0 = LAND + k * run, v1 = v0 + run, t = -(k + 0.5) * rise;
        const w = PASS_HW;
        // riser (facing the way up, -v = +z local), then tread (facing up)
        quad(tp, ti, tu, [-w, t, -v0], [w, t, -v0], [w, prev, -v0], [-w, prev, -v0], [-w / 0.8, t / 0.8, w / 0.8, t / 0.8, w / 0.8, prev / 0.8, -w / 0.8, prev / 0.8]);
        quad(tp, ti, tu, [-w, t, -v0], [w, t, -v0], [w, t, -v1], [-w, t, -v1], [-w / 0.8, v0 / 0.8, w / 0.8, v0 / 0.8, w / 0.8, v1 / 0.8, -w / 0.8, v1 / 0.8]);
        quad(np, ni, null, [-w, t + 0.006, -v0 + 0.005], [w, t + 0.006, -v0 + 0.005], [w, t + 0.006, -v0 - 0.045], [-w, t + 0.006, -v0 - 0.045]);
        prev = t;
      }
      // the last riser down to the basement floor
      quad(tp, ti, tu, [-PASS_HW, -DEPTH, -V_ROOM], [PASS_HW, -DEPTH, -V_ROOM], [PASS_HW, prev, -V_ROOM], [-PASS_HW, prev, -V_ROOM], [0, 0, 1, 0, 1, 0.2, 0, 0.2]);
      const sg = new THREE.BufferGeometry();
      sg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3));
      sg.setAttribute('uv', new THREE.Float32BufferAttribute(tu, 2));
      sg.setIndex(ti);
      sg.computeVertexNormals();
      add(sg, stepM);
      const ng = new THREE.BufferGeometry();
      ng.setAttribute('position', new THREE.Float32BufferAttribute(np, 3));
      ng.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((np.length / 3) * 2).fill(0).map((_, i) => (i % 4 < 2 ? 0 : 1)), 2));
      ng.setIndex(ni);
      ng.computeVertexNormals();
      add(ng, plate);
    }
    {
      const len = Math.hypot(RUN, DEPTH);
      const rail = cylX(0.022, len, PASS_HW - 0.07, 0.9 - DEPTH / 2, -(LAND + RUN / 2), rust, g, 'z');
      rail.rotation.x = -Math.atan2(DEPTH, RUN);
      for (const v of [LAND + 0.3, LAND + RUN / 2, V_ROOM - 0.3]) box(0.03, 0.05, 0.03, PASS_HW - 0.03, floorAt(v) + 0.9, -v, rust, g);
    }
    // The leaf on its hinge (left jamb seen from the alley), swinging in.
    this.pivot.position.set(-DOOR_HW + 0.01, 0, -0.03);
    g.add(this.pivot);
    // Lamps: a caged bulb over the landing, a bulkhead lamp halfway down.
    const bulbM = new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffb066, emissiveIntensity: 5, map: canvasTexture(16, 16, (q) => ((q.fillStyle = '#e0d0b0'), q.fillRect(0, 0, 16, 16))) });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), bulbM);
    b1.position.set(0, 2.25, -0.75);
    g.add(b1);
    box(0.24, 0.12, 0.08, PASS_HW - 0.06, floorAt(LAND + RUN * 0.55) + 2.0, -(LAND + RUN * 0.55), L(bmMaterial('metal_plate', 1, 1, 0x9a968c, { emissive: 0xcfd6b0, emissiveIntensity: 0.6 })), g).rotation.y = Math.PI / 2;

    // ---- the basement, in its own frame (see the layout notes)
    this.room.position.set(0, -DEPTH, -(V_ROOM + HW));
    this.room.rotation.y = Math.PI / 2;
    g.add(this.room);
    this.buildRoom(L);
    // Not shadow casters (the sun does not reach in; their own lamps cast no shadows).
    g.traverse((o) => {
      o.castShadow = false;
      o.receiveShadow = false;
      if ((o as THREE.Group).isGroup) o.renderOrder = 5;
    });
    this.mask.traverse((o) => {
      o.castShadow = false;
      if ((o as THREE.Group).isGroup) o.renderOrder = 4;
    });
    this.interior.renderOrder = 5;
    this.mask.renderOrder = 4;
  }

  private buildRoom(L: <T extends THREE.Material>(m: T, r?: number) => T) {
    const g = this.room;
    const wall = L(bmMaterial('concrete_wall_006', 12 / 2.6, HH / 2.6, 0x9a978c), 0.5);
    const wallS = L(bmMaterial('concrete_wall_006', 9 / 2.6, HH / 2.6, 0x8f8d83), 0.5);
    const wallSa = L(bmMaterial('concrete_wall_006', 3.9 / 2.6, HH / 2.6, 0x8f8d83), 0.5);
    const lintel = L(bmMaterial('concrete_wall_006', 1.2 / 2.6, (HH - PASS_CLEAR) / 2.6, 0x8f8d83), 0.5);
    // Damp stained concrete, steady: the normal map flattened and a floor under the roughness so
    // no texel turns into a mirror under the bare bulb (the floor glittered).
    const floor = L(bmMaterial('damaged_concrete_floor', 12 / 3, 9 / 3, 0x7d7a70, { normalScale: new THREE.Vector2(0.55, 0.55) }), 0.62);
    const ceil = L(bmMaterial('concrete_wall_006', 4, 3, 0x5b5953), 0.6);
    const sheet = L(bmMaterial('corrugated_iron_02', 4, 0.6, 0x9a8e7c, { metalness: 0.45 }), 0.45);
    const panel = L(bmMaterial('green_metal_rust', 1.6, 0.7, 0x7d8a6f, { metalness: 0.35 }), 0.4);
    const rust = L(bmMaterial('green_metal_rust', 1, 1, 0x8a6a4c, { metalness: 0.5 }), 0.4);
    const plate = L(bmMaterial('metal_plate', 1, 1, 0x6c6a66, { metalness: 0.65 }), 0.35);
    const plank = L(bmMaterial('old_planks_02', 1, 1, 0x9a8a72), 0.5);
    // Chain-link: a diamond wire mesh (cut out by an alpha map) coloured with the rusty grate photo.
    const link = canvasTexture(64, 64, (q) => {
      q.fillStyle = '#000';
      q.fillRect(0, 0, 64, 64);
      q.strokeStyle = '#fff';
      q.lineWidth = 3.2;
      q.beginPath();
      q.moveTo(0, 32);
      q.lineTo(32, 0);
      q.lineTo(64, 32);
      q.lineTo(32, 64);
      q.closePath();
      q.stroke();
    });
    link.colorSpace = THREE.NoColorSpace;
    link.wrapS = link.wrapT = THREE.RepeatWrapping;
    const grate = bmMaterial('metal_grate_rusty', 3, 3, 0x9a8c7a, { alphaMap: link, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.6 });
    const linkFor = (w: number, h: number) => {
      const m = grate.clone();
      const a = link.clone();
      a.repeat.set(w / 0.07, h / 0.07);
      a.needsUpdate = true;
      m.alphaMap = a;
      return L(m, 0.4);
    };
    const grateBoard = L(bmMaterial('metal_grate_rusty', 3, 1.2, 0x8b8070, { metalness: 0.4 }), 0.4);
    const add = (m: THREE.Mesh) => (g.add(m), m);
    const plane = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx: number, ry: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      p.position.set(x, y, z);
      p.rotation.set(rx, ry, 0, 'YXZ');
      return add(p);
    };
    plane(12, 9, floor, 0, 0, 0, -Math.PI / 2, 0);
    plane(12, 9, ceil, 0, HH, 0, Math.PI / 2, 0);
    plane(12, HH, wall, 0, HH / 2, -HD, 0, 0);
    plane(12, HH, wall, 0, HH / 2, HD, 0, Math.PI);
    // The stair wall, open where the flight comes in.
    const sideW = HD - PASS_HW;
    plane(sideW, HH, wallSa, -HW, HH / 2, -(PASS_HW + sideW / 2), 0, Math.PI / 2);
    plane(sideW, HH, wallSa, -HW, HH / 2, PASS_HW + sideW / 2, 0, Math.PI / 2);
    plane(PASS_HW * 2, HH - PASS_CLEAR, lintel, -HW, (HH + PASS_CLEAR) / 2, 0, 0, Math.PI / 2);
    plane(9, HH, wallS, HW, HH / 2, 0, 0, -Math.PI / 2);
    // Rusted sheet wainscot on the long walls, sickly green panels on the stair wall.
    plane(11.8, 1.3, sheet, 0, 0.65, -HD + 0.03, 0, 0);
    plane(8.4, 1.3, sheet, -1.6, 0.65, HD - 0.03, 0, Math.PI);
    plane(3.7, 1.2, panel, -HW + 0.03, 0.6, -2.6, 0, Math.PI / 2);
    // A dark damp patch under a dripping pipe (matte enough not to glint, a hair above the floor).
    const puddle = new THREE.Mesh(
      new THREE.CircleGeometry(1, 28),
      L(new THREE.MeshStandardMaterial({ color: 0x1b1c18, roughness: 0.3, metalness: 0.0, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTexture(64, 64, (q) => {
        const r = q.createRadialGradient(32, 32, 4, 32, 32, 32);
        r.addColorStop(0, '#ffffff');
        r.addColorStop(1, '#5a5a5a');
        q.fillStyle = r;
        q.fillRect(0, 0, 64, 64);
      }) }), 0.3),
    );
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(1.3, 0.8, 1);
    puddle.position.set(-1.2, 0.004, 1.6);
    g.add(puddle);

    // Counter with a chain-link cage up to the ceiling; a serving hatch in the middle.
    box(0.65, 1.05, 5.4, COUNTER_X + 0.35, 0.525, -0.5, plank, g);
    box(0.75, 0.04, 5.5, COUNTER_X + 0.35, 1.07, -0.5, plate, g);
    const cage = (z0: number, z1: number, y0: number, y1: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), linkFor(z1 - z0, y1 - y0));
      p.position.set(COUNTER_X + 0.35, (y0 + y1) / 2, (z0 + z1) / 2);
      p.rotation.y = Math.PI / 2;
      g.add(p);
    };
    cage(-4.5, -0.55, 1.09, HH);
    cage(0.55, 4.5, 1.09, HH);
    cage(-0.55, 0.55, 1.55, HH);
    box(0.06, 0.06, 1.2, COUNTER_X + 0.35, 1.55, 0, plate, g);
    for (const z of [-4.45, -2.4, -0.55, 0.55, 2.2, 4.45]) box(0.05, HH - 1.09, 0.05, COUNTER_X + 0.35, (HH + 1.09) / 2, z, plate, g);
    cage(2.2, 4.5, 0, 1.09);

    // Back wall: a grating board with the guns, shelves of ammunition and C4.
    box(0.04, 1.4, 4.2, HW - 0.04, 1.85, 0, grateBoard, g);
    const own = (o: THREE.Object3D) => {
      // the room's copies get their own (basement-lit) materials
      o.traverse((q) => {
        const me = q as THREE.Mesh;
        if (me.isMesh) me.material = L((me.material as THREE.Material).clone());
      });
      return o;
    };
    const guns: [Parameters<typeof weaponModel>[0], number, number][] = [
      ['rifle', 2.3, -1.2],
      ['shotgun', 1.85, -1.1],
      ['smg', 1.45, -1.5],
      ['pistol', 1.45, -0.55],
      ['pistol', 2.3, 0.75],
      ['smg', 1.85, 0.9],
    ];
    for (const [w, y, z] of guns) {
      const m = own(weaponModel(w)!);
      m.scale.setScalar(1.35);
      m.position.set(HW - 0.1, y, z);
      g.add(m);
    }
    const shelfAt = (y: number) => box(0.4, 0.04, 1.6, HW - 0.22, y, 1.4 + 0.3, plank, g);
    shelfAt(1.15);
    shelfAt(1.65);
    const ammoTex = canvasTexture(128, 64, (q) => {
      q.fillStyle = '#6b5a3a';
      q.fillRect(0, 0, 128, 64);
      q.fillStyle = '#1c1a14';
      q.font = 'bold 20px Pretendard, sans-serif';
      q.fillText('실탄 50', 18, 40);
      q.fillStyle = 'rgba(0,0,0,0.25)';
      q.fillRect(0, 50, 128, 14);
    });
    const ammo = L(new THREE.MeshStandardMaterial({ map: ammoTex, roughness: 0.9 }));
    for (let i = 0; i < 6; i++) box(0.12, 0.09, 0.2, HW - 0.24, 1.215, 1.0 + i * 0.24, ammo, g).rotation.y = Math.sin(i * 2.3) * 0.1;
    const c4 = own(weaponModel('c4')!);
    for (let i = 0; i < 4; i++) {
      const b = c4.clone();
      b.scale.setScalar(1.3);
      b.position.set(HW - 0.24, 1.7 + (i % 2) * 0.045, 1.35 + Math.floor(i / 2) * 0.2);
      b.rotation.y = Math.PI / 2;
      g.add(b);
    }

    // Junk: crates, rusted drums, a steel desk with a dead-channel television and notes.
    const crate = (x: number, y: number, z: number, s: number, r: number) => (box(s, s, s, x, y + s / 2, z, plank, g).rotation.y = r);
    crate(-2.9, 0, -3.95, 0.9, 0.05);
    crate(-1.9, 0, -4.0, 0.8, -0.1);
    crate(-2.5, 0.9, -3.98, 0.7, 0.2);
    crate(-1.5, 0, -3.95, 0.5, 0.3);
    // where the flight comes down: a pile of crates and a tarp in the corner
    crate(-5.4, 0, 3.75, 0.95, 0.08);
    crate(-5.3, 0, 2.95, 0.6, -0.2);
    crate(-5.45, 0.95, 3.8, 0.7, 0.3);
    crate(-4.85, 0, 4.05, 0.55, 0.5);
    for (const [x, z] of [[0.2, -3.9], [0.85, -3.75]]) cylX(0.3, 0.88, x, 0.44, z, rust, g, 'y');
    box(1.2, 0.05, 1.5, -5.35, 0.76, -3.7, plate, g);
    for (const [x, z] of [[-5.85, -4.35], [-4.85, -4.35], [-5.85, -3.05], [-4.85, -3.05]]) box(0.05, 0.74, 0.05, x, 0.37, z, plate, g);
    box(0.45, 0.38, 0.42, -5.45, 0.97, -4.0, L(bmMaterial('metal_plate', 1, 1, 0x2a2a28, { roughness: 0.6 })), g);
    const tvC = document.createElement('canvas');
    tvC.width = 64;
    tvC.height = 48;
    const tvTex = new THREE.CanvasTexture(tvC);
    tvTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.25), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0.9, map: tvTex }));
    screen.position.set(-5.45 + 0.226, 0.99, -4.0);
    screen.rotation.y = Math.PI / 2;
    g.add(screen);
    this.tv = { tex: tvTex, g: tvC.getContext('2d')!, t: 0 };
    const note = (lines: string[], x: number, y: number, z: number, ry: number, w = 0.42, seed = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.75), L(new THREE.MeshStandardMaterial({ map: noteTex(lines, undefined, undefined, seed), roughness: 0.95 })));
      m.position.set(x, y, z);
      m.rotation.set(0, ry, Math.sin(seed) * 0.06);
      g.add(m);
    };
    note(['외상 사절'], COUNTER_X - 0.01, 0.75, -1.4, -Math.PI / 2, 0.42, 2);
    note(['시험 사격', '금지'], HW - 0.07, 2.75, 1.5, -Math.PI / 2, 0.5, 4);
    note(['물건 보고', '바로 계산'], 0.5, 2.0, -HD + 0.04, 0, 0.42, 6);
    note(['짭새 오면', '뒷문'], -3.6, 1.9, HD - 0.04, Math.PI, 0.38, 8);

    // Pipes and a duct along the ceiling; one drips over the puddle.
    cylX(0.07, 12, 0, HH - 0.25, -3.9, rust, g);
    cylX(0.045, 12, 0, HH - 0.18, -3.55, plate, g);
    cylX(0.06, 9, -1.2, HH - 0.3, 0, rust, g, 'z');
    box(12, 0.35, 0.5, 0, HH - 0.2, 3.4, plate, g);

    // Lamps: two fluorescent battens (one flickering) and a bare bulb over the hatch.
    const tube = (x: number, z: number, base: number, flick: boolean, li: number) => {
      box(1.3, 0.06, 0.16, x, HH - 0.05, z, plate, g);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 1.2, 8).rotateZ(Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xdfe8c4, emissiveIntensity: 2.2, map: canvasTexture(16, 16, (q) => ((q.fillStyle = '#f0f2e8'), q.fillRect(0, 0, 16, 16))) }),
      );
      mesh.position.set(x, HH - 0.11, z);
      g.add(mesh);
      this.tubes.push({ mesh, base, flick, t: 0, on: 1, li });
    };
    tube(-2.4, 0.6, 26, true, 2);
    tube(0.6, -2.4, 21, false, 3);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4), plate);
    cord.position.set(1.7, HH - 0.45, 0);
    g.add(cord);
    const bulbM = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshStandardMaterial({ color: 0x332211, emissive: 0xffb066, emissiveIntensity: 6, map: canvasTexture(16, 16, (q) => ((q.fillStyle = '#e0d0b0'), q.fillRect(0, 0, 16, 16))) }));
    bulbM.position.set(1.7, HH - 0.95, 0);
    g.add(bulbM);
  }

  /** Make the meshes of the doors near (x, z) (once each), drop none (few are ever visited). */
  private doorsNear(px: number, pz: number) {
    for (const d of this.dongs) {
      for (let i = 0; i < d.sites.length; i++) {
        const s = d.sites[i];
        const near = Math.abs(s.x - px) < 140 && Math.abs(s.z - pz) < 140;
        let m = d.meshes[i];
        if (!m && near) {
          const real = i === d.real;
          m = doorMesh(this.mats, s.look, real);
          m.position.set(s.x, s.y, s.z);
          m.rotation.y = Math.atan2(s.nx, s.nz);
          m.traverse((o) => {
            o.castShadow = o.receiveShadow = true;
          });
          this.scene.add(m);
          d.meshes[i] = m;
        }
        if (m) m.visible = near;
      }
    }
  }

  /** Put the stair and basement under door `s` (the leaf, the room's dealer with it). */
  private place(s: MarketSite) {
    this.at = s;
    this.frame.position.set(s.x, s.y, s.z);
    this.frame.rotation.y = Math.atan2(s.nx, s.nz);
    this.frame.updateMatrixWorld(true);
    if (this.realDoor) this.realDoor.removeFromParent();
    this.realDoor = leafMesh(this.mats, true, s.look);
    this.realDoor.position.x = DOOR_HW - 0.01;
    this.realDoor.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const me = o as THREE.Mesh;
        me.material = lit((me.material as THREE.Material).clone(), 0.3);
      }
    });
    this.pivot.add(this.realDoor);
    // the plate of this door's look on the leaf
    const sign = s.look % 5;
    if (sign < this.mats.signs.length) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), lit((this.mats.signs[sign] as THREE.Material).clone()));
      p.position.set(0.05, 1.55, 0.027);
      this.realDoor.add(p);
    }
    const [dx, dz] = toWorld(s, ...roomToFrame(3.5, 0));
    Object.assign(this.dealer, { x: dx, y: s.y - DEPTH, z: dz, yaw: Math.atan2(-s.nx, -s.nz) + Math.PI });
    // Lamps (world): landing bulb, stair bulkhead, the two tubes, the hatch bulb, daylight in the door.
    const lp = LIGHTS.bmLP.value, lr = LIGHTS.bmLR.value;
    const set = (i: number, u: number, v: number, y: number, r: number) => {
      const [x, z] = toWorld(s, u, v);
      lp[i].set(x, s.y + y, z);
      lr[i] = r;
    };
    const roomL = (i: number, x: number, z: number, y: number, r: number) => set(i, ...roomToFrame(x, z), y - DEPTH, r);
    set(0, 0, 0.75, 2.2, 5);
    set(1, PASS_HW - 0.2, LAND + RUN * 0.55, floorAt(LAND + RUN * 0.55) + 1.95, 5.5);
    roomL(2, -2.4, 0.6, HH - 0.25, 13);
    roomL(3, 0.6, -2.4, HH - 0.25, 13);
    roomL(4, 1.7, 0, HH - 1.05, 8);
    set(5, 0, -0.4, 1.3, 7);
    LIGHTS.bmLC.value[4].setRGB(1.0, 0.61, 0.33).multiplyScalar(12);
    LIGHTS.bmLC.value[0].setRGB(1.0, 0.7, 0.42).multiplyScalar(3.5);
    LIGHTS.bmLC.value[1].setRGB(0.82, 0.86, 0.7).multiplyScalar(4);
  }

  /** People to draw: the dealer and the raiders while the basement is drawn. */
  walkers(): Walker[] {
    return this.frame.visible && this.room.visible ? [this.dealer, ...this.extras] : [];
  }

  /**
   * The camera on the stair: it may stand in the alley or in the passage, never inside the walls
   * either side of the door. Pulls it in along its line to the target where it would be.
   */
  /**
   * Keeps the camera inside the passage, stair and room while the player is in them (the
   * building and the ground around are not drawn from inside, so a camera outside these
   * volumes would see the street through them). Slides it up or down into the volume first,
   * then pulls it in along the line to the target. Returns the camera-target distance.
   */
  cameraFix(p: THREE.Vector3, target: THREE.Vector3): number {
    const s = this.inside;
    if (!s) return Infinity;
    const y0 = s.y;
    const range = (x: number, z: number): [number, number] | null => {
      const [u, v] = toFrame(s, x, z);
      // (margins keep the near plane, 0.3 m out and ~0.28 m wide, off the walls and ceilings)
      if (v < -0.08) return [y0 + 0.25, Infinity];
      if (v < V_ROOM + 0.05) return Math.abs(u) < PASS_HW - 0.3 ? [y0 + Math.max(floorAt(v), floorAt(v - 0.4)) + 0.25, y0 + Math.min(ceilAt(v), ceilAt(v + 0.4)) - 0.32] : null;
      if (Math.abs(u) < HD - 0.35 && v < V_ROOM + 2 * HW - 0.35) return [y0 - DEPTH + 0.25, y0 - DEPTH + HH - 0.32];
      return null;
    };
    const ok = (x: number, y: number, z: number) => {
      const r = range(x, z);
      return !!r && y > r[0] && y < r[1];
    };
    const r = range(p.x, p.z);
    if (r) p.y = Math.min(Math.max(p.y, r[0] + 0.01), r[1] - 0.01);
    let t = 1;
    for (let k = 1; k <= 32; k++) {
      const q = k / 32;
      if (!ok(target.x + (p.x - target.x) * q, target.y + (p.y - target.y) * q, target.z + (p.z - target.z) * q)) {
        t = (k - 1) / 32;
        break;
      }
    }
    if (t < 1) p.set(target.x + (p.x - target.x) * t, target.y + (p.y - target.y) * t, target.z + (p.z - target.z) * t);
    return p.distanceTo(target);
  }

  /** Over the stair or out in front of a market's door: the camera may stand above the street. */
  openAt(x: number, z: number) {
    const s = this.at;
    if (!s) return false;
    const [u, v] = toFrame(s, x, z);
    return (v < 0 && v > -12 && Math.abs(u) < 12) || (v < V_ROOM && Math.abs(u) < PASS_HW);
  }

  /** E pressed on foot. 'shop' asks for the counter, 'knock' was a knock on a locked door. */
  key(): 'shop' | 'knock' | null {
    if (this.near === 'knock') {
      this.onSound?.('knock');
      this.onToast?.(['…아무 대답이 없습니다', '안에서 아무 소리도 나지 않습니다', '잠긴 철문입니다 · 대답이 없습니다'][Math.floor(Math.random() * 3)]);
    }
    return this.near;
  }

  learn(s: MarketSite) {
    if (this.known.has(s)) return false;
    this.known.add(s);
    this.onKnown?.();
    return true;
  }

  /** A tip-off: the `n` nearest real doors to (x, z) not yet known. Returns their 동 names. */
  reveal(x: number, z: number, n: number) {
    const left = this.sites.filter((s) => !this.known.has(s)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
    return left.slice(0, n).map((s) => (this.learn(s), s.dong));
  }

  /** The real door within `r` metres of (x, z), if any (a fence takes cars at the door). */
  siteNear(x: number, z: number, r: number) {
    const s = this.sites.find((q) => Math.hypot(q.x - x, q.z - z) < r) ?? null;
    if (s) this.learn(s);
    return s;
  }

  /** Debug / tests: every door of `dong` (or of all), real ones marked. */
  doors(dong?: string) {
    return this.dongs
      .filter((d) => !dong || d.dong === dong)
      .flatMap((d) => d.sites.map((s, i) => ({ dong: d.dong, real: i === d.real, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: s.y, nx: +s.nx.toFixed(3), nz: +s.nz.toFixed(3), look: s.look })));
  }
  /** Debug: a point in a site's door frame (u across, v in) in world x, z. */
  frameToWorld(s: { x: number; z: number; nx: number; nz: number }, u: number, v: number) {
    return toWorld(s as MarketSite, u, v);
  }

  /**
   * Per frame: which door is near, the stair and basement placed under it, the door swung, the
   * lamps, and where the player is (`under` = the core has the player below ground).
   */
  update(dt: number, px: number, py: number, pz: number, now: number, under: boolean, day: number, camera: THREE.Camera) {
    if (!this.built) return;
    this.doorsNear(px, pz);
    // The nearest real door within reach draws its stair and basement.
    let best: MarketSite | null = null, bd = 45;
    for (const s of this.sites) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < bd) (bd = d), (best = s);
    }
    if (best && best !== this.at) this.place(best);
    const s = this.at;
    this.frame.visible = !!best;
    // Where the player is.
    this.inside = null;
    this.inRoom = false;
    this.underK = 0;
    this.here = false;
    let pu = 0, pv = -99;
    if (s && best) {
      [pu, pv] = toFrame(s, px, pz);
      if (under && pv > -OUT - 0.05 && pv < V_ROOM + 2 * HW + 0.5 && Math.abs(pu) < HD + 0.5 && py < s.y + 0.6) {
        this.inside = pv > 0.05 ? s : null;
        this.inRoom = pv > V_ROOM + 0.3;
        this.here = true;
        this.underK = Math.min(1, Math.max(0, (s.y - py) / 2.6));
        if (this.inside) this.learn(s);
      }
    }
    // The door opens as the player comes up to it (or is on the stair) and closes behind.
    if (s && best) {
      const want = (pv > -2.4 && pv < V_ROOM + 2 * HW && Math.abs(pu) < (pv < 0 ? 1.6 : HD + 0.5) && py > s.y - DEPTH - 1) || !!this.inside;
      const before = this.doorOpen;
      this.doorOpen = Math.max(0, Math.min(1, this.doorOpen + (want ? dt * 2.6 : -dt * 1.4)));
      if (before === 0 && this.doorOpen > 0) this.onSound?.('door');
      const e = this.doorOpen * this.doorOpen * (3 - 2 * this.doorOpen);
      this.pivot.rotation.y = e * Math.PI * 0.5;
      // Depth resets: the doorway while the camera is outside, the stair well while above it.
      const [cu, cv] = toFrame(s, camera.position.x, camera.position.z);
      const outside = cv < -0.01;
      const camClear = outside && this.doorOpen > 0.01 && this.game.camera_clear(camera.position.x, camera.position.y, camera.position.z, s.x + s.nx * 0.1, s.y + 1.2, s.z + s.nz * 0.1) > 0.97;
      this.maskDoor.visible = camClear;
      this.maskStair.visible = !outside && cv < V_ROOM && Math.abs(cu) < PASS_HW + 0.3 && camera.position.y > s.y + 0.05;
      this.mask.visible = this.maskDoor.visible || this.maskStair.visible;
      if (this.people) this.people.renderOrder = this.mask.visible ? 10 : 0;
      // The basement is drawn only while it can be seen: the door open or the player down there.
      this.room.visible = this.doorOpen > 0 || this.here;
      // Daylight in at the door: by the hour, only while it is open.
      LIGHTS.bmLC.value[5].setRGB(0.85, 0.88, 0.95).multiplyScalar(e * (0.25 + 2.6 * day));
    } else if (this.people) this.people.renderOrder = 0;
    // Locked doors: E knocks; walking into one rattles it.
    this.near = null;
    if (this.inRoom && Math.hypot(...[pv - (V_ROOM + HW + SHOP.x), pu - SHOP.z]) < 1.5) this.near = 'shop';
    if (!under) {
      let pushing = false;
      for (const d of this.dongs)
        for (let i = 0; i < d.sites.length; i++) {
          if (i === d.real) continue;
          const q = d.sites[i];
          if (Math.abs(q.x - px) > 3 || Math.abs(q.z - pz) > 3) continue;
          const [u, v] = toFrame(q, px, pz);
          if (v > -1.5 && v < 0.2 && Math.abs(u) < 0.9) {
            this.near = 'knock';
            if (v > -0.75) pushing = true;
          }
        }
      this.lockT = pushing ? this.lockT + dt : 0;
      if (this.lockT > 0.45 && now - this.lockSaid > 4000) {
        this.lockSaid = now;
        this.onSound?.('rattle');
        this.onToast?.('잠겨 있습니다 · 손잡이가 꿈쩍도 하지 않습니다');
      }
    }
    const help = this.near === 'knock' ? '<kbd>E</kbd> 철문 두드리기' : this.near === 'shop' ? '<kbd>E</kbd> 물건 보기' : '';
    if (help !== this.helpText) {
      this.helpText = help;
      this.help.innerHTML = help;
      this.help.classList.toggle('on', !!help);
    }
    if (this.frame.visible) this.animate(dt, now);
  }

  private animate(dt: number, now: number) {
    // The bad tube flickers in its own glass; the light it throws dips only a little (a room
    // flashing dark and bright many times a second read as the floor glittering).
    const lc = LIGHTS.bmLC.value;
    for (const t of this.tubes) {
      let k = 1;
      if (t.flick) {
        t.t -= dt;
        if (t.t <= 0) {
          const r = Math.random();
          t.on = t.on > 0.5 && r < 0.35 ? 0 : 1;
          t.t = t.on ? 1.2 + Math.random() * 4 : 0.05 + Math.random() * 0.12;
        }
        k = t.on;
      }
      (t.mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.2 * (0.08 + 0.92 * k);
      lc[t.li].setRGB(0.78, 0.83, 0.64).multiplyScalar(t.base * (0.8 + 0.2 * k));
    }
    // The bulb sways a touch on its cord.
    lc[4].setRGB(1.0, 0.61, 0.33).multiplyScalar(12 * (0.95 + 0.05 * Math.sin(now * 0.0021) * Math.sin(now * 0.0057)));
    // Dead channel on the television.
    this.tv.t -= dt;
    if (this.tv.t <= 0) {
      this.tv.t = 0.08;
      const g = this.tv.g, img = g.createImageData(64, 48);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 200;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      this.tv.tex.needsUpdate = true;
    }
  }

  /** World position of a point in the basement's frame (room x, z; y up from its floor). */
  roomPoint(x: number, z: number, y = 0): [number, number, number] | null {
    const s = this.at;
    if (!s) return null;
    const [wx, wz] = toWorld(s, ...roomToFrame(x, z));
    return [wx, s.y - DEPTH + y, wz];
  }
  /** World position at `v` along the stair (door frame u = 0), on its floor. */
  stairPoint(v: number, u = 0): [number, number, number] | null {
    const s = this.at;
    if (!s) return null;
    const [wx, wz] = toWorld(s, u, v);
    return [wx, s.y + floorAt(v), wz];
  }
  /** The basement's heading into the room (yaw of +x in the room frame). */
  get roomYaw() {
    const s = this.at;
    return s ? Math.atan2(-s.nx, -s.nz) : 0;
  }
  /** Debug: compile the basement's programs ahead (after the first frame). */
  get group() {
    return this.frame;
  }
}
