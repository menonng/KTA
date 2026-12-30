// The great curved screen on the media building at the head of 세종대로 (photograph 33): it wraps
// the south wall and the rounded west corner of the map's building, some 48 m tall. Its size is an
// estimate; the pictures are drawn for the game (a persimmon branch, mountains in mist, waves).
import { rand, type Kit } from './placekit';
import type { Place } from './photoplaces';
import { terrainT } from './terrain';

type P2 = [number, number];
/** The wall it hangs on, from the east end of the screen round to the north-west (the map's outline). */
const WALL: P2[] = [[4644, -1345.4], [4637.3, -1346.2], [4613.8, -1349.1], [4611.3, -1348.7], [4609, -1348.8], [4606.3, -1350.2], [4603.9, -1352.6], [4603.1, -1356.3], [4603.2, -1357.8]];
const Y0 = 13, Y1 = 61;

function* screen(K: Kit): Generator<void> {
  const [cx, cz] = [4625, -1357], pad = terrainT(4623, -1353);
  // pushed off the wall, a rounded corner instead of the map's chords
  const off = (d: number): P2[] => WALL.map((p, i) => {
    const a = WALL[Math.max(0, i - 1)], b = WALL[Math.min(WALL.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = (p[0] - cx) * n[0] + (p[1] - cz) * n[1] < 0 ? -1 : 1;
    return [p[0] + n[0] * d * s - cx, p[1] + n[1] * d * s - cz];
  });
  const o = off(0.9), bk = off(0.1);
  const len = [0];
  for (let i = 1; i < o.length; i++) len.push(len[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  const L = len[len.length - 1];
  K.frame(cx, cz, 1, 0, pad);
  for (let i = 0; i + 1 < o.length; i++) {
    const a = o[i + 1], b = o[i], u0 = 1 - len[i + 1] / L, u1 = 1 - len[i] / L, A = bk[i + 1], B = bk[i];
    // (a third of the picture shows at a time: photoplaces turns it over)
    K.quad('screen', [a[0], Y0, a[1]], [b[0], Y0, b[1]], [b[0], Y1, b[1]], [a[0], Y1, a[1]], [[u0, 0.0], [u1, 0.0], [u1, 1 / 3], [u0, 1 / 3]]);
    for (const [y, f] of [[Y0, 1], [Y1, 0]]) {
      // the frame's edge, above and below
      const q = [[a[0], y - 0.4, a[1]], [b[0], y - 0.4, b[1]], [b[0], y + 0.4, b[1]], [a[0], y + 0.4, a[1]]] as [number, number, number][];
      K.quad('black', q[0], q[1], q[2], q[3]);
      if (f) K.quad('black', [A[0], y, A[1]], [B[0], y, B[1]], [b[0], y, b[1]], [a[0], y, a[1]]);
      else K.quad('black', [a[0], y, a[1]], [b[0], y, b[1]], [B[0], y, B[1]], [A[0], y, A[1]]);
    }
  }
  for (const [p, q] of [[o[0], bk[0]], [bk[bk.length - 1], o[o.length - 1]]]) K.quad('black', [p[0], Y0, p[1]], [q[0], Y0, q[1]], [q[0], Y1, q[1]], [p[0], Y1, p[1]]);
  yield;
}

export const PLACES: Place[] = [
  {
    id: 'screen', x: 4622, z: -1352, show: 900,
    *build(K, M) {
      M.add({
        screen: [1024, 2304, (g, w, h) => {
          const r = rand(131), H = h / 3;
          const part = (i: number, f: () => void) => (g.save(), g.translate(0, i * H), g.beginPath(), g.rect(0, 0, w, H), g.clip(), f(), g.restore());
          // persimmons on a bare branch against warm dusk
          part(0, () => {
            const f = g.createLinearGradient(0, 0, 0, H);
            f.addColorStop(0, '#7a2338');
            f.addColorStop(1, '#c4603c');
            g.fillStyle = f;
            g.fillRect(0, 0, w, H);
            g.strokeStyle = '#2b1719';
            g.lineCap = 'round';
            const limb = (x: number, y: number, a: number, l: number, q: number) => {
              const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l;
              g.lineWidth = q;
              g.beginPath();
              g.moveTo(x, y);
              g.quadraticCurveTo((x + x1) / 2, (y + y1) / 2 - l * 0.12, x1, y1);
              g.stroke();
              if (q > 4) for (let i = 0; i < 2; i++) limb(x1, y1, a + (i ? 0.5 : -0.45) + (r() - 0.5) * 0.4, l * (0.62 + r() * 0.2), q * 0.6);
            };
            limb(w * 1.02, H * 0.2, 2.9, 300, 26);
            for (let i = 0; i < 9; i++) {
              const x = w * (0.2 + 0.68 * r()), y = H * (0.34 + 0.4 * r()), q = 34 + r() * 20, e = g.createRadialGradient(x - q * 0.3, y - q * 0.3, 2, x, y, q);
              g.lineWidth = 4;
              g.beginPath();
              g.moveTo(x, y - q);
              g.lineTo(x + 8, y - q - 60);
              g.stroke();
              e.addColorStop(0, '#f6b45e');
              e.addColorStop(1, '#b8481d');
              g.fillStyle = e;
              g.beginPath();
              g.ellipse(x, y, q, q * 0.88, 0, 0, 7);
              g.fill();
              g.fillStyle = '#4c4a2a';
              for (let k = 0; k < 4; k++) (g.beginPath(), g.ellipse(x + Math.cos(k * 1.57 + 0.6) * 12, y - q * 0.72 + Math.sin(k * 1.57 + 0.6) * 5, 13, 6, k * 1.57 + 0.6, 0, 7), g.fill());
            }
          });
          // hills one behind another in mist, a pale moon
          part(1, () => {
            const f = g.createLinearGradient(0, 0, 0, H);
            f.addColorStop(0, '#1f3142');
            f.addColorStop(1, '#b9b39e');
            g.fillStyle = f;
            g.fillRect(0, 0, w, H);
            g.fillStyle = '#efe6cc';
            g.beginPath();
            g.arc(w * 0.7, H * 0.24, 58, 0, 7);
            g.fill();
            for (let j = 0; j < 5; j++) {
              const y0 = H * (0.42 + j * 0.12), k = j / 4, e = g.createLinearGradient(0, y0 - 80, 0, y0 + 180);
              e.addColorStop(0, `rgb(${92 - 60 * k},${112 - 62 * k},${116 - 58 * k})`);
              e.addColorStop(1, `rgb(${170 - 60 * k},${174 - 62 * k},${160 - 58 * k})`);
              g.fillStyle = e;
              g.beginPath();
              g.moveTo(0, H);
              for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 - 70 * Math.abs(Math.sin(x * 0.0042 + j * 1.9)) - 24 * Math.sin(x * 0.017 + j * 4) - r() * 5);
              g.lineTo(w, H);
              g.fill();
            }
          });
          // the season's greeting over rolling water
          part(2, () => {
            g.fillStyle = '#173a3c';
            g.fillRect(0, 0, w, H);
            for (let j = 0; j < 12; j++) for (let i = -1; i < 9; i++) for (let q = 4; q > 0; q--) {
              g.fillStyle = q & 1 ? '#23585a' : '#d9d2bb';
              g.beginPath();
              g.arc((i + (j & 1 ? 0.5 : 0)) * 128 + 32, H * 0.46 + j * 40, q * 17, 0, 7);
              g.fill();
            }
            g.fillStyle = '#efe8d2';
            g.textAlign = 'center';
            g.font = '800 132px "Nanum Myeongjo", "Noto Serif KR", serif';
            g.fillText('오늘도, 서울', w / 2, H * 0.28);
          });
        }],
      }, { screen: { pict: 'screen', color: 0x3a3a3a, rough: 0.35, env: 0.5, lit: 1.6 } });
      yield* screen(K);
    },
  },
];
