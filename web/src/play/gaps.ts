// The doorways in the core's building walls (`set_wall_gaps`, which replaces the whole list) are
// asked for by several layers: the convenience stores (render/storefront.ts), the other shops one
// walks into (play/walkin.ts) and the tall buildings' lobbies (play/towers.ts). Each sets its own
// list here; the union goes to the core when one changes, and again every second (the collision
// grid is rebuilt by other things without them).
import type { Game } from '../wasm/kta_wasm.js';

export class WallGaps {
  private sets = new Map<string, number[]>();
  private dirty = false;
  private t = 0;
  constructor(private game: Game) {}

  /** The doorways of one layer: (x0, z0, x1, z1, head height) each. */
  set(key: string, g: number[]) {
    const old = this.sets.get(key);
    if (old && old.length === g.length && old.every((v, i) => v === g[i])) return;
    this.sets.set(key, g);
    this.dirty = true;
  }

  get count() {
    let n = 0;
    for (const g of this.sets.values()) n += g.length / 5;
    return n;
  }

  tick(dt: number) {
    this.t += dt;
    if (!this.dirty && this.t < 1) return;
    this.t = 0;
    this.dirty = false;
    const all: number[] = [];
    for (const g of this.sets.values()) for (const v of g) all.push(v);
    this.game.set_wall_gaps(new Float32Array(all));
  }
}
