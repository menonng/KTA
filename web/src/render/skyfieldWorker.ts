// The street light grid's worker (render/skyfield.ts asks, render/skycalc.ts works it out): one
// block at a time, the newest order first; an order that has been overtaken is dropped.
import { type Building, City, type Light, Scene, type Strip, type Terrain, farMap } from './skycalc';

export type Ask =
  | { type: 'city'; rings: Float32Array; tops: Float32Array; rgb: Float32Array; roads: Strip[]; decks: Strip[]; land: Terrain | null; glows: Float32Array }
  | { type: 'blocks'; no: number; win: [number, number]; light: Light; list: [number, number][] }
  | { type: 'far'; cx: number; cz: number };
export type Answer = { type: 'block'; no: number; b: [number, number]; data: Uint16Array; ms: number } | { type: 'far'; cx: number; cz: number; data: Uint16Array };

const scope = globalThis as unknown as { onmessage: ((e: MessageEvent<Ask>) => void) | null; postMessage(m: Answer, t: Transferable[]): void };
let city: City | null = null, scene: Scene | null = null, sceneOf = '';
let order: Extract<Ask, { type: 'blocks' }> | null = null;
let far: Extract<Ask, { type: 'far' }> | null = null;
let going = false;
const bell = new MessageChannel();

function next() {
  if (going || !city || (!order?.list.length && !far)) return;
  going = true;
  bell.port2.postMessage(0);
}
bell.port1.onmessage = () => {
  going = false;
  if (!city) return;
  if (far) {
    const f = far;
    far = null;
    const data = farMap(city, f.cx, f.cz);
    scope.postMessage({ type: 'far', cx: f.cx, cz: f.cz, data }, [data.buffer]);
  } else if (order?.list.length) {
    const o = order, t = performance.now(), k = `${o.win}|${JSON.stringify(o.light)}`;
    if (k !== sceneOf || !scene) {
      scene = new Scene(city, o.win[0], o.win[1], o.light);
      sceneOf = k;
    }
    const b = o.list.shift()!, data = scene.block(b[0], b[1]);
    scope.postMessage({ type: 'block', no: o.no, b, data, ms: performance.now() - t }, [data.buffer]);
  }
  next();
};

scope.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'city') {
    const list: Building[] = [];
    for (let i = 0, k = 0; i < m.rings.length; k++) {
      const n = m.rings[i];
      list.push({ pts: m.rings.subarray(i + 1, i + 1 + n * 2), top: m.tops[k], rgb: [m.rgb[k * 3], m.rgb[k * 3 + 1], m.rgb[k * 3 + 2]] });
      i += 1 + n * 2;
    }
    city = new City(list, m.roads, m.decks, m.land, m.glows);
  } else if (m.type === 'blocks') order = m;
  else far = m;
  next();
};
