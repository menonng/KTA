// Street vehicles from CC-BY models -> one game-ready GLB (web/public/models/vehicles.glb).
//
// Per vehicle type (see vehicles.json):
//   * normalise: front = +Z, real length, centred on x/z, wheels on y = 0;
//   * split into body / glass / wheels (wheels found from the tyre contact
//     patches, each vertex carries its hub as _HUB = (y, z) for spinning);
//   * paint materials become a white swatch whose alpha marks paint (the game
//     multiplies it by the per-vehicle colour); every other material keeps its
//     texture or flat colour, all packed into one atlas (KTX2) per source;
//   * _MAT = (lamp emission, metal) per vertex;
//   * far LOD by meshoptimizer simplification.
// Node names: "<type>-<near|far>-<body|glass|wheels>".
// Usage: node build_vehicles.mjs <glb_dir> <out.glb>
//   <glb_dir> holds <uid>.glb (fetch_vehicles.sh downloads them).
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { NodeBasisEncoder } from 'ktx2-encoder';
import { flatten } from './flatten.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const [glbDir, outFile] = process.argv.slice(2);
const cfg = JSON.parse(readFileSync(join(here, 'vehicles.json'), 'utf8'));
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const basis = await new NodeBasisEncoder().init();

function encodeKTX2(rgba, w, h) {
  const enc = new basis.BasisEncoder();
  try {
    enc.setSliceSourceImage(0, rgba, w, h, 0);
    enc.setCreateKTX2File(true);
    enc.setDebug?.(false);
    enc.setMipGen(true);
    (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, true);
    enc.setUASTC(false);
    enc.setPerceptual(true);
    enc.setQualityLevel?.(200);
    const buf = new Uint8Array(w * h * 6 + 65536);
    const n = enc.encode(buf);
    if (!n) throw new Error('KTX2 encode failed');
    return buf.slice(0, n);
  } finally {
    enc.delete();
  }
}

const lin2srgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);

// ------------------------------------------------------------------ atlas
/** Packs source images and flat colour swatches into one RGBA atlas. */
async function buildAtlas(src, typeCfgs) {
  const { mats } = src;
  const paintRx = typeCfgs.map((t) => new RegExp(t.paint));
  const isPaint = (name) => paintRx.some((r) => r.test(name));
  const images = new Map(); // texture -> {w, h, px}
  for (const m of mats) {
    const t = m.getBaseColorTexture();
    if (!t || images.has(t) || isPaint(m.getName())) continue;
    let img = sharp(Buffer.from(t.getImage())).ensureAlpha();
    const meta = await img.metadata();
    const s = Math.min(1, 512 / Math.max(meta.width, meta.height));
    const w = Math.max(4, Math.round(meta.width * s)), h = Math.max(4, Math.round(meta.height * s));
    const px = new Uint8Array(await img.resize(w, h, { fit: 'fill' }).raw().toBuffer());
    images.set(t, { w, h, px });
  }
  // Per-material tinted copies are needed when one texture is used with different factors.
  const tiles = []; // {key, w, h, px}
  const tileOf = new Map(); // material index -> tile
  mats.forEach((m, mi) => {
    const t = m.getBaseColorTexture();
    const f = m.getBaseColorFactor();
    if (t && images.has(t)) {
      const key = `${images.get(t) === undefined}|${t.getName()}|${[...images.keys()].indexOf(t)}|${f.map((v) => v.toFixed(2))}`;
      let tile = tiles.find((x) => x.key === key);
      if (!tile) {
        const im = images.get(t);
        const px = new Uint8Array(im.px);
        const fs = f.slice(0, 3).map(lin2srgb);
        for (let i = 0; i < px.length; i += 4) {
          for (let k = 0; k < 3; k++) px[i + k] = Math.round(px[i + k] * fs[k]);
          px[i + 3] = 0;
        }
        tile = { key, w: im.w, h: im.h, px, image: true };
        tiles.push(tile);
      }
      tileOf.set(mi, tile);
    }
  });
  // Flat swatches: one 4x4 tile per colour (paint = white with alpha 255).
  const swatches = new Map();
  const swatch = (r, g, b, a) => {
    const key = `${r},${g},${b},${a}`;
    if (!swatches.has(key)) {
      const px = new Uint8Array(4 * 4 * 4);
      for (let i = 0; i < 16; i++) px.set([r, g, b, a], i * 4);
      const tile = { key, w: 4, h: 4, px, image: false };
      swatches.set(key, tile);
      tiles.push(tile);
    }
    return swatches.get(key);
  };
  const flatOf = (mi) => {
    const m = mats[mi];
    if (isPaint(m.getName())) return swatch(255, 255, 255, 255);
    const f = m.getBaseColorFactor().slice(0, 3).map((c) => Math.round(lin2srgb(c) * 255));
    return swatch(f[0], f[1], f[2], 0);
  };
  return { tiles, tileOf, flatOf, swatch, images };
}

