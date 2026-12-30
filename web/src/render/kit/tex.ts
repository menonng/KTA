// Code-drawn textures for the kitbash parts: one array texture, one layer per material, painted
// at start-up from tileable value noise, gradients, stains, rust runs and canvas text (flyers,
// labels). Nothing is downloaded. RGB is the albedo (sRGB); A is the roughness, and A below
// 0.04 cuts the surface out (crate lattices, torn flyers, leaves).
//
// Box-projected layers cover 1 x 1 m; decal layers (explicit UVs) map a whole face.

import * as THREE from 'three';
import { Q } from '../../settings';

/** Layer indices (`aM.x` of the kit geometry). Layers listed together are variants of one
 * material (an instance adds its variant to the base layer). */
export const L = {
  CONC: 0, // spun-concrete pole
  FLYER: 1, // layers of flyers and stickers on a pole (cut out between them)
  BAND: 2, // yellow-black guard sleeve
  STEEL: 3, // galvanised steel: cross-arms, brackets, stands
  PAINT: 4, // neutral painted steel with chips and rust (tinted per instance)
  TRANSF: 5, // pole transformer drum
  ACFRONT: 6, // air-conditioner outdoor unit, front face
  SASH: 7, // anodised aluminium
  GLASS: 8, // window glass with what hangs behind it
  GAS: 9, // yellow city-gas pipe paint
  METER: 10, // gas meter face
  EMETER: 11, // electric meter box face
  PVC: 12, // grey PVC drain pipe
  STAINLESS: 13, // brushed stainless tank
  FRP: 14, // bolted FRP panel tank
  RENDER: 15, // painted render (tinted): rooftop rooms, columns, slabs
  DOOR: 16, // steel door
  AWNING: 17, // 17..20 awning fabrics
  PLASTIC: 21, // moulded plastic (tinted)
  CRATE: 22, // beer-crate side lattice
  FOODBIN: 23, // food-waste bin front
  CLOTHBIN: 24, // 24..26 used-clothing bins (Mapo blue, Yongsan navy and gold, old grey with a green roof)
  RUBBER: 27, // tyre rubber
  CONE: 28, // traffic cone
  STYRO: 29, // styrofoam
  SOIL: 30, // soil
  LEAF: 31, // leaves (cut out)
  POT: 32, // terracotta
  MIRROR: 33, // convex mirror face
  CCTVSIGN: 34, // CCTV warning sign
  HYDRANT: 35, // red hydrant paint
  TBOX: 36, // telecom terminal box front
  CABLE: 37, // black PE cable
  GRANITE: 38, // granite sill
  TILE: 39, // small façade tile (balcony parapets)
  BAG: 40, // refuse-bag film (tinted: general, reuse, food)
  CARDBOARD: 41, // flattened cartons
  WOOD: 42, // weathered planks (평상)
  FABRIC: 43, // worn office-chair fabric
  TOPBOX: 44, // delivery top box
  QUILT: 45, // quilted black nylon (handlebar muffs, knee blanket)
  INSUL: 46, // blue insulated delivery bag
  // Layers below are also sampled by the street, station and vehicle materials outside the kit
  // (render/objtex.ts, and the prop cells of the core: crates/kta-core/src/props.rs `tl`), as a
  // pattern relative to the layer's mean colour. Keep the core's numbers in step.
  LAMPPOST: 47, // painted lamp-post steel: sticker and tape residue, chips to the zinc
  CASTIRON: 48, // cast-iron tree grate / cover: studs, rust bloom, polished high points
  SHUTBOX: 49, // roller-shutter housing: ribbed sheet, dents, a peeled sticker
  LOUVRE: 50, // condenser / air-handler casing: louvre slats, panel seams, screws
  TARP: 51, // woven PE tarpaulin: weave, creases, sun fade
  SOLAR: 52, // solar module: cells, busbars, white gaps
  PAVE: 53, // concrete paving: aggregate, gum spots, stains
  ENAMEL: 54, // enamelled steel panel: joints, screws, orange peel
  HAIRLINE: 55, // hairline stainless: fine streaks one way, fingerprints
  SEAT: 56, // moulded FRP seat: gloss, scuffs, scratches
  TREAD: 57, // tyre: tread blocks, sidewall lettering band, road dust
  CLOTH: 58, // woven clothing fabric: twill, pilling, creases
  // villa alleys (다세대·빌라), placed by facade.ts
  ENTRY: 59, // entrance parts atlas: door intercom keypad, mailbox bank, address plate, sensor lamp
  VNAME: 60, // villa name plates, eight rows (VILLA_NAMES)
  BANNER: 61, // vinyl rental banners, four rows (BANNERS)
  // façade relief parts (bay windows, balcony infill, base bands, fascias), placed by facade.ts
  WINGLASS: 62, // window glass with curtains and blinds behind (lit at night: layer.ts); u 0..1 = 2.5 m
  BPANEL: 63, // stamped steel balcony infill: rings in a square grid, cut out between
  FROST: 64, // frosted glass balcony infill with a dot frit and clamps
  BASE: 65, // granite base slabs in running bond (box-projected, 1 m)
  ACM: 66, // silver-grey aluminium composite panels with open joints (fascias, bay cladding)
  ACM2: 67, // the same in charcoal (entrance portals, dark bays)
  // villa door lamps (docs (76)): the opal diffuser (uv mode 3: lit at night, layer.ts) and the housing
  LENS: 68, // milky polycarbonate diffuser, LED dots behind it, dust and insects at the low edge
  LAMPHOUSE: 69, // white polycarbonate lamp housing: mould grain, yellowing, rain runs (box-projected)
  BIN2: 70, // Yongsan's purple used-clothing bin with a hipped lid (explicit uv: front, sides, roof)
  DLOGO: 71, // delivery atlas: top-box stickers '배달의겨레' / '저기요' (u 0..0.5), yellow crate side (0.5..1)
  SACK: 72, // woven PP recycling sack (재활용 마대): white weave, a faded print band, fraying
  COUNT: 73,
} as const;

// ---------------------------------------------------------------------------------------------
// Tileable value noise.

