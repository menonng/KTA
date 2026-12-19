// Inside a subway car: the room the player rides in. One 19.5 m car of a Seoul Metro train as the
// photographs of the 2010s stock show it: longitudinal benches of seven between the doors and of
// three (priority seats) at the ends, one seat of each bench end for expectant mothers, stainless
// stanchions and glass draught screens at the bench ends, a grab rail with hanging straps and a
// luggage rack over each bench, two continuous light lines in the ceiling, the LED strip over
// every door, advert cards and the line's strip map in the sloping cove over the windows (tilted
// down to the aisle), framed posters flat on the door-pocket panels and the end walls, a few cards
// hanging across the car from the ceiling's centre line, a gangway door at each end.
//
// The car stands still in a room off the map (like the black market's basement); what moves is
// outside the windows. On a ride the real tunnel on the line's map coordinates is placed around
// the car (render/ridetunnel.ts, setWorldTunnel); the car's own sliding wall segments are the
// fallback when that is off. At a station the platform (screen
// doors with the station's name, floor, columns, waiting people) braking in from ahead and
// pulling away behind. Car frame: +z is the way the train runs, x < 0 is the right-hand side,
// floor at y = 0.
import * as THREE from 'three';
import { TRAIN_GLASS, glassMaterial } from '../play/glass';
import { GK } from './glassfx';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTex, interior, psdTex, rng } from './subwaytrain';
import { objTex, TEX } from './objtex';
import { ADS, adAtlas } from './trainads';
import { GANG_H, GANG_HALF, GANG_HW, backTex, bellowsTex, drawPlate, endPanelTex, leafTex, plateTex, treadTex } from './gangway';

export const CAR_HW = 1.45;
export const CAR_HL = 9.6;
export const CAR_H = 2.2;
/** Door centres along the car, and the clear opening half width. */
export const DOOR_Z = [-7.5, -2.5, 2.5, 7.5];
export const DOOR_HW = 0.65;
const DOOR_H = 1.85;
/** Bench front face (|x|), seat height. */
export const SEAT_X = 1.02;
const SEAT_Y = 0.44;
/** Outer face of the car body and the screen doors outside it. */
const BODY_HW = 1.56;
export const PSD_X = 1.81;
/** Top of the cove's steep lower facet (|x|, y): the advert frames sit on it. */
const COVE_X = 1.31, COVE_Y = 2.15;
/** Door pockets: the solid wall panel each side of a door that the open leaf slides behind. */
const POCKET = 0.64;
/** One tunnel wall segment. */
const SEG = 10;
const NSEG = 18;

/** Bench spans (z0, z1) along one side and how many seats each holds. */
export const BENCHES: { z0: number; z1: number; n: number; priority: boolean }[] = [
  { z0: -9.5, z1: -8.17, n: 3, priority: true },
  { z0: -6.83, z1: -3.17, n: 7, priority: false },
  { z0: -1.83, z1: 1.83, n: 7, priority: false },
  { z0: 3.17, z1: 6.83, n: 7, priority: false },
  { z0: 8.17, z1: 9.5, n: 3, priority: true },
];

/** Every seat: side (+1 / -1), z of its middle. */
export const SEATS: { side: number; z: number; priority: boolean }[] = [];
for (const side of [-1, 1]) {
  for (const b of BENCHES) {
    const w = (b.z1 - b.z0) / b.n;
    for (let k = 0; k < b.n; k++) SEATS.push({ side, z: b.z0 + (k + 0.5) * w, priority: b.priority });
  }
}

type Parts = Map<THREE.Material, THREE.BufferGeometry[]>;

function addBox(parts: Parts, m: THREE.Material, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, uv?: [number, number]) {
  const g = new THREE.BoxGeometry(sx, sy, sz);
  if (uv) {
    const a = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * uv[0], a.getY(i) * uv[1]);
  }
  g.translate(cx, cy, cz);
  const l = parts.get(m) ?? [];
  l.push(g.toNonIndexed());
  parts.set(m, l);
}

function addCyl(parts: Parts, m: THREE.Material, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number) {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 10, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const l = parts.get(m) ?? [];
  l.push(g.toNonIndexed());
  parts.set(m, l);
}

function addPlane(parts: Parts, m: THREE.Material, p: number[][], uv: number[][]) {
  const g = new THREE.BufferGeometry();
  const P = [p[0], p[1], p[2], p[0], p[2], p[3]].flat();
  const U = [uv[0], uv[1], uv[2], uv[0], uv[2], uv[3]].flat();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeVertexNormals();
  const l = parts.get(m) ?? [];
  l.push(g);
  parts.set(m, l);
}

function flush(parts: Parts, into: THREE.Object3D) {
  for (const [m, list] of parts) {
    const g = mergeGeometries(list, false);
    if (!g) continue;
    const mesh = new THREE.Mesh(g, m);
    mesh.frustumCulled = false;
    into.add(mesh);
  }
  parts.clear();
}

// ------------------------------------------------------------------ textures

/** Grey-blue rubber floor with fine speckle, laid in 1.2 m sheets. */
function floorTex() {
  const t = canvasTex(512, 512, (g) => {
    g.fillStyle = '#7d848a';
    g.fillRect(0, 0, 512, 512);
    const r = rng(41);
    for (let i = 0; i < 9000; i++) {
      const v = Math.floor(90 + r() * 90);
      g.fillStyle = `rgba(${v},${v + 4},${v + 8},${0.25 + r() * 0.4})`;
      g.fillRect(r() * 512, r() * 512, 1 + r() * 1.5, 1 + r() * 1.5);
    }
    // scuffs in the aisle
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(40,42,44,${0.04 + r() * 0.06})`;
      g.beginPath();
      g.ellipse(r() * 512, r() * 512, 10 + r() * 40, 4 + r() * 12, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = 'rgba(30,32,34,0.55)';
    g.fillRect(0, 0, 512, 2);
  }, true);
  return t;
}

/** Cream FRP lining panel: faint seams, a gloss gradient, the odd screw head. */
function panelTex() {
  return canvasTex(256, 256, (g) => {
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#ece9df');
    grd.addColorStop(1, '#ddd9cc');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = 'rgba(120,115,100,0.35)';
    g.fillRect(0, 0, 2, 256);
    g.fillRect(0, 0, 256, 1);
    g.fillStyle = 'rgba(90,90,90,0.5)';
    for (const [x, y] of [[10, 10], [246, 10], [10, 246], [246, 246]]) g.fillRect(x, y, 3, 3);
    const r = rng(7);
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(80,75,60,${r() * 0.05})`;
      g.fillRect(r() * 256, r() * 256, 20 + r() * 60, 2 + r() * 6);
    }
  }, true);
}

