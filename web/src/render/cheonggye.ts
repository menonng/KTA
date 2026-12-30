// 청계천: the restored stream in its channel 4-5 m below 청계천로, from the 청계광장 falls east to
// the map's edge. The map tiles have only the streets beside it, so the channel is laid here from
// data/<region>.downtown.json (tools/world/downtown_extras.py, from OpenStreetMap, ODbL): the
// centreline every 4 m with the half widths to the upper walls, the bridges, the stepping stones
// and the stairs down.
//
// The section, from the street down (Mapillary street photographs, CC BY-SA 4.0, looked at for
// the layout only): a granite coping and a black steel railing 1.1 m high with thin uprights; an
// upper wall of rough granite blocks, slightly battered, about 2 m; a grass ledge; a lower dressed
// stone wall; the walk along the water on both sides, 0.4-0.5 m above it (light, pinkish slabs by
// 청계광장); a stone lip; shallow water with boulders along its edges; stepping-stone crossings;
// the bridges over it. The ground and pavements above are cut away over the channel (the shader
// mask in render/streetstyle.ts) except on the bridges.
//
// What is not done: the walks cannot be walked (the railing is solid; the stairs are drawn but the
// core's walking surface knows nothing below the street), no willows, the falls are a plain sheet.
import * as THREE from 'three';
import { bmMaterial, canvasTexture, type BmTexId } from './bmtex';
import { setChannelMask } from './streetstyle';
import { SURFACE } from './surface';
import { noteRailing } from '../sim/railings';

export interface DowntownData {
  cheonggye: { centre: number[][]; bridges: number[][]; stones: number[][]; steps: number[][] };
  deoksu: { wall: [number, number][]; gate: [number, number][] };
  gyeongbok?: { walls: [number, number][][]; lawns: [number, number][][] };
}

let cached: Promise<DowntownData | null> | null = null;
export function loadDowntown(region: string): Promise<DowntownData | null> {
  return (cached ??= fetch(`data/${region}.downtown.json`)
    .then((r) => (r.ok ? (r.json() as Promise<DowntownData>) : null))
    .catch(() => null));
}

/** Levels of the section (m, street level 0). */
const Y = { coping: 0.16, ledge: -2.0, walk: -3.6, water: -3.98 };
const RAIL_H = 1.1;

interface Sample {
  x: number;
  z: number;
  /** left normal (north of the eastward flow) */
  nx: number;
  nz: number;
  /** half widths to the upper walls, left and right */
  wl: number;
  wr: number;
  /** distance down the stream */
  s: number;
}

/** The section's corners on one side (offset from the centre, height), edge first. */
function section(W: number) {
  const ledge = W > 10 ? 1.4 : W > 8 ? 0.8 : 0.35;
  const room = W - 0.6 - ledge;
  const walk = Math.max(1.6, Math.min(3.6, room - 1.8));
  const lip = W - 0.6 - ledge - walk;
  return [
    [W, 0],
    [W - 0.4, Y.ledge],
    [W - 0.4 - ledge, Y.ledge],
    [W - 0.6 - ledge, Y.walk],
    [lip, Y.walk],
    [lip - 0.05, Y.water - 0.1],
  ] as [number, number][];
}

function mat(id: BmTexId, rgb: [number, number, number], o: THREE.MeshStandardMaterialParameters = {}) {
  const m = bmMaterial(id, 1, 1, 0xffffff, { side: THREE.DoubleSide, ...o });
  m.color.setRGB(...rgb);
  m.envMapIntensity = 0.3;
  return m;
}

/** Railing: thin black uprights 120 mm apart between a top rail and a bottom rail (alpha cut). */
function railTexture() {
  const t = canvasTexture(64, 128, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 64, 8); // top rail
    g.fillRect(0, 112, 64, 7); // bottom rail
    g.fillRect(0, 20, 64, 3); // intermediate rail under the top
    g.fillRect(28, 0, 8, 128); // upright
  });
  t.colorSpace = THREE.NoColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Ripples on the water: a tiling normal map drawn from summed waves. */
