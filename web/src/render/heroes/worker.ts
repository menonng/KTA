// See build.ts.
import { build, type Ask } from './build';

self.onmessage = async (e: MessageEvent<Ask>) => {
  const b = await build(e.data);
  const own = [...b.base, ...b.fine].flatMap(([, a]) => [a.p.buffer, a.n.buffer, a.t.buffer, a.c.buffer, a.x.buffer] as ArrayBuffer[]);
  (self as unknown as { postMessage(m: unknown, t: Transferable[]): void }).postMessage(b, own);
};
