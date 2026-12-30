// The shop signs next to the player at full size (docs (117)). The atlas holds the whole city's
// 38,000 signs at 22 pixels to the metre, which is right from across the street and mush under the
// sign: a menu line is two pixels high. So the signs within RANGE of the camera are painted again,
// 100 pixels to the metre and more, by the painter the atlas was made with, in a worker
// (render/signpaint.ts), into a small array texture; a table the sign shader reads by label says
// which slot a sign has. Same meshes, same program, same number of draws; no photograph and no new
// name: the design is the atlas's own. Quality field `signHd`; `?qo=signHd:0`.
import * as THREE from 'three';
import { HD_SIZE, HD_WIDE, type NearSign } from './signhdglsl';
import type { SignAtlas } from './signs';
import type { Ask, Painted } from './signpaint';

/** Signs are painted again within this distance of the camera (m); let go of beyond 1.4 times it. */
const RANGE = 38;
const SIZE = HD_SIZE, LEVELS = 5;
/** Slots by the shape of the sign: lying ones on the first layers, standing ones on the last. */
const FORMS = [
  { w: 1024, h: 128, from: 0, layers: 3 },
  { w: 256, h: 512, from: 3, layers: 1 },
] as const;
const LAYERS = 4;
/** The table of slots by label holds WIDE * TALL of them. */
const WIDE = HD_WIDE, TALL = 256;
/** What the painter leaves alone: striped awnings and crosses have nothing to read. */
const PLAIN = new Set(['awning', 'cross']);

interface Slot { x: number; y: number; layer: number; form: number; label: number; ready: boolean }

export class SignHd {
  readonly tex = new THREE.ExternalTexture(null);
  readonly at = new THREE.ExternalTexture(null);
  readonly info = { painted: 0, pending: 0, dropped: 0, failed: 0, lastError: '', paintMs: 0, uploadMs: 0, maxUploadMs: 0, MB: 0 };
  private slots: Slot[] = [];
  private of = new Map<number, Slot>();
  private bad = new Set<number>();
  private worker: Worker | null = null;
  private asked = new Map<number, Slot>();
  private done: Painted[] = [];
  private gl: WebGL2RenderingContext;