/** One seat of moquette: woven speckle, the stitched outline of the cushion. */
function seatTex(base: string, fleck: string) {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 128, 128);
    const r = rng(base.length * 31 + fleck.length);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = r() < 0.5 ? fleck : 'rgba(0,0,0,0.25)';
      g.globalAlpha = 0.2 + r() * 0.3;
      g.fillRect(r() * 128, r() * 128, 1, 1);
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 3;
    g.strokeRect(4, 4, 120, 120);
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.lineWidth = 1;
    g.strokeRect(9, 9, 110, 110);
  }, true);
}

/** Tunnel wall, 10 m of it: cast concrete rings, cable trays, one wall light, refuge niche marks. */
function tunnelTex(emissive: boolean) {
  return canvasTex(1024, 512, (g) => {
    if (emissive) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 1024, 512);
      const grd = g.createRadialGradient(512, 120, 2, 512, 120, 60);
      grd.addColorStop(0, 'rgba(255,240,210,1)');
      grd.addColorStop(0.3, 'rgba(255,225,180,0.35)');
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(400, 40, 224, 160);
      g.fillStyle = '#fff4dc';
      g.fillRect(492, 112, 40, 14);
      return;
    }
    g.fillStyle = '#4a4946';
    g.fillRect(0, 0, 1024, 512);
    const r = rng(19);
    for (let i = 0; i < 6000; i++) {
      const v = Math.floor(50 + r() * 50);
      g.fillStyle = `rgba(${v},${v},${v - 4},0.35)`;
      g.fillRect(r() * 1024, r() * 512, 2, 2);
    }
    // segment joints
    g.fillStyle = 'rgba(20,20,18,0.8)';
    g.fillRect(0, 0, 4, 512);
    g.fillRect(512, 0, 3, 512);
    // damp streaks
    for (let i = 0; i < 14; i++) {
      g.fillStyle = `rgba(25,24,20,${0.15 + r() * 0.2})`;
      g.fillRect(r() * 1024, 200 + r() * 100, 4 + r() * 10, 120 + r() * 200);
    }
    // cable trays: three runs of black cable on brackets
    for (const y of [170, 200, 228]) {
      g.fillStyle = '#151515';
      g.fillRect(0, y, 1024, 9);
      g.fillStyle = 'rgba(255,255,255,0.08)';
      g.fillRect(0, y, 1024, 2);
    }
    g.fillStyle = '#2b2b2a';
    for (let x = 30; x < 1024; x += 102) g.fillRect(x, 160, 6, 80);
    // the wall light's box
    g.fillStyle = '#555';
    g.fillRect(486, 106, 52, 26);
    // painted distance mark
    g.fillStyle = '#e6e2d8';
    g.fillRect(860, 300, 60, 26);
    g.fillStyle = '#222';
    g.font = 'bold 20px sans-serif';
    g.fillText('K' + Math.floor(r() * 9), 872, 320);
  }, true);
}

/** Granite platform paving seen from the train. */
function graniteTex() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#b9b7b1';
    g.fillRect(0, 0, 256, 256);
    const r = rng(77);
    for (let i = 0; i < 5000; i++) {
      const v = Math.floor(120 + r() * 110);
      g.fillStyle = `rgba(${v},${v},${v - 6},0.5)`;
      g.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    g.fillStyle = 'rgba(80,80,78,0.6)';
    g.fillRect(0, 0, 256, 2);
    g.fillRect(0, 0, 2, 256);
    g.fillRect(0, 128, 256, 1);
    g.fillRect(128, 0, 1, 256);
  }, true);
}

/** The line's strip map for the coves: its stops on a band of the line's colour. */
function stripMapTex(color: string, stops: string[], here = '') {
  // (1024 x 160: the 6:1 of the 1.5 m by 0.24 m frame it fills)
  return canvasTex(1024, 160, (g) => {
    g.fillStyle = '#f7f6f2';
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = color;
    g.fillRect(0, 0, 1024, 10);
    g.translate(0, 32);
    g.fillStyle = color;
    g.fillRect(20, 44, 984, 8);
    const n = Math.max(2, stops.length);
    stops.forEach((s, i) => {
      const x = 30 + (i * 964) / (n - 1);
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x, 48, 8, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = s === here ? '#b5121b' : '#222';
      g.font = `${s === here ? 'bold ' : ''}15px Pretendard, sans-serif`;
      g.textAlign = 'center';
      g.fillText(s, x, i % 2 ? 84 : 28);
    });
  });
}

/** Inner face of a door leaf: stainless, a tall window, the sticker over the edge. */
function leafInTex() {
  return canvasTex(128, 256, (g) => {
    const grd = g.createLinearGradient(0, 0, 128, 0);
    grd.addColorStop(0, '#9da2a6');
    grd.addColorStop(0.5, '#c7cbce');
    grd.addColorStop(1, '#9ea3a7');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#20262a';
    g.fillRect(18, 22, 92, 120);
    g.fillStyle = 'rgba(160,190,200,0.25)';
    g.fillRect(22, 26, 84, 112);
    g.fillStyle = '#e2c52c';
    g.fillRect(14, 170, 100, 18);
    g.fillStyle = '#222';
    g.font = 'bold 10px sans-serif';
    g.fillText('기대지 마세요', 28, 183);
    g.fillStyle = '#111';
    g.fillRect(0, 0, 3, 256);
  });
}

/** Gangway end: the through door with its window onto the next car. */
// ------------------------------------------------------------------ the car

export interface StationLookOutside {
  /** Name board texture (station.ts' own boards). */
  board: THREE.Texture | null;
  color: string;
  /** Side platforms (상대식): a narrow platform against the wall; else an island with columns. */
  side: boolean;
  /** Platform half length, and how many cars long its screen doors are. */
  hz: number;
  ncar: number;
}

