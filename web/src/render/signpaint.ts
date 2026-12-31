// The worker that paints shop signs again at full size (render/signhd.ts asks for them): the same
// designs and the same painter the atlas was made with (tools/signgen), with the letters of the
// open fonts the signs use (tools/signgen/hd_data.mjs, hd_fonts.py), each font fetched with the
// first sign that wants it.
// @ts-expect-error (plain modules shared with the generator)
import { FALLBACK, DENSITY, makeDesign, setRegion } from '../../../tools/signgen/design.mjs';
// @ts-expect-error (as above)
import { asRelief, lettersOf, paintSign, parseFont, reliefKind, sizeOf, withFallbacks } from '../../../tools/signgen/paint.mjs';

export interface Ask { label: number; w: number; h: number; levels: number }
export interface Painted { label: number; w: number; h: number; mips: Uint8Array[]; ms: number; relief: number }

/** Most pixels to a metre: beyond this the paper itself would be soft. */
const DMAX = 170;
/** Clear pixels round the sign in its slot (the sign's edge colours go on into them). */
const PAD = 4;

interface Face { family: string; weight: number; file: string; parts: [number, number, string][]; got?: Promise<void> }
type Col = { words?: unknown[]; v: unknown[] };
interface Reqs { region: string; n: number; moved: number[]; cols: Record<string, Col> }
interface Design { kind: string; style: string; w: number; h: number; dens?: number; _scale?: number }

let base = '';
let data: Promise<{ reqs: Reqs; from: Map<number, number>; faces: Face[] }> | null = null;
const json = async (f: string) => {
  const r = await fetch(`${base}data/signhd/${f}`);
  if (!r.ok) throw new Error(`${f}: ${r.status}`);
  return r.json();
};
let region = 'seoul';
const load = () =>
  (data ??= Promise.all([json(`${region}.json`), json('fonts.json')]).then(([reqs, faces]: [Reqs, Face[]]) => {
    const from = new Map<number, number>();
    for (let i = 0; i < reqs.moved.length; i += 2) from.set(reqs.moved[i], reqs.moved[i + 1]);
    return { reqs, from, faces };
  }));

/** The weight a browser would take (CSS fonts, 5.2). */
function nearest(faces: Face[], fam: string, w: number): Face | undefined {
  const own = faces.filter((f) => f.family === fam);
  const lo = own.filter((f) => f.weight < w).sort((a, b) => b.weight - a.weight), hi = own.filter((f) => f.weight > w).sort((a, b) => a.weight - b.weight);
  const order = w >= 400 && w <= 500 ? [...hi.filter((f) => f.weight <= 500), ...lo, ...hi] : w < 400 ? [...lo, ...hi] : [...hi, ...lo];
  return own.find((f) => f.weight === w) ?? order[0];
}
const get = (f: Face) =>
  (f.got ??= (async () => {
    const r = await fetch(`${base}data/signhd/${f.file}`);
    if (!r.ok) throw new Error(`${f.file}: ${r.status}`);
    const b = await r.arrayBuffer();
    for (const [at, n, chars] of f.parts) {
      const face = new FontFace(f.family, b.slice(at, at + n), { weight: String(f.weight), unicodeRange: [...chars].map((c) => `U+${c.codePointAt(0)!.toString(16)}`).join(',') });
      (self as unknown as { fonts: FontFaceSet }).fonts.add(await face.load());
    }
  })());
async function fonts(d: Design, faces: Face[]) {
  const want = new Set<Face>();
  for (const [spec, text] of lettersOf([d]) as Map<string, string>) {
    const [face, fb = 'ko'] = spec.split('|');
    const { weight, fam } = parseFont(face) as { weight: string; fam: string };
    const chain = (spec === 'EMOJI' ? ['Noto Emoji'] : [fam, ...(FALLBACK[fb] ?? FALLBACK.ko)]).map((n: string) => nearest(faces, n, spec === 'EMOJI' ? 400 : +weight)).filter(Boolean) as Face[];
    for (const ch of new Set(text)) {
      const f = chain.find((q) => q.parts.some((p) => p[2].includes(ch)));
      if (f) want.add(f);
    }
  }
  await Promise.all([...want].map(get));
}

