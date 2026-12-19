// The outside of the one subway car the player can look into and walk into (sim/metro.ts): the
// same stainless body as the stations' trains (render/subwaytrain.ts, its painted side, roof and
// underframe textures), but with the windows and the door openings cut out of the side, so the
// car's real inside (render/traininterior.ts) is seen through them from the platform. The
// station's train leaves this car's own body out while it is shown (Trains.hide).
//
// Car frame as traininterior.ts: x across (+ left), floor at y = 0, z along the car. The body
// stops just above the floor line: below it the inside car's own skirt stands (no two faces
// in one place), and it is under the platform edge anyway.
import * as THREE from 'three';
import { BODY_H, BODY_L, BODY_W, roofTex, sideTex, underTex } from './subwaytrain';

/** As subwaytrain.ts lays the side out: door opening width and height, body floor below the car floor. */
const DOOR_W = 1.3, DOOR_H = 1.85, SILL = 0.3;
/** Bottom of this body above the car floor (the inside car's skirt covers below). */
const BOTTOM = 0.06;

let shared: { roof: THREE.Material; under: THREE.Material; gang: THREE.Material } | null = null;
const sides = new Map<string, THREE.Material>();

/** The side texture of subwaytrain.ts with its windows and doorways made transparent. */
function cutSide(band: string) {
  const t = sideTex(false, band);
  const c = t.image as HTMLCanvasElement;
  const g = c.getContext('2d')!;
  const W = c.width, H = c.height, px = W / BODY_L, py = H / BODY_H;
  // (the same layout as sideTex)
  const doorX = [-7.5, -2.5, 2.5, 7.5].map((d) => (d + BODY_L / 2) * px);
  const top = (BODY_H - SILL - 0.03 - DOOR_H) * py;
  const wy = top + 6, wh = 0.95 * py;
  const bays: [number, number][] = [[0.35 * px, doorX[0] - (DOOR_W / 2 + 0.3) * px]];
  for (let i = 0; i < 3; i++) bays.push([doorX[i] + (DOOR_W / 2 + 0.3) * px, doorX[i + 1] - (DOOR_W / 2 + 0.3) * px]);
  bays.push([doorX[3] + (DOOR_W / 2 + 0.3) * px, W - 0.35 * px]);
  for (const [a, b] of bays) {
    const n = b - a > 3 * px ? 2 : 1;
    const ww = (b - a - (n - 1) * 6) / n;
    for (let k = 0; k < n; k++) g.clearRect(a + k * (ww + 6), wy, ww, wh);
  }
  for (const dx of doorX) g.clearRect(dx - (DOOR_W / 2) * px, top, DOOR_W * px, DOOR_H * py + 2);
  t.needsUpdate = true;
  return t;
}

/** The body of one car in a line's livery (built the first time a car is shown; one per livery). */
export function carShell(band: string): THREE.Mesh {
  if (!shared) {
    shared = {
      roof: new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.7 }),
      under: new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.8 }),
      gang: new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.9, color: 0x777777 }),
    };
  }
  let side = sides.get(band);
  if (!side) {
    side = new THREE.MeshStandardMaterial({ map: cutSide(band), alphaTest: 0.5, roughness: 0.32, metalness: 0.55 });
    sides.set(band, side);
  }
  const h = BODY_H - SILL - BOTTOM;
  const g = new THREE.BoxGeometry(BODY_W, h, BODY_L);
  // The side faces show only the part of the painted side above BOTTOM.
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const keep = h / BODY_H;
  for (let i = 0; i < 8; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * keep);
  g.translate(0, BOTTOM + h / 2, 0);
  // No end faces: the cars' bellows close the gap between them (render/traininterior.ts), and
  // the passage to the next car is seen through its through-door.
  g.groups = g.groups.slice(0, 4);
  const m = new THREE.Mesh(g, [side, side, shared.roof, shared.under, shared.gang, shared.gang]);
  m.name = 'car shell';
  m.frustumCulled = false;
  return m;
}
