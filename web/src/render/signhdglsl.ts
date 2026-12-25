// What the sign layer needs of render/signhd.ts from the first frame on.
/** Side of the full-size signs' layers, and width of their table of slots by label. */
export const HD_SIZE = 2048, HD_WIDE = 256;
export interface NearSign { label: number; d: number }

/** The sign shader's part (render/signs.ts): vertex functions, and the fragment's sampler. */
export const HD_VERTEX = /* glsl */ `
uniform highp sampler2D tHdAt;
// a sign's slot over its place in the atlas: rect and layer (as -1 - layer)
void kHd(float label, inout vec4 rect, inout vec4 info) {
  vec4 s = texelFetch(tHdAt, ivec2(int(mod(label, ${HD_WIDE}.0)), int(label / ${HD_WIDE}.0)), 0);
  if (s.z < 1.0) return;
  float w = floor(s.z / 4096.0), h = s.z - w * 4096.0;
  rect = vec4(s.x, s.y + h, s.x + w, s.y) / ${HD_SIZE}.0;
  info.x = -s.w;
}`;
