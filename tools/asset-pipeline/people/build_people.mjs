// People from the Microsoft Rocketbox avatar library (MIT): photo-textured,
// dressed game characters on a shared 3ds Max Biped skeleton (one skeleton
// for all men, one for all women), moved by the clips of people/clips.mjs.
//
//   node people/build_people.mjs <extract.json> <Rocketbox root> <models out> <textures out>
//
// extract.json comes from people/extract_fbx.mjs. Every output "variant" is
// made from a base avatar plus optional edits:
//   head:     replace the head + hair with another avatar's (same skeleton,
//             same bind pose, so no fitting is needed) -- used to give the
//             Seoul crowd East Asian faces and the protagonist his own head.
//   skin:     move the body texture's skin (hands, bare arms/legs) to the
//             head donor's skin tone (Lab mean/deviation transfer).
//   recolor:  repaint garments matched by hue (e.g. a blue tank top to white),
//             keeping the photo texture's folds and weave.
// Textures are packed per variant into one atlas (body 2:1 over head + hair),
// colour sRGB with hair alpha, normal map RG + specular in B. Bones collapse
// to the 20-bone game skeleton; LODs come from meshoptimizer.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, basename } from 'node:path';
import { gzipSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { MeshoptSimplifier } from 'meshoptimizer';
import { NodeBasisEncoder } from 'ktx2-encoder';
import { BONES, BI, PARENT } from '../humans/skeleton.mjs';
import { rodrigues } from '../humans/motion.mjs';
import { v3, m3 } from '../humans/math.mjs';
import { buildClips, soleOf, hipsOf } from './clips.mjs';
import { footProfile } from './gait.mjs';
import { rasterUV, dilate } from '../humans/bake.mjs';
import { addPadding, paintCoat } from './padding.mjs';
import { shortHair } from './hair.mjs';
import { eastAsianFace, eyeTransplant } from './face_ea.mjs';

const [EXTRACT, RB, OUT, TEX] = process.argv.slice(2);
if (!TEX) throw new Error('usage: node people/build_people.mjs <extract.json> <Rocketbox root> <models out> <textures out>');
const HERE = dirname(fileURLToPath(import.meta.url));
const WORK = join(dirname(EXTRACT), 'people-work');
mkdirSync(WORK, { recursive: true });
mkdirSync(OUT, { recursive: true });
mkdirSync(TEX, { recursive: true });
await MeshoptSimplifier.ready;
const basis = await new NodeBasisEncoder().init();
const FAST = !!process.env.FAST;
// SKIP_TEX=1: keep the existing texture files (geometry, skin weights and motion only).
const SKIP_TEX_ALL = !!process.env.SKIP_TEX;
// PAINT=a,b: paint textures only for these variants (the others keep their files).
const PAINT = process.env.PAINT ? process.env.PAINT.split(',') : null;
const skipTex = (name) => SKIP_TEX_ALL || (PAINT !== null && !PAINT.includes(name));

// ------------------------------------------------------------------ variants
// Crowd: Seoul in late November -- office workers in suits, hoodies and jackets,
// with East Asian faces (Male_Adult_09 for men; women keep dark-haired heads
// with their skin moved towards East Asian tones).
const ASIAN_M = 'Adults/Male_Adult_09';
const HAIR_CUT = { [ASIAN_M]: (p) => p[1] < 1.615 && p[2] < -0.075 };
// Heads restyled with a short men's cut (hair.mjs) in place of their tied-back hair.
const SHORT_HAIR = new Set([ASIAN_M]);
const ASIAN_F_YOUNG = 'Professions/Sports_Female_02';
const ASIAN_F_MID = 'Professions/Business_Female_03';
// Library heads that already have East Asian faces (no eye-region transplant).
const ASIAN_OWN = new Set([ASIAN_M, ASIAN_F_YOUNG, ASIAN_F_MID, 'Adults/Female_Adult_03', 'Adults/Female_Adult_11']);
// Second East Asian male eye-region donor (variety across the crowd).
const ASIAN_M2 = 'Professions/Business_Male_02';
// tone: keep the avatar's own head but move skin to the reference avatar's skin, darken irises and hair.
const VARIANTS = {
  // Protagonist (own design): white ribbed tank top, grey-green jeans and sneakers from
  // Male_Adult_09's legs, a softer resting face.
  hero: {
    base: 'Professions/Sports_Male_04', head: 'Adults/Male_Adult_12', skin: true, tex: 2048, soften: 1, dropNeck: -0.05, smoothGarment: 25, shoulder: 0.026,
    recolor: [{ hue: [190, 250], minSat: 0.2, to: [238, 236, 230], rib: 6, trim: 0.3 }],
    legs: 'Adults/Male_Adult_09', legsRecolor: { hue: [185, 250], minSat: 0.08, to: [104, 114, 104] },
  },
  m_suit1: { base: 'Professions/Business_Male_01', head: ASIAN_M, skin: true, tex: 768, sex: 'm' },
  m_suit2: { base: 'Professions/Business_Male_02', tone: ASIAN_M, tex: 768, sex: 'm', darkHairHead: 'all' },
  m_shirt: { base: 'Professions/Business_Male_06', tone: ASIAN_M, tex: 768, sex: 'm', darkHairHead: 'all' },
  m_hood1: { base: 'Adults/Male_Adult_04', head: ASIAN_M, skin: true, tex: 768, sex: 'm' },
  m_blazer: { base: 'Adults/Male_Adult_07', tone: ASIAN_M, tex: 768, sex: 'm', eyes: ASIAN_M2, darkHairHead: 'all' },
  m_casual: { base: 'Adults/Male_Adult_09', tex: 768, sex: 'm' },
  f_jacket: { base: 'Adults/Female_Adult_05', head: ASIAN_F_YOUNG, skin: true, tex: 768, sex: 'f' },
  f_hood: { base: 'Adults/Female_Adult_12', head: ASIAN_F_YOUNG, skin: true, tex: 768, sex: 'f' },
  f_coat1: { base: 'Adults/Female_Adult_07', head: ASIAN_F_MID, skin: true, tex: 768, sex: 'f' },
  f_coat2: { base: 'Adults/Female_Adult_11', tone: ASIAN_F_YOUNG, tex: 768, sex: 'f' },
  f_suit: { base: 'Professions/Business_Female_04', head: ASIAN_F_YOUNG, skin: true, tex: 768, sex: 'f' },
  f_cardigan: { base: 'Adults/Female_Adult_14', head: ASIAN_F_MID, skin: true, tex: 768, sex: 'f' },
  f_mid: { base: 'Professions/Business_Female_03', tex: 768, sex: 'f' },
  // Young adults (own East Asian faces in the library).
  f_young: { base: 'Adults/Female_Adult_03', tex: 768, sex: 'f', style: 'young', shape: -0.008 },
  m_young: { base: 'Adults/Male_Adult_10', tone: ASIAN_M, tex: 768, sex: 'm', darkHairHead: 'all', style: 'young', shape: -0.006 },
  // Heavier builds (body inflated along its normals: belly most, arms least).
  m_heavy1: { base: 'Adults/Male_Adult_07', tone: ASIAN_M, tex: 768, sex: 'm', darkHairHead: 'all', style: 'heavy', shape: 0.038 },
  m_heavy2: { base: 'Professions/Business_Male_06', tone: ASIAN_M, tex: 768, sex: 'm', eyes: ASIAN_M2, darkHairHead: 'all', style: 'heavy', shape: 0.03 },
  f_heavy1: { base: 'Adults/Female_Adult_14', head: ASIAN_F_MID, skin: true, tex: 768, sex: 'f', style: 'heavy', shape: 0.03 },
  // Older people: their own older faces with East Asian colouring and grey hair, stooped, slower.
  m_old1: { base: 'Professions/Business_Male_07', tone: ASIAN_M, tex: 768, sex: 'm', style: 'old', greyHair: 0.75 },
  m_old2: { base: 'Adults/Male_Adult_03', tone: ASIAN_M, tex: 768, sex: 'm', eyes: ASIAN_M2, style: 'old', greyHair: 0.8, shape: 0.012 },
  m_old3: { base: 'Professions/Gardener_Male_01', tone: ASIAN_M, tex: 768, sex: 'm', style: 'old', greyHair: 0.7 },
  f_old1: { base: 'Professions/Business_Female_02', tone: ASIAN_F_MID, tex: 768, sex: 'f', style: 'old', greyHair: 0.75, shape: 0.012 },
  // eyes: null -- the right-eye transplant lands off the lid on this head (shape morph only)
  f_old2: { base: 'Adults/Female_Adult_02', tone: ASIAN_F_MID, tex: 768, sex: 'f', style: 'old', greyHair: 0.65, eyes: null },
  f_old3: { base: 'Professions/Business_Female_03', tex: 768, sex: 'f', style: 'old', greyHair: 0.6, shape: 0.01 },
  // Children.
  c_m1: { base: 'Children/Male_Child_01', tex: 768, sex: 'm', style: 'child' },
  // Male_Child_02 keeps his own (darker) skin: tone transfer took his clothes and hair for skin.
  c_m2: { base: 'Children/Male_Child_02', tex: 768, sex: 'm', style: 'child', eth: 'other' },
  // Female_Child_02 (headscarf) stays as she is: a visitor's child; no tone or hair changes.
  // eth 'other': kept for the foreign-visitor districts (Itaewon, Myeongdong); the crowd of a
  // region draws them only by its foreign share (Hongdae: none). Everyone else is East Asian.
  c_f2: { base: 'Children/Female_Child_02', tex: 768, sex: 'f', style: 'child', eth: 'other' },
  c_f1: { base: 'Children/Female_Child_01', tone: 'Children/Male_Child_01', tex: 768, sex: 'f', style: 'child', darkHairHead: true },
  // 롱패딩 (long padded coats): black is by far the most common, then cream and navy.
  m_padding: { base: 'Adults/Male_Adult_04', head: ASIAN_M, skin: true, tex: 768, sex: 'm', padding: { colour: [26, 27, 29], hem: 0.4 } },
  f_padding: { base: 'Adults/Female_Adult_05', head: ASIAN_F_YOUNG, skin: true, tex: 768, sex: 'f', padding: { colour: [24, 25, 27], hem: 0.34 } },
  f_padding2: { base: 'Adults/Female_Adult_12', head: ASIAN_F_YOUNG, skin: true, tex: 768, sex: 'f', padding: { colour: [206, 198, 182], hem: 0.36 } },
};
// The second set (SET=b): more faces and bodies for the crowd, in files of their own
// (people_b.json / people_b.binz / people_b_anim.binz) that the game fetches after the first
// frames (render/humans.ts loadMoreKinds). Everyone here has a head no one in the first set has,
// or one that only a single body of it wears.
//   head + tone: the head of another avatar, moved to East Asian colouring as an own head is
//   (skin, irises, hair, eye region), the body's skin following.
//   Hair keeps the library's dark to mid brown, and the skin transfer is kept off it (hairGuard).
//   Blonde heads were tried and left out: dyed, the painted nape and the eye under a fringe go wrong.
//   eyes: null where the eye-region transplant lands off a lid (see f_old2).
const SECOND = {
  f_long: { base: 'Adults/Female_Adult_08', tone: ASIAN_F_YOUNG, tex: 768, sex: 'f', style: 'young' },
  f_bangs: { base: 'Adults/Female_Adult_17', head: 'Adults/Female_Adult_12', tone: ASIAN_F_YOUNG, eyes: null, tex: 768, sex: 'f', style: 'young' },
  f_knot: { base: 'Adults/Female_Adult_15', head: 'Adults/Female_Adult_11', skin: true, tex: 768, sex: 'f' },
  f_tied: { base: 'Adults/Female_Adult_01', head: 'Professions/Medical_Female_02', tone: ASIAN_F_YOUNG, eyes: null, recolor: [{ hue: [320, 360], minSat: 0.2, to: [98, 112, 134] }], tex: 768, sex: 'f', style: 'young' },
  f_bun: { base: 'Adults/Female_Adult_04', head: 'Adults/Female_Adult_07', tone: ASIAN_F_YOUNG, eyes: null, tex: 768, sex: 'f', style: 'young' },
  m_knit: { base: 'Adults/Male_Adult_02', head: ASIAN_M2, skin: true, tex: 768, sex: 'm', style: 'young' },
  m_fringe: { base: 'Adults/Male_Adult_17', head: 'Adults/Male_Adult_01', tone: ASIAN_M, tex: 768, sex: 'm', style: 'young' },
  m_denim: { base: 'Adults/Male_Adult_12', head: 'Professions/Business_Male_01', tone: ASIAN_M, tex: 768, sex: 'm', style: 'young' },
  m_henley: { base: 'Adults/Male_Adult_06', head: 'Adults/Male_Adult_02', tone: ASIAN_M, tex: 768, sex: 'm' },
  m_tee: { base: 'Adults/Male_Adult_20', head: 'Adults/Male_Adult_10', tone: ASIAN_M, tex: 768, sex: 'm', style: 'young' },
  m_oxford: { base: 'Adults/Male_Adult_08', head: 'Professions/Business_Male_03', tone: ASIAN_M, tex: 768, sex: 'm' },
  // Visitors, as the library has them (drawn by the region's foreign share only).
  f_visit1: { base: 'Adults/Female_Adult_01', tex: 768, sex: 'f', style: 'young', eth: 'other' },
  f_visit2: { base: 'Adults/Female_Party_02', tex: 768, sex: 'f', eth: 'other' },
  m_visit1: { base: 'Adults/Male_Adult_16', tex: 768, sex: 'm', style: 'young', eth: 'other' },
  m_visit2: { base: 'Adults/Male_Adult_06', tex: 768, sex: 'm', eth: 'other' },
};
const SET = process.env.SET ?? 'a';
const SUFFIX = SET === 'a' ? '' : '_' + SET;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

// ------------------------------------------------------------------ input
const extract = JSON.parse(readFileSync(EXTRACT, 'utf8'));
const dec = (a) => {
  const b = Buffer.from(a.data, 'base64');
  const T = globalThis[a.type];
  return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const KIND = { body: 0, head: 1, hair: 2 };

/** Biped bone -> game bone. */
function gameBone(name) {
  const n = name.replace(/^Bip01_?/, '');
  const side = /(^|_)L(_|$)/.test(n) ? 'L' : /(^|_)R(_|$)/.test(n) ? 'R' : '';
  if (n === '' || n === 'Pelvis') return 'root';
  if (n === 'Spine') return 'spineLow';
  if (n === 'Spine1') return 'spineMid';
  if (n === 'Spine2' || n === 'Spine3') return 'chest';
  if (n === 'Neck') return 'neck';
  if (/Clavicle/.test(n)) return `clavicle.${side}`;
  if (/UpperArm/.test(n)) return `upperarm.${side}`;
  if (/Forearm|ForeTwist/.test(n)) return `lowerarm.${side}`;
  if (/Hand|Finger/.test(n)) return `wrist.${side}`;
  if (/Thigh/.test(n)) return `upperleg.${side}`;
  if (/Calf/.test(n)) return `lowerleg.${side}`;
  if (/Foot|Toe/.test(n)) return `foot.${side}`;
  return 'head'; // head, face rig, ponytail
}

/** ea: { sex, amount? } moves the head towards the East Asian mean shape (face_ea.mjs). */
function loadAvatar(rel, ea = null) {
  const name = basename(rel);
  const key = Object.keys(extract).find((k) => k.endsWith(`/${rel}/Export/${name}.fbx`));
  if (!key) throw new Error('not extracted: ' + rel);
  const r = extract[key];
  const m = r.meshes[0];
  const M = m.matrixWorld;
  const P = dec(m.position), N = dec(m.normal), UV = dec(m.uv), SI = dec(m.skinIndex), SW = dec(m.skinWeight);
  const nC = P.length / 3;
  const mat = new Uint8Array(nC);
  for (const g of m.groups) {
    const n = m.materials[g.materialIndex].name;
    const k = n.endsWith('head') ? KIND.head : n.endsWith('opacity') ? KIND.hair : KIND.body;
    mat.fill(k, g.start, g.start + g.count);
  }
  // Children use a second Biped (Bip02_*): same bone set, normalise the prefix.
  const bones = r.skeleton.bones.map((b) => ({ ...b, name: b.name.replace(/^Bip0\d_/, 'Bip01_') }));
  const gOf = bones.map((b) => BI[gameBone(b.name)]);
  const eyeBone = bones.map((b) => /_[LR]Eye$/.test(b.name));
  const bpos = Object.fromEntries(bones.map((b) => [b.name, [b.world[12] * 0.01, b.world[13] * 0.01, b.world[14] * 0.01]]));
  // Relaxed hands: the bind pose has flat, spread fingers. Curl each finger joint towards the palm
  // (rotations about the joints, applied hierarchically, blended by the finger bones' skin weights).
  const fingerT = new Map(); // biped bone index -> { R, t } in metres
  const bi = Object.fromEntries(bones.map((b, i) => [b.name, i]));
  for (const [s, side] of [['L', 1], ['R', -1]]) {
    const pos = (n) => bpos[`Bip01_${s}_${n}`];
    if (!pos('Finger1') || !pos('Finger4')) continue;
    const across = v3.norm(v3.sub(pos('Finger1'), pos('Finger4')));
    const handDir = v3.norm(v3.sub(pos('Finger2'), pos('Hand')));
    let palm = v3.norm(v3.cross(handDir, across));
    if (palm[0] * side > 0) palm = v3.scale(palm, -1); // palms face the thighs
    const CURL = { 0: [6, 12, 10], 1: [16, 26, 16], 2: [20, 30, 18], 3: [24, 34, 20], 4: [28, 38, 22] };
    for (let f = 0; f <= 4; f++) {
      const chain = [`Finger${f}`, `Finger${f}1`, `Finger${f}2`];
      let par = { R: m3.I(), t: [0, 0, 0] };
      for (let j = 0; j < 3; j++) {
        const id = bi[`Bip01_${s}_${chain[j]}`];
        if (id === undefined) break;
        const head = pos(chain[j]);
        const next = j < 2 && pos(chain[j + 1]) ? pos(chain[j + 1]) : null;
        const prev = j > 0 ? pos(chain[j - 1]) : pos('Hand');
        const dir = v3.norm(next ? v3.sub(next, head) : v3.sub(head, prev));
        const axis = v3.norm(v3.cross(dir, palm));
        const h = v3.add(m3.apply(par.R, head), par.t);
        const ax = v3.norm(m3.apply(par.R, axis));
        const Rk = rodrigues(ax, (CURL[f][j] * Math.PI) / 180);
        par = { R: m3.mul(Rk, par.R), t: v3.add(m3.apply(Rk, v3.sub(par.t, h)), h) };
        fingerT.set(id, par);
      }
    }
  }
  const poseCorner = (c, p, n) => {
    let wf = 0;
    const pp = [0, 0, 0], nn = [0, 0, 0];
    for (let j = 0; j < 4; j++) {
      const T = fingerT.get(SI[c * 4 + j]);
      const w = SW[c * 4 + j];
      if (!T || w <= 0) continue;
      const q = v3.add(m3.apply(T.R, p), T.t);
      const r = m3.apply(T.R, n);
      for (let k = 0; k < 3; k++) {
        pp[k] += w * q[k];
        nn[k] += w * r[k];
      }
      wf += w;
    }
    if (wf <= 0) return [p, n];
    return [v3.add(pp, v3.scale(p, 1 - wf)), v3.norm(v3.add(nn, v3.scale(n, 1 - wf)))];
  };
  // Corners -> welded vertices (position + uv + normal + material).
  const verts = [];
  const tri = [];
  const triKind = [];
  const map = new Map();
  for (let c = 0; c < nC; c++) {
    const x = P[c * 3], y = P[c * 3 + 1], z = P[c * 3 + 2];
    let p = [(M[0] * x + M[4] * y + M[8] * z + M[12]) * 0.01, (M[1] * x + M[5] * y + M[9] * z + M[13]) * 0.01, (M[2] * x + M[6] * y + M[10] * z + M[14]) * 0.01];
    const nx = N[c * 3], ny = N[c * 3 + 1], nz = N[c * 3 + 2];
    let n = [M[0] * nx + M[4] * ny + M[8] * nz, M[1] * nx + M[5] * ny + M[9] * nz, M[2] * nx + M[6] * ny + M[10] * nz];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((v) => v / nl);
    if (fingerT.size) [p, n] = poseCorner(c, p, n);
    const u = UV[c * 2], v = UV[c * 2 + 1];
    const k = `${mat[c]}|${p.map((q) => Math.round(q * 2e4)).join(',')}|${Math.round(u * 4096)},${Math.round(v * 4096)}|${n.map((q) => Math.round(q * 50)).join(',')}`;
    let id = map.get(k);
    if (id === undefined) {
      id = verts.length;
      const w = new Float64Array(BONES.length);
      for (let j = 0; j < 4; j++) if (SW[c * 4 + j] > 0) w[gOf[SI[c * 4 + j]]] += SW[c * 4 + j];
      const pairs = [...w].map((ww, b) => [b, ww]).filter((q) => q[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const t = pairs.reduce((s, q) => s + q[1], 0) || 1;
      let eye = 0;
      for (let j = 0; j < 4; j++) if (eyeBone[SI[c * 4 + j]]) eye += SW[c * 4 + j];
      verts.push({ p, n, uv: [u, v], kind: mat[c], eye: eye > 0.5, skin: pairs.length ? pairs.map(([b, ww]) => [b, ww / t]) : [[0, 1]] });
      map.set(k, id);
    }
    tri.push(id);
    if (c % 3 === 2) triKind.push(mat[c]);
  }
  let prefix = readTexPrefix(rel);
  if (SHORT_HAIR.has(rel)) {
    const av = { verts, tri, triKind, prefix };
    shortHair(av, WORK, loadImg);
    prefix = av.prefix;
  }
  // Hair cuts: the one East Asian male head in the set wears a long ponytail, which on every
  // businessman and student in the crowd looked out of place. Drop the tail (head/hair triangles
  // hanging behind the neck, below the back of the skull); the tied-back hair above stays.
  const cut = HAIR_CUT[rel];
  if (cut) {
    let n = 0;
    for (let t = tri.length / 3 - 1; t >= 0; t--) {
      if (triKind[t] === KIND.body) continue;
      if ([0, 1, 2].every((j) => cut(verts[tri[t * 3 + j]].p))) {
        tri.splice(t * 3, 3);
        triKind.splice(t, 1);
        n++;
      }
    }
    // Cap the openings the cut left (where the tail met the hair): boundary loops of the
    // remaining head/hair triangles (by position, across UV seams) that touch the cut region,
    // fanned to their centre with the attributes of a hair vertex on the loop.
    const pk = (v) => v.p.map((q) => Math.round(q * 2e4)).join(',');
    const edges = new Map();
    for (let t = 0; t < tri.length / 3; t++) {
      if (triKind[t] === KIND.body) continue;
      for (let j = 0; j < 3; j++) {
        const a = verts[tri[t * 3 + j]], b = verts[tri[t * 3 + ((j + 1) % 3)]];
        const ka = pk(a), kb = pk(b);
        const k = ka < kb ? ka + '|' + kb : kb + '|' + ka;
        const e = edges.get(k);
        if (e) e.n++;
        else edges.set(k, { n: 1, a: tri[t * 3 + j], b: tri[t * 3 + ((j + 1) % 3)], kind: triKind[t] });
      }
    }
    const near = (v) => v.p[1] < 1.64 && v.p[2] < -0.06;
    const open = [...edges.values()].filter((e) => e.n === 1 && near(verts[e.a]) && near(verts[e.b]));
    const next = new Map(open.map((e) => [pk(verts[e.a]), e]));
    const used = new Set();
    let caps = 0;
    for (const e0 of open) {
      if (used.has(e0)) continue;
      const loop = [];
      let e = e0;
      while (e && !used.has(e)) {
        used.add(e);
        loop.push(e);
        e = next.get(pk(verts[e.b]));
      }
      if (loop.length < 3) continue;
      const c = [0, 0, 0];
      for (const l of loop) for (let k = 0; k < 3; k++) c[k] += verts[l.a].p[k] / loop.length;
      const src = verts[(loop.find((l) => l.kind === KIND.hair) ?? loop[0]).a];
      const ci = verts.length;
      // Centre UV = the highest loop vertex's: the fan then samples a sliver along the loop's
      // own texels (hair), not a patch across the island.
      const top = loop.reduce((t, l) => (verts[l.a].p[1] > verts[t.a].p[1] ? l : t), loop[0]);
      verts.push({ ...src, p: c, n: [0, 0, -1], uv: verts[top.a].uv.slice() });
      // Wind against the existing triangle on each edge (that one runs a -> b).
      for (const l of loop) {
        tri.push(l.b, l.a, ci);
        triKind.push(l.kind);
      }
      caps++;
    }
    console.log(`  ${rel}: hair cut, ${n} triangles, ${caps} openings capped`);
  }
  const av = { rel, name, verts, tri, triKind, bpos, prefix };
  if (ea) {
    const log = eastAsianFace(av, ea.sex, HERE, ea.amount !== undefined ? { amount: ea.amount } : {});
    if (log) console.log('  face: ' + log);
  }
  return av;
}

/** Texture files of an avatar by role (names vary: f110_head_color_a.tga, m007_head_color.tga, ...). */
function readTexPrefix(rel) {
  const dir = join(RB, 'Assets/Avatars', rel, 'Textures');
  const files = execFileSync('ls', [dir], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const pick = (re) => {
    const f = files.find((x) => re.test(x));
    return f ? join(dir, f) : null;
  };
  return {
    bodyC: pick(/_body_color/), bodyN: pick(/_body_normal/), bodyS: pick(/_body_spec/),
    headC: pick(/_head_color/), headN: pick(/_head_normal/), headS: pick(/_head_spec/),
    op: pick(/_opacity_color/),
  };
}

/** Which game bone dominates a vertex. */
const dom = (v) => v.skin[0][0];
const HEADISH = new Set([BI.head, BI.neck]);

// ------------------------------------------------------------------ images
function loadImg(file, w, h) {
  const out = join(WORK, basename(file) + `.${w}x${h}.raw`);
  if (!existsSync(out)) execFileSync('python3', ['-I', join(HERE, 'img.py'), 'load', file, out, String(w), String(h)]);
  return { w, h, d: new Uint8Array(readFileSync(out)) };
}
function blankImg(w, h, rgba) {
  const d = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) d.set(rgba, i * 4);
  return { w, h, d };
}

const srgb2lin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lin2srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
function rgb2lab(r, g, b) {
  const R = srgb2lin(r / 255), G = srgb2lin(g / 255), B = srgb2lin(b / 255);
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function lab2rgb(L, a, b) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const fi = (t) => (t * t * t > 0.008856 ? t * t * t : (t - 16 / 116) / 7.787);
  const X = fi(fx) * 0.95047, Y = fi(fy), Z = fi(fz) * 1.08883;
  const R = 3.2406 * X - 1.5372 * Y - 0.4986 * Z, G = -0.9689 * X + 1.8758 * Y + 0.0415 * Z, B = 0.0557 * X - 0.204 * Y + 1.057 * Z;
  return [R, G, B].map((c) => Math.max(0, Math.min(255, Math.round(lin2srgb(Math.max(0, c)) * 255))));
}
function rgb2hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 0) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, mx > 0 ? d / mx : 0, mx / 255];
}

/** Low-pass of `val` over masked texels only (box blur of radius R, separable, normalised by coverage). */
function maskedBlur(val, mask, W, H, R) {
  const a = new Float32Array(W * H), m = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) if (mask[i]) { a[i] = val[i]; m[i] = 1; }
  const pass = (src, w, h, stride, step) => {
    const out = new Float32Array(src.length);
    for (let line = 0; line < h; line++) {
      const base = line * stride;
      let acc = 0;
      for (let k = -R; k <= R; k++) acc += k >= 0 && k < w ? src[base + k * step] : 0;
      for (let x = 0; x < w; x++) {
        out[base + x * step] = acc;
        const add = x + R + 1, rem = x - R;
        if (add < w) acc += src[base + add * step];
        if (rem >= 0) acc -= src[base + rem * step];
      }
    }
    return out;
  };
  const blur = (src) => {
    const h1 = pass(src, W, H, W, 1);
    // vertical: lines are columns
    const out = new Float32Array(src.length);
    for (let x = 0; x < W; x++) {
      let acc = 0;
      for (let k = -R; k <= R; k++) acc += k >= 0 && k < H ? h1[k * W + x] : 0;
      for (let y = 0; y < H; y++) {
        out[y * W + x] = acc;
        const add = y + R + 1, rem = y - R;
        if (add < H) acc += h1[add * W + x];
        if (rem >= 0) acc -= h1[rem * W + x];
      }
    }
    return out;
  };
  const sa = blur(a), sm = blur(m);
  const low = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) low[i] = sm[i] > 0.5 ? sa[i] / sm[i] : val[i];
  return low;
}

