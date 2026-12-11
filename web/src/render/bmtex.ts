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
  | 'sparse_grass'
  | 'baseball_playground'
  | 'patterned_concrete_pavers'
  | 'painted_concrete'
  | 'rubber_tiles'
  // Landmarks (render/landmarks.ts)
  | 'stone_block_wall'
  | 'granite_wall'
  | 'grey_roof_tiles_02'
  | 'roof_slates_02'
  | 'plastered_wall_04'
  | 'wood_planks_grey'
  // Subway station finishes (render/stationfinish.ts)
  | 'exterior_wall_cladding_02'
  | 'brick_wall_10'
  | 'long_white_tiles'
  | 'rounded_square_tiled_wall'
  | 'floor_pattern_02'
  | 'terrazzo_tiles'
  | 'granite_tile_03'
  | 'floor_tiles_02';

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
    // Texture.copy() marks the copy for upload; before the photo has arrived that makes three warn
    // "no image data" every frame the material is drawn. Clear it until the image is in.
    if (e.done) c.needsUpdate = true;
    else (c.version = 0, e.copies.push(c));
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

/**
 * The same, with the albedo photo turned to greys first (grey brick from the red brick photo):
 * the colour then comes from `tint` alone. The grey map replaces the photo when it has loaded.
 */
export function bmMaterialGrey(id: BmTexId, _rx = 1, _ry = 1, tint = 0xffffff, o: THREE.MeshStandardMaterialParameters = {}) {
  const m = bmMaterial(id, 1, 1, tint, o);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < d.data.length; i += 4) {
      const l = 0.3 * d.data[i] + 0.59 * d.data[i + 1] + 0.11 * d.data[i + 2];
      // Lifted a little: the luminance of red brick alone is a dark grey.
      d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.min(255, l * 1.35 + 18);
    }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (m.emissiveMap === m.map) m.emissiveMap = t;
    m.map = t;
    m.needsUpdate = true;
  };
  img.src = `textures/bm/${id}_d.webp`;
  return m;
}

/**
 * A canvas texture that is drawn when it is first put on screen, and whose canvas is let go once
 * the GPU has it: a 2048 x 256 board is 2 MB of canvas that only the upload reads. If the texture
 * is uploaded again (after a dispose) it is drawn again, so `draw` must not depend on state that
 * changes after the call.
 */
export function lazyCanvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const t = new THREE.Texture();
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  let c: HTMLCanvasElement | null = null;
  // three.js reads `image` (the source's data) only inside an upload.
  Object.defineProperty(t.source, 'data', {
    configurable: true,
    get() {
      if (!c) {
        c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        draw(c.getContext('2d')!);
      }
      return c;
    },
    set() {},
  });
  // After the upload, and after whatever else looks at the image in the same turn (render/texdetail.ts).
  t.onUpdate = () => {
    queueMicrotask(() => {
      if (c) c.width = c.height = 0;
      c = null;
    });
  };
  t.needsUpdate = true;
  return t;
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
