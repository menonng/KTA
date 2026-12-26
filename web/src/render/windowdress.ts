// What stands in a shop's window and what is stuck on its glass (façade shader, 높음·최상).
//
// Photographs of 어울마당로 and its side streets (looked at only; the inventory is in docs (121)) show no
// plain pane: two dozen lettered bands and forty posters over eighty metres, clothes and mannequins,
// jars and boxes close behind the glass. The room behind (render/world.ts kRoom) begins two metres
// in, so a front read as a lit, empty box. Two layers stand before it:
//   kShowcase: goods on a plinth 0.45 m behind the glass, by the shop's trade, with their own parallax;
//   kGlassArt: lettered bands, posters, price cards and the hours by the door, on the glass itself.
// Both are drawn from hashes of the shop (no texture, no geometry, the same on every GPU) and give
// way to the room's mean colour with it. px: metres a pixel covers. Edges are filtered over it.
// Turned off by `?nodress`.
import { Q } from '../settings';

export const DRESS_ON = Q.shader >= 2 && !(typeof location !== 'undefined' && new URLSearchParams(location.search).has('nodress'));

export const WINDOW_DRESS = /* glsl */ `
float wdBox(vec2 p, vec2 a, vec2 b, float px) {
  vec2 e = min(p - a, b - p) / max(px, 1e-4) + 0.5;
  return clamp(e.x, 0.0, 1.0) * clamp(e.y, 0.0, 1.0);
}
float wdDisc(vec2 p, vec2 c, vec2 r, float px) { return clamp((1.0 - length((p - c) / r)) * min(r.x, r.y) / max(px, 1e-4) + 0.5, 0.0, 1.0); }
// Muted print and paint colours of shop graphics (no pure primaries).
vec3 wdInk(float u) {
  return u < 0.16 ? vec3(0.55, 0.07, 0.06) : u < 0.3 ? vec3(0.05, 0.07, 0.16) : u < 0.42 ? vec3(0.62, 0.36, 0.05) : u < 0.54 ? vec3(0.04, 0.2, 0.13)
       : u < 0.66 ? vec3(0.05, 0.05, 0.05) : u < 0.78 ? vec3(0.72, 0.7, 0.64) : u < 0.89 ? vec3(0.48, 0.2, 0.24) : vec3(0.1, 0.27, 0.38);
}
// Rows of lettering as marks: words of 2 to 5 syllable blocks, each a few strokes. 1 on the ink.
float wdText(vec2 p, float h, float seed, float px) {
  if (px > h * 0.5) return 0.42 * step(0.0, p.x);
  float n = floor(p.x / (h * 0.95));
  vec2 c = vec2(p.x / (h * 0.95) - n, p.y / h);
  if (c.y < 0.0 || c.y > 1.0 || kH1(n * 1.7 + seed) < 0.2) return 0.0;
  float a = kH1(n * 3.1 + seed), b = kH1(n * 5.3 + seed), e = px / h;
  float s = wdBox(c, vec2(0.08, a < 0.5 ? 0.78 : 0.62), vec2(0.62, a < 0.5 ? 0.92 : 0.76), e);
  s = max(s, wdBox(c, vec2(0.1, 0.36), vec2(0.24, 0.86), e) * step(0.35, b));
  s = max(s, wdBox(c, vec2(0.74, b < 0.5 ? 0.3 : 0.05), vec2(0.87, 0.98), e));
  s = max(s, wdBox(c, vec2(0.08, 0.05), vec2(b < 0.5 ? 0.86 : 0.6, 0.19), e));
  return max(s, wdBox(c, vec2(0.3, 0.4), vec2(0.6, 0.54), e) * step(0.5, a));
}
// Goods behind the glass. p: metres along the shop and up from the glass's foot, already shifted to
// their plane; W: the shop's width; trade: kRoom's plan (0 retail, 1 cafe or restaurant, 2 clothes, 3 salon, 4 PC방).
vec4 kShowcase(vec2 p, float W, float seed, float trade, float px) {
  vec4 o = vec4(0.0);
  float bw = trade > 1.5 && trade < 2.5 ? 0.95 : 1.15, i = floor(p.x / bw), h = kH1(i * 7.7 + seed * 1.3);
  if (p.x < 0.05 || p.x > W - 0.05 || trade > 3.5) return o;
  float x = p.x - (i + 0.5) * bw;
  float base = trade < 0.5 ? 0.42 : trade < 1.5 ? 0.62 : trade < 2.5 ? 0.12 : 0.3;
  base *= 0.8 + 0.4 * kH1(seed * 3.9);
  if (kH1(i * 2.3 + seed) < 0.18) return o; // a gap to see in by
  vec3 wood = kH1(seed * 2.1) < 0.5 ? vec3(0.42, 0.28, 0.17) : vec3(0.62, 0.61, 0.58);
  o = mix(o, vec4(wood * 0.7, 1.0), wdBox(p, vec2(p.x - 1.0, 0.0), vec2(p.x + 1.0, base - 0.03), px));
  o = mix(o, vec4(wood * 1.25, 1.0), wdBox(p, vec2(p.x - 1.0, base - 0.03), vec2(p.x + 1.0, base), px));
  float y = p.y - base;
  if (trade > 1.5 && trade < 2.5) {
    // Clothes: a dressed figure, or a short rail of hangers.
    vec3 top = kCloth(kH1(h * 13.0 + 0.3)), low = kCloth(kH1(h * 29.0));
    if (h < 0.55) {
      vec2 q = vec2(x, y);
      float s = wdDisc(q, vec2(0.0, 1.5), vec2(0.085, 0.115), px);
      o = mix(o, vec4(vec3(0.7, 0.66, 0.6), 1.0), max(s, wdBox(q, vec2(-0.035, 1.3), vec2(0.035, 1.44), px)));
      float w = mix(0.17, 0.215, smoothstep(0.8, 1.25, y)) + (kH1(h * 5.0) < 0.5 ? 0.07 * smoothstep(1.0, 0.45, y) : 0.0);
      float lo = kH1(h * 5.0) < 0.5 ? 0.45 : 0.78;
      o = mix(o, vec4(low * (0.75 + 0.25 * step(0.0, x)), 1.0), wdBox(q, vec2(-0.15, 0.02), vec2(0.15, lo + 0.05), px) * step(0.018, abs(x)));
      o = mix(o, vec4(top * (0.8 + 0.3 * smoothstep(0.2, -0.15, x)), 1.0), wdBox(q, vec2(-w, lo), vec2(w, 1.33), px));
      o = mix(o, vec4(top * 0.7, 1.0), wdBox(q, vec2(-0.27, 0.72), vec2(-0.21, 1.28), px) + wdBox(q, vec2(0.21, 0.72), vec2(0.27, 1.28), px));
    } else {
      float k = floor(x / 0.085), u = kH1(k * 3.3 + h * 17.0);
      o = mix(o, vec4(vec3(0.3), 1.0), wdBox(vec2(x, y), vec2(-0.45, 1.36), vec2(0.45, 1.385), px));
      o = mix(o, vec4(kCloth(u) * (0.65 + 0.5 * fract(x / 0.085)), 1.0), wdBox(vec2(x, y), vec2(-0.42, 0.45 + 0.35 * u), vec2(0.42, 1.34), px));
    }
  } else if (trade > 0.5 && trade < 1.5) {
    // Food: dishes and jars on the sill, a plant, lamps on their cords.
    float k = floor(p.x / 0.21), u = kH1(k * 4.7 + seed), xx = p.x - (k + 0.5) * 0.21;
    vec3 jar = u < 0.3 ? vec3(0.45, 0.12, 0.06) : u < 0.55 ? vec3(0.66, 0.5, 0.24) : u < 0.8 ? vec3(0.75, 0.74, 0.7) : vec3(0.16, 0.24, 0.12);
    if (u > 0.22) o = mix(o, vec4(jar, 1.0), wdBox(vec2(xx, y), vec2(-0.075, 0.0), vec2(0.075, 0.09 + 0.2 * kH1(u * 31.0)), px));
    if (h < 0.4) {
      float leaf = wdDisc(vec2(x, y), vec2(0.0, 0.52), vec2(0.27, 0.34), px) * step(0.36, kN(vec2(x, y) * 22.0 + h * 50.0));
      o = mix(o, vec4(mix(vec3(0.05, 0.13, 0.04), vec3(0.17, 0.29, 0.1), kN(vec2(x, y) * 31.0)), 1.0), leaf);
      o = mix(o, vec4(0.5, 0.3, 0.2, 1.0), wdBox(vec2(x, y), vec2(-0.1, 0.0), vec2(0.1, 0.22), px));
    }
    o = mix(o, vec4(vec3(0.06), 1.0), wdBox(vec2(x, p.y), vec2(-0.006, 1.95), vec2(0.006, 3.0), px));
    o = mix(o, vec4(vec3(2.4, 1.9, 1.2), 1.0), wdDisc(vec2(x, p.y), vec2(0.0, 1.9), vec2(0.12, 0.085), px));
  } else {
    // Goods: boxes and bottles in two tiers, some tall; a salon's window has bottles and a big picture.
    for (int t = 0; t < 2; t++) {
      float y0 = float(t) * 0.42, cw = t == 0 ? 0.24 : 0.17;
      float k = floor(p.x / cw), u = kH1(k * 2.9 + seed * 1.7 + float(t) * 11.0), xx = p.x - (k + 0.5) * cw;
      if (t == 1) o = mix(o, vec4(vec3(0.5, 0.49, 0.46), 1.0), wdBox(vec2(xx, y), vec2(-0.5, y0 - 0.025), vec2(0.5, y0), px) * step(trade, 0.5));
      if (u < 0.14 || (t == 1 && trade > 0.5)) continue;
      float hh = 0.1 + 0.24 * kH1(u * 23.0), ww = cw * (0.3 + 0.17 * kH1(u * 41.0));
      vec3 c = wdInk(kH1(u * 7.0)) * 1.5 + 0.03;
      float b = wdBox(vec2(xx, y - y0), vec2(-ww, 0.0), vec2(ww, hh), px);
      o = mix(o, vec4(c * (xx > ww * 0.6 ? 0.7 : 1.0), 1.0), b);
      o = mix(o, vec4(0.8, 0.78, 0.72, 1.0), b * wdBox(vec2(xx, y - y0), vec2(-ww * 0.7, hh * 0.35), vec2(ww * 0.7, hh * 0.65), px));
    }
  }
  return o;
}
// Bills on a blank ground-floor wall: patches of posters pasted edge to edge, some torn off, as on the side
// walls round Hongdae. p: metres along the wall and up it. Returns the paper and how much it covers.
vec4 kBills(vec2 p, float seed, float px) {
  vec4 o = vec4(0.0);
  float i = floor(p.x / 3.4), u = kH1(i * 3.7 + seed * 0.73);
  if (u > 0.4) return o;
  float x = p.x - i * 3.4 - 0.25, wide = 0.9 + 2.0 * kH1(u * 29.0);
  if (x < 0.0 || x > wide || p.y < 0.8 || p.y > 2.15) return o;
  vec2 sz = u < 0.2 ? vec2(0.445, 0.62) : vec2(0.31, 0.44);
  vec2 k = floor(vec2(x, p.y - 0.85) / sz);
  float h = kH2(k + i * 1.9 + seed);
  if (h < 0.22 || (k.x + 1.0) * sz.x > wide) return o;
  vec2 q = vec2(x, p.y - 0.85) - (k + 0.5) * sz;
  q += (vec2(kH1(h * 71.0), kH1(h * 43.0)) - 0.5) * 0.03;
  // (one event's poster runs along a row, two or three times over)
  float same = kH1(floor(k.x / 3.0) * 7.1 + k.y * 3.3 + i + seed);
  vec2 e = sz * 0.485, g = q / e;
  float on = wdBox(q, -e, e, px);
  vec3 bg = same < 0.3 ? vec3(0.62, 0.61, 0.57) : wdInk(kH1(same * 19.0)) * 1.1 + 0.02;
  o = vec4(bg, on);
  o.rgb = mix(o.rgb, wdInk(kH1(same * 37.0)) * 1.5 + 0.04, wdBox(g, vec2(-0.85, -0.35), vec2(0.85, 0.8), px / e.x) * (0.6 + 0.5 * kN(q * 16.0 + same * 60.0)));
  o.rgb = mix(o.rgb, dot(bg, vec3(0.33)) > 0.3 ? vec3(0.05) : vec3(0.6), wdText(q - vec2(-e.x * 0.8, -e.y * 0.72), sz.y * 0.12, same * 9.0, px) * step(q.x, e.x * 0.8));
  // weather: faded, and a corner gone here and there
  o.rgb = mix(o.rgb, vec3(0.45, 0.44, 0.41), 0.25 * kH1(h * 13.0));
  if (h > 0.8) o.a *= step(kN(q * 9.0 + h * 90.0), 0.62);
  return o;
}
// On the glass. p as above but on the glass; H: its height. Returns the print and how much it covers.
vec4 kGlassArt(vec2 p, float W, float H, float seed, float trade, float px) {
  vec4 o = vec4(0.0);
  float h0 = kH1(seed * 4.3), h1 = kH1(seed * 6.7), h2 = kH1(seed * 8.1);
  vec3 ink = wdInk(h1), pale = vec3(0.78, 0.77, 0.73);
  // A lettered band: frosted film, a painted strip, or the letters alone.
  if (h0 < 0.62) {
    float y0 = h0 < 0.3 ? 0.85 : H - 0.62, bh = 0.2 + 0.16 * h2;
    float on = wdBox(p, vec2(0.03, y0), vec2(W - 0.03, y0 + bh), px);
    if (h0 < 0.2) o = mix(o, vec4(pale * 0.75, 0.75), on);
    else if (h0 < 0.42) o = mix(o, vec4(ink, 0.96), on);
    float word = 2.2 + 1.8 * h2, k = floor(p.x / word), tx = p.x - k * word - 0.25;
    if (tx < word * 0.66) {
      float t = wdText(vec2(tx, p.y - y0 - bh * 0.24), bh * 0.52, seed + k * 3.0, px);
      o = mix(o, vec4(h0 < 0.2 ? ink : pale, 1.0), t * step(0.0, tx) * on);
    }
  }
  // Posters and price cards, a few to a pane, not quite straight nor level.
  float pw = 0.62, i = floor(p.x / pw), u = kH1(i * 5.9 + seed * 2.3);
  float share = trade < 0.5 ? 0.5 : trade < 1.5 ? 0.42 : trade < 2.5 ? 0.22 : trade < 3.5 ? 0.45 : 0.75;
  if (u < share && p.x > 0.05 && p.x < W - 0.05) {
    float a = kH1(u * 91.0), b = kH1(u * 53.0);
    vec2 sz = a < 0.45 ? vec2(0.42, 0.594) : a < 0.8 ? vec2(0.297, 0.42) : vec2(0.5, 0.9);
    vec2 q = p - vec2((i + 0.5) * pw + (b - 0.5) * 0.12, 0.75 + (0.5 + 0.35 * b) * (H - 1.5 - sz.y) + 0.0);
    q.x += q.y * (b - 0.5) * 0.03;
    vec2 e = sz * 0.5;
    float on = wdBox(q, -e, e, px);
    vec3 bg = a < 0.3 ? pale : wdInk(kH1(u * 17.0)) * 1.2 + 0.02;
    o = mix(o, vec4(bg, 1.0), on);
    vec2 g = q / e; // -1 .. 1
    // a picture, a headline, lines of small print, sometimes a big price
    vec3 pic = wdInk(kH1(u * 37.0)) * 1.6 + 0.05;
    o.rgb = mix(o.rgb, pic * (0.7 + 0.6 * kN(q * 14.0 + u * 80.0)), on * wdBox(g, vec2(-0.86, b < 0.5 ? -0.2 : -0.55), vec2(0.86, b < 0.5 ? 0.86 : 0.4), px / e.x));
    vec3 letter = dot(bg, vec3(0.33)) > 0.35 ? vec3(0.05) : pale;
    o.rgb = mix(o.rgb, letter, on * wdText(q - vec2(-e.x * 0.8, b < 0.5 ? -e.y * 0.55 : e.y * 0.55), sz.y * 0.13, u * 7.0, px) * step(q.x, e.x * 0.8));
    float line = step(0.5, fract(g.y * 9.0)) * step(g.y, -0.68) * step(-0.9, g.y) * step(abs(g.x), 0.8);
    o.rgb = mix(o.rgb, letter, on * line * 0.6);
  }
  // The hours and the card marks by one end, at the height of the eye.
  vec2 d = p - vec2(h2 < 0.5 ? 0.42 : W - 0.42, 1.12);
  float card = wdBox(d, vec2(-0.11, -0.15), vec2(0.11, 0.15), px);
  o = mix(o, vec4(pale, 0.95), card);
  o.rgb = mix(o.rgb, vec3(0.08), card * step(0.45, fract(d.y * 22.0)) * step(abs(d.x), 0.08));
  return o;
}
`;