/**
 * Remove baked lighting from skin: the photo textures carry broad shading
 * (shadowed arms, darker neck sides). Keep pores and fine detail, flatten the
 * low frequencies of lightness towards the region mean by `k`.
 */
function delight(img, mask, k, R) {
  const W = img.w, H = img.h;
  const L = new Float32Array(W * H), A = new Float32Array(W * H), B = new Float32Array(W * H);
  let sum = 0, n = 0;
  for (let i = 0; i < W * H; i++) {
    if (!mask[i]) continue;
    const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
    L[i] = l[0]; A[i] = l[1]; B[i] = l[2];
    sum += l[0];
    n++;
  }
  if (!n) return 0;
  const mean = sum / n;
  const low = maskedBlur(L, mask, W, H, R);
  for (let i = 0; i < W * H; i++) {
    if (!mask[i]) continue;
    const l = L[i] - k * (low[i] - mean);
    img.d.set(lab2rgb(Math.min(100, Math.max(0, l)), A[i], B[i]), i * 4);
  }
  return n;
}

/** Coverage mask (texel -> 1) of the given triangles in an image's UV space (top-down rows). */
function triMask(av, tris, img) {
  const uvs = new Float32Array(tris.length * 6);
  tris.forEach((t, k) => {
    for (let c = 0; c < 3; c++) {
      const v = av.verts[av.tri[t * 3 + c]];
      uvs[k * 6 + c * 2] = v.uv[0] * (img.w / img.w);
      uvs[k * 6 + c * 2 + 1] = 1 - v.uv[1];
    }
  });
  const S = img.w;
  if (img.w !== img.h) throw new Error('triMask expects a square image');
  const m = new Uint8Array(S * S);
  rasterUV(tris.length, uvs, S, (ti) => (m[ti] = 1));
  return m;
}

