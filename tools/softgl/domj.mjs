// Just enough of a browser for the game's own pages to run in Node.
import fs from 'node:fs'; import path from 'node:path'; import { Worker as NW } from 'node:worker_threads'; import { pathToFileURL, fileURLToPath } from 'node:url';
import { createCanvas, loadImage, GlobalFonts, Image as NImage, Path2D as NP } from '@napi-rs/canvas';
import { context, size } from './gl.mjs';
import { JSDOM } from 'jsdom';
const DOM = new JSDOM(fs.readFileSync(process.env.HTML, 'utf8').replace(/<script.*?<\/script>/g, ''), { url: 'http://kta/?' + (process.env.QS ?? ''), pretendToBeVisual: false });
const JW = DOM.window;
const PUB = process.env.PUB, DIST = process.env.DIST;
const g = globalThis;
g.__mkcanvas = createCanvas;
const def = (k, v) => Object.defineProperty(g, k, { value: v, configurable: true, writable: true });
class EvT { #l = {}; addEventListener(t, f) { (this.#l[t] ??= []).push(f); } removeEventListener(t, f) { this.#l[t] = (this.#l[t] ?? []).filter((x) => x !== f); } dispatchEvent(e) { for (const f of this.#l[e.type] ?? []) (f.handleEvent ?? f).call(this, e); return true; } }
class El extends EvT {
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.nodeName = this.tagName; this.style = new Proxy({ setProperty() {} }, { get: (o, k) => o[k] ?? '' }); this.children = []; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; }
  append(...a) { this.children.push(...a); } appendChild(a) { this.children.push(a); return a; } prepend() {} remove() {} setAttribute() {} getAttribute() { return null; } querySelector() { return new El('div'); } querySelectorAll() { return []; }
  getBoundingClientRect() { return { left: 0, top: 0, width: size[0], height: size[1] }; } focus() {} insertBefore(a) { return a; }
}
class Canvas extends El {
  constructor(w = 300, h = 150) { super('canvas'); this._w = w; this._h = h; }
  get __napi() { return (this._c ??= createCanvas(Math.max(1, this._w), Math.max(1, this._h))); }
  get width() { return this._w; } set width(v) { this._w = v | 0; if (this._c) this._c.width = Math.max(1, v | 0); }
  get height() { return this._h; } set height(v) { this._h = v | 0; if (this._c) this._c.height = Math.max(1, v | 0); }
  get clientWidth() { return this._w; } get clientHeight() { return this._h; }
  getContext(t, o) {
    if (t === 'webgl2') return (this._gl ??= context(this));
    if (t !== '2d') return null;
    if (!this._2d) { const c = this.__napi.getContext('2d'); const di = c.drawImage.bind(c), cp = c.createPattern.bind(c); c.drawImage = (i, ...a) => di(i.__napi ?? i, ...a); c.createPattern = (i, r) => cp(i.__napi ?? i, r); this._2d = c; }
    return this._2d;
  }
  toDataURL(t, q) { if (this._gl) { const [W, H] = size, d = new Uint8Array(W * H * 4); this._gl.bindFramebuffer(this._gl.FRAMEBUFFER, null); this._gl.readPixels(0, 0, W, H, this._gl.RGBA, this._gl.UNSIGNED_BYTE, d); const c = createCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H); for (let y = 0; y < H; y++) im.data.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, 0); return c.toDataURL('image/jpeg', 92); } return this.__napi.toDataURL(t, q); }
  transferToImageBitmap() { return Object.assign(this, { close() {} }); }
  async convertToBlob() { return new Blob([this.__napi.toBuffer('image/png')]); }
  toBlob(f) { f(new Blob([this.__napi.toBuffer('image/png')])); }
}
def('HTMLCanvasElement', Canvas); def('OffscreenCanvas', Canvas); def('HTMLImageElement', class {}); def('HTMLVideoElement', class {}); def('VideoFrame', class {}); def('ImageBitmap', class {}); def('Path2D', NP);
class Img extends EvT { set src(v) { this._s = v; load(v).then((i) => { this.__napi = i; this.width = this.naturalWidth = i.width; this.height = this.naturalHeight = i.height; this.complete = true; this.onload?.({}); this.dispatchEvent({ type: 'load' }); }, (e) => { this.onerror?.(e); this.dispatchEvent({ type: 'error', error: e }); }); } get src() { return this._s; } async decode() { while (!this.complete) await new Promise((r) => setTimeout(r, 2)); } }
async function load(u) { const r = await fetch(u); if (!r.ok) throw new Error('image ' + u); return loadImage(Buffer.from(await r.arrayBuffer())); }
def('Image', Img);
def('createImageBitmap', async (b, ...a) => { const o = a.at(-1); let i = b instanceof RB ? await loadImage(Buffer.from(await b.arrayBuffer())) : b.__napi ?? b; let c = new Canvas(i.width, i.height); const x = c.getContext('2d'); if (i.data) x.putImageData(i, 0, 0); else { if (o?.imageOrientation === 'flipY') { x.translate(0, i.height); x.scale(1, -1); } x.drawImage(i, 0, 0); } c.close = () => {}; return c; });
const blobs = new Map(); let bn = 0; const RB = g.Blob;
class B2 extends RB { constructor(p = [], o) { super(p, o); this._p = p; } }
def('Blob', B2);
URL.createObjectURL = (b) => { const u = 'blob:kta/' + bn++; blobs.set(u, b); return u; }; URL.revokeObjectURL = () => {};
def('ProgressEvent', class { constructor(t, o) { this.type = t; Object.assign(this, o); } }); def('Event', class { constructor(t, o) { this.type = t; Object.assign(this, o); } }); def('CustomEvent', g.Event);
def('Request', class { constructor(u, o) { Object.assign(this, o); this.url = String(u); } });
const nf = g.fetch;
def('fetch', async (u, o) => {
  u = String(u?.url ?? u);
  if (u.startsWith('blob:kta/')) return new Response(blobs.get(u));
  if (u.startsWith('data:')) return nf(u);
  let f = u.startsWith('file:') ? fileURLToPath(u) : null;
  if (!f) { const p = decodeURIComponent(new URL(u, 'http://kta/').pathname); f = [PUB, DIST].map((d) => path.join(d, p)).find((x) => fs.existsSync(x) && fs.statSync(x).isFile()); }
  if (!f || !fs.existsSync(f)) { if (process.env.VERBOSE) console.log('404', u); return new Response(null, { status: 404 }); }
  const h = { 'content-type': f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' };
  const b = fs.readFileSync(f); const r = new Response(b, { status: 200, headers: { ...h, 'content-length': String(b.length) } }); Object.defineProperty(r, 'url', { value: u }); return r;
});
class W2 extends EvT {
  constructor(u) {
    super();
    const made = blobs.has(u), pre = `const {parentPort}=${made ? "require('worker_threads')" : "await import('node:worker_threads')"};globalThis.self=globalThis;globalThis.WorkerGlobalScope=function(){};globalThis.location={href:'http://kta/'};globalThis.importScripts=()=>{};{const nf=globalThis.fetch;globalThis.fetch=async(u,o)=>String(u?.url??u).startsWith('file:')?new Response((await import('node:fs')).readFileSync(new URL(String(u?.url??u)))):nf(u,o);}
globalThis.postMessage=(d,t)=>parentPort.postMessage(d,Array.isArray(t)?t:t?.transfer);const L=[];globalThis.addEventListener=(t,f)=>{if(t==='message')L.push(f)};
const hear=()=>parentPort.on('message',(d)=>{const e={data:d,type:'message'};globalThis.onmessage?.(e);for(const f of L)f(e)});\n`;
    // (a module of the build is imported from its file, so what it fetches of itself is found; text made on the spot runs as a script)
    if (made) this.w = new NW(pre + blobs.get(u)._p.join('') + ';hear();', { eval: true });
    else {
      const file = String(u).startsWith('file:') ? String(u) : pathToFileURL(path.join(DIST, new URL(u, 'http://kta/').pathname)).href;
      this.w = new NW(new URL('data:text/javascript,' + encodeURIComponent(`${pre}await import(${JSON.stringify(file)});hear();`)));
    }
    this.w.unref();
    this.w.on('message', (d) => { const e = { data: d, type: 'message' }; this.onmessage?.(e); this.dispatchEvent(e); });
    this.w.on('error', (e) => { console.log('WORKER', e?.stack?.slice(0, 600)); this.onerror?.(e); });
  }
  postMessage(d, t) { this.w.postMessage(d, Array.isArray(t) ? t : t?.transfer); } terminate() { this.w.terminate(); }
}
def('Worker', W2);
const fam = new Map();
def('FontFace', class { constructor(f, s, d) { this.family = f; this.src = s; this.d = d; } async load() { const u = /url\(["']?([^"')]+)/.exec(this.src)?.[1]; try { const r = await fetch(u); GlobalFonts.register(Buffer.from(await r.arrayBuffer()), this.family); } catch (e) { console.log('font', e.message); } return this; } });

for (const k of ['Node', 'Element', 'HTMLElement', 'SVGElement', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'WheelEvent', 'TouchEvent', 'FocusEvent', 'InputEvent', 'DOMParser', 'MutationObserver', 'HTMLInputElement', 'HTMLButtonElement', 'HTMLSelectElement', 'HTMLDivElement', 'DocumentFragment', 'XMLSerializer', 'getSelection']) if (JW[k] && !(k in g)) def(k, JW[k]);
def('Event', JW.Event); def('CustomEvent', JW.CustomEvent); def('EventTarget', JW.EventTarget);
def('ResizeObserver', class { observe() {} disconnect() {} unobserve() {} }); def('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} });
const HC = JW.HTMLCanvasElement; def('HTMLCanvasElement', HC);
const back = new WeakMap();
const bk = (e) => { let c = back.get(e); if (!c) { c = new Canvas(e.width, e.height); back.set(e, c); } if (c.width !== e.width) c.width = e.width; if (c.height !== e.height) c.height = e.height; return c; };
HC.prototype.getContext = function (t, o) { const c = bk(this); const r = c.getContext(t, o); if (t === '2d' && r && !r.__own) { r.__own = true; } return r; };
// (a 2D canvas keeps its size in the element: setting it clears the backing store, as in a browser)
for (const k of ['width', 'height']) { const dd = Object.getOwnPropertyDescriptor(HC.prototype, k); Object.defineProperty(HC.prototype, k, { get: dd.get, set(v) { dd.set.call(this, v); const c = back.get(this); if (c) c[k] = v; }, configurable: true }); }
Object.defineProperty(HC.prototype, '__napi', { get() { return bk(this).__napi; } });
HC.prototype.toDataURL = function (t, q) { return bk(this).toDataURL(t, q); }; HC.prototype.toBlob = function (f) { bk(this).toBlob(f); }; HC.prototype.requestPointerLock = async () => {};
const doc = JW.document; const cNS = doc.createElementNS.bind(doc); doc.createElementNS = (n, t) => (t === 'img' ? new Img() : cNS(n, t));
Object.defineProperty(doc, 'fonts', { value: Object.assign(new Set(), { add() {}, ready: Promise.resolve(), load: async () => [], check: () => true }) });
JW.HTMLMediaElement.prototype.play = async () => {}; JW.HTMLMediaElement.prototype.pause = () => {}; JW.HTMLMediaElement.prototype.load = () => {};
def('Audio', JW.Audio);
def('document', doc); def('window', g); def('self', g); def('innerWidth', size[0]); def('innerHeight', size[1]); def('devicePixelRatio', 1); def('screen', { width: size[0], height: size[1] });
def('location', new URL('http://kta/?' + (process.env.QS ?? ''))); def('history', { replaceState() {} });
def('navigator', { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140', hardwareConcurrency: 4, language: 'ko', maxTouchPoints: 0, platform: 'Linux', getGamepads: () => [], storage: {} });
const st = new Map(); const LS = { getItem: (k) => st.get(k) ?? null, setItem: (k, v) => st.set(k, String(v)), removeItem: (k) => st.delete(k) }; def('localStorage', LS); def('sessionStorage', LS);
let RQ = [], ri = 0; g.__pump = (t = performance.now()) => { const q = RQ; RQ = []; for (const [, f] of q) f(t); return q.length; }; def('requestAnimationFrame', (f) => { RQ.push([++ri, f]); return ri; }); def('cancelAnimationFrame', (i) => { RQ = RQ.filter((x) => x[0] !== i); });
def('requestIdleCallback', (f) => setTimeout(() => f({ timeRemaining: () => 8, didTimeout: false }), 0)); def('matchMedia', () => ({ matches: false, addEventListener() {} }));
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) def(k, JW[k].bind(JW));
def('ImageData', createCanvas(1, 1).getContext('2d').createImageData(1, 1).constructor); def('getComputedStyle', JW.getComputedStyle.bind(JW));  def('alert', console.log);
