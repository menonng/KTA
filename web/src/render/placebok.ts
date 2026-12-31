// The square before the old bank hall on 소공로 and the store across it, after street photographs of
// 2025-03 (looked at only): the round fountain on the traffic island (OSM way "pond", 19 m across),
// the iron railing with its zigzag along the kerb, and the great LED wall that wraps the store's
// north corner. Heights are read off the photographs against the buses and are estimates. The
// fountain's bronze figure groups are left out: works of art are not copied. The pictures on the wall
// are drawn for the game; the store's name is the parody one of docs/brand-bible.md.
import { hash, rand, type Kit, type PlaceMats, type V3 } from './placekit';
import { UPS } from './placegwh';
import type { Place } from './photoplaces';
import { padOf } from './terrain';

type P2 = [number, number];
const F = { x: 4900, z: -456.5 };

function* fountain(K: Kit): Generator<void> {
  K.frame(F.x, F.z);
  // paving round it, a low outer step, the basin's wall with its rounded coping
  K.ring('slab', 0, 0.09, 0, 9.4, 11.6, 2.4, 72);
  K.lathe('bokstone', 0, 0, [[9.5, 0], [9.5, 0.34], [9.42, 0.42], [8.5, 0.42], [8.5, 0.36]], 72, 2.4);
  K.ring('graniteD', 0, 0.37, 0, 6.3, 8.55, 2, 72);
  K.lathe('bokstone', 0, 0, [[6.4, 0.3], [6.3, 0.42], [6.3, 1.12], [6.46, 1.18], [6.46, 1.38], [6.3, 1.46], [5.75, 1.46], [5.7, 1.1]], 72, 2.4);
  yield;
  K.ring('mirror', 0, 1.24, 0, 0.6, 5.76, 3, 48);
  // eight piers under the bowl, a drum between them
  K.lathe('bokdark', 0, 0, [[2.0, 1.0], [2.0, 5.0]], 24, 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832, c = Math.cos(a), s = Math.sin(a);
    K.frame(F.x + c * 2.5, F.z + s * 2.5, -s, c);
    K.box('bokdark', -0.5, 0.5, 1.0, 5.0, -0.7, 0.7, 2);
    K.box('bokdark', -0.62, 0.62, 1.0, 1.7, -0.82, 0.82, 2);
  }
  yield;
  // the bowl: a stepped, eight-sided funnel of dark stone; over it a column of thick rings
  K.frame(F.x, F.z);
  K.lathe('bokdark', 0, 0, [[3.1, 4.75], [3.1, 5.05], [3.4, 5.1], [3.95, 5.75], [3.95, 5.9], [4.5, 6.0], [5.15, 6.75], [5.15, 7.05], [4.85, 7.1], [4.7, 6.9]], 16, 2);
  K.ring('mirror', 0, 6.94, 0, 0.5, 4.75, 3, 24);
  K.lathe('bokdark', 0, 0, [[1.9, 6.9], [1.8, 7.5], [1.35, 7.7]], 16, 2);
  for (let i = 0; i < 5; i++) {
    const y = 7.7 + i * 0.66, r = 1.42 - 0.03 * i;
    K.lathe('bokdark', 0, 0, [[r - 0.22, y], [r, y + 0.1], [r, y + 0.5], [r - 0.22, y + 0.6], [r - 0.22, y + 0.66]], 16, 2);
  }
  K.lathe('bokdark', 0, 0, [[1.1, 11.0], [1.16, 11.1], [0.9, 11.5], [0.02, 11.62]], 16, 2);
  yield;
  // water: a curtain off the bowl's rim in thirty-two threads, a ring of jets in the basin
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) / 32) * 6.2832, c = Math.cos(a), s = Math.sin(a), v = hash(i * 7.3), N = 7;
    let was: V3 = [c * 5.2, 7.02, s * 5.2];
    for (let j = 1; j <= N; j++) {
      const f = j / N, q = 5.2 + 0.5 * f, p: V3 = [c * q, 7.02 - 5.75 * f * f, s * q], w = 0.05 + 0.03 * f, u0 = v + (5.75 * ((j - 1) / N) ** 2) / 2, u1 = v + (5.75 * f * f) / 2;
      K.quad('beads', [p[0] + s * w, p[1], p[2] - c * w], [p[0] - s * w, p[1], p[2] + c * w], [was[0] - s * w, was[1], was[2] + c * w], [was[0] + s * w, was[1], was[2] - c * w], [[0, -u1], [1, -u1], [1, -u0], [0, -u0]], 1, UPS);
      was = p;
    }
    if (i % 8 === 7) yield;
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832, px = Math.cos(a) * 4.9, pz = Math.sin(a) * 4.9, h = 1.7 + 0.5 * hash(i * 2.9);
    for (const q of [0, 1.05, 2.1]) {
      const dx = Math.cos(a + q) * 0.11, dz = Math.sin(a + q) * 0.11;
      K.quad('spout', [px - dx, 1.22, pz - dz], [px + dx, 1.22, pz + dz], [px + dx, 1.22 + h, pz + dz], [px - dx, 1.22 + h, pz - dz], [[0, 0.004], [1, 0.004], [1, 0.996], [0, 0.996]], 1, UPS);
    }
  }
  yield;
}

