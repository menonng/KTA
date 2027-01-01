// WebGL2 on Mesa's software GL (an OpenGL ES 3.2 context through GLX), for Node.
import koffi from 'koffi';
import fs from 'node:fs';
const X = koffi.load('libX11.so.6'), G = koffi.load('libGL.so.1');
const XOpenDisplay = X.func('void *XOpenDisplay(const char *)');
const XDefaultScreen = X.func('int XDefaultScreen(void *)');
const chooseFB = G.func('void *glXChooseFBConfig(void *, int, const int *, _Out_ int *)');
const getProc = G.func('void *glXGetProcAddressARB(const char *)');
const pbuf = G.func('ulong glXCreatePbuffer(void *, void *, const int *)');
const makeCur = G.func('int glXMakeContextCurrent(void *, ulong, ulong, void *)');
const dpy = XOpenDisplay(process.env.DISPLAY ?? ':99');
if (!dpy) throw new Error('no X display');
const n = [0];
const cfgs = chooseFB(dpy, XDefaultScreen(dpy), new Int32Array([0x8010, 4 /*PBUFFER*/, 0x8011, 1, 8, 8, 9, 8, 10, 8, 11, 8, 12, 24, 13, 8, 0]), n);
if (!n[0]) throw new Error('no fbconfig');
const cfg = koffi.decode(cfgs, 'void *');
const mk = koffi.proto('void *mkctx(void *, void *, void *, int, const int *)');
const ctx = koffi.call(getProc('glXCreateContextAttribsARB'), mk, dpy, cfg, null, 1, new Int32Array([0x2091, 3, 0x2092, 2, 0x9126, 4, 0]));
if (!ctx) throw new Error('no ES context');
const [W, H] = (process.env.SIZE ?? '1280x720').split('x').map(Number);
const pb = pbuf(dpy, cfg, new Int32Array([0x8041, W, 0x8040, H, 0]));
if (!makeCur(dpy, pb, pb, ctx)) throw new Error('make current');

const T = { i: 'int', u: 'uint', f: 'float', p: 'void *', s: 'intptr_t', v: 'void', S: 'const char *' };
let pid = 0;
/** sig: return type then arguments, by the letters above. */
const fn = (name, sig) => {
  const ptr = getProc(name);
  if (!ptr) return () => { throw new Error('GL has no ' + name); };
  const pr = koffi.proto(`${T[sig[0]]} P${pid++}(${[...sig.slice(1)].map((c) => T[c]).join(', ')})`);
  return koffi.decode(ptr, pr);
};
const DTS = fs.readFileSync(process.env.DTS ?? new URL('../../web/node_modules/typescript/lib/lib.dom.d.ts', import.meta.url), 'utf8');
export const K = {};
for (const m of DTS.matchAll(/readonly ([A-Z][A-Z0-9_]+): (0x[0-9A-Fa-f]+|\d+);/g)) K[m[1]] ??= Number(m[2]);