/** Lab statistics of masked pixels. */
function labStats(img, mask) {
  let n = 0;
  const s = [0, 0, 0], q = [0, 0, 0];
  for (let i = 0; i < img.w * img.h; i++) {
    if (!mask[i]) continue;
    const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
    for (let k = 0; k < 3; k++) {
      s[k] += l[k];
      q[k] += l[k] * l[k];
    }
    n++;
  }
  const mu = s.map((v) => v / Math.max(1, n));
  return { n, mu, sd: q.map((v, k) => Math.sqrt(Math.max(1e-6, v / Math.max(1, n) - mu[k] * mu[k]))) };
}

// ------------------------------------------------------------------ variant
function buildVariant(name, spec) {
  // East Asian face shape for the Seoul crowd (not the protagonist, not the visitors); spec.ea
  // overrides the amount (0 = off).
  const ea = name !== 'hero' && spec.eth !== 'other' && spec.ea !== 0 ? { sex: spec.sex, amount: spec.ea } : null;
  const base = loadAvatar(spec.base, spec.head ? null : ea);
  const donor = spec.head ? loadAvatar(spec.head, ea) : null;
  const S = FAST ? spec.tex / 2 : spec.tex;
  const T = 2048; // working resolution for edits
  // Triangles by part.
  const nT = base.tri.length / 3;
  const isHeadTri = (av, t) => av.triKind[t] === KIND.head || (av.triKind[t] === KIND.hair && HEADISH.has(dom(av.verts[av.tri[t * 3]])));
  const bodyTris = [];
  for (let t = 0; t < nT; t++) if (!(donor && isHeadTri(base, t))) bodyTris.push(t);
  // Body opacity parts (if the base keeps hair-material pieces below the neck, e.g. lace) share the hair page:
  // only allowed when the base is also the head source.
  const bodyHasOpacity = bodyTris.some((t) => base.triKind[t] === KIND.hair);
  if (bodyHasOpacity && donor) {
    // drop them: their texture page belongs to the base
    for (let i = bodyTris.length - 1; i >= 0; i--) if (base.triKind[bodyTris[i]] === KIND.hair) bodyTris.splice(i, 1);
  }

  // ---------------------------------------------------------------- geometry
  const verts = [];
  const tris = [];
  const remap = (av, part) => {
    const m = new Map();
    return (vi) => {
      let id = m.get(vi);
      if (id === undefined) {
        id = verts.length;
        const v = av.verts[vi];
        verts.push({ ...v, part });
        m.set(vi, id);
      }
      return id;
    };
  };
  // Lower body from another avatar (same skeleton and bind pose): legs, feet and the
  // trouser parts around the pelvis (side UV islands of the body texture).
  const legsAv = spec.legs ? loadAvatar(spec.legs) : null;
  const LEGB = new Set(['upperleg.L', 'lowerleg.L', 'foot.L', 'upperleg.R', 'lowerleg.R', 'foot.R'].map((b) => BI[b]));
  const isLegTri = (av, t, side) => {
    if (av.triKind[t] !== KIND.body) return false;
    const b = dom(av.verts[av.tri[t * 3]]);
    if (LEGB.has(b)) return true;
    if (b !== BI.root && b !== BI.spineLow) return false;
    let u = 0, w = 0;
    for (let c = 0; c < 3; c++) {
      u += av.verts[av.tri[t * 3 + c]].uv[0] / 3;
      w += av.verts[av.tri[t * 3 + c]].uv[1] / 3;
    }
    return (u < side || u > 1 - side) && w > 0.5;
  };
  if (legsAv) for (let i = bodyTris.length - 1; i >= 0; i--) if (isLegTri(base, bodyTris[i], 0.31)) bodyTris.splice(i, 1);
  // Head swap: stretch the donor's neck down inside the collar, then drop the base body's own
  // neck skin above that line (two skins with two tones read as a band around the neck).
  let neckMap = null;
  if (donor && spec.dropNeck) {
    const nj = base.bpos['Bip01_Neck'][1];
    const collar = nj + spec.dropNeck;
    const dLow = Math.min(...donor.verts.filter((v) => v.kind === KIND.head).map((v) => v.p[1]));
    const top = nj + 0.02;
    if (dLow > collar) neckMap = (y) => (y < top ? top - (top - y) * ((top - collar) / (top - dLow)) : y);
    // Only skin triangles go (sampled from the body texture), never the shirt's collar.
    const img = loadImg(base.prefix.bodyC, 512, 512);
    const skinAt = (t) => {
      let u = 0, w = 0;
      for (let c = 0; c < 3; c++) {
        u += base.verts[base.tri[t * 3 + c]].uv[0] / 3;
        w += base.verts[base.tri[t * 3 + c]].uv[1] / 3;
      }
      const x = Math.min(511, Math.max(0, Math.floor(u * 512))), y = Math.min(511, Math.max(0, Math.floor((1 - w) * 512)));
      const o = (y * 512 + x) * 4;
      const l = rgb2lab(img.d[o], img.d[o + 1], img.d[o + 2]);
      return l[1] > 7 && l[2] > 7 && l[0] < 80;
    };
    let dropped = 0;
    const cut = collar + 0.01;
    for (let i = bodyTris.length - 1; i >= 0; i--) {
      const t = bodyTris[i];
      const cyv = [0, 1, 2].reduce((acc, c) => acc + base.verts[base.tri[t * 3 + c]].p[1] / 3, 0);
      if (cyv > cut && skinAt(t)) {
        bodyTris.splice(i, 1);
        dropped++;
      }
    }
    // The base body's skin ring left just above the collar (below the cut) keeps its own
    // darker, shadowed tone and read as a band: paint those triangles in the head's neck tone
    // (paintAtlas). Only around the neck axis, so the shoulder tops are not touched.
    const nk = base.bpos['Bip01_Neck'];
    spec._collarTris = bodyTris.filter((t) => {
      const c = [0, 1, 2].map((k) => base.verts[base.tri[t * 3 + k]].p);
      const cy = (c[0][1] + c[1][1] + c[2][1]) / 3;
      return cy > collar - 0.02 && cy <= cut + 0.002 && c.every((p) => Math.abs(p[0] - nk[0]) < 0.08 && Math.abs(p[2] - nk[2]) < 0.09);
    });
    console.log(`  ${name}: dropped ${dropped} base neck skin triangles above ${cut.toFixed(3)}, ${spec._collarTris.length} collar-ring triangles to repaint`);
    console.log(`  ${name}: donor neck ${dLow.toFixed(3)} stretched to collar ${collar.toFixed(3)}`);
  }
  const rb = remap(base, 'base');
  for (const t of bodyTris) tris.push(rb(base.tri[t * 3]), rb(base.tri[t * 3 + 1]), rb(base.tri[t * 3 + 2]));
  if (legsAv) {
    const rl = remap(legsAv, 'legs');
    for (let t = 0; t < legsAv.tri.length / 3; t++) if (isLegTri(legsAv, t, 0.34)) tris.push(rl(legsAv.tri[t * 3]), rl(legsAv.tri[t * 3 + 1]), rl(legsAv.tri[t * 3 + 2]));
    spec._legsAv = legsAv;
  }
  if (donor) {
    const rd = remap(donor, 'donor');
    for (let t = 0; t < donor.tri.length / 3; t++) if (isHeadTri(donor, t)) tris.push(rd(donor.tri[t * 3]), rd(donor.tri[t * 3 + 1]), rd(donor.tri[t * 3 + 2]));
    if (neckMap) {
      // Stretched lower neck: the source normals there turn down and inwards (the end of the
      // head mesh), which shaded the stretched strip as a dark band above the collar. A neck
      // is a near-vertical cylinder: keep only the horizontal part of those normals.
      const top = base.bpos['Bip01_Neck'][1] + 0.02;
      const low = base.bpos['Bip01_Neck'][1] + spec.dropNeck;
      for (const v of verts) {
        if (v.part !== 'donor' || v.kind !== KIND.head) continue;
        v.p = [v.p[0], neckMap(v.p[1]), v.p[2]];
        if (v.p[1] < top + 0.015) {
          const t = Math.min(1, (top + 0.015 - v.p[1]) / (top + 0.015 - low));
          const h = Math.hypot(v.n[0], v.n[2]) || 1;
          const ny = v.n[1] * (1 - t);
          const nx = (v.n[0] / h) * Math.sqrt(Math.max(0, 1 - ny * ny));
          const nz = (v.n[2] / h) * Math.sqrt(Math.max(0, 1 - ny * ny));
          v.n = [nx, ny, nz];
        }
      }
    }
  }
  // Shirt surface: the source garment has a raised D-shaped front panel. Taubin smoothing
  // (volume-preserving) of the recoloured garment's vertices takes the step out; edges where
  // the garment meets skin stay fixed. Normals are rebuilt from the new surface.
  if (spec.smoothGarment && spec.recolor?.length) {
    const img = loadImg(base.prefix.bodyC, 512, 512);
    const rc = spec.recolor[0];
    const garmentTri = (t) => {
      let u = 0, w = 0;
      for (let c = 0; c < 3; c++) {
        u += base.verts[base.tri[t * 3 + c]].uv[0] / 3;
        w += base.verts[base.tri[t * 3 + c]].uv[1] / 3;
      }
      const x = Math.min(511, Math.max(0, Math.floor(u * 512))), y = Math.min(511, Math.max(0, Math.floor((1 - w) * 512)));
      const o = (y * 512 + x) * 4;
      const [h, sat] = rgb2hsv(img.d[o], img.d[o + 1], img.d[o + 2]);
      return h >= rc.hue[0] && h <= rc.hue[1] && sat >= rc.minSat * 0.7;
    };
    // Nodes = welded positions of base-part vertices.
    const nodeOf = new Map();
    const nodes = [];
    const vnode = new Int32Array(verts.length).fill(-1);
    verts.forEach((v, i) => {
      if (v.part !== 'base') return;
      const k = v.p.map((c) => Math.round(c * 5000)).join(',');
      let n = nodeOf.get(k);
      if (n === undefined) {
        n = nodes.length;
        nodeOf.set(k, n);
        nodes.push({ p: v.p.slice(), nb: new Set(), garment: 0, other: 0, verts: [] });
      }
      nodes[n].verts.push(i);
      vnode[i] = n;
    });
    // Classify triangles (base body only) and build adjacency.
    let tb = 0;
    for (const t of bodyTris) {
      const g = garmentTri(t) ? 1 : 0;
      const ids = [0, 1, 2].map((c) => nodeOf.get(base.verts[base.tri[t * 3 + c]].p.map((q) => Math.round(q * 5000)).join(',')));
      if (ids.some((x) => x === undefined)) continue;
      for (const a of ids) {
        if (g) nodes[a].garment++;
        else nodes[a].other++;
        for (const b of ids) if (a !== b) nodes[a].nb.add(b);
      }
      tb++;
    }
    const free = nodes.map((n) => n.garment > 0 && n.other === 0);
    const step = (lam) => {
      const np = nodes.map((n) => n.p.slice());
      nodes.forEach((n, i) => {
        if (!free[i] || !n.nb.size) return;
        const c = [0, 0, 0];
        for (const j of n.nb) for (let k = 0; k < 3; k++) c[k] += nodes[j].p[k] / n.nb.size;
        for (let k = 0; k < 3; k++) np[i][k] = n.p[k] + lam * (c[k] - n.p[k]);
      });
      nodes.forEach((n, i) => (n.p = np[i]));
    };
    for (let it = 0; it < spec.smoothGarment; it++) {
      step(0.55);
      step(-0.58);
    }
    // Face normals -> node normals for moved nodes.
    const acc = nodes.map(() => [0, 0, 0]);
    for (let t = 0; t < tris.length; t += 3) {
      const ns = [tris[t], tris[t + 1], tris[t + 2]].map((i) => vnode[i]);
      if (ns.some((x) => x < 0)) continue;
      const [a, b, c] = ns.map((i) => nodes[i].p);
      const fn = v3.cross(v3.sub(b, a), v3.sub(c, a));
      for (const i of ns) acc[i] = v3.add(acc[i], fn);
    }
    let moved = 0;
    nodes.forEach((n, i) => {
      if (!free[i]) return;
      const nn = v3.norm(acc[i]);
      for (const vi of n.verts) {
        verts[vi].p = n.p.slice();
        if (v3.dot(nn, verts[vi].n) > 0) verts[vi].n = nn;
        else verts[vi].n = v3.scale(nn, -1);
      }
      moved++;
    });
    console.log(`  ${name}: garment surface smoothed (${moved} nodes, ${tb} triangles, ${spec.smoothGarment} Taubin passes)`);
  }
  // Smooth hard normal creases of garment panels (vertices split only by normal):
  // same position, same part, within 50 degrees -> one shared normal.
  {
    const groups = new Map();
    verts.forEach((v, i) => {
      if (v.kind !== KIND.body) return;
      const k = `${v.part}|${v.p.map((c) => Math.round(c * 5000)).join(',')}`;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(i);
    });
    let n = 0;
    for (const g of groups.values()) {
      if (g.length < 2) continue;
      const a = verts[g[0]].n;
      if (!g.every((i) => v3.dot(verts[i].n, a) > 0.64)) continue;
      const m = v3.norm(g.reduce((acc, i) => v3.add(acc, verts[i].n), [0, 0, 0]));
      for (const i of g) verts[i].n = m;
      n += g.length;
    }
    console.log(`  ${name}: smoothed ${n} split normals`);
  }
  // Head swap seam: snap donor-head vertices onto coincident body vertices and share
  // normals, so the join does not read as a line around the neck.
  if (donor) {
    const key = (p) => `${Math.round(p[0] * 200)},${Math.round(p[1] * 200)},${Math.round(p[2] * 200)}`;
    const grid = new Map();
    verts.forEach((v, i) => {
      if (v.part !== 'base') return;
      const k = key(v.p);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    });
    let welded = 0;
    for (const v of verts) {
      if (v.part !== 'donor') continue;
      let best = -1, bd = 0.008 * 0.008;
      const [gx, gy, gz] = v.p.map((c) => Math.round(c * 200));
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
        for (const j of grid.get(`${gx + dx},${gy + dy},${gz + dz}`) ?? []) {
          const q = verts[j].p;
          const d = (q[0] - v.p[0]) ** 2 + (q[1] - v.p[1]) ** 2 + (q[2] - v.p[2]) ** 2;
          if (d < bd) { bd = d; best = j; }
        }
      }
      if (best >= 0) {
        const b = verts[best];
        const n = v3.norm(v3.add(v.n, b.n));
        v.p = b.p.slice();
        v.n = n;
        b.n = n;
        v.skin = b.skin;
        welded++;
      }
    }
    console.log(`  ${name}: head seam welded ${welded} vertices`);
  }
  // Feet on y = 0.
  let minY = Infinity;
  for (const v of verts) minY = Math.min(minY, v.p[1]);
  for (const v of verts) v.p = [v.p[0], v.p[1] - minY, v.p[2]];

  // ---------------------------------------------------------------- skeleton defs
  const bp = (n) => {
    const p = base.bpos['Bip01_' + n];
    return [p[0], p[1] - minY, p[2]];
  };
  const up = (p, d) => [p[0], p[1] + d, p[2]];
  const defs = {
    root: [bp('Pelvis'), bp('Pelvis'), bp('Spine1')],
    spineLow: [bp('Spine'), bp('Spine'), bp('Spine1')],
    spineMid: [bp('Spine1'), bp('Spine1'), bp('Spine2')],
    chest: [bp('Spine2'), bp('Spine2'), bp('Neck')],
    // Upright reference for the neck (the Biped neck leans forward; CMU's is near vertical).
    neck: [bp('Neck'), bp('Neck'), up(bp('Neck'), 0.1)],
    head: [bp('Head'), bp('Head'), up(bp('Head'), 0.2)],
  };
  for (const s of ['L', 'R']) {
    defs[`clavicle.${s}`] = [bp(`${s}_Clavicle`), bp(`${s}_Clavicle`), bp(`${s}_UpperArm`)];
    defs[`upperarm.${s}`] = [bp(`${s}_UpperArm`), bp(`${s}_UpperArm`), bp(`${s}_Forearm`)];
    defs[`lowerarm.${s}`] = [bp(`${s}_Forearm`), bp(`${s}_Forearm`), bp(`${s}_Hand`)];
    defs[`wrist.${s}`] = [bp(`${s}_Hand`), bp(`${s}_Hand`), bp(`${s}_Finger2`)];
    defs[`upperleg.${s}`] = [bp(`${s}_Thigh`), bp(`${s}_Thigh`), bp(`${s}_Calf`)];
    defs[`lowerleg.${s}`] = [bp(`${s}_Calf`), bp(`${s}_Calf`), bp(`${s}_Foot`)];
    defs[`foot.${s}`] = [bp(`${s}_Foot`), bp(`${s}_Foot`), bp(`${s}_Toe0`)];
  }
  // Broader, squarer shoulders: the arm chain moves out (and a little up), the clavicle
  // halfway, skin following its weights; the deltoid gets some mass. The library bodies have
  // narrow, sloping shoulders (it read as timid next to the reference build).
  {
    const W = spec.shoulder ?? (spec.style === 'child' ? 0.008 : spec.sex === 'f' ? 0.012 : 0.02);
    const shift = (bName) => {
      const m = /^(clavicle|upperarm|lowerarm|wrist|finger|thumb)/.exec(bName);
      if (!m) return null;
      const side = bName.endsWith('.L') ? 'L' : bName.endsWith('.R') ? 'R' : null;
      if (!side) return null;
      const sx = Math.sign(bp(`${side}_UpperArm`)[0] - bp('Neck')[0]) || 1;
      const k = m[1] === 'clavicle' ? 0.5 : 1;
      return [sx * W * k, W * 0.6 * k, 0];
    };
    const D = BONES.map((b) => shift(b));
    const ua = { L: bp('L_UpperArm'), R: bp('R_UpperArm') };
    for (const v of verts) {
      let dx = 0, dy = 0;
      for (const [b, w] of v.skin) if (D[b]) { dx += D[b][0] * w; dy += D[b][1] * w; }
      // Trapezius: the slope from the neck to the shoulder gets fuller and higher (upward skin).
      if (v.kind === KIND.body) for (const sd of ['L', 'R']) {
        const nb = bp('Neck');
        const mid = [(nb[0] + ua[sd][0]) / 2, nb[1] - 0.01, (nb[2] + ua[sd][2]) / 2 - 0.01];
        const rt = v3.len(v3.sub(v.p, mid));
        const tr = W * 0.55 * Math.exp(-((rt / 0.075) ** 2)) * Math.max(0, v.n[1]);
        dy += tr;
      }
      if (!dx && !dy) continue;
      // Deltoid: a push along the normal around the shoulder joint, outward-facing skin only.
      const side = v.p[0] * Math.sign(ua.L[0] - ua.R[0]) > 0 ? 'L' : 'R';
      const r = v3.len(v3.sub(v.p, ua[side]));
      const out = Math.max(0, v.n[0] * Math.sign(ua[side][0] - bp('Neck')[0]) + 0.3 * v.n[1]);
      const del = W * 0.35 * Math.exp(-((r / 0.09) ** 2)) * out;
      v.p = [v.p[0] + dx + v.n[0] * del, v.p[1] + dy + v.n[1] * del, v.p[2] + v.n[2] * del];
    }
    for (const b of BONES) {
      const d = shift(b);
      if (d) defs[b] = defs[b].map((p) => [p[0] + d[0], p[1] + d[1], p[2] + d[2]]);
    }
    // The clavicle points at the upper arm, which moved by twice its own shift.
    for (const s of ['L', 'R']) if (defs[`clavicle.${s}`] && defs[`upperarm.${s}`]) defs[`clavicle.${s}`][2] = defs[`upperarm.${s}`][0];
  }
  const pivot = BONES.map((b) => defs[b][0]);

  // Body build: move skin and clothes along their normals (belly and waist most, limbs less).
  if (spec.shape) {
    const pel = bp('Pelvis'), chestP = bp('Spine2');
    const TORSO = new Set(['root', 'spineLow', 'spineMid', 'chest'].map((b) => BI[b]));
    const THIGH = new Set(['upperleg.L', 'upperleg.R'].map((b) => BI[b]));
    const SHIN = new Set(['lowerleg.L', 'lowerleg.R'].map((b) => BI[b]));
    const ARM = new Set(['upperarm.L', 'upperarm.R', 'lowerarm.L', 'lowerarm.R', 'clavicle.L', 'clavicle.R'].map((b) => BI[b]));
    let n = 0;
    for (const v of verts) {
      if (v.kind !== KIND.body || v.coat) continue;
      const b = dom(v);
      let w = 0;
      if (TORSO.has(b)) {
        // Belly: front, between the hips and the chest.
        const yb = Math.max(0, 1 - Math.abs(v.p[1] - (pel[1] + 0.12)) / Math.max(0.1, chestP[1] - pel[1]));
        w = 0.6 + 1.1 * yb * Math.max(0, v.n[2]) + 0.3 * yb;
      } else if (THIGH.has(b)) w = 0.75;
      else if (SHIN.has(b)) w = 0.3;
      else if (ARM.has(b)) w = 0.45;
      if (!w) continue;
      v.p = v3.add(v.p, v3.scale(v.n, spec.shape * w));
      n++;
    }
    console.log(`  ${name}: build ${spec.shape > 0 ? '+' : ''}${(spec.shape * 100).toFixed(1)} cm on ${n} vertices`);
  }
  // Softer resting face: lift the mouth corners a little and relax the inner brows
  // (a frown lowers and pulls them together), like a light sculpt pass.
  if (spec.soften) softenFace(verts, spec.soften, donor ? 'donor' : 'base');
  // Long padded coat (adds its own vertices with coat-page UVs, removes hidden body triangles).
  if (spec.padding) spec._coat = addPadding(verts, tris, (b) => defs[b][0], spec.padding);
  // Atlas UVs. Rows from the top: [coat page P] body page S, head + hair S/2 (KTX2 row 0 = v 0).
  // Without a coat: body v 1/3..1, head u 0..1/2 v 0..1/3, hair u 1/2..1 v 0..1/3.
  const Sx = spec.tex;
  // Extra page strip above the body page: legs donor texture (S/2 x S/2, left half) and/or coat.
  const P = spec.legs || spec.padding ? Sx / 2 : 0;
  const Hx = Sx * 1.5 + P;
  for (const v of verts) {
    if (v.coat) {
      v.auv = [v.auv[0], (Sx * 1.5 + Math.min(1, Math.max(0, v.auv[1])) * P) / Hx];
      continue;
    }
    if (v.part === 'legs') {
      const u = Math.min(1, Math.max(0, v.uv[0]));
      const w = Math.min(1, Math.max(0, v.uv[1]));
      v.auv = [u * 0.5, (Sx * 1.5 + w * P) / Hx];
      continue;
    }
    const u = Math.min(1, Math.max(0, v.uv[0]));
    const w = Math.min(1, Math.max(0, v.uv[1]));
    v.auv = v.kind === KIND.body ? [u, ((0.5 + w) * Sx) / Hx] : v.kind === KIND.head ? [u / 2, (w * 0.5 * Sx) / Hx] : [0.5 + u / 2, (w * 0.5 * Sx) / Hx];
  }

  if (skipTex(name)) return { name, verts, tris, pivot, defs, colour: null, normal: null, W: 0, H: 0, sex: spec.sex ?? 'm', style: spec.style ?? 'adult' };
  const { colour, normal, W, H } = paintAtlas(name, spec, base, donor, bodyTris, nT, S, T);
  return { name, verts, tris, pivot, defs, colour, normal, W, H, sex: spec.sex ?? 'm', style: spec.style ?? 'adult' };
}

