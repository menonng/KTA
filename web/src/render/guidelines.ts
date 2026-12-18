import { rng } from './roadside';

/**
 * Atlas slots of the road-surface colour guide lines (노면색깔유도선, kta_core::guide; docs/
 * implementation-plan.md 2026-12-18 (71)), painted into the lane-mark atlas (render/lanemarks.ts)
 * when it is built after the first frames. Per colour five pieces, each drawn to the length the
 * core lays it at (kta_core::guide): plain band (any length), band with a white chevron (0.8 m),
 * start with a 45 deg point (0.6 m), end with a 45 deg notch (0.6 m), in-junction dash with both
 * (3.0 m). Slot frame (as the arrows): canvas x across the 0.48 m band, canvas y down the decal's
 * +z, the direction of travel (top = rear).
 *
 * Colours set here: no colorimetry is given in the rules (경찰청 편람 2023), so the pink is the one
 * measured on the city's drawings (234, 107, 148) taken down towards the worn paint in the street
 * photos (about 195, 152, 157 next to asphalt), the light green estimated the same way.
 */

export const GUIDE_FIRST_SLOT = 8;
export const GUIDE_SLOTS = 10;

const PINK = [222, 122, 150];
const GREEN = [158, 204, 146];
const WHITE = [236, 236, 230];

/** Piece lengths (m) the slots are drawn to, as kta_core::guide lays them. */
const CHEVRON_PIECE = 0.8;
const END_PIECE = 0.6;
const DASH = 3.0;
const BAND = 0.48;

type Pt = [number, number];

/** Paint one guide slot at canvas x `x0` (`tw` x `th` px). `piece`: 0 plain, 1 chevron, 2 start,
 *  3 end, 4 dash. */
function guideSlot(g: CanvasRenderingContext2D, x0: number, tw: number, th: number, piece: number, rgb: number[], seed: number) {
  const len = piece === 1 ? CHEVRON_PIECE : piece === 2 || piece === 3 ? END_PIECE : piece === 4 ? DASH : 1;
  // metres (across a in -0.24..0.24, along s from the rear) to canvas px
  const px = (a: number, s: number): Pt => [x0 + ((a + BAND / 2) / BAND) * tw, (s / len) * th];
  const h = BAND / 2;
  const shape: Pt[] =
    piece === 2
      ? [px(0, 0), px(h, h), px(h, len), px(-h, len), px(-h, h)]
      : piece === 3
        ? [px(-h, 0), px(h, 0), px(h, len), px(0, len - h), px(-h, len)]
        : piece === 4
          ? [px(0, 0), px(h, h), px(h, len), px(0, len - h), px(-h, len), px(-h, h)]
          : [px(-h, 0), px(h, 0), px(h, len), px(-h, len)];
  const r = rng(seed);
  g.save();
  g.beginPath();
  g.rect(x0, 0, tw, th);
  g.clip();
  const poly = (p: Pt[]) => {
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath();
  };
  poly(shape);
  g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  g.fill();
  g.save();
  poly(shape);
  g.clip();
  // mottled resin: small lighter (faded) and darker (grime) flecks
  for (let i = 0; i < 2600; i++) {
    const v = 0.84 + 0.2 * r();
    const fade = r() < 0.3 ? 0.18 * r() : 0;
    const c = rgb.map((k) => Math.round(Math.min(255, k * v * (1 - fade) + 200 * fade)));
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},0.75)`;
    g.fillRect(x0 + r() * tw, r() * th, 1 + r() * 3, 1 + r() * 3);
  }
  // tyre-darkened streaks along the band and a few faded patches
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `rgba(70,64,62,${0.04 + 0.07 * r()})`;
    g.fillRect(x0 + r() * tw, r() * th, 4 + r() * 22, 40 + r() * 200);
  }
  for (let i = 0; i < 5; i++) {
    g.fillStyle = `rgba(205,196,192,${0.06 + 0.08 * r()})`;
    g.beginPath();
    g.ellipse(x0 + r() * tw, r() * th, 8 + r() * 26, 20 + r() * 60, 0, 0, Math.PI * 2);
    g.fill();
  }
  if (piece === 1) {
    // white chevron pointing ahead: 45 deg to the edges, 90 deg inside, 0.40 m stroke, band wide
    const s0 = 0.08;
    poly([px(-h, s0), px(0, s0 + h), px(h, s0), px(h, s0 + 0.4), px(0, s0 + 0.4 + h), px(-h, s0 + 0.4)]);
    g.fillStyle = `rgb(${WHITE[0]},${WHITE[1]},${WHITE[2]})`;
    g.fill();
    for (let i = 0; i < 500; i++) {
      const v = 0.82 + 0.18 * r();
      g.fillStyle = `rgba(${Math.round(WHITE[0] * v)},${Math.round(WHITE[1] * v)},${Math.round(WHITE[2] * v)},0.7)`;
      g.fillRect(x0 + r() * tw, (s0 / len) * th + r() * ((0.64 / len) * th), 1 + r() * 3, 1 + r() * 3);
    }
  }
  g.restore();
  // worn film: chips out of the paint, more along the wheel paths at the band's edges
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 1400; i++) {
    const edge = r() < 0.5;
    const x = edge ? (r() < 0.5 ? r() * 0.18 : 1 - r() * 0.18) * tw : r() * tw;
    g.fillStyle = `rgba(0,0,0,${0.25 + 0.6 * r()})`;
    g.fillRect(x0 + x, r() * th, 1 + r() * 3, 1 + r() * 3);
  }
  g.restore();
}

/** Paint all guide slots (pink then light green) from slot GUIDE_FIRST_SLOT on. */
export function paintGuideSlots(g: CanvasRenderingContext2D, tw: number, th: number) {
  for (let k = 0; k < GUIDE_SLOTS; k++) {
    const green = k >= 5;
    guideSlot(g, (GUIDE_FIRST_SLOT + k) * tw, tw, th, k % 5, green ? GREEN : PINK, 40 + k);
  }
}
