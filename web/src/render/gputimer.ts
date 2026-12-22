// GPU time per render pass (EXT_disjoint_timer_query_webgl2), for the F3 overlay. Queries are
// read back a few frames later; a disjoint event (GPU reset, power state change) drops results.
// Without the extension (some browsers hide it) everything here is a no-op.

type Ext = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

export class GpuTimer {
  private gl: WebGL2RenderingContext;
  private ext: Ext | null;
  private free: WebGLQuery[] = [];
  private pending: { q: WebGLQuery; label: string }[] = [];
  private active = false;
  /** Running mean (ms) per label. */
  readonly ms: Record<string, number> = {};
  get available() {
    return this.ext !== null;
  }

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Ext | null;
  }

  begin(label: string) {
    if (!this.ext || this.active) return;
    const q = this.free.pop() ?? this.gl.createQuery();
    if (!q) return;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q);
    this.pending.push({ q, label });
    this.active = true;
  }

  end() {
    if (!this.ext || !this.active) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.active = false;
  }

  /** Collect finished queries (call once per frame, outside begin/end). */
  poll() {
    if (!this.ext) return;
    const gl = this.gl;
    const disjoint = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
    while (this.pending.length) {
      const { q, label } = this.pending[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      this.pending.shift();
      const ns = gl.getQueryParameter(q, gl.QUERY_RESULT) as number;
      if (!disjoint) this.ms[label] = this.ms[label] === undefined ? ns / 1e6 : this.ms[label] * 0.95 + (ns / 1e6) * 0.05;
      this.free.push(q);
    }
    // Never let a stalled queue grow without bound.
    if (this.pending.length > 64) this.pending.splice(0, this.pending.length - 64).forEach((p) => this.free.push(p.q));
  }

  /** All timed passes of a frame together (ms); 0 before the first results. */
  get total() {
    let t = 0;
    for (const k in this.ms) t += this.ms[k];
    return t;
  }

  /** Forget the running means (after a change of resolution). */
  reset() {
    for (const k in this.ms) delete this.ms[k];
  }

  summary() {
    const e = Object.entries(this.ms);
    const total = e.reduce((s, [, v]) => s + v, 0);
    return { total, parts: e.map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · ') };
  }
}
