/**
 * Frame pacing under a frame-rate cap.
 *
 * requestAnimationFrame runs once per display refresh. A cap written as "skip the callback until
 * 1000/cap ms have passed" draws on whichever refresh first passes the mark: on a 144 Hz screen
 * with a 60 fps cap that is every third refresh (48 fps), on 75 Hz every second (37.5 fps).
 * Low or uneven frame rates are seen most when the view moves fast, as from a car.
 *
 * Instead the pacer measures the refresh interval and draws every n-th refresh, n the whole
 * number of refreshes that keeps the rate at or above the cap: 144 Hz -> 72 fps, 165 Hz -> 82.5,
 * 120 and 240 Hz -> 60, 60, 75 and 100 Hz -> every refresh. Frames are evenly spaced on screen.
 *
 * The refresh interval: the time from a skipped callback to the next one (a skipped callback
 * does no work, so the next comes one refresh later); with no skips (every refresh drawn), the
 * shortest common interval, which can only lower the estimate. Until it is known, the old rule
 * (1000/cap ms) decides, which skips refreshes on a fast screen and so measures it.
 *
 * If the frames cannot keep the rate (more than a fifth of them miss their refresh), alternating
 * short and long frames would read as stutter: the pacer steps to one refresh more per frame
 * (an even lower rate is smoother than an uneven higher one; not below 40 fps), and tries the faster rate again
 * after a long run of on-time frames (waiting twice as long after each failed try). `hold`
 * keeps it from stepping down while the dynamic resolution can still win the time back.
 * `cap` 0 (or Infinity) draws on every refresh.
 */
export class FramePacer {
  /** Display refresh interval (ms), measured. */
  refreshMs = 1000 / 60;
  /** Refreshes per drawn frame. */
  every = 1;
  /** Refreshes per frame the cap asks for (`every` is this or more when frames run late). */
  base = 1;
  /** Frames per second at most (0 or Infinity: none). */
  cap: number;
  /** Set while something else (dynamic resolution) is still recovering frame time. */
  hold = false;
  /** Share of recent drawn frames that missed their refresh (0..1). */
  lateShare = 0;
  private known = false;
  private skipIv = new Float32Array(48);
  private nSkip = 0;
  private allIv = new Float32Array(48);
  private nAll = 0;
  private sorted = new Float32Array(48);
  private prevCb = -1;
  private prevSkipped = false;
  private late = 0;
  private drawn = 0;
  private onTime = 0;
  private probeWait = 600;
  private probing = 0;
  private baseVotes = 0;

  constructor(cap: number) {
    this.cap = cap;
  }

  private get capped() {
    return this.cap > 0 && this.cap < 1000;
  }

  /** Target time between drawn frames (ms). */
  get targetMs() {
    return this.every * this.refreshMs;
  }

  /**
   * Call on every animation-frame callback: `now` its timestamp, `sinceDrawn` the time since the
   * last drawn frame's timestamp. True: draw this one.
   */
  tick(now: number, sinceDrawn: number): boolean {
    if (this.prevCb >= 0) {
      const iv = now - this.prevCb;
      // Intervals of a hidden tab, a debugger stop or a long frame say nothing about the screen.
      if (iv > 2 && iv < 50) {
        if (this.prevSkipped) this.skipIv[this.nSkip++ % this.skipIv.length] = iv;
        this.allIv[this.nAll++ % this.allIv.length] = iv;
        if (this.nAll % 8 === 0) this.measure();
      }
    }
    this.prevCb = now;
    const draw = this.decide(sinceDrawn);
    this.prevSkipped = !draw;
    return draw;
  }

  private decide(sinceDrawn: number) {
    if (!this.capped) return true;
    if (!this.known) return sinceDrawn >= 1000 / this.cap - 1;
    // Half a refresh of slack: a timestamp a little early still draws on its refresh.
    if (sinceDrawn < this.targetMs - this.refreshMs * 0.5) return false;
    if (sinceDrawn < 250) this.judge(sinceDrawn > this.targetMs + this.refreshMs * 0.5);
    return true;
  }

  /** A drawn frame came on time or late: step the rate down or try it up again. */
  private judge(isLate: boolean) {
    this.drawn++;
    if (isLate) this.late++;
    this.onTime = isLate ? 0 : this.onTime + 1;
    if (this.drawn >= 90) {
      this.lateShare = this.late / this.drawn;
      const slower = this.every + 1;
      if (this.lateShare > 0.2 && !this.hold && 1000 / (slower * this.refreshMs) >= 39) {
        // A try at the faster rate that failed: wait twice as long before the next.
        if (this.probing) this.probeWait = Math.min(this.probeWait * 2, 20000);
        this.every = slower;
        this.onTime = 0;
      }
      this.probing = Math.max(0, this.probing - 1);
      this.drawn = this.late = 0;
    }
    if (this.every > this.base && this.onTime > this.probeWait) {
      this.every--;
      this.onTime = 0;
      this.probing = 2;
    }
  }

  private measure() {
    let est: number;
    if (this.nSkip >= 8) {
      // After skipped callbacks: one refresh each (mean of the middle half against stray timestamps).
      const k = Math.min(this.nSkip, this.skipIv.length);
      const s = this.sorted.subarray(0, k);
      s.set(this.skipIv.subarray(0, k));
      s.sort();
      let sum = 0;
      for (let i = k >> 2; i < k - (k >> 2); i++) sum += s[i];
      est = sum / (k - 2 * (k >> 2));
    } else {
      // Every refresh drawn: the shortest common interval (a tenth of them), never raising it.
      const k = Math.min(this.nAll, this.allIv.length);
      if (k < 16) return;
      const s = this.sorted.subarray(0, k);
      s.set(this.allIv.subarray(0, k));
      s.sort();
      const p10 = s[Math.floor(k * 0.1)];
      est = this.known ? Math.min(this.refreshMs, p10) : p10;
    }
    this.refreshMs = est;
    const want = this.capped ? Math.max(1, Math.floor(1000 / est / this.cap + 0.1)) : 1;
    // The first estimate sets it; later a change must hold for three measurements in a row
    // (a new screen: the window moved to another monitor), then it starts again from the cap's rate.
    this.baseVotes = want === this.base ? 0 : this.baseVotes + 1;
    if (!this.known || this.baseVotes >= 3) {
      this.base = this.every = want;
      this.baseVotes = 0;
    }
    this.known = true;
    this.every = Math.max(this.every, this.base);
  }

  /** One line for the debug overlay. */
  summary() {
    const hz = 1000 / this.refreshMs;
    return `${hz.toFixed(0)} Hz ÷${this.every} = ${(hz / this.every).toFixed(0)} fps${this.capped ? ` (cap ${this.cap})` : ' (no cap)'}, late ${(this.lateShare * 100).toFixed(0)}%`;
  }
}
