// Surface detail for every material that would otherwise be a flat colour (vertex-coloured street
// kit, car trim, signal housings, sign cabinets...). One tileable RGBA texture carries four
// material patterns, one per channel:
//   R painted metal  — orange-peel, brush marks, scratches and chipped spots
//   G concrete/stone — aggregate speckle, pores, trowel mottling
//   B plastic/rubber — fine grain, mould mottling, scuffs
//   A wood/fabric    — warped grain stripes / weave
// The shader samples it triplanar in world space and picks the pattern from the surface colour
// (saturated or metallic → paint, light and grey → concrete, dark → rubber, brown → wood) unless a
// material asks for one kind. Albedo and roughness both follow the pattern, so nothing reads as a
// flat polygon any more.
import * as THREE from 'three';

const N = 256;
let shared: THREE.DataTexture | null = null;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Tileable value noise (period N) with octaves. */
function fbm(seed: number, base: number, oct: number, gain = 0.5): Float32Array {
  const out = new Float32Array(N * N);
  let amp = 1, tot = 0, f = base;
  for (let o = 0; o < oct; o++) {
    const r = rng(seed * 31 + o * 7);
    const g = new Float32Array(f * f);
    for (let i = 0; i < g.length; i++) g[i] = r();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const gx = (x / N) * f, gy = (y / N) * f;
      const x0 = Math.floor(gx), y0 = Math.floor(gy);
      const tx = gx - x0, ty = gy - y0;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = g[(y0 % f) * f + (x0 % f)], b = g[(y0 % f) * f + ((x0 + 1) % f)];
      const c = g[((y0 + 1) % f) * f + (x0 % f)], d = g[((y0 + 1) % f) * f + ((x0 + 1) % f)];
      out[y * N + x] += amp * (a + (b - a) * sx + (c - a + (a - b + d - c) * sx) * sy);
    }
    tot += amp;
    amp *= gain;
    f *= 2;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function stamp(ch: Float32Array, cx: number, cy: number, rad: number, v: number) {
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    const d = Math.hypot(dx, dy) / rad;
    if (d > 1) continue;
    const i = (((cy + dy) % N + N) % N) * N + (((cx + dx) % N + N) % N);
    ch[i] += v * (1 - d * d);
  }
}

function line(ch: Float32Array, x0: number, y0: number, x1: number, y1: number, v: number) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + ((x1 - x0) * k) / n), y = Math.round(y0 + ((y1 - y0) * k) / n);
    ch[((y % N + N) % N) * N + ((x % N + N) % N)] += v;
  }
}

function build(): THREE.DataTexture {
  const r = rng(97);
  // R: paint
  const peel = fbm(3, 32, 2);
  const mott = fbm(5, 4, 3);
  const paint = new Float32Array(N * N);
  for (let i = 0; i < paint.length; i++) paint[i] = 0.5 + (peel[i] - 0.5) * 0.35 + (mott[i] - 0.5) * 0.25;
  for (let k = 0; k < 26; k++) {
    const x = r() * N, y = r() * N, a = r() * Math.PI, l = 8 + r() * 40;
    line(paint, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.35);
  }
  for (let k = 0; k < 9; k++) stamp(paint, Math.floor(r() * N), Math.floor(r() * N), 2 + Math.floor(r() * 4), -0.45);
  // G: concrete
  const cf = fbm(11, 8, 4);
  const conc = new Float32Array(N * N);
  for (let i = 0; i < conc.length; i++) conc[i] = 0.5 + (cf[i] - 0.5) * 0.7;
  for (let k = 0; k < 2600; k++) {
    const i = Math.floor(r() * N * N);
    conc[i] += r() < 0.5 ? -0.3 : 0.22;
  }
  for (let k = 0; k < 140; k++) stamp(conc, Math.floor(r() * N), Math.floor(r() * N), 1, -0.35);
  // B: plastic / rubber
  const pg = fbm(17, 64, 2);
  const pm = fbm(19, 6, 2);
  const plast = new Float32Array(N * N);
  for (let i = 0; i < plast.length; i++) plast[i] = 0.5 + (pg[i] - 0.5) * 0.22 + (pm[i] - 0.5) * 0.3;
  for (let k = 0; k < 18; k++) {
    const x = r() * N, y = r() * N, a = r() * Math.PI, l = 4 + r() * 18;
    line(plast, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 0.2);
  }
  // A: wood grain (rows along x, warped)
  const warp = fbm(23, 4, 3);
  const fine = fbm(29, 64, 1);
  const wood = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    const g = Math.sin(((y + warp[i] * 40) / N) * Math.PI * 2 * 18);
    wood[i] = 0.5 + g * 0.16 + (fine[i] - 0.5) * 0.2 + (warp[i] - 0.5) * 0.2;
  }
  const data = new Uint8Array(N * N * 4);
  const q = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let i = 0; i < N * N; i++) {
    data[i * 4] = q(paint[i]);
    data[i * 4 + 1] = q(conc[i]);
    data[i * 4 + 2] = q(plast[i]);
    data[i * 4 + 3] = q(wood[i]);
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
}

