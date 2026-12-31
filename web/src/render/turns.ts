// The street's layers building one after the other instead of all at once.
//
// Some twenty layers (parks, shops' fronts, alleys, roofs …) each build what the player nears in
// slices of a millisecond or two a frame. That is little for one, but right after the start, or
// driving into a new quarter, all of them have work: 30 to 60 ms in every frame. Here they share
// one allowance: once a frame has spent it, the rest wait for the next frame, but none longer than
// WAIT frames, those kept waiting first.
const SHARE = 4;
const WAIT = 8;

interface Turn { late: number; dt: number; ms: number }

export class Turns {
  private spent = 0;
  private list = new Map<string, Turn>();
  readonly stats = { put: 0, maxMs: 0 };

  /** Before the frame's first `run`. */
  begin() {
    this.stats.maxMs = Math.max(this.stats.maxMs, this.spent);
    this.spent = 0;
  }

  /** Update layer `name`, or leave it for a later frame; `f` is given the seconds since its last turn. */
  run(name: string, dt: number, f: (dt: number) => void) {
    let t = this.list.get(name);
    if (!t) this.list.set(name, (t = { late: 0, dt: 0, ms: 0 }));
    t.dt += dt;
    // (one that did next to nothing last time is let through; it costs less than keeping it waiting)
    if (this.spent > SHARE && t.late < WAIT && (t.ms > 0.3 || t.late > 0)) {
      t.late++;
      this.stats.put++;
      return;
    }
    const t0 = performance.now(), d = t.dt;
    t.late = t.dt = 0;
    f(d);
    this.spent += t.ms = performance.now() - t0;
  }
}