function rippleNormals() {
  const N = 128;
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let v = 0;
      for (let k = 1; k <= 5; k++) {
        const a = k * 1.7, b = k * 2.3 + 1;
        v += Math.sin(((x * Math.round(a)) / N) * Math.PI * 2 + k) * Math.cos(((y * Math.round(b)) / N) * Math.PI * 2 + k * 0.7) / k;
      }
      h[y * N + x] = v;
    }
  return canvasTexture(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)];
        const dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
        const nx = -dx * 0.6, ny = -dy * 0.6, l = Math.hypot(nx, ny, 1);
        const i = (y * N + x) * 4;
        img.data[i] = (nx / l * 0.5 + 0.5) * 255;
        img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
        img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });
}

/** A strip down the stream between two section lines: corner a to corner b on one side. */
/** A handrail 6 cm wide and 5 cm deep along a run of (point, across-normal) pairs. */
function handrail(st: Strip, pn: [number, number, number][], s: number[]) {
  const top: [number, number, number][] = [], face: [number, number, number][] = [], back: [number, number, number][] = [];
  const u: number[] = [], v: number[] = [];
  for (let i = 0; i + 1 < pn.length; i += 2) {
    const [x, y, z] = pn[i], [nx, , nz] = pn[i + 1];
    const a: [number, number, number] = [x + nx * 0.03, y + 0.02, z + nz * 0.03];
    const b: [number, number, number] = [x - nx * 0.03, y + 0.02, z - nz * 0.03];
    top.push(a, b);
    face.push(a, [a[0], y - 0.03, a[2]]);
    back.push(b, [b[0], y - 0.03, b[2]]);
    u.push(s[i / 2], s[i / 2]);
    v.push(0, 1);
  }
  st.add(top, u, v);
  st.add(face, u, v);
  st.add(back, u, v);
}

class Strip {
  pos: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  add(p: [number, number, number][], u: number[], v: number[]) {
    // p: the strip's two vertices per sample, interleaved (a0, b0, a1, b1, ...)
    const base = this.pos.length / 3;
    for (let i = 0; i < p.length; i++) {
      this.pos.push(...p[i]);
      this.uv.push(u[i], v[i]);
    }
    for (let i = 0; i + 3 < p.length; i += 2) {
      const a = base + i;
      this.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.receiveShadow = true;
    return mesh;
  }
}

export interface Channel {
  obstacles: number[];
}

export function buildCheonggye(d: DowntownData, group: THREE.Group): Channel {
  const out: Channel = { obstacles: [] };
  const raw = d.cheonggye.centre;
  if (raw.length < 3) return out;
  // Samples with their normals and running length.
  const S: Sample[] = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    const a = raw[Math.max(0, i - 1)], b = raw[Math.min(raw.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tx, tz) || 1;
    if (i > 0) s += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    S.push({ x: raw[i][0], z: raw[i][1], nx: tz / l, nz: -tx / l, wl: raw[i][2], wr: raw[i][3], s });
  }
  // Bridge decks: oriented rectangles (centre, along unit, half length, half width).
  const decks = d.cheonggye.bridges.map(([x0, z0, x1, z1, w]) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    let ux = x1 - x0, uz = z1 - z0;
    const l = Math.hypot(ux, uz) || 1;
    ux /= l;
    uz /= l;
    // long enough to span the channel where it crosses
    let best = S[0];
    for (const q of S) if (Math.hypot(q.x - cx, q.z - cz) < Math.hypot(best.x - cx, best.z - cz)) best = q;
    // its railings stand over the channel only (the mapped line runs on into the streets either side)
    const mx = best.x + (best.nx * (best.wl - best.wr)) / 2 - cx, mz = best.z + (best.nz * (best.wl - best.wr)) / 2 - cz;
    const mid = mx * ux + mz * uz, half = Math.min((best.wl + best.wr) / 2 / Math.max(0.5, Math.abs(best.nx * ux + best.nz * uz)) + 0.4, Math.max(l, best.wl + best.wr + 2) / 2);
    const rail = [mid - half, mid + half];
    return { cx, cz, ux, uz, hl: Math.max(l, best.wl + best.wr + 2) / 2, hw: w / 2, rail };
  });
  const onDeck = (x: number, z: number, pad: number) =>
    decks.some((b) => {
      const dx = x - b.cx, dz = z - b.cz;
      return Math.abs(dx * b.ux + dz * b.uz) < b.hl + pad && Math.abs(-dx * b.uz + dz * b.ux) < b.hw + pad;
    });
  const P = (q: Sample, side: number, off: number, y: number): [number, number, number] => [q.x + q.nx * off * side, y, q.z + q.nz * off * side];

