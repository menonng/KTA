// Inside of the city bus model (models/vehicles.glb has only the outer shell, so through the
// windows one saw the far side's back faces culled away: the street straight through the bus).
// A Seoul low-floor city bus as the photographs show it: low front floor from the front door to
// just behind the middle door, a raised rear section two steps up, forward-facing seats in
// pairs (on pedestals over the wheel arches), a wheelchair bay opposite the middle door, a five-
// seat rear bench, yellow stanchions at the doors and stainless ones by the aisle seats, grab
// rails with straps under the ceiling, the driver's cab with its dashboard and card readers by
// both doors, and every inner face (walls under and between the windows, the ceiling, the rear
// wall) facing in. One texture atlas drawn on a canvas; built once with the bus model.
//
// Model frame (after the 0.93 width scale of vehicleModels.ts): +z forward, +x the driver's
// side, doors on the -x (kerb) side, ground at y = 0.
import * as THREE from 'three';

/** Floor heights: the low front section and the raised rear one (m above the road). */
export const BUS_FLOOR = 0.36, BUS_FLOOR_REAR = 0.62;
/** Where the floor steps up (z), just behind the middle door. */
export const STEP_Z = -2.5;
/** Inner face of the side walls (|x|), the window band, the ceiling. */
export const WX = 1.19, WIN0 = 1.2, WIN1 = 2.62, CEIL = 2.9;
/** The windows along each side, z from and to (the doors take their places on the -x side: citybus.ts). */
export const BUS_WINDOWS: [number, number][] = [[-5.2, -4.05], [-3.95, -2.57], [-2.47, -1.11], [-1.01, 0.33], [0.43, 1.78], [1.88, 3.23], [3.33, 4.75]];
/** Doors on the -x side: (z0, z1) of the front and middle door openings. */
export const DOORS: [number, number][] = [[3.42, 4.6], [-2.38, -1.2]];
export const FRONT = 4.95, REAR = -5.3;
/** Card readers (middle of the screen face, model frame) and the way the face looks (unit
 * normal): the boarding ones by the front door (on the fare box, on the door's rear post) and the
 * alighting ones on the middle door's two posts. */
export const BUS_READERS: { x: number; y: number; z: number; nx: number; ny: number; nz: number; w: number; h: number; door: 0 | 1 }[] = [
  { x: 0.2, y: 1.301, z: 4.1, nx: 0, ny: 1, nz: 0, w: 0.2, h: 0.16, door: 0 },
  { x: -0.3, y: 1.25, z: 3.451, nx: 0, ny: 0, nz: 1, w: 0.14, h: 0.2, door: 0 },
  { x: -0.9, y: 1.3, z: -1.231, nx: 0, ny: 0, nz: -1, w: 0.14, h: 0.2, door: 1 },
  { x: -0.9, y: 1.3, z: -2.369, nx: 0, ny: 0, nz: 1, w: 0.14, h: 0.2, door: 1 },
];

/** A passenger seat: middle (x, z), the hip height of someone sitting on it. */
export interface BusSeat { x: number; z: number; hip: number }

/** Every seat (forward facing), front to back. Riders (render/traffic.ts) sit on these. */
export const BUS_SEATS: BusSeat[] = (() => {
  const out: BusSeat[] = [];
  const pair = (side: number, z: number, hip: number) => {
    out.push({ x: side * 0.86, z, hip }, { x: side * 0.42, z, hip });
  };
  // over the front wheel arches, on pedestals
  for (const z of [2.75, 1.95]) for (const s of [1, -1]) pair(s, z, 1.18);
  // low floor ahead of the middle door; the wheelchair bay takes the driver's side behind
  for (const z of [1.15, 0.35]) for (const s of [1, -1]) pair(s, z, BUS_FLOOR + 0.5);
  pair(-1, -0.45, BUS_FLOOR + 0.5);
  // raised rear section
  for (const z of [-2.95, -3.75, -4.55]) for (const s of [1, -1]) pair(s, z, z > -3 ? 1.18 : BUS_FLOOR_REAR + 0.46);
  for (const x of [-0.88, -0.44, 0, 0.44, 0.88]) out.push({ x, z: -5.0, hip: BUS_FLOOR_REAR + 0.5 });
  return out;
})();

