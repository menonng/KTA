// What the sign layer needs of render/signhd.ts from the first frame on.
/** Side of the full-size signs' layers, and width of their table of slots by label. */
export const HD_SIZE = 2048, HD_WIDE = 256;
export interface NearSign { label: number; d: number }

/** The sign shader's part (render/signs.ts): vertex functions, and the fragment's sampler. */
export const HD_VERTEX = /* glsl */ `
uniform highp sampler2D tHdAt;
flat varying float vRel;
flat varying mat3 vRelT;
varying vec3 vRelV;
// a sign's slot over its place in the atlas: rect and layer (as -1 - layer), and how its letters are set
float kHd(float label, inout vec4 rect, inout vec4 info) {
  vec4 s = texelFetch(tHdAt, ivec2(int(mod(label, ${HD_WIDE}.0)), int(label / ${HD_WIDE}.0)), 0);
  if (s.z < 1.0) return 0.0;
  float w = floor(s.z / 4096.0), h = s.z - w * 4096.0;
  rect = vec4(s.x, s.y + h, s.x + w, s.y) / ${HD_SIZE}.0;
  float rel = floor(s.w / 16.0);
  info.x = rel * 16.0 - s.w;
  return rel;
}`;
/** In the vertex shader's main, after the instance's numbers are read. */
export const HD_VERTEX_MAIN = /* glsl */ `
vRel = kHd(floor(iN / LABEL.0), vRect, vInfo);
if (vRel > 0.5 && vRel < 1.5) {
  // (cut-out letters: room round the drawing for their sides)
  vec2 g = 1.0 + 0.3 / max(vInfo.yz, vec2(0.1));
  transformed.xy *= g;
  vSUv = (vSUv - 0.5) * g + 0.5;
}
if (vRel > 0.5) {
  mat4 rM = modelMatrix * instanceMatrix;
  vRelT = mat3(normalize(rM[0].xyz), normalize(rM[1].xyz), normalize(rM[2].xyz));
  vRelV = ((rM * vec4(transformed, 1.0)).xyz - ktaCam) * vRelT;
}`;

/** How far the letters stand out of what is behind them, in metres: cut out on the wall, on a panel. */
const DEEP = 0.11, LOW = 0.05;
/** Letters with thickness: the drawing's alpha says where they are (tools/signgen/paint.mjs
 * asRelief), the eye's ray is followed down between them until it meets a side or what lies behind. */
export const HD_FRAGMENT = /* glsl */ `
flat varying float vRel;
flat varying mat3 vRelT;
varying vec3 vRelV;
vec3 gRelN = vec3(0.0, 0.0, 1.0);
float gRelLit = 1.0, gRelSide = 0.0;
// 1 the letters' faces, 0.3 the rail they hang on, 0 nothing (or the panel)
float relH(float a) { return vRel < 1.5 ? smoothstep(0.55, 0.8, a) * 0.7 + smoothstep(0.2, 0.4, a) * 0.3 : smoothstep(0.6, 0.85, a); }
vec2 relUv(vec2 p, vec2 k) { return vec2(mix(vRect.x, vRect.z, clamp(p.x / k.x + 0.5, 0.0, 1.0)), mix(vRect.y, vRect.w, clamp(p.y / k.y + 0.5, 0.0, 1.0))); }
vec4 relTex(vec2 p, vec2 k, vec2 gx, vec2 gy) { return textureGrad(tHd, vec3(relUv(p, k), -vInfo.x - 1.0), gx, gy); }
// p: metres from the sign's middle; k: the drawing's size. The colour met, its alpha 0 for a miss.
vec4 kRelief(vec2 p, vec2 k, vec2 gx, vec2 gy, vec3 sun) {
  float T = vRel < 1.5 ? ${DEEP.toFixed(3)} : ${LOW.toFixed(3)};
  vec2 r = vRelV.xy / max(-vRelV.z, 0.12 * length(vRelV)) * T;
  vec4 c = relTex(p, k, gx, gy);
  float h = relH(c.a), t = 0.0, a = 0.0;
  if (h < 0.5) {
    int n = vRel < 1.5 ? 12 : 8;
    float st = 1.0 / float(n);
    for (int i = 1; i <= n; i++) {
      t = float(i) * st;
      h = relH(relTex(p + r * t, k, gx, gy).a);
      if (h >= 1.0 - t + 1e-3 || h > 0.5) break;
      a = t;
    }
    if (h > 0.5 || h >= 1.0 - t + 1e-3) {
      for (int i = 0; i < 4; i++) {
        float m = 0.5 * (a + t), q = relH(relTex(p + r * m, k, gx, gy).a);
        if (q >= 1.0 - m + 1e-3 || q > 0.5) t = m; else a = m;
      }
    } else if (vRel < 1.5) return vec4(0.0);
    p += r * t;
    c = relTex(p, k, gx, gy);
    h = relH(relTex(p + r * 0.02, k, gx, gy).a);
    if (h > 0.5) {
      // a side: it faces away from the letter, painted darker than the face
      float e = 0.012;
      vec2 g = vec2(relTex(p + vec2(e, 0.0), k, gx, gy).a - relTex(p - vec2(e, 0.0), k, gx, gy).a, relTex(p + vec2(0.0, e), k, gx, gy).a - relTex(p - vec2(0.0, e), k, gx, gy).a);
      g = normalize(g + 1e-5);
      gRelN = vec3(-g, 0.12);
      gRelSide = 1.0;
      c = vec4(relTex(p + g * 0.018, k, gx, gy).rgb * 0.42, 1.0);
    } else c.a = 0.5;
  }
  // the sun behind a letter
  if (sun.z > 0.06 && t > 0.02) {
    vec2 s = sun.xy / sun.z * T * t;
    float hid = 0.0;
    for (int i = 1; i <= 6; i++) {
      float j = (float(i) - 0.5) / 6.0;
      hid = max(hid, step(1.0 - t * (1.0 - j) + 0.02, relH(relTex(p + s * j, k, gx, gy).a)));
    }
    gRelLit = 1.0 - hid;
  }
  return c;
}`;