let seed = 1;
function rnd() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const PERM = new Uint8Array(512);
{
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
}
function lat(x: number, y: number, per: number, s: number) {
  x = ((x % per) + per) % per;
  y = ((y % per) + per) % per;
  return PERM[(PERM[(x + s) & 255] + y) & 255] / 255;
}
/** Value noise of period `per` cells over the unit tile, at (u, v) in 0..1 (evaluated directly). */
function vnRaw(u: number, v: number, per: number, s: number) {
  const x = u * per, y = v * per;
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = lat(xi, yi, per, s), b = lat(xi + 1, yi, per, s), c = lat(xi, yi + 1, per, s), d = lat(xi + 1, yi + 1, per, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
// Noise fields, one per period, sampled four times per lattice cell (at most once per texel)
// and read back bilinearly; a seed shifts the lookup across the tile instead of making a field
// of its own, so every layer reuses the same few fields: evaluating the noise at every texel of
// every layer is what made baking slow.
let fields: ({ m: number; d: Float32Array; k: number } | undefined)[] = [];
let curN = 256;
function field(per: number) {
  const m = Math.min(curN, Math.max(8, per * 4));
  const d = new Float32Array(m * m);
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) d[y * m + x] = vnRaw(x / m, y / m, per, 0);
  return (fields[per] = { m, d, k: m / per });
}
// per-seed shift across the tile (fractions), golden-ratio sequences
const SHIFT = new Float32Array(8192);
for (let s = 0; s < 4096; s++) {
  SHIFT[s * 2] = (s * 0.6180339) % 1;
  SHIFT[s * 2 + 1] = (s * 0.7548776) % 1;
}
type Field = { m: number; d: Float32Array; k: number };
/** Read a field bilinearly; the seed shifts the lookup by whole cells of period `per` (and
 * mirrors it), so the tile still wraps. */
function look(f: Field, u: number, v: number, per: number, s: number) {
  const m = f.m, d = f.d;
  const si = (s & 4095) * 2;
  const x = (s & 1 ? 1 - u : u) * m + Math.floor(SHIFT[si] * per) * f.k + 8 * m;
  const y = v * m + Math.floor(SHIFT[si + 1] * per) * f.k + 8 * m;
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const x0 = xi % m, y0 = yi % m;
  const x1 = x0 + 1 === m ? 0 : x0 + 1, r0 = y0 * m, r1 = (y0 + 1 === m ? 0 : y0 + 1) * m;
  const a = d[r0 + x0], b = d[r0 + x1], c = d[r1 + x0], e = d[r1 + x1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
}
/** Value noise of period `per` cells over the unit tile, at (u, v) in 0..1. */
function vn(u: number, v: number, per: number, s = 0) {
  if (per > 160) return vnRaw(u, v, per, s);
  return look(fields[per] ?? field(per), u, v, per, s);
}
// fractal sums, one field per (period, octaves), built from the plain fields
let fbms: (Field | undefined)[] = [];
function fbmField(per: number, oct: number): Field {
  const m = Math.min(curN, Math.max(8, (per << (oct - 1)) * 4));
  const d = new Float32Array(m * m);
  for (let y = 0; y < m; y++)
    for (let x = 0; x < m; x++) {
      let a = 0, w = 0.5, t = 0;
      for (let i = 0; i < oct; i++) {
        a += vn(x / m, y / m, per << i, i * 34) * w;
        t += w;
        w *= 0.5;
      }
      d[y * m + x] = a / t;
    }
  return (fbms[per * 8 + oct] = { m, d, k: m / per });
}
function fbm(u: number, v: number, per: number, oct = 4, s = 0) {
  if (per > 40 || oct > 7) {
    let a = 0, w = 0.5, t = 0;
    for (let i = 0; i < oct; i++) {
      a += vn(u, v, per << i, s + i * 17) * w;
      t += w;
      w *= 0.5;
    }
    return a / t;
  }
  return look(fbms[per * 8 + oct] ?? fbmField(per, oct), u, v, per, s);
}
const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hex = (c: number): [number, number, number] => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

// ---------------------------------------------------------------------------------------------
// One layer being painted: colour (sRGB 0..1) and roughness per texel.

class Px {
  readonly c: Float32Array;
  readonly r: Float32Array;
  constructor(readonly n: number) {
    this.c = new Float32Array(n * n * 3);
    this.r = new Float32Array(n * n).fill(0.8);
  }
  /** Run f(u, v, i) over every texel (u, v in 0..1, v up). */
  each(f: (u: number, v: number, i: number) => void) {
    const n = this.n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f((x + 0.5) / n, 1 - (y + 0.5) / n, y * n + x);
  }
  fill(col: [number, number, number], rough: number) {
    this.each((_u, _v, i) => {
      this.c.set(col, i * 3);
      this.r[i] = rough;
    });
  }
  mul(i: number, k: number) {
    this.c[i * 3] *= k;
    this.c[i * 3 + 1] *= k;
    this.c[i * 3 + 2] *= k;
  }
  mix(i: number, col: [number, number, number], t: number) {
    if (t <= 0) return;
    t = Math.min(1, t);
    for (let k = 0; k < 3; k++) this.c[i * 3 + k] += (col[k] - this.c[i * 3 + k]) * t;
  }
  /** Mottling, fine grain and dirt that every surface in the alleys has. */
  age(amount = 1, s = 0) {
    this.each((u, v, i) => {
      const m = fbm(u, v, 4, 4, s);
      const g = vn(u, v, 64, s + 3);
      this.mul(i, 1 + ((m - 0.5) * 0.28 + (g - 0.5) * 0.08) * amount);
      // blotches of grime
      const b = ss(0.6, 0.85, fbm(u, v, 3, 3, s + 9));
      this.mix(i, [0.18, 0.16, 0.13], b * 0.35 * amount);
      this.r[i] = Math.min(1, this.r[i] + b * 0.15 * amount);
    });
  }
  /** Vertical rain / rust runs (dark or rust coloured), tileable in u. */
  runs(col: [number, number, number], density: number, strength: number, s = 0) {
    this.each((u, v, i) => {
      const col_ = vn(u, 0.5, 48, s);
      const len = vn(u, v, 6, s + 5);
      const t = ss(1 - density, 1, col_) * ss(0.35, 0.75, len) * (0.6 + 0.4 * vn(u, v, 24, s + 2));
      this.mix(i, col, t * strength);
    });
  }
  /** Spots of rust or chipped paint. */
  spots(col: [number, number, number], thr: number, per: number, s = 0, rough = 0.9) {
    this.each((u, v, i) => {
      const t = ss(thr, thr + 0.06, fbm(u, v, per, 3, s));
      this.mix(i, col, t);
      if (t > 0.5) this.r[i] = rough;
    });
  }
  rect(x0: number, y0: number, x1: number, y1: number, col: [number, number, number], rough?: number) {
    this.each((u, v, i) => {
      if (u >= x0 && u <= x1 && v >= y0 && v <= y1) {
        this.c.set(col, i * 3);
        if (rough !== undefined) this.r[i] = rough;
      }
    });
  }
}

/** Text and shapes drawn with the browser's canvas, read back as coverage. */
function canvasLayer(n: number, draw: (g: CanvasRenderingContext2D, n: number) => void): Uint8ClampedArray {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.clearRect(0, 0, n, n);
  draw(g, n);
  return g.getImageData(0, 0, n, n).data;
}
/** Blend a canvas drawing over the layer (canvas y down = v down). */
function stamp(px: Px, img: Uint8ClampedArray, rough?: number) {
  const n = px.n;
  for (let i = 0; i < n * n; i++) {
    const a = img[i * 4 + 3] / 255;
    if (a <= 0) continue;
    px.mix(i, [img[i * 4] / 255, img[i * 4 + 1] / 255, img[i * 4 + 2] / 255], a);
    if (rough !== undefined) px.r[i] += (rough - px.r[i]) * a;
  }
}

const FONT = '"Pretendard", "Noto Sans KR", "Malgun Gothic", sans-serif';

// ---------------------------------------------------------------------------------------------
// The layers.

type Painter = (px: Px) => void;

const concrete: Painter = (px) => {
  px.fill(hex(0x9d9b95), 0.88);
  px.each((u, v, i) => {
    // aggregate speckle and pores of spun concrete
    const sp = vn(u, v, 128, 11);
    px.mul(i, 0.93 + 0.12 * sp);
    if (vn(u, v, 96, 12) > 0.86) px.mul(i, 0.78);
    // faint spinning lines around the pole
    px.mul(i, 1 - 0.04 * vn(0.5, v, 64, 13));
  });
  px.age(1.1, 21);
  px.runs([0.33, 0.31, 0.28], 0.35, 0.45, 23);
};

/** Flyers, stickers and tape on a pole: the layers people paste on every pole at walking height
 * (rooms to let, loans, quick delivery, lost cats, missing-key services), old ones torn half off.
 * Phone numbers and words are generic. Cut out between the papers (the pole shows through). */
const flyers: Painter = (px) => {
  const n = px.n;
  px.fill([0, 0, 0], 0);
  const cut = new Float32Array(n * n);
  const words = ['원룸 임대', '전세 월세', '급매', '열쇠', '퀵서비스', '대출 상담', '이사 짐센터', '고양이를 찾습니다', '수리', '방 있음', '피아노', '현수막', '청소', '24시', '분실물'];
  let s = 977;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const img = canvasLayer(n, (g) => {
    for (let k = 0; k < 26; k++) {
      const w = n * (0.12 + r() * 0.22), h = n * (0.1 + r() * 0.25);
      const x = r() * n, y = r() * n * 0.9;
      const old = r() < 0.45;
      const paper = old ? ['#c9c3b2', '#bdb7a0', '#d0c9b6'][k % 3] : ['#f3f1ea', '#f5e66a', '#f2c9d6', '#cfe6f5', '#ffffff', '#f7d48a'][k % 6];
      for (const dx of [-n, 0, n]) {
        g.save();
        g.translate(x + dx, y);
        g.rotate((r() - 0.5) * 0.25);
        g.fillStyle = paper;
        // torn bottom edge on the old ones
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(w, 0);
        const tear = old ? h * (0.3 + r() * 0.5) : h;
        for (let t = 1; t >= 0; t -= 0.1) g.lineTo(w * t, tear + (old ? (r() - 0.5) * h * 0.25 : 0));
        g.closePath();
        g.fill();
        g.fillStyle = old ? 'rgba(70,60,50,0.55)' : ['#1a1a1a', '#c0182a', '#1f3f9a', '#1a1a1a'][k % 4];
        g.font = `700 ${Math.max(7, h * 0.18)}px ${FONT}`;
        g.textBaseline = 'top';
        g.fillText(words[k % words.length], w * 0.07, h * 0.08, w * 0.86);
        g.font = `500 ${Math.max(5, h * 0.11)}px ${FONT}`;
        const tel = `010-${(1000 + Math.floor(r() * 9000)).toString()}-${(1000 + Math.floor(r() * 9000)).toString()}`;
        if (!old || r() < 0.5) g.fillText(tel, w * 0.07, h * 0.42, w * 0.86);
        // tear-off strips with the number repeated
        if (!old && r() < 0.5) {
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          for (let t = 0.1; t < 0.95; t += 0.12) {
            g.beginPath();
            g.moveTo(w * t, h * 0.68);
            g.lineTo(w * t, h);
            g.stroke();
          }
        }
        // tape at the corners
        g.fillStyle = 'rgba(230,225,200,0.75)';
        g.fillRect(-3, -2, 10, 5);
        g.fillRect(w - 7, -2, 10, 5);
        g.restore();
      }
    }
    // small round and square stickers
    for (let k = 0; k < 30; k++) {
      const x = r() * n, y = r() * n, rr = n * (0.012 + r() * 0.025);
      g.fillStyle = ['#e33', '#fc0', '#fff', '#2a6', '#36c', '#111'][k % 6];
      if (k % 2) {
        g.beginPath();
        g.arc(x, y, rr, 0, Math.PI * 2);
        g.fill();
      } else g.fillRect(x, y, rr * 2.4, rr * 1.4);
    }
  });
  for (let i = 0; i < n * n; i++) cut[i] = img[i * 4 + 3] / 255;
  stamp(px, img);
  px.each((u, v, i) => {
    // sun-bleached and grimy
    px.mul(i, 0.82 + 0.18 * fbm(u, v, 6, 3, 41));
    px.mix(i, [0.5, 0.47, 0.4], ss(0.55, 0.85, fbm(u, v, 3, 3, 43)) * 0.35);
    px.r[i] = cut[i] > 0.5 ? 0.85 : 0;
  });
};

const band: Painter = (px) => {
  px.each((u, v, i) => {
    const d = (u * 4 + v * 2) % 1;
    px.c.set(d < 0.5 ? hex(0xe0b312) : hex(0x1d1d1b), i * 3);
    px.r[i] = 0.55;
  });
  px.age(1.2, 51);
  px.spots([0.55, 0.53, 0.5], 0.72, 5, 53, 0.9); // scuffed through to the grey plastic
};

const steel: Painter = (px) => {
  px.fill(hex(0x8d9193), 0.5);
  px.each((u, v, i) => {
    // zinc spangle
    px.mul(i, 0.9 + 0.18 * vn(u, v, 40, 61) + 0.06 * vn(u, v, 120, 62));
  });
  px.age(0.8, 63);
  px.spots(hex(0x6b3d1f), 0.74, 6, 65, 0.95);
  px.runs(hex(0x7a4523), 0.25, 0.55, 67);
};

const paint: Painter = (px) => {
  px.fill(hex(0xd9d7d1), 0.55);
  px.age(0.9, 71);
  px.spots(hex(0x7a7d80), 0.76, 7, 73, 0.6); // chipped to the primer
  px.spots(hex(0x6a3a1c), 0.8, 9, 75, 0.95); // and to rust
  px.runs(hex(0x6e4024), 0.2, 0.45, 77);
};

const transformer: Painter = (px) => {
  // pale grey-green drum (#8e9690 weathered, lifted a little: the pole tint darkens it)
  px.fill(hex(0x9aa39c), 0.5);
  px.age(0.9, 81);
  px.runs(hex(0x4f4a44), 0.35, 0.5, 83);
  const img = canvasLayer(px.n, (g, n) => {
    // nameplate and a warning label (decal UVs: u around the drum, v up)
    g.fillStyle = '#e8e6df';
    g.fillRect(n * 0.42, n * 0.3, n * 0.16, n * 0.18);
    g.fillStyle = '#333';
    g.font = `600 ${n * 0.03}px ${FONT}`;
    g.fillText('22.9kV', n * 0.44, n * 0.36);
    g.fillText('50kVA', n * 0.44, n * 0.42);
    g.fillStyle = '#d6b012';
    g.fillRect(n * 0.43, n * 0.55, n * 0.14, n * 0.08);
    g.fillStyle = '#b01818';
    g.font = `800 ${n * 0.045}px ${FONT}`;
    g.fillText('위험', n * 0.46, n * 0.61);
    // painted pole number
    g.fillStyle = '#f0f0ea';
    g.font = `700 ${n * 0.05}px ${FONT}`;
    g.fillText('T-' + 17, n * 0.08, n * 0.72);
  });
  stamp(px, img, 0.6);
};

const acFront: Painter = (px) => {
  px.fill(hex(0xd8d6cf), 0.5);
  px.age(0.9, 91);
  const n = px.n;
  px.each((u, v, i) => {
    // fan grille on the left, louvres on the right (u across the front, v up)
    const fx = (u - 0.36) / 0.3, fy = (v - 0.52) / 0.42;
    const r = Math.hypot(fx * 0.3 / 0.21, fy);
    if (r < 0.95) {
      const ring = Math.abs(((r * 8) % 1) - 0.5) < 0.16 ? 1 : 0;
      const spoke = Math.abs(((Math.atan2(fy, fx) / (Math.PI / 3)) % 1 + 1) % 1 - 0.5) < 0.04 ? 1 : 0;
      const hole = 1 - Math.max(ring, spoke);
      px.mix(i, [0.06, 0.06, 0.06], hole * 0.9);
      if (r < 0.18) px.mix(i, [0.28, 0.28, 0.27], 1);
      px.r[i] = 0.6;
    }
    if (u > 0.72 && u < 0.95 && v > 0.12 && v < 0.88) {
      if ((v * 40) % 1 < 0.35) px.mix(i, [0.42, 0.42, 0.4], 0.8);
    }
    // dark grime along the top edge and rust at the bottom
    px.mix(i, [0.25, 0.22, 0.18], ss(0.9, 1, v) * 0.5);
    px.mix(i, hex(0x6a3a1c), ss(0.1, 0, v) * ss(0.5, 0.8, vn(u, v, 20, 93)));
  });
  px.runs(hex(0x5a4a3a), 0.4, 0.35, 95);
  const img = canvasLayer(n, (g) => {
    g.fillStyle = '#9aa0a4';
    g.fillRect(n * 0.75, n * 0.06, n * 0.18, n * 0.05);
  });
  stamp(px, img);
};

const sash: Painter = (px) => {
  px.fill(hex(0xb4b6b6), 0.35);
  px.each((u, v, i) => px.mul(i, 0.94 + 0.1 * vn(u * 0.1, v, 160, 101)));
  px.age(0.8, 103);
  px.runs([0.3, 0.29, 0.27], 0.3, 0.35, 105);
};

const glass: Painter = (px) => {
  px.fill([0.05, 0.06, 0.065], 0.06);
  px.each((u, v, i) => {
    // curtains, boxes and laundry behind the glass, the film of dust on it
    const c = fbm(u, v, 3, 3, 111);
    if (c > 0.58) px.mix(i, c > 0.68 ? [0.42, 0.38, 0.32] : [0.2, 0.22, 0.24], 0.55);
    px.mix(i, [0.3, 0.3, 0.28], ss(0.5, 0.9, fbm(u, v, 8, 3, 113)) * 0.25);
    px.r[i] = 0.05 + 0.25 * ss(0.5, 0.9, fbm(u, v, 8, 3, 113));
  });
};

const gas: Painter = (px) => {
  px.fill(hex(0xd8a714), 0.5);
  px.age(0.9, 121);
  px.spots(hex(0x8a8c8c), 0.78, 8, 123, 0.6);
  px.runs([0.32, 0.27, 0.15], 0.35, 0.5, 125);
};

const meter: Painter = (px) => {
  px.fill(hex(0xb9bbb8), 0.5);
  px.age(1, 131);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#2a2d2e';
    g.fillRect(n * 0.18, n * 0.2, n * 0.64, n * 0.28);
    g.fillStyle = '#e8e8e2';
    g.font = `700 ${n * 0.13}px monospace`;
    g.fillText('0' + 4 + '7' + '3' + '1', n * 0.22, n * 0.42);
    g.fillStyle = '#d4a514';
    g.fillRect(n * 0.18, n * 0.62, n * 0.64, n * 0.14);
    g.fillStyle = '#222';
    g.font = `700 ${n * 0.09}px ${FONT}`;
    g.fillText('도시가스', n * 0.24, n * 0.73);
  });
  stamp(px, img, 0.4);
  px.runs([0.25, 0.22, 0.18], 0.3, 0.4, 133);
};

