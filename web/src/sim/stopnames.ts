// Bus stop names as the game shows them. Most are the map's own; a stop named after a place whose
// name the game made up (an apartment complex, a hospital, a school, a shop) has the made-up one
// (data/<region>.stops.json, tools/world/stop_names.mjs, docs/brand-bible.md 3.15).
import { packed } from '../net';

const own = new Map<string, string>();
const key = (x: number, z: number) => `${Math.round(x)},${Math.round(z)}`;
let ready = false;

export async function loadStopNames(region: string): Promise<void> {
  const d = await fetch(packed(`data/${region}.stops.json`)).then((r) => (r.ok ? (r.json() as Promise<{ names: [number, number, string][] }>) : null)).catch(() => null);
  for (const [x, z, n] of d?.names ?? []) own.set(key(x, z), n);
  ready = !!d;
}

/** The name of stop i, at (x, z). Without the table no name is shown, rather than a real one. */
export function stopName(game: { stop_name(i: number): string }, i: number, x: number, z: number): string {
  if (!ready) return '';
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const n = own.get(key(x + dx * 0.4, z + dz * 0.4));
    if (n) return n;
  }
  return game.stop_name(i);
}
