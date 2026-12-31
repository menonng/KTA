// The ground of a park block (data/<region>.parks.json `g`): shared by the parks themselves
// (render/parks.ts) and the maps (hud/maplayers.ts), which must not pull the parks' code in.

/** Side of a park block (m), and of its ground raster (1 m cells). */
export const PARK_BLOCK = 250;
/** Cells a side of an open area's ground raster (render/plains.ts), and their size (m). */
export const PLAIN_N = 126, PLAIN_CELL = 2;

export function b64bytes(s: string) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The block's ground classes from its runs ((length << 4 | class), LEB128). */
export function decodeGround(s: string, size = PARK_BLOCK * PARK_BLOCK) {
  const b = b64bytes(s);
  const out = new Uint8Array(size);
  let o = 0, v = 0, sh = 0;
  for (let i = 0; i < b.length; i++) {
    v |= (b[i] & 127) << sh;
    sh += 7;
    if (b[i] < 128) {
      const n = v >>> 4, c = v & 15;
      if (c) out.fill(c, o, Math.min(out.length, o + n));
      o += n;
      v = sh = 0;
    }
  }
  return out;
}

/** The square round 숭례문 (its outline OpenStreetMap's): laid and planted by render/placesungnye.ts, not by the parks' rules. */
export const SUNGNYE: [number, number][] = [[4337.4, -217.6], [4340.5, -230.6], [4349.4, -268.3], [4349.5, -268.8], [4351.1, -274.9], [4354.1, -285.7], [4357.8, -292.8], [4362.1, -301.1], [4365.4, -305.5], [4377.0, -316.5], [4384.1, -321.0], [4391.2, -324.0], [4402.7, -327.7], [4408.1, -327.5], [4413.0, -326.0], [4416.5, -324.3], [4419.9, -321.1], [4422.3, -317.5], [4423.6, -313.3], [4424.1, -306.4], [4424.4, -299.3], [4423.6, -284.7], [4422.0, -258.9], [4419.8, -232.2], [4415.4, -220.1], [4413.3, -217.1], [4394.3, -194.7], [4388.8, -186.8], [4343.8, -213.8]];
/** In a park that another layer lays out by itself. */
export function laidElsewhere(x: number, z: number) {
  if (x < 4336 || x > 4426 || z < -329 || z > -186) return false;
  let c = false;
  for (let i = 0, j = SUNGNYE.length - 1; i < SUNGNYE.length; j = i++) {
    const [a, b] = SUNGNYE[i], [d, e] = SUNGNYE[j];
    if (b > z !== e > z && x < ((d - a) * (z - b)) / (e - b) + a) c = !c;
  }
  return c;
}