const emeter: Painter = (px) => {
  px.fill(hex(0xa3a8a8), 0.5);
  px.age(1, 141);
  const img = canvasLayer(px.n, (g, n) => {
    // a window in the door with the meters behind it
    g.fillStyle = '#1b1e20';
    g.fillRect(n * 0.08, n * 0.12, n * 0.84, n * 0.46);
    for (let k = 0; k < 4; k++) {
      g.fillStyle = '#d8d6cc';
      g.fillRect(n * (0.12 + k * 0.2), n * 0.18, n * 0.16, n * 0.3);
      g.fillStyle = '#111';
      g.fillRect(n * (0.14 + k * 0.2), n * 0.24, n * 0.12, n * 0.06);
    }
    g.strokeStyle = '#555';
    g.lineWidth = n * 0.01;
    g.strokeRect(n * 0.04, n * 0.06, n * 0.92, n * 0.88);
    g.fillStyle = '#f2f0e8';
    g.fillRect(n * 0.3, n * 0.68, n * 0.4, n * 0.1);
    g.fillStyle = '#c0182a';
    g.font = `800 ${n * 0.07}px ${FONT}`;
    g.fillText('전기 계량기', n * 0.32, n * 0.76);
    g.fillStyle = '#333';
    g.fillRect(n * 0.84, n * 0.62, n * 0.05, n * 0.12);
  });
  stamp(px, img, 0.35);
  px.runs([0.3, 0.26, 0.2], 0.4, 0.45, 143);
};

const pvc: Painter = (px) => {
  px.fill(hex(0xb7b8b4), 0.45);
  px.age(0.8, 151);
  px.runs([0.22, 0.2, 0.17], 0.45, 0.55, 153);
};

const stainless: Painter = (px) => {
  px.fill(hex(0xb8bcbe), 0.28);
  px.each((u, v, i) => px.mul(i, 0.9 + 0.14 * vn(u, v * 0.05, 200, 161)));
  px.each((u, v, i) => {
    const w = ss(0.55, 0.85, fbm(u, v, 5, 3, 163));
    px.mix(i, [0.55, 0.53, 0.48], w * 0.4);
    px.r[i] = 0.28 + w * 0.3;
  });
  px.runs([0.45, 0.4, 0.33], 0.35, 0.4, 165);
};

const frp: Painter = (px) => {
  px.fill(hex(0xd9d7cf), 0.6);
  px.age(1, 171);
  px.each((u, v, i) => {
    // 1 m panels with flanges and bolts at the seams
    const eu = Math.min(u, 1 - u), ev = Math.min(v, 1 - v);
    if (eu < 0.025 || ev < 0.025) px.mul(i, 0.75);
    const bu = (u * 8) % 1, bv = (v * 8) % 1;
    if ((eu < 0.025 && Math.abs(bv - 0.5) < 0.12) || (ev < 0.025 && Math.abs(bu - 0.5) < 0.12)) px.mix(i, [0.35, 0.33, 0.3], 0.8);
    // pillowed panel
    px.mul(i, 0.92 + 0.1 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI));
  });
  px.runs([0.4, 0.36, 0.28], 0.4, 0.4, 173);
};

const render: Painter = (px) => {
  px.fill(hex(0xd4d1c8), 0.9);
  px.each((u, v, i) => px.mul(i, 0.92 + 0.12 * fbm(u, v, 16, 3, 181)));
  px.age(1.2, 183);
  px.runs([0.3, 0.28, 0.25], 0.45, 0.5, 185);
  px.spots([0.55, 0.55, 0.5], 0.8, 6, 187, 0.95); // patched cracks
};

const door: Painter = (px) => {
  px.fill(hex(0x8e9890), 0.5);
  px.age(1, 191);
  const img = canvasLayer(px.n, (g, n) => {
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = n * 0.012;
    g.strokeRect(n * 0.1, n * 0.08, n * 0.8, n * 0.36);
    g.strokeRect(n * 0.1, n * 0.52, n * 0.8, n * 0.4);
    g.fillStyle = '#2a2a28';
    g.fillRect(n * 0.78, n * 0.48, n * 0.08, n * 0.04);
    g.fillStyle = '#3a3c3c';
    g.fillRect(n * 0.25, n * 0.84, n * 0.5, n * 0.06);
  });
  stamp(px, img);
  px.runs(hex(0x6a3a1c), 0.3, 0.5, 193);
  px.spots(hex(0x6a3a1c), 0.8, 8, 195, 0.95);
};

function awning(c1: number, c2: number, stripe: number, s: number): Painter {
  return (px) => {
    px.each((u, v, i) => {
      const on = stripe > 0 ? (u * stripe) % 1 < 0.5 : false;
      px.c.set(hex(on ? c2 : c1), i * 3);
      px.r[i] = 0.85;
      // weave
      px.mul(i, 0.95 + 0.06 * ((Math.floor(u * 256) + Math.floor(v * 256)) % 2));
    });
    px.age(1.1, s);
    px.runs([0.2, 0.2, 0.18], 0.5, 0.45, s + 2);
    px.each((u, v, i) => px.mul(i, 1 - 0.25 * ss(0.6, 0.9, fbm(u, v, 2, 2, s + 5)))); // faded by the sun
  };
}

const plastic: Painter = (px) => {
  px.fill(hex(0xe2e0da), 0.5);
  px.age(0.8, 201);
  px.each((u, v, i) => px.mul(i, 0.96 + 0.06 * vn(u, v, 90, 203)));
};

const crate: Painter = (px) => {
  px.fill(hex(0xe4e2dc), 0.5);
  px.age(0.8, 211);
  px.each((u, v, i) => {
    // lattice of rounded slots in a frame; the bottom band solid
    if (u < 0.06 || u > 0.94 || v < 0.16 || v > 0.86) return;
    const cu = (u - 0.06) / 0.88 * 6, cv = (v - 0.16) / 0.7 * 3;
    const fu = cu % 1, fv = cv % 1;
    const hole = Math.abs(fu - 0.5) < 0.36 && Math.abs(fv - 0.5) < 0.32;
    if (hole) px.r[i] = 0;
  });
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = 'rgba(255,255,255,0.0)';
    g.font = `800 ${n * 0.06}px ${FONT}`;
    g.fillStyle = 'rgba(40,40,40,0.35)';
    g.fillText('공병 반환', n * 0.34, n * 0.95);
  });
  stamp(px, img);
};

const foodbin: Painter = (px) => {
  px.fill(hex(0xe5e1d6), 0.55);
  px.age(1.1, 221);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = 'rgba(30,30,30,0.85)';
    g.font = `800 ${n * 0.13}px ${FONT}`;
    g.fillText('음식물', n * 0.27, n * 0.42);
    g.font = `700 ${n * 0.07}px ${FONT}`;
    g.fillText('전용 수거용기', n * 0.26, n * 0.53);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.fillRect(n * 0.3, n * 0.62, n * 0.4, n * 0.14);
    g.fillStyle = '#c0182a';
    g.font = `700 ${n * 0.05}px ${FONT}`;
    g.fillText('납부필증', n * 0.37, n * 0.7);
  });
  stamp(px, img, 0.5);
  px.runs([0.3, 0.25, 0.15], 0.5, 0.5, 223);
};

/**
 * Used-clothing bin layer (explicit uv): u 0..0.6 the front (v from the foot of the body to the
 * crown of the arch), 0.6..0.8 the sides (v over the body), 0.8..1 the roof. `top` the upper
 * panel, `low` the lower panel (about the lowest 35 % of the body), `roof`, `ink` the lettering;
 * `gold` adds the gilt borders of the navy bins; `old` the stickers, tape and rust of a bin that
 * has stood for years. The text is generic (no association names or phone numbers).
 */
function clothbin(top: number, low: number, roof: number, ink: string, gold: boolean, old: boolean, s: number): Painter {
  return (px) => {
    const n = px.n;
    px.each((u, v, i) => {
      const c = u >= 0.8 ? roof : u >= 0.6 ? (v < 0.35 ? low : top) : v < 0.277 ? low : top;
      px.c.set(hex(c), i * 3);
      px.r[i] = 0.45;
      // a seam between the panels
      if (u < 0.6 && Math.abs(v - 0.277) < 0.006) px.mul(i, 0.6);
      if (u >= 0.6 && u < 0.8 && Math.abs(v - 0.35) < 0.007) px.mul(i, 0.6);
      // the roof edge darker where it meets the body
      if (u >= 0.8) px.mul(i, 0.92 + 0.08 * Math.sin(v * Math.PI));
    });
    px.age(old ? 1.3 : 0.7, s);
    const sr = (() => {
      let q = s * 31 + 7;
      return () => ((q = (q * 16807) % 2147483647) / 2147483647);
    })();
    // y of the canvas from v of the front: (1 - v) * n; text squashed to undo the front's
    // non-square mapping (0.65 m over 0.6 of u, 1.63 m over v)
    const img = canvasLayer(n, (g) => {
      const W = n * 0.6;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const text = (t: string, x: number, y: number, size: number, weight = 800, col = ink) => {
        g.save();
        g.translate(x, y);
        g.scale(1, 0.68);
        g.fillStyle = col;
        g.font = `${weight} ${size}px ${FONT}`;
        g.fillText(t, 0, 0, W * 0.92);
        g.restore();
      };
      // title in the arch, a line of what goes in
      text('의류수거함', W / 2, n * (1 - 0.8), n * 0.1);
      text('헌옷 · 신발 · 가방 · 이불', W / 2, n * (1 - 0.735), n * 0.045, 600);
      // the slot (dark) and its frame
      g.fillStyle = 'rgba(20,20,22,0.9)';
      g.fillRect(W * 0.23, n * (1 - 0.69), W * 0.54, n * 0.12);
      // O / X boxes of what is and is not taken
      for (const [cx, ok] of [[0.3, true], [0.7, false]] as const) {
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.fillRect(W * (cx - 0.17), n * (1 - 0.53), W * 0.34, n * 0.16);
        g.strokeStyle = ok ? '#1f6fc0' : '#c02a2a';
        g.lineWidth = n * 0.012;
        const x = W * cx, y = n * (1 - 0.47);
        if (ok) {
          g.beginPath();
          g.ellipse(x, y, W * 0.07, n * 0.032, 0, 0, Math.PI * 2);
          g.stroke();
        } else {
          g.beginPath();
          g.moveTo(x - W * 0.06, y - n * 0.03);
          g.lineTo(x + W * 0.06, y + n * 0.03);
          g.moveTo(x + W * 0.06, y - n * 0.03);
          g.lineTo(x - W * 0.06, y + n * 0.03);
          g.stroke();
        }
        g.fillStyle = '#333';
        g.save();
        g.translate(x, n * (1 - 0.395));
        g.scale(1, 0.68);
        g.font = `600 ${n * 0.026}px ${FONT}`;
        g.textAlign = 'center';
        g.fillText(ok ? '의류 · 신발' : '솜이불 · 베개', 0, 0);
        g.restore();
      }
      // management plate and the fine print on the lower panel
      g.fillStyle = 'rgba(240,240,236,0.9)';
      g.fillRect(W * 0.12, n * (1 - 0.24), W * 0.76, n * 0.09);
      g.fillStyle = 'rgba(40,40,40,0.8)';
      for (let r = 0; r < 3; r++) g.fillRect(W * 0.16, n * (1 - 0.225 + r * 0.025), W * (0.3 + 0.35 * sr()), n * 0.008);
      text('관리번호  0' + (3 + Math.floor(sr() * 6)) + '-' + (100 + Math.floor(sr() * 800)), W / 2, n * (1 - 0.12), n * 0.03, 600, 'rgba(235,235,230,0.85)');
      text('무단투기 금지', W / 2, n * (1 - 0.07), n * 0.028, 600, 'rgba(235,235,230,0.7)');
      if (gold) {
        g.strokeStyle = '#b99b4e';
        g.lineWidth = n * 0.008;
        g.strokeRect(W * 0.06, n * (1 - 0.95), W * 0.88, n * 0.64);
        g.beginPath();
        g.arc(W / 2, n * (1 - 0.86), W * 0.18, Math.PI * 1.05, Math.PI * 1.95);
        g.stroke();
        // gilt band on the sides and the roof
        g.fillStyle = '#b99b4e';
        g.fillRect(n * 0.6, n * (1 - 0.38), n * 0.2, n * 0.012);
        g.fillRect(n * 0.8, 0, n * 0.012, n);
        g.fillRect(n * 0.988, 0, n * 0.012, n);
      }
      // stickers (flyers, removal-service ads) and white tape on the old ones
      const stick = old ? 9 : 2;
      for (let k = 0; k < stick; k++) {
        const side = sr() < 0.6;
        const x = side ? n * (0.6 + sr() * 0.17) : W * (0.05 + sr() * 0.75);
        const y = n * (0.25 + sr() * 0.6);
        g.save();
        g.translate(x, y);
        g.rotate((sr() - 0.5) * 0.4);
        g.fillStyle = ['#f4f1e6', '#f1d64e', '#e9e4d6', '#d8eef8', '#f5c7d0'][k % 5];
        const w = n * (0.035 + sr() * 0.05), h = n * (0.025 + sr() * 0.04);
        g.fillRect(-w / 2, -h / 2, w, h);
        g.fillStyle = 'rgba(30,30,30,0.6)';
        g.fillRect(-w * 0.4, -h * 0.25, w * 0.8, h * 0.12);
        g.fillRect(-w * 0.4, h * 0.05, w * 0.5, h * 0.1);
        g.restore();
      }
      if (old) {
        g.strokeStyle = 'rgba(236,234,226,0.85)';
        g.lineWidth = n * 0.018;
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          const y0 = n * (0.3 + sr() * 0.5);
          g.moveTo(W * (0.05 + sr() * 0.2), y0);
          g.lineTo(W * (0.6 + sr() * 0.35), y0 + (sr() - 0.5) * n * 0.08);
          g.stroke();
        }
      }
    });
    stamp(px, img, 0.55);
    // chipped corners to rust, a rust run from the roof seam
    px.spots(hex(0x6a3a1c), old ? 0.72 : 0.84, 7, s + 3, 0.95);
    px.each((u, v, i) => {
      if (u < 0.6 && v > 0.77 && v < 0.82) px.mix(i, hex(0x6e4024), ss(0.55, 0.9, vn(u, v, 24, s + 9)) * (old ? 0.7 : 0.3));
    });
    px.runs(hex(0x5a3a20), old ? 0.45 : 0.2, old ? 0.55 : 0.3, s + 5);
  };
}