/** Face landmarks from the eyeball vertices; small Gaussian displacements. */
function softenFace(verts, k, part) {
  const eyes = verts.filter((v) => v.eye && v.part === part);
  if (eyes.length < 10) return;
  const cx = eyes.reduce((s, v) => s + v.p[0], 0) / eyes.length;
  const L = eyes.filter((v) => v.p[0] > cx), R = eyes.filter((v) => v.p[0] <= cx);
  const mean = (a) => [0, 1, 2].map((c) => a.reduce((s, v) => s + v.p[c], 0) / a.length);
  const eL = mean(L), eR = mean(R);
  const ey = (eL[1] + eR[1]) / 2;
  const ez = Math.max(eL[2], eR[2]);
  const iod = Math.abs(eL[0] - eR[0]); // inter-ocular distance (~6.3 cm)
  const face = verts.filter((v) => v.part === part && v.kind === KIND.head && !v.eye);
  const front = (x, y) => {
    // Surface point of the face nearest to (x, y) in front view.
    let best = null, bd = Infinity;
    for (const v of face) {
      const d = (v.p[0] - x) ** 2 + (v.p[1] - y) ** 2 - v.p[2] * 1e-3;
      if (v.p[2] > ez - 0.04 && d < bd) { bd = d; best = v.p; }
    }
    return best;
  };
  const moves = [];
  for (const sx of [-1, 1]) {
    const mc = front(cx + sx * iod * 0.42, ey - iod * 1.2); // mouth corner
    if (mc) moves.push({ c: mc, r: iod * 0.22, d: [sx * 0.0008, 0.0026, -0.0006] });
    const cheek = front(cx + sx * iod * 0.6, ey - iod * 0.75); // cheek lifts with a smile
    if (cheek) moves.push({ c: cheek, r: iod * 0.35, d: [0, 0.0012, 0.0006] });
    const brow = front(cx + sx * iod * 0.22, ey + iod * 0.36); // inner brow
    if (brow) moves.push({ c: brow, r: iod * 0.2, d: [sx * 0.0012, 0.002, 0] });
  }
  let n = 0;
  for (const v of face) {
    let dx = 0, dy = 0, dz = 0;
    for (const m of moves) {
      const d2 = (v.p[0] - m.c[0]) ** 2 + (v.p[1] - m.c[1]) ** 2 + (v.p[2] - m.c[2]) ** 2;
      const w = Math.exp(-d2 / (m.r * m.r));
      if (w < 0.01) continue;
      dx += m.d[0] * w * k;
      dy += m.d[1] * w * k;
      dz += m.d[2] * w * k;
    }
    if (dx || dy || dz) {
      v.p = [v.p[0] + dx, v.p[1] + dy, v.p[2] + dz];
      n++;
    }
  }
  console.log(`  soften: ${n} face vertices (iod ${(iod * 100).toFixed(1)} cm)`);
}

