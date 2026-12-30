// Draws by place: the same spot gives the same numbers whatever is built round it.
import { kHs } from './facade';

/** 0..1 from a place on the ground. */
export function kHsAt(x: number, z: number, k: number) {
  return kHs((((Math.round(x * 20) * 73856093) ^ (Math.round(z * 20) * 19349663)) >>> 0) % 65521, 1200 + k);
}