function packAtlas(tiles) {
  const pad = 4;
  const imgs = tiles.filter((t) => t.image).sort((a, b) => b.h - a.h);
  const sw = tiles.filter((t) => !t.image);
  const W = 1024;
  // Shrink the images until everything fits in 1024 x 1024.
  let y = 0;
  for (const sc of [1, 0.8, 0.65, 0.5, 0.4, 0.32, 0.25]) {
    let x = 0, rowH = 0;
    y = 0;
    for (const t of imgs) {
      t.pw = Math.max(4, Math.round(t.w * sc));
      t.ph = Math.max(4, Math.round(t.h * sc));
      if (x + t.pw + pad * 2 > W) {
        x = 0;
        y += rowH;
        rowH = 0;
      }
      t.x = x + pad;
      t.y = y + pad;
      x += t.pw + pad * 2;
      rowH = Math.max(rowH, t.ph + pad * 2);
    }
    y += rowH;
    const swRows = Math.ceil(sw.length / (W / 8));
    if (y + swRows * 8 <= 1024) break;
  }
  // Swatches: 8 px cells (4 px colour + 2 px border on each side).
  let x = 0;
  for (const t of sw) {
    t.pw = t.w;
    t.ph = t.h;
    if (x + 8 > W) {
      x = 0;
      y += 8;
    }
    t.x = x + 2;
    t.y = y + 2;
    x += 8;
  }
  if (sw.length) y += 8;
  let H = 64;
  while (H < y) H *= 2;
  const px = new Uint8Array(W * H * 4);
  for (const t of tiles) {
    const p = t.image ? pad : 2;
    for (let j = -p; j < t.ph + p; j++) {
      const fj = Math.min(t.h - 1, Math.max(0, ((Math.min(t.ph - 1, Math.max(0, j)) + 0.5) * t.h) / t.ph - 0.5));
      for (let i = -p; i < t.pw + p; i++) {
        const fi = Math.min(t.w - 1, Math.max(0, ((Math.min(t.pw - 1, Math.max(0, i)) + 0.5) * t.w) / t.pw - 0.5));
        // Box-ish: average the 2x2 neighbourhood around the source point.
        const i0 = Math.floor(fi), j0 = Math.floor(fj), i1 = Math.min(t.w - 1, i0 + 1), j1 = Math.min(t.h - 1, j0 + 1);
        const ax = fi - i0, ay = fj - j0;
        const d = ((t.y + j) * W + t.x + i) * 4;
        for (let k = 0; k < 4; k++) {
          const v = (t.px[(j0 * t.w + i0) * 4 + k] * (1 - ax) + t.px[(j0 * t.w + i1) * 4 + k] * ax) * (1 - ay) + (t.px[(j1 * t.w + i0) * 4 + k] * (1 - ax) + t.px[(j1 * t.w + i1) * 4 + k] * ax) * ay;
          px[d + k] = Math.round(v);
        }
      }
    }
  }
  return { W, H, px };
}

