// The page of the light check (tools/softgl/cards.mjs): an east-west street of plain grey cards under the game's own
// Environment and post chain, nothing else, so the figures speak of the light alone. Both walls
// and both halves of the ground have one reflectance; the wall on the north faces the sun.
import * as THREE from 'three';
import { Q } from '../../web/src/settings';
import { Environment } from '../../web/src/render/environment';
import { Post } from '../../web/src/render/post';
import { doyOf } from '../../web/src/sim/climate';

const w = window as any;
const GREY = 0.25, WIDE = 20, TALL = 12;
function boot() {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true });
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 900);
  const env = new Environment(scene, renderer);
  const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(GREY, GREY, GREY), roughness: 0.95, metalness: 0 });
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  box(400, 1, 400, 0, -0.5, 0);
  box(160, TALL, 10, 40, TALL / 2, WIDE / 2 + 5);
  box(160, TALL, 10, 40, TALL / 2, -WIDE / 2 - 5);
  box(14, 60, 8, 36, 30, WIDE / 2 + 14); // a tower whose shadow falls across the sunny wall
  const post = new Post(renderer);
  (post as any).light = env.sun;
  post.setScale(Q.scale ?? 1);
  const flat = new THREE.WebGLRenderTarget(320, 180, { type: THREE.FloatType, depthBuffer: false });
  const copy = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(t, v).rgb, 1.0); }', depthTest: false });
  const quad = new THREE.Scene(), eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copy));
  quad.children[0].frustumCulled = false;
  // Where each card is read: well inside its own light, 14 to 22 m off.
  const at = {
    wallSun: [18, 6, -WIDE / 2], wallCast: [43, 6, -WIDE / 2], wallShade: [18, 6, WIDE / 2],
    groundSun: [16, 0, -WIDE / 2 + 1.6], groundShade: [16, 0, WIDE / 2 - 3],
  } as Record<string, [number, number, number]>;
  w.view = async (v: { h: number; month?: number; day?: number }) => {
    env.doy = doyOf(v.month ?? 11, v.day ?? 5);
    env.setTime(v.h);
    env.snap();
    env.setTime(v.h);
    env.follow(18, 0);
    camera.position.set(0, 1.65, 0);
    camera.lookAt(30, 3.2, 0);
    camera.updateMatrixWorld();
    for (let i = 0; i < 6; i++) {
      post.atmo.lut = env.lut.texture;
      post.atmo.density = env.fog.density;
      post.atmo.falloff = env.fog.falloff;
      post.atmo.fogScale = 1 - 0.7 * env.night.value;
      post.atmo.glow.setRGB(0.016, 0.0105, 0.007).multiplyScalar(env.night.value);
      post.sun.dir.copy(env.sunDirection);
      post.render(scene, camera, env.grade);
    }
    const rt = (post as any).scene as THREE.WebGLRenderTarget;
    // (the scene target may be packed floats, which cannot be read back: a copy as plain floats)
    copy.uniforms.t.value = rt.texture;
    renderer.setRenderTarget(flat);
    renderer.render(quad, eye);
    renderer.setRenderTarget(null);
    const c4 = new Float32Array(4), out: any = {};
    const gl = renderer.getContext() as WebGL2RenderingContext, px = new Uint8Array(4);
    const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    const lin = (b: number) => ((b /= 255), b <= 0.04045 ? b / 12.92 : ((b + 0.055) / 1.055) ** 2.4);
    for (const [k, p] of Object.entries(at)) {
      const s = new THREE.Vector3(...p).project(camera), x = s.x * 0.5 + 0.5, y = s.y * 0.5 + 0.5;
      renderer.readRenderTargetPixels(flat, Math.floor(x * flat.width), Math.floor(y * flat.height), 1, 1, c4);
      const c = [c4[0], c4[1], c4[2]];
      renderer.setRenderTarget(null);
      gl.readPixels(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const d = [0, 1, 2].map((i) => lin(px[i]));
      out[k] = { scene: +lum(c).toFixed(4), sceneBR: +(c[2] / c[0]).toFixed(2), rgb: [px[0], px[1], px[2]], screen: +lum(d).toFixed(4), screenBR: +(d[2] / Math.max(d[0], 1e-4)).toFixed(2) };
    }
    const r = (k: string, f: string) => +(out[`${k}Sun`][f] / out[`${k}Shade`][f]).toFixed(2);
    const cast = (f: string) => +(out.wallSun[f] / out.wallCast[f]).toFixed(2);
    out.ratio = { castScene: cast('scene'), castScreen: cast('screen'), wallScene: r('wall', 'scene'), wallScreen: r('wall', 'screen'), groundScene: r('ground', 'scene'), groundScreen: r('ground', 'screen') };
    out.url = canvas.toDataURL('image/jpeg', 0.9);
    return out;
  };
  w.ready = 1;
}
try {
  boot();
} catch (e: any) {
  w.err = String(e?.stack ?? e);
}
