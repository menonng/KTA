// Platform roofs of the railway carried by one row of round posts, by a photograph of 노량진 line 1
// (looked at only): a post ends in a collar under the roof, two arms rise from it to an I-beam
// across, long purlins and cable trays run along the platform under ribbed sheet, with a line of
// tubes on either side, and loudspeakers and an indicator board hang between. Sizes are read off
// that one picture: estimates.
import type { SurfacePlan } from './surfaceplan';
import { face } from './stationsigns';
import { tex, speck } from './surfacetex';

export type RoofKey = 'roof' | 'frame' | 'tray' | 'lamp' | 'board' | 'post' | 'led' | 'cable';
export interface RoofPen {
  bar(k: RoofKey, a: number[], b: number[], w: number, h?: number): void;
  quad(k: RoofKey, q: number[][], uv: number[][]): void;
  disc(k: RoofKey, x: number, y: number, z: number, r: number, h: number): void;
}
/** How far a post's collar stands under the roof's edge. */
export const COLLAR = 0.95;

/** Perforated cable tray, 1 m along. */
export const trayTex = () => tex(128, 128, 1301, (g, r) => {
  g.fillStyle = '#aaa79d';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(48,46,42,0.75)';
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) g.fillRect(16 + j * 27 + (i % 2) * 8, i * 16 + 5, 10, 6);
  speck(g, r, 128, 128, 200, 'rgba(60,56,48,0.2)', 'rgba(255,255,255,0.14)');
});
/** Black rubber cable, its ties. */
export const cableTex = () => tex(64, 64, 1303, (g, r) => { g.fillStyle = '#1f2123'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4c5052'; g.fillRect(0, 28, 64, 3); speck(g, r, 64, 64, 90, 'rgba(0,0,0,0.3)', 'rgba(200,206,208,0.14)'); });
/** The indicator: amber, green and red dots on black. */
export const ledTex = () => face(512, 112, (g, w, h) => {
  g.fillStyle = '#0c0d0d';
  g.fillRect(0, 0, w, h);
  g.textBaseline = 'middle';
  g.font = 'bold 54px "Malgun Gothic", "Noto Sans KR", sans-serif';
  for (const [s, x, c] of [['안전선', 14, '#ff8a2a'], ['뒤로', 196, '#4fd05a'], ['1호선', 340, '#ff4a34']] as const) { g.fillStyle = c; g.fillText(s, x, h / 2 + 3); }
  g.fillStyle = '#0c0d0d';
  for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
});

export function* postRoof(p: SurfacePlan, c: { floor: string; poly: [number, number][]; y: number }, W: (u: number, v: number, y: number) => number[], uOf: (q: [number, number]) => number, span: (u: number) => [number, number] | null, u0: number, u1: number, pen: RoofPen) {
  const { bar, quad } = pen, ye = c.y, posts = p.columns.filter((q) => q.floor === c.floor).map((q) => uOf(q.at)).filter((u) => u > u0 && u < u1).sort((a, b) => a - b);
  // frames at the posts and at either end
  const at = [u0 + 0.05, ...posts, u1 - 0.05];
  type F = { u: number; a: number; b: number };
  const F: F[] = [];
  for (const u of at) { const s = span(u); if (s) F.push({ u, a: s[0], b: s[1] }); }
  // (the sheet rises a little from its middle to its edges)
  const top = (t: number) => ye - 0.12 + 0.12 * Math.abs(t);
  const V = (f: F, t: number) => (f.a + f.b) / 2 + ((f.b - f.a) / 2) * t;
  for (let i = 0; i < F.length; i++) {
    const f = F[i], post = posts.includes(f.u);
    // I-beam across: web and flanges
    for (const [h0, w, h] of [[-0.24, 0.16, 0.03], [-0.13, 0.03, 0.22], [-0.03, 0.16, 0.03]]) for (const s of [-1, 1]) bar('frame', W(f.u, V(f, s), top(s) + h0 - 0.12), W(f.u + 0.001, V(f, 0), top(0) + h0 - 0.12), w, h);
    if (post) {
      const q = W(f.u, V(f, 0), ye - COLLAR);
      pen.disc('post', q[0], q[1] + 0.03, q[2], 0.36, 0.06);
      pen.disc('frame', q[0], q[1] + 0.33, q[2], 0.13, 0.6);
      for (const s of [-1, 1]) for (const o of [-0.09, 0.09]) bar('frame', W(f.u + o, V(f, 0) + s * 0.12, ye - COLLAR + 0.1), W(f.u + o, V(f, 0) + s * Math.min(1.7, (f.b - f.a) * 0.38), ye - 0.42), 0.08, 0.13);
      // a loudspeaker in its long housing on a bracket, a camera's box under it, their cables looped over the beam
      const v = V(f, 0) - 0.95, e = i % 2 ? 1 : -1, sag = (Q: number[][], w = 0.034) => {
        // (a smooth line through the points, its ends tucked into the steel)
        const P = (n: number) => Q[Math.max(0, Math.min(Q.length - 1, n))];
        let b = Q[0];
        for (let n = 0; n + 1 < Q.length; n++) for (let j = 1; j <= 3; j++) {
          const t = j / 3, e = [0, 1, 2].map((c) => 0.5 * (2 * P(n)[c] + (P(n + 1)[c] - P(n - 1)[c]) * t + (2 * P(n - 1)[c] - 5 * P(n)[c] + 4 * P(n + 1)[c] - P(n + 2)[c]) * t * t + (3 * P(n)[c] - P(n - 1)[c] - 3 * P(n + 1)[c] + P(n + 2)[c]) * t * t * t));
          bar('cable', b, e, w);
          b = e;
        }
      };
      bar('tray', W(f.u + 0.5, v, ye - 0.3), W(f.u + 0.501, v, ye - 0.62), 0.05);
      bar('frame', W(f.u + 0.72, v, ye - 0.3), W(f.u + 0.721, v, ye - 1.3), 0.04);
      bar('post', W(f.u + 0.42, v, ye - 0.62), W(f.u + 0.62, v + 0.1 * e, ye - 1.1), 0.21, 0.19);
      bar('cable', W(f.u + 0.415, v - 0.004 * e, ye - 0.66), W(f.u + 0.6, v + 0.088 * e, ye - 1.05), 0.215, 0.14);
      bar('post', W(f.u + 0.6, v + 0.06 * e, ye - 1.16), W(f.u + 0.72, v + 0.12 * e, ye - 1.36), 0.15, 0.14);
      for (const o of [-0.03, 0.04]) sag([W(f.u + 0.46, v + o, ye - 0.62), W(f.u + 0.4, v + o * 1.6, ye - 0.36), W(f.u + 0.22, v + o * 2, ye - 0.14), W(f.u, v + o * 2, ye - 0.1), W(f.u - 0.18, v + o * 3, ye - 0.2), W(f.u - 0.6, v + 0.25, ye - 0.3), W(f.u - 1.3, V(f, -0.3), ye - 0.24)]);
      // the coil and the feeders over the post's head
      for (const [o, r] of [[0.1, 0.2], [0.17, 0.24], [-0.12, 0.18]]) sag(Array.from({ length: 9 }, (_, n) => W(f.u + o + r * 0.3 * Math.sin(n), V(f, 0) + r * Math.sin((n * Math.PI) / 4), ye - 0.62 + r * Math.cos((n * Math.PI) / 4))));
      sag([W(f.u + 0.33, V(f, 0) + 0.06, ye - COLLAR), W(f.u + 0.34, V(f, 0) + 0.06, ye - 0.5), W(f.u + 0.2, V(f, 0) + 0.2, ye - 0.16), W(f.u - 0.1, V(f, 0) + 0.5, ye - 0.16), W(f.u - 0.3, V(f, 0) + 0.62, ye - 0.3), W(f.u - 1.2, V(f, 0.3), ye - 0.26)], 0.045);
      sag([W(f.u - 0.1, V(f, -0.5), ye - 0.16), W(f.u + 0.1, V(f, -0.56), ye - 0.36), W(f.u + 0.5, V(f, -0.66), ye - 0.4), W(f.u + 1.1, V(f, -0.72), ye - 0.3), W(f.u + 1.9, V(f, -0.72), ye - 0.46)]);
    }
    const g = F[i - 1];
    if (!g) continue;
    yield;
    const n = Math.max(1, Math.round((f.u - g.u) / 3));
    // ribbed sheet, its ribs across the platform
    for (const [s0, s1] of [[-1, 0], [0, 1]]) quad('roof', [W(g.u, V(g, s0), top(s0)), W(f.u, V(f, s0), top(s0)), W(f.u, V(f, s1), top(s1)), W(g.u, V(g, s1), top(s1))], [[g.u / 4, V(g, s0) / 4], [f.u / 4, V(f, s0) / 4], [f.u / 4, V(f, s1) / 4], [g.u / 4, V(g, s1) / 4]]);
    // light beams between, purlins, trays
    for (let j = 1; j < n; j++) { const t = j / n, m: F = { u: g.u + (f.u - g.u) * t, a: g.a + (f.a - g.a) * t, b: g.b + (f.b - g.b) * t }; for (const s of [-1, 1]) bar('frame', W(m.u, V(m, s), top(s) - 0.08), W(m.u + 0.001, V(m, 0), top(0) - 0.08), 0.07, 0.12); }
    const run = (k: RoofKey, t: number, y: number, w: number, h: number, short = 0) => bar(k, W(g.u + short, V(g, t), y), W(f.u - short, V(f, t), y), w, h);
    for (const t of [-0.86, -0.3, 0.3, 0.86]) run('frame', t, top(t) - 0.17, 0.1, 0.1);
    for (const t of [-0.5, 0.16, 0.62]) run('tray', t, ye - 0.46, 0.17, 0.09);
    // conduits beside the purlins and in the trays, and the wires the trays hang on
    for (const [t, o] of [[-0.3, 0.1], [-0.3, 0.14], [0.3, -0.1], [0.3, -0.15], [0.62, 0.12]]) bar('frame', W(g.u, V(g, t) + o, top(t) - 0.2), W(f.u, V(f, t) + o, top(t) - 0.2), 0.026);
    for (const [t, o] of [[-0.5, 0], [0.16, 0.03], [0.62, -0.02]]) bar('cable', W(g.u, V(g, t) + o, ye - 0.4), W(f.u, V(f, t) + o, ye - 0.4), 0.05);
    for (let j = 1; j < n * 2; j++) { const q = j / (n * 2), u = g.u + (f.u - g.u) * q, b = { u, a: g.a + (f.a - g.a) * q, b: g.b + (f.b - g.b) * q }; for (const t of [-0.72, -0.5, 0.16, 0.62, 0.72]) for (const o of [-0.07, 0.07]) bar('cable', W(u, V(b, t) + o, top(t) - 0.04), W(u + 0.001, V(b, t) + o, ye - 0.48), 0.009); }
    // two sloping stays from beam to beam under the sheet
    for (const [a, b] of [[-0.86, -0.3], [0.86, 0.3]]) bar('frame', W(g.u, V(g, a), top(a) - 0.1), W(f.u, V(f, b), top(b) - 0.1), 0.05);
    for (const t of [-0.72, 0.72]) { run('tray', t, ye - 0.52, 0.12, 0.06); run('lamp', t, ye - 0.57, 0.09, 0.05, 0.35); }
    for (const t of [-1, 1]) { run('board', t, ye - 0.02, 0.14, 0.3); run('frame', t * 0.95, ye - 0.22, 0.2, 0.05); }
    // an indicator hung across, every fourth bay
    if (i % 4 === 2) {
      const u = (g.u + f.u) / 2, v = V(f, 0) - 0.2, y = ye - 1.35;
      for (const o of [-0.7, 0.7]) bar('frame', W(u, v + o, ye - 0.2), W(u + 0.001, v + o, y + 0.2), 0.05);
      bar('board', W(u, v - 0.85, y), W(u + 0.001, v + 0.85, y), 0.16, 0.4);
      for (const s of [-1, 1]) { const Q = [[-0.8, -0.17], [0.8, -0.17], [0.8, 0.17], [-0.8, 0.17]].map(([a, b]) => W(u + s * 0.085, v + a * -s, y + b)); quad('led', Q, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    }
  }
}