/** Refuse bag film: thin translucent white with the contents showing through as darker shapes,
 * creases and the printed band (the district's words in one ink colour; the tint of an instance
 * turns it into a reuse or food bag). */
const bagFilm: Painter = (px) => {
  px.fill(hex(0xe9ecec), 0.3);
  px.each((u, v, i) => {
    const c = fbm(u, v, 3, 3, 401);
    // what is inside: dark lumps, coloured packaging
    if (c > 0.55) px.mix(i, c > 0.66 ? [0.35, 0.33, 0.3] : [0.62, 0.6, 0.55], ss(0.55, 0.75, c) * 0.55);
    if (vn(u, v, 6, 403) > 0.8) px.mix(i, [0.7, 0.45, 0.35], 0.25);
    // creases: thin bright and dark lines
    const cr = vn(u * 0.6, v * 1.6, 24, 405);
    if (Math.abs(cr - 0.5) < 0.02) px.mul(i, 1.12);
    else if (Math.abs(cr - 0.42) < 0.015) px.mul(i, 0.82);
    px.r[i] = 0.22 + 0.25 * ss(0.5, 0.8, c);
  });
  const img = canvasLayer(px.n, (g, n) => {
    // printed band: two lines of text and pictograms in one ink (box-projected, so it repeats)
    g.fillStyle = 'rgba(40,110,170,0.75)';
    g.fillRect(0, n * 0.38, n, n * 0.03);
    g.font = `800 ${n * 0.07}px ${FONT}`;
    g.fillText('종량제 봉투', n * 0.08, n * 0.5);
    g.font = `600 ${n * 0.04}px ${FONT}`;
    g.fillText('20L · 배출 18시~24시', n * 0.1, n * 0.57);
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.arc(n * (0.12 + k * 0.14), n * 0.66, n * 0.025, 0, Math.PI * 2);
      g.stroke();
    }
  });
  stamp(px, img, 0.35);
  px.age(0.5, 407);
};

const cardboard: Painter = (px) => {
  px.fill(hex(0xb08a5a), 0.85);
  px.each((u, v, i) => {
    px.mul(i, 0.92 + 0.12 * vn(u, v, 48, 411));
    if ((v * 40) % 1 < 0.08) px.mul(i, 0.94); // flutes
  });
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = 'rgba(40,40,40,0.75)';
    g.font = `800 ${n * 0.09}px ${FONT}`;
    g.fillText('취급주의', n * 0.2, n * 0.3);
    g.fillStyle = 'rgba(200,190,170,0.9)';
    g.fillRect(0, n * 0.48, n, n * 0.05); // tape
  });
  stamp(px, img);
  px.age(1.1, 413);
  px.runs([0.4, 0.3, 0.2], 0.4, 0.4, 415);
};

const wood: Painter = (px) => {
  px.fill(hex(0xa98a63), 0.8);
  px.each((u, v, i) => {
    // planks along x (u) 0.12 m wide, grain, grey weathering
    const pl = Math.floor(v * 8.3);
    const f = (v * 8.3) % 1;
    px.mul(i, 0.86 + 0.18 * lat(pl, 0, 64, 421) + 0.1 * (vn(u * 0.2, v * 8, 96, 423) - 0.5));
    if (f < 0.07) px.mix(i, [0.12, 0.1, 0.08], 0.85);
    px.mix(i, [0.55, 0.53, 0.5], ss(0.45, 0.8, fbm(u, v, 3, 3, 425)) * 0.5);
  });
  px.age(1, 427);
};

const fabric: Painter = (px) => {
  px.fill(hex(0x3b3d40), 0.95);
  px.each((u, v, i) => {
    px.mul(i, 0.9 + 0.2 * vn(u, v, 128, 431));
    px.mix(i, [0.55, 0.52, 0.48], ss(0.62, 0.85, fbm(u, v, 4, 3, 433)) * 0.4); // worn, dusty patches
  });
};

/** Delivery top box: black plastic, a lid seam, a reflector strip and stickers (generic). */
const topbox: Painter = (px) => {
  px.fill(hex(0x2b2c2e), 0.45);
  px.age(0.8, 441);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#a8a9a6';
    g.fillRect(0, n * 0.18, n, n * 0.012);
    g.fillStyle = '#c21d1d';
    g.fillRect(n * 0.3, n * 0.62, n * 0.4, n * 0.035);
    let q = 4441;
    const r = () => ((q = (q * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 5; k++) {
      g.fillStyle = ['#f2f0e8', '#f1c232', '#3a9ad9', '#e65a2a', '#ffffff'][k];
      const x = r() * n * 0.8, y = n * (0.25 + r() * 0.3), w = n * (0.08 + r() * 0.1);
      g.fillRect(x, y, w, w * 0.6);
      g.fillStyle = 'rgba(20,20,20,0.7)';
      g.fillRect(x + w * 0.1, y + w * 0.2, w * 0.6, w * 0.08);
    }
    g.fillStyle = 'rgba(240,240,236,0.85)';
    g.font = `700 ${n * 0.05}px ${FONT}`;
    g.fillText('안전운행', n * 0.38, n * 0.8);
  });
  stamp(px, img, 0.5);
};

const quilt: Painter = (px) => {
  px.fill(hex(0x1f2022), 0.6);
  px.each((u, v, i) => {
    // quilting: diamond stitches, padded bulges between them
    const a = ((u + v) * 8) % 1, b = ((u - v + 4) * 8) % 1;
    const d = Math.min(Math.min(a, 1 - a), Math.min(b, 1 - b));
    px.mul(i, d < 0.04 ? 0.55 : 0.9 + 0.35 * Math.min(1, d * 4));
    px.r[i] = d < 0.04 ? 0.9 : 0.45;
  });
  px.age(0.6, 451);
};

const insul: Painter = (px) => {
  px.fill(hex(0x2d5fa0), 0.75);
  px.each((u, v, i) => px.mul(i, 0.9 + 0.15 * vn(u, v, 96, 461)));
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#c9ccd0';
    g.fillRect(0, n * 0.12, n, n * 0.03); // zip
    g.fillStyle = 'rgba(240,240,236,0.9)';
    g.font = `800 ${n * 0.08}px ${FONT}`;
    g.fillText('보온', n * 0.38, n * 0.55);
  });
  stamp(px, img);
  px.age(1, 463);
};

const rubber: Painter = (px) => {
  px.fill(hex(0x1d1d1e), 0.85);
  px.each((u, v, i) => {
    const t = (u * 24) % 1;
    if (Math.abs(t - 0.5) < 0.12 && v > 0.2 && v < 0.8) px.mul(i, 0.55);
    px.mix(i, [0.42, 0.4, 0.36], ss(0.6, 0.9, fbm(u, v, 4, 3, 231)) * 0.35); // dust
  });
};

const cone: Painter = (px) => {
  px.each((u, v, i) => {
    const white = (v > 0.42 && v < 0.56) || (v > 0.68 && v < 0.77);
    px.c.set(white ? hex(0xe9e9e4) : hex(0xe0521b), i * 3);
    px.r[i] = white ? 0.35 : 0.55;
    if (v < 0.08) px.c.set(hex(0x1e1e1e), i * 3);
  });
  px.age(1.2, 241);
  px.runs([0.25, 0.2, 0.15], 0.45, 0.4, 243);
};

const styro: Painter = (px) => {
  px.fill(hex(0xecebe6), 0.95);
  px.each((u, v, i) => {
    const b = vn(u, v, 96, 251);
    px.mul(i, 0.93 + 0.1 * b);
    px.mix(i, [0.42, 0.36, 0.28], ss(0.55, 0.9, fbm(u, v, 4, 3, 253)) * 0.5 * ss(0.7, 0.2, v)); // soil splashed up the sides
  });
};

const soil: Painter = (px) => {
  px.fill(hex(0x3d2f24), 0.95);
  px.each((u, v, i) => {
    px.mul(i, 0.8 + 0.4 * vn(u, v, 64, 261));
    if (vn(u, v, 48, 263) > 0.8) px.mix(i, [0.55, 0.5, 0.45], 0.6); // perlite and stones
  });
};

const leaf: Painter = (px) => {
  px.fill([0, 0, 0], 0);
  const img = canvasLayer(px.n, (g, n) => {
    let s = 4111;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 140; k++) {
      const x = r() * n, y = r() * n, l = n * (0.04 + r() * 0.07), a = r() * Math.PI * 2;
      const g1 = 90 + Math.floor(r() * 60), g2 = 120 + Math.floor(r() * 70);
      g.fillStyle = `rgb(${40 + Math.floor(r() * 40)},${g2},${30 + Math.floor(r() * 30)})`;
      g.beginPath();
      g.ellipse(x, y, l, l * 0.42, a, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = `rgba(30,${g1},20,0.6)`;
      g.beginPath();
      g.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  });
  stamp(px, img);
  for (let i = 0; i < px.n * px.n; i++) px.r[i] = img[i * 4 + 3] > 128 ? 0.7 : 0;
};

const pot: Painter = (px) => {
  px.fill(hex(0x9c4f32), 0.85);
  px.age(1.1, 271);
  px.each((u, v, i) => px.mix(i, [0.82, 0.8, 0.74], ss(0.62, 0.85, fbm(u, v, 5, 3, 273)) * 0.45 * (1 - v))); // salt bloom
};

const mirror: Painter = (px) => {
  px.each((u, v, i) => {
    const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y) * 2;
    if (r > 0.86) {
      px.c.set(hex(0xe2621c), i * 3); // orange rim
      px.r[i] = 0.5;
      return;
    }
    // a fisheye of sky, walls and the road
    const sky = y > 0.05 - 0.15 * x * x ? 1 : 0;
    const base: [number, number, number] = sky ? [0.62, 0.68, 0.74] : y > -0.18 ? [0.36, 0.34, 0.32] : [0.24, 0.24, 0.25];
    px.c.set(base, i * 3);
    px.mix(i, [0.18, 0.17, 0.16], (vn(u, v, 12, 281) > 0.62 && !sky ? 1 : 0) * 0.6);
    px.mul(i, 1 - 0.35 * r * r);
    px.r[i] = 0.05 + 0.2 * ss(0.6, 0.9, fbm(u, v, 6, 3, 283));
  });
};

