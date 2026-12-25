// The page of peoplepage.mjs: crowd bodies in a row under a plain sky, drawn with the game's own
// material (render/humans.ts), faces above and whole bodies below.
import * as THREE from 'three';
import { HumanLayer, loadHumans, loadMoreKinds, type HumanKind } from '../../web/src/render/humans';

const w = window as unknown as { ready?: boolean; err?: string; names: string[]; row: (names: string[], yaw: number, act?: string) => string };
const W = 1600, H = 1100, FACE = 460;
(async () => {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8b9197);
  // An overcast sky to light and reflect.
  const dome = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const g = c.getContext('2d')!, k = g.createLinearGradient(0, 0, 0, 64);
  k.addColorStop(0, '#cfd6de');
  k.addColorStop(0.5, '#b9bdc0');
  k.addColorStop(0.52, '#5d5a55');
  k.addColorStop(1, '#4a4743');
  g.fillStyle = k;
  g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  dome.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(dome).texture;
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.8);
  sun.position.set(-2, 4, 5);
  scene.add(sun);

  const layers = new Map<string, HumanLayer>();
  const add = (kind: HumanKind) => {
    const l = new HumanLayer(kind, 2, 0, true, false);
    layers.set(kind.variant, l);
    for (const m of l.meshes) scene.add(m);
  };
  const first = await loadHumans(renderer);
  first.crowd.forEach(add);
  await first.texturesReady;
  await loadMoreKinds?.(renderer, add);
  w.names = [...layers.keys()];
  w.row = (names, yaw, act) => {
    for (const l of layers.values()) l.begin();
    names.forEach((n, i) => {
      const l = layers.get(n);
      if (!l) return;
      const [a, b, bl] = l.rows('idle', 0.2 + i * 0.13);
      l.add(0, (i - (names.length - 1) / 2) * 0.62, 0, 0, yaw, a, b, bl);
      if (act && l.kind.clipFrames[act]) l.setUpper(...l.rows(act, 0.3), 1);
    });
    for (const l of layers.values()) l.end();
    const wide = names.length * 0.62;
    const shot = (y: number, h: number, top: number, px: number) => {
      const cam = new THREE.PerspectiveCamera((2 * Math.atan(h / 2 / 3.5) * 180) / Math.PI, W / px, 0.1, 30);
      cam.position.set(0, y, 3.5);
      cam.lookAt(0, y, 0);
      renderer.setScissorTest(true);
      renderer.setViewport(0, top, W, px);
      renderer.setScissor(0, top, W, px);
      renderer.render(scene, cam);
    };
    shot(1.58, (wide * FACE) / W, H - FACE, FACE);
    shot(0.9, 2.0, 0, H - FACE);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  w.ready = true;
})().catch((e) => (w.err = String(e?.stack ?? e)));
