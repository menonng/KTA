// The front doors of 근정전 stand open (photographs 22 and 23): leaves papered white folded back
// against the posts, the dim hall behind them with its red posts and the throne under its canopy.
// Laid before the model's closed leaves (tools/asset-pipeline/blender/landmarks.py `geunjeongjeon`:
// bays, floor and door heights are taken from there); the picture of the hall is drawn, not modelled.
import { grain, rand, type Kit, type V3 } from './placekit';
import type { Place } from './photoplaces';
import { terrainT } from './terrain';

const AT = { x: 4544.9, z: -2349.8, yaw: -0.0394 };
const BAYS = [-15.05, -9.6, -3.35, 3.35, 9.6, 15.05];
const FRONT = 10.55, Y0 = 3.32, Y1 = 6.05;

function* doors(K: Kit): Generator<void> {
  const ux = Math.cos(AT.yaw), uz = -Math.sin(AT.yaw);
  // (the model stands at the height of the court before its steps: the same four corners)
  const T = (x: number, z: number) => terrainT(AT.x + x * ux - z * uz, AT.z + x * uz + z * ux);
  const pad = (T(-5, 41) + T(5, 41) + T(5, 39.3) + T(-5, 39.3)) / 4;
  K.frame(AT.x, AT.z, ux, uz, pad);
  for (let i = 0; i < 5; i++) {
    const a = BAYS[i] + 0.36, b = BAYS[i + 1] - 0.36, w = b - a, z = FRONT + 0.1, lw = w > 5 ? 0.78 : 0.68;
    // the hall behind, one picture across all five bays
    const u = (x: number) => (x + 15.05) / 30.1;
    K.quad('thall', [a, Y0, z], [b, Y0, z], [b, Y1, z], [a, Y1, z], [[u(a), 0], [u(b), 0], [u(b), 1], [u(a), 1]]);
    // lintel and sill of the opening
    K.box('tred', a, b, Y1 - 0.04, Y1 + 0.1, z - 0.06, z + 0.16, 1, 1, '');
    K.box('tred', a, b, Y0 - 0.12, Y0 + 0.02, z - 0.06, z + 0.16, 1);
    // two leaves each side, folded: the outer flat on the post, the inner standing a little out
    for (const s of [-1, 1]) {
      const x = s < 0 ? a : b, d = -s;
      for (const [x0, x1, z0, z1] of [[x, x + d * lw, z + 0.05, z + 0.12], [x + d * lw, x + d * lw * 1.45, z + 0.12, z + 0.62]] as const) {
        const [l, r, zl, zr] = x0 < x1 ? [x0, x1, z0, z1] : [x1, x0, z1, z0], p = (q: number, y: number, e = 0): V3 => [q ? r : l, y, (q ? zr : zl) + e];
        K.quad('tleaf', p(0, Y0), p(1, Y0), p(1, Y1 - 0.06), p(0, Y1 - 0.06));
        K.quad('tback', p(1, Y0, -0.05), p(0, Y0, -0.05), p(0, Y1 - 0.06, -0.05), p(1, Y1 - 0.06, -0.05));
        // its edge
        K.quad('tred', [x1, Y0, z1 - 0.05], [x1, Y0, z1], [x1, Y1 - 0.06, z1], [x1, Y1 - 0.06, z1 - 0.05]);
        K.quad('tred', [x1, Y0, z1], [x1, Y0, z1 - 0.05], [x1, Y1 - 0.06, z1 - 0.05], [x1, Y1 - 0.06, z1]);
      }
    }
    yield;
  }
}

export const PLACES: Place[] = [
  {
    id: 'throne', x: AT.x, z: AT.z + 12, show: 260,
    *build(K, M) {
      M.add({
        // seen from the court: black, the posts just showing, the canopy and the screen in the middle bay
        thall: [2048, 192, (g, w, h) => {
          const f = g.createLinearGradient(0, 0, 0, h);
          f.addColorStop(0, '#060606');
          f.addColorStop(0.75, '#0d0b0a');
          f.addColorStop(1, '#2c2720');
          g.fillStyle = f;
          g.fillRect(0, 0, w, h);
          for (const x of [0.12, 0.27, 0.4, 0.6, 0.73, 0.88]) {
            const q = g.createLinearGradient(x * w - 13, 0, x * w + 13, 0);
            q.addColorStop(0, '#120807');
            q.addColorStop(0.5, '#3b1713');
            q.addColorStop(1, '#120807');
            g.fillStyle = q;
            g.fillRect(x * w - 13, 0, 26, h * 0.93);
          }
          // the platform, the red seat, the screen of sun and moon, the canopy's fringe
          const c = w / 2;
          g.fillStyle = '#33150f';
          g.fillRect(c - 118, h * 0.66, 236, h * 0.24);
          g.fillStyle = '#4a3a1e';
          for (let i = 0; i < 14; i++) g.fillRect(c - 114 + i * 17, h * 0.7, 8, h * 0.14);
          g.fillStyle = '#16282e';
          g.fillRect(c - 62, h * 0.2, 124, h * 0.44);
          g.fillStyle = '#2a4634';
          for (const [x, y] of [[-40, 0.44], [-14, 0.36], [16, 0.4], [44, 0.46]]) (g.beginPath(), g.moveTo(c + x - 26, h * 0.64), g.lineTo(c + x, h * y), g.lineTo(c + x + 26, h * 0.64), g.fill());
          g.fillStyle = '#7c2f24';
          g.fillRect(c - 19, h * 0.4, 38, h * 0.27);
          g.fillStyle = '#6d5526';
          g.fillRect(c - 100, 0, 200, h * 0.07);
          for (let i = 0; i < 16; i++) g.fillRect(c - 100 + i * 12.6, h * 0.07, 6, h * 0.08);
        }],
        // the papered side of a leaf
        tleaf: [128, 448, (g, w, h) => {
          g.fillStyle = '#dcdad2';
          g.fillRect(0, 0, w, h);
          grain(g, w, h, 3000, 0.1, rand(121), 8);
          g.fillStyle = 'rgba(120,112,92,0.16)';
          for (let i = 1; i < 6; i++) g.fillRect((i * w) / 6, h * 0.05, 2, h * 0.7);
          g.fillRect(0, h * 0.76, w, 3);
          g.fillStyle = '#5b231b';
          g.fillRect(0, 0, w, 7);
          g.fillRect(0, h - 9, w, 9);
          g.fillRect(0, 0, 6, h);
          g.fillRect(w - 6, 0, 6, h);
        }],
        tback: [64, 224, (g, w, h) => {
          g.fillStyle = '#3f4c38';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#b3ac90';
          for (let j = 0; j < 14; j++) for (let i = 0; i < 4; i++) g.fillRect(6 + i * 14, 8 + j * 11, 9, 7);
        }],
        tred: [32, 32, (g, w, h) => ((g.fillStyle = '#5b231b'), g.fillRect(0, 0, w, h))],
      }, {
        thall: { pict: 'thall', rough: 0.95, env: 0.1, bias: -2 },
        tleaf: { pict: 'tleaf', lit: 0.5 },
        tback: { pict: 'tback' },
        tred: { pict: 'tred', rough: 0.75 },
      });
      yield* doors(K);
    },
  },
];
