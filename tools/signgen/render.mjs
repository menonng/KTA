// Browser side of the sign generator: lays out and paints every sign with
// canvas 2D (real fonts), packs them into 2048² atlas pages and returns the
// raw RGBA pages.
//
// (the painter itself: paint.mjs)

import { makeDesign, setRegion, DENSITY, EMOJI } from './design.mjs';
import { PAINT, encodeSign, fontStr, lettersOf, paintH, sizeOf, withFallbacks } from './paint.mjs';

const S = 2048;
const PAD = 4;

function blit(page, img, W, H, px, py) {
  // Copy with PAD-pixel edge extension (clamp) to limit mip bleeding.
  for (let y = -PAD; y < H + PAD; y++) {
    const sy = Math.min(H - 1, Math.max(0, y));
    for (let x = -PAD; x < W + PAD; x++) {
      const sx = Math.min(W - 1, Math.max(0, x));
      const si = (sy * W + sx) * 4;
      const di = ((py + y) * S + px + x) * 4;
      page[di] = img[si];
      page[di + 1] = img[si + 1];
      page[di + 2] = img[si + 2];
      page[di + 3] = img[si + 3];
    }
  }
}

function pack(items, maxPages) {
  // Grouped by area (items[i].g, in order of first appearance) so that an area's artwork sits on
  // its own run of pages and can be loaded with it; tallest first within a group.
  const order = items.map((_, i) => i).sort((a, b) => (items[a].g ?? 0) - (items[b].g ?? 0) || items[b].H - items[a].H || items[b].W - items[a].W);
  const pos = new Array(items.length);
  let page = 0, x = PAD, y = PAD, shelf = 0, gcur = null;
  const groups = [];
  for (const i of order) {
    const it = items[i];
    if (it.W + 2 * PAD > S || it.H + 2 * PAD > S) throw new Error('sign too large: ' + i);
    // A new group starts on a fresh page.
    if (gcur !== null && it.g !== gcur && (x > PAD || y > PAD)) { page++; x = PAD; y = PAD; shelf = 0; }
    if (it.g !== gcur) { gcur = it.g; groups[it.g ?? 0] = [page, page]; }
    if (x + it.W + PAD > S) { x = PAD; y += shelf + 2 * PAD; shelf = 0; }
    if (y + it.H + PAD > S) { page++; x = PAD; y = PAD; shelf = 0; }
    if (page >= maxPages) return null;
    pos[i] = { page, x, y };
    groups[it.g ?? 0][1] = page;
    x += it.W + 2 * PAD;
    shelf = Math.max(shelf, it.H);
  }
  return { pos, pages: page + 1, groups };
}

async function toB64(u8) {
  return await new Promise((res) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result.slice(fr.result.indexOf(',') + 1));
    fr.readAsDataURL(new Blob([u8]));
  });
}


async function loadFonts(designs) {
  // Load every font subset the designs need.
  const need = lettersOf(designs);
  await Promise.all([...need].map(([spec, text]) => {
    const uniq = [...new Set([...text])].join('');
    return spec === 'EMOJI' ? document.fonts.load(`40px "${EMOJI}"`, uniq) : document.fonts.load(fontStr(spec, 40), uniq);
  }));
  await document.fonts.ready;

}

/** Atlas page group of an area: the three old areas share one, each 구 beyond them has its own. */
const GROUPS = { yeouido: 1, yeongdeungpo: 1, mullae: 1, singil: 1, daerim: 1, yongsan: 2, itaewon: 2, huam: 2, ichon: 2, susaek: 3, eungam: 3, nokbeon: 3, yeonsinnae: 3, jingwan: 3 };
const group = (r) => GROUPS[r] ?? 0;

