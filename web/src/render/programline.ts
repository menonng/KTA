// Shader programs asked of the driver a few at a time.
//
// The browser does what the page asks of WebGL in order, on one thread of its own: a page that asks for
// eighty programs at once and then needs one small thing (is this program done, what are its uniforms) waits
// until all eighty have been read, and longer if the driver is slow. The start did: the first picture's own
// shaders, a few lines each, stood in line behind every heavy material of the street.
//
// Here compileShader and linkProgram only take a place in a line; FLIGHT programs are with the driver at a time. When
// they are all back, and before the next go, three.js is made to ask for their uniforms (`settle`): with nothing else
// under way the answer comes at once. Where one keeps the driver busy for long, its place is filled up meanwhile. A program something asks about, or draws with, before its turn goes at once.
// three.js sees none of it: a program still in line answers "not done yet".
const FLIGHT = (globalThis.navigator?.hardwareConcurrency ?? 4) >= 12 ? 6 : 4, LONG = 250, DONE = 0x91b1; // (COMPLETION_STATUS_KHR)

interface Wait { shaders: WebGLShader[] }

export const programLine = {
  /** Programs in line, with the driver, asked for in all; the most that were in line (debug: __kta.stats). */
  waiting: 0, out: 0, asked: 0,
  /** Something in the picture is left out for want of this program: it goes before the others. */
  want: (_p: WebGLProgram) => {},
  /** What to ask of a program that came back (render/drawskip.ts). */
  settle: (_p: WebGLProgram) => {},
  /** Let the next ones go (main loop; a timer does it while the game starts). */
  pump: () => {},
};

export function lineUp(gl: WebGL2RenderingContext) {
  if (!gl.getExtension('KHR_parallel_shader_compile')) return;
  const compile = gl.compileShader.bind(gl), attach = gl.attachShader.bind(gl), link = gl.linkProgram.bind(gl), ask = gl.getProgramParameter.bind(gl);
  const raw = new Set<WebGLShader>(), parts = new WeakMap<WebGLProgram, WebGLShader[]>(), line = new Map<WebGLProgram, Wait>(), out = new Set<WebGLProgram>();
  const wanted = new Set<WebGLProgram>();
  const back: WebGLProgram[] = [];
  let timer = 0, sent = 0;
  const go = (p: WebGLProgram) => {
    const w = line.get(p);
    if (!w) return;
    line.delete(p);
    wanted.delete(p);
    for (const s of w.shaders) if (raw.delete(s)) compile(s);
    link(p);
    out.add(p);
  };
  const pump = () => {
    for (const p of out) if (ask(p, DONE) !== false) (out.delete(p), back.push(p));
    if (!out.size) for (const p of back.splice(0)) programLine.settle(p);
    else if (performance.now() - sent < LONG) return;
    sent = performance.now();
    for (const from of [wanted, line.keys()]) for (const p of from) {
      if (out.size >= FLIGHT) break;
      go(p);
    }
    programLine.waiting = line.size;
    programLine.out = out.size;
    if (!line.size && !out.size && timer) (clearInterval(timer), (timer = 0));
  };
  programLine.want = (p) => void (line.has(p) && wanted.add(p));
  programLine.pump = () => void ((line.size || out.size) && pump());
  gl.compileShader = (s) => void raw.add(s);
  gl.attachShader = (p, s) => {
    const v = parts.get(p);
    if (v) v.push(s);
    else parts.set(p, [s]);
    attach(p, s);
  };
  gl.linkProgram = (p) => {
    programLine.asked++;
    line.set(p, { shaders: parts.get(p) ?? [] });
    if (!timer) timer = setInterval(pump, 4) as unknown as number;
  };
  gl.getProgramParameter = (p, k) => {
    if (line.has(p)) {
      if (k === DONE) return false;
      go(p);
    }
    return ask(p, k);
  };
  // (whatever else needs the program itself, or a shader's own answer)
  const before = <K extends 'useProgram' | 'getProgramInfoLog' | 'getActiveUniform' | 'getActiveAttrib' | 'getUniformLocation' | 'getAttribLocation' | 'getUniformBlockIndex' | 'validateProgram'>(k: K) => {
    const f = (gl[k] as (...a: unknown[]) => unknown).bind(gl);
    (gl as unknown as Record<string, unknown>)[k] = (p: WebGLProgram, ...a: unknown[]) => (p && line.has(p) && go(p), f(p, ...a));
  };
  (['useProgram', 'getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getUniformBlockIndex', 'validateProgram'] as const).forEach(before);
  const need = <K extends 'getShaderParameter' | 'getShaderInfoLog' | 'getTranslatedShaderSource'>(o: object, k: K) => {
    const f = (o as Record<string, unknown>)[k] as ((...a: unknown[]) => unknown) | undefined;
    if (f) (o as Record<string, unknown>)[k] = (s: WebGLShader, ...a: unknown[]) => (raw.delete(s) && compile(s), f.call(o, s, ...a));
  };
  need(gl, 'getShaderParameter');
  need(gl, 'getShaderInfoLog');
  const del = gl.deleteProgram.bind(gl);
  gl.deleteProgram = (p) => (p && (line.delete(p), wanted.delete(p), out.delete(p), back.includes(p) && back.splice(back.indexOf(p), 1)), del(p));
}