export class TrainCar {
  readonly group = new THREE.Group();
  private leaves: THREE.Mesh[][] = [[], []];
  private ledCanvas: HTMLCanvasElement;
  readonly ledTex: THREE.CanvasTexture;
  private ledText = '';
  private ledScroll = 0;
  private segs: THREE.Mesh[][] = [[], []];
  private tunnelPhase = 0;
  /** Platform outside (built for the door side x > 0, turned about for x < 0). */
  readonly plat = new THREE.Group();
  private platInner = new THREE.Group();
  private psdLeaves: THREE.InstancedMesh;
  private boardMats: THREE.MeshStandardMaterial[] = [];
  private headerMat: THREE.MeshStandardMaterial;
  private mapMats: THREE.MeshStandardMaterial[] = [];
  private mapKey = '';
  private platForm = '';
  /** Half length of the platform outside (m). */
  platHL = 102;
  /** Door positions along the platform (platform frame). */
  private psdZ: number[] = [];
  private m = new THREE.Matrix4();
  /** Which side the platform is on (+1 / -1), and how far ahead its middle is (null: none). */
  platSide = -1;
  platOff: number | null = null;
  /** The real tunnel is drawn outside (render/ridetunnel.ts): the car's own sliding walls stay hidden. */
  private worldTunnel = false;
  private bedRoof: THREE.Mesh[] = [];
  private platAdM: THREE.MeshStandardMaterial | null = null;
  /** Per end (index 0: -z, 1: +z): the through-door leaf, how far open (0..1), the backing beyond the passage. */
  private gangLeaf: THREE.Object3D[] = [];
  readonly gangOpen = [0, 0];
  private gangBack: THREE.Mesh[] = [];
  private backMats: Record<'far' | 'cab', THREE.MeshStandardMaterial> | null = null;
  /** The advert quads on the atlas (kind, slot), in the order of the merged mesh's vertices. */
  private adSlots: { kind: 'cove' | 'poster' | 'hang'; k: number }[] = [];
  private adMesh: THREE.Mesh | null = null;
  private adSet = 0;
  private plate: THREE.CanvasTexture;
  private plateText = '';

  /**
   * lite: a car drawn beside the player's (the next one through the gangway): no tunnel walls of
   * its own, no platform outside, its windows not the breakable ones, the LED strips showing the
   * player's car's canvas (led).
   */
  readonly lite: boolean;