export function detailTexture() {
  return (shared ??= build());
}

export type DetailKind = 'auto' | 'paint' | 'concrete' | 'plastic' | 'wood';
const FIXED: Record<Exclude<DetailKind, 'auto'>, [number, number, number, number]> = {
  paint: [1, 0, 0, 0],
  concrete: [0, 1, 0, 0],
  plastic: [0, 0, 1, 0],
  wood: [0, 0, 0, 1],
};

/**
 * Cache key of what a material already had before a patch is chained on: its own key, or, when it
 * has none (three's default is the source text of onBeforeCompile, which after chaining would be
 * the patch's own text for every material), the source of the previous onBeforeCompile.
 */
export function prevKeyOf(m: THREE.Material): string {
  const own = m.customProgramCacheKey;
  if (own !== THREE.Material.prototype.customProgramCacheKey) return own.call(m);
  return m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile ? '' : m.onBeforeCompile.toString();
}

/**
 * Give a flat-coloured material a material texture. `scale` = texture repeats per metre,
 * `amount` scales the albedo / roughness modulation. Chains with any existing onBeforeCompile.
 */
export function detail<M extends THREE.MeshStandardMaterial>(m: M, opts: { kind?: DetailKind; scale?: number; amount?: number } = {}): M {
  const kind = opts.kind ?? 'auto';
  const scale = opts.scale ?? 1.6;
  const amount = opts.amount ?? 1;
  const prev = m.onBeforeCompile;
  const prevKey = prevKeyOf(m);
  // scale, amount and the fixed pattern are uniforms: every material of one kind (auto / fixed)
  // over the same base shares one program
  const uDt = { value: new THREE.Vector2(scale, amount) };
  const uDtW = { value: new THREE.Vector4(...(kind === 'auto' ? [0, 0, 0, 0] : FIXED[kind])) };
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r);
    s.uniforms.tDetail = { value: detailTexture() };
    s.uniforms.uDt = uDt;
    s.uniforms.uDtW = uDtW;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDtP;\nvarying vec3 vDtN;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        {
          vec4 dp = vec4(transformed, 1.0);
          vec3 dn = objectNormal;
          #ifdef USE_INSTANCING
            dp = instanceMatrix * dp;
            dn = mat3(instanceMatrix) * dn;
          #endif
          vDtP = (modelMatrix * dp).xyz;
          vDtN = normalize(mat3(modelMatrix) * dn);
        }`,
      );
    const weights =
      kind === 'auto'
        ? `
        vec3 dc = diffuseColor.rgb;
        float dl = dot(dc, vec3(0.299, 0.587, 0.114));
        float dmx = max(dc.r, max(dc.g, dc.b)), dmn = min(dc.r, min(dc.g, dc.b));
        float ds = (dmx - dmn) / (dmx + 1e-3);
        float met = clamp(metalness * 2.0, 0.0, 1.0);
        float wP = max(smoothstep(0.18, 0.4, ds), met);
        float wW = smoothstep(0.2, 0.45, ds) * step(dc.b, dc.g) * step(dc.g, dc.r) * (1.0 - smoothstep(0.35, 0.6, dl)) * (1.0 - met);
        float wR = (1.0 - smoothstep(0.05, 0.16, dl)) * (1.0 - wP);
        float wC = smoothstep(0.25, 0.55, dl) * (1.0 - smoothstep(0.1, 0.25, ds)) * (1.0 - met);
        vec4 dW = vec4(wP * (1.0 - wW), wC, wR + 0.15, wW * 1.5);
        dW /= dot(dW, vec4(1.0));`
        : `vec4 dW = uDtW;`;
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDtP;\nvarying vec3 vDtN;\nuniform sampler2D tDetail;\nuniform vec2 uDt;\nuniform vec4 uDtW;\nfloat gDetail = 0.5;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        #ifdef KTEX
        if (ktOn < 0.5)
        #endif
        {
          vec3 bw = pow(abs(normalize(vDtN)), vec3(4.0));
          bw /= (bw.x + bw.y + bw.z);
          vec3 P = vDtP * uDt.x;
          vec4 dt = texture2D(tDetail, P.zy) * bw.x + texture2D(tDetail, P.xz) * bw.y + texture2D(tDetail, P.xy) * bw.z;
          ${weights}
          gDetail = dot(dt, dW);
          diffuseColor.rgb *= clamp(1.0 + (gDetail - 0.5) * 0.9 * uDt.y, 0.4, 1.5);
        }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (0.5 - gDetail) * 0.5 * uDt.y, 0.04, 1.0);`,
      );
  };
  m.customProgramCacheKey = () => `${prevKey}|detail-${kind === 'auto' ? 'a' : 'f'}`;
  return m;
}
