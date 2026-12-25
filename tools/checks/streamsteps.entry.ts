// The check of streamsteps.mjs (bundled and run in Node; see there).
import { readFileSync } from 'node:fs';
import { initSync, GameBoot } from '../../web/src/wasm/kta_wasm.js';
import { loadTerrain, setTerrain, terrainForCore } from '../../web/src/render/terrain';
import { Color } from 'three';
import { Streams } from '../../web/src/render/streams';

type Steps = Generator<unknown, unknown>;
type Piece = { k: number; a: number; b: number; near: unknown; loft: unknown; far: unknown };

export async function run(web: string) {
  // (the array texture is painted on a thread of its own in the page: here it comes at once)
  const w = globalThis as unknown as { Worker: unknown; document: { createElement(t: string): unknown } };
  w.Worker = class {
    onmessage: ((e: { data: Uint8Array }) => void) | null = null;
    postMessage() {
      this.onmessage?.({ data: new Uint8Array(4) });
    }
    terminate() {}
  };
  // (canvases whose strokes do nothing but whose pixels are there)
  const px = (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
  const none = () => ({ addColorStop() {} });
  const ctx = new Proxy({ getImageData: (_x: number, _y: number, w: number, h: number) => px(w, h), createImageData: px, createLinearGradient: none } as Record<string, unknown>, { get: (t, k) => t[k as string] ?? (() => undefined), set: () => true });
  w.document.createElement = () => ({ width: 1, height: 1, style: {}, getContext: () => ctx });
  if (process.env.PREPARE) {
    // materials and textures: made once, so each run is a process of its own (streamsteps.mjs)
    const c = () => ({ value: new Color() });
    const g = (Object.assign(Object.create(Streams.prototype), { streams: [{ form: 2 }], sky: { uTop: c(), uHorizon: c() } }) as { prepare(): Steps }).prepare(), t: number[] = [];
    for (let done: boolean | undefined = false; !done; ) {
      const a = performance.now();
      done = g.next().done;
      t.push(+(performance.now() - a).toFixed(2));
    }
    console.log(JSON.stringify(t));
    process.exit(0);
  }
  const D = `${web}/public/data/`;
  initSync({ module: readFileSync(`${web}/src/wasm/kta_wasm_bg.wasm`) });
  const parts = JSON.parse(readFileSync(`${D}seoul.tiles.json`, 'utf8')).tiles.map((t: { file: string }) => readFileSync(D + t.file)) as Buffer[];
  const head = 8 + 4 * parts.length, bytes = new Uint8Array(head + parts.reduce((a, b) => a + b.length, 0)), dv = new DataView(bytes.buffer);
  bytes.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = head;
  parts.forEach((b, i) => {
    dv.setUint32(8 + 4 * i, b.length, true);
    bytes.set(b, o);
    o += b.length;
  });
  const gb = new GameBoot(bytes, 20261127, 200);
  globalThis.fetch = (async (f: string) => new Response(readFileSync(D + f.split('?')[0].replace(/^.*data\//, '')))) as unknown as typeof fetch;
  const land = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(land));
  setTerrain(land);
  const doc = JSON.parse(readFileSync(`${D}seoul.streams.json`, 'utf8'));
  gb.set_streams(new Float32Array(doc.flat));
  while (!gb.step());
  const game = gb.finish();
  const s = new Streams(game, doc.flat, doc.names) as unknown as { pieces: Piece[]; loft(p: Piece): Steps; close(p: Piece): Steps; group: { clear(): void } };
  /** Each step's time: the least of `n` runs (the machine may be busy). */
  const time = (make: () => Steps, n: number) => {
    let best: number[] = [];
    for (let i = 0; i < n; i++) {
      const g = make(), t: number[] = [];
      for (;;) {
        const a = performance.now(), r = g.next();
        t.push(performance.now() - a);
        if (r.done) break;
      }
      best = i ? best.map((v, j) => Math.min(v, t[j] ?? v)) : t;
    }
    return best;
  };
  const LIMIT = +(process.env.LIMIT ?? 3);
  let over = 0;
  const say = (what: string, all: [string, number[]][]) => {
    const f = all.flatMap(([n, t]) => t.map((v, i) => [v, `${n} step ${i + 1}/${t.length}`] as [number, string])).sort((a, b) => b[0] - a[0]);
    const sum = f.reduce((q, v) => q + v[0], 0);
    over += f.filter((v) => v[0] > LIMIT).length;
    console.log(`${what}: ${f.length} steps, ${sum.toFixed(0)} ms, over 1.5 ms ${f.filter((v) => v[0] > 1.5).length}; longest ${f.slice(0, what === 'materials' ? 12 : 4).map((v) => `${v[0].toFixed(1)} (${v[1]})`).join(', ')}`);
  };
  // (WHO=1: which of the core's calls the long steps wait for)
  if (process.env.WHO)
    for (const k of ['stream_heights', 'stream_sections', 'stream_void', 'stream_wade'] as const) {
      const f = game[k].bind(game) as (...a: unknown[]) => unknown;
      (game as unknown as Record<string, unknown>)[k] = (...a: unknown[]) => {
        const t = performance.now(), r = f(...a), d = performance.now() - t;
        if (d > 1.5) console.log(k, d.toFixed(1), 'ms', (a[0] as { length?: number })?.length ?? '');
        return r;
      };
    }
  say('materials', [['materials', JSON.parse(process.env.PREPARED ?? '[]')]]);
  const loft: [string, number[]][] = [], close: [string, number[]][] = [];
  const every = +(process.env.EVERY ?? 4);
  s.pieces.forEach((p, i) => {
    if (i % every) return;
    const n = `${doc.names[p.k]} ${p.a}`;
    loft.push([n, time(() => s.loft(p), 6)]);
    close.push([n, time(() => s.close(p), 6)]);
    s.group.clear();
    p.loft = p.near = p.far = null;
  });
  say('channels', loft);
  say('near things', close);
  console.log(`steps over ${LIMIT} ms: ${over}`);
  process.exit(over ? 1 : 0);
}