window.signgen = async (reqs, maxPages, region) => {
  setRegion(region);
  // The one world: each request names the area it stands in (r), and is named after that area.
  const designs = reqs.map((r, i) => {
    if (r.r) setRegion(r.r);
    return withFallbacks(makeDesign(r, i));
  });
  await loadFonts(designs);

  // Size, then shrink density until everything fits into maxPages.
  let scale = 1, sizes, packed;
  for (let tries = 0; tries < 20; tries++) {
    designs.forEach((d) => (d._scale = scale));
    sizes = designs.map(sizeOf);
    sizes.forEach((z, i) => (z.g = group(reqs[i].r)));
    packed = pack(sizes, maxPages);
    if (packed) break;
    scale *= 0.94;
  }
  const pages = Array.from({ length: packed.pages }, () => new Uint8ClampedArray(S * S * 4));
  const cv = document.createElement('canvas');
  const gv = document.createElement('canvas');
  const meta = [];
  designs.forEach((d, i) => {
    const { W, H, D } = sizes[i];
    cv.width = gv.width = W;
    cv.height = gv.height = H;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const g = gv.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, W, H);
    g.fillStyle = d.glow === 'face' ? '#ffffff' : '#000000';
    g.fillRect(0, 0, W, H);
    try {
      (PAINT[d.style] || paintH)(d, ctx, g, W, H);
    } catch (e) {
      throw new Error(`sign ${i} (${d.kind}/${d.style} ${d.text}): ${e.message}\n${JSON.stringify(d).slice(0, 600)}`);
    }
    const img = encodeSign(ctx, g, W, H);
    const p = packed.pos[i];
    blit(pages[p.page], img, W, H, p.x, p.y);
    meta.push({
      t: d.text || '',
      // Business category of the request (opening hours, closed shutters at night).
      c: reqs[i].c || '',
      st: d.style,
      l: p.page,
      // u0, v_bottom, u1, v_top (v = 0 is the first image row).
      r: [p.x / S, (p.y + H) / S, (p.x + W) / S, p.y / S].map((v) => +v.toFixed(6)),
      // Artwork width in metres; negative = horizontal tile period (awnings).
      iw: +((d.style === 'awning' || d.tile ? -1 : 1) * (W / D)).toFixed(3),
      px: [W, H],
      off: d.off || 0,
      box: d.box || null,
      g: d.glow,
    });
  });
  // Pages are fetched one at a time (signPage): a whole world's atlas is too large for one reply.
  window.signPage = (i) => toB64(new Uint8Array(pages[i].buffer));
  return { meta, pages: pages.length, scale, size: S, groups: packed.groups };
};

// Preview: paint designs onto a contact sheet over a wall colour so cut-out
// styles read as they do on a building (tools/signgen/preview.mjs).
window.signSheet = async (reqs, cols = 3, px = 90, region) => {
  setRegion(region);
  const designs = reqs.map((r) => withFallbacks(makeDesign(r, r.i ?? 0)));
  await loadFonts(designs);
  const tiles = designs.map((d) => {
    d._scale = px / DENSITY[d.kind];
    const { W, H } = sizeOf(d);
    const cv = document.createElement('canvas');
    const gv = document.createElement('canvas');
    cv.width = gv.width = W;
    cv.height = gv.height = H;
    const ctx = cv.getContext('2d');
    const g = gv.getContext('2d');
    g.fillStyle = d.glow === 'face' ? '#ffffff' : '#000000';
    g.fillRect(0, 0, W, H);
    (PAINT[d.style] || paintH)(d, ctx, g, W, H);
    return { cv, W, H, d };
  });
  const cellW = Math.max(...tiles.map((t) => t.W)) + 24;
  const rows = Math.ceil(tiles.length / cols);
  const rowH = [];
  for (let r = 0; r < rows; r++) rowH.push(Math.max(...tiles.slice(r * cols, r * cols + cols).map((t) => t.H)) + 40);
  const out = document.createElement('canvas');
  out.width = cellW * cols;
  out.height = rowH.reduce((a, b) => a + b, 0);
  const o = out.getContext('2d');
  o.fillStyle = '#6E6A64';
  o.fillRect(0, 0, out.width, out.height);
  let y = 0;
  tiles.forEach((t, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    if (c === 0 && r > 0) y += rowH[r - 1];
    o.drawImage(t.cv, c * cellW + 12, y + 8);
    o.fillStyle = '#F0F0F0';
    o.font = '12px sans-serif';
    o.fillText(`${t.d.kind}/${t.d.style}  ${t.d.text || ''}`.slice(0, 60), c * cellW + 12, y + t.H + 26);
  });
  return out.toDataURL('image/png');
};
window.signgenReady = true;
