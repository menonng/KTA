// Canvas faces drawn later: while `paint.queue` is set (render/station.ts sets it around the
// parts of a hall build that make materials), a canvas texture is made blank at once and its
// drawing queued, so the hall build can draw them one per slice instead of all in one frame.
import * as THREE from 'three';

export const paint: { queue: (() => void)[] | null } = { queue: null };

/** Draw onto texture t's canvas now, or later if a queue is set (then upload it again). */
export function paintOrQueue(t: THREE.CanvasTexture, draw: (g: CanvasRenderingContext2D) => void) {
  const c = t.image as HTMLCanvasElement;
  const q = paint.queue;
  if (!q) {
    draw(c.getContext('2d')!);
    return;
  }
  const f = () => {
    draw(c.getContext('2d')!);
    t.needsUpdate = true;
  };
  // (its size, for the build's timings)
  f.label = `${c.width}x${c.height}`;
  q.push(f);
}

/** `paintOrQueue` for a face drawn in parts, in order (each part one step of the queue). */
export function paintPartsOrQueue(t: THREE.CanvasTexture, parts: ((g: CanvasRenderingContext2D) => void)[]) {
  const c = t.image as HTMLCanvasElement;
  const q = paint.queue;
  if (!q) {
    const g = c.getContext('2d')!;
    for (const p of parts) p(g);
    return;
  }
  parts.forEach((p, i) => {
    const f = () => {
      p(c.getContext('2d')!);
      if (i === parts.length - 1) t.needsUpdate = true;
    };
    f.label = `${c.width}x${c.height} part`;
    q.push(f);
  });
}

/** A step of the queue; one that waits for a worker says when its result is there (run earlier, it does the work itself). */
export type Step = (() => void) & { label?: string; ready?: () => boolean };

/** Take the next step that can run off the queue; none while all wait for a worker, unless `now`. */
export function nextStep(q: (() => void)[], now: boolean): Step | null {
  const i = now ? 0 : q.findIndex((f) => (f as Step).ready?.() ?? true);
  return i < 0 ? null : (q.splice(i, 1)[0] as Step);
}
