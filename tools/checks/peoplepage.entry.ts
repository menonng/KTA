// The page of peoplepage.mjs: crowd bodies in a row under a plain sky, drawn with the game's own
// material (render/humans.ts), faces above and whole bodies below.
import * as THREE from 'three';
import { CrowdWardrobe } from '../../web/src/render/garment/crowd';
import { Extras } from '../../web/src/render/extras';
import { HumanLayer, People, loadHumans, loadMoreKinds, type HumanKind } from '../../web/src/render/humans';

const w = window as unknown as { ready?: boolean; err?: string; names: string[]; gait: (name: string, how: string) => string; row: (names: string[], yaw: number, act?: string) => string; street: (names: string[], from: number, temp: number, back: boolean) => Promise<string> };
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
  const second: HumanKind[] = [];
  let people: People | null = null, extras: Extras | null = null, clothes: CrowdWardrobe | null = null;
  await first.texturesReady;
  await loadMoreKinds?.(renderer, (k) => (second.push(k), add(k)));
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
  // People as the street has them (clothes for the weather, hair, glasses, bags): eight in a row,
  // the bodies in `names` in turn, each somebody else (seeds from `from` on).
  w.street = async (names, from, temp, back) => {
    const N = 8, all = 400;
    for (const l of layers.values()) for (const m of l.meshes) scene.remove(m);
    if (!people) {
      people = new People(first, all);
      for (const k of second) people.addKind(k);
      scene.add(people.group);
      clothes = new CrowdWardrobe(people, renderer, scene, new THREE.PerspectiveCamera(), { hour: () => 14, dress: () => ({ set: temp < 13 || temp > 90 ? 'cold' : 'warm', temp: temp > 90 ? 4 : temp }), only: names });
      await clothes.start();
      people.nearMax = 72;
      extras = new Extras(people, { temp: () => temp, dust: () => 0, hour: () => 14 });
      scene.add(extras.group);
    }
    if (temp > 90) await (clothes as CrowdWardrobe).visitors(); // (TEMP=99: hanbok)
    const p = people as unknown as { kindOf: Uint8Array };
    const cv = new Float32Array(all * 4).fill(1e6), y = new Float32Array(all);
    const order = people.crowdLayers.map((l) => l.kind.variant), at: number[] = [];
    for (let i = 0; at.length < N && i < all; i++) {
      const s = i + from * 37;
      if (s >= all) break;
      p.kindOf[s] = temp > 90 ? order.lastIndexOf(names[at.length % names.length]) : order.indexOf(names[at.length % names.length]);
      at.push(s);
    }
    at.forEach((i, k) => cv.set([(k - (N - 1) / 2) * 0.72, 0, back ? Math.PI : 0, 0.3 + k], i * 4));
    people.resetWear();
    const cam = new THREE.PerspectiveCamera((2 * Math.atan(2.0 / 2 / 6) * 180) / Math.PI, W / 560, 0.1, 40);
    const shot = (h: number, yy: number, top: number, px: number) => {
      cam.fov = (2 * Math.atan(h / 2 / 6) * 180) / Math.PI;
      cam.aspect = W / px;
      cam.position.set(0, yy, 6);
      cam.lookAt(0, yy, 0);
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      for (let k = 0; k < 3; k++) people!.update(0.03, 50, 0, 50, 0, 0, cv, y, cam), extras!.update();
      renderer.setScissorTest(true);
      renderer.setViewport(0, top, W, px);
      renderer.setScissor(0, top, W, px);
      renderer.render(scene, cam);
    };
    shot((5.9 * 500) / W, 1.45, H - 500, 500);
    shot((5.9 * 600) / W, 0.88, 0, 600);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  // Eight moments of one stride side by side, seen from the side and three-quarters behind: `how` a
  // clip, or a speed (m/s) blended as the protagonist's gait is.
  const strip = new Map<string, HumanLayer>();
  w.gait = (name, how) => {
    for (const l of layers.values()) for (const m of l.meshes) m.visible = false;
    for (const l of strip.values()) for (const m of l.meshes) m.visible = false;
    const kind = name === 'hero' ? first.hero : layers.get(name)!.kind;
    let l = strip.get(name);
    if (!l) {
      strip.set(name, (l = new HumanLayer(kind, 8, 0, true, false)));
      for (const m of l.meshes) scene.add(m);
    }
    for (const m of l.meshes) m.visible = true;
    const v = Number(how), N = 8;
    const shot = (yaw: number, top: number, px: number) => {
      l!.begin();
      for (let i = 0; i < N; i++) {
        const u = i / N;
        let r: number[] = [];
        if (v > 0) {
          const g = kind.gaits('walk2'), k = Math.max(0, Math.min(g.length - 2, g.findIndex(([, s]) => s > v) - 1)), mix = (v - g[k][1]) / (g[k + 1][1] - g[k][1]);
          const row = kind.ragAlloc();
          kind.mixRow(row, [[...l!.rows(g[k][0], u), 1 - mix], [...l!.rows(g[k + 1][0], u), mix]], new Float32Array(240));
          r = [row, row, 0];
        } else r = l!.rows(how, u);
        l!.add(0, (i - (N - 1) / 2) * 1.02, 0, 0, yaw, r[0], r[1], r[2]);
      }
      l!.end();
      const cam = new THREE.PerspectiveCamera((2 * Math.atan(((8.3 * px) / W / 2) / 12) * 180) / Math.PI, W / px, 0.1, 40);
      cam.position.set(0, 0.92, 12);
      cam.lookAt(0, 0.92, 0);
      renderer.setScissorTest(true);
      renderer.setViewport(0, top, W, px);
      renderer.setScissor(0, top, W, px);
      renderer.render(scene, cam);
    };
    shot(Math.PI / 2, H / 2, H / 2);
    shot(Math.PI - 0.5, 0, H / 2);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  w.ready = true;
})().catch((e) => (w.err = String(e?.stack ?? e)));
