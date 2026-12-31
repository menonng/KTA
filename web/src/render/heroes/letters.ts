// Letters cut from sheet and acrylic, as a sign maker hangs them: every letter has a face, sides of its
// own colour, and stands off what it is fixed to. Outlines from open fonts (tools/letters/glyphs.py).
import * as THREE from 'three';
import glyphs from './glyphs.json';
import base from './names.json';

type Glyph = [number, number[][]];
const G = glyphs as unknown as Record<string, Record<string, Glyph>>;
const names: Record<string, { t: string; f: string }> = { ...base };
/** A name of names.json, or of a district's own. */
export type NameId = string;

/** A district's names and the outlines of their letters (districts/<id>/names.json, glyphs.json). */
export function addLetters(own: Record<string, { t: string; f: string }>, outlines: unknown) {
  for (const k in own) {
    if (names[k] && (names[k].t !== own[k].t || names[k].f !== own[k].f)) throw new Error(`two names called ${k}`);
    names[k] = own[k];
  }
  const o = outlines as typeof G;
  for (const f in o) G[f] = { ...G[f], ...o[f] };
}

export interface Cut {
  /** Outer ring and holes, counter-clockwise and clockwise, in heights of a capital letter... */
  rings: { p: number[]; smooth: boolean[] }[];
  tris: number[];
  pts: number[];
}
const made = new Map<string, Cut[]>();
const area = (r: number[]) => {
  let a = 0;
  for (let i = 0, n = r.length; i < n; i += 2) a += r[i] * r[(i + 3) % n] - r[(i + 2) % n] * r[i + 1];
  return a / 2;
};
const inside = (x: number, y: number, r: number[]) => {
  let c = false;
  for (let i = 0, n = r.length, j = n - 2; i < n; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) c = !c;
  return c;
};

/** The solid pieces of one letter (a hangul syllable is several), in thousandths of an em. */
export function cut(font: string, ch: string): Cut[] {
  const key = font + ch;
  let out = made.get(key);
  if (out) return out;
  const g = G[font]?.[ch];
  if (!g) throw new Error(`no letter ${ch} in ${font}`);
  const rings = g[1].map((r) => [...r]);
  // how many others a ring lies in: even ones are pieces, odd ones their holes
  const deep = rings.map((r, i) => rings.reduce((n, q, j) => n + (i !== j && Math.abs(area(q)) > Math.abs(area(r)) && inside(r[0], r[1], q) ? 1 : 0), 0));
  const turn = (r: number[], ccw: boolean) => {
    if (area(r) > 0 === ccw) return r;
    const o: number[] = [];
    for (let i = r.length - 2; i >= 0; i -= 2) o.push(r[i], r[i + 1]);
    return o;
  };
  out = [];
  rings.forEach((r, i) => {
    if (deep[i] % 2) return;
    const holes = rings.filter((q, j) => deep[j] === deep[i] + 1 && inside(q[0], q[1], r)).map((q) => turn(q, false));
    const all = [turn(r, true), ...holes];
    const v = all.map((q) => Array.from({ length: q.length / 2 }, (_, k) => new THREE.Vector2(q[k * 2], q[k * 2 + 1])));
    const tris = THREE.ShapeUtils.triangulateShape(v[0], v.slice(1)).flat();
    out!.push({
      rings: all.map((p) => {
        const n = p.length / 2;
        const smooth = Array.from({ length: n }, (_, k) => {
          const a = (k + n - 1) % n, b = (k + 1) % n;
          const d0 = Math.atan2(p[k * 2 + 1] - p[a * 2 + 1], p[k * 2] - p[a * 2]), d1 = Math.atan2(p[b * 2 + 1] - p[k * 2 + 1], p[b * 2] - p[k * 2]);
          return Math.cos(d1 - d0) > 0.86;
        });
        return { p, smooth };
      }),
      tris,
      pts: all.flat(),
    });
  });
  made.set(key, out);
  return out;
}

const unknown = (id: string): never => {
  throw new Error(`no name ${id} (names.json)`);
};
/** The letters of a name with where each begins (thousandths of an em), and the whole width. */
export function setText(id: NameId | { t: string; f: string }, track = 0): { font: string; at: { ch: string; x: number }[]; w: number; lo: number; hi: number } {
  const { t, f } = typeof id === 'string' ? (names[id] ?? unknown(id)) : id;
  let x = 0;
  const at: { ch: string; x: number }[] = [];
  let lo = Infinity, hi = -Infinity, first = Infinity, last = -Infinity;
  for (const ch of t) {
    if (ch !== ' ') {
      at.push({ ch, x });
      for (const r of G[f][ch][1])
        for (let i = 0; i < r.length; i += 2) {
          first = Math.min(first, x + r[i]);
          last = Math.max(last, x + r[i]);
          lo = Math.min(lo, r[i + 1]);
          hi = Math.max(hi, r[i + 1]);
        }
    }
    x += (ch === ' ' ? G[f]._[0] : G[f][ch][0]) + track * 1000;
  }
  for (const a of at) a.x -= first;
  return { font: f, at, w: last - first, lo, hi };
}