const F = {};
for (const [k, s] of Object.entries({
  ActiveTexture: 'vu', AttachShader: 'vuu', BindBuffer: 'vuu', BindFramebuffer: 'vuu', BindRenderbuffer: 'vuu', BindTexture: 'vuu', BindVertexArray: 'vu', BindBufferBase: 'vuuu', BindSampler: 'vuu',
  BlendColor: 'vffff', BlendEquation: 'vu', BlendEquationSeparate: 'vuu', BlendFunc: 'vuu', BlendFuncSeparate: 'vuuuu', BlitFramebuffer: 'viiiiiiiiuu',
  BufferData: 'vuspu', BufferSubData: 'vussp', CheckFramebufferStatus: 'uu', Clear: 'vu', ClearColor: 'vffff', ClearDepthf: 'vf', ClearStencil: 'vi', ColorMask: 'viiii', CompileShader: 'vu',
  CompressedTexImage2D: 'vuiuiiiip', CompressedTexImage3D: 'vuiuiiiiip', CompressedTexSubImage2D: 'vuiiiiiuip', CompressedTexSubImage3D: 'vuiiiiiiiuip',
  CopyTexSubImage2D: 'vuiiiiiii', CreateProgram: 'u', CreateShader: 'uu', CullFace: 'vu', DeleteBuffers: 'vip', DeleteFramebuffers: 'vip', DeleteProgram: 'vu', DeleteRenderbuffers: 'vip', DeleteShader: 'vu', DeleteTextures: 'vip', DeleteVertexArrays: 'vip',
  DepthFunc: 'vu', DepthMask: 'vi', DepthRangef: 'vff', DetachShader: 'vuu', Disable: 'vu', DisableVertexAttribArray: 'vu', DrawArrays: 'vuii', DrawArraysInstanced: 'vuiii', DrawBuffers: 'vip', DrawElements: 'vuius', DrawElementsInstanced: 'vuiusi', DrawRangeElements: 'vuuuius',
  Enable: 'vu', EnableVertexAttribArray: 'vu', Finish: 'v', Flush: 'v', FramebufferRenderbuffer: 'vuuuu', FramebufferTexture2D: 'vuuuui', FramebufferTextureLayer: 'vuuuii', FrontFace: 'vu', GenBuffers: 'vip', GenFramebuffers: 'vip', GenRenderbuffers: 'vip', GenTextures: 'vip', GenVertexArrays: 'vip', GenerateMipmap: 'vu',
  GetError: 'u', GetIntegerv: 'vup', GetFloatv: 'vup', GetProgramiv: 'vuup', GetProgramInfoLog: 'vuipp', GetShaderiv: 'vuup', GetShaderInfoLog: 'vuipp', GetString: 'Su', GetStringi: 'Suu', GetActiveUniform: 'vuuipppp', GetActiveAttrib: 'vuuipppp', GetUniformLocation: 'iuS', GetAttribLocation: 'iuS', GetShaderPrecisionFormat: 'vuupp',
  BindAttribLocation: 'vuuS', InvalidateFramebuffer: 'vuip', LineWidth: 'vf', LinkProgram: 'vu', PixelStorei: 'vui', PolygonOffset: 'vff', ReadBuffer: 'vu', ReadPixels: 'viiiiuup', RenderbufferStorage: 'vuuii', RenderbufferStorageMultisample: 'vuiuii', Scissor: 'viiii', ShaderSource: 'vuipp', StencilFunc: 'vuiu', StencilMask: 'vu', StencilOp: 'vuuu', StencilFuncSeparate: 'vuuiu', StencilOpSeparate: 'vuuuu', StencilMaskSeparate: 'vuu',
  TexImage2D: 'vuiiiiiuup', TexImage3D: 'vuiiiiiiuup', TexParameterf: 'vuuf', TexParameteri: 'vuui', TexStorage2D: 'vuiuii', TexStorage3D: 'vuiuiii', TexSubImage2D: 'vuiiiiiuup', TexSubImage3D: 'vuiiiiiiiuup',
  UseProgram: 'vu', VertexAttribDivisor: 'vuu', VertexAttribIPointer: 'vuiuis', VertexAttribPointer: 'vuiuiis', Viewport: 'viiii', VertexAttrib4f: 'vuffff', VertexAttrib1f: 'vuf', VertexAttrib2f: 'vuff', VertexAttrib3f: 'vufff',
  Uniform1f: 'vif', Uniform2f: 'viff', Uniform3f: 'vifff', Uniform4f: 'viffff', Uniform1i: 'vii', Uniform2i: 'viii', Uniform3i: 'viiii', Uniform4i: 'viiiii', Uniform1ui: 'viu', Uniform2ui: 'viuu', Uniform3ui: 'viuuu', Uniform4ui: 'viuuuu',
  Uniform1fv: 'viip', Uniform2fv: 'viip', Uniform3fv: 'viip', Uniform4fv: 'viip', Uniform1iv: 'viip', Uniform2iv: 'viip', Uniform3iv: 'viip', Uniform4iv: 'viip', Uniform1uiv: 'viip', Uniform2uiv: 'viip', Uniform3uiv: 'viip', Uniform4uiv: 'viip',
  UniformMatrix2fv: 'viiip', UniformMatrix3fv: 'viiip', UniformMatrix4fv: 'viiip', GetUniformBlockIndex: 'uuS', GenQueries: 'vip', BeginQuery: 'vuu', EndQuery: 'vu', GetQueryObjectuiv: 'vuup', UniformBlockBinding: 'vuuu',
})) F[k] = fn('gl' + k, s);

