// The people inside the hand-built buildings (web/src/render/heroes/guests.bin): bodies of the crowd
// in poses of theirs, their skin and clothes a colour a corner from their own pictures. tools/heroes/guests.sh.
import * as THREE from 'three';
import { loadHumans, loadMoreKinds, type HumanKind } from '../../web/src/render/humans';

const w = window as any;
/** Lower body, arms, how far through the clip; sitting ones have their seat at 0. */
const POSES: [low: string, up: string, at: number][] = [
  ['idle', 'text', 0.4], ['idle', 'talk', 0.3], ['idle', 'carry', 0.4], ['idle', 'fold', 0.4], ['idle', 'bag', 0.4], ['idle', 'read', 0.4], ['idle', 'behind', 0.4], ['idle', 'pockets', 0.4], ['idle', 'talk', 0.7], ['idle', 'shelf', 0.5], ['idle', 'phone', 0.5], ['idle', 'idle', 0.3],
  ['sit', 'sit', 0.2], ['sit', 'text', 0.4], ['sit', 'read', 0.4], ['sit', 'talk', 0.4], ['sit', 'sit', 0.7], ['sit', 'phone', 0.5], ['sit', 'fold', 0.4], ['sit', 'talk', 0.8],
];
const WHO = ['m_casual', 'f_cardigan', 'm_oxford', 'f_suit', 'f_tied', 'm_knit', 'f_coat1', 'm_blazer', 'f_bangs', 'm_hood1', 'f_long', 'm_shirt', 'f_young', 'm_denim', 'f_mid', 'm_henley', 'f_knot', 'm_fringe', 'f_jacket', 'm_young'];

function pixels(r: THREE.WebGLRenderer, t: THREE.Texture) {
  const N = 1024, rt = new THREE.WebGLRenderTarget(N, N), s = new THREE.Scene(), c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), out = new Uint8Array(N * N * 4);
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: t } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = textureLod(t, u, 0.0); gl_FragColor.rgb = pow(gl_FragColor.rgb, vec3(1.0 / 2.2)); }' });
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
  r.setRenderTarget(rt);
  r.render(s, c);
  r.readRenderTargetPixels(rt, 0, 0, N, N, out);
  r.setRenderTarget(null);
  return (u: number, v: number) => {
    const x = Math.min(N - 1, Math.max(0, Math.floor((u - Math.floor(u)) * N))), y = Math.min(N - 1, Math.max(0, Math.floor((v - Math.floor(v)) * N))), o = (y * N + x) * 4;
    return [out[o], out[o + 1], out[o + 2], out[o + 3]];
  };
}