// ------------------------------------------------------------------ geometry
const AXES = {
  '+z': (x, z) => [x, z],
  '-z': (x, z) => [-x, -z],
  '+x': (x, z) => [-z, x],
  '-x': (x, z) => [z, -x],
};

/** Build one vehicle type: returns { near: {body, glass, wheels}, far: {...} } as plain arrays. */
function buildType(name, t, src, atlas, packed) {
  const { mats, prims } = src;
  const rx = (s) => (s ? new RegExp(s) : null);
  const R = { paint: rx(t.paint), glass: rx(t.glass), lights: rx(t.lights), tyre: rx(t.tyre), metal: rx(t.metal), drop: rx(t.drop) };
  const rot = AXES[src.front];
  // Bounds after rotation.
  let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (const p of prims) {
    if (R.drop && R.drop.test(mats[p.mi]?.getName() ?? '')) continue;
    for (let i = 0; i < p.pos.length; i += 3) {
      const [x, z] = rot(p.pos[i], p.pos[i + 2]);
      const v = [x, p.pos[i + 1], z];
      for (let k = 0; k < 3; k++) {
        mn[k] = Math.min(mn[k], v[k]);
        mx[k] = Math.max(mx[k], v[k]);
      }
    }
  }
  const s = t.length / (mx[2] - mn[2]);
  const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2;
  const xf = (x0, y0, z0) => {
    const [x, z] = rot(x0, z0);
    return [(x - cx) * s * (t.widthScale ?? 1), (y0 - mn[1]) * s, (z - cz) * s];
  };
  const nf = (x0, y0, z0) => {
    const [x, z] = rot(x0, z0);
    const w = t.widthScale ?? 1;
    const l = Math.hypot(x / w, y0, z) || 1;
    return [x / w / l, y0 / l, z / l];
  };

  // Triangle soup with per-corner attributes.
  const tris = []; // {mi, p:[9], n:[9]|null, uv:[6]|null}
  for (const p of prims) {
    const mname = mats[p.mi]?.getName() ?? '';
    if (R.drop && R.drop.test(mname)) continue;
    const boxes = (t.dropBoxes ?? []).filter((b) => new RegExp(b.mat).test(mname));
    for (let i = 0; i < p.idx.length; i += 3) {
      // Maker badges (source coordinates, triangle centroid): cut out, or pressed flat onto
      // the panel (`flat`: [axis, value, normal]) where removing them would leave a hole.
      let flat = null;
      if (boxes.length) {
        const g = [0, 1, 2].map((k) => (p.pos[p.idx[i] * 3 + k] + p.pos[p.idx[i + 1] * 3 + k] + p.pos[p.idx[i + 2] * 3 + k]) / 3);
        const b = boxes.find((q) => g.every((v, k) => v >= q.min[k] && v <= q.max[k]));
        if (b && !b.flat) continue;
        if (b) flat = b.flat;
      }
      const P = [], N = p.nrm ? [] : null, U = p.uv ? [] : null;
      for (let c = 0; c < 3; c++) {
        const v = p.idx[i + c];
        const q = [p.pos[v * 3], p.pos[v * 3 + 1], p.pos[v * 3 + 2]];
        if (flat) q[flat[0]] = flat[1];
        P.push(...xf(q[0], q[1], q[2]));
        if (N) N.push(...(flat ? nf(...flat[2]) : nf(p.nrm[v * 3], p.nrm[v * 3 + 1], p.nrm[v * 3 + 2])));
        if (U) U.push(p.uv[v * 2], p.uv[v * 2 + 1]);
      }
      tris.push({ mi: p.mi, p: P, n: N, uv: U });
    }
  }

  // Filler panels (source coordinates, flat colour of material `mat`) behind removed badges.
  for (const f of t.fill ?? []) {
    const mi = mats.findIndex((m) => new RegExp(f.mat).test(m?.getName() ?? ''));
    if (mi < 0) throw new Error(`fill: no material ${f.mat}`);
    const c = f.quad.map((q) => xf(q[0], q[1], q[2]));
    const n = nf(...f.normal);
    for (const [a, b, d] of [[0, 1, 2], [0, 2, 3]]) tris.push({ mi, p: [...c[a], ...c[b], ...c[d]], n: [...n, ...n, ...n], uv: null });
  }

  // Wheels: tyre contact patches (lowest vertices) clustered by axle and side.
  const ground = [];
  for (const tr of tris) for (let c = 0; c < 3; c++) if (tr.p[c * 3 + 1] < 0.03) ground.push([tr.p[c * 3], tr.p[c * 3 + 2]]);
  const clusters = [];
  // Two-wheelers: one contact patch per wheel straddling x = 0 (clustered by z only).
  const two = !!t.two;
  for (const [x, z] of ground) {
    let cl = clusters.find((q) => (two || Math.sign(q.x) === Math.sign(x)) && Math.abs(q.z - z) < (two ? 0.35 : 0.6));
    if (!cl) clusters.push((cl = { x, z, n: 0, sx: 0, sz: 0, x0: x, x1: x, z0: z, z1: z }));
    cl.n++;
    cl.sx += x;
    cl.sz += z;
    cl.x0 = Math.min(cl.x0, x);
    cl.x1 = Math.max(cl.x1, x);
    cl.z0 = Math.min(cl.z0, z);
    cl.z1 = Math.max(cl.z1, z);
    cl.x = cl.sx / cl.n;
    cl.z = cl.sz / cl.n;
  }
  // Two-wheelers: the two largest patches (a side stand touching the ground is a small one).
  const picked = two ? clusters.sort((a, b) => b.n - a.n).slice(0, 2) : clusters.filter((c) => Math.abs(c.x) > 0.3);
  const wheels = picked.map((c) => {
    let r = t.wheelR ?? 0.32;
    if (R.tyre) {
      let top = 0;
      for (const tr of tris) {
        if (!R.tyre.test(mats[tr.mi]?.getName() ?? '')) continue;
        for (let k = 0; k < 3; k++) {
          const [x, y, z] = tr.p.slice(k * 3, k * 3 + 3);
          if ((two || Math.sign(x) === Math.sign(c.x)) && Math.abs(z - c.z) < (two ? 0.45 : 0.7)) top = Math.max(top, y);
        }
      }
      if (top > 0.3) r = top / 2;
    }
    if (two) return { x0: -0.09, x1: 0.09, y: r, z: (c.z0 + c.z1) / 2, r };
    return { x0: Math.min(c.x0, c.x1) - 0.04, x1: Math.max(c.x0, c.x1) + 0.04, y: r, z: (c.z0 + c.z1) / 2, r };
  });
  // Widen each wheel's x band to the tyre width seen in its cylinder.
  const inWheel = (x, y, z) => wheels.find((w) => (y - w.y) ** 2 + (z - w.z) ** 2 <= (w.r * 1.04) ** 2 && x >= w.x0 - 0.12 && x <= w.x1 + 0.12);

  const out = { body: [], glass: [], wheels: [] };
  const cnt = { body: 0, glass: 0, wheels: 0 };
  for (const tr of tris) {
    const m = mats[tr.mi];
    const mname = m?.getName() ?? '';
    const blend = m && m.getAlphaMode() === 'BLEND';
    let part = 'body';
    if ((R.glass && R.glass.test(mname)) || (blend && m.getBaseColorFactor()[3] < 0.5 && !R.lights?.test(mname))) part = 'glass';
    else {
      const ws = [0, 1, 2].map((c) => inWheel(tr.p[c * 3], tr.p[c * 3 + 1], tr.p[c * 3 + 2]));
      if (ws[0] && ws[0] === ws[1] && ws[1] === ws[2] && !/brake|caliper/i.test(mname)) {
        part = 'wheels';
        tr.hub = ws[0];
      }
    }
    // UVs into the atlas.
    let tile = atlas.tileOf.get(tr.mi);
    let uv = new Array(6);
    if (part === 'glass') uv.fill(0);
    else if (tile && tr.uv) {
      const us = [tr.uv[0], tr.uv[2], tr.uv[4]], vs = [tr.uv[1], tr.uv[3], tr.uv[5]];
      const du = Math.floor(Math.min(...us) + 1e-4), dv = Math.floor(Math.min(...vs) + 1e-4);
      if (Math.max(...us) - du <= 1.002 && Math.max(...vs) - dv <= 1.002) {
        for (let c = 0; c < 3; c++) {
          const u = Math.min(1, Math.max(0, us[c] - du)), v = Math.min(1, Math.max(0, vs[c] - dv));
          uv[c * 2] = (tile.x + u * (tile.pw - 1) + 0.5) / packed.W;
          uv[c * 2 + 1] = (tile.y + v * (tile.ph - 1) + 0.5) / packed.H;
        }
      } else {
        // Tiled across a texture edge: flat colour sampled at the centroid.
        const im = tile;
        const u = (((us[0] + us[1] + us[2]) / 3) % 1 + 1) % 1, v = (((vs[0] + vs[1] + vs[2]) / 3) % 1 + 1) % 1;
        const si = (Math.floor(v * (im.h - 1)) * im.w + Math.floor(u * (im.w - 1))) * 4;
        tile = null;
        const sw = atlas.swatch(im.px[si] & 0xf8, im.px[si + 1] & 0xf8, im.px[si + 2] & 0xf8, 0);
        if (sw.x === undefined) throw new Error('late swatch: rerun with prepass');
        for (let c = 0; c < 3; c++) {
          uv[c * 2] = (sw.x + 2) / packed.W;
          uv[c * 2 + 1] = (sw.y + 2) / packed.H;
        }
      }
    } else {
      const sw = atlas.flatOf(tr.mi);
      for (let c = 0; c < 3; c++) {
        uv[c * 2] = (sw.x + 2) / packed.W;
        uv[c * 2 + 1] = (sw.y + 2) / packed.H;
      }
    }
    const emit = R.lights && R.lights.test(mname) ? 1 : 0;
    const metal = (R.metal && R.metal.test(mname)) || (m && m.getMetallicFactor() > 0.6 && part !== 'glass') ? 1 : 0;
    out[part].push({ p: tr.p, n: tr.n, uv, mat: [emit, metal], hub: tr.hub ? [tr.hub.y, tr.hub.z] : [0, 0] });
    cnt[part]++;
  }
  if (t.taxiSign) out.body.push(...taxiSign(out.body, atlas, packed));
  const sk = [s * (t.widthScale ?? 1), s, s];
  const dims = [0, 1, 2].map((k) => ((mx[k] - mn[k]) * sk[k]).toFixed(2)).join(' x ');
  console.log(`${name.padEnd(9)} ${dims} m, wheels ${wheels.length} r=${wheels.map((w) => w.r.toFixed(2)).join('/')} z=${wheels.map((w) => w.z.toFixed(2)).join('/')}, tris body ${cnt.body} glass ${cnt.glass} wheels ${cnt.wheels}`);
  return { out, dims: [0, 1, 2].map((k) => (mx[k] - mn[k]) * sk[k]), wheels };
}