  // The section bands.
  const bands = { upper: new Strip(), ledge: new Strip(), lower: new Strip(), walk: new Strip(), lip: new Strip(), coping: new Strip(), water: new Strip() };
  const order: (keyof typeof bands)[] = ['upper', 'ledge', 'lower', 'walk', 'lip'];
  for (const side of [1, -1]) {
    const secs = S.map((q) => section(side > 0 ? q.wl : q.wr));
    order.forEach((band, k) => {
      const p: [number, number, number][] = [], u: number[] = [], v: number[] = [];
      S.forEach((q, i) => {
        const a = secs[i][k], b = secs[i][k + 1];
        p.push(P(q, side, a[0], a[1]), P(q, side, b[0], b[1]));
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        u.push(q.s / 2, q.s / 2);
        v.push(0, len / 2);
      });
      bands[band].add(p, u, v);
    });
    // coping: a 0.6 m granite top over the wall head, and its inner face
    {
      const p: [number, number, number][] = [], u: number[] = [], v: number[] = [];
      S.forEach((q) => {
        const W = side > 0 ? q.wl : q.wr;
        p.push(P(q, side, W - 0.08, Y.coping), P(q, side, W + 0.55, Y.coping));
        u.push(q.s / 1.2, q.s / 1.2);
        v.push(0, 0.5);
      });
      bands.coping.add(p, u, v);
      const f: [number, number, number][] = [], fu: number[] = [], fv: number[] = [];
      S.forEach((q) => {
        const W = side > 0 ? q.wl : q.wr;
        f.push(P(q, side, W - 0.08, Y.coping), P(q, side, W - 0.08, -0.25));
        fu.push(q.s / 1.2, q.s / 1.2);
        fv.push(0, 0.35);
      });
      bands.coping.add(f, fu, fv);
    }
  }
  // water between the two lips
  {
    const p: [number, number, number][] = [], u: number[] = [], v: number[] = [];
    S.forEach((q) => {
      const l = section(q.wl)[5][0], r = section(q.wr)[5][0];
      p.push(P(q, 1, l + 0.05, Y.water), P(q, -1, r + 0.05, Y.water));
      u.push(q.s / 6, q.s / 6);
      v.push(0, (l + r) / 6);
    });
    bands.water.add(p, u, v);
  }
  const ripple = rippleNormals();
  ripple.colorSpace = THREE.NoColorSpace;
  ripple.wrapS = ripple.wrapT = THREE.RepeatWrapping;
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x24403c, roughness: 0.08, metalness: 0.1, normalMap: ripple, normalScale: new THREE.Vector2(0.18, 0.18) });
  const water = bands.water.mesh(waterMat);
  water.onBeforeRender = () => {
    const t = SURFACE.uTime.value;
    ripple.offset.set(t * 0.03, -t * 0.11);
  };
  const g = new THREE.Group();
  g.name = 'cheonggye';
  g.add(bands.upper.mesh(mat('stone_block_wall', [0.95, 0.95, 0.97])));
  g.add(bands.ledge.mesh(mat('sparse_grass', [0.75, 1.3, 1.2])));
  g.add(bands.lower.mesh(mat('stone_block_wall', [1.12, 1.1, 1.06])));
  g.add(bands.walk.mesh(mat('granite_tile_03', [1.5, 1.38, 1.32])));
  g.add(bands.lip.mesh(mat('granite_wall', [0.9, 0.9, 0.92])));
  g.add(bands.coping.mesh(mat('granite_tile', [1.45, 1.45, 1.42])));
  g.add(water);

  // Railing along both edges (broken where a bridge crosses) and the matching collision. The
  // uprights are an alpha cut, which thins out to nothing in the distance as it mips down, so the
  // handrail on top is real geometry and keeps the line of the railing far away.
  const hand = new Strip();
  {
    const rail = new Strip();
    const tex = railTexture();
    for (const side of [1, -1]) {
      let p: [number, number, number][] = [], u: number[] = [], v: number[] = [];
      let hp: [number, number, number][] = [], hu: number[] = [];
      const flush = () => {
        if (p.length >= 4) rail.add(p, u, v);
        if (hp.length >= 4) handrail(hand, hp, hu);
        (p = []), (u = []), (v = []), (hp = []), (hu = []);
      };
      S.forEach((q, i) => {
        const W = (side > 0 ? q.wl : q.wr) + 0.15;
        const [x, , z] = P(q, side, W, 0);
        if (onDeck(x, z, 0.3)) return flush();
        p.push([x, Y.coping + RAIL_H, z], [x, Y.coping, z]);
        u.push(q.s / 0.12, q.s / 0.12);
        v.push(0, 1);
        hp.push([x, Y.coping + RAIL_H, z], [q.nx, 0, q.nz]);
        hu.push(q.s);
        if (i > 0 && p.length >= 4) {
          const [ax, , az] = p[p.length - 4];
          const l = Math.hypot(x - ax, z - az);
          out.obstacles.push((x + ax) / 2, (z + az) / 2, Math.atan2(x - ax, z - az), 0.1, l / 2 + 0.05, 1.3);
          noteRailing(ax, az, x, z, q.x - x, q.z - z);
        }
      });
      flush();
    }
    const m = new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5, metalness: 0.55, alphaMap: tex, alphaTest: 0.5, side: THREE.DoubleSide });
    const mesh = rail.mesh(m);
    mesh.receiveShadow = false;
    g.add(mesh);
  }

  // Bridge decks: stone sides and soffit under the street's own surface, railings on both sides.
  {
    const deckGeo: THREE.BufferGeometry[] = [];
    const railGeo = new Strip();
    for (const b of decks) {
      const box = new THREE.BoxGeometry(b.hw * 2, 1.0, b.hl * 2);
      box.rotateY(Math.atan2(b.ux, b.uz));
      box.translate(b.cx, -0.53, b.cz);
      deckGeo.push(box);
      for (const sd of [-1, 1]) {
        // along the deck's side, over the channel only
        const ox = -b.uz * b.hw * sd, oz = b.ux * b.hw * sd;
        const a: [number, number, number] = [b.cx + ox + b.ux * b.rail[0], 0, b.cz + oz + b.uz * b.rail[0]];
        const c: [number, number, number] = [b.cx + ox + b.ux * b.rail[1], 0, b.cz + oz + b.uz * b.rail[1]];
        handrail(hand, [[a[0], Y.coping + RAIL_H, a[2]], [-b.uz, 0, b.ux], [c[0], Y.coping + RAIL_H, c[2]], [-b.uz, 0, b.ux]], [0, b.rail[1] - b.rail[0]]);
        railGeo.add(
          [
            [a[0], Y.coping + RAIL_H, a[2]],
            [a[0], Y.coping, a[2]],
            [c[0], Y.coping + RAIL_H, c[2]],
            [c[0], Y.coping, c[2]],
          ],
          [0, 0, (b.rail[1] - b.rail[0]) / 0.12, (b.rail[1] - b.rail[0]) / 0.12],
          [0, 1, 0, 1],
        );
        out.obstacles.push((a[0] + c[0]) / 2, (a[2] + c[2]) / 2, Math.atan2(b.ux, b.uz), 0.1, (b.rail[1] - b.rail[0]) / 2, 1.3);
        noteRailing(a[0], a[2], c[0], c[2], ox, oz);
      }
    }
    if (deckGeo.length) {
      const merged = mergeBoxes(deckGeo);
      const dm = new THREE.Mesh(merged, mat('granite_wall', [0.85, 0.85, 0.88]));
      dm.castShadow = dm.receiveShadow = true;
      g.add(dm);
      const rm = railGeo.mesh(new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.5, metalness: 0.55, alphaMap: railTexture(), alphaTest: 0.5, side: THREE.DoubleSide }));
      g.add(rm);
    }
  }

  {
    const hm = hand.mesh(new THREE.MeshStandardMaterial({ color: 0x17191b, roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide }));
    hm.castShadow = true;
    g.add(hm);
  }

  // The nearest sample to a point and the point's offset (+ left) from the centreline.
  const nearest = (x: number, z: number) => {
    let best = S[0], bd = Infinity;
    for (const q of S) {
      const dd = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (dd < bd) (bd = dd), (best = q);
    }
    return { q: best, off: (x - best.x) * best.nx + (z - best.z) * best.nz };
  };

  // Stepping stones across the water, boulders along its edges, stairs down from the street.
  {
    const stones = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat('granite_wall', [0.8, 0.8, 0.78]), 400);
    const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), mat('stone_block_wall', [0.62, 0.62, 0.6]), 1200);
    const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    let ns = 0, nr = 0;
    for (const [x0, z0, x1, z1] of d.cheonggye.stones) {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const yaw = Math.atan2(x1 - x0, z1 - z0);
      for (let t = 0.45; t < len && ns < 400; t += 0.95) {
        const x = x0 + ((x1 - x0) * t) / len, z = z0 + ((z1 - z0) * t) / len;
        const { q, off } = nearest(x, z);
        const lim = off > 0 ? section(q.wl)[5][0] : section(q.wr)[5][0];
        if (Math.abs(off) > lim) continue;
        qt.setFromAxisAngle(up, yaw + (hash(x, z) - 0.5) * 0.3);
        m4.compose(new THREE.Vector3(x, Y.water - 0.35, z), qt, new THREE.Vector3(0.75 + hash(z, x) * 0.2, 0.55, 0.5));
        stones.setMatrixAt(ns++, m4);
      }
    }
    for (let i = 0; i < S.length && nr < 1200; i++) {
      const q = S[i];
      for (const side of [1, -1]) {
        const lim = section(side > 0 ? q.wl : q.wr)[5][0];
        const k = Math.floor(hash(q.x * side, q.z) * 3);
        for (let j = 0; j < k && nr < 1200; j++) {
          const h = hash(q.x + j * 7.1, q.z * side);
          const off = lim - 0.2 - h * 0.9;
          const along = (hash(q.z + j, q.x) - 0.5) * 4;
          const x = q.x + q.nx * off * side - q.nz * along, z = q.z + q.nz * off * side + q.nx * along;
          if (onDeck(x, z, 0)) continue;
          const sc = 0.5 + h * 0.9;
          qt.setFromEuler(new THREE.Euler(h * 3, hash(x, z) * 6.28, h * 2));
          m4.compose(new THREE.Vector3(x, Y.water - 0.15, z), qt, new THREE.Vector3(sc * 1.3, sc * 0.8, sc));
          rocks.setMatrixAt(nr++, m4);
        }
      }
    }
    stones.count = ns;
    rocks.count = nr;
    stones.receiveShadow = rocks.receiveShadow = true;
    stones.castShadow = rocks.castShadow = true;
    g.add(stones, rocks);
    // Stairs: a flight down the channel wall from the street to the walk, along the stream,
    // at each mapped stair (its landing nearest the wall).
    const steps: THREE.BufferGeometry[] = [];
    const N = 20, rise = -Y.walk / N, run = 0.3, wide = 1.8;
    for (const [x0, z0, x1, z1] of d.cheonggye.steps) {
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const { q, off } = nearest(mx, mz);
      const side = off >= 0 ? 1 : -1;
      const W = side > 0 ? q.wl : q.wr;

      const c = W - 0.4 - wide / 2; // over the ledge, against the upper wall
      // down the stream (east) from the top
      const tx = -q.nz, tz = q.nx;
      for (let k = 0; k < N; k++) {
        const top = -k * rise;
        const h = top - Y.walk;
        const b = new THREE.BoxGeometry(wide, h, run);
        b.translate(0, Y.walk + h / 2, 0);
        b.rotateY(Math.atan2(tx, tz));
        const ox = q.x + q.nx * c * side + tx * (k * run), oz = q.z + q.nz * c * side + tz * (k * run);
        b.translate(ox, 0, oz);
        steps.push(b);
      }
    }
    if (steps.length) {
      const sm = new THREE.Mesh(mergeBoxes(steps), mat('granite_tile', [1.2, 1.2, 1.18]));
      sm.receiveShadow = sm.castShadow = true;
      g.add(sm);
    }
  }

  // The ends: the 청계광장 falls (west) and a plain wall at the map's edge (east).
  {
    const ends = new Strip();
    const fall = new Strip();
    for (const [q, dir] of [[S[0], 1], [S[S.length - 1], -1]] as [Sample, number][]) {
      const l = section(q.wl), r = section(q.wr);
      const a = P(q, 1, q.wl, Y.coping), b = P(q, -1, q.wr, Y.coping);
      ends.add(
        [a, [a[0], Y.water - 0.3, a[2]], b, [b[0], Y.water - 0.3, b[2]]],
        [0, 0, (q.wl + q.wr) / 2, (q.wl + q.wr) / 2],
        [0, 2.1, 0, 2.1],
      );
      if (dir > 0) {
        // falls: a sheet of water down the middle 4 m, a little proud of the wall
        const tx = -q.nz * 0.15, tz = q.nx * 0.15;
        const fl = P(q, 1, Math.min(2, l[5][0]), -0.3), fr = P(q, -1, Math.min(2, r[5][0]), -0.3);
        fall.add(
          [
            [fl[0] - tx, -0.3, fl[2] - tz],
            [fl[0] + tx, Y.water, fl[2] + tz],
            [fr[0] - tx, -0.3, fr[2] - tz],
            [fr[0] + tx, Y.water, fr[2] + tz],
          ],
          [0, 0, 1, 1],
          [0, 1, 0, 1],
        );
      }
    }
    g.add(ends.mesh(mat('stone_block_wall', [0.95, 0.95, 0.97])));
    const fallTex = canvasTexture(64, 256, (c) => {
      const gr = c.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, '#dfe9ec');
      gr.addColorStop(1, '#f6fbfc');
      c.fillStyle = gr;
      c.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = `rgba(150,175,185,${0.15 + Math.random() * 0.3})`;
        c.fillRect(Math.random() * 64, 0, 1 + Math.random() * 2, 256);
      }
    });
    fallTex.wrapS = fallTex.wrapT = THREE.RepeatWrapping;
    const fm = new THREE.MeshStandardMaterial({ map: fallTex, transparent: true, opacity: 0.82, roughness: 0.2, side: THREE.DoubleSide, emissive: 0x30383a });
    const fallMesh = fall.mesh(fm);
    fallMesh.onBeforeRender = () => fallTex.offset.set(0, -SURFACE.uTime.value * 0.9);
    g.add(fallMesh);
  }
  group.add(g);

  // The ground mask: 0.5 m cells inside the channel (just under the copings), bridges kept.
  {
    const CELL = 0.5;
    const poly: [number, number][] = [];
    for (const q of S) poly.push([q.x + q.nx * (q.wl + 0.1), q.z + q.nz * (q.wl + 0.1)]);
    for (let i = S.length - 1; i >= 0; i--) {
      const q = S[i];
      poly.push([q.x - q.nx * (q.wr + 0.1), q.z - q.nz * (q.wr + 0.1)]);
    }
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const [x, z] of poly) (x0 = Math.min(x0, x)), (z0 = Math.min(z0, z)), (x1 = Math.max(x1, x)), (z1 = Math.max(z1, z));
    x0 = Math.floor(x0 - 2);
    z0 = Math.floor(z0 - 2);
    const w = Math.ceil((x1 + 2 - x0) / CELL), h = Math.ceil((z1 + 2 - z0) / CELL);
    const data = new Uint8Array(w * h);
    const xs: number[] = [];
    for (let j = 0; j < h; j++) {
      const z = z0 + (j + 0.5) * CELL;
      xs.length = 0;
      for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) {
        const [ax, az] = poly[i], [bx, bz] = poly[k];
        if (az > z !== bz > z) xs.push(ax + ((z - az) * (bx - ax)) / (bz - az));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const i0 = Math.max(0, Math.ceil((xs[k] - x0) / CELL - 0.5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / CELL - 0.5));
        for (let i = i0; i <= i1; i++) data[j * w + i] = 255;
      }
    }
    for (const b of decks) {
      const r = Math.hypot(b.hl, b.hw);
      const i0 = Math.max(0, Math.floor((b.cx - r - x0) / CELL)), i1 = Math.min(w - 1, Math.ceil((b.cx + r - x0) / CELL));
      const j0 = Math.max(0, Math.floor((b.cz - r - z0) / CELL)), j1 = Math.min(h - 1, Math.ceil((b.cz + r - z0) / CELL));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const dx = x0 + (i + 0.5) * CELL - b.cx, dz = z0 + (j + 0.5) * CELL - b.cz;
          if (Math.abs(dx * b.ux + dz * b.uz) < b.hl + 0.5 && Math.abs(-dx * b.uz + dz * b.ux) < b.hw - 0.1) data[j * w + i] = 0;
        }
    }
    setChannelMask(data, w, h, x0, z0, CELL);
  }
  return out;
}