function bake(k: HumanKind, [low, up, at]: (typeof POSES)[number], tex: ReturnType<typeof pixels>) {
  const g = k.lods[k.lods.length - 1], pos = g.getAttribute('position'), nrm = g.getAttribute('normal'), uv = g.getAttribute('uv'), bn = g.getAttribute('aBones'), wt = g.getAttribute('aWeights'), ix = g.getIndex()!;
  const an = k.anim.image.data as Float32Array, row = (c: string) => (k.clipRow[c in k.clipRow ? c : 'idle'] + Math.floor(at * (k.clipFrames[c in k.clipRow ? c : 'idle'] - 1))) * k.nb * 12, lower = row(low), upper = row(up);
  // (a clip's bones stand where that clip's body does: the upper half is carried over to the lower one's back)
  const M = (at: number) => new THREE.Matrix4().set(...([...an.slice(at, at + 12), 0, 0, 0, 1] as Parameters<THREE.Matrix4['set']>)), carry = M(lower + 24).multiply(M(upper + 24).invert()), bone: number[][] = [];
  for (let B = 0; B < k.nb; B++) {
    const e = (B >= 3 && B <= 13 ? carry.clone().multiply(M(upper + B * 12)) : M(lower + B * 12)).elements;
    bone.push([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]]);
  }
  const P: number[][] = [], N: number[][] = [], C: number[][] = [], tris: number[] = [];
  let seat = 0;
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v), a = nrm.getX(v), b = nrm.getY(v), c = nrm.getZ(v), p = [0, 0, 0], q = [0, 0, 0];
    let head = 0, hand = 0;
    for (let j = 0; j < 4; j++) {
      const w = wt.getComponent(v, j), B = bn.getComponent(v, j);
      if (w <= 0) continue;
      const an = bone[B], m = 0;
      for (let r = 0; r < 3; r++) (p[r] += w * (an[m + r * 4] * x + an[m + r * 4 + 1] * y + an[m + r * 4 + 2] * z + an[m + r * 4 + 3])), (q[r] += w * (an[m + r * 4] * a + an[m + r * 4 + 1] * b + an[m + r * 4 + 2] * c));
      if (B === 5) head += w;
      if (B === 9 || B === 13) hand += w;
    }
    const t = tex(uv.getX(v), uv.getY(v)), e = k.eye.p;
    P.push(p), N.push(q);
    // 1 skin, 2 hair, 0 what they wear
    C.push([t[0], t[1], t[2], t[3], hand > 0.5 ? 1 : head > 0.5 ? (y > e.y + 0.045 || z < e.z - 0.085 ? 2 : 1) : 0]);
  }
  // the crowd's skin is brought to one mid tone in the game too (render/humans.ts); here its shade stays, half as deep
  const lin = (q: number) => (q / 255) ** 2.2, skin = C.filter((c) => c[4] === 1 && c[0] > c[2] * 1.15), mean = [0, 1, 2].map((r) => skin.reduce((s, c) => s + lin(c[r]), 0) / skin.length), tone = [206, 164, 140].map(lin);
  for (const c of C) {
    if (c[4] === 1) for (let r = 0; r < 3; r++) c[r] = Math.min(255, 255 * (tone[r] * Math.min(1.25, 0.5 + (0.5 * lin(c[r])) / mean[r])) ** (1 / 2.2));
    // (a corner's colour is a mean with the folds in it)
    else if (c[4] === 0) for (let r = 0; r < 3; r++) c[r] = Math.min(235, c[r] * 1.2 + 6);
  }
  if (low === 'sit') {
    const h = k.pivot(0);
    const m = lower;
    seat = an[m + 4] * h.x + an[m + 5] * h.y + an[m + 6] * h.z + an[m + 7] - 0.11;
  }
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)], u = (uv.getX(t[0]) + uv.getX(t[1]) + uv.getX(t[2])) / 3, v = (uv.getY(t[0]) + uv.getY(t[1]) + uv.getY(t[2])) / 3;
    if (tex(u, v)[3] > 90) tris.push(...t);
  }
  const map = new Map<number, number>(), use: number[] = [];
  for (const t of tris) if (!map.has(t)) map.set(t, use.length), use.push(t);
  const n = use.length, out = new DataView(new ArrayBuffer(8 + n * 13 + (n % 2 ? 1 : 0) + tris.length * 2));
  out.setUint32(0, n, true), out.setUint32(4, tris.length, true);
  use.forEach((v, i) => {
    for (let r = 0; r < 3; r++) {
      out.setInt16(8 + i * 6 + r * 2, Math.round((P[v][r] - (r === 1 ? seat : 0)) * 10000), true);
      out.setInt8(8 + n * 6 + i * 3 + r, Math.round(Math.max(-1, Math.min(1, N[v][r])) * 127));
      out.setUint8(8 + n * 9 + i * 3 + r, C[v][r]);
    }
    out.setUint8(8 + n * 12 + i, C[v][4]);
  });
  const o = 8 + n * 13 + (n % 2);
  tris.forEach((t, i) => out.setUint16(o + i * 2, map.get(t)!, true));
  return new Uint8Array(out.buffer);
}

(async () => {
  const r = new THREE.WebGLRenderer({ canvas: document.getElementById('view') as HTMLCanvasElement }), by = new Map<string, HumanKind>();
  const { hero, crowd } = (await loadHumans(r)) as unknown as { hero: HumanKind; crowd: HumanKind[] };
  for (const k of [hero, ...crowd]) by.set(k.variant, k);
  await loadMoreKinds(r, (k) => void by.set(k.variant, k));
  for (let i = 0; i < 600 && WHO.some((n) => by.has(n) && !(by.get(n) as any).ready); i++) await new Promise((f) => setTimeout(f, 50));
  const parts: Uint8Array[] = [];
  console.log('bodies', [...by.values()].map((k) => k.variant + ((k as any).ready ? '' : '?')).join(' '));
  POSES.forEach((p, i) => {
    const k = by.get(WHO[i]) ?? [...by.values()][i % by.size], b = bake(k, p, pixels(r, k.colour));
    parts.push(b);
    console.log(k.variant, p.join(' '), b.length);
  });
  const all8 = new Uint8Array(4 + parts.reduce((a, b) => a + b.length, 0));
  new DataView(all8.buffer).setUint32(0, parts.length, true);
  let o = 4;
  for (const b of parts) all8.set(b, o), (o += b.length);
  w.out = all8;
  w.ready = true;
})().catch((e) => (w.err = String(e.stack ?? e)));