const cctvSign: Painter = (px) => {
  px.fill(hex(0xf0c419), 0.5);
  px.age(0.8, 291);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#1b1b1b';
    g.font = `800 ${n * 0.2}px ${FONT}`;
    g.fillText('CCTV', n * 0.2, n * 0.4);
    g.font = `800 ${n * 0.13}px ${FONT}`;
    g.fillText('녹화중', n * 0.28, n * 0.62);
    g.font = `600 ${n * 0.055}px ${FONT}`;
    g.fillText('범죄예방 방범용', n * 0.24, n * 0.78);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = n * 0.02;
    g.strokeRect(n * 0.05, n * 0.05, n * 0.9, n * 0.9);
  });
  stamp(px, img);
};

const hydrant: Painter = (px) => {
  px.fill(hex(0xb81d19), 0.5);
  px.age(1, 301);
  px.spots([0.5, 0.48, 0.46], 0.78, 8, 303, 0.7);
  px.runs([0.25, 0.1, 0.06], 0.3, 0.4, 305);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#f0eee6';
    g.fillRect(0, n * 0.6, n, n * 0.08);
    g.font = `800 ${n * 0.08}px ${FONT}`;
    g.fillText('소화전', n * 0.38, n * 0.52);
  });
  stamp(px, img);
};

const tbox: Painter = (px) => {
  px.fill(hex(0xc9c6bb), 0.55);
  px.age(1.1, 311);
  const img = canvasLayer(px.n, (g, n) => {
    g.fillStyle = '#2d55a0';
    g.fillRect(n * 0.15, n * 0.12, n * 0.7, n * 0.12);
    g.fillStyle = '#fff';
    g.font = `700 ${n * 0.08}px ${FONT}`;
    g.fillText('통신 단자함', n * 0.2, n * 0.21);
    g.fillStyle = '#222';
    g.font = `600 ${n * 0.06}px monospace`;
    g.fillText('No.' + 2 + '0' + 4, n * 0.3, n * 0.4);
    // stickers of the companies that use it (generic colours, no names)
    for (const [x, c] of [[0.2, '#d33'], [0.45, '#2a8'], [0.68, '#e80']] as [number, string][]) {
      g.fillStyle = c;
      g.fillRect(n * x, n * 0.6, n * 0.16, n * 0.1);
    }
    g.fillStyle = '#333';
    g.fillRect(n * 0.46, n * 0.78, n * 0.08, n * 0.06);
  });
  stamp(px, img);
  px.runs(hex(0x5a4a3a), 0.4, 0.5, 313);
};

const cable: Painter = (px) => {
  px.fill(hex(0x151617), 0.45);
  px.each((u, v, i) => px.mix(i, [0.4, 0.38, 0.34], ss(0.65, 0.95, fbm(u, v, 4, 3, 321)) * 0.3));
};

const granite: Painter = (px) => {
  px.fill(hex(0x8f8d89), 0.6);
  px.each((u, v, i) => {
    const s = vn(u, v, 160, 331);
    if (s > 0.78) px.mul(i, 0.55);
    else if (s < 0.2) px.mul(i, 1.25);
    px.mul(i, 0.95 + 0.1 * vn(u, v, 40, 333));
  });
  px.age(0.8, 335);
};

const tile: Painter = (px) => {
  px.fill(hex(0xc8c2b6), 0.5);
  px.each((u, v, i) => {
    const tu = (u * 9) % 1, tv = (v * 18) % 1;
    if (tu < 0.06 || tv < 0.12) px.mix(i, [0.45, 0.43, 0.4], 0.8);
    else px.mul(i, 0.92 + 0.12 * lat(Math.floor(u * 9), Math.floor(v * 18), 9, 341));
  });
  px.age(1, 343);
  px.runs([0.3, 0.28, 0.24], 0.4, 0.5, 345);
};

// ---------------------------------------------------------------------------------------------
// Layers shared with the street, station and vehicle materials (objtex.ts). They are read as a
// pattern around their own mean colour, so the base colour painted here only sets how the
// details stand out from it (a white sticker on a charcoal post stays white).

/** Small seeded generator for the canvas drawings below. */
function lcg(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
/** Draw `f` once per wrap neighbour so a shape over the edge continues on the other side. */
function wrap(g: CanvasRenderingContext2D, n: number, f: () => void) {
  for (const dx of [-n, 0, n])
    for (const dy of [-n, 0, n]) {
      g.save();
      g.translate(dx, dy);
      f();
      g.restore();
    }
}

/** Seoul street-lamp post (charcoal paint): orange peel, sticker and tape residue where flyers
 * were scraped off, a few fresh stickers, chips through to the zinc, rust at the chips. */
const lamppost: Painter = (px) => {
  px.fill(hex(0x4b5056), 0.5);
  px.each((u, v, i) => px.mul(i, 0.93 + 0.1 * vn(u, v, 128, 471) + 0.05 * lat(Math.floor(u * 96), 0, 96, 472)));
  const r = lcg(4711);
  const img = canvasLayer(px.n, (g, n) => {
    // scraped-off flyers: pale paper fibre and glue, torn outlines
    for (let k = 0; k < 4; k++) {
      const x = r() * n, y = r() * n, w = n * (0.08 + r() * 0.14), h = n * (0.06 + r() * 0.16);
      const fill = `rgba(${Math.round(120 + r() * 30)},${Math.round(118 + r() * 28)},${Math.round(108 + r() * 25)},${(0.18 + r() * 0.22).toFixed(2)})`;
      const top: number[] = [], bot: number[] = [];
      for (let t = 0; t <= 8; t++) {
        top.push((r() - 0.5) * h * 0.2);
        bot.push(h * (0.5 + r() * 0.5));
      }
      wrap(g, n, () => {
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(x, y + top[0]);
        for (let t = 0; t <= 8; t++) g.lineTo(x + (w * t) / 8, y + top[t]);
        for (let t = 8; t >= 0; t--) g.lineTo(x + (w * t) / 8, y + bot[t]);
        g.closePath();
        g.fill();
      });
    }
    // tape bands wrapped round the post (cable ties, old banners)
    {
      const y = r() * n, h = n * 0.012;
      g.fillStyle = 'rgba(120,118,104,0.3)';
      g.fillRect(0, y, n, h);
    }
    // a few fresh stickers: small, square or round, with a word
    const words = ['열쇠', '대출', '퀵', '이사', '수리', '24시'];
    for (let k = 0; k < 3; k++) {
      const x = r() * n * 0.9, y = r() * n * 0.9, w = n * (0.035 + r() * 0.04);
      const bg = ['#f4f2ea', '#f2d64b', '#e9eef2', '#d9e9cf'][k % 4];
      wrap(g, n, () => {
        g.fillStyle = bg;
        if (k % 2) {
          g.beginPath();
          g.arc(x + w / 2, y + w / 2, w / 2, 0, Math.PI * 2);
          g.fill();
        } else g.fillRect(x, y, w * 1.6, w);
        g.fillStyle = ['#c0182a', '#1a1a1a', '#1f3f9a'][k % 3];
        g.font = `800 ${Math.max(6, w * 0.38)}px ${FONT}`;
        g.fillText(words[k % words.length], x + w * 0.12, y + w * 0.62, w * 1.4);
      });
    }
  });
  stamp(px, img, 0.75);
  px.spots(hex(0x8d9295), 0.79, 9, 475, 0.45); // chipped to the zinc
  px.spots(hex(0x6b3d1f), 0.84, 9, 476, 0.95); // rust where it has been bare longest
  px.runs(hex(0x5a3a26), 0.18, 0.35, 477);
  px.age(0.7, 478);
};

/** Cast iron (tree grates, covers): a raised stud grid, mill scale, rust bloom in the hollows,
 * the studs worn bright where people step. */
const castIron: Painter = (px) => {
  px.fill(hex(0x34312e), 0.75);
  px.each((u, v, i) => {
    px.mul(i, 0.85 + 0.3 * vn(u, v, 160, 481));
    // stud grid, every 1/12 m, offset rows
    const gu = u * 12 + (Math.floor(v * 12) % 2) * 0.5, gv = v * 12;
    const d = Math.hypot((gu % 1) - 0.5, (gv % 1) - 0.5);
    if (d < 0.2) {
      px.mix(i, [0.5, 0.49, 0.46], 0.55 * (1 - d / 0.2));
      px.r[i] = 0.35;
    } else if (d < 0.26) px.mul(i, 0.7);
    // rust in the hollows
    const rb = ss(0.5, 0.8, fbm(u, v, 5, 3, 483));
    px.mix(i, [0.42, 0.22, 0.11], rb * 0.6 * (d < 0.2 ? 0.3 : 1));
    if (rb > 0.5 && d >= 0.2) px.r[i] = 0.9;
  });
  px.age(1, 485);
};

/** Roller-shutter housing: ribbed galvanised sheet along the shopfront, dents, rust runs from the
 * seams, the rest of a peeled sticker. */
const shutBox: Painter = (px) => {
  px.fill(hex(0x8c9095), 0.45);
  px.each((u, v, i) => {
    const rib = (v * 16) % 1;
    px.mul(i, rib < 0.1 ? 0.72 : rib < 0.18 ? 1.12 : 0.96 + 0.04 * Math.sin(rib * Math.PI));
    px.mul(i, 0.95 + 0.08 * lat(Math.floor(v * 128), 0, 128, 491));
    if (u < 0.012) px.mul(i, 0.6); // lap seam every metre
    px.mul(i, 1 - 0.18 * ss(0.78, 0.95, fbm(u, v, 6, 2, 493))); // dents
  });
  // what is left of a peeled sticker (no lettering: the sheet repeats every metre and is seen
  // from either side, so words on it came out upside down and mirrored)
  const img = canvasLayer(px.n, (g, n) => {
    const x = n * 0.42, y = n * 0.35, w = n * 0.12, h = n * 0.07;
    g.fillStyle = '#cfc9b8';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + w * 0.7, y + h * 0.1);
    g.lineTo(x + w, y + h * 0.55);
    g.lineTo(x + w * 0.62, y + h * 0.7);
    g.lineTo(x + w * 0.4, y + h);
    g.lineTo(x + w * 0.05, y + h * 0.8);
    g.fill();
  });
  stamp(px, img, 0.6);
  px.runs(hex(0x6e4024), 0.22, 0.5, 497);
  px.spots(hex(0x6b3d1f), 0.83, 7, 498, 0.95);
  px.age(1, 499);
};

/** Condenser and air-handler casing: louvre slats with a shadow under each, panel seams every
 * half metre with screws, a rating plate, dust in the slats. */
const louvre: Painter = (px) => {
  px.fill(hex(0xc9c7bf), 0.5);
  px.each((u, v, i) => {
    const sl = (v * 25) % 1;
    px.mul(i, sl < 0.22 ? 0.55 : sl < 0.32 ? 1.1 : 1);
    if (sl < 0.22) px.mix(i, [0.25, 0.24, 0.22], 0.4 * ss(0.4, 0.8, fbm(u, v, 6, 2, 501)));
    const pu = (u * 2) % 1;
    if (pu < 0.01 || pu > 0.99) px.mul(i, 0.62);
    const sv = (v * 4) % 1;
    if ((pu < 0.03 || pu > 0.97) && Math.abs(sv - 0.5) < 0.012) px.mix(i, [0.3, 0.3, 0.3], 0.8);
  });
  px.rect(0.62, 0.08, 0.78, 0.15, hex(0xdcdad2), 0.4);
  px.rect(0.635, 0.095, 0.765, 0.105, hex(0x6a6a66));
  px.runs([0.32, 0.29, 0.25], 0.4, 0.5, 503);
  px.age(1, 505);
};

/** Woven polyethylene tarpaulin: coarse basket weave, creases, faded and dusty on top. */
const tarp: Painter = (px) => {
  px.fill(hex(0x2a56a8), 0.7);
  px.each((u, v, i) => {
    const over = (Math.floor(u * 128) + Math.floor(v * 128)) % 2 === 0;
    const fu = (u * 128) % 1, fv = (v * 128) % 1;
    px.mul(i, over ? 1.04 - 0.12 * Math.abs(fv - 0.5) : 0.94 - 0.12 * Math.abs(fu - 0.5));
    // creases: ridges of a low noise
    const ridge = 1 - Math.min(1, Math.abs(fbm(u, v, 3, 3, 511) - 0.5) * 18);
    px.mul(i, 1 + 0.25 * ridge);
    if (ridge > 0.6) px.r[i] = 0.5;
    px.mix(i, [0.62, 0.66, 0.72], ss(0.45, 0.85, fbm(u, v, 2, 2, 513)) * 0.35); // sun fade, dust
  });
  px.age(0.8, 515);
};

