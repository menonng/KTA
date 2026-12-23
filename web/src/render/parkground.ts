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
