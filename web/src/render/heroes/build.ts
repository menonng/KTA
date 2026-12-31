// The buildings put together off the main thread (render/heroes/index.ts asks): a few to forty
// milliseconds each. The answer is only packed numbers.
import { BUILDERS } from './districts';
import { Kit, type Arrays, type Mat, type SignRect } from './kit';
import { loadGuests } from './indoors';
import { addLetters } from './letters';

export interface Ask {
  /** Building, its district, and its middle. */
  id: string;
  of: string;
  x: number;
  z: number;
  /** The district's page of signs, with the first ask for one of its buildings. */
  signs?: Map<string, SignRect>;
}
export interface Built {
  id: string;
  base: [Mat, Arrays][];
  fine: [Mat, Arrays][];
  ms: number;
  /** Why it could not be built. */
  err?: string;
}

const pages = new Map<string, Map<string, SignRect>>();
const known = new Set<string>();

export async function build(q: Ask): Promise<Built> {
  if (q.signs) pages.set(q.of, q.signs);
  try {
    const [d] = await Promise.all([BUILDERS[q.of](), loadGuests()]);
    if (!known.has(q.of)) known.add(q.of), d.names && addLetters(d.names, d.glyphs);
    const t0 = performance.now(), signs = pages.get(q.of);
    const k = new Kit(q.x, q.z, {
      at(s) {
        const r = signs?.get(s);
        if (!r) throw new Error(`no sign ${s}`);
        return r;
      },
    });
    d.BUILD[q.id](k);
    const pack = (m: Kit['base']) => [...m].map(([a, b]) => [a, b.arrays()] as [Mat, Arrays]);
    return { id: q.id, base: pack(k.base), fine: pack(k.fine), ms: performance.now() - t0 };
  } catch (e) {
    return { id: q.id, base: [], fine: [], ms: 0, err: String((e as Error)?.stack ?? e) };
  }
}