/** Solar module: blue-black cells about 16 cm with white gaps, two busbars and fine fingers per
 * cell, dust settled at the lower edge of each cell. */
const solar: Painter = (px) => {
  px.fill(hex(0x1c2a44), 0.12);
  px.each((u, v, i) => {
    const cu = (u * 6) % 1, cv = (v * 6) % 1;
    if (cu < 0.035 || cv < 0.035) {
      px.c.set(hex(0xd8dbe0), i * 3);
      px.r[i] = 0.4;
      return;
    }
    px.mul(i, 0.85 + 0.3 * vn(u, v, 90, 521)); // poly-crystal sheen
    if (Math.abs(cu - 0.36) < 0.012 || Math.abs(cu - 0.7) < 0.012) px.mix(i, [0.75, 0.76, 0.78], 0.85);
    if ((cv * 22) % 1 < 0.08) px.mix(i, [0.45, 0.48, 0.55], 0.35);
    px.mix(i, [0.5, 0.48, 0.44], ss(0.7, 1, 1 - cv) * 0.25 * vn(u, v, 12, 523));
  });
  px.age(0.4, 525);
};

/** Concrete paving: aggregate, the black chewing-gum spots of a busy pavement, stains, hairline
 * cracks. */
const pave: Painter = (px) => {
  px.fill(hex(0x9a9890), 0.85);
  px.each((u, v, i) => {
    px.mul(i, 0.9 + 0.14 * vn(u, v, 128, 531) + 0.08 * (fbm(u, v, 6, 3, 532) - 0.5));
    if (vn(u, v, 128, 533) > 0.85) px.mul(i, 0.8);
    if (Math.abs(vn(u, v, 7, 534) - 0.5) < 0.006) px.mul(i, 0.6);
    px.mix(i, [0.3, 0.29, 0.27], ss(0.66, 0.9, fbm(u, v, 3, 3, 535)) * 0.35);
  });
  const r = lcg(5371);
  const img = canvasLayer(px.n, (g, n) => {
    for (let k = 0; k < 40; k++) {
      const x = r() * n, y = r() * n, rad = n * (0.004 + r() * 0.009), e = 0.7 + r() * 0.4, rot = r() * 3;
      const c = Math.round(30 + r() * 40), a = (0.55 + r() * 0.35).toFixed(2);
      wrap(g, n, () => {
        g.fillStyle = `rgba(${c},${c},${c - 4},${a})`;
        g.beginPath();
        g.ellipse(x, y, rad, rad * e, rot, 0, Math.PI * 2);
        g.fill();
      });
    }
  });
  stamp(px, img, 0.6);
  px.age(0.8, 539);
};

/** Enamelled steel panel (station fascias and bands): panel joints with a dark gap, screw heads
 * near the joints, slight orange peel, scuffs. */
const enamel: Painter = (px) => {
  px.fill(hex(0xd9dad6), 0.22);
  px.each((u, v, i) => {
    px.mul(i, 0.97 + 0.05 * vn(u, v, 90, 541));
    if (u < 0.006 || u > 0.994) px.mix(i, [0.12, 0.12, 0.12], 0.8);
    const su = Math.min(u, 1 - u), sv = (v * 2) % 1;
    if (Math.abs(su - 0.025) < 0.006 && Math.abs(sv - 0.5) < 0.012) px.mix(i, [0.55, 0.56, 0.57], 0.9);
    const sc = ss(0.72, 0.9, fbm(u, v, 8, 3, 543));
    px.mul(i, 1 - 0.08 * sc);
    px.r[i] = 0.22 + 0.25 * sc;
  });
  px.age(0.35, 545);
};

/** Hairline stainless (handrails, gates, kiosks): fine streaks one way, a few long scratches,
 * fingerprints and smears. */
const hairline: Painter = (px) => {
  px.fill(hex(0xb9bcbd), 0.3);
  px.each((u, v, i) => {
    px.mul(i, 0.9 + 0.12 * lat(Math.floor(v * 256), 0, 256, 551) + 0.05 * vn(u, v, 16, 552));
    if (lat(Math.floor(v * 256), 0, 256, 553) > 0.985 && vn(u, v, 4, 554) > 0.5) px.mul(i, 1.15);
    const fp = ss(0.65, 0.85, fbm(u, v, 10, 3, 555));
    px.mix(i, [0.6, 0.6, 0.58], fp * 0.25);
    px.r[i] = 0.26 + 0.25 * fp;
  });
};

/** Moulded FRP seat: glossy, fine scratches, dull scuffed patches where people sit. */
const seat: Painter = (px) => {
  px.fill(hex(0x2f5fa8), 0.28);
  px.each((u, v, i) => {
    px.mul(i, 0.96 + 0.06 * vn(u, v, 60, 561));
    const sc = ss(0.6, 0.85, fbm(u, v, 4, 3, 563));
    px.mix(i, [0.5, 0.55, 0.62], sc * 0.18);
    px.r[i] = 0.28 + 0.35 * sc;
    if (Math.abs(vn(u, v * 3, 64, 565) - 0.5) < 0.005) px.mul(i, 1.2);
  });
  px.age(0.4, 567);
};

/** Tyre: tread blocks, grooves with grey road dust in them (no decal: works box- or
 * object-projected). */
const tread: Painter = (px) => {
  px.fill(hex(0x1f1f20), 0.85);
  px.each((u, v, i) => {
    const bu = (u * 20) % 1, bv = (v * 8) % 1;
    const groove = bu < 0.18 || (bv < 0.12 && (Math.floor(u * 20) + Math.floor(v * 8)) % 2 === 0);
    if (groove) {
      px.mul(i, 0.55);
      px.mix(i, [0.42, 0.4, 0.37], 0.25);
      px.r[i] = 0.95;
    }
    px.mul(i, 0.92 + 0.12 * vn(u, v, 128, 571));
    px.mix(i, [0.45, 0.43, 0.4], ss(0.6, 0.9, fbm(u, v, 4, 3, 573)) * 0.3);
  });
};

/** Clothing fabric: twill diagonals, fine weave noise, pilling and soft creases. */
const cloth: Painter = (px) => {
  px.fill(hex(0x8a8a88), 0.92);
  px.each((u, v, i) => {
    px.mul(i, ((Math.floor(u * 192) + Math.floor(v * 192)) % 3) === 0 ? 1.08 : 0.95);
    px.mul(i, 0.94 + 0.1 * vn(u, v, 128, 581));
    px.mul(i, 0.9 + 0.25 * (1 - Math.min(1, Math.abs(fbm(u, v, 3, 3, 583) - 0.5) * 6)));
    if (vn(u, v, 128, 585) > 0.9) px.mul(i, 1.15); // pills
  });
};

// ---- villa alleys (다세대·빌라) --------------------------------------------------------------

/** Villa names on the front plates (docs/brand-bible.md 3.12; append only: rows are numbers). */
export const VILLA_NAMES = ['해솔빌라', '다솜하우스', '꿈터빌', '초록지붕빌라', '아름채빌라', '소나무하우스', '동그라미빌라', '은빛마루빌'];
/** Rental banners on balcony fronts and blank walls (brand-bible 3.12: invented agents, 010-0000-). */
export const BANNERS: [string, string, string, string][] = [
  ['원룸 · 투룸 전월세', '즉시 입주 · 풀옵션', '사잇길공인중개사', '010-0000-2741'],
  ['신축 원룸 임대', '주차 가능 · 엘리베이터', '골목길부동산', '010-0000-5108'],
  ['투룸 전세', '역세권 · 반려동물 가능', '사잇길공인중개사', '010-0000-2741'],
  ['상가 · 사무실 임대', '1층 · 실평수 10평', '골목길부동산', '010-0000-5108'],
];

/** The entrance parts, one quadrant each (canvas y down): top left the intercom keypad of the
 * shared door (공동현관), top right the mailbox bank, bottom left the blue address plate, bottom
 * right the round motion-sensor lamp. */