/**
 * Texels of a head texture outside the face: painted hair, mouth, gaps (1). The UV island with
 * the nose is the face; it and the eyeballs are where skin and irises may be recoloured.
 */
function hairGuard(av, img) {
  const key = (v) => Math.round(v.uv[0] * 8192) * 16384 + Math.round(v.uv[1] * 8192);
  const up = new Map();
  const root = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; };
  const ts = [];
  for (let t = 0; t < av.tri.length / 3; t++) if (av.triKind[t] === KIND.head) ts.push(t);
  const vs = (t) => [0, 1, 2].map((c) => av.verts[av.tri[t * 3 + c]]);
  for (const t of ts) {
    const k = vs(t).map(key);
    for (const q of k) if (!up.has(q)) up.set(q, q);
    up.set(root(k[1]), root(k[0]));
    up.set(root(k[2]), root(k[0]));
  }
  const ev = av.verts.filter((v) => v.eye);
  const ey = ev.reduce((a, v) => a + v.p[1], 0) / ev.length;
  let nose = null;
  for (const t of ts) for (const v of vs(t)) if (!v.eye && Math.abs(v.p[1] - ey + 0.03) < 0.03 && (!nose || v.p[2] > nose.p[2])) nose = v;
  const face = root(key(nose));
  const m = triMask(av, ts.filter((t) => root(key(vs(t)[0])) === face || vs(t)[0].eye), img);
  dilateMask(m, img.w, 5);
  return m.map((v) => (v ? 0 : 1));
}
function dilateMask(m, W, r) {
  for (let k = 0; k < r; k++) {
    const a = m.slice();
    for (let i = W; i < m.length - W; i++) if (!a[i] && (a[i - 1] || a[i + 1] || a[i - W] || a[i + W])) m[i] = 1;
  }
}