/** Where standing riders stand: the low floor's aisle and the wheelchair bay (x, z). */
export const BUS_STAND: [number, number][] = [[0, 0.9], [0.1, -0.2], [0.6, -1.0], [0.55, -1.8], [-0.1, -1.5], [0.05, 1.7]];

// ------------------------------------------------------------------ atlas
const CELLS = 5;
type Cell = 'floor' | 'wall' | 'ceil' | 'seat' | 'prio' | 'shell' | 'yellow' | 'steel' | 'dash' | 'reader' | 'stepedge' | 'poster' | 'driver' | 'rubber' | 'frame' | 'arch' | 'screen' | 'grip' | 'stop';
const CELL_AT: Record<Cell, number> = { floor: 0, wall: 1, ceil: 2, seat: 3, prio: 4, shell: 5, yellow: 6, steel: 7, dash: 8, reader: 9, stepedge: 10, poster: 11, driver: 12, rubber: 13, frame: 14, arch: 15, screen: 16, grip: 17, stop: 18 };

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function atlas(): THREE.CanvasTexture {
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S * CELLS;
  const g = cv.getContext('2d')!;
  const R = rng(97);
  const at = (c: Cell) => [(CELL_AT[c] % CELLS) * S, Math.floor(CELL_AT[c] / CELLS) * S] as const;
  const speckle = (x: number, y: number, n: number, lo: number, hi: number, a: number) => {
    for (let i = 0; i < n; i++) {
      const v = Math.floor(lo + R() * (hi - lo));
      g.fillStyle = `rgba(${v},${v},${v},${a})`;
      g.fillRect(x + R() * S, y + R() * S, 1 + R() * 2, 1 + R() * 2);
    }
  };
  {
    // grey-brown vinyl floor (wood-grain look on the newer buses), one 1 m tile per cell
    const [x, y] = at('floor');
    g.fillStyle = '#6f6a63';
    g.fillRect(x, y, S, S);
    for (let k = 0; k < 9; k++) {
      g.fillStyle = `rgba(${40 + R() * 30},${36 + R() * 25},${30 + R() * 20},0.18)`;
      g.fillRect(x, y + k * 29 + R() * 6, S, 2 + R() * 3);
    }
    speckle(x, y, 2600, 60, 150, 0.35);
    g.fillStyle = 'rgba(30,28,26,0.5)';
    g.fillRect(x, y, S, 2);
  }
  {
    // cream-grey FRP lining with a seam and rivets
    const [x, y] = at('wall');
    const gr = g.createLinearGradient(x, y, x, y + S);
    gr.addColorStop(0, '#dcdcd6');
    gr.addColorStop(1, '#c9c9c2');
    g.fillStyle = gr;
    g.fillRect(x, y, S, S);
    g.fillStyle = 'rgba(90,90,85,0.45)';
    g.fillRect(x, y, 2, S);
    for (let k = 0; k < 6; k++) g.fillRect(x + 8, y + 20 + k * 42, 3, 3);
    speckle(x, y, 500, 150, 220, 0.12);
  }
  {
    // white ceiling panel, a line of LED lamps down the middle of the cell
    const [x, y] = at('ceil');
    g.fillStyle = '#ecebe6';
    g.fillRect(x, y, S, S);
    g.fillStyle = '#fffdf3';
    g.fillRect(x + S * 0.42, y, S * 0.16, S);
    g.fillStyle = 'rgba(120,120,110,0.35)';
    g.fillRect(x + S * 0.41, y, 2, S);
    g.fillRect(x + S * 0.59, y, 2, S);
    g.fillRect(x, y, S, 1);
    for (let k = 0; k < 20; k++) {
      g.fillStyle = 'rgba(60,60,60,0.5)';
      g.fillRect(x + 20 + (k % 2) * 200, y + 6 + k * 12.5, 14, 2);
    }
  }
  const moquette = (c: Cell, base: string, fleck: string, n: number) => {
    const [x, y] = at(c);
    g.fillStyle = base;
    g.fillRect(x, y, S, S);
    for (let i = 0; i < n; i++) {
      g.fillStyle = R() < 0.5 ? fleck : 'rgba(0,0,0,0.3)';
      g.globalAlpha = 0.25 + R() * 0.3;
      g.fillRect(x + R() * S, y + R() * S, 2, 2);
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(0,0,0,0.4)';
    g.lineWidth = 6;
    g.strokeRect(x + 6, y + 6, S - 12, S - 12);
  };
  moquette('seat', '#1f56a8', '#6f9fe0', 5000);
  moquette('prio', '#c9772e', '#f0b46a', 5000);
  {
    // pink band of the seat for expectant mothers is drawn on the priority cell's lower half
    const [x, y] = at('prio');
    g.fillStyle = '#d97a96';
    g.fillRect(x + 12, y + S * 0.62, S - 24, S * 0.3);
    g.fillStyle = '#fff';
    g.font = 'bold 26px sans-serif';
    g.fillText('배려석', x + 84, y + S * 0.82);
  }
  {
    // grey moulded seat shell
    const [x, y] = at('shell');
    const gr = g.createLinearGradient(x, y, x + S, y);
    gr.addColorStop(0, '#5d6268');
    gr.addColorStop(0.5, '#767c83');
    gr.addColorStop(1, '#5d6268');
    g.fillStyle = gr;
    g.fillRect(x, y, S, S);
    speckle(x, y, 800, 70, 140, 0.15);
  }
  const tube = (c: Cell, a: string, b: string) => {
    const [x, y] = at(c);
    const gr = g.createLinearGradient(x, y, x + S, y);
    gr.addColorStop(0, a);
    gr.addColorStop(0.45, b);
    gr.addColorStop(1, a);
    g.fillStyle = gr;
    g.fillRect(x, y, S, S);
    speckle(x, y, 300, 40, 90, 0.12);
  };
  // (orange poles, as in the city's newer buses)
  tube('yellow', '#a8420d', '#f0772a');
  tube('steel', '#8d9298', '#e3e6e8');
  tube('grip', '#c99a10', '#ffd23c');
  {
    const [x, y] = at('stop');
    g.fillStyle = '#d8dad8'; g.fillRect(x, y, S, S); g.fillStyle = '#c8231a'; g.beginPath(); g.arc(x + 128, y + 110, 78, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 60px sans-serif'; g.textAlign = 'center'; g.fillText('STOP', x + 128, y + 130); g.fillStyle = '#22262a'; g.fillText('하차', x + 128, y + 238); g.textAlign = 'left';
  }
  {
    // the screen over the aisle: this stop, the next, the time
    const [x, y] = at('screen');
    g.fillStyle = '#0d2a4f'; g.fillRect(x, y, S, S); g.fillStyle = '#f3f6f8'; g.fillRect(x, y + 58, S, 120); g.fillStyle = '#1d8a55'; g.fillRect(x, y + 178, S, 78);
    g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.fillText('이번 정류장', x + 14, y + 40); g.fillText('다음', x + 14, y + 228); g.font = 'bold 34px sans-serif'; g.fillText('홍대입구역', x + 90, y + 229);
    g.fillStyle = '#16202b'; g.font = 'bold 52px sans-serif'; g.fillText('동교동삼거리', x + 12, y + 126, 232); g.font = '22px sans-serif'; g.fillText('Donggyo-dong', x + 14, y + 162);
  }
  {
    // dashboard: black grained plastic, a cluster of dials, the ticket-machine slot
    const [x, y] = at('dash');
    g.fillStyle = '#1d1e20';
    g.fillRect(x, y, S, S);
    speckle(x, y, 1500, 20, 60, 0.4);
    for (const [cx, r] of [[70, 34], [150, 34], [210, 18]]) {
      g.strokeStyle = '#8a8f94';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x + cx, y + 90, r, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = '#0c0d0e';
      g.fill();
      g.strokeStyle = '#e8e2c8';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + cx, y + 90);
      g.lineTo(x + cx + r * 0.7, y + 90 - r * 0.5);
      g.stroke();
    }
    g.fillStyle = '#2a3a46';
    g.fillRect(x + 30, y + 160, 190, 60);
    g.fillStyle = '#7fd4a8';
    g.font = 'bold 20px monospace';
    g.fillText('472  09:41', x + 46, y + 198);
  }
  {
    // the card reader: dark body, green screen, the card target
    const [x, y] = at('reader');
    g.fillStyle = '#26292c';
    g.fillRect(x, y, S, S);
    g.fillStyle = '#123a24';
    g.fillRect(x + 40, y + 30, 176, 90);
    g.fillStyle = '#7cf0a2';
    g.font = 'bold 30px sans-serif';
    g.fillText('카드를', x + 74, y + 68);
    g.fillText('대주세요', x + 64, y + 104);
    g.strokeStyle = '#e9c43a';
    g.lineWidth = 6;
    g.strokeRect(x + 60, y + 140, 136, 90);
    g.fillStyle = '#e9c43a';
    g.font = 'bold 22px sans-serif';
    g.fillText('티마니', x + 94, y + 194);
  }
  {
    // yellow step nosing with black anti-slip grooves
    const [x, y] = at('stepedge');
    g.fillStyle = '#e5b81e';
    g.fillRect(x, y, S, S);
    g.fillStyle = 'rgba(20,20,20,0.6)';
    for (let k = 0; k < S; k += 22) g.fillRect(x + k, y, 8, S);
  }
  {
    // notice cards in the frames over the windows (route map, invented advertisers)
    const [x, y] = at('poster');
    g.fillStyle = '#f3f1ea';
    g.fillRect(x, y, S, S);
    g.fillStyle = '#1f6f4a';
    g.fillRect(x, y, S, 40);
    g.fillStyle = '#fff';
    g.font = 'bold 22px sans-serif';
    g.fillText('472 노선 안내', x + 14, y + 28);
    g.strokeStyle = '#1f6f4a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x + 14, y + 80);
    g.lineTo(x + S - 14, y + 80);
    g.stroke();
    for (let k = 0; k < 8; k++) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(x + 20 + k * 30, y + 80, 6, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.fillStyle = '#2a2a2a';
    g.font = '15px sans-serif';
    g.fillText('하차 시 카드를 꼭 찍어 주세요', x + 14, y + 130);
    g.fillStyle = '#c23a2c';
    g.fillRect(x + 14, y + 160, S - 28, 70);
    g.fillStyle = '#fff';
    g.font = 'bold 24px sans-serif';
    g.fillText('꾸팡 로켓 배송', x + 30, y + 204);
  }
  {
    const [x, y] = at('driver');
    g.fillStyle = '#2b2d30';
    g.fillRect(x, y, S, S);
    speckle(x, y, 2500, 30, 80, 0.35);
    g.strokeStyle = 'rgba(0,0,0,0.6)';
    g.lineWidth = 5;
    g.strokeRect(x + 10, y + 10, S - 20, S - 20);
  }
  {
    const [x, y] = at('rubber');
    g.fillStyle = '#34363a';
    g.fillRect(x, y, S, S);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 0; i < S; i += 16) for (let j = 0; j < S; j += 16) g.fillRect(x + i + 4, y + j + 4, 8, 8);
  }
  {
    const [x, y] = at('frame');
    g.fillStyle = '#3c4044';
    g.fillRect(x, y, S, S);
    speckle(x, y, 600, 40, 100, 0.25);
  }
  {
    const [x, y] = at('arch');
    g.fillStyle = '#8c8f92';
    g.fillRect(x, y, S, S);
    g.fillStyle = 'rgba(40,40,40,0.25)';
    for (let k = 0; k < S; k += 12) g.fillRect(x, y + k, S, 3);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ------------------------------------------------------------------ geometry
class Geo {
  pos: number[] = [];
  nrm: number[] = [];
  uv: number[] = [];
  /** Quad a b c d (counter-clockwise from the side it faces), the whole cell stretched over it. */
  quad(a: number[], b: number[], c: number[], d: number[], cell: Cell, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((q) => q / l);
    const k = CELL_AT[cell], cx = (k % CELLS) / CELLS, cy = 1 - (Math.floor(k / CELLS) + 1) / CELLS, s = 1 / CELLS, e = 2 / (256 * CELLS);
    const U = (u: number, v: number) => [cx + e + (s - 2 * e) * u, cy + e + (s - 2 * e) * v];
    const ua = U(u0, v0), ub = U(u1, v0), uc = U(u1, v1), ud = U(u0, v1);
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.nrm.push(...n);
    this.uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud);
  }
  /** Axis-aligned box: centre, size; faces as listed (default all six). */
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, cell: Cell, faces = 'xXyYzZ') {
    const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
    if (faces.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cell);
    if (faces.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cell);
    if (faces.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], cell);
    if (faces.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cell);
    if (faces.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cell);
    if (faces.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cell);
  }
  /** Upright pole (8 sides) from y0 to y1. */
  pole(x: number, z: number, y0: number, y1: number, r: number, cell: Cell) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      const p0 = [x + Math.cos(a0) * r, z + Math.sin(a0) * r], p1 = [x + Math.cos(a1) * r, z + Math.sin(a1) * r];
      this.quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], cell, i / n, 0, (i + 1) / n, 1);
    }
  }
  /** Rail along z at (x, y) from z0 to z1 (4 sides). */
  bar(a: number[], b: number[], r: number, cell: Cell) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const x = u.cross(d).normalize().multiplyScalar(r), y = d.clone().cross(x).normalize().multiplyScalar(r), at = (p: number[], i: number, j: number) => [p[0] + x.x * i + y.x * j, p[1] + x.y * i + y.y * j, p[2] + x.z * i + y.z * j];
    for (const [i, j, m, n] of [[1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1], [-1, -1, 1, -1]]) this.quad(at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j), cell);
  }
  rail(x: number, y: number, z0: number, z1: number, r: number, cell: Cell) {
    this.box(x, y, (z0 + z1) / 2, r * 2, r * 2, z1 - z0, cell, 'xXyY');
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

const inDoor = (z: number) => DOORS.some(([a, b]) => z > a - 0.02 && z < b + 0.02);
const floorAt = (z: number) => (z < STEP_Z ? BUS_FLOOR_REAR : BUS_FLOOR);

/** Seat: cushion, back and shell; `near` adds the grab handle on the back and the pedestal sides. */
function seat(G: Geo, s: BusSeat, near: boolean) {
  const prio = s.z > 0.0 && s.z < 3.2 && s.x > 0; // the driver's-side front seats are the priority ones
  const cell: Cell = prio ? 'prio' : 'seat';
  const ch = s.hip - 0.06; // cushion top
  const base = s.hip > 1.15 ? 1.02 : floorAt(s.z); // (on the wheels' housings, or the floor)
  G.box(s.x, ch - 0.05, s.z, 0.42, 0.1, 0.44, cell, near ? 'xXYzZ' : 'Yz');
  G.box(s.x, ch + 0.33, s.z - 0.24, 0.42, 0.6, 0.06, cell, near ? 'xXYzZ' : 'Z');
  if (near) {
    // shell behind the back and under the cushion, the handle on top of the back
    G.box(s.x, ch + 0.33, s.z - 0.28, 0.42, 0.6, 0.02, 'shell', 'z');
    G.box(s.x, (base + ch - 0.1) / 2, s.z + 0.05, 0.36, ch - 0.1 - base, 0.3, 'shell', 'xXZ');
    G.box(s.x, ch + 0.66, s.z - 0.27, 0.34, 0.04, 0.04, 'steel', 'xXYzZ');
  }
}

/** The wheels' housings, z from and to. */
const ARCHES = [[-3.75, -2.45], [1.6, 3.1]];

/** The interior as one geometry (near: full detail; far: shell, floor and seat blocks). */
function interiorGeometry(near: boolean): THREE.BufferGeometry {
  const G = new Geo();
  // floor in 1 m tiles: low front, step up, raised rear; dark rubber in the door wells
  // (narrow between the housings of the wheels, which would cut through it)
  const tiles = [STEP_Z, ...ARCHES.flatMap(([a, b]) => [a, b]), FRONT];
  for (let z = REAR; z < FRONT; z += 1) tiles.push(z);
  tiles.sort((a, b) => a - b);
  for (let i = 0; i + 1 < tiles.length; i++) {
    const za = tiles[i], zb = tiles[i + 1], zm = (za + zb) / 2;
    if (zb - za < 0.001) continue;
    const y = floorAt(zm), w = ARCHES.some(([a, b]) => zm > a && zm < b) ? 0.46 : WX, u = 0.5 - w / WX / 2;
    G.quad([-w, y, zb], [w, y, zb], [w, y, za], [-w, y, za], 'floor', u, 0, 1 - u, zb - za);
  }
  for (const [a, b] of DOORS) G.box(-WX + 0.3, BUS_FLOOR + 0.004, (a + b) / 2, 0.6, 0.008, b - a, 'rubber', 'Y');
  // the step riser and its yellow nosing
  G.quad([-WX, BUS_FLOOR, STEP_Z], [WX, BUS_FLOOR, STEP_Z], [WX, BUS_FLOOR_REAR, STEP_Z], [-WX, BUS_FLOOR_REAR, STEP_Z], 'arch');
  G.box(0, BUS_FLOOR_REAR - 0.01, STEP_Z - 0.04, 2 * WX, 0.02, 0.08, 'stepedge', 'YZ');
  if (near) {
    // the intermediate step in the aisle
    G.box(0, (BUS_FLOOR + BUS_FLOOR_REAR) / 2, STEP_Z + 0.16, 0.7, 0.01, 0.3, 'stepedge', 'Y');
    G.box(0, (BUS_FLOOR * 3 + BUS_FLOOR_REAR) / 4, STEP_Z + 0.31, 0.7, (BUS_FLOOR_REAR - BUS_FLOOR) / 2, 0.01, 'arch', 'Z');
  }
  // side walls under the windows (both sides; door openings left clear on the -x side), the
  // band over the windows, and the window pillars
  for (const sx of [-1, 1]) {
    for (let z = REAR; z < FRONT - 0.01; z += 0.5) {
      const z1 = Math.min(FRONT, z + 0.5), zm = (z + z1) / 2;
      if (sx < 0 && inDoor(zm)) continue;
      const y0 = floorAt(zm) - 0.02;
      const x = sx * WX;
      const a = [x, y0, sx > 0 ? z : z1], b = [x, y0, sx > 0 ? z1 : z], c = [x, WIN0, sx > 0 ? z1 : z], d = [x, WIN0, sx > 0 ? z : z1];
      G.quad(a, b, c, d, 'wall', 0, 0, 0.5, 0.6);
      // window sill
      G.box(sx * (WX - 0.04), WIN0 + 0.01, zm, 0.08, 0.02, z1 - z, 'frame', 'Y');
    }
    // over the windows: the band up to the cove, the ad / route-map frames on it
    for (let z = REAR; z < FRONT - 0.01; z += 1) {
      const z1 = Math.min(FRONT, z + 1);
      const x = sx * WX;
      G.quad([x, WIN1, sx > 0 ? z : z1], [x, WIN1, sx > 0 ? z1 : z], [x - sx * 0.19, CEIL, sx > 0 ? z1 : z], [x - sx * 0.19, CEIL, sx > 0 ? z : z1], 'wall', 0, 0, 1, 0.4);
    }
    if (near) {
      for (const z of [-4.0, -2.52, -1.06, 0.38, 1.83, 3.28]) {
        if (sx < 0 && inDoor(z)) continue;
        G.box(sx * (WX - 0.02), (WIN0 + WIN1) / 2, z, 0.04, WIN1 - WIN0, 0.1, 'wall', sx > 0 ? 'x' : 'X');
      }
      for (const z of [-4.6, -3.3, 0.9, 2.4]) {
        const zz = sx < 0 && inDoor(z) ? z - 1 : z;
        G.quad([sx * (WX - 0.08), WIN1 + 0.04, sx > 0 ? zz - 0.36 : zz + 0.36], [sx * (WX - 0.08), WIN1 + 0.04, sx > 0 ? zz + 0.36 : zz - 0.36], [sx * (WX - 0.15), WIN1 + 0.12, sx > 0 ? zz + 0.36 : zz - 0.36], [sx * (WX - 0.15), WIN1 + 0.12, sx > 0 ? zz - 0.36 : zz + 0.36], 'poster');
      }
    }
  }
  // ceiling with its light line, the rear wall under the rear window, the cab partition
  for (let z = REAR; z < FRONT - 0.01; z += 1) {
    const z1 = Math.min(FRONT, z + 1);
    G.quad([-1.0, CEIL, z], [1.0, CEIL, z], [1.0, CEIL, z1], [-1.0, CEIL, z1], 'ceil');
  }
  G.quad([-WX, BUS_FLOOR_REAR, REAR], [WX, BUS_FLOOR_REAR, REAR], [WX, 1.55, REAR], [-WX, 1.55, REAR], 'wall');
  G.quad([-WX, 2.55, REAR], [WX, 2.55, REAR], [1.0, CEIL, REAR], [-1.0, CEIL, REAR], 'wall');
  // wheel arch housings (front: under the pedestal seats)
  for (const sx of [-1, 1]) {
    G.box(sx * 0.82, (BUS_FLOOR + 1.02) / 2, 2.35, 0.74, 1.02 - BUS_FLOOR, 1.5, 'arch', sx > 0 ? 'xYzZ' : 'XYzZ');
    G.box(sx * 0.82, (BUS_FLOOR_REAR + 1.02) / 2, -3.1, 0.74, 1.02 - BUS_FLOOR_REAR, 1.3, 'arch', sx > 0 ? 'xYzZ' : 'XYzZ');
  }
  for (const s of BUS_SEATS) seat(G, s, near);
  // driver's cab: raised platform, seat, dashboard across the front, steering wheel, the
  // partition behind the driver, the fare box and readers
  G.box(0.75, (BUS_FLOOR + 0.6) / 2, 4.3, 0.88, 0.6 - BUS_FLOOR, 1.3, 'driver', 'xYz');
  G.box(0.72, 0.66, 4.35, 0.48, 0.1, 0.5, 'driver', near ? 'xXYzZ' : 'Y');
  G.box(0.72, 1.05, 4.1, 0.48, 0.7, 0.08, 'driver', near ? 'xXYzZ' : 'z');
  G.box(0, 0.85, 4.98, 2 * WX, 1.0, 0.1, 'dash', 'z');
  G.box(0.6, 1.4, 4.85, 1.0, 0.12, 0.35, 'dash', 'xXYz');
  if (near) {
    // steering wheel: a flat ring of 10 bars, leaning back
    const cx = 0.72, cy = 1.32, cz = 4.72, r = 0.22;
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2;
      const p = (a: number, rr: number) => [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.6, cz + Math.sin(a) * rr * 0.8];
      G.quad(p(a0, r), p(a1, r), p(a1, r - 0.035), p(a0, r - 0.035), 'dash');
      G.quad(p(a1, r), p(a0, r), p(a0, r - 0.035), p(a1, r - 0.035), 'dash');
    }
    G.box(cx, cy - 0.12, cz + 0.08, 0.06, 0.3, 0.06, 'dash');
    // partition: frame and a lower panel; glass over it is left out (the dark frame reads)
    G.box(0.33, 0.95, 3.68, 0.04, 1.2, 0.04, 'frame');
    G.box(0.76, 0.75, 3.68, 0.86, 0.75, 0.03, 'frame', 'zZ');
    G.box(0.76, 1.95, 3.68, 0.86, 0.04, 0.04, 'frame');
    // fare box and card readers: by the front door (boarding) and the middle door (alighting)
    G.box(0.2, 0.9, 4.1, 0.24, 0.6, 0.24, 'frame');
    G.box(0.2, 1.25, 4.1, 0.2, 0.1, 0.16, 'reader', 'Y');
    // each on the door side of its post, the screen facing the door way
    G.box(-0.3, 1.25, 3.42, 0.14, 0.2, 0.06, 'reader', 'Z');
    for (const z of [-1.2, -2.4]) G.box(-0.9, 1.3, z, 0.14, 0.2, 0.06, 'reader', z > -2 ? 'z' : 'Z');
    // stanchions: yellow at the doors and the step, stainless by the aisle seats; rails and straps
    for (const [x, z] of [[-0.3, 3.38], [-0.3, 4.62], [-0.9, -1.15], [-0.9, -2.45], [0.32, -2.45], [-0.32, -2.45]] as [number, number][]) G.pole(x, z, floorAt(z), CEIL, 0.02, 'yellow');
    for (const s of BUS_SEATS) if (Math.abs(s.x) < 0.5 && s.x !== 0 && s.z > -4.9) {
      // a pole by every aisle seat, the stop button on it in its red box
      const x = s.x - Math.sign(s.x) * 0.2, z = s.z - 0.25;
      G.pole(x, z, s.z > 1.5 ? BUS_FLOOR : floorAt(s.z), CEIL, 0.017, 'yellow');
      G.box(x - Math.sign(s.x) * 0.03, 1.62, z, 0.03, 0.1, 0.07, 'stop');
    }
    // over the driver's shoulder: the screen with the next stops; cases of the lamps along the ceiling
    G.box(0.1, 2.68, 3.5, 0.62, 0.3, 0.05, 'screen', 'z');
    G.box(0.1, 2.68, 3.53, 0.66, 0.34, 0.03, 'frame', 'xXyYZz');
    for (const sx of [-1, 1]) {
      G.rail(sx * 0.45, 2.05, -4.9, 3.3, 0.016, 'yellow');
      for (let z = -4.6; z < 3.2; z += 0.45) {
        // a strap and its yellow three-cornered grip
        const x = sx * 0.45, y = 1.9;
        G.box(x, y + 0.075, z, 0.02, 0.15, 0.008, 'shell', 'xXzZ');
        for (const [a, b] of [[[0, 0], [-0.065, -0.11]], [[-0.065, -0.11], [0.065, -0.11]], [[0.065, -0.11], [0, 0]]]) G.bar([x, y + a[1], z + a[0]], [x, y + b[1], z + b[0]], 0.009, 'grip');
      }
    }
  }
  return G.geometry();
}

let MAT: THREE.MeshStandardMaterial | null = null;

/**
 * The bus interior as instanced parts for the near and far bus (vehicleModels.ts adds them to
 * the bus's lods). One atlas material for both.
 */
export function busInteriorParts(): { near: THREE.BufferGeometry; far: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial } {
  // (front faces only, alpha test on an opaque atlas: the same program as the route-sign decals)
  MAT ??= new THREE.MeshStandardMaterial({ map: atlas(), roughness: 0.7, metalness: 0.05, alphaTest: 0.5 });
  return { near: interiorGeometry(true), far: interiorGeometry(false), mat: MAT };
}
