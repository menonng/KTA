// A pigeon, 0.33 m: body, neck and head, tail, wings folded, feet (render/dressing scenes instance it).
import * as THREE from 'three';
import { Mesher, fill, grain, type Atlas, type P3, type UV } from './kit';

export const pigeonTiles = (A: Atlas) => ({
  bird: A.tile(128, 128, (g, w, h, r) => { fill(g, '#5d6470', w, h); g.fillStyle = '#3a3f49'; g.fillRect(0, 84, w, 44); g.fillStyle = '#44566a'; g.fillRect(0, 0, w, 30); g.fillStyle = 'rgba(90,130,110,0.6)'; g.fillRect(0, 24, w, 12); g.fillStyle = '#2a2d33'; g.fillRect(0, 60, w, 7); g.fillRect(0, 74, w, 6); grain(g, r, w, h, 700, 0.2); }),
  beak: A.tile(64, 64, (g, w, h, r) => { fill(g, '#8a6a5c', w, h); grain(g, r, w, h, 200, 0.18); }),
});
export const pigeon = (bird: UV, beak: UV): THREE.BufferGeometry => {
  const m = new Mesher({ f: [0, 0], d: [1, 0] });
  // (lying along l, head at +l)
  const ring = (P: [number, number, number][], t: UV) => { for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < 10; i++) { const [l0, y0, r0] = P[k], [l1, y1, r1] = P[k + 1], a = (i / 10) * 6.283, b = ((i + 1) / 10) * 6.283, p = (l: number, y: number, q: number, w: number): P3 => [l, y + Math.cos(w) * q, Math.sin(w) * q * 0.85], v = (n: number) => t[1] + (t[3] - t[1]) * n, uv: UV = [t[0], v(k / P.length), t[2], v((k + 1) / P.length)]; m.quad(uv, p(l0, y0, r0, b), p(l0, y0, r0, a), p(l1, y1, r1, a), p(l1, y1, r1, b), 1, false, [0, Math.cos((a + b) / 2), Math.sin((a + b) / 2)]); } };
  ring([[-0.17, 0.115, 0.012], [-0.09, 0.12, 0.04], [0, 0.125, 0.062], [0.06, 0.135, 0.056], [0.095, 0.175, 0.034], [0.108, 0.215, 0.027], [0.122, 0.232, 0.026], [0.142, 0.23, 0.012]], bird);
  ring([[0.14, 0.228, 0.007], [0.162, 0.22, 0.002]], beak);
  for (const e of [-1, 1]) { m.quad(bird, [-0.15, 0.115, e * 0.02], [0.05, 0.1, e * 0.056], [0.05, 0.165, e * 0.052], [-0.06, 0.165, e * 0.035], 0.8, true); m.bar(beak, [0.01, 0, e * 0.022], [0, 0.08, e * 0.022], 0.006); m.bar(beak, [-0.01, 0.003, e * 0.022], [0.035, 0.003, e * 0.022], 0.006); }
  m.quad(bird, [-0.21, 0.108, -0.025], [-0.21, 0.108, 0.025], [-0.12, 0.13, 0.03], [-0.12, 0.13, -0.03], 0.7, true);
  return m.mesh('pigeon', new THREE.MeshStandardMaterial()).geometry;
};
