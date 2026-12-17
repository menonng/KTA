// Synthesises the weather's sound buffers off the main thread (audio/weather.ts asks for them by
// key): a heavy rain loop takes a quarter of a second to make, too long for a frame.
import { cicadas, crickets, rain, snowStep, thunder, wetStep, wind, type Pcm } from './weathergen';

/** The buffer named `key` ('rainLight', 'thunder:2500', 'snow:3', ...) at `rate` Hz. */
export function makeWeatherPcm(key: string, rate: number): Pcm {
  const [name, arg] = key.split(':');
  const n = Number(arg ?? 0);
  switch (name) {
    case 'rainLight':
      return rain(rate, 'light');
    case 'rainHeavy':
      return rain(rate, 'heavy');
    case 'wind':
      return wind(rate);
    case 'cicadas':
      return cicadas(rate);
    case 'crickets':
      return crickets(rate);
    case 'thunder':
      return thunder(rate, n, 31 + n);
    case 'snow':
      return snowStep(rate, n);
    default:
      return wetStep(rate, n);
  }
}

// In a worker: answer each request with the channels (transferred, not copied).
const scope = globalThis as unknown as { document?: unknown; onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown, t: Transferable[]): void };
if (typeof scope.document === 'undefined' && typeof (globalThis as { WorkerGlobalScope?: unknown }).WorkerGlobalScope !== 'undefined') {
  scope.onmessage = (e: MessageEvent<{ key: string; rate: number }>) => {
    const { key, rate } = e.data;
    const p = makeWeatherPcm(key, rate);
    scope.postMessage({ key, rate: p.rate, ch: p.ch }, p.ch.map((c) => c.buffer as ArrayBuffer));
  };
}