/** Roof sign of a Korean taxi: a lit box on the roof centre. */
function taxiSign(body, atlas, packed) {
  let top = 0;
  for (const tr of body) for (let c = 0; c < 3; c++) if (Math.abs(tr.p[c * 3]) < 0.25 && Math.abs(tr.p[c * 3 + 2] + 0.25) < 0.3) top = Math.max(top, tr.p[c * 3 + 1]);
  const box = (x0, x1, y0, y1, z0, z1, col, emit) => {
    const sw = atlas.swatch(...col, 0);
    const u = (sw.x + 2) / packed.W, v = (sw.y + 2) / packed.H;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const F = [[0, 3, 2, 1, [0, 0, -1]], [4, 5, 6, 7, [0, 0, 1]], [0, 4, 7, 3, [-1, 0, 0]], [1, 2, 6, 5, [1, 0, 0]], [3, 7, 6, 2, [0, 1, 0]]];
    const tris = [];
    for (const [a, b, c, d, n] of F) for (const q of [[a, b, c], [a, c, d]]) tris.push({ p: q.flatMap((i) => P[i]), n: [...n, ...n, ...n], uv: [u, v, u, v, u, v], mat: [emit, 0], hub: [0, 0] });
    return tris;
  };
  const y = top - 0.01;
  return [...box(-0.05, 0.05, y, y + 0.03, -0.45, -0.05, [40, 40, 42], 0), ...box(-0.24, 0.24, y + 0.03, y + 0.2, -0.36, -0.14, [250, 214, 70], 0.6)];
}

