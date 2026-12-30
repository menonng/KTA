// Where the player is, height included: the one answer everything asks that acts on him or on what
// is round him. At one (x, z) there are often several places (a street, the station under it, a
// deck or an elevated station over it), so "near the player" is never x and z alone.
//
//   level.with(y)      something whose feet (or wheels) are at height y is on his level
//   level.floorAt()    the floor something at a height stands on, whichever level that is
//   level.put()        a body pushed out of the walls of the level it is on
//
// The heights are the core's (kta_core::level); main.ts binds it once and refreshes it each frame.
import type { Game } from '../wasm/kta_wasm.js';

export type Place = 'street' | 'roof' | 'deck' | 'cutting' | 'station' | 'aloft' | 'room' | 'train';

/** Two things are on one level when their feet are no further apart than this (m): more than a car's
 * roof, a stair landing or a lifted yard, less than the lowest deck over a street or hall under it. */
const TOL = 2.5;
/** World::player_level. */
const STATION = 1, DECK = 2;

type Core = Pick<Game, 'player_level' | 'floor_under' | 'stand'>;

class Level {
  place: Place = 'street';
  private core: Core | null = null;
  private pv: () => ArrayLike<number> = () => [0, 0, 0];
  private inTrain = false;
  private inRoom = false;

  bind(core: Core, pv: () => ArrayLike<number>) {
    this.core = core;
    this.pv = pv;
  }

  /** Once a frame, and whenever the player was put somewhere: `train` he rides one (the core has him
   * in the car's own room then), `room` he is in a black market. */
  update(train = this.inTrain, room = this.inRoom) {
    this.inTrain = train;
    this.inRoom = room;
    const k = this.core?.player_level() ?? 0, y = this.y;
    this.place = train ? 'train' : room ? 'room' : k === STATION ? (y > 0.5 ? 'aloft' : 'station') : k === DECK ? (y < -1 ? 'cutting' : 'deck') : y > TOL ? 'roof' : 'street';
  }

  /** The height of his feet. */
  get y() {
    return this.pv()[1];
  }

  /** Something standing at height `y` (none given: on the street) is on the player's level. */
  with(y: number | undefined = 0, tol = TOL) {
    // (in a train the core has him in a room of its own at the map's edge: nothing out here is by him)
    return !this.inTrain && Math.abs(y - this.y) <= tol;
  }

  /** A deck, a station or a passage is over his head: no rain or snow falls on him there. */
  get covered() {
    const p = this.pv();
    return !!this.core && this.floorAt(p[0], p[2], p[1] + 40) > p[1] + 2.2;
  }

  /** Two heights belong to one level. */
  same(a = 0, b = 0, tol = TOL) {
    return Math.abs(a - b) <= tol;
  }

  /** On the street, a pavement or something low on it (shops, doors, stops, parked cars are there). */
  get street() {
    return this.with(0) && this.place !== 'station' && this.place !== 'room' && this.place !== 'aloft';
  }

  /**
   * He stands in a room whose floor is at `floor`, or at its door. (`with` would do for what is
   * merely near: its 2.5 m each way also take in the upper steps of a station stair under a shop
   * and what is right over its ceiling.) A room upstairs is asked for by its own floor's height
   * there: the core has no floors in its buildings, so whoever stands on one is on a 'roof' to it.
   */
  room(floor = 0, high = 2.2) {
    return (this.place === 'street' || this.place === 'roof') && this.y > floor - 0.5 && this.y < floor + high;
  }

  /** The floor under something at height `y` over (x, z): what it stands on or falls to. */
  floorAt(x: number, z: number, y = this.y) {
    return this.core ? this.core.floor_under(x, z, y) : 0;
  }

  /** A station, passage or room (under or over the street) is what is there at that height. */
  isStation(x: number, z: number, y: number) {
    return this.core?.stand(x, z, y, 0.01)[3] === STATION;
  }

  /** A body of radius `r` at (x, z), feet at `y`: [x, z, floor] clear of its own level's walls. */
  put(x: number, z: number, y = this.y, r = 0.3): [number, number, number] {
    if (!this.core) return [x, z, y];
    const o = this.core.stand(x, z, y, r);
    return [o[0], o[1], o[2]];
  }

  /**
   * How far a ray from `o` along `d` (unit) goes before it meets the floor, up to `max`: the floor of
   * the player's own level first, then, past its edge, the one below. Infinity: none.
   */
  rayFloor(o: { x: number; y: number; z: number }, d: { x: number; y: number; z: number }, max: number) {
    if (d.y > -0.01) return Infinity;
    const p = this.pv();
    let f = Math.min(this.floorAt(p[0], p[2], p[1]), o.y - 0.05);
    for (let i = 0; i < 5; i++) {
      const t = (f - o.y) / d.y;
      if (t >= max) return Infinity;
      const g = this.floorAt(o.x + d.x * t, o.z + d.z * t, f);
      // (up a stair or a kerb counts as met; nothing there: on down to what is)
      if (g > f - 0.4) return t;
      f = g;
    }
    return (f - o.y) / d.y;
  }
}

export const level = new Level();