  constructor(private renderer: THREE.WebGLRenderer, private atlas: SignAtlas, region: string) {
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || atlas.signs.length > WIDE * TALL) return;
    this.make();
    FORMS.forEach((f, form) => {
      for (let l = 0; l < f.layers; l++) for (let y = 0; y < SIZE; y += f.h) for (let x = 0; x < SIZE; x += f.w) this.slots.push({ x, y, layer: f.from + l, form, label: -1, ready: false });
    });
    const w = (this.worker = new Worker(new URL('./signpaint.ts', import.meta.url), { type: 'module' }));
    w.onmessage = (e: MessageEvent<Painted | { label: number; error: string }>) => {
      if ('error' in e.data) {
        const s = this.asked.get(e.data.label);
        this.asked.delete(e.data.label);
        this.bad.add(e.data.label);
        this.info.failed++;
        this.info.lastError = `${e.data.label}: ${e.data.error}`;
        if (s) this.free(s);
      } else this.done.push(e.data);
    };
    w.onerror = (e) => {
      this.info.lastError = e.message;
      this.worker = null; // (the atlas stays as it is)
    };
    w.postMessage({ base: new URL('./', location.href).href, region });
  }

  get on() {
    return this.worker !== null;
  }

  private make() {
    const gl = this.gl, st = this.renderer.state;
    const t = gl.createTexture()!;
    st.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, LEVELS, gl.SRGB8_ALPHA8, SIZE, SIZE, LAYERS);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic');
    if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));
    this.tex.sourceTexture = t;
    const a = gl.createTexture()!;
    st.bindTexture(gl.TEXTURE_2D, a);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WIDE, TALL);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.at.sourceTexture = a;
    this.info.MB = +((SIZE * SIZE * 4 * LAYERS * 1.333 + WIDE * TALL * 16) / 1048576).toFixed(0);
  }

  private pixels(f: () => void) {
    const gl = this.gl;
    const keep = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ALIGNMENT, gl.UNPACK_ROW_LENGTH].map((k) => [k, gl.getParameter(k)] as const);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
    f();
    for (const [k, v] of keep) gl.pixelStorei(k, v);
  }

  /** The table's entry of a label: its slot, or none. */
  private point(label: number, v: [number, number, number, number]) {
    const gl = this.gl;
    this.renderer.state.bindTexture(gl.TEXTURE_2D, this.at.sourceTexture as WebGLTexture);
    this.pixels(() => gl.texSubImage2D(gl.TEXTURE_2D, 0, label % WIDE, Math.floor(label / WIDE), 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(v)));
  }

  private free(s: Slot) {
    if (s.label >= 0) {
      if (s.ready) this.point(s.label, [0, 0, 0, 0]), this.info.dropped++;
      this.of.delete(s.label);
    }
    s.label = -1;
    s.ready = false;
  }

  /** Put one painted sign up. */
  private upload(p: Painted) {
    const s = this.asked.get(p.label);
    this.asked.delete(p.label);
    if (!s || s.label !== p.label) return;
    const gl = this.gl, f = FORMS[s.form], t0 = performance.now();
    this.renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex.sourceTexture as WebGLTexture);
    this.pixels(() => p.mips.forEach((m, l) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, l, s.x >> l, s.y >> l, s.layer, f.w >> l, f.h >> l, 1, gl.RGBA, gl.UNSIGNED_BYTE, m)));
    this.point(p.label, [s.x + 4, s.y + 4, p.w * 4096 + p.h, s.layer + 1 + p.relief * 16]);
    s.ready = true;
    const ms = performance.now() - t0;
    this.info.painted++;
    this.info.paintMs += p.ms;
    this.info.uploadMs += ms;
    this.info.maxUploadMs = Math.max(this.info.maxUploadMs, ms);
  }

  private last = -1e9;
  /** How many the painter may have before it at once. */
  private ahead = 6;
  /** Every frame: one sign up; four times a second: who is near (asked of the sign layer). */
  update(now: number, near: (range: number) => NearSign[]) {
    if (!this.worker) return;
    const p = this.done.shift();
    if (p) this.upload(p);
    this.info.pending = this.asked.size;
    if (now - this.last < 250) return;
    this.last = now;
    const seen = new Set<number>(), rank: number[][] = FORMS.map(() => []);
    const list = near(RANGE * 1.4).sort((a, b) => a.d - b.d);
    const keep = new Set<number>();
    for (const { label, d } of list) {
      if (seen.has(label) || this.bad.has(label)) continue;
      seen.add(label);
      const m = this.atlas.signs[label];
      if (!m || PLAIN.has(m.st as string) || !(m.px[0] > 0)) continue;
      const form = m.px[0] >= m.px[1] * 0.9 ? 0 : 1, f = FORMS[form], room = (SIZE / f.w) * (SIZE / f.h) * f.layers;
      if (rank[form].length >= room) continue;
      if (d < RANGE || this.of.has(label)) keep.add(label), rank[form].push(label);
    }
    for (const s of this.slots) if (s.label >= 0 && !keep.has(s.label) && !this.asked.has(s.label)) this.free(s);
    // (a few at a time, so the ones asked for are still near when they are painted)
    rank.forEach((v, form) => {
      for (const label of v) {
        if (this.asked.size >= this.ahead) return;
        if (this.of.has(label)) continue;
        const s = this.slots.find((q) => q.form === form && q.label < 0);
        if (!s) return;
        s.label = label;
        this.of.set(label, s);
        this.asked.set(label, s);
        this.worker!.postMessage({ label, w: FORMS[form].w, h: FORMS[form].h, levels: LEVELS } satisfies Ask);
      }
    });
    this.info.pending = this.asked.size;
  }

  /** Paint and put up everything that is near now, without waiting for frames (debug: pictures). */
  async settle(near: (range: number) => NearSign[]) {
    this.ahead = 1e9; // (each turn of the loop may wait for a whole frame: all of them in a few)
    for (let k = 0; this.worker && k < 2000; k++) {
      while (this.done.length) this.upload(this.done.shift()!);
      this.last = -1e9;
      this.update(performance.now(), near);
      if (!this.asked.size && !this.done.length) break;
      await new Promise((r) => setTimeout(r, 15));
    }
    this.ahead = 6;
    return this.info;
  }
}