const entryParts: Painter = (px) => {
  px.fill(hex(0x9a9c9e), 0.4);
  px.each((u, v, i) => {
    // brushed grain over the metal quadrants
    px.mul(i, 0.96 + 0.06 * vn(u * 0.05, v, 128, 611));
  });
  const img = canvasLayer(px.n, (g, n) => {
    const h = n / 2;
    // -- intercom keypad: dark faceplate, camera, screen, 4 x 3 keys, call key
    g.fillStyle = '#2b2e31';
    g.fillRect(0, 0, h, h);
    g.fillStyle = '#3a3e42';
    g.fillRect(h * 0.08, h * 0.05, h * 0.84, h * 0.9);
    g.fillStyle = '#0b0c0d';
    g.beginPath();
    g.arc(h * 0.5, h * 0.13, h * 0.045, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1d4f5c';
    g.fillRect(h * 0.2, h * 0.21, h * 0.6, h * 0.14);
    g.fillStyle = '#8fe3ef';
    g.font = `700 ${h * 0.08}px ${FONT}`;
    g.fillText('호수 입력', h * 0.27, h * 0.31);
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    for (let k = 0; k < 12; k++) {
      const cx = h * (0.24 + (k % 3) * 0.26), cy = h * (0.45 + Math.floor(k / 3) * 0.11);
      g.fillStyle = '#c9ccd0';
      g.fillRect(cx - h * 0.09, cy - h * 0.042, h * 0.18, h * 0.084);
      g.fillStyle = '#25282b';
      g.font = `700 ${h * 0.06}px ${FONT}`;
      g.fillText(keys[k], cx - h * 0.018, cy + h * 0.022);
    }
    g.fillStyle = '#2f7a3d';
    g.fillRect(h * 0.2, h * 0.88, h * 0.6, h * 0.06);
    // -- mailbox bank: 3 x 3 doors with a slot, a number label and a lock each
    g.fillStyle = '#7d8185';
    g.fillRect(h, 0, h, h);
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 3; c++) {
        const x = h + h * (0.04 + c * 0.32), y = h * (0.04 + r * 0.32);
        g.fillStyle = '#b9bdc0';
        g.fillRect(x, y, h * 0.28, h * 0.28);
        g.fillStyle = '#2a2c2e';
        g.fillRect(x + h * 0.04, y + h * 0.05, h * 0.2, h * 0.025);
        g.fillStyle = '#f2f0e8';
        g.fillRect(x + h * 0.05, y + h * 0.12, h * 0.12, h * 0.06);
        g.fillStyle = '#222';
        g.font = `700 ${h * 0.05}px ${FONT}`;
        g.fillText(`${r + 1}0${c + 1}`, x + h * 0.06, y + h * 0.168);
        g.fillStyle = '#5b5e61';
        g.beginPath();
        g.arc(x + h * 0.22, y + h * 0.15, h * 0.018, 0, Math.PI * 2);
        g.fill();
      }
    // -- address plate: blue with a white rim, the number and a made-up lane name (새터길)
    g.fillStyle = '#1f3f86';
    g.fillRect(h * 0.04, h * 1.08, h * 0.92, h * 0.84);
    g.strokeStyle = '#f1f1f1';
    g.lineWidth = h * 0.03;
    g.strokeRect(h * 0.08, h * 1.12, h * 0.84, h * 0.76);
    g.fillStyle = '#f5f5f2';
    g.font = `800 ${h * 0.4}px ${FONT}`;
    g.fillText('17', h * 0.28, h * 1.62);
    g.font = `700 ${h * 0.11}px ${FONT}`;
    g.fillText('새터길', h * 0.33, h * 1.8);
    // -- motion-sensor lamp: a round milky diffuser in a white bezel
    g.fillStyle = '#e7e6e1';
    g.fillRect(h, h, h, h);
    const gr = g.createRadialGradient(h * 1.5, h * 1.5, h * 0.05, h * 1.5, h * 1.5, h * 0.4);
    gr.addColorStop(0, '#fffdf4');
    gr.addColorStop(0.8, '#eceae0');
    gr.addColorStop(1, '#b8b6ae');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(h * 1.5, h * 1.5, h * 0.4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d9d7cf';
    g.beginPath();
    g.arc(h * 1.5, h * 1.92 - h * 0.08, h * 0.05, 0, Math.PI * 2);
    g.fill();
  });
  stamp(px, img, 0.5);
  px.age(0.5, 613);
};

/** Villa name plates: eight rows (VILLA_NAMES), polished dark granite with gilt letters or
 * brushed steel with black ones, alternately. */
const villaNames: Painter = (px) => {
  px.fill(hex(0x2a2826), 0.25);
  px.each((u, v, i) => {
    const row = Math.min(7, Math.floor((1 - v) * 8));
    if (row % 2) {
      px.c.set(hex(0xa9abad), i * 3);
      px.mul(i, 0.94 + 0.1 * vn(u * 0.04, v, 128, 621));
      px.r[i] = 0.35;
    } else {
      px.mul(i, 0.85 + 0.3 * fbm(u, v, 16, 3, 623)); // granite speckle
    }
  });
  const img = canvasLayer(px.n, (g, n) => {
    const rh = n / 8;
    for (let r = 0; r < 8; r++) {
      const y = r * rh;
      g.strokeStyle = r % 2 ? '#6d6f71' : '#8d7a4c';
      g.lineWidth = rh * 0.06;
      g.strokeRect(n * 0.02, y + rh * 0.08, n * 0.96, rh * 0.84);
      g.fillStyle = r % 2 ? '#1c1d1e' : '#d6b45a';
      g.font = `800 ${rh * 0.62}px ${FONT}`;
      const t = VILLA_NAMES[r];
      const w = Math.min(n * 0.88, g.measureText(t).width);
      g.fillText(t, (n - w) / 2, y + rh * 0.74, n * 0.88);
    }
  });
  stamp(px, img, 0.3);
  px.age(0.35, 627);
};

/** Vinyl rental banners: four rows (BANNERS), white sheet, the offer in red or blue, the agent
 * and the number in black, a coloured stripe along the bottom. */
const banners: Painter = (px) => {
  px.fill(hex(0xf1efe8), 0.55);
  px.each((u, v, i) => {
    px.mul(i, 0.97 + 0.04 * vn(u, v, 32, 631));
    // creases where it was folded
    const f = Math.abs(((u * 4) % 1) - 0.5);
    if (f < 0.01) px.mul(i, 0.9);
  });
  const img = canvasLayer(px.n, (g, n) => {
    const rh = n / 4;
    for (let r = 0; r < 4; r++) {
      const y = r * rh, [a, b, c, d] = BANNERS[r];
      const col = r % 2 ? '#1d4fa3' : '#c3221e';
      g.fillStyle = col;
      g.fillRect(0, y + rh * 0.86, n, rh * 0.1);
      g.font = `900 ${rh * 0.3}px ${FONT}`;
      g.fillText(a, n * 0.04, y + rh * 0.34, n * 0.92);
      g.fillStyle = '#26282a';
      g.font = `700 ${rh * 0.16}px ${FONT}`;
      g.fillText(b, n * 0.05, y + rh * 0.55, n * 0.9);
      g.font = `800 ${rh * 0.17}px ${FONT}`;
      g.fillText(`${c}  ${d}`, n * 0.05, y + rh * 0.78, n * 0.9);
      // grommets
      g.fillStyle = '#8a8c8e';
      for (const x of [0.015, 0.985]) {
        g.beginPath();
        g.arc(n * x, y + rh * 0.1, rh * 0.025, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  stamp(px, img, 0.5);
  px.age(0.4, 637);
};

// ---- façade relief parts (bay windows, balconies, base bands, fascias) ----------------------

/** Window glass with what hangs behind it, as seen from the alley (u 0..1 is 2.5 m of glazing,
 * v 0..1 sill to head): drapes in cream, white, grey or pale colours drawn to the sides or half
 * across, a roller blind down from the head here and there, the dark room between, a film of
 * dust and the reflection of the sky towards the top. The kit lights it from behind at night
 * (layer.ts: the curtains glow, the gaps less). */
const winGlass: Painter = (px) => {
  const cloth: [number, number, number][] = [hex(0xe6dfcf), hex(0xf0eee8), hex(0xb4aea4), hex(0xd6c6a3), hex(0xb3bfc8), hex(0xc9b2a2), hex(0x8b8781), hex(0xe0d8c6), hex(0xa7b39d)];
  px.each((u, v, i) => {
    // panes of about 0.8 m (u period 1 / 3); each pane its own state
    const pane = Math.floor(u * 3);
    const pu = u * 3 - pane;
    const h0 = lat(pane, 0, 3, 701), h1 = lat(pane, 1, 3, 703), h2 = lat(pane, 2, 3, 705);
    const col = cloth[Math.floor(h1 * cloth.length) % cloth.length];
    // the room: dark, the ceiling a little lighter, a shelf or a wardrobe low down
    const back = 0.055 + 0.03 * fbm(u, v, 4, 3, 707) + 0.05 * ss(0.7, 1, v);
    let c: [number, number, number] = [back * 1.12, back, back * 0.88];
    if (v < 0.3 && vn(u, 0.5, 10, 709) > 0.55) c = [0.12, 0.095, 0.075];
    // drapes drawn to the sides (h0 < 0.3), a net curtain across and drapes at the sides (< 0.55),
    // a blind half down (< 0.75), drawn shut
    const side = Math.min(pu, 1 - pu);
    const fold = 0.9 + 0.1 * Math.sin(pu * Math.PI * 2 * 3.5 + vn(u, v, 6, 711) * 1.5);
    const drapeW = h0 < 0.3 ? 0.14 + 0.08 * h2 : h0 < 0.55 ? 0.12 : h0 < 0.75 ? 0.1 : 0.5;
    if (side < drapeW) c = [col[0] * fold, col[1] * fold, col[2] * fold];
    else if (h0 >= 0.3 && h0 < 0.55) {
      const sh = 0.6 * (0.94 + 0.06 * Math.sin(pu * 40));
      c = [c[0] + (0.86 - c[0]) * sh, c[1] + (0.85 - c[1]) * sh, c[2] + (0.81 - c[2]) * sh];
    }
    if (h0 >= 0.55 && h0 < 0.75 && v > 0.45 + 0.25 * h2) {
      const s = 0.9 + 0.1 * (((1 - v) * 40) % 1 < 0.5 ? 1 : 0);
      c = [0.8 * s, 0.78 * s, 0.72 * s];
    }
    // the meeting stile of the sliding sashes
    if (Math.abs(pu - 0.5) < 0.008) c = [0.5, 0.5, 0.5];
    // behind glass: darker, the sky's sheen towards the top, dust
    const dust = ss(0.45, 0.9, fbm(u, v, 6, 3, 713));
    const k = 0.8;
    c = [c[0] * k, c[1] * k, c[2] * k];
    const sky = ss(0.35, 1, v) * 0.16;
    c = [c[0] + sky * 0.8, c[1] + sky * 0.88, c[2] + sky];
    c = [c[0] + (0.3 - c[0]) * dust * 0.15, c[1] + (0.3 - c[1]) * dust * 0.15, c[2] + (0.29 - c[2]) * dust * 0.15];
    px.c.set(c, i * 3);
    px.r[i] = 0.07 + 0.2 * dust;
  });
};

/** Stamped steel balcony infill (painted dark): a square grid of rings with a small cross in each,
 * held by flat bars; cut out between (A below 0.04). Box-projected, 1 m: rings every 0.25 m. */
const balcPanel: Painter = (px) => {
  px.fill(hex(0x3a3430), 0.5);
  px.age(0.6, 721);
  px.each((u, v, i) => {
    const gu = (u * 4) % 1, gv = (v * 4) % 1;
    const du = gu - 0.5, dv = gv - 0.5;
    const r = Math.hypot(du, dv);
    const ring = Math.abs(r - 0.36) < 0.045;
    const cross = (Math.abs(du) < 0.03 || Math.abs(dv) < 0.03) && r < 0.2;
    const bar = gu < 0.035 || gu > 0.965 || gv < 0.035 || gv > 0.965;
    const solid = ring || cross || bar;
    if (!solid) {
      px.c.set([0, 0, 0], i * 3);
      px.r[i] = 0;
    } else {
      px.mul(i, 0.9 + 0.2 * vn(u, v, 64, 723));
      px.r[i] = 0.45;
    }
  });
  px.spots(hex(0x6a3a1c), 0.82, 8, 725, 0.9);
};

/** Frosted glass balcony infill: milky panes with a dot frit band along the top and bottom and
 * the steel clamps that hold them; box-projected, 1 m (a pane 1 m wide). */
const frost: Painter = (px) => {
  px.each((u, v, i) => {
    // milky, a little blue-green at the edges where the glass is thick
    const e = Math.min(u, 1 - u);
    const c: [number, number, number] = [0.62, 0.66, 0.66];
    const edge = ss(0.04, 0, e);
    px.c.set([c[0] - 0.12 * edge, c[1] - 0.04 * edge, c[2] - 0.05 * edge], i * 3);
    px.mul(i, 0.94 + 0.08 * fbm(u, v, 3, 3, 731));
    px.r[i] = 0.32;
    // dot frit: dense near the top and bottom, fading
    const fr = Math.max(ss(0.78, 0.95, v), ss(0.22, 0.05, v));
    const du = ((u * 40) % 1) - 0.5, dv = ((v * 40) % 1) - 0.5;
    if (Math.hypot(du, dv) < 0.32 * fr) px.mix(i, [0.86, 0.87, 0.86], 0.9);
    // joint between panes and the clamps
    if (e < 0.008) px.mix(i, [0.12, 0.12, 0.12], 1);
    if (e < 0.05 && (Math.abs(v - 0.25) < 0.04 || Math.abs(v - 0.75) < 0.04)) {
      px.mix(i, hex(0xa8acae), 1);
      px.r[i] = 0.35;
    }
  });
  px.runs([0.4, 0.4, 0.38], 0.3, 0.25, 733);
};

/** Granite base slabs (화강석 판석): 0.5 x 0.333 m in running bond, each its own tone and grain,
 * thin dark joints, a darker splash band at the foot. Box-projected, 1 m. */
const baseSlab: Painter = (px) => {
  px.fill(hex(0x9a9792), 0.55);
  px.each((u, v, i) => {
    const row = Math.floor(v * 3);
    const off = row % 2 ? 0.25 : 0;
    const cu = (u + off) % 1;
    const col = Math.floor(cu * 2);
    const su = cu * 2 - col, sv = v * 3 - row;
    const tone = 0.86 + 0.24 * lat(col + row * 2, row, 6, 741);
    px.mul(i, tone);
    // speckle: black mica and white feldspar grains
    const s = vn(u, v, 192, 743);
    if (s > 0.8) px.mul(i, 0.5);
    else if (s < 0.16) px.mul(i, 1.22);
    px.mul(i, 0.95 + 0.1 * vn(u, v, 48, 745 + col));
    // joints
    if (su < 0.012 || su > 0.988 || sv < 0.018 || sv > 0.982) {
      px.mix(i, [0.24, 0.23, 0.22], 0.85);
      px.r[i] = 0.9;
    } else px.r[i] = 0.42 + 0.1 * vn(u, v, 24, 747);
  });
  px.age(0.6, 749);
  px.each((u, v, i) => px.mix(i, [0.28, 0.25, 0.21], ss(0.35, 0, v) * 0.35 * (0.6 + 0.4 * fbm(u, v, 8, 3, 751))));
};

/** Aluminium composite panels (the sign fascias of the shop blocks, bay cladding, portals):
 * 1 m x 0.5 m panels with 10 mm open joints, a faint orange peel, dirt streaks under the joints.
 * Box-projected, 1 m. */
function acm(base: number, s: number): Painter {
  return (px) => {
    px.fill(hex(base), 0.38);
    px.each((u, v, i) => {
      px.mul(i, 0.97 + 0.05 * vn(u, v, 128, s));
      const pu = u % 1, pv = (v * 2) % 1;
      const tone = 0.95 + 0.08 * lat(Math.floor(u), Math.floor(v * 2), 2, s + 1);
      px.mul(i, tone);
      if (pu < 0.01 || pu > 0.99 || pv < 0.02 || pv > 0.98) {
        px.mix(i, [0.06, 0.06, 0.065], 0.9);
        px.r[i] = 0.9;
      }
    });
    px.runs([0.3, 0.3, 0.29], 0.25, 0.12, s + 3);
    px.age(0.22, s + 5);
  };
}

/** Opal diffuser of the villa door lamps (round and square 센서등 in the alley photographs): milky
 * white polycarbonate, the faint grid of LED dots behind it, dust and a few dead insects settled
 * at the low edge. Nearly uniform: the lathed dome and the flat square lens map it differently. */
const lampLens: Painter = (px) => {
  px.fill([0.95, 0.95, 0.92], 0.2);
  px.each((u, v, i) => {
    px.mul(i, 0.96 + 0.05 * vn(u, v, 32, 801));
    const du = Math.abs(((u * 10) % 1) - 0.5), dv = Math.abs(((v * 10) % 1) - 0.5);
    px.mul(i, 1 + 0.05 * ss(0.3, 0, Math.hypot(du, dv)));
    px.mix(i, [0.6, 0.55, 0.45], ss(0.7, 0.9, fbm(u, v, 6, 3, 803)) * ss(0.35, 0, v) * 0.45);
    if (vn(u, v, 40, 805) > 0.87 && v < 0.3) px.mix(i, [0.14, 0.12, 0.1], 0.65);
  });
};

/** Lamp housing: white polycarbonate gone a little yellow, mould grain, grime runs (box-projected,
 * the fixture is 0.3 m so one patch of it shows). */
const lampHouse: Painter = (px) => {
  px.fill([0.86, 0.86, 0.83], 0.42);
  px.each((u, v, i) => {
    px.mul(i, 0.97 + 0.05 * vn(u, v, 96, 811));
    px.mix(i, [0.8, 0.75, 0.58], fbm(u, v, 3, 3, 813) * 0.28);
  });
  px.runs([0.42, 0.4, 0.35], 0.3, 0.22, 815);
  px.age(0.35, 817);
};

/**
 * Yongsan's newer used-clothing bins (후암동 alley photographs: a lavender-purple sheet-steel
 * cabinet with a hipped lid carrying a small solar panel, yellow-black hazard tape down the front
 * edges, an amber lower door on the side). Explicit uv: u 0..0.6 front (v 0 at the foot, 1 at the
 * eaves), 0.6..0.8 sides, 0.8..1 the roof. Generic text only.
 */
const binYongsan: Painter = (px) => {
  const body = hex(0x8c72c9), door = hex(0xd99a2b), roof = hex(0x7a62b4);
  px.each((u, v, i) => {
    let c = body;
    if (u >= 0.8) c = roof;
    else if (u >= 0.6 && v < 0.42 && u > 0.62 && u < 0.78) c = door;
    px.c.set(c, i * 3);
    px.r[i] = 0.42;
    if (u < 0.6) {
      // hazard tape down both front edges, 4.5 cm wide on a 0.86 m front
      const e = Math.min(u, 0.6 - u) / 0.6;
      if (e < 0.055) {
        const s = Math.floor((v * 1.3 + e * 0.9) * 14) % 2;
        px.c.set(s ? [0.95, 0.78, 0.12] : [0.08, 0.08, 0.08], i * 3);
        px.r[i] = 0.55;
      }
      // the drop door seam and the lower service door
      if (Math.abs(v - 0.58) < 0.004 || Math.abs(v - 0.9) < 0.004) px.mul(i, 0.6);
    }
    if (u >= 0.6 && u < 0.8 && (Math.abs(v - 0.42) < 0.006 || Math.abs(u - 0.62) < 0.003 || Math.abs(u - 0.78) < 0.003)) px.mul(i, 0.6);
  });
  px.age(0.6, 821);
  const img = canvasLayer(px.n, (g, n) => {
    const W = n * 0.6;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const text = (t: string, y: number, size: number, col: string, weight = 800) => {
      g.save();
      g.translate(W / 2, n * (1 - y));
      g.scale(1, 0.62);
      g.fillStyle = col;
      g.font = `${weight} ${size}px ${FONT}`;
      g.fillText(t, 0, 0, W * 0.8);
      g.restore();
    };
    // the hopper: a dark slot under a hood
    g.fillStyle = 'rgba(25,18,40,0.92)';
    g.fillRect(W * 0.2, n * (1 - 0.86), W * 0.6, n * 0.05);
    text('의류수거함', 0.76, n * 0.085, '#f6f3ff');
    text('헌옷 · 신발 · 가방', 0.69, n * 0.04, '#f6f3ff', 600);
    // round smart-bin badge and the fill-level window
    g.fillStyle = 'rgba(250,250,255,0.9)';
    g.beginPath();
    g.arc(W * 0.5, n * (1 - 0.48), n * 0.06, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#5b46a0';
    g.font = `700 ${n * 0.03}px ${FONT}`;
    g.fillText('IoT', W * 0.5, n * (1 - 0.48));
    // a lock on the lower door, the management plate
    g.fillStyle = 'rgba(30,30,30,0.85)';
    g.fillRect(W * 0.47, n * (1 - 0.35), W * 0.06, n * 0.035);
    g.fillStyle = 'rgba(240,240,236,0.9)';
    g.fillRect(W * 0.25, n * (1 - 0.2), W * 0.5, n * 0.06);
    g.fillStyle = 'rgba(40,40,40,0.75)';
    g.fillRect(W * 0.29, n * (1 - 0.18), W * 0.3, n * 0.008);
    g.fillRect(W * 0.29, n * (1 - 0.165), W * 0.38, n * 0.008);
    // the side: a sticker on the amber door
    g.fillStyle = 'rgba(250,248,240,0.9)';
    g.fillRect(n * 0.65, n * (1 - 0.3), n * 0.1, n * 0.08);
  });
  stamp(px, img, 0.5);
};

/** Delivery atlas (explicit uv): the top-box stickers of the brand-bible parodies, u 0..0.5 v
 * 0.5..1 '배달의겨레', u 0..0.5 v 0..0.5 '저기요' (rounded panels with the name and a line); u
 * 0.5..1 the side of the yellow plastic crate the Chinese restaurants' riders strap on the rack
 * (후암동 photograph): a lattice of rounded slots (cut out) in a solid frame. */
const deliveryLogo: Painter = (px) => {
  px.fill([0.16, 0.165, 0.17], 0.45);
  px.age(0.5, 831);
  px.each((u, v, i) => {
    if (u < 0.5) return;
    const cu = (u - 0.5) * 2;
    px.c.set([0.96, 0.74, 0.12], i * 3);
    px.r[i] = 0.5;
    px.mul(i, 0.95 + 0.08 * vn(u, v, 64, 833));
    if (cu < 0.06 || cu > 0.94 || v < 0.14 || v > 0.88) return;
    const fu = (((cu - 0.06) / 0.88) * 5) % 1, fv = (((v - 0.14) / 0.74) * 3) % 1;
    if (Math.abs(fu - 0.5) < 0.34 && Math.abs(fv - 0.5) < 0.3) px.r[i] = 0;
  });
  const img = canvasLayer(px.n, (g, n) => {
    const card = (y0: number, bg: string, ink: string, name: string, line: string, accent: string) => {
      const w = n * 0.5, h = n * 0.5;
      g.fillStyle = bg;
      g.beginPath();
      g.roundRect(w * 0.04, y0 + h * 0.08, w * 0.92, h * 0.84, n * 0.04);
      g.fill();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = ink;
      g.font = `900 ${n * 0.075}px ${FONT}`;
      g.fillText(name, w / 2, y0 + h * 0.4, w * 0.84);
      g.fillStyle = accent;
      g.fillRect(w * 0.2, y0 + h * 0.6, w * 0.6, h * 0.035);
      g.fillStyle = ink;
      g.font = `700 ${n * 0.04}px ${FONT}`;
      g.fillText(line, w / 2, y0 + h * 0.75, w * 0.8);
    };
    // (canvas y down: the top half is v 0.5..1)
    card(0, '#c8202a', '#ffffff', '배달의겨레', '우리 동네 배달', '#ffe45a');
    card(n * 0.5, '#1d5f73', '#f4f6f2', '저기요', '빠른 배달', '#f2c84b');
  });
  stamp(px, img, 0.4);
};

/** Woven polypropylene sack (재활용 마대): white tape weave, a faded green print band, fraying
 * creases, grime. Box-projected (1 m). */
const sack: Painter = (px) => {
  px.fill([0.88, 0.88, 0.85], 0.75);
  px.each((u, v, i) => {
    const over = (Math.floor(u * 160) + Math.floor(v * 160)) % 2 === 0;
    const fu = (u * 160) % 1, fv = (v * 160) % 1;
    px.mul(i, over ? 1.03 - 0.14 * Math.abs(fv - 0.5) : 0.93 - 0.14 * Math.abs(fu - 0.5));
    const ridge = 1 - Math.min(1, Math.abs(fbm(u, v, 3, 3, 841) - 0.5) * 16);
    px.mul(i, 0.94 + 0.16 * ridge);
    // the print band, washed out
    if (Math.abs(((v * 2) % 1) - 0.5) < 0.09) px.mix(i, [0.25, 0.52, 0.32], 0.55 * (0.6 + 0.4 * vn(u, v, 20, 843)));
  });
  px.age(0.9, 845);
};

const PAINTERS: Painter[] = [
  concrete, flyers, band, steel, paint, transformer, acFront, sash, glass, gas, meter, emeter, pvc, stainless, frp, render, door,
  // shop awnings in the alleys: maroon, green, grey canvas
  awning(0x6a2443, 0xe9e4da, 6, 351), awning(0x1f5a3a, 0xece8dc, 6, 361), awning(0x6b6e70, 0xdcd9d0, 4, 371), awning(0x5a2a3c, 0x5a2a3c, 0, 381),
  plastic, crate, foodbin,
  // used-clothing bins: Mapo's blue, Yongsan's navy with gilt, an old grey one with a green roof
  clothbin(0x3c7fc0, 0x5a5f63, 0x3a7bbb, '#f4f2ea', false, false, 391),
  clothbin(0x1d2748, 0x1a2038, 0x1f2a4d, '#c9ab5e', true, false, 395),
  clothbin(0x6b7074, 0x5d615e, 0x3f8f37, '#f0eee6', false, true, 399),
  rubber, cone, styro, soil, leaf, pot, mirror,
  cctvSign, hydrant, tbox, cable, granite, tile,
  bagFilm, cardboard, wood, fabric, topbox, quilt, insul,
  lamppost, castIron, shutBox, louvre, tarp, solar, pave, enamel, hairline, seat, tread, cloth,
  entryParts, villaNames, banners,
  winGlass, balcPanel, frost, baseSlab, acm(0xa7aaad, 761), acm(0x2e3033, 771),
  lampLens, lampHouse, binYongsan, deliveryLogo, sack,
];

/** Milliseconds each layer took to paint (the last bake). */
export const bakeMs: number[] = [];

/** Paint every layer into one array texture (`size` texels a side). */
export function bakeKitTexture(size: number): THREE.DataArrayTexture {
  const b = startKitTexture(size);
  b.step(Infinity);
  return b.tex;
}

/**
 * The array texture at once, every layer a plain grey; `step(ms)` paints layers for about that
 * long (one at least) and says whether all are done (then the texture is sent again whole).
 */
export function startKitTexture(size: number): { tex: THREE.DataArrayTexture; step(ms: number): boolean } {
  if (PAINTERS.length !== L.COUNT) throw new Error('kit texture layers out of step');
  const n = size;
  const data = new Uint8Array(n * n * 4 * L.COUNT);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = 132;
    data[i + 3] = 210;
  }
  const t = new THREE.DataArrayTexture(data, n, n, L.COUNT);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  let li = 0;
  return {
    tex: t,
    step(ms: number) {
      if (li >= PAINTERS.length) return true;
      const end = performance.now() + ms;
      // (the painters share per-size caches: set up for this bake, dropped when it is done)
      if (li === 0) {
        curN = n;
        fields = [];
        fbms = [];
      }
      do {
        const t0 = performance.now();
        const px = new Px(n);
        PAINTERS[li](px);
        bakeMs[li] = Math.round(performance.now() - t0);
        const o = li * n * n * 4;
        for (let i = 0; i < n * n; i++) {
          data[o + i * 4] = Math.max(0, Math.min(255, px.c[i * 3] * 255));
          data[o + i * 4 + 1] = Math.max(0, Math.min(255, px.c[i * 3 + 1] * 255));
          data[o + i * 4 + 2] = Math.max(0, Math.min(255, px.c[i * 3 + 2] * 255));
          data[o + i * 4 + 3] = Math.max(0, Math.min(255, px.r[i] * 255));
        }
        li++;
      } while (li < PAINTERS.length && performance.now() < end);
      if (li < PAINTERS.length) return false;
      fields = [];
      fbms = [];
      t.needsUpdate = true;
      return true;
    },
  };
}

let shared: ReturnType<typeof startKitTexture> | null = null;
/**
 * The one kit texture of the page, shared by the kit and by every material that samples its layers
 * (objtex.ts): 128 texels a side on the tiers without the kit ring, 256 with it. Painted a slice
 * at a time after the first frame (Kit.bake); until then every layer is the same flat grey, which
 * objtex reads as "no pattern".
 */
export function sharedKitTexture() {
  return (shared ??= startKitTexture(Q.kit <= 0 ? 128 : 256));
}