/** Texture edits (skin tone, recolour, East Asian colouring) and the packed atlas of one variant. */
function paintAtlas(name, spec, base, donor, bodyTris, nT, S, T) {
  // Textures (2048 working copies).
  const bodyC = loadImg(base.prefix.bodyC, T, T);
  const bodyN = loadImg(base.prefix.bodyN, T, T);
  const bodyS = loadImg(base.prefix.bodyS, T, T);
  const headSrc = donor ?? base;
  const headC = loadImg(headSrc.prefix.headC, T, T);
  const headN = loadImg(headSrc.prefix.headN, T, T);
  const headS = loadImg(headSrc.prefix.headS, T, T);
  const hairC = headSrc.prefix.op ? loadImg(headSrc.prefix.op, T, T / 2) : blankImg(T, T / 2, [0, 0, 0, 0]);
  // ---------------------------------------------------------------- garment recolour (before skin: a recoloured garment is no longer skin-like)
  const bodyMaskAll = triMask(base, bodyTris.filter((t) => base.triKind[t] === KIND.body), bodyC);
  for (const rc of spec.recolor ?? []) {
    const sel = [];
    for (let i = 0; i < T * T; i++) {
      if (!bodyMaskAll[i]) continue;
      const [h, sat] = rgb2hsv(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
      if (h >= rc.hue[0] && h <= rc.hue[1] && sat >= rc.minSat) sel.push(i);
    }
    // Take in the panel seams and edge texels next to the selection (within the body mask).
    {
      const inSel = new Uint8Array(T * T);
      for (const i of sel) inSel[i] = 1;
      for (let pass = 0; pass < 6; pass++) {
        const add = [];
        for (let i = 0; i < T * T; i++) {
          if (inSel[i] || !bodyMaskAll[i]) continue;
          const x = i % T, y = (i / T) | 0;
          if ((x > 0 && inSel[i - 1]) || (x < T - 1 && inSel[i + 1]) || (y > 0 && inSel[i - T]) || (y < T - 1 && inSel[i + T])) {
            const [, sat, val] = rgb2hsv(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
            const lab = rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
            // Not skin (warm chroma): seam stitching, grey edges, shadowed folds.
            if (!(lab[1] > 8 && lab[2] > 8 && sat > 0.15) || val < 0.25) add.push(i);
          }
        }
        for (const i of add) {
          inSel[i] = 1;
          sel.push(i);
        }
      }
    }
    // Dark binding along the neckline and armholes (warm brown, so the grow above took it for
    // skin): on the upper torso, texels much darker than the source skin belong to the garment.
    if (rc.trim) {
      const nj = base.bpos['Bip01_Neck'][1];
      const cy = (t) => [0, 1, 2].reduce((a, c) => a + base.verts[base.tri[t * 3 + c]].p[1] / 3, 0);
      const up = triMask(base, bodyTris.filter((t) => base.triKind[t] === KIND.body && cy(t) > nj - rc.trim), bodyC);
      const inSel = new Uint8Array(T * T);
      for (const i of sel) inSel[i] = 1;
      let n = 0;
      for (let i = 0; i < T * T; i++) {
        if (!up[i] || inSel[i]) continue;
        if (rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2])[0] < 42) {
          sel.push(i);
          n++;
        }
      }
      console.log(`  ${name}: garment binding ${n} texels`);
    }
    // Keep folds and weave (high frequencies) but not the original two-tone panels:
    // lightness relative to its own neighbourhood, so the garment comes out one colour.
    const Yv = new Float32Array(T * T);
    const selM = new Uint8Array(T * T);
    for (const i of sel) {
      selM[i] = 1;
      Yv[i] = 0.2126 * bodyC.d[i * 4] + 0.7152 * bodyC.d[i * 4 + 1] + 0.0722 * bodyC.d[i * 4 + 2];
    }
    // Two-tone source panels: split the selection at the valley between the two lightness
    // modes and flatten each panel against its own neighbourhood (one blur across both
    // leaves a halo along the panel edge).
    const hist = new Float64Array(256);
    for (const i of sel) hist[Math.min(255, Math.round(Yv[i]))]++;
    const sm = (k) => { let a = 0; for (let d = -6; d <= 6; d++) a += hist[Math.min(255, Math.max(0, k + d))]; return a; };
    let peak1 = 0;
    for (let k = 0; k < 256; k++) if (sm(k) > sm(peak1)) peak1 = k;
    let peak2 = -1;
    for (let k = 0; k < 256; k++) if (Math.abs(k - peak1) > 25 && (peak2 < 0 || sm(k) > sm(peak2))) peak2 = k;
    let cutY = 999;
    if (peak2 >= 0 && sm(peak2) > sm(peak1) * 0.15) {
      const [lo, hi] = peak1 < peak2 ? [peak1, peak2] : [peak2, peak1];
      cutY = lo;
      for (let k = lo; k <= hi; k++) if (sm(k) < sm(cutY)) cutY = k;
    }
    const lowY = new Float32Array(T * T);
    for (const side of [0, 1]) {
      const m = new Uint8Array(T * T);
      for (const i of sel) if ((Yv[i] >= cutY ? 1 : 0) === side) m[i] = 1;
      const b = maskedBlur(Yv, m, T, T, 20);
      for (const i of sel) if (m[i]) lowY[i] = b[i];
    }
    if (cutY < 999) console.log(`  ${name}: garment panels split at Y=${cutY}`);
    for (const i of sel) {
      const k = Math.min(1.06, Math.max(0.55, Math.pow(Yv[i] / Math.max(1, lowY[i]), 0.9) * 0.97));
      for (let c = 0; c < 3; c++) bodyC.d[i * 4 + c] = Math.min(255, Math.round(rc.to[c] * k));
      // One fabric: one sheen (the source panels had different specular levels).
      for (let c = 0; c < 3; c++) bodyS.d[i * 4 + c] = 46;
    }
    if (rc.rib) {
      // Ribbed knit: vertical ribs (about 3 mm) over a damped copy of the original folds;
      // hides the sewn panel lines of the source garment.
      const selM = new Uint8Array(T * T);
      const nx = new Float32Array(T * T), ny = new Float32Array(T * T);
      for (const i of sel) {
        selM[i] = 1;
        nx[i] = bodyN.d[i * 4] - 128;
        ny[i] = bodyN.d[i * 4 + 1] - 128;
      }
      // Folds stay (blurred a little so thin seam lines go), ribs on top.
      const fx = maskedBlur(nx, selM, T, T, 4), fy = maskedBlur(ny, selM, T, T, 4);
      for (const i of sel) {
        const x = i % T;
        const o = i * 4;
        const rib = Math.sin((2 * Math.PI * x) / rc.rib);
        bodyN.d[o] = Math.round(Math.min(255, Math.max(0, 128 + 26 * rib + fx[i] * 0.7)));
        bodyN.d[o + 1] = Math.round(Math.min(255, Math.max(0, 128 + fy[i] * 0.7)));
      }
    }
    console.log(`  ${name}: recolour ${(sel.length / 1e3).toFixed(0)}k texels`);
  }

  // ---------------------------------------------------------------- skin tone
  const handTris = (av) => {
    const out = [];
    for (let t = 0; t < av.tri.length / 3; t++) {
      if (av.triKind[t] !== KIND.body) continue;
      const b = dom(av.verts[av.tri[t * 3]]);
      if (b === BI['wrist.L'] || b === BI['wrist.R']) out.push(t);
    }
    return out;
  };
  /** Robust skin statistics (median, MAD) of the warm-coloured texels on the hands. */
  const skinStats = (av, img) => {
    const m = triMask(av, handTris(av), img);
    const L = [], A = [], B = [];
    for (let i = 0; i < img.w * img.h; i++) {
      if (!m[i]) continue;
      const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
      if (l[1] < 3 || l[2] < 5 || l[0] < 12 || l[0] > 92) continue;
      L.push(l[0]); A.push(l[1]); B.push(l[2]);
    }
    let face = false;
    if (L.length < 60) {
      face = true;
      // Gloved hands: take the face instead (head texture, warm skin texels).
      const hm = [];
      for (let t = 0; t < av.tri.length / 3; t++) if (av.triKind[t] === KIND.head && !av.verts[av.tri[t * 3]].eye) hm.push(t);
      const himg = av === base ? headC : loadImg(av.prefix.headC, T, T);
      const m2 = triMask(av, hm, himg);
      for (let i = 0; i < T * T; i++) {
        if (!m2[i]) continue;
        const l = rgb2lab(himg.d[i * 4], himg.d[i * 4 + 1], himg.d[i * 4 + 2]);
        if (l[1] < 3 || l[2] < 5 || l[0] < 12 || l[0] > 92) continue;
        L.push(l[0]); A.push(l[1]); B.push(l[2]);
      }
    }
    const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
    const mad = (a, m0) => 1.4826 * med(a.map((v) => Math.abs(v - m0)));
    const mu = [med(L), med(A), med(B)];
    return { mu, sd: [mad(L, mu[0]) + 1, mad(A, mu[1]) + 0.5, mad(B, mu[2]) + 0.5], n: L.length, face };
  };
  /** Binary morphology on a T x T mask. */
  const morph = (m, r, grow) => {
    const out = new Uint8Array(T * T);
    const tmp = new Uint8Array(T * T);
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = grow ? 0 : 1;
      for (let k = -r; k <= r && (grow ? !v : v); k++) {
        const xx = x + k;
        const q = xx >= 0 && xx < T ? m[y * T + xx] : 0;
        if (grow ? q : !q) v = grow ? 1 : 0;
      }
      tmp[y * T + x] = v;
    }
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = grow ? 0 : 1;
      for (let k = -r; k <= r && (grow ? !v : v); k++) {
        const yy = y + k;
        const q = yy >= 0 && yy < T ? tmp[yy * T + x] : 0;
        if (grow ? q : !q) v = grow ? 1 : 0;
      }
      out[y * T + x] = v;
    }
    return out;
  };
  /**
   * Keep only coherent skin: connected regions of a fair size whose mean colour is itself
   * close to the skin colour. Garments near skin in colour (a tan-ish pink plaid, highlights on
   * brown cotton) pass the per-texel test in scattered specks or in regions whose average sits
   * off the skin colour; real skin regions (hands, neck, arms, face) are large and centred.
   */
  const coherentSkin = (img, m, st) => {
    const lab = (i) => rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
    const seen = new Uint8Array(T * T);
    const out = new Uint8Array(T * T);
    const minArea = Math.max(80, Math.round(T * T * 0.0005));
    const stack = [];
    for (let s0 = 0; s0 < T * T; s0++) {
      if (!m[s0] || seen[s0]) continue;
      const comp = [];
      let sa = 0, sb = 0;
      stack.push(s0);
      seen[s0] = 1;
      while (stack.length) {
        const i = stack.pop();
        comp.push(i);
        const l = lab(i);
        sa += l[1];
        sb += l[2];
        const x = i % T, y = (i / T) | 0;
        for (const j of [x > 0 ? i - 1 : -1, x < T - 1 ? i + 1 : -1, y > 0 ? i - T : -1, y < T - 1 ? i + T : -1]) {
          if (j >= 0 && m[j] && !seen[j]) {
            seen[j] = 1;
            stack.push(j);
          }
        }
      }
      const da = (sa / comp.length - st.mu[1]) / (st.sd[1] + 2), db = (sb / comp.length - st.mu[2]) / (st.sd[2] + 2);
      if (comp.length >= minArea && da * da + db * db < 1.2) for (const i of comp) out[i] = 1;
    }
    return out;
  };
  /** Move skin texels (close to `src` in chroma) of a region to the `dst` skin colour. */
  const moveSkin = (img, region, src, dst, label) => {
    let m = new Uint8Array(T * T);
    for (let i = 0; i < T * T; i++) {
      if (!region[i]) continue;
      const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
      const da = (l[1] - src.mu[1]) / (src.sd[1] + 2), db = (l[2] - src.mu[2]) / (src.sd[2] + 2);
      const okL = l[0] > src.mu[0] - 4 * src.sd[0] - 18 && l[0] < src.mu[0] + 3 * src.sd[0] + 12;
      if (okL && da * da + db * db < 9) m[i] = 1;
    }
    // Closing fills hair and freckles; opening removes specks on garments; a final grow
    // reaches the UV island edges (no light seams under mipmapping).
    m = morph(morph(m, 3, true), 3, false);
    // Body textures mix skin and clothes; the head region is head triangles only already, and
    // a face's mean colour can sit away from the hands' (that rejected whole faces).
    if (label !== 'head') m = coherentSkin(img, m, src);
    m = morph(m, 4, true);
    let moved = 0;
    for (let i = 0; i < T * T; i++) {
      if (!m[i] || !region[i]) continue;
      const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
      const o = [0, 1, 2].map((c) => (l[c] - src.mu[c]) * Math.min(c === 0 ? 1.15 : 0.9, dst.sd[c] / src.sd[c]) + dst.mu[c]);
      img.d.set(lab2rgb(o[0], o[1], o[2]), i * 4);
      moved++;
    }
    console.log(`  ${name}: ${label} skin ${src.mu.map((v) => v.toFixed(0))}±${src.sd.map((v) => v.toFixed(0))} -> ${dst.mu.map((v) => v.toFixed(0))}, ${(moved / 1e3).toFixed(0)}k texels`);
    return m;
  };
  /** Skin texels of a region (same chroma test as moveSkin, without moving them). */
  const skinOf = (img, region, st) => {
    let m = new Uint8Array(T * T);
    for (let i = 0; i < T * T; i++) {
      if (!region[i]) continue;
      const l = rgb2lab(img.d[i * 4], img.d[i * 4 + 1], img.d[i * 4 + 2]);
      const da = (l[1] - st.mu[1]) / (st.sd[1] + 2), db = (l[2] - st.mu[2]) / (st.sd[2] + 2);
      if (l[0] > st.mu[0] - 4 * st.sd[0] - 18 && l[0] < st.mu[0] + 3 * st.sd[0] + 12 && da * da + db * db < 9) m[i] = 1;
    }
    m = morph(morph(m, 3, true), 3, false);
    m = coherentSkin(img, m, st);
    const g = morph(m, 4, true);
    for (let i = 0; i < T * T; i++) g[i] = g[i] && region[i] ? 1 : 0;
    return g;
  };
  const headRel = donor ? spec.head : spec.base;
  const guard = SET === 'b' ? hairGuard(headSrc, headC) : null;
  if (guard && spec.eth !== 'other') {
    // Painted hair: single pale strands and specks (dandruff-like at a few metres) down to the
    // hair about them.
    const Y = new Float32Array(T * T);
    for (let i = 0; i < T * T; i++) Y[i] = guard[i] ? 0.2126 * headC.d[i * 4] + 0.7152 * headC.d[i * 4 + 1] + 0.0722 * headC.d[i * 4 + 2] : 0;
    const mean = maskedBlur(Y, guard, T, T, 24);
    for (let i = 0; i < T * T; i++) {
      if (!guard[i] || mean[i] > 90 || Y[i] <= mean[i] * 1.25) continue;
      const k = (mean[i] * 1.25 + (Y[i] - mean[i] * 1.25) * 0.25) / Y[i];
      for (let c = 0; c < 3; c++) headC.d[i * 4 + c] = Math.round(headC.d[i * 4 + c] * k);
    }
  }
  const kept = guard ? headC.d.slice() : null;
  const keepHair = () => {
    if (kept) for (let i = 0; i < T * T; i++) if (guard[i]) headC.d.set(kept.subarray(i * 4, i * 4 + 3), i * 4);
  };
  if (spec.darkHairHead) {
    // Blonde hair painted in the head texture itself (no hair cards): dye it near-black, before
    // the skin tone transfer (which would shift the blonde towards skin and hide it).
    // Blonde and this skin share hue and saturation, so the dye is limited to the scalp in
    // mesh space: above the forehead at the front, down to the nape at the sides and back.
    const hT = [];
    for (let t = 0; t < headSrc.tri.length / 3; t++) if (headSrc.triKind[t] === KIND.head) hT.push(t);
    const ev = headSrc.verts.filter((v) => v.eye && v.kind === KIND.head);
    const eyeY = ev.reduce((a, v) => a + v.p[1], 0) / Math.max(1, ev.length);
    const eyeZ = ev.reduce((a, v) => a + v.p[2], 0) / Math.max(1, ev.length);
    let cz = 0, ymax = -1e9;
    for (const t of hT) for (let c = 0; c < 3; c++) { const v = headSrc.verts[headSrc.tri[t * 3 + c]]; cz += v.p[2]; ymax = Math.max(ymax, v.p[1]); }
    cz /= hT.length * 3;
    const fw = Math.sign(eyeZ - cz) || 1;
    const top = ymax - eyeY; // eye line to crown
    const scalp = hT.filter((t) => {
      for (let c = 0; c < 3; c++) {
        const v = headSrc.verts[headSrc.tri[t * 3 + c]];
        const f = ((v.p[2] - cz) * fw) / Math.max(1e-3, eyeZ - cz); // 1 at the eyes, < 0 behind
        if (f < -1.05) continue; // ponytail, well behind the skull
        const minY = f > 0.55 ? eyeY + 0.42 * top : f > 0.1 ? eyeY + 0.2 * top : eyeY - 0.75 * top;
        if (v.p[1] < minY) return false;
      }
      return true;
    });
    const sm = triMask(headSrc, scalp, headC);
    const all = spec.darkHairHead === 'all';
    // 'all' dyes every scalp texel, so the mask's triangle edges would show as a stepped hairline:
    // soften the mask, and leave texels that look like the forehead skin alone.
    let soft = null, skin = null;
    if (all) {
      const W = headC.w, Hh = headC.h, R = Math.max(2, Math.round(W / 160));
      const a = Float32Array.from(sm, (v) => (v ? 1 : 0)), b = new Float32Array(a.length);
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
          let acc = 0, c = 0;
          for (let d = -R; d <= R; d++) { const xx = x + d; if (xx >= 0 && xx < W) { acc += a[y * W + xx]; c++; } }
          b[y * W + x] = acc / c;
        }
        for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
          let acc = 0, c = 0;
          for (let d = -R; d <= R; d++) { const yy = y + d; if (yy >= 0 && yy < Hh) { acc += b[yy * W + x]; c++; } }
          a[y * W + x] = acc / c;
        }
      }
      soft = a;
      // forehead skin: head triangles between the brows and the hairline, at the front
      const fore = hT.filter((t) => {
        const v = headSrc.verts[headSrc.tri[t * 3]];
        const f = ((v.p[2] - cz) * fw) / Math.max(1e-3, eyeZ - cz);
        return f > 0.6 && v.p[1] > eyeY + 0.14 * top && v.p[1] < eyeY + 0.3 * top;
      });
      const fm = triMask(headSrc, fore, headC);
      const acc = [0, 0, 0]; let c = 0;
      for (let i = 0; i < fm.length; i++) if (fm[i] && !sm[i]) { const L = rgb2lab(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]); acc[0] += L[0]; acc[1] += L[1]; acc[2] += L[2]; c++; }
      if (c > 50) skin = acc.map((v) => v / c);
    }
    let n = 0;
    for (let i = 0; i < headC.w * headC.h; i++) {
      const w0 = all ? soft[i] : sm[i] ? 1 : 0;
      if (w0 <= 0.01) continue;
      const [h, sat, val] = rgb2hsv(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]);
      // 'all': brown hair with light streaks and grey patches too (every scalp texel, strand
      // contrast kept); otherwise blonde only.
      if (!all && (h < 15 || h > 65 || sat < 0.25 || val < 0.2)) continue;
      let w = w0;
      if (all && skin) {
        const L = rgb2lab(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]);
        const dE = Math.hypot(L[0] - skin[0], L[1] - skin[1], L[2] - skin[2]);
        w *= Math.min(1, Math.max(0, (dE - 6) / 12));
        if (w <= 0.01) continue;
      }
      const k = all ? 0.04 + Math.pow(val, 1.6) * 0.3 : Math.pow(val, 1.4) * 0.4;
      const dye = [255 * k * 0.5 + 8, 255 * k * 0.45 + 7, 255 * k * 0.4 + 6];
      for (let j = 0; j < 3; j++) headC.d[i * 4 + j] = Math.round(headC.d[i * 4 + j] * (1 - w) + dye[j] * w);
      n++;
    }
    // Hair cards (the ponytail) too: near-black with the strand contrast kept.
    let m = 0;
    for (let i = 0; i < hairC.w * hairC.h; i++) {
      if (hairC.d[i * 4 + 3] < 8) continue;
      const y = (0.2126 * hairC.d[i * 4] + 0.7152 * hairC.d[i * 4 + 1] + 0.0722 * hairC.d[i * 4 + 2]) / 255;
      const k = 0.06 + 0.22 * Math.pow(y, 1.3);
      hairC.d.set([Math.round(255 * k), Math.round(255 * k * 0.9), Math.round(255 * k * 0.82)], i * 4);
      m++;
    }
    console.log(`  ${name}: hair in head texture dyed ${(n / 1e3).toFixed(0)}k texels, hair cards ${(m / 1e3).toFixed(0)}k`);
  }
  // Own head of a European-looking library face in the Seoul crowd: East Asian eye region
  // (face_ea.mjs; spec.eyes picks the donor head, null keeps the own).
  if ((!donor || spec.tone) && name !== 'hero' && spec.eth !== 'other' && !ASIAN_OWN.has(headRel)) {
    const eyeDonor = spec.eyes === undefined ? (spec.sex === 'f' ? ASIAN_F_MID : ASIAN_M) : spec.eyes;
    if (eyeDonor) {
      const n = eyeTransplant(headC, headRel, eyeDonor, loadImg(readTexPrefix(eyeDonor).headC, T, T), HERE, { brows: spec.sex === 'm' && spec.style !== 'child' });
      console.log(`  ${name}: eye region from ${basename(eyeDonor)} (${(n / 1e3).toFixed(0)}k texels)`);
    }
  }
  const toneRef = spec.tone ? loadAvatar(spec.tone) : null;
  const skinRef = donor && spec.skin ? donor : toneRef;
  if (skinRef) {
    const src = skinStats(base, bodyC);
    const dst = skinStats(skinRef, loadImg(skinRef.prefix.bodyC, T, T));
    // Face-based statistics (gloved hands) would catch brown clothes on the body: head only.
    if (!src.face) moveSkin(bodyC, bodyMaskAll, src, dst, 'body');
    if (toneRef) {
      // Same head, East Asian colouring: skin, dark brown irises, black (or dyed) hair. A head
      // from another avatar starts from that avatar's own skin.
      const hsrc = donor ? skinStats(donor, loadImg(donor.prefix.bodyC, T, T)) : src;
      const headTris = [];
      for (let t = 0; t < headSrc.tri.length / 3; t++) if (headSrc.triKind[t] === KIND.head) headTris.push(t);
      moveSkin(headC, triMask(headSrc, headTris, headC), hsrc, dst, 'head');
      const eyeTris = headTris.filter((t) => headSrc.verts[headSrc.tri[t * 3]].eye);
      const eyeMask = triMask(headSrc, eyeTris, headC);
      let iris = 0;
      for (let i = 0; i < T * T; i++) {
        if (!eyeMask[i]) continue;
        const [h, sat, val] = rgb2hsv(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]);
        if (sat < 0.12 || val > 0.92) continue; // sclera and highlights stay
        const y = 0.2126 * headC.d[i * 4] + 0.7152 * headC.d[i * 4 + 1] + 0.0722 * headC.d[i * 4 + 2];
        const k = Math.min(1, y / 140);
        headC.d.set([Math.round(70 * k + 12), Math.round(44 * k + 8), Math.round(28 * k + 6)], i * 4);
        iris++;
        void h;
      }
      // Hair cards: near-black, keeping strand contrast.
      if (!guard) for (let i = 0; i < hairC.w * hairC.h; i++) {
        if (hairC.d[i * 4 + 3] < 8) continue;
        const y = 0.2126 * hairC.d[i * 4] + 0.7152 * hairC.d[i * 4 + 1] + 0.0722 * hairC.d[i * 4 + 2];
        const k = Math.pow(y / 255, 0.8) * 0.45;
        hairC.d.set([Math.round(255 * k * 0.55 + 6), Math.round(255 * k * 0.5 + 5), Math.round(255 * k * 0.46 + 5)], i * 4);
      }
      console.log(`  ${name}: irises ${(iris / 1e3).toFixed(1)}k texels, ${guard ? 'hair kept' : 'hair darkened'}`);
    }
  }
  if (spec.greyHair) {
    // Grey to white hair, strand contrast kept.
    const g = spec.greyHair;
    for (let i = 0; i < hairC.w * hairC.h; i++) {
      if (hairC.d[i * 4 + 3] < 8) continue;
      const y = 0.2126 * hairC.d[i * 4] + 0.7152 * hairC.d[i * 4 + 1] + 0.0722 * hairC.d[i * 4 + 2];
      const v = Math.min(255, 70 + y * 0.9);
      for (let c = 0; c < 3; c++) hairC.d[i * 4 + c] = Math.round(hairC.d[i * 4 + c] * (1 - g) + v * (c === 2 ? 1.02 : 1) * g);
    }
  }

  // ---------------------------------------------------------------- baked light out of the skin
  {
    const st = skinStats(base, bodyC);
    const bodySkin = st.face ? new Uint8Array(T * T) : skinOf(bodyC, bodyMaskAll, st);
    const nb = delight(bodyC, bodySkin, 0.75, 40);
    // Face and neck of the head texture: flatten less (keep the face's own form).
    const hTris = [];
    for (let t = 0; t < headSrc.tri.length / 3; t++) if (headSrc.triKind[t] === KIND.head && !headSrc.verts[headSrc.tri[t * 3]].eye) hTris.push(t);
    const hMask = triMask(headSrc, hTris, headC);
    const hs = labStats(headC, hMask);
    const headSkin = skinOf(headC, hMask, { mu: hs.mu, sd: hs.sd.map((v) => v * 0.6 + 1) });
    const nh = delight(headC, headSkin, 0.45, 24);
    // The head textures darken their lowest neck strip (blend zone for their own body):
    // bring it to the neck skin just above, so no band shows at the collar.
    {
      const nj = headSrc.bpos['Bip01_Neck'][1];
      const cy = (t) => (headSrc.verts[headSrc.tri[t * 3]].p[1] + headSrc.verts[headSrc.tri[t * 3 + 1]].p[1] + headSrc.verts[headSrc.tri[t * 3 + 2]].p[1]) / 3;
      const lowM = triMask(headSrc, hTris.filter((t) => cy(t) < nj + 0.015), headC);
      const upM = triMask(headSrc, hTris.filter((t) => cy(t) > nj + 0.03 && cy(t) < nj + 0.075), headC);
      // The darkened strip itself fails skin detection (that is the problem), so the low mask
      // takes every texel of those triangles but the near-white ones (stubble edges, specks).
      for (let i = 0; i < T * T; i++) {
        if (lowM[i]) {
          const l = rgb2lab(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]);
          lowM[i] = l[0] < 80 ? 1 : 0;
        }
        upM[i] = upM[i] && headSkin[i] ? 1 : 0;
      }
      const a = labStats(headC, lowM), b = labStats(headC, upM);
      if (a.n > 50 && b.n > 50) {
        for (let i = 0; i < T * T; i++) {
          if (!lowM[i]) continue;
          const l = rgb2lab(headC.d[i * 4], headC.d[i * 4 + 1], headC.d[i * 4 + 2]);
          headC.d.set(lab2rgb(l[0] - a.mu[0] + b.mu[0], l[1] - a.mu[1] + b.mu[1], l[2] - a.mu[2] + b.mu[2]), i * 4);
        }
        console.log(`  ${name}: lower neck ${a.mu.map((v) => v.toFixed(0))} -> ${b.mu.map((v) => v.toFixed(0))}`);
      }
      if (process.env.DEBUGNECK) for (let i = 0; i < T * T; i++) if (lowM[i]) headC.d.set([0, 255, 0], i * 4);
    }
    // Head swap: the body's own neck under the new head takes the head's neck colour.
    if (donor) {
      const neckY = base.bpos['Bip01_Neck'][1] - 0.05;
      const neckBody = bodyTris.filter((t) => base.triKind[t] === KIND.body && [0, 1, 2].every((c) => base.verts[base.tri[t * 3 + c]].p[1] > neckY));
      const nm = triMask(base, neckBody, bodyC);
      // The loose warm-texel rule only near the neck axis: on the shoulder tops it took jacket
      // and shirt fabric in shadow for skin.
      const nk0 = base.bpos['Bip01_Neck'];
      const nmNear = triMask(base, neckBody.filter((t) => [0, 1, 2].every((k) => {
        const p = base.verts[base.tri[t * 3 + k]].p;
        return Math.abs(p[0] - nk0[0]) < 0.075 && Math.abs(p[2] - nk0[2]) < 0.085;
      })), bodyC);
      const nmSkin = new Uint8Array(T * T);
      // Skin detection misses the base body's shadowed back of the neck (it read as a dark band
      // above the collar): in the neck region take every warm, not-light texel (not the shirt).
      for (let i = 0; i < T * T; i++) {
        if (!nm[i]) continue;
        const l = rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
        nmSkin[i] = bodySkin[i] || (nmNear[i] && l[0] < 72 && Math.hypot(l[1], l[2]) > 6 && l[2] > 2) ? 1 : 0;
      }
      const dTris = hTris.filter((t) => dom(headSrc.verts[headSrc.tri[t * 3]]) === BI.neck);
      const dm = triMask(headSrc, dTris, headC);
      for (let i = 0; i < T * T; i++) dm[i] = dm[i] && headSkin[i] ? 1 : 0;
      const dst = labStats(headC, dm);
      const src = labStats(bodyC, nmSkin);
      if (src.n > 50 && dst.n > 50) {
        for (let i = 0; i < T * T; i++) {
          if (!nmSkin[i]) continue;
          const l = rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
          const o = [0, 1, 2].map((c) => (l[c] - src.mu[c]) * Math.min(1, dst.sd[c] / src.sd[c]) + dst.mu[c]);
          bodyC.d.set(lab2rgb(o[0], o[1], o[2]), i * 4);
        }
      }
      // Collar ring (see the neck drop): every texel but the shirt's light fabric takes the
      // head's neck tone, keeping its own relative lightness (fabric folds are not skin, but the
      // ring is skin from the neck down to the collar edge).
      if (spec._collarTris?.length) {
        const cm = triMask(base, spec._collarTris, bodyC);
        let n = 0;
        const ring = new Uint8Array(T * T);
        for (let i = 0; i < T * T; i++) {
          if (!cm[i] || nmSkin[i]) continue;
          const l = rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
          if (l[0] > 75 && Math.hypot(l[1], l[2]) < 12) continue; // white / grey fabric
          ring[i] = 1;
        }
        const rs = labStats(bodyC, ring);
        if (rs.n > 20) {
          for (let i = 0; i < T * T; i++) {
            if (!ring[i]) continue;
            const l = rgb2lab(bodyC.d[i * 4], bodyC.d[i * 4 + 1], bodyC.d[i * 4 + 2]);
            bodyC.d.set(lab2rgb((l[0] - rs.mu[0]) * 0.5 + dst.mu[0], dst.mu[1], dst.mu[2]), i * 4);
            n++;
          }
        }
        if (process.env.DEBUGNECK) for (let i = 0; i < T * T; i++) if (cm[i]) bodyC.d.set([255, 0, 0], i * 4);
        console.log(`  ${name}: collar ring repainted (${n} texels)`);
      }
      if (process.env.DEBUGNECK) for (let i = 0; i < T * T; i++) if (nm[i]) bodyC.d.set([0, 0, 255], i * 4);
      console.log(`  ${name}: neck matched to head (${src.n} texels)`);
    }
    console.log(`  ${name}: de-lit skin body ${(nb / 1e3).toFixed(0)}k, head ${(nh / 1e3).toFixed(0)}k texels`);
  }

  keepHair();
  // Pad the UV islands with their own edge colours (untouched source texels outside the
  // islands would bleed in as light lines under mipmapping).
  {
    const cov = triMask(base, bodyTris.filter((t) => base.triKind[t] === KIND.body), bodyC);
    dilate(bodyC.d, cov, T, 12);
    dilate(bodyS.d, cov, T, 12);
  }

  // ---------------------------------------------------------------- atlas
  const P = spec.legs || spec.padding ? S / 2 : 0;
  const W = S, H = (S * 3) / 2 + P;
  const colour = new Uint8Array(W * H * 4);
  const normal = new Uint8Array(W * H * 4);
  const put = (dst, src, x0, y0, w, h, fn) => {
    // Nearest-neighbour downsample by box filter of the source.
    const sx = src.w / w, sy = src.h / h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const acc = [0, 0, 0, 0];
      let n = 0;
      for (let yy = Math.floor(y * sy); yy < Math.floor((y + 1) * sy); yy++) for (let xx = Math.floor(x * sx); xx < Math.floor((x + 1) * sx); xx++) {
        const o = (yy * src.w + xx) * 4;
        for (let k = 0; k < 4; k++) acc[k] += src.d[o + k];
        n++;
      }
      const px = fn(acc.map((a) => a / n), x, y);
      dst.set(px, ((y0 + y) * W + x0 + x) * 4);
    }
  };
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  // Colour: body (top 2/3), head and hair (bottom third).
  put(colour, bodyC, 0, P, W, S, (c) => [c[0], c[1], c[2], 255]);
  put(colour, headC, 0, P + S, W / 2, S / 2, (c) => [c[0], c[1], c[2], 255]);
  put(colour, hairC, W / 2, P + S, W / 2, S / 2, (c) => c);
  // Normal (RG) + specular (B).
  const specOf = (img) => (x, y, w, h) => {
    const o = (Math.floor((y / h) * img.h) * img.w + Math.floor((x / w) * img.w)) * 4;
    return lum([img.d[o], img.d[o + 1], img.d[o + 2]]);
  };
  const bS = specOf(bodyS), hS = specOf(headS);
  put(normal, bodyN, 0, P, W, S, (c, x, y) => [c[0], c[1], bS(x, y, W, S), 255]);
  put(normal, headN, 0, P + S, W / 2, S / 2, (c, x, y) => [c[0], c[1], hS(x, y, W / 2, S / 2), 255]);
  put(normal, blankImg(T, T / 2, [128, 128, 40, 255]), W / 2, P + S, W / 2, S / 2, (c) => c);
  if (P && spec.padding && !spec.legs) {
    const { C, N } = paintCoat(W, P, spec.padding.colour, spec._coat);
    colour.set(C, 0);
    normal.set(N, 0);
  }
  if (P && spec._legsAv) {
    const la = spec._legsAv;
    const lc = loadImg(la.prefix.bodyC, T, T), ln = loadImg(la.prefix.bodyN, T, T), ls = loadImg(la.prefix.bodyS, T, T);
    const rc = spec.legsRecolor;
    if (rc) {
      // Re-dye the jeans, keeping the wash and seams.
      let n = 0;
      for (let i = 0; i < T * T; i++) {
        const [h, sat] = rgb2hsv(lc.d[i * 4], lc.d[i * 4 + 1], lc.d[i * 4 + 2]);
        if (h < rc.hue[0] || h > rc.hue[1] || sat < rc.minSat) continue;
        const y = 0.2126 * lc.d[i * 4] + 0.7152 * lc.d[i * 4 + 1] + 0.0722 * lc.d[i * 4 + 2];
        const k = Math.pow(y / 128, 0.85);
        for (let c = 0; c < 3; c++) lc.d[i * 4 + c] = Math.min(255, Math.round(rc.to[c] * k));
        n++;
      }
      console.log(`  ${name}: jeans re-dyed ${(n / 1e3).toFixed(0)}k texels`);
    }
    const lS = specOf(ls);
    put(colour, lc, 0, 0, W / 2, P, (c) => [c[0], c[1], c[2], 255]);
    put(normal, ln, 0, 0, W / 2, P, (c, x, y) => [c[0], c[1], lS(x, y, W / 2, P), 255]);
  }
  // Flip rows (KTX2 first row = v 0).
  const flip = (d) => {
    const o = new Uint8Array(d.length);
    for (let y = 0; y < H; y++) o.set(d.subarray(y * W * 4, (y + 1) * W * 4), (H - 1 - y) * W * 4);
    return o;
  };
  return { colour: flip(colour), normal: flip(normal), W, H };
}

