// The old town's extras (data/<region>.downtown.json, tools/world/downtown_extras.py and palace_wall.py,
// from OpenStreetMap, ODbL): 덕수궁's and 경복궁's walls. 청계천's line in it goes into the streams
// (tools/world/streams_geo.py `city`), which the core cuts and render/streams.ts draws.
export interface DowntownData {
  cheonggye: { centre: number[][]; bridges: number[][]; stones: number[][]; steps: number[][] };
  deoksu: { wall: [number, number][]; gate: [number, number][] };
  gyeongbok?: { walls: [number, number][][]; lawns: [number, number][][] };
}

let cached: Promise<DowntownData | null> | null = null;
export function loadDowntown(region: string): Promise<DowntownData | null> {
  return (cached ??= fetch(`data/${region}.downtown.json`)
    .then((r) => (r.ok ? (r.json() as Promise<DowntownData>) : null))
    .catch(() => null));
}