  constructor(opts: { lite?: boolean; led?: THREE.CanvasTexture } = {}) {
    const lite = (this.lite = !!opts.lite);
    this.group.name = lite ? 'train car (next)' : 'train car';
    const P: Parts = new Map();
    const tex = (t: THREE.Texture, rx: number, ry: number) => {
      t.repeat.set(rx, ry);
      return t;
    };
    const floorM = new THREE.MeshStandardMaterial({ map: tex(floorTex(), 2, 16), roughness: 0.85 });
    const panelM = new THREE.MeshStandardMaterial({ map: panelTex(), roughness: 0.45 });
    const ceilM = objTex(new THREE.MeshStandardMaterial({ color: 0xf2f1ec, roughness: 0.6 }), { layer: TEX.ENAMEL, scale: 0.8 });
    const lightM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(1.6, 1.6, 1.55), roughness: 0.3 });
    const steelM = objTex(new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.22, metalness: 0.9 }), { layer: TEX.HAIRLINE, scale: 2 });
    const darkM = objTex(new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.6 }), { layer: TEX.PAINT, scale: 2, amount: 0.8 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x9fb4b8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.12, depthWrite: false });
    // breakable side windows (play/glass.ts): tempered safety glass, registered in the car's frame
    // (the player's car only: the next car's are plain glass)
    if (!lite) {
      glassMaterial(glassM, TRAIN_GLASS);
      TRAIN_GLASS.clear();
    }
    const screenM = new THREE.MeshStandardMaterial({ color: 0xa9c0c4, roughness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    // Ordinary seats in deep blue moquette; priority seats in ochre; one seat in dusty rose at
    // the end of each bench for expectant mothers.
    const seatM = (base: string, fleck: string, n: number) => new THREE.MeshStandardMaterial({ map: tex(seatTex(base, fleck), n, 1), roughness: 0.95 });
    const seatBlue = seatM('#27406a', '#5f7fb0', 1), seatGold = seatM('#9a6a2a', '#d0a35a', 1), seatRose = seatM('#a0566c', '#d891a6', 1);
    const strapM = objTex(new THREE.MeshStandardMaterial({ color: 0xe7e3d6, roughness: 0.5 }), { layer: TEX.PLASTIC, scale: 3 });

    // floor, ceiling and the light lines
    addBox(P, floorM, 0, -0.02, 0, 2 * CAR_HW, 0.04, 2 * CAR_HL);
    addBox(P, ceilM, 0, CAR_H + 0.02, 0, 1.9, 0.04, 2 * CAR_HL);
    for (const sx of [-1, 1]) {
      addBox(P, lightM, sx * 0.62, CAR_H - 0.01, 0, 0.12, 0.02, 2 * CAR_HL - 0.4);
      // the cove between the wall and the flat ceiling: a steep lower facet that carries the
      // advert frames, a shallow upper one up to the ceiling (both wound to face the aisle: the
      // single plane before faced away on the x < 0 side and was culled, a hole over the windows)
      const zA = sx > 0 ? -CAR_HL : CAR_HL, zB = -zA;
      addPlane(P, panelM, [[sx * CAR_HW, 1.92, zA], [sx * CAR_HW, 1.92, zB], [sx * COVE_X, COVE_Y, zB], [sx * COVE_X, COVE_Y, zA]], [[0, 0], [8, 0], [8, 0.4], [0, 0.4]]);
      addPlane(P, panelM, [[sx * COVE_X, COVE_Y, zA], [sx * COVE_X, COVE_Y, zB], [sx * 0.95, CAR_H + 0.02, zB], [sx * 0.95, CAR_H + 0.02, zA]], [[0, 0.4], [8, 0.4], [8, 1], [0, 1]]);
    }
    // air duct grille down the middle
    addBox(P, darkM, 0, CAR_H, 0, 0.3, 0.02, 2 * CAR_HL - 0.6);

    // side walls: below the windows, between the windows, above them; door openings left clear
    const spans: [number, number][] = [];
    let z = -CAR_HL;
    for (const dz of DOOR_Z) {
      spans.push([z, dz - DOOR_HW]);
      z = dz + DOOR_HW;
    }
    spans.push([z, CAR_HL]);
    for (const sx of [-1, 1]) {
      const wx = sx * (CAR_HW + 0.03);
      for (const [a, b] of spans) {
        const len = b - a, mid = (a + b) / 2;
        addBox(P, panelM, wx, 0.43, mid, 0.06, 0.86, len, [len / 1.5, 1]);
        addBox(P, panelM, wx, 1.83, mid, 0.06, 0.18, len, [len / 1.5, 0.3]);
        // door pockets beside the doors (solid panels: the open leaves slide behind them, and
        // they carry the framed posters); the window between them
        let wa = a, wb = b;
        if (a > -CAR_HL + 0.01) {
          addBox(P, panelM, wx, 1.3, a + POCKET / 2, 0.06, 0.88, POCKET, [POCKET / 1.5, 0.6]);
          wa = a + POCKET;
        }
        if (b < CAR_HL - 0.01) {
          addBox(P, panelM, wx, 1.3, b - POCKET / 2, 0.06, 0.88, POCKET, [POCKET / 1.5, 0.6]);
          wb = b - POCKET;
        }
        const wl = wb - wa, wm = (wa + wb) / 2;
        // window pillars: at the ends of the window and in the middle of a long one
        addBox(P, panelM, wx, 1.3, wa + 0.05, 0.06, 0.88, 0.1);
        addBox(P, panelM, wx, 1.3, wb - 0.05, 0.06, 0.88, 0.1);
        if (wl > 2) addBox(P, panelM, wx, 1.3, wm, 0.06, 0.88, 0.24);
        addBox(P, glassM, sx * (CAR_HW + 0.05), 1.3, wm, 0.01, 0.9, wl);
        if (!lite) TRAIN_GLASS.add({ c: new THREE.Vector3(sx * (CAR_HW + 0.05), 1.3, wm), U: new THREE.Vector3(0, 0, 1), V: new THREE.Vector3(0, 1, 0), hw: wl / 2, hh: 0.45, kind: GK.TEMPERED, tag: 'train' });
        // the window rubber
        addBox(P, darkM, sx * (CAR_HW + 0.0), 0.87, wm, 0.04, 0.03, wl);
        addBox(P, darkM, sx * (CAR_HW + 0.0), 1.74, wm, 0.04, 0.03, wl);
      }
      // over each door: the lintel and its LED strip (filled below)
      for (const dz of DOOR_Z) {
        addBox(P, panelM, wx, (DOOR_H + 1.92) / 2, dz, 0.06, 1.92 - DOOR_H, 2 * DOOR_HW + 0.02);
        // door posts
        for (const e of [-1, 1]) addBox(P, steelM, sx * (CAR_HW - 0.01), DOOR_H / 2, dz + e * (DOOR_HW + 0.02), 0.08, DOOR_H, 0.05);
        // threshold plate
        addBox(P, steelM, sx * (CAR_HW - 0.05), 0.005, dz, 0.18, 0.012, 2 * DOOR_HW);
      }
    }
    // end walls round the through-door (render/gangway.ts), and half the passage to the next car
    const endM = new THREE.MeshStandardMaterial({ map: endPanelTex(), roughness: 0.5 });
    const bellowsM = new THREE.MeshStandardMaterial({ map: bellowsTex(), roughness: 0.92 });
    const treadM = objTex(new THREE.MeshStandardMaterial({ map: treadTex(), roughness: 0.45, metalness: 0.7 }), { layer: TEX.HAIRLINE, scale: 3, amount: 0.3 });
    for (const e of [-1, 1]) {
      const z = e * CAR_HL, H = 1.92;
      // a piece of the wall from x a..b, y c..d, facing in (u across as seen from inside)
      const piece = (m: THREE.Material, a: number, b: number, c: number, d: number, zz = z, tex = true) => {
        const u = (x: number) => (tex ? (e > 0 ? (CAR_HW - x) / (2 * CAR_HW) : (x + CAR_HW) / (2 * CAR_HW)) : (x - a) / (b - a));
        const v = (y: number) => (tex ? y / H : (y - c) / (d - c));
        const [l, r] = e > 0 ? [b, a] : [a, b];
        addPlane(P, m, [[l, c, zz], [r, c, zz], [r, d, zz], [l, d, zz]], [[u(l), v(c)], [u(r), v(c)], [u(r), v(d)], [u(l), v(d)]]);
      };
      piece(endM, -CAR_HW, -GANG_HW, 0, H);
      piece(endM, GANG_HW, CAR_HW, 0, H);
      piece(endM, -GANG_HW, GANG_HW, GANG_H, H);
      addBox(P, panelM, 0, 2.06, z, 2 * CAR_HW, 0.28, 0.04);
      // the passage: chequer plate, bellows either side and over it (inside faces), and the
      // bellows' outside, seen between the cars from the platform
      const z1 = e * (CAR_HL + GANG_HALF), zm = (z + z1) / 2, L = GANG_HALF;
      addBox(P, treadM, 0, -0.01, zm, 2 * GANG_HW + 0.1, 0.02, L + 0.02, [1, L / 0.9]);
      for (const sx of [-1, 1]) {
        const x = sx * (GANG_HW + 0.08);
        // inside face of the side bellows, facing the passage
        const [za, zb] = sx * e > 0 ? [z, z1] : [z1, z];
        addPlane(P, bellowsM, [[x, 0, za], [x, 0, zb], [x, GANG_H + 0.08, zb], [x, GANG_H + 0.08, za]], [[0, 0], [L * 2, 0], [L * 2, 2], [0, 2]]);
        // outside of the bellows: the car's profile, folded rubber
        const xo = sx * (BODY_HW - 0.22);
        const [zc, zd] = sx * e > 0 ? [z1, z] : [z, z1];
        addPlane(P, bellowsM, [[xo, -0.3, zc], [xo, -0.3, zd], [xo, 2.75, zd], [xo, 2.75, zc]], [[0, 0], [L * 2, 0], [L * 2, 3], [0, 3]]);
      }
      {
        const y = GANG_H + 0.08;
        const [xa, xb] = e > 0 ? [GANG_HW + 0.08, -(GANG_HW + 0.08)] : [-(GANG_HW + 0.08), GANG_HW + 0.08];
        addPlane(P, bellowsM, [[xa, y, z], [xb, y, z], [xb, y, z1], [xa, y, z1]], [[0, 0], [2, 0], [2, L * 2], [0, L * 2]]);
        // the roof of the bellows outside
        const yo = 2.75, xw = BODY_HW - 0.22;
        const [xc, xd] = e > 0 ? [-xw, xw] : [xw, -xw];
        addPlane(P, bellowsM, [[xc, yo, z], [xd, yo, z], [xd, yo, z1], [xc, yo, z1]], [[0, 0], [3, 0], [3, L * 2], [0, L * 2]]);
      }
    }

    // benches: cushion, front skirt, back; draught screens and stanchions at the ends;
    // the middle stanchion of each long bench; rack and grab rail above
    for (const sx of [-1, 1]) {
      for (const b of BENCHES) {
        const w = (b.z1 - b.z0) / b.n;
        for (let k = 0; k < b.n; k++) {
          const zc = b.z0 + (k + 0.5) * w;
          const rose = !b.priority && k === b.n - 1;
          const m = b.priority ? seatGold : rose ? seatRose : seatBlue;
          addBox(P, m, sx * (SEAT_X + 0.22), SEAT_Y - 0.05, zc, 0.44, 0.1, w - 0.02);
          addBox(P, m, sx * (CAR_HW - 0.05), 0.72, zc, 0.08, 0.5, w - 0.02);
        }
        addBox(P, steelM, sx * (SEAT_X + 0.2), 0.2, (b.z0 + b.z1) / 2, 0.36, 0.3, b.z1 - b.z0);
        for (const zz of [b.z0, b.z1]) {
          if (Math.abs(zz) > 9.3) continue;
          addBox(P, screenM, sx * (SEAT_X + 0.2), 1.0, zz, 0.42, 1.1, 0.012);
          addCyl(P, steelM, sx * SEAT_X, 0, zz, sx * SEAT_X, 1.92, zz, 0.02);
          addCyl(P, steelM, sx * SEAT_X, 1.55, zz, sx * (CAR_HW - 0.02), 1.55, zz, 0.018);
        }
        if (b.n === 7) {
          const zm = b.z0 + 3 * w;
          addCyl(P, steelM, sx * (SEAT_X + 0.02), SEAT_Y, zm, sx * (SEAT_X + 0.02), 1.92, zm, 0.018);
        }
        // luggage rack (rods) and the grab rail
        addBox(P, steelM, sx * (CAR_HW - 0.18), 1.76, (b.z0 + b.z1) / 2, 0.3, 0.015, b.z1 - b.z0);
        for (let rz = b.z0; rz < b.z1; rz += 0.5) addBox(P, steelM, sx * (CAR_HW - 0.18), 1.75, rz, 0.3, 0.01, 0.02);
        addCyl(P, steelM, sx * 0.98, 1.93, b.z0, sx * 0.98, 1.93, b.z1, 0.016);
      }
      // grab rail on across the vestibules
      addCyl(P, steelM, sx * 0.98, 1.93, -CAR_HL + 0.1, sx * 0.98, 1.93, CAR_HL - 0.1, 0.015);
    }
    flush(P, this.group);

    // the through-door leaves (sliding into the wall beside the opening), the backing at the end
    // of each passage (shown where no car is drawn beyond it), the car number over the door
    {
      const leafM = new THREE.MeshStandardMaterial({ map: leafTex(), alphaTest: 0.5, roughness: 0.3, metalness: 0.6 });
      const paneM = new THREE.MeshStandardMaterial({ color: 0x9fb4b8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false });
      const leafG = new THREE.BoxGeometry(2 * GANG_HW + 0.04, GANG_H, 0.03);
      const paneG = new THREE.PlaneGeometry(2 * GANG_HW - 0.2, GANG_H * 0.66);
      this.backMats = { far: new THREE.MeshStandardMaterial({ map: backTex('far'), roughness: 0.8 }), cab: new THREE.MeshStandardMaterial({ map: backTex('cab'), roughness: 0.7 }) };
      this.plate = plateTex();
      const plateM = new THREE.MeshStandardMaterial({ map: this.plate, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      for (const e of [-1, 1]) {
        const leaf = new THREE.Group();
        leaf.add(new THREE.Mesh(leafG, leafM));
        const pane = new THREE.Mesh(paneG, paneM);
        pane.position.set(0, GANG_H * 0.63 - GANG_H / 2 + 0.02, 0);
        leaf.add(pane);
        leaf.position.set(0, GANG_H / 2, e * (CAR_HL + 0.03));
        this.gangLeaf.push(leaf);
        this.group.add(leaf);
        const bg = new THREE.PlaneGeometry(2 * GANG_HW + 0.16, GANG_H + 0.08);
        bg.rotateY(e > 0 ? Math.PI : 0);
        const back = new THREE.Mesh(bg, this.backMats.far);
        back.position.set(0, (GANG_H + 0.08) / 2, e * (CAR_HL + GANG_HALF + 0.005));
        this.gangBack.push(back);
        this.group.add(back);
        const pg = new THREE.PlaneGeometry(0.34, 0.085);
        pg.rotateY(e > 0 ? Math.PI : 0);
        const pm = new THREE.Mesh(pg, plateM);
        pm.position.set(0, 2.02, e * (CAR_HL - 0.025));
        this.group.add(pm);
      }
      this.setPlate('2001');
    }

    // hanging straps over the benches and doorways
    {
      const strap = new THREE.BoxGeometry(0.028, 0.15, 0.01);
      strap.translate(0, -0.075, 0);
      const ring = new THREE.TorusGeometry(0.06, 0.012, 6, 12);
      ring.translate(0, -0.2, 0);
      const g = mergeGeometries([strap.toNonIndexed(), ring.toNonIndexed()], false)!;
      const pos: [number, number][] = [];
      for (const sx of [-1, 1]) for (let zz = -CAR_HL + 0.4; zz < CAR_HL - 0.3; zz += 0.36) pos.push([sx * 0.98, zz]);
      const im = new THREE.InstancedMesh(g, strapM, pos.length);
      pos.forEach(([x, zz], i) => {
        this.m.makeRotationY(Math.PI / 2);
        this.m.setPosition(x, 1.92, zz);
        im.setMatrixAt(i, this.m);
      });
      im.frustumCulled = false;
      this.group.add(im);
    }

    // door leaves (two per door, both sides)
    const leafM = new THREE.MeshStandardMaterial({ map: leafInTex(), roughness: 0.3, metalness: 0.6 });
    for (const [si, sx] of [[0, -1], [1, 1]] as const) {
      for (const dz of DOOR_Z) {
        for (const e of [-1, 1]) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.04, DOOR_H, DOOR_HW), leafM);
          // (behind the lining's inner face at CAR_HW: open, the leaf slides into the pocket;
          // before, leaf and lining shared one plane and flickered while the doors stood open)
          leaf.position.set(sx * (CAR_HW + 0.06), DOOR_H / 2, dz + e * DOOR_HW / 2);
          leaf.userData = { dz, e };
          this.leaves[si].push(leaf);
          this.group.add(leaf);
        }
      }
    }

    // LED strips over the doors (one canvas, every strip shows it)
    // (the next car shows the player's car's canvas: the same text on every strip of the train)
    if (opts.led) {
      this.ledTex = opts.led;
      this.ledCanvas = opts.led.image as HTMLCanvasElement;
    } else {
      this.ledCanvas = document.createElement('canvas');
      this.ledCanvas.width = 512;
      this.ledCanvas.height = 48;
      this.ledTex = new THREE.CanvasTexture(this.ledCanvas);
      this.ledTex.colorSpace = THREE.SRGBColorSpace;
    }
    const ledM = new THREE.MeshStandardMaterial({ map: this.ledTex, emissiveMap: this.ledTex, emissive: new THREE.Color(1.3, 1.3, 1.3), roughness: 0.4 });
    for (const sx of [-1, 1]) {
      for (const dz of DOOR_Z) {
        const g = new THREE.PlaneGeometry(0.96, 0.1);
        g.rotateY(sx > 0 ? -Math.PI / 2 : Math.PI / 2);
        const mesh = new THREE.Mesh(g, ledM);
        mesh.position.set(sx * (CAR_HW - 0.005), (DOOR_H + 1.92) / 2, dz);
        this.group.add(mesh);
      }
    }
    // adverts, all on one atlas (trainads.ts): cards in the frames of the cove's lower facet,
    // tilted down to the aisle with it; the line's strip map in the middle of each long bench's
    // cove; framed posters flat on the door pockets and the end walls; cards hanging across the
    // car from the ceiling's centre line
    {
      const adM = new THREE.MeshStandardMaterial({ map: adAtlas(), roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      const mapM = new THREE.MeshStandardMaterial({ roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      this.mapMats.push(mapM);
      const AP: Parts = new Map();
      type UV = [number, number, number, number];
      let slot: { kind: 'cove' | 'poster' | 'hang'; k: number } | null = null;
      const quad = (m: THREE.Material, p: number[][], uv: UV) => {
        if (m === adM && slot) this.adSlots.push(slot);
        slot = null;
        addPlane(AP, m, p, [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]);
      };
      const coveUV = (i: number) => ((slot = { kind: 'cove', k: i }), ADS.coveUV(i));
      const posterUV = (i: number) => ((slot = { kind: 'poster', k: i }), ADS.posterUV(i));
      const hangUV = (i: number) => ((slot = { kind: 'hang', k: i }), ADS.hangUV(i));
      // a card on the cove's lower facet from z0 to z1, 6 mm off it toward the aisle
      const dx = COVE_X - CAR_HW, dy = COVE_Y - 1.92, dl = Math.hypot(dx, dy);
      const nx = -dy / dl, ny = dx / dl;
      const facet = (m: THREE.Material, sx: number, z0: number, z1: number, uv: UV) => {
        const pt = (t: number, z: number) => [sx * (CAR_HW + dx * t + nx * 0.006), 1.92 + dy * t + ny * 0.006, z];
        const [za, zb] = sx > 0 ? [z0, z1] : [z1, z0];
        quad(m, [pt(0.07, za), pt(0.07, zb), pt(0.93, zb), pt(0.93, za)], uv);
      };
      // a framed poster flat on the side wall, centred at z
      const flat = (sx: number, z: number, w: number, y0: number, y1: number, uv: UV) => {
        const x = sx * (CAR_HW - 0.006), [za, zb] = sx > 0 ? [z - w / 2, z + w / 2] : [z + w / 2, z - w / 2];
        quad(adM, [[x, y0, za], [x, y0, zb], [x, y1, zb], [x, y1, za]], uv);
      };
      let k = 0;
      for (const sx of [-1, 1]) {
        for (const b of BENCHES) {
          const mid = (b.z0 + b.z1) / 2;
          if (b.n === 7) {
            facet(mapM, sx, mid - 0.75, mid + 0.75, [0, 0, 1, 1]);
            for (const e of [-1, 1]) facet(adM, sx, mid + e * 1.17 - 0.36, mid + e * 1.17 + 0.36, coveUV(k++));
          } else facet(adM, sx, mid - 0.36, mid + 0.36, coveUV(k++));
        }
        // posters on most door pockets
        DOOR_Z.forEach((dz, i) => {
          for (const e of [-1, 1]) {
            const q = i * 2 + (e > 0 ? 1 : 0) + (sx > 0 ? 8 : 0);
            if (q % 3 === 2) continue;
            flat(sx, dz + e * (DOOR_HW + 0.02 + POCKET / 2), 0.4, 1.04, 1.57, posterUV(q));
          }
        });
      }
      // end walls: a poster each side of the gangway door
      for (const e of [-1, 1]) {
        for (const x of [-1.02, 1.02]) {
          const z = e * (CAR_HL - 0.006), uv = posterUV((x > 0 ? 3 : 4) + (e > 0 ? 1 : 0));
          const [xa, xb] = e > 0 ? [x + 0.2, x - 0.2] : [x - 0.2, x + 0.2];
          quad(adM, [[xa, 1.2, z], [xb, 1.2, z], [xb, 1.73, z], [xa, 1.73, z]], uv);
        }
      }
      // hanging cards across the car over the middle of each long bench, printed both sides
      [-5, 0, 5].forEach((z, i) => {
        for (const e of [-1, 1]) {
          const uv = hangUV(i + (e > 0 ? 1 : 0));
          const [xa, xb] = e > 0 ? [-0.3, 0.3] : [0.3, -0.3];
          const zz = z + e * 0.003;
          quad(adM, [[xa, 1.9, zz], [xb, 1.9, zz], [xb, 2.16, zz], [xa, 2.16, zz]], uv);
        }
        for (const x of [-0.26, 0.26]) addBox(AP, steelM, x, 2.18, z, 0.006, 0.05, 0.006);
      });
      flush(AP, this.group);
      this.adMesh = (this.group.children.find((o) => (o as THREE.Mesh).material === adM) as THREE.Mesh) ?? null;
    }

    // tunnel wall segments, both sides, and the trackbed and roof between them
    const tunM = new THREE.MeshStandardMaterial({ map: tunnelTex(false), emissiveMap: tunnelTex(true), emissive: new THREE.Color(1.4, 1.3, 1.1), roughness: 0.9 });
    const bedM = objTex(new THREE.MeshStandardMaterial({ color: 0x1d1c1a, roughness: 1 }), { layer: TEX.CONC });
    for (const [si, sx] of [[0, -1], [1, 1]] as const) {
      for (let k = 0; k < (lite ? 0 : NSEG); k++) {
        const g = new THREE.PlaneGeometry(SEG, 5.2);
        g.rotateY(sx > 0 ? -Math.PI / 2 : Math.PI / 2);
        const mesh = new THREE.Mesh(g, tunM);
        mesh.position.set(sx * 2.35, 1.2, 0);
        this.segs[si].push(mesh);
        this.group.add(mesh);
      }
    }
    if (!lite) {
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(4.8, NSEG * SEG).rotateX(-Math.PI / 2), bedM);
      bed.position.y = -1.15;
      this.group.add(bed);
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(4.8, NSEG * SEG).rotateX(Math.PI / 2), bedM);
      roof.position.y = 3.8;
      this.group.add(roof);
      this.bedRoof = [bed, roof];
    }
    // outer skin of the car under the windows, so the dark beyond is the car's own side
    const skin = objTex(new THREE.MeshStandardMaterial({ color: 0x8e9398, roughness: 0.35, metalness: 0.6 }), { layer: TEX.HAIRLINE });
    for (const sx of [-1, 1]) {
      const g = new THREE.BoxGeometry(0.02, 1.2, 2 * CAR_HL);
      const mesh = new THREE.Mesh(g, skin);
      mesh.position.set(sx * BODY_HW, -0.55, 0);
      this.group.add(mesh);
    }

    // the platform outside (built once; its look is set per station)
    this.headerMat = objTex(new THREE.MeshStandardMaterial({ color: 0x2f9a48, roughness: 0.5 }), { layer: TEX.ENAMEL, scale: 0.8 });
    this.psdLeaves = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 2.1, 0.92), new THREE.MeshStandardMaterial({ map: psdTex(), transparent: true, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide }), 2 * 40);
    this.psdLeaves.frustumCulled = false;
    this.plat.add(this.platInner, this.psdLeaves);
    this.plat.visible = false;
    this.group.add(this.plat);
  }

  /** Dress the platform outside for a station: its name boards, line colour and form. */
  setStation(look: StationLookOutside, line: { color: string; stops: string[]; here: string }) {
    this.headerMat.color.set(look.color);
    for (const m of this.boardMats) {
      m.map = look.board;
      m.emissiveMap = look.board;
      m.needsUpdate = true;
    }
    const key = `${line.color}|${line.here}|${line.stops.join(',')}`;
    if (key !== this.mapKey) {
      this.mapKey = key;
      const t = stripMapTex(line.color, line.stops, line.here);
      for (const m of this.mapMats) {
        m.map?.dispose();
        m.map = t;
        m.needsUpdate = true;
      }
    }
    const form = `${look.side}:${look.ncar}:${look.hz.toFixed(1)}`;
    if (this.platForm === form || this.lite) return;
    this.platForm = form;
    const PLAT_HL = (this.platHL = look.hz + 1);
    this.psdZ = [];
    for (let c = 0; c < look.ncar; c++) for (const d of DOOR_Z) this.psdZ.push((c + 0.5) * 20 - look.ncar * 10 + d);
    for (const ch of [...this.platInner.children]) {
      this.platInner.remove(ch);
      (ch as THREE.Mesh).geometry?.dispose();
    }
    this.boardMats = [];
    const P: Parts = new Map();
    const glassM = new THREE.MeshStandardMaterial({ map: psdTex(), transparent: true, roughness: 0.08, metalness: 0.2, depthWrite: false, side: THREE.DoubleSide });
    const steelM = objTex(new THREE.MeshStandardMaterial({ color: 0xbfc3c6, roughness: 0.3, metalness: 0.8 }), { layer: TEX.HAIRLINE, scale: 2 });
    const slabM = objTex(new THREE.MeshStandardMaterial({ color: 0xdedcd6, roughness: 0.6 }), { layer: TEX.PAVE });
    const floorM = new THREE.MeshStandardMaterial({ map: graniteTex(), roughness: 0.35 });
    (floorM.map as THREE.Texture).repeat.set(look.side ? 4 : 8, 160);
    const wallM = objTex(new THREE.MeshStandardMaterial({ color: 0xe9e6dd, roughness: 0.5 }), { layer: TEX.ENAMEL, scale: 0.8 });
    const ceilM = objTex(new THREE.MeshStandardMaterial({ color: 0xd5d6d4, roughness: 0.7 }), { layer: TEX.ENAMEL, scale: 0.8 });
    const lineM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(1.5, 1.5, 1.45) });
    const tactM = objTex(new THREE.MeshStandardMaterial({ color: 0xd8b21c, roughness: 0.7 }), { layer: TEX.PLASTIC, scale: 3 });
    const L = 2 * PLAT_HL;
    const width = look.side ? 4.8 : 10;
    const far = PSD_X + width;
    // edge face and floor
    addBox(P, slabM, PSD_X - 0.12, -0.6, 0, 0.3, 1.2, L);
    addPlane(P, floorM, [[PSD_X - 0.25, 0, -PLAT_HL], [far, 0, -PLAT_HL], [far, 0, PLAT_HL], [PSD_X - 0.25, 0, PLAT_HL]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    addBox(P, tactM, PSD_X + 0.55, 0.006, 0, 0.3, 0.012, L);
    // screen doors: fixed glass between the door pairs, posts, the header with the line band
    for (const z0 of this.psdZ) {
      for (const e of [-1, 1]) addBox(P, glassM, PSD_X, 1.15, z0 + e * 1.67, 0.03, 2.3, 1.54);
      addBox(P, steelM, PSD_X, 1.15, z0 - 0.9, 0.08, 2.3, 0.05);
      addBox(P, steelM, PSD_X, 1.15, z0 + 0.9, 0.08, 2.3, 0.05);
    }
    addBox(P, this.headerMat, PSD_X, 2.5, 0, 0.2, 0.4, L);
    addBox(P, slabM, PSD_X, 3.1, 0, 0.2, 0.8, L);
    // ceiling with light lines, and the far side
    addPlane(P, ceilM, [[PSD_X, 3.5, PLAT_HL], [far, 3.5, PLAT_HL], [far, 3.5, -PLAT_HL], [PSD_X, 3.5, -PLAT_HL]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (let x = PSD_X + 1.2; x < far - 0.5; x += 2.4) addBox(P, lineM, x, 3.48, 0, 0.1, 0.02, L);
    if (look.side) {
      // the wall behind a side platform: tiles to the dado, adverts and boards above
      addBox(P, wallM, far + 0.1, 1.75, 0, 0.2, 3.5, L);
      const adM = (this.platAdM ??= new THREE.MeshStandardMaterial({ map: adAtlas(), roughness: 0.4 }));
      for (let z = -PLAT_HL + 8, i = 0; z < PLAT_HL; z += 14, i++) {
        const uv = ADS.hangUV(i);
        addPlane(P, adM, [[far - 0.01, 1.12, z - 0.8], [far - 0.01, 1.12, z + 0.8], [far - 0.01, 2.08, z + 0.8], [far - 0.01, 2.08, z - 0.8]], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]);
      }
    } else {
      // island: two rows of columns, benches between them, the other track's doors beyond
      for (let z = -PLAT_HL + 6; z < PLAT_HL - 4; z += 10) {
        for (const x of [PSD_X + 2.4, far - 2.4]) addBox(P, wallM, x, 1.75, z, 0.6, 3.5, 0.6);
        addBox(P, steelM, PSD_X + 5, 0.44, z + 5, 0.5, 0.05, 1.9);
      }
      addBox(P, glassM, far, 1.15, 0, 0.03, 2.3, L);
      addBox(P, this.headerMat, far, 2.5, 0, 0.2, 0.4, L);
      addBox(P, new THREE.MeshStandardMaterial({ color: 0x0b0b0c }), far + 2.5, 1.5, 0, 0.1, 4, L);
    }
    flush(P, this.platInner);
    // station name boards on the screen-door header, facing the track, every 20 m
    for (let z = -PLAT_HL + 10; z < PLAT_HL; z += 20) {
      const m = new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: new THREE.Color(0.55, 0.55, 0.55) });
      m.map = this.boardMats[0]?.map ?? null;
      this.boardMats.push(m);
      const g = new THREE.PlaneGeometry(1.6, 0.4);
      g.rotateY(-Math.PI / 2);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(PSD_X - 0.11, 2.5, z);
      this.platInner.add(mesh);
    }
    for (const m of this.boardMats) {
      m.map = look.board;
      m.emissiveMap = look.board;
      m.needsUpdate = true;
    }
  }

  /** The real tunnel stands outside (true), or the car's own sliding walls do. */
  setWorldTunnel(on: boolean) {
    this.worldTunnel = on;
    for (const m of this.bedRoof) m.visible = !on;
  }

  /** Doors on side `side` (+1 / -1) open by `open` (0..1); the screen doors outside with them. */
  setDoors(side: number, open: number) {
    for (const [si, sx] of [[0, -1], [1, 1]] as const) {
      const k = sx === side ? open : 0;
      for (const leaf of this.leaves[si]) {
        const { dz, e } = leaf.userData as { dz: number; e: number };
        leaf.position.z = dz + e * (DOOR_HW / 2 + k * (DOOR_HW - 0.04));
      }
    }
    let n = 0;
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    for (const z0 of this.psdZ) {
      for (const s of [-1, 1]) {
        v.set(PSD_X - 0.06, 1.07, z0 + s * (0.46 + open * 0.88));
        this.m.compose(v, q, sc);
        this.psdLeaves.setMatrixAt(n++, this.m);
      }
    }
    this.psdLeaves.count = n;
    this.psdLeaves.instanceMatrix.needsUpdate = true;
  }

  /** Text on the LED strips; long text scrolls. */
  setLED(text: string) {
    if (text === this.ledText) return;
    this.ledText = text;
    this.ledScroll = 0;
    this.drawLED();
  }

  private drawLED() {
    const g = this.ledCanvas.getContext('2d')!;
    g.fillStyle = '#0a0806';
    g.fillRect(0, 0, 512, 48);
    g.font = 'bold 30px Pretendard, sans-serif';
    g.fillStyle = '#ff9d3c';
    const w = g.measureText(this.ledText).width;
    const x = w > 496 ? 512 - (this.ledScroll % (w + 520)) : (512 - w) / 2;
    g.fillText(this.ledText, x, 35);
    // the dot matrix
    g.fillStyle = 'rgba(0,0,0,0.45)';
    for (let y = 0; y < 48; y += 3) g.fillRect(0, y, 512, 1);
    for (let xx = 0; xx < 512; xx += 3) g.fillRect(xx, 0, 1, 48);
    this.ledTex.needsUpdate = true;
  }

  /**
   * Outside the windows: the tunnel walls slide back by `speed` m/s; the platform (if any) has
   * its middle `platOff` m ahead of the car's middle, on side `platSide`.
   */
  update(dt: number, speed: number) {
    this.tunnelPhase = (this.tunnelPhase + speed * dt) % SEG;
    const off = this.platOff;
    const span = NSEG * SEG;
    for (const [si, sx] of [[0, -1], [1, 1]] as const) {
      this.segs[si].forEach((m, k) => {
        let z = k * SEG - this.tunnelPhase - span / 2 + SEG / 2;
        z = ((z + span / 2) % span + span) % span - span / 2;
        m.position.z = z;
        // where the platform is, its wall stands there instead
        m.visible = !this.worldTunnel && !(off !== null && sx === this.platSide && Math.abs(z - off) < this.platHL + SEG / 2);
      });
    }
    this.plat.visible = off !== null && Math.abs(off) < this.platHL + 140;
    if (off !== null) {
      this.plat.position.set(0, 0, off);
      this.plat.rotation.y = this.platSide > 0 ? 0 : Math.PI;
    }
    if (this.ledText) {
      const g = this.ledCanvas.getContext('2d')!;
      g.font = 'bold 30px Pretendard, sans-serif';
      if (g.measureText(this.ledText).width > 496) {
        this.ledScroll += dt * 90;
        this.drawLED();
      }
    }
  }

  /** The through-door at end e (-1: the -z end, +1: the +z end) open by k (0..1): its leaf slides behind the wall. */
  setGang(e: number, k: number) {
    const i = e > 0 ? 1 : 0;
    k = Math.max(0, Math.min(1, k));
    if (this.gangOpen[i] === k) return;
    this.gangOpen[i] = k;
    this.gangLeaf[i].position.x = k * (2 * GANG_HW + 0.06);
  }

  /** What is beyond end e's passage: another car drawn there ('open'), a car not drawn ('far'), the driver's cab ('cab'). */
  setEnd(e: number, kind: 'open' | 'far' | 'cab') {
    const b = this.gangBack[e > 0 ? 1 : 0];
    b.visible = kind !== 'open';
    if (kind !== 'open' && this.backMats) b.material = this.backMats[kind];
  }

  /** The car number over the through-doors. */
  setPlate(text: string) {
    if (text === this.plateText) return;
    this.plateText = text;
    drawPlate(this.plate, text);
  }

  /** Which adverts this car carries (each car of a train its own): the atlas slots shifted by set n. */
  setAds(n: number) {
    const m = this.adMesh;
    if (!m || n === this.adSet) return;
    this.adSet = n;
    const uv = m.geometry.getAttribute('uv') as THREE.BufferAttribute;
    this.adSlots.forEach((s, j) => {
      const r = s.kind === 'cove' ? ADS.coveUV((s.k + n * 5) % ADS.cove) : s.kind === 'poster' ? ADS.posterUV((s.k + n * 2) % ADS.poster) : ADS.hangUV((s.k + n * 3) % ADS.hang);
      const q = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[1]], [r[2], r[3]], [r[0], r[3]]];
      for (let v = 0; v < 6; v++) uv.setXY(j * 6 + v, q[v][0], q[v][1]);
    });
    uv.needsUpdate = true;
  }

  /** Platform frame (x across, z along, door side x > 0) to car frame. */
  platToCar(x: number, z: number): [number, number] {
    const off = this.platOff ?? 0;
    return this.platSide > 0 ? [x, off + z] : [-x, off - z];
  }

  /** Car frame to platform frame. */
  carToPlat(x: number, z: number): [number, number] {
    const off = this.platOff ?? 0;
    return this.platSide > 0 ? [x, z - off] : [-x, off - z];
  }

  /** Keep the player inside the car and off the benches (car frame). */
  clamp(x: number, z: number, r = 0.27): [number, number] {
    z = Math.max(-CAR_HL + r, Math.min(CAR_HL - r, z));
    const atDoor = DOOR_Z.some((d) => Math.abs(z - d) < DOOR_HW - 0.1);
    const lim = atDoor ? CAR_HW - 0.05 : SEAT_X - r + 0.08;
    x = Math.max(-lim, Math.min(lim, x));
    return [x, z];
  }
}
