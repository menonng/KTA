// Faces under one sun with and without the light under the skin (web/src/render/subsurface.ts), drawn
// with the game's own body material: w.shot(sun azimuth, sun height, on) gives a picture. For
// tools/softgl (page.mjs) or a browser.
import * as THREE from 'three';
import { HumanLayer, loadHumans } from '../../web/src/render/humans';
import { SSS_U } from '../../web/src/render/subsurface';
import { installShadowLookups } from '../../web/src/render/ultramat';

const w = window as unknown as { ready?: boolean; err?: string; shot: (az: number, y: number, on: number) => string };
(async () => {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  installShadowLookups();
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  r.setSize(1280, 540, false);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6d7278);
  scene.add(new THREE.HemisphereLight(0xbfd0e8, 0x6b6256, 0.7));
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.015;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 320 });
  scene.add(sun, sun.target);
  const kinds = await loadHumans(r);
  await kinds.texturesReady;
  const list = [kinds.hero, ...kinds.crowd].slice(0, 5);
  list.forEach((k, i) => {
    const l = new HumanLayer(k, 2, 2, true, i === 0);
    l.meshes.forEach((m) => scene.add(m));
    l.begin();
    const [a, b, bl] = l.rows('idle', 0.2);
    l.add(0, (i - 2) * 0.42, 0, 0, 0.25, a, b, bl);
    l.end();
  });
  const cam = new THREE.PerspectiveCamera(16, 1280 / 540, 0.1, 30);
  cam.position.set(0, 1.6, 3.2);
  cam.lookAt(0, 1.58, 0);
  w.shot = (az, y, on) => {
    SSS_U.uKtaSss.value = on;
    sun.position.set(Math.sin(az) * 100, y * 100, Math.cos(az) * 100);
    sun.target.position.set(0, 1.5, 0);
    r.render(scene, cam);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  w.ready = true;
})().catch((e) => (w.err = String(e?.stack ?? e)));