/** The kerb's railing: posts with rounded heads, two bars and a zigzag between them. */
const RAIL: P2[] = [[4897.5, -475.6], [4904, -476.6], [4909.5, -474.4], [4914, -469.5], [4916.3, -463], [4917, -456], [4917.6, -449.5]];
function* railing(K: Kit): Generator<void> {
  for (let i = 0; i + 1 < RAIL.length; i++) {
    const [ax, az] = RAIL[i], [bx, bz] = RAIL[i + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.3)), w = L / n;
    K.frame(ax, az, (bx - ax) / L, (bz - az) / L);
    for (let q = 0; q <= n; q++) {
      const x = q * w;
      if (q < n || i === RAIL.length - 2) K.lathe('black', x, 0, [[0.085, 0], [0.085, 0.06], [0.055, 0.1], [0.055, 1.0], [0.07, 1.02], [0.07, 1.06], [0.01, 1.13]], 10);
      if (q === n) break;
      for (const y of [0.42, 0.72]) K.box('black', x + 0.05, x + w - 0.05, y, y + 0.035, -0.017, 0.017, 1, 1, '');
      const m = 10;
      for (let k = 0; k < m; k++) {
        const x0 = x + 0.05 + ((w - 0.1) * k) / m, x1 = x0 + (w - 0.1) / m, y0 = k & 1 ? 0.72 : 0.45, y1 = k & 1 ? 0.45 : 0.72;
        K.tube('black', [[x0, y0, 0], [x1, y1, 0]], 0.012, 4);
      }
    }
    yield;
  }
}

