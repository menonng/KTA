// The sky alone (web/src/render/environment.ts, clouds.ts, skypano.ts): w.sky(hours, look yaw, look
// pitch, clouds) gives a picture through the game's own post chain; `clouds` = [cover x4, k x3] or null
// for the weather's, or the name of a fair sky (clouds.ts MOODS), or a whole CloudState. For tools/softgl (page.mjs) or a browser.
import * as THREE from 'three';
import { Environment, type Weather } from '../../web/src/render/environment';
import type { CloudState, Mood } from '../../web/src/render/clouds';
import { Post } from '../../web/src/render/post';

const w = window as unknown as { ready?: boolean; err?: string; sky: (h: number, yaw: number, pitch: number, c: number[] | Mood | CloudState | null, weather?: Weather, fov?: number) => string; env: Environment };
try {
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  r.setSize(1280, 540, false);
  const scene = new THREE.Scene();
  const env = (w.env = new Environment(scene, r));
  const post = new Post(r);
  post.light = env.sun;
  // (something with a skyline and a mirror under it)
  const wall = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9 });
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2, h = 8 + ((i * 7919) % 23);
    const m = new THREE.Mesh(new THREE.BoxGeometry(16, h, 10), wall);
    m.position.set(Math.cos(a) * 130, h / 2 - 2, Math.sin(a) * 130);
    m.lookAt(0, m.position.y, 0);
    scene.add(m);
  }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.95 }));
  floor.position.y = -2;
  scene.add(floor);
  for (const [i, m] of ([[0, 0], [0.25, 0], [0.05, 1]] as const).entries()) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(1.2, 48, 32), new THREE.MeshStandardMaterial({ color: m[1] ? 0xdddddd : 0x7a1f1f, roughness: m[0], metalness: m[1] }));
    b.position.set((i - 1) * 3.4, 0.2, -12);
    b.name = 'ball';
    scene.add(b);
  }
  const cam = new THREE.PerspectiveCamera(60, 1280 / 540, 0.1, 2200);
  w.sky = (h, yaw, pitch, c, weather = 'clear', fov = 60) => {
    env.setWeather(weather);
    env.snap();
    env.mood = typeof c === 'string' ? c : null;
    env.cloudOverride = c && typeof c !== 'string' ? !Array.isArray(c) ? c : { cover: c.slice(0, 4) as [number, number, number, number], k: c.slice(4, 7) as [number, number, number] } : null;
    env.setTime(h);
    env.follow(0, 0);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.position.set(0, 1.6, 0);
    cam.lookAt(Math.sin(yaw), Math.tan(pitch) + 1.6, -Math.cos(yaw));
    cam.updateMatrixWorld();
    scene.children.filter((o) => o.name === 'ball').forEach((b, i) => b.position.set(Math.sin(yaw + (i - 1) * 0.22) * 14, 0.4, -Math.cos(yaw + (i - 1) * 0.22) * 14));
    post.atmo.lut = env.lut.texture;
    post.atmo.density = env.fog.density;
    post.atmo.blue = env.own * (1 - env.night.value);
    post.sun.dir.copy(env.sunDirection);
    post.sun.at.copy(env.sunAt);
    post.sun.color.copy(env.sun.color);
    post.sun.strength = (1 - env.night.value) * env.fog.beams * 0.5;
    post.sun.glare = (1 - env.night.value) * env.own;
    post.resetHistory();
    r.shadowMap.needsUpdate = true;
    for (let i = 0; i < 4; i++) post.render(scene, cam, env.grade);
    return canvas.toDataURL('image/jpeg', 0.92);
  };
  w.ready = true;
} catch (e) {
  w.err = String((e as Error)?.stack ?? e);
}
