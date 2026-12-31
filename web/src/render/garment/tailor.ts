// Asks for clothes (cut.ts), answered by a worker, or by this thread a little at a time where a
// worker cannot be had.
import type { Cut, CutAsk, Painted, PaintAsk } from './cut';

let sliceT = 0;
const breathe = async () => {
  if (performance.now() - sliceT < 6) return;
  await new Promise<void>((r) => setTimeout(r, 0));
  sliceT = performance.now();
};

export class Tailor {
  private w: Worker | null = null;
  private dead = typeof Worker === 'undefined';
  private n = 0;
  private wait = new Map<number, { ok: (v: unknown) => void; no: (e: unknown) => void }>();

  private ask<T>(m: { cut?: CutAsk; paint?: PaintAsk }): Promise<T> {
    if (!this.w) {
      const w = (this.w = new Worker(new URL('./cutworker.ts', import.meta.url), { type: 'module' }));
      w.onmessage = (e: MessageEvent<{ id: number; got?: unknown; err?: string }>) => {
        const q = this.wait.get(e.data.id);
        this.wait.delete(e.data.id);
        if (e.data.err) q?.no(new Error(e.data.err));
        else q?.ok(e.data.got);
      };
      w.onerror = (e) => {
        console.warn('clothes worker', e.message);
        this.dead = true;
        this.rest();
      };
    }
    return new Promise<T>((ok, no) => {
      this.wait.set(++this.n, { ok: ok as (v: unknown) => void, no });
      this.w!.postMessage({ id: this.n, ...m });
    });
  }

  private async either<T>(m: { cut?: CutAsk; paint?: PaintAsk }, here: () => Promise<T>): Promise<T> {
    if (!this.dead)
      try {
        return await this.ask<T>(m);
      } catch (e) {
        if (!this.dead) throw e;
      }
    return here();
  }

  cut(a: CutAsk): Promise<Cut | null> {
    return this.either({ cut: a }, async () => (await import('./cut')).cutWardrobe(a, breathe));
  }

  paint(a: PaintAsk): Promise<Painted> {
    return this.either({ paint: a }, async () => {
      await breathe();
      return (await import('./cut')).paint(a);
    });
  }

  /** Nothing more for now: the thread goes (the next ask starts another). */
  rest() {
    this.w?.terminate();
    this.w = null;
    for (const q of this.wait.values()) q.no(new Error('stopped'));
    this.wait.clear();
  }
}