// ------------------------------------------------------------------ LOD + encode
function lod(v, idx, ratio) {
  const pos = new Float32Array(v.length * 3);
  const att = new Float32Array(v.length * 2);
  v.forEach((q, i) => {
    pos.set(q.p, i * 3);
    att.set(q.auv, i * 2);
  });
  const I = new Uint32Array(idx);
  const want = Math.floor((I.length / 3) * ratio) * 3;
  const [s] = MeshoptSimplifier.simplifyWithAttributes(I, pos, 3, att, 2, [1, 1], null, want, 0.04, []);
  return Array.from(s);
}
/** 2x2 box filter of an RGBA image. */
function halve(rgba, w, h) {
  const W = w >> 1, H = h >> 1, out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let c = 0; c < 4; c++) {
        const i = (y * 2 * w + x * 2) * 4 + c;
        out[(y * W + x) * 4 + c] = (rgba[i] + rgba[i + 4] + rgba[i + w * 4] + rgba[i + w * 4 + 4] + 2) >> 2;
      }
  return out;
}

function encode(rgba, w, h, srgb, uastc) {
  const enc = new basis.BasisEncoder();
  try {
    enc.setSliceSourceImage(0, rgba, w, h, 0);
    enc.setCreateKTX2File(true);
    enc.setMipGen(true);
    (enc.setKTX2AndBasisSRGBTransferFunc ?? enc.setKTX2SRGBTransferFunc).call(enc, srgb);
    enc.setUASTC(uastc);
    if (uastc) {
      enc.setKTX2UASTCSupercompression(true);
      enc.setRDOUASTC(true);
      enc.setRDOUASTCQualityScalar(Number(process.env.RDO ?? 1.0));
    } else enc.setQualityLevel?.(200);
    if (!srgb) (enc.setNormalMapPreset ?? enc.setNormalMap)?.call(enc);
    const buf = new Uint8Array(w * h * 6 + 65536);
    const n = enc.encode(buf);
    if (!n) throw new Error('encode failed');
    return buf.slice(0, n);
  } finally {
    enc.delete();
  }
}