function hash(x: number, z: number) {
  const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** Merge non-indexed-compatible box geometries (all indexed, same attributes). */
function mergeBoxes(list: THREE.BufferGeometry[]) {
  let nv = 0, ni = 0;
  for (const b of list) (nv += b.attributes.position.count), (ni += b.index!.count);
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const idx = new Uint32Array(ni);
  let v = 0, k = 0;
  for (const b of list) {
    pos.set(b.attributes.position.array as Float32Array, v * 3);
    nrm.set(b.attributes.normal.array as Float32Array, v * 3);
    // metres (2 m a repeat), projected by the face's normal: BoxGeometry's are 0..1 per face
    const P = b.attributes.position.array as Float32Array, Nn = b.attributes.normal.array as Float32Array;
    for (let i = 0; i < b.attributes.position.count; i++) {
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const ny = Math.abs(Nn[i * 3 + 1]), nx = Math.abs(Nn[i * 3]);
      uv[(v + i) * 2] = (ny > 0.5 ? x : nx > 0.5 ? z : x) / 2;
      uv[(v + i) * 2 + 1] = (ny > 0.5 ? z : y) / 2;
    }
    const ia = b.index!.array;
    for (let i = 0; i < ia.length; i++) idx[k + i] = ia[i] + v;
    v += b.attributes.position.count;
    k += ia.length;
    b.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
