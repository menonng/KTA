// The buildings put together off the main thread (render/heroes/index.ts asks): a few to forty
// milliseconds each. The answer is only packed numbers.
import { Kit, type Arrays, type Mat, type SignRect } from './kit';
import * as A from './station';
import * as B from './hongik';
import * as C from './corner';

const BUILD: Record<string, (k: Kit) => void> = {
  waveHotel: A.waveHotel, yanghwa140: A.yanghwa140, redWrap: A.redWrap, palace156: A.palace156, ilex: C.ilex, oliveCorner: C.oliveCorner,
  dottedBox: A.dottedBox, hoodTower: A.hoodTower, pierTower: C.pierTower, coffeeHall: C.coffeeHall, cinemaMall: A.cinemaMall, squareGrid: A.squareGrid, stripeTower: A.stripeTower,
  coralBank: B.coralBank, gate: B.gate, beigeHotel: B.beigeHotel, brickHotel: B.brickHotel, foldedNet: B.foldedNet, archTop: B.archTop,
  braceTower: B.braceTower, redCorner: B.redCorner, leaningSpa: B.leaningSpa,
};
export interface Ask {
  signs: Map<string, SignRect>;
  list: { id: string; x: number; z: number }[];
}
export interface Built {
  id: string;
  base: [Mat, Arrays][];
  fine: [Mat, Arrays][];
  ms: number;
}

export function build(id: string, x: number, z: number, signs: Map<string, SignRect>): Built {
  const t0 = performance.now();
  const k = new Kit(x, z, {
    at(s) {
      const r = signs.get(s);
      if (!r) throw new Error(`no sign ${s}`);
      return r;
    },
  });
  BUILD[id](k);
  const pack = (m: Kit['base']) => [...m].map(([a, b]) => [a, b.arrays()] as [Mat, Arrays]);
  return { id, base: pack(k.base), fine: pack(k.fine), ms: performance.now() - t0 };
}