// ------------------------------------------------------------------ build
const header = { bones: BONES, parents: BONES.map((b) => (PARENT[b] ? BI[PARENT[b]] : -1)), fps: 30, format: 'rocketbox-1', variants: {}, clips: {} };
const chunks = [];
let offset = 0;
const push = (arr) => {
  const buf = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const pad = (4 - (buf.length % 4)) % 4;
  chunks.push(buf, Buffer.alloc(pad));
  const at = offset;
  offset += buf.length + pad;
  return at;
};
const built = {};
for (const [name, spec] of Object.entries(SET === 'b' ? SECOND : VARIANTS)) {
  if (ONLY && !ONLY.includes(name)) continue;
  const b = buildVariant(name, spec);
  Object.assign(b, soleOf(b.verts), hipsOf(b.verts, b.pivot), { profile: footProfile(b.verts, b.pivot) });
  built[name] = b;
  const nv = b.verts.length;
  if (nv > 65535) throw new Error(name + ': too many vertices');
  const pos = new Float32Array(nv * 3), nrm = new Int8Array(nv * 4), uv = new Uint16Array(nv * 2), sk = new Uint8Array(nv * 4), sw = new Uint8Array(nv * 4);
  b.verts.forEach((v, i) => {
    pos.set(v.p, i * 3);
    for (let k = 0; k < 3; k++) nrm[i * 4 + k] = Math.round(v.n[k] * 127);
    uv[i * 2] = Math.round(v.auv[0] * 65535);
    uv[i * 2 + 1] = Math.round(v.auv[1] * 65535);
    let tot = 0;
    for (let k = 0; k < 4; k++) {
      sk[i * 4 + k] = v.skin[k] ? v.skin[k][0] : 0;
      sw[i * 4 + k] = v.skin[k] ? Math.round(v.skin[k][1] * 255) : 0;
      tot += sw[i * 4 + k];
    }
    sw[i * 4] += 255 - tot;
  });
  // DUMP=<dir>: mesh and atlas for a look before encoding (people/look.py); nothing else is written.
  if (process.env.DUMP) {
    writeFileSync(join(process.env.DUMP, name + '.json'), JSON.stringify({ W: b.W, H: b.H, p: b.verts.map((v) => v.p), n: b.verts.map((v) => v.n), uv: b.verts.map((v) => v.auv), tris: b.tris }));
    writeFileSync(join(process.env.DUMP, name + '.rgba'), b.colour);
    writeFileSync(join(process.env.DUMP, name + '_n.rgba'), b.normal);
    continue;
  }
  const lods = [b.tris, lod(b.verts, b.tris, 0.3), lod(b.verts, b.tris, 0.1)];
  const hero = name === 'hero';
  const cName = `person_${name}_c.ktx2`, nName = `person_${name}_n.ktx2`;
  const cLo = `person_${name}_c_lo.ktx2`, nLo = `person_${name}_n_lo.ktx2`;
  if (!skipTex(name)) {
    writeFileSync(join(TEX, cName), encode(b.colour, b.W, b.H, true, hero));
    writeFileSync(join(TEX, nName), encode(b.normal, b.W, b.H, false, true));
    if (hero) {
      // Half-size pair the game starts with; the full pair replaces it once downloaded.
      writeFileSync(join(TEX, cLo), encode(halve(b.colour, b.W, b.H), b.W / 2, b.H / 2, true, true));
      writeFileSync(join(TEX, nLo), encode(halve(b.normal, b.W, b.H), b.W / 2, b.H / 2, false, true));
    }
  }
  header.variants[name] = {
    verts: nv, sex: b.sex, style: spec.style ?? 'adult', eth: spec.eth ?? 'ea', pivots: b.pivot.flat(),
    defs: BONES.flatMap((bn) => [...b.defs[bn][1], ...b.defs[bn][2]]),
    pos: push(pos), nrm: push(nrm), uv: push(uv), skin: push(sk), weight: push(sw),
    lods: lods.map((l) => ({ count: l.length, idx: push(new Uint16Array(l)) })),
    colour: cName, normal: nName, ...(hero ? { colourLo: cLo, normalLo: nLo } : {}),
  };
  const h = Math.max(...b.verts.map((v) => v.p[1]));
  console.log(`${name}: ${nv} verts, LOD tris ${lods.map((l) => l.length / 3).join('/')}, height ${h.toFixed(2)} m${b.W ? `, atlas ${b.W}x${b.H}` : ''}`);
}
if (process.env.DUMP) process.exit(0);
const { clips, buffer: animBuf } = buildClips(built, header.fps);
header.clips = clips;
header.anim = `people${SUFFIX}_anim.binz`;
header.animFormat = 'i16';
writeFileSync(join(OUT, `people${SUFFIX}_anim.binz`), gzipSync(animBuf, { level: 9 }));
header.byteLength = offset;
// .binz = gzip: the static host does not compress binary files on the fly.
writeFileSync(join(OUT, `people${SUFFIX}.binz`), gzipSync(Buffer.concat(chunks), { level: 9 }));
writeFileSync(join(OUT, `people${SUFFIX}.json`), JSON.stringify(header));
console.log(`wrote ${(offset / 1024).toFixed(0)} KB`);