/** Far wheels: a 14-sided tyre with a grey rim disc on the outer face (64 triangles per wheel). */
function simpleWheels(wheels, atlas, packed) {
  const uvOf = (sw) => [(sw.x + 2) / packed.W, (sw.y + 2) / packed.H];
  const tyre = uvOf(atlas.swatch(28, 28, 30, 0)), rim = uvOf(atlas.swatch(120, 122, 126, 0));
  const tris = [];
  const N = 14;
  for (const w of wheels) {
    const out = Math.sign(w.x0 + w.x1) || 1;
    const xo = out > 0 ? w.x1 - 0.03 : w.x0 + 0.03, xi = out > 0 ? w.x0 + 0.03 : w.x1 - 0.03;
    const ring = (k, r) => [w.y + Math.cos((k / N) * Math.PI * 2) * r, w.z + Math.sin((k / N) * Math.PI * 2) * r];
    const tri = (p, n, uv) => tris.push({ p, n, uv: [...uv, ...uv, ...uv], mat: [0, 0], hub: [w.y, w.z] });
    for (let k = 0; k < N; k++) {
      const [ya, za] = ring(k, w.r), [yb, zb] = ring(k + 1, w.r);
      const nm = ring(k + 0.5, 1);
      const n = [0, nm[0] - w.y, nm[1] - w.z];
      // Tread.
      tri([xo, ya, za, xi, ya, za, xi, yb, zb], [...n, ...n, ...n], tyre);
      tri([xo, ya, za, xi, yb, zb, xo, yb, zb], [...n, ...n, ...n], tyre);
      // Outer face: rim disc inside a tyre ring; inner face plain.
      const [yc, zc] = ring(k, w.r * 0.62), [yd, zd] = ring(k + 1, w.r * 0.62);
      const no = [out, 0, 0], ni = [-out, 0, 0];
      const face = (x, nn, a, b, c, uv) => (out * nn[0] > 0 ? tri([x, ...a, x, ...b, x, ...c], [...nn, ...nn, ...nn], uv) : tri([x, ...a, x, ...c, x, ...b], [...nn, ...nn, ...nn], uv));
      face(xo, no, [ya, za], [yb, zb], [yd, zd], tyre);
      face(xo, no, [ya, za], [yd, zd], [yc, zc], tyre);
      face(xo, no, [w.y, w.z], [yc, zc], [yd, zd], rim);
      face(xi, ni, [w.y, w.z], [ya, za], [yb, zb], tyre);
    }
  }
  // Wind each triangle so its geometric normal agrees with the given one.
  for (const t of tris) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = t.p;
    const fx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), fy = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), fz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (fx * t.n[0] + fy * t.n[1] + fz * t.n[2] < 0) t.p = [ax, ay, az, cx, cy, cz, bx, by, bz];
  }
  return tris;
}

