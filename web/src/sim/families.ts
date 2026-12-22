// Children out with a grown-up. The core walks people in pairs (crates/kta-core/src/sim.rs); who is
// a child is known here (render/humans.ts), so this pairs most of them, once, with somebody old
// enough to be a parent or a grandparent: they walk side by side at the child's pace, wait at the
// kerb and cross together, and now and then the child skips a few steps ahead. The rest are out on
// their own (schoolchildren).
import type { Game } from '../wasm/kta_wasm';
import type { People } from '../render/humans';

/** Share of the children who are out with somebody. */
const WITH = 0.8;

export class Families {
  /** Per pedestrian: the child they are out with, or -1. */
  readonly childOf: Int16Array;
  readonly pairs: [child: number, adult: number][] = [];

  constructor(game: Game, people: People) {
    const n = people.count;
    this.childOf = new Int16Array(n).fill(-1);
    const h = (i: number) => (Math.imul(i + 57, 2654435761) >>> 0) / 4294967296;
    for (let i = 0; i < n; i++) {
      if (people.profileOf(i).style !== 'child' || h(i) > WITH) continue;
      // The nearest index before theirs (people go home from the far end of the list: a grown-up
      // out later than the child is no trouble, a child left behind would be). Parents first.
      for (const ages of ['30s 40s', '20s 50s 60s 70up']) {
        let l = i - 1;
        for (; l >= 0; l--) {
          const p = people.profileOf(l);
          if (p.style !== 'child' && ages.includes(p.age) && !(p.age === '20s' && h(l) < 0.6) && game.pair_child(i, l)) break;
        }
        if (l < 0) continue;
        this.childOf[l] = i;
        this.pairs.push([i, l]);
        break;
      }
    }
  }

  /** Debug: each pair out now: how far apart, how far the child is ahead. */
  state(cv: Float32Array, info: Uint8Array, active = Infinity) {
    return this.pairs
      .filter(([c, a]) => c < active && cv[c * 4] < 1e5 && cv[a * 4] < 1e5)
      .map(([c, a]) => ({ child: c, adult: a, x: +cv[a * 4].toFixed(1), z: +cv[a * 4 + 1].toFixed(1), apart: +Math.hypot(cv[c * 4] - cv[a * 4], cv[c * 4 + 1] - cv[a * 4 + 1]).toFixed(2), skipping: (info[c] & 128) !== 0, crossing: (info[a] & 64) !== 0, waiting: (info[a] & 7) === 6 }));
  }
}
