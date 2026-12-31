// See cut.ts and tailor.ts.
import { cutWardrobe, paint, type CutAsk, type PaintAsk } from './cut';

const reply = (m: unknown, t: Transferable[] = []) => (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(m, t);
self.onmessage = async (e: MessageEvent<{ id: number; cut?: CutAsk; paint?: PaintAsk }>) => {
  const { id, cut, paint: p } = e.data;
  try {
    if (p) {
      const got = paint(p);
      reply({ id, got }, [got.col.buffer, got.hgt.buffer]);
    } else {
      const got = await cutWardrobe(cut!);
      const own = new Set<Transferable>();
      for (const [, g] of got?.geos ?? []) for (const a of [...Object.values(g.attrs), g.index]) own.add(a.array.buffer as ArrayBuffer);
      for (const c of got?.covers ?? []) for (const a of c) own.add(a.array.buffer as ArrayBuffer);
      reply({ id, got }, [...own]);
    }
  } catch (err) {
    reply({ id, err: String((err as Error)?.stack ?? err) });
  }
};