// ------------------------------------------------------------------ mesh ops
function weldTris(list, withHub) {
  const map = new Map();
  const pos = [], nrm = [], uv = [], mat = [], hub = [], idx = [];
  const needN = list.some((t) => !t.n);
  for (const t of list) {
    let n = t.n;
    if (!n || needN) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = t.p;
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      let fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      const l = Math.hypot(fx, fy, fz) || 1;
      if (!t.n) n = [fx / l, fy / l, fz / l, fx / l, fy / l, fz / l, fx / l, fy / l, fz / l];
    }
    for (let c = 0; c < 3; c++) {
      const key = [...t.p.slice(c * 3, c * 3 + 3).map((v) => v.toFixed(4)), ...n.slice(c * 3, c * 3 + 3).map((v) => v.toFixed(2)), t.uv[c * 2].toFixed(5), t.uv[c * 2 + 1].toFixed(5), t.mat[0], t.mat[1], ...(withHub ? t.hub.map((v) => v.toFixed(3)) : [])].join(',');
      let i = map.get(key);
      if (i === undefined) {
        i = pos.length / 3;
        map.set(key, i);
        pos.push(...t.p.slice(c * 3, c * 3 + 3));
        nrm.push(...n.slice(c * 3, c * 3 + 3));
        uv.push(t.uv[c * 2], t.uv[c * 2 + 1]);
        mat.push(...t.mat);
        hub.push(...t.hub);
      }
      idx.push(i);
    }
  }
  // Drop degenerate triangles left by welding.
  const I = [];
  for (let i = 0; i < idx.length; i += 3) if (idx[i] !== idx[i + 1] && idx[i + 1] !== idx[i + 2] && idx[i] !== idx[i + 2]) I.push(idx[i], idx[i + 1], idx[i + 2]);
  return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), uv: new Float32Array(uv), mat: new Float32Array(mat), hub: new Float32Array(hub), idx: new Uint32Array(I) };
}

