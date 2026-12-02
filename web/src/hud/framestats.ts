// Benchmark-style frame statistics for the F3 overlay: average FPS and the
// 1% / 0.1% lows (average FPS over the slowest 1% / 0.1% of frames) over a
// rolling window, plus the worst frame time.

const N = 4096;

export class FrameStats {
  private ms = new Float32Array(N);
  private n = 0;
  private i = 0;
  private sorted = new Float32Array(N);

  push(frameMs: number) {
    this.ms[this.i] = frameMs;
    this.i = (this.i + 1) % N;
    if (this.n < N) this.n++;
  }

  reset() {
    this.n = 0;
    this.i = 0;
  }

  /** avg, 1% low, 0.1% low (FPS), worst frame (ms), frames in the window. */
  summary() {
    const n = this.n;
    if (!n) return { avg: 0, low1: 0, low01: 0, worstMs: 0, frames: 0 };
    const s = this.sorted.subarray(0, n);
    s.set(this.ms.subarray(0, n));
    s.sort();
    let tot = 0;
    for (let k = 0; k < n; k++) tot += s[k];
    const lowAvg = (frac: number) => {
      const m = Math.max(1, Math.round(n * frac));
      let t = 0;
      for (let k = n - m; k < n; k++) t += s[k];
      return 1000 / (t / m);
    };
    return { avg: 1000 / (tot / n), low1: lowAvg(0.01), low01: lowAvg(0.001), worstMs: s[n - 1], frames: n };
  }
}
