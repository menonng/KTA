// (see clothview.mjs) Bodies in their clothes, skinned and drawn by a small rasterizer of its own.
import * as THREE from 'three';
import { HumanKind } from '../../web/src/render/humans';
import { fetchBinz } from '../../web/src/net';
import { Body, NB } from '../../web/src/render/garment/body';
import { coverAt, lofted, loftPieces } from '../../web/src/render/garment/loft';
import { at, } from '../../web/src/render/garment/assemble';
import { fields, metrics, partPieces, shellPiece, type Metrics, type Piece } from '../../web/src/render/garment/shell';
import { paintCloth } from '../../web/src/render/garment/clothTex';
import { bikeShape } from '../../web/src/render/cars';
import { CLOTHES, type Cloth } from '../../web/src/play/clothes';

const T = 256;
interface Tri { p: Float32Array; n: Float32Array; uv: number[] | null; hide: Float32Array | null; i: ArrayLike<number>; tex: Uint8ClampedArray | null; bump: Uint8ClampedArray | null; col: number[] }

export async function view(names: string[], worn: string[][], clip: string, u: number, yaw: number, W: number, H: number, zoom: [number, number]) {
  const kinds = new Map<string, HumanKind>();
  for (const set of ['', '_b']) {
    const h = await fetch(`models/people${set}.json`).then((r) => r.json()), more = await fetch(`models/people${set}_more.json`).then((r) => r.json());
    const [bin, anim, extra] = await Promise.all([fetchBinz(`models/people${set}.binz`), fetchBinz('models/' + h.anim), fetchBinz('models/' + more.anim)]);
    for (const n of Object.keys(h.variants)) {
      if (!names.includes(n) && n !== 'hero') continue;
      const k = new HumanKind(h, bin, anim, n, null!, null!);
      if (n !== 'hero') k.addClips(more, extra);
      kinds.set(n, k);
    }
  }
  const ref = new Body(kinds.get('hero')!, 2);
  const img = new Uint8Array(W * H * 3).fill(140), zb = new Float32Array(W * H).fill(-1e9);
  const cell = W / names.length, scale = H / zoom[1], tally: string[] = [];
  names.forEach((name, slot) => {
    const kind = kinds.get(name)!, body = new Body(kind, Math.min(1, kind.lods.length - 1));
    const put = worn[slot % worn.length].map((id) => CLOTHES[id]);
    const fl = put.map((c) => fields(body, c));
    const c = clip in kind.clipFrames ? clip : 'idle', row = kind.clipRow[c] + Math.floor(u * kind.clipFrames[c]) % kind.clipFrames[c];
    const an = kind.anim.image.data as Float32Array, base = row * kind.nb * 12;
    const pose = (x: number, y: number, z: number, w: (b: number) => number, o: Float32Array, i: number, dir: number) => {
      let a = 0, b = 0, d = 0;
      for (let q = 0; q < NB; q++) {
        const k = w(q);
        if (k <= 0) continue;
        const m = base + q * 12;
        a += k * (an[m] * x + an[m + 1] * y + an[m + 2] * z + an[m + 3] * dir);
        b += k * (an[m + 4] * x + an[m + 5] * y + an[m + 6] * z + an[m + 7] * dir);
        d += k * (an[m + 8] * x + an[m + 9] * y + an[m + 10] * z + an[m + 11] * dir);
      }
      o[i * 3] = a * Math.cos(yaw) + d * Math.sin(yaw);
      o[i * 3 + 1] = b;
      o[i * 3 + 2] = d * Math.cos(yaw) - a * Math.sin(yaw);
    };
    const draw: Tri[] = [];
    // The body, hidden under what it wears; skin on the head and hands, grey elsewhere.
    const P = new Float32Array(body.nw * 3), N = new Float32Array(body.nw * 3), hide = new Float32Array(body.nw).fill(-1);
    for (let v = 0; v < body.nw; v++) {
      const w = (b: number) => body.w[v * NB + b];
      pose(body.pos[v * 3], body.pos[v * 3 + 1], body.pos[v * 3 + 2], w, P, v, 1);
      pose(body.nrm[v * 3], body.nrm[v * 3 + 1], body.nrm[v * 3 + 2], w, N, v, 0);
      for (const f of fl) hide[v] = Math.max(hide[v], f.hide[v]);
    }
    draw.push({ p: P, n: N, uv: null, hide, i: body.tri, tex: null, bump: null, col: [186, 148, 122] });
    let tris = 0;
    put.forEach((cl, i) => {
      const m: Metrics = metrics(ref, cl), rings = lofted(cl) && !(globalThis as { SHELL?: boolean }).SHELL;
      const ps: Piece[] = rings ? loftPieces(body, cl, m) : [shellPiece(body, cl, fl[i], 0.02)!].filter(Boolean);
      ps.push(...partPieces(body, cl, rings));
      const tex = new Uint8ClampedArray(T * T * 4), bump = new Uint8ClampedArray(T * T * 4);
      paintCloth(cl, m, tex, bump, T, 0, 0, T, T);
      for (const p of ps) {
        const n = p.pos.length / 3, A = new Float32Array(n * 3), B = new Float32Array(n * 3), hd = new Float32Array(n).fill(-1);
        for (let v = 0; v < n; v++) {
          const w = (b: number) => { let s = 0; for (let k = 0; k < 4; k++) if (p.bones[v * 4 + k] === b) s += p.wts[v * 4 + k]; return s; };
          pose(p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2], w, A, v, 1);
          pose(p.nrm[v * 3], p.nrm[v * 3 + 1], p.nrm[v * 3 + 2], w, B, v, 0);
          for (let j = i + 1; j < put.length; j++) hd[v] = Math.max(hd[v], (p.spots && coverAt(body, put[j], p.spots[v])) ?? at(fl[j].hide, p.ia[v], p.ib[v], p.t[v]));
        }
        tris += p.index.length / 3;
        draw.push({ p: A, n: B, uv: p.uv, hide: hd, i: p.index, tex, bump, col: [0, 0, 0] });
      }
    });
    tally.push(`${name}: ${tris}`);
    const bike = (globalThis as { BIKE?: string }).BIKE;
    if (bike) {
      // (the bicycle at the saddle of render/traffic.ts SEATS, its cranks turned as far as the clip)
      const [hy, hz] = [0.98, -0.3], th = u * Math.PI * 2, rot = [Math.cos(yaw), Math.sin(yaw)];
      for (const g of bikeShape(bike as 'bicycle')) {
        const q = g.getAttribute('position').array, hub = g.getAttribute('aHub')?.array, n = q.length / 3, A = new Float32Array(n * 3), B = new Float32Array(n * 3);
        if (!g.getAttribute('normal')) g.computeVertexNormals();
        const nn = g.getAttribute('normal').array;
        for (let v = 0; v < n; v++) {
          let [x, y, z] = [q[v * 3], q[v * 3 + 1], q[v * 3 + 2]];
          if (hub && hub[v * 2] > 5) {
            const a = y - hub[v * 2] + 10, b = z - hub[v * 2 + 1];
            y = hub[v * 2] - 10 + a * Math.cos(th) - b * Math.sin(th);
            z = hub[v * 2 + 1] + a * Math.sin(th) + b * Math.cos(th);
          }
          // (CLIP=push: walked along at the left side, sim/streetlife.ts BIKE_SIDE)
          if (clip === 'push') x += 0.43, z -= 0.04;
          else y += 0.5 - hy, z -= hz;
          A.set([x * rot[0] + z * rot[1], y, z * rot[0] - x * rot[1]], v * 3);
          B.set([nn[v * 3] * rot[0] + nn[v * 3 + 2] * rot[1], nn[v * 3 + 1], nn[v * 3 + 2] * rot[0] - nn[v * 3] * rot[1]], v * 3);
        }
        draw.push({ p: A, n: B, uv: null, hide: null, i: g.index?.array ?? Array.from({ length: n }, (_, k) => k), tex: null, bump: null, col: [90, 130, 90] });
      }
    }
    const cx = (slot + 0.5) * cell, L = new THREE.Vector3(0.45, 0.6, 0.66).normalize();
    for (const d of draw)
      for (let k = 0; k < d.i.length; k += 3) {
        const t = [d.i[k], d.i[k + 1], d.i[k + 2]];
        const sx = t.map((v) => cx + d.p[v * 3] * scale), sy = t.map((v) => H / 2 - (d.p[v * 3 + 1] - zoom[0]) * scale), sz = t.map((v) => d.p[v * 3 + 2]);
        const ar = (sx[1] - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (sy[1] - sy[0]);
        if (Math.abs(ar) < 1e-9) continue;
        for (let y = Math.max(0, Math.ceil(Math.min(...sy))); y <= Math.min(H - 1, Math.max(...sy)); y++)
          for (let x = Math.max(0, Math.ceil(Math.min(...sx))); x <= Math.min(W - 1, Math.max(...sx)); x++) {
            const b1 = ((x - sx[0]) * (sy[2] - sy[0]) - (sx[2] - sx[0]) * (y - sy[0])) / ar, b2 = ((sx[1] - sx[0]) * (y - sy[0]) - (x - sx[0]) * (sy[1] - sy[0])) / ar, b0 = 1 - b1 - b2;
            if (b0 < 0 || b1 < 0 || b2 < 0) continue;
            const z = b0 * sz[0] + b1 * sz[1] + b2 * sz[2], o = y * W + x;
            if (z <= zb[o] || (d.hide && b0 * d.hide[t[0]] + b1 * d.hide[t[1]] + b2 * d.hide[t[2]] > 0)) continue;
            const nn = [0, 1, 2].map((c) => b0 * d.n[t[0] * 3 + c] + b1 * d.n[t[1] * 3 + c] + b2 * d.n[t[2] * 3 + c]);
            const l = Math.hypot(nn[0], nn[1], nn[2]) || 1, front = ar < 0;
            let q = (0.42 + 0.7 * Math.max(0, ((nn[0] * L.x + nn[1] * L.y + nn[2] * L.z) / l) * (front ? 1 : -1))) * (d.tex && !front ? 0.5 : 1), col = d.col;
            if (d.uv) {
              const uu = b0 * d.uv[t[0] * 2] + b1 * d.uv[t[1] * 2] + b2 * d.uv[t[2] * 2], vv = b0 * d.uv[t[0] * 2 + 1] + b1 * d.uv[t[1] * 2 + 1] + b2 * d.uv[t[2] * 2 + 1];
              const e = (Math.min(T - 1, Math.floor((1 - vv) * T)) * T + (((Math.floor(uu * T) % T) + T) % T)) * 4;
              col = [d.tex![e], d.tex![e + 1], d.tex![e + 2]];
            }
            zb[o] = z;
            for (let c = 0; c < 3; c++) img[o * 3 + c] = Math.min(255, col[c] * q);
          }
      }
  });
  return { img, tally };
}