function simplifyMesh(m, ratio, err) {
  if (m.idx.length < 300 || ratio >= 1) return m;
  const target = Math.max(36, Math.floor((m.idx.length / 3) * ratio) * 3);
  // Regular (seam-preserving) simplification only: the sloppy one smears atlas UVs across swatches.
  const [I] = MeshoptSimplifier.simplify(m.idx, m.pos, 3, target, err, []);
  return { ...m, idx: I };
}

// ------------------------------------------------------------------ main
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('vehicles');
doc.getRoot().setDefaultScene(scene);
const glassMat = doc.createMaterial('glass').setBaseColorFactor([0.16, 0.19, 0.22, 0.6]).setAlphaMode('BLEND').setRoughnessFactor(0.05);
const sources = {};
const credits = [];
for (const [sname, sc] of Object.entries(cfg.sources)) {
  const types = Object.entries(cfg.types).filter(([, t]) => t.src === sname);
  if (!types.length) continue;
  const f = await flatten(join(glbDir, `${sc.uid}.glb`));
  f.front = sc.front;
  const atlas = await buildAtlas(f, types.map(([, t]) => t));
  // Pre-register swatches for every flat material and centroid fallback colour, then pack.
  f.mats.forEach((_, mi) => {
    if (!atlas.tileOf.has(mi)) atlas.flatOf(mi);
  });
  for (const p of f.prims) {
    const tile = atlas.tileOf.get(p.mi);
    if (!tile || !p.uv) continue;
    for (let i = 0; i < p.idx.length; i += 3) {
      const us = [0, 1, 2].map((c) => p.uv[p.idx[i + c] * 2]), vs = [0, 1, 2].map((c) => p.uv[p.idx[i + c] * 2 + 1]);
      const du = Math.floor(Math.min(...us) + 1e-4), dv = Math.floor(Math.min(...vs) + 1e-4);
      if (Math.max(...us) - du <= 1.002 && Math.max(...vs) - dv <= 1.002) continue;
      const u = (((us[0] + us[1] + us[2]) / 3) % 1 + 1) % 1, v = (((vs[0] + vs[1] + vs[2]) / 3) % 1 + 1) % 1;
      const si = (Math.floor(v * (tile.h - 1)) * tile.w + Math.floor(u * (tile.w - 1))) * 4;
      atlas.swatch(tile.px[si] & 0xf8, tile.px[si + 1] & 0xf8, tile.px[si + 2] & 0xf8, 0);
    }
  }
  atlas.swatch(40, 40, 42, 0);
  atlas.swatch(250, 214, 70, 0);
  atlas.swatch(28, 28, 30, 0);
  atlas.swatch(120, 122, 126, 0);
  const packed = packAtlas(atlas.tiles);
  const tex = doc.createTexture(`${sname}_atlas`).setImage(encodeKTX2(packed.px, packed.W, packed.H)).setMimeType('image/ktx2').setURI(`${sname}.ktx2`);
  const bodyMat = doc.createMaterial(`${sname}_body`).setBaseColorTexture(tex).setRoughnessFactor(0.6).setMetallicFactor(0);
  sources[sname] = { f, atlas, packed, tex, bodyMat };
  credits.push(`- "${sc.title}" by ${sc.author} - https://sketchfab.com/3d-models/${sc.uid} - CC BY 4.0`);
  console.log(`atlas ${sname}: ${packed.W}x${packed.H}, ${atlas.tiles.length} tiles`);
  for (const [tname, t] of types) {
    const { out, dims, wheels } = buildType(tname, t, f, atlas, packed);
    // Triangle budgets: near (within ~35 m) body 9k / wheels 2.4k, far body 1.8k / wheels 400.
    const full = { body: weldTris(out.body), glass: weldTris(out.glass), wheels: weldTris(out.wheels, true) };
    const budget = (m, n, err) => simplifyMesh(m, Math.min(1, n / (m.idx.length / 3)), err);
    const lods = {
      near: { body: budget(full.body, 9000, 0.004), glass: full.glass, wheels: budget(full.wheels, 2400, 0.006) },
      far: { body: budget(full.body, 1800, 0.03), glass: budget(full.glass, 160, 0.03), wheels: weldTris(simpleWheels(wheels, atlas, packed), true) },
    };
    for (const [lod, parts] of Object.entries(lods)) {
      for (const [part, m] of Object.entries(parts)) {
        if (!m.idx.length) continue;
        const prim = doc.createPrimitive()
          .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(m.pos).setBuffer(buffer))
          .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(m.nrm).setBuffer(buffer))
          .setIndices(doc.createAccessor().setType('SCALAR').setArray(m.pos.length / 3 > 65535 ? m.idx : Uint16Array.from(m.idx)).setBuffer(buffer))
          .setMaterial(part === 'glass' ? glassMat : bodyMat);
        if (part !== 'glass') {
          prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(m.uv).setBuffer(buffer));
          prim.setAttribute('_MAT', doc.createAccessor().setType('VEC2').setArray(m.mat).setBuffer(buffer));
        }
        if (part === 'wheels') prim.setAttribute('_HUB', doc.createAccessor().setType('VEC2').setArray(m.hub).setBuffer(buffer));
        const mesh = doc.createMesh(`${tname}-${lod}-${part}`).addPrimitive(prim);
        const node = doc.createNode(`${tname}-${lod}-${part}`).setMesh(mesh);
        node.setExtras({ dims, wheels: wheels.map((w) => [w.y, w.z]), rimShade: t.rimShade ?? 1 });
        scene.addChild(node);
        if (lod === 'near' && part === 'body') console.log(`  ${tname}: near ${m.idx.length / 3}+${lods.near.wheels.idx.length / 3} tris, far ${lods.far.body.idx.length / 3}+${lods.far.wheels.idx.length / 3}`);
      }
    }
  }
}
doc.createExtension(KHRTextureBasisu).setRequired(true);
await doc.transform(quantize({ pattern: /^(POSITION|NORMAL|TEXCOORD_0)$/, quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const glb = await io.writeBinary(doc);
writeFileSync(outFile, glb);
writeFileSync(
  join(here, '../../../web/public/licenses/vehicles-CREDITS.txt'),
  'Street vehicle models used in KTA (web/public/models/vehicles.glb), all licensed under\nCreative Commons Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/).\nChanges: scaled to real dimensions, re-oriented, split into body / glass / wheels,\ntextures packed into one atlas per model, triangle count reduced, taxi roof sign added.\n\n' + credits.join('\n') + '\n',
);
console.log(`wrote ${outFile} ${(glb.byteLength / 1024).toFixed(0)} KB`);
