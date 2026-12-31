// Where people sit down for a while: the benches of the parks and pergolas (render/parks.ts) and of
// the bus shelters (render/streetkit.ts), as places for one each, handed to the core's crowd
// (crates/kta-core/src/sim/bench.rs), which finds the way to them, sits people down and gets them up
// again. Drawn seated by render/humans.ts; what they do meanwhile is picked in sim/streetlife.ts.
import type { Game } from '../wasm/kta_wasm';
import type { People } from '../render/humans';
import type { Parks } from '../render/parks';
import { MODEL, type ModelLayer } from '../render/models';
import { feelsLike, type Air } from './climate';

export interface SeatDeps {
  game: Game;
  people: People;
  models: ModelLayer;
  parks(): Parks | null;
  air(): Air;
}

export class Seats {
  private t = 0;
  private parkSeats: number[] = [];
  private parks: Parks | null = null;
  private last = '';
  count = 0;

  constructor(private d: SeatDeps) {}

  /** Every frame; looks round every few seconds. */
  update(dt: number) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 4;
    const { game, people, models, air } = this.d;
    const a = air(), feel = feelsLike(a);
    // Nobody sits down in the rain or the snow, few in the cold.
    game.set_crowd_rest(a.rate > 0.1 ? 0 : feel < -3 ? 0.2 : feel < 6 ? 0.55 : 1);
    game.set_crowd_sitters(people.sitters());
    const parks = this.d.parks();
    if (parks && parks !== this.parks) {
      this.parks = parks;
      this.parkSeats = [];
      const add = (x: number, z: number, yaw: number) => {
        for (const u of [-0.4, 0.4]) this.put(this.parkSeats, x, z, yaw, u, 0.03);
      };
      for (const b of parks.find('BENCH', 0, 0, 1e9)) add(b.x, b.z, b.yaw);
      for (const p of parks.find('PERGOLA', 0, 0, 1e9)) for (const v of [-1.1, 1.1]) add(p.x + Math.sin(p.yaw) * v, p.z + Math.cos(p.yaw) * v, p.yaw + (v < 0 ? 0 : Math.PI));
    }
    // (the shelters stream in and out round the player)
    const road = models.list(MODEL.shelter), smart = models.list(MODEL.smartshelter);
    const key = `${this.parkSeats.length} ${road.length} ${smart.length} ${[...road, ...smart].reduce((s, m) => s + m.x * 3 + m.z, 0).toFixed(1)}`;
    if (key === this.last) return;
    this.last = key;
    const s = this.parkSeats.slice();
    for (const m of road) for (const u of [-1.85, -1.2, -0.55, 0.1, 0.7]) this.put(s, m.x, m.z, m.yaw, u, -0.43);
    for (const m of smart) for (const b of [-3.8, 0, 3.8]) for (const u of [-0.8, -0.1, 0.6]) this.put(s, m.x, m.z, m.yaw, b + u, -0.85);
    this.count = s.length / 3;
    game.set_seats(new Float32Array(s));
  }

  /** A seat at (u, v) in the frame of something at (x, z) turned by yaw, facing its +z. */
  private put(out: number[], x: number, z: number, yaw: number, u: number, v: number) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    out.push(x + c * u + s * v, z - s * u + c * v, yaw);
  }

  /** Debug: how many places, how many sat down so far, who sits where now. */
  state() {
    const w = this.d.game.crowd_seated(), who = [];
    for (let i = 0; i + 4 < w.length; i += 5) who.push({ i: w[i], x: +w[i + 1].toFixed(1), z: +w[i + 2].toFixed(1), yaw: w[i + 3], left: Math.round(w[i + 4]), down: +this.d.people.sitW[w[i]].toFixed(2) });
    return { seats: this.count, satDown: this.d.game.crowd_sat(), who };
  }
}
