// Writes web/public/data/puffs.bin, the cloud noise render/skypano.ts works out by itself without it. Run by puffs.mjs.
import { puffs } from '../../web/src/render/skypano';
export function work(): Uint8Array {
  const g = puffs();
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value.image.data as Uint8Array;
}