// (as large as the largest slot and never another size: see paintSign)
const pair = typeof OffscreenCanvas === 'undefined' ? null : Object.assign([new OffscreenCanvas(1024, 512), new OffscreenCanvas(1024, 512)], { keep: true });

async function paint(q: Ask): Promise<Painted | null> {
  const { reqs, from, faces } = await load();
  const i = from.get(q.label) ?? q.label;
  if (i < 0 || i >= reqs.n || !pair) return null;
  const req: Record<string, unknown> = {};
  for (const [k, c] of Object.entries(reqs.cols)) req[k] = c.words ? c.words[c.v[i] as number] : c.v[i];
  setRegion(reqs.region);
  if (req.r) setRegion(req.r);
  const d = withFallbacks(makeDesign(req, i)) as Design;
  await fonts(d, faces);
  const t0 = performance.now();
  // as many pixels to the metre as its slot has room for
  const unit = DENSITY[d.kind] * (d.dens ?? 1);
  const size = (D: number) => ((d._scale = D / unit), sizeOf(d) as { W: number; H: number });
  let D = Math.min(DMAX, (q.h - 2 * PAD) / d.h);
  for (let k = 0; k < 6; k++) {
    const { W, H } = size(D);
    if (W <= q.w - 2 * PAD && H <= q.h - 2 * PAD) break;
    D *= Math.min((q.w - 2 * PAD) / W, (q.h - 2 * PAD) / H) * 0.998;
  }
  const relief = reliefKind(d) as number;
  const { W, H, img } = paintSign(relief ? asRelief(d) : d, D / unit, pair) as { W: number; H: number; img: Uint8ClampedArray };
  // the slot: the sign, its edges carried on over the rest
  let src = new Uint8Array(q.w * q.h * 4), w = q.w, h = q.h;
  const px = new Uint32Array(src.buffer), im = new Uint32Array(img.buffer);
  for (let y = 0; y < h; y++) {
    const sy = Math.max(0, Math.min(H - 1, y - PAD)) * W;
    for (let x = 0; x < w; x++) px[y * w + x] = im[sy + Math.max(0, Math.min(W - 1, x - PAD))];
  }
  const mips = [src];
  for (let l = 1; l < q.levels; l++) {
    const w2 = w >> 1, h2 = h >> 1, m = new Uint8Array(w2 * h2 * 4);
    for (let y = 0; y < h2; y++)
      for (let x = 0; x < w2; x++) {
        const a = (y * 2 * w + x * 2) * 4, b = a + w * 4, o = (y * w2 + x) * 4;
        for (let c = 0; c < 4; c++) m[o + c] = (src[a + c] + src[a + 4 + c] + src[b + c] + src[b + 4 + c] + 2) >> 2;
      }
    mips.push(m);
    (src = m), (w = w2), (h = h2);
  }
  return { label: q.label, w: W, h: H, mips, ms: performance.now() - t0, relief };
}

// one after the other: the painter works on one pair of canvases
let queue: Promise<unknown> = Promise.resolve();
self.onmessage = (e: MessageEvent<Ask | { base: string; region: string }>) => {
  const q = e.data;
  if ('base' in q) return void ((base = q.base), (region = q.region));
  queue = queue.then(async () => {
    let r: Painted | null = null, err = '';
    try {
      r = await paint(q);
    } catch (x) {
      err = String(x);
    }
    if (r) (self as unknown as Worker).postMessage(r, r.mips.map((m) => m.buffer));
    else (self as unknown as Worker).postMessage({ label: q.label, error: err || 'no design' });
  });
};