const f32 = (a) => (a instanceof Float32Array ? a : new Float32Array(a));
const i32 = (a) => (a instanceof Int32Array ? a : new Int32Array(a));
const u32 = (a) => (a instanceof Uint32Array ? a : new Uint32Array(a));
const id = (o) => (o ? o.id : 0);
const gen = (f) => () => { const a = new Uint32Array(1); f(1, a); return { id: a[0] }; };
const del = (f) => (o) => { if (o?.id) f(1, new Uint32Array([o.id])); };
// (env LAG: programs that say they are done only so many ms after they were asked for, as a driver's do)
const LAG = +(process.env.LAG ?? 0);
const EXT = {
  ...(LAG ? { KHR_parallel_shader_compile: { COMPLETION_STATUS_KHR: 0x91b1 } } : {}),
  EXT_color_buffer_float: {}, EXT_color_buffer_half_float: {}, OES_texture_float_linear: {}, EXT_float_blend: {},
  EXT_texture_filter_anisotropic: { TEXTURE_MAX_ANISOTROPY_EXT: 0x84fe, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84ff },
  WEBGL_compressed_texture_s3tc: { COMPRESSED_RGB_S3TC_DXT1_EXT: 0x83f0, COMPRESSED_RGBA_S3TC_DXT1_EXT: 0x83f1, COMPRESSED_RGBA_S3TC_DXT3_EXT: 0x83f2, COMPRESSED_RGBA_S3TC_DXT5_EXT: 0x83f3 },
  WEBGL_compressed_texture_s3tc_srgb: { COMPRESSED_SRGB_S3TC_DXT1_EXT: 0x8c4c, COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT: 0x8c4d, COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT: 0x8c4e, COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT: 0x8c4f },
  EXT_texture_compression_bptc: { COMPRESSED_RGBA_BPTC_UNORM_EXT: 0x8e8c, COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT: 0x8e8d, COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT: 0x8e8e, COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT: 0x8e8f },
};
const isSrc = (o) => o && typeof o === 'object' && !ArrayBuffer.isView(o);
let flipY = false, premul = false;
/** Pixels (RGBA8) of a canvas or picture, flipped and premultiplied as unpack state asks. */
function pixels(src) {
  let c = src.__napi ?? src, w = src.width, h = src.height, d;
  if (src.data && ArrayBuffer.isView(src.data)) d = new Uint8Array(src.data.buffer, src.data.byteOffset, src.data.byteLength).slice();
  else {
    if (!c.getContext) { const k = globalThis.__mkcanvas(w, h); k.getContext('2d').drawImage(c, 0, 0); c = k; }
    d = new Uint8Array(c.getContext('2d').getImageData(0, 0, w, h).data.buffer).slice();
  }
  if (premul) for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; d[i] *= a; d[i + 1] *= a; d[i + 2] *= a; }
  if (flipY) d = flip(d, w, h, 4);
  return { d, w, h };
}
function flip(d, w, h, bpp) { const r = w * bpp, o = new Uint8Array(d.length); for (let y = 0; y < h; y++) o.set(d.subarray((h - 1 - y) * r, (h - y) * r), y * r); return o; }
/** RGBA8 in the format and type asked for. */
function fit(d, format, type) {
  if (type === K.UNSIGNED_BYTE || !type) {
    const n = format === K.RED || format === K.LUMINANCE || format === K.ALPHA ? 1 : format === K.RG ? 2 : format === K.RGB ? 3 : 4;
    if (n === 4) return d;
    const o = new Uint8Array((d.length / 4) * n);
    for (let i = 0, j = 0; i < d.length; i += 4) for (let k = 0; k < n; k++) o[j++] = d[i + k];
    return o;
  }
  throw new Error('fit type ' + type);
}
function subview(a, off) { return off ? a.subarray(off) : a; }
const str = (f, o, len) => { const b = Buffer.alloc(len + 1), n = new Int32Array(1); f(o.id, len + 1, n, b); return b.toString('utf8', 0, n[0]); };
const U = (name, conv, comps) => (loc, a, off = 0, len = 0) => { if (loc == null) return; const v = subview(conv(a), off); F[name](loc.l, (len || v.length) / comps | 0, v); };
const UM = (name, comps) => (loc, tr, a) => { if (loc == null) return; const v = f32(a); F[name](loc.l, v.length / comps, tr ? 1 : 0, v); };
export const stats = { draws: 0, tris: 0, skip: false };
// While skipping, what is drawn once and kept is still drawn: sky light, prefiltered maps, painted
// textures (small square-ish targets or a quad). Passes of the picture (its own shape) and shadow maps are not.
const vp = [0, 0, W, H];
const far = (n) => { const a = vp[2] / vp[3]; return Math.abs(a / (W / H) - 1) < 0.04 || (n > 6 && vp[2] * vp[3] > 1 << 20) || vp[2] * vp[3] > 1 << 22; };
export function context(canvas) {
  const g = {
    ...K, canvas, drawingBufferWidth: W, drawingBufferHeight: H, drawingBufferColorSpace: 'srgb', unpackColorSpace: 'srgb',
    getContextAttributes: () => ({ alpha: true, antialias: false, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: true }),
    isContextLost: () => false, getSupportedExtensions: () => Object.keys(EXT), getExtension: (n) => EXT[n] ?? null, makeXRCompatible: async () => {},
    createBuffer: gen(F.GenBuffers), createFramebuffer: gen(F.GenFramebuffers), createRenderbuffer: gen(F.GenRenderbuffers), createTexture: gen(F.GenTextures), createVertexArray: gen(F.GenVertexArrays), createQuery: gen(F.GenQueries),
    beginQuery: (t, q) => F.BeginQuery(t, id(q)), endQuery: (t) => F.EndQuery(t), getQueryParameter: (q, n) => { const a = new Uint32Array(1); F.GetQueryObjectuiv(id(q), n, a); return a[0]; },
    deleteBuffer: del(F.DeleteBuffers), deleteFramebuffer: del(F.DeleteFramebuffers), deleteRenderbuffer: del(F.DeleteRenderbuffers), deleteTexture: del(F.DeleteTextures), deleteVertexArray: del(F.DeleteVertexArrays),
    bindBuffer: (t, o) => F.BindBuffer(t, id(o)), bindFramebuffer: (t, o) => F.BindFramebuffer(t, id(o)), bindRenderbuffer: (t, o) => F.BindRenderbuffer(t, id(o)), bindTexture: (t, o) => F.BindTexture(t, id(o)), bindVertexArray: (o) => { g.vao = o ?? null; F.BindVertexArray(id(o)); }, bindBufferBase: (t, i, o) => F.BindBufferBase(t, i, id(o)), bindSampler: (u, o) => F.BindSampler(u, id(o)),
    createProgram: () => ({ id: F.CreateProgram() }), createShader: (t) => ({ id: F.CreateShader(t), t }), deleteProgram: (o) => o && F.DeleteProgram(o.id), deleteShader: (o) => o && F.DeleteShader(o.id),
    attachShader: (p, s) => { F.AttachShader(p.id, s.id); (p.sh ??= []).push(s); }, detachShader: (p, s) => F.DetachShader(p.id, s.id), linkProgram: (p) => { p.due = performance.now() + LAG; F.LinkProgram(p.id); }, useProgram: (p) => F.UseProgram(id(p)), bindAttribLocation: (p, i, n) => F.BindAttribLocation(p.id, i, n),
    shaderSource: (s, src) => { s.src = src; const b = Buffer.from(src + '\0'); const pp = koffi.alloc('void *', 1); koffi.encode(pp, 'void *', b); s.keep = b; F.ShaderSource(s.id, 1, pp, null); }, compileShader: (s) => F.CompileShader(s.id),
    getShaderSource: (s) => s.src,
    getShaderParameter: (s, p) => { const a = new Int32Array(1); F.GetShaderiv(s.id, p, a); return p === K.COMPILE_STATUS ? !!a[0] : a[0]; },
    getProgramParameter: (s, p) => { if (p === 0x91b1) return performance.now() > s.due; const a = new Int32Array(1); F.GetProgramiv(s.id, p, a); return p === K.LINK_STATUS || p === K.VALIDATE_STATUS ? !!a[0] : a[0]; },
    getShaderInfoLog: (s) => str(F.GetShaderInfoLog, s, 20000), getProgramInfoLog: (s) => str(F.GetProgramInfoLog, s, 20000),
    getActiveUniform: (p, i) => active(F.GetActiveUniform, p, i), getActiveAttrib: (p, i) => active(F.GetActiveAttrib, p, i),
    getUniformLocation: (p, n) => { const l = F.GetUniformLocation(p.id, n); return l < 0 ? null : { l }; }, getAttribLocation: (p, n) => F.GetAttribLocation(p.id, n),
    getUniformBlockIndex: (p, n) => F.GetUniformBlockIndex(p.id, n), uniformBlockBinding: (p, a, b) => F.UniformBlockBinding(p.id, a, b),
    getShaderPrecisionFormat: () => ({ rangeMin: 127, rangeMax: 127, precision: 23 }),
    getParameter: (p) => {
      if (p === 0x85b5) return g.vao ?? null; // (the bound vertex array)
      if (p === K.VERSION) return 'WebGL 2.0 (OpenGL ES 3.2)'; if (p === K.SHADING_LANGUAGE_VERSION) return 'WebGL GLSL ES 3.00';
      if (p === K.VENDOR || p === K.RENDERER || p === 0x9245 || p === 0x9246) return String(F.GetString(K.RENDERER));
      if (p === K.SCISSOR_BOX || p === K.VIEWPORT) { const a = new Int32Array(4); F.GetIntegerv(p, a); return a; }
      if (p === 0x84ff || p === K.ALIASED_LINE_WIDTH_RANGE) { const a = new Float32Array(2); F.GetFloatv(p, a); return p === 0x84ff ? a[0] : a; }
      if (p === K.MAX_TEXTURE_IMAGE_UNITS) return 16;
      if (p === K.MAX_COMBINED_TEXTURE_IMAGE_UNITS) return 32;
      if (p === K.UNPACK_FLIP_Y_WEBGL) return flipY; if (p === K.UNPACK_PREMULTIPLY_ALPHA_WEBGL) return premul;
      const a = new Int32Array(4); F.GetIntegerv(p, a); return a[0];
    },
    getError: () => F.GetError(),
    pixelStorei: (p, v) => { if (p === K.UNPACK_FLIP_Y_WEBGL) flipY = !!v; else if (p === K.UNPACK_PREMULTIPLY_ALPHA_WEBGL) premul = !!v; else if (p === K.UNPACK_COLORSPACE_CONVERSION_WEBGL) return; else F.PixelStorei(p, +v); },
    bufferData: (t, d, u, off = 0, len = 0) => { if (d == null) return; if (typeof d === 'number') F.BufferData(t, d, null, u); else { const v = d instanceof ArrayBuffer ? new Uint8Array(d) : len || off ? d.subarray(off, len ? off + len : undefined) : d; F.BufferData(t, v.byteLength, v, u); } },
    bufferSubData: (t, o, d, off = 0, len = 0) => { const v = d instanceof ArrayBuffer ? new Uint8Array(d) : len || off ? d.subarray(off, len ? off + len : undefined) : d; F.BufferSubData(t, o, v.byteLength, v); },
    texImage2D: (...a) => {
      if (a.length === 6) { const p = pixels(a[5]); F.TexImage2D(a[0], a[1], a[2], p.w, p.h, 0, a[3], a[4], fit(p.d, a[3], a[4])); return; }
      const [t, l, i, w, h, b, f, y, d, off = 0] = a;
      if (isSrc(d)) { const p = pixels(d); F.TexImage2D(t, l, i, w, h, b, f, y, fit(p.d, f, y)); return; }
      F.TexImage2D(t, l, i, w, h, b, f, y, d ? data(subview(d, off), w, h) : null);
    },
    texSubImage2D: (...a) => {
      if (a.length === 7) { const p = pixels(a[6]); F.TexSubImage2D(a[0], a[1], a[2], a[3], p.w, p.h, a[4], a[5], fit(p.d, a[4], a[5])); return; }
      const [t, l, x, y, w, h, f, ty, d, off = 0] = a;
      if (isSrc(d)) { const p = pixels(d); F.TexSubImage2D(t, l, x, y, w, h, f, ty, fit(p.d, f, ty)); return; }
      F.TexSubImage2D(t, l, x, y, w, h, f, ty, d ? data(subview(d, off), w, h) : null);
    },
    texImage3D: (t, l, i, w, h, d, b, f, y, p, off = 0) => F.TexImage3D(t, l, i, w, h, d, b, f, y, p ? (isSrc(p) ? fit(pixels(p).d, f, y) : subview(p, off)) : null),
    texSubImage3D: (t, l, x, y, z, w, h, d, f, ty, p, off = 0) => F.TexSubImage3D(t, l, x, y, z, w, h, d, f, ty, p ? (isSrc(p) ? fit(pixels(p).d, f, ty) : subview(p, off)) : null),
    texStorage2D: (...a) => F.TexStorage2D(...a), texStorage3D: (...a) => F.TexStorage3D(...a),
    compressedTexImage2D: (t, l, i, w, h, b, d) => F.CompressedTexImage2D(t, l, i, w, h, b, d.byteLength, d), compressedTexImage3D: (t, l, i, w, h, d, b, p) => F.CompressedTexImage3D(t, l, i, w, h, d, b, p.byteLength, p),
    compressedTexSubImage2D: (t, l, x, y, w, h, f, d) => F.CompressedTexSubImage2D(t, l, x, y, w, h, f, d.byteLength, d),
    compressedTexSubImage3D: (t, l, x, y, z, w, h, d, f, p, off = 0, len = 0) => { const v = off || len ? p.subarray(off, len ? off + len : undefined) : p; F.CompressedTexSubImage3D(t, l, x, y, z, w, h, d, f, v.byteLength, v); },
    generateMipmap: (t) => F.GenerateMipmap(t), texParameteri: (...a) => F.TexParameteri(...a), texParameterf: (...a) => F.TexParameterf(...a), activeTexture: (u) => F.ActiveTexture(u), copyTexSubImage2D: (...a) => F.CopyTexSubImage2D(...a),
    framebufferTexture2D: (t, a, tt, o, l) => F.FramebufferTexture2D(t, a, tt, id(o), l), framebufferTextureLayer: (t, a, o, l, z) => F.FramebufferTextureLayer(t, a, id(o), l, z), framebufferRenderbuffer: (t, a, r, o) => F.FramebufferRenderbuffer(t, a, r, id(o)),
    checkFramebufferStatus: (t) => F.CheckFramebufferStatus(t), drawBuffers: (a) => F.DrawBuffers(a.length, u32(a)), readBuffer: (b) => F.ReadBuffer(b), blitFramebuffer: (...a) => F.BlitFramebuffer(...a), invalidateFramebuffer: () => {},
    renderbufferStorage: (...a) => F.RenderbufferStorage(...a), renderbufferStorageMultisample: (...a) => F.RenderbufferStorageMultisample(...a),
    readPixels: (x, y, w, h, f, t, d, off = 0) => { if (typeof d === 'number') throw new Error('readPixels to buffer'); F.ReadPixels(x, y, w, h, f, t, subview(d, off)); },
    vertexAttribPointer: (i, s, t, n, st, o) => F.VertexAttribPointer(i, s, t, n ? 1 : 0, st, o), vertexAttribIPointer: (...a) => F.VertexAttribIPointer(...a), vertexAttribDivisor: (...a) => F.VertexAttribDivisor(...a), enableVertexAttribArray: (i) => F.EnableVertexAttribArray(i), disableVertexAttribArray: (i) => F.DisableVertexAttribArray(i),
    vertexAttrib1fv: (i, v) => F.VertexAttrib1f(i, v[0]), vertexAttrib2fv: (i, v) => F.VertexAttrib2f(i, v[0], v[1]), vertexAttrib3fv: (i, v) => F.VertexAttrib3f(i, v[0], v[1], v[2]), vertexAttrib4fv: (i, v) => F.VertexAttrib4f(i, v[0], v[1], v[2], v[3]),
    drawArrays: (m, a, c) => { stats.draws++; if (stats.skip && far(c)) return; F.DrawArrays(m, a, c); }, drawArraysInstanced: (m, a, c, k) => { stats.draws++; if (stats.skip && far(c * k)) return; F.DrawArraysInstanced(m, a, c, k); }, drawElements: (m, c, t, o) => { stats.draws++; if (stats.skip && far(c)) return; F.DrawElements(m, c, t, o); }, drawElementsInstanced: (m, c, t, o, k) => { stats.draws++; if (stats.skip && far(c * k)) return; F.DrawElementsInstanced(m, c, t, o, k); },
    fenceSync: () => ({}), clientWaitSync: () => K.ALREADY_SIGNALED, deleteSync: () => {}, getSyncParameter: () => K.SIGNALED,
    uniform1f: (l, a) => l && F.Uniform1f(l.l, a), uniform2f: (l, ...a) => l && F.Uniform2f(l.l, ...a), uniform3f: (l, ...a) => l && F.Uniform3f(l.l, ...a), uniform4f: (l, ...a) => l && F.Uniform4f(l.l, ...a),
    uniform1i: (l, a) => l && F.Uniform1i(l.l, +a), uniform2i: (l, ...a) => l && F.Uniform2i(l.l, ...a), uniform3i: (l, ...a) => l && F.Uniform3i(l.l, ...a), uniform4i: (l, ...a) => l && F.Uniform4i(l.l, ...a), uniform1ui: (l, a) => l && F.Uniform1ui(l.l, a),
    uniform1fv: U('Uniform1fv', f32, 1), uniform2fv: U('Uniform2fv', f32, 2), uniform3fv: U('Uniform3fv', f32, 3), uniform4fv: U('Uniform4fv', f32, 4), uniform1iv: U('Uniform1iv', i32, 1), uniform2iv: U('Uniform2iv', i32, 2), uniform3iv: U('Uniform3iv', i32, 3), uniform4iv: U('Uniform4iv', i32, 4), uniform1uiv: U('Uniform1uiv', u32, 1), uniform2uiv: U('Uniform2uiv', u32, 2), uniform3uiv: U('Uniform3uiv', u32, 3), uniform4uiv: U('Uniform4uiv', u32, 4),
    uniformMatrix2fv: UM('UniformMatrix2fv', 4), uniformMatrix3fv: UM('UniformMatrix3fv', 9), uniformMatrix4fv: UM('UniformMatrix4fv', 16),
    clearDepth: (d) => F.ClearDepthf(d), depthRange: (a, b) => F.DepthRangef(a, b), depthMask: (b) => F.DepthMask(b ? 1 : 0), colorMask: (...a) => F.ColorMask(...a.map((x) => (x ? 1 : 0))),
  };
  for (const n of ['BlendColor', 'BlendEquation', 'BlendEquationSeparate', 'BlendFunc', 'BlendFuncSeparate', 'Clear', 'ClearColor', 'ClearStencil', 'CullFace', 'DepthFunc', 'Disable', 'Enable', 'Finish', 'Flush', 'FrontFace', 'LineWidth', 'PolygonOffset', 'Scissor', 'StencilFunc', 'StencilMask', 'StencilOp', 'StencilFuncSeparate', 'StencilOpSeparate', 'StencilMaskSeparate', 'Viewport'])
    g[n[0].toLowerCase() + n.slice(1)] = (...a) => F[n](...a);
  g.viewport = (x, y, w, h) => { vp[2] = w; vp[3] = h; F.Viewport(x, y, w, h); };
  function data(d, w, h) { if (!flipY || d.byteLength % (w * h)) return d; return flip(new Uint8Array(d.buffer, d.byteOffset, d.byteLength), w, h, d.byteLength / (w * h)); }
  function active(f, p, i) { const b = Buffer.alloc(256), l = new Int32Array(1), s = new Int32Array(1), t = new Uint32Array(1); f(p.id, i, 256, l, s, t, b); return { name: b.toString('utf8', 0, l[0]), size: s[0], type: t[0] }; }
  if (process.env.GLDEBUG) for (const k of Object.keys(g)) if (typeof g[k] === 'function' && k !== 'getError') { const o = g[k]; g[k] = (...a) => { const r = o(...a); const e = F.GetError(); if (e) console.log('GLERR', k, e.toString(16), a.map((x) => (typeof x === 'object' ? x?.constructor?.name + (x?.id ?? '') : x)).join(',').slice(0, 200)); return r; }; }
  globalThis.__gl ??= g;
  return new Proxy(g, { get(o, k) { if (k in o) return o[k]; if (typeof k === 'string' && /^[a-z]/.test(k) && k !== 'then') console.log('GL missing', k); return undefined; } });
}
export const size = [W, H];
export const renderer = () => String(F.GetString(K.RENDERER));
