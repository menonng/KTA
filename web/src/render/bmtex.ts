// Photo textures (Poly Haven, CC0) for the black markets and the guns sold there: albedo, normal
// and roughness maps at 512 px, loaded once and shared (each use takes its own repeat).
import * as THREE from 'three';

export type BmTexId =
  | 'concrete_wall_006'
  | 'damaged_concrete_floor'
  | 'green_metal_rust'
  | 'corrugated_iron_02'
  | 'metal_grate_rusty'
  | 'old_planks_02'
  | 'metal_plate'
  // Facilities and the campus (render/facilities.ts)
  | 'brick_wall_001'
  | 'granite_tile'
  | 'painted_metal_shutter'
  | 'blue_metal_plate'
  | 'brushed_concrete'
  | 'playground_sand'
  | 'rubberized_track'
  | 'sparse_grass';

const loader = new THREE.TextureLoader();
/** Per file: the texture, its repeated copies (uploaded when the image arrives) and whether it has. */
const cache = new Map<string, { t: THREE.Texture; copies: THREE.Texture[]; done: boolean }>();

function load(id: BmTexId, kind: 'd' | 'n' | 'r') {
  const key = `${id}_${kind}`;
  let e = cache.get(key);
  if (!e) {
    const entry = { t: null as unknown as THREE.Texture, copies: [] as THREE.Texture[], done: false };
    entry.t = loader.load(`textures/bm/${key}.webp`, () => {
      entry.done = true;
      for (const c of entry.copies) c.needsUpdate = true;
    });
    entry.t.wrapS = entry.t.wrapT = THREE.RepeatWrapping;
    entry.t.anisotropy = 4;
    if (kind === 'd') entry.t.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, (e = entry));
  }
  return e;
}

/**
 * A PBR material on one of the photo textures, repeated `rx` × `ry` times across the surface's
 * UVs. `tint` multiplies the albedo (darkens or shifts the colour), `o` adds material options.
 */
export function bmMaterial(id: BmTexId, rx = 1, ry = rx, tint = 0xffffff, o: THREE.MeshStandardMaterialParameters = {}) {
  const rep = (e: ReturnType<typeof load>) => {
    if (rx === 1 && ry === 1) return e.t;
    const c = e.t.clone();
    c.repeat.set(rx, ry);
    if (e.done) c.needsUpdate = true;
    else e.copies.push(c);
    return c;
  };
  return new THREE.MeshStandardMaterial({
    map: rep(load(id, 'd')),
    normalMap: rep(load(id, 'n')),
    roughnessMap: rep(load(id, 'r')),
    color: tint,
    roughness: 1,
    metalness: 0,
    ...o,
  });
}

/** A canvas texture (signs, labels, screens). */
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