/** The store (the map's outline) and the wall its screen hangs on, from the west end round the corner. */
const STORE: P2[] = [[4885, -410], [4888, -428], [4913, -427], [4924, -425], [4926, -423], [4944, -390], [4943, -379], [4888, -383]];
const WALL: P2[] = [[4897.5, -427.6], [4913, -427], [4921, -426.2], [4923.4, -425.6], [4925, -424.6], [4926.4, -422.6], [4942.4, -392.8]];
const Y0 = 7.4, Y1 = 21.6;
function* media(K: Kit): Generator<void> {
  const cx = 4916, cz = -404, pad = padOf(STORE.flat());
  const off = (d: number): P2[] => WALL.map((p, i) => {
    const a = WALL[Math.max(0, i - 1)], b = WALL[Math.min(WALL.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: P2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], s = (p[0] - cx) * n[0] + (p[1] - cz) * n[1] < 0 ? -1 : 1;
    return [p[0] + n[0] * d * s - cx, p[1] + n[1] * d * s - cz];
  });
  const o = off(1.0), bk = off(-0.1), len = [0];
  for (let i = 1; i < o.length; i++) len.push(len[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]));
  const L = len[len.length - 1];
  K.frame(cx, cz, 1, 0, pad);
  for (let i = 0; i + 1 < o.length; i++) {
    const a = o[i + 1], b = o[i], A = bk[i + 1], B = bk[i], u0 = 1 - len[i + 1] / L, u1 = 1 - len[i] / L;
    K.quad('media', [a[0], Y0, a[1]], [b[0], Y0, b[1]], [b[0], Y1, b[1]], [a[0], Y1, a[1]], [[u0, 0], [u1, 0], [u1, 1 / 3], [u0, 1 / 3]]);
    // the cabinet's edges, its underside, the top
    for (const [y0, y1] of [[Y0 - 0.55, Y0], [Y1, Y1 + 0.4]]) K.quad('black', [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
    K.quad('black', [A[0], Y0 - 0.55, A[1]], [B[0], Y0 - 0.55, B[1]], [b[0], Y0 - 0.55, b[1]], [a[0], Y0 - 0.55, a[1]]);
    K.quad('black', [a[0], Y1 + 0.4, a[1]], [b[0], Y1 + 0.4, b[1]], [B[0], Y1 + 0.4, B[1]], [A[0], Y1 + 0.4, A[1]]);
  }
  const e = o.length - 1;
  for (const [p, q] of [[o[0], bk[0]], [bk[e], o[e]]]) K.quad('black', [p[0], Y0 - 0.55, p[1]], [q[0], Y0 - 0.55, q[1]], [q[0], Y1 + 0.4, q[1]], [p[0], Y1 + 0.4, p[1]]);
  yield;
}

export function pictures(M: PlaceMats) {
  M.add({
    // fine-grained granite in long blocks
    bokstone: [512, 512, (g, w, h) => {
      const r = rand(211);
      g.fillStyle = '#b4aea1';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 26000; i++) ((g.fillStyle = r() < 0.5 ? `rgba(60,54,46,${0.12 * r()})` : `rgba(255,252,240,${0.14 * r()})`), g.fillRect(r() * w, r() * h, 1.5, 1.5));
      for (let i = 0; i < 40; i++) ((g.fillStyle = `rgba(58,52,42,${0.03 + 0.05 * r()})`), g.fillRect(r() * w, r() * h * 0.6, 3 + r() * 12, 60 + r() * 200));
      g.fillStyle = 'rgba(50,46,40,0.6)';
      for (let i = 0; i < 2; i++) g.fillRect((i * w) / 2, 0, 2.5, h);
      g.fillRect(0, 0, w, 2.5);
    }],
    // dark stone, streaked where water runs
    bokdark: [512, 512, (g, w, h) => {
      const r = rand(223);
      g.fillStyle = '#6d6a62';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 22000; i++) ((g.fillStyle = r() < 0.55 ? `rgba(20,20,18,${0.18 * r()})` : `rgba(220,214,196,${0.14 * r()})`), g.fillRect(r() * w, r() * h, 1.6, 1.6));
      for (let i = 0; i < 90; i++) ((g.fillStyle = r() < 0.6 ? `rgba(28,30,26,${0.05 + 0.09 * r()})` : `rgba(196,192,176,${0.03 + 0.06 * r()})`), g.fillRect(r() * w, r() * h - 80, 2 + r() * 9, 90 + r() * 260));
      g.fillStyle = 'rgba(24,23,20,0.7)';
      for (let i = 0; i < 4; i++) g.fillRect(0, (i * h) / 4, w, 2.5);
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) g.fillRect(((i + (j & 1) / 2) * w) / 2, (j * h) / 4, 2.5, h / 4);
    }],
    // three pictures, one shown at a time
    media: [2048, 1536, (g, w, h) => {
      const r = rand(227), H = h / 3;
      const part = (i: number, f: () => void) => (g.save(), g.translate(0, i * H), g.beginPath(), g.rect(0, 0, w, H), g.clip(), f(), g.restore());
      const wash = (a: string, b: string) => {
        const f = g.createLinearGradient(0, 0, w, H);
        f.addColorStop(0, a);
        f.addColorStop(1, b);
        g.fillStyle = f;
        g.fillRect(0, 0, w, H);
      };
      const petal = (x: number, y: number, s: number, n: number, a: number, c0: string, c1: string) => {
        for (let ring = 2; ring > 0; ring--) for (let k = 0; k < n; k++) {
          g.save();
          g.translate(x, y);
          g.rotate(a + (k + ring * 0.5) * (6.2832 / n));
          const f = g.createLinearGradient(0, 0, 0, -s * (0.5 + ring * 0.25));
          f.addColorStop(0, c1);
          f.addColorStop(1, c0);
          g.fillStyle = f;
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(-s * 0.42, -s * 0.35, -s * 0.3, -s * (0.5 + ring * 0.25), 0, -s * (0.5 + ring * 0.25));
          g.bezierCurveTo(s * 0.3, -s * (0.5 + ring * 0.25), s * 0.42, -s * 0.35, 0, 0);
          g.fill();
          g.restore();
        }
        g.fillStyle = '#e8c878';
        g.beginPath();
        g.arc(x, y, s * 0.11, 0, 7);
        g.fill();
      };
      // blossoms over deep green
      part(0, () => {
        wash('#16302b', '#27504a');
        for (let i = 0; i < 160; i++) ((g.fillStyle = `rgba(${70 + r() * 50},${120 + r() * 50},${92 + r() * 30},0.35)`), g.beginPath(), g.ellipse(r() * w, r() * H, 60 + r() * 80, 12 + r() * 16, r() * 3.1, 0, 7), g.fill());
        for (let i = 0; i < 26; i++) petal(r() * w, r() * H, 70 + r() * 130, 6, r() * 6, r() < 0.5 ? '#e7a7a0' : '#f0d9cf', '#a84a55');
      });
      // the store's own: ribbons of cloth and its name
      part(1, () => {
        wash('#2a1a2c', '#7a3546');
        for (let j = 0; j < 9; j++) {
          const f = g.createLinearGradient(0, 0, w, 0);
          for (let k = 0; k <= 8; k++) f.addColorStop(k / 8, (k + j) & 1 ? `rgba(226,178,128,${0.5 - j * 0.03})` : `rgba(104,40,58,0.75)`);
          g.fillStyle = f;
          g.beginPath();
          const y0 = H * (0.06 + j * 0.115);
          g.moveTo(0, y0);
          for (let x = 0; x <= w; x += 16) g.lineTo(x, y0 + 46 * Math.sin(x * 0.0042 + j * 0.7) + 18 * Math.sin(x * 0.011 + j));
          for (let x = w; x >= 0; x -= 16) g.lineTo(x, y0 + 40 + 46 * Math.sin(x * 0.0042 + j * 0.7 + 0.35) + 18 * Math.sin(x * 0.011 + j + 0.5));
          g.fill();
        }
        g.fillStyle = '#f4e9dc';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (const x of [w * 0.24, w * 0.76]) {
          g.font = '800 150px "Nanum Myeongjo", "Noto Serif KR", serif';
          g.fillText('신세기백화점', x, H * 0.44);
          g.font = '500 54px "Times New Roman", serif';
          g.fillText('SHINSEGI DEPARTMENT STORE', x, H * 0.68);
        }
      });
      // lights over a dark city
      part(2, () => {
        wash('#0b1430', '#251c46');
        for (let i = 0; i < 900; i++) ((g.fillStyle = `rgba(${200 + r() * 55},${190 + r() * 50},${160 + r() * 60},${0.2 + r() * 0.6})`), g.fillRect(r() * w, r() * H, 2, 2));
        for (let i = 0; i < 11; i++) {
          const x = w * (0.05 + 0.9 * r()), y = H * (0.15 + 0.45 * r()), s = 60 + r() * 130, c = ['240,196,120', '206,122,150', '120,190,206', '236,232,220'][i & 3];
          for (let k = 0; k < 64; k++) {
            const a = (k / 64) * 6.2832 + r() * 0.05, q = s * (0.75 + 0.25 * r());
            g.strokeStyle = `rgba(${c},0.75)`;
            g.lineWidth = 2.4;
            g.beginPath();
            g.moveTo(x + Math.cos(a) * q * 0.25, y + Math.sin(a) * q * 0.25);
            g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q + q * 0.08);
            g.stroke();
          }
        }
        for (let x = 0; x < w; ) {
          const q = 24 + r() * 70, t = H * (0.1 + 0.3 * r() * r());
          g.fillStyle = '#080b18';
          g.fillRect(x, H - t, q, t);
          g.fillStyle = 'rgba(238,200,130,0.75)';
          for (let y = H - t + 8; y < H - 6; y += 12) for (let k = x + 5; k < x + q - 6; k += 10) if (r() < 0.4) g.fillRect(k, y, 4, 6);
          x += q + 3;
        }
      });
    }],
  }, {
    bokstone: { pict: 'bokstone', rough: 0.88, snow: true },
    bokdark: { pict: 'bokdark', rough: 0.7, env: 0.7, snow: true },
    media: { pict: 'media', color: 0x3a3a3a, rough: 0.35, env: 0.5, lit: 1.6 },
  });
}

/** One box a pier of the ring: what the basin is to walkers and cars. */
const boxes = (() => {
  const o: number[] = [], n = 12, r = 6.4;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * 6.2832;
    // (local x = (cos yaw, -sin yaw))
    o.push(F.x + Math.cos(a) * (r - 0.5), F.z + Math.sin(a) * (r - 0.5), -a, 0.5, (Math.PI * r) / n + 0.05, 1.45);
  }
  o.push(F.x, F.z, 0, 2.6, 2.6, 7);
  for (let i = 0; i + 1 < RAIL.length; i++) {
    const [a, b] = [RAIL[i], RAIL[i + 1]];
    o.push((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0]), Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.06, 1.05);
  }
  return o;
})();

export const PLACES: Place[] = [
  {
    id: 'bokfountain', x: F.x, z: F.z, show: 320, boxes,
    *build(K) {
      yield* fountain(K);
      yield* railing(K);
    },
  },
  {
    id: 'bokmedia', x: 4921, z: -418, show: 900,
    *build(K) {
      yield* media(K);
    },
  },
];
