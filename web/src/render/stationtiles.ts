// Pieces laid in courses: the wall tiles, enamel panels, stone slabs, floor slabs and ceiling
// trays of the stations, generated from a few numbers each (sim/stationlooks.ts names them, taken
// from photographs of the real halls). One description makes two textures:
//
//   albedo (sRGB)   the glaze or stone of each piece, a shade apart from its neighbours, the joints
//   relief          x, y of the surface normal (each piece slightly out of true, its edges rounded
//                   into the joint), and in blue how much rougher than the finish the spot is
//
// so a finish costs two maps, not three (render/stationlook.ts reads the relief). They are written
// straight into byte arrays (render/piecepaint.ts), by a worker while a hall is built, and the arrays are
// let go once the GPU has them.

import * as THREE from 'three';
import { paint, type Step } from './paintlater';
import { layPieces, pieceSteps, type PieceDone, type PieceJob, type PieceSpec } from './piecepaint';

export interface PieceTex {
  map: THREE.Texture;
  relief: THREE.Texture;
  /** Metres the texture spans. */
  pu: number;
  pv: number;
  /** Pieces across and up. */
  nx: number;
  ny: number;
}

/** A byte texture whose array (given later) goes once it is on the GPU. */
function byteTex(w: number, h: number, srgb: boolean) {
  const t = new THREE.DataTexture(null, w, h, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.userData.piece = true;
  t.onUpdate = () => {
    (t.source.data as { data: Uint8Array | null }).data = null;
  };
  return t;
}

/** The painter: one worker for all finishes, made with the first; `dead` where there is none, or where it owes an answer for `PATIENCE` ms. */
const PATIENCE = 5000;
const painter: { w: Worker | null; dead: boolean; id: number; heard: number; asked: Map<number, (d: PieceDone) => void> } = { w: null, dead: typeof Worker === 'undefined', id: 0, heard: 0, asked: new Map() };
const quit = () => {
  painter.dead = true;
  painter.w?.terminate();
  painter.asked.clear();
};
function ask(job: PieceJob, done: (d: PieceDone) => void) {
  if (painter.dead) return;
  try {
    if (!painter.w) {
      const w = (painter.w = new Worker(new URL('./piecepaint.ts', import.meta.url), { type: 'module' }));
      w.onmessage = (e: MessageEvent<PieceDone>) => {
        painter.heard = performance.now();
        painter.asked.get(e.data.id)?.(e.data);
        painter.asked.delete(e.data.id);
      };
      // (what it still owed is painted by the page)
      w.onerror = quit;
    }
    if (!painter.asked.size) painter.heard = performance.now();
    painter.w.postMessage({ id: painter.id, job });
    painter.asked.set(painter.id++, done);
  } catch {
    quit();
  }
}

/**
 * The two textures of a finish. `span`: metres it should cover at least each way before it
 * repeats (walls with coloured courses must cover their full height: the caller asks for it).
 */
export function pieceTex(p: PieceSpec, spanU = 1.2, spanV = 1.2, seed = 1): PieceTex {
  const job = layPieces(p, spanU, spanV, seed), { W, H } = job;
  const map = byteTex(W, H, true), relief = byteTex(W, H, false), out = { map, relief, pu: job.pu, pv: job.pv, nx: job.nx, ny: job.ny };
  const give = (t: THREE.DataTexture, d: Uint8Array) => {
    (t.source.data as { data: Uint8Array | null }).data = d;
    t.needsUpdate = true;
  };
  const q = paint.queue, label = `pieces ${W}x${H}`;
  let got: { a: Uint8Array; r: Uint8Array } | null = null;
  if (q) ask(job, (d) => void (got = d));
  if (q && !painter.dead) {
    // (run before the worker has answered, it is wanted now: the page paints it)
    const own = () => {
      const a = new Uint8Array(W * H * 4), r = new Uint8Array(W * H * 4);
      for (const f of pieceSteps(job, a, r)) f();
      return { a, r };
    };
    const ready = () => {
      if (got === null && !painter.dead && performance.now() - painter.heard > PATIENCE) quit();
      return got !== null || painter.dead;
    };
    q.push(Object.assign(() => give(map, (got ??= own()).a), { label, ready }) as Step, Object.assign(() => give(relief, (got ??= own()).r), { label, ready }) as Step);
    return out;
  }
  const a = new Uint8Array(W * H * 4), r = new Uint8Array(W * H * 4);
  const steps = [...pieceSteps(job, a, r), () => give(map, a), () => give(relief, r)];
  for (const f of steps) q ? q.push(Object.assign(f, { label })) : f();
  return out;
}
