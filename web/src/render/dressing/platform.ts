// What fills a platform of the railway's surface lines, by a photograph of 노량진 line 1 (looked at
// only): people waiting, notices on the posts, cones behind them, bins, seats, boards hung across,
// the steel strip over the floor's joint with its rough grout, gum and stains. Which post has what
// is drawn from its number: an estimate, but for the bay of the photograph.
import * as THREE from 'three';
import { Atlas, Mesher, fill, grain, onMap, sheetMats, text, type Frame, type UV } from './kit';
import type { Folk, SceneParts } from './index';

type P2 = [number, number];
export interface PlatformPlan {
  key: string; name: string;
  floors: { id: string; y: number; open?: boolean; line: number; outline: P2[] }[];
  columns: { floor: string; at: P2; size: number }[];
  platforms: { line: number; edge: number }[];
  stairs: { from: string; to: string; path: [number, number, number][]; w: number }[];
  lifts?: { at: P2 }[];
  surface: { canopy?: { floor: string; poly: P2[]; y: number }[] };
}
export interface PlatformLook {
  /** Floor of the photograph: the frame's origin is put there. */
  floor: string;
  /** The frame's origin and axis; without them the middle and the long axis of that platform's roof. */
  at?: P2; axis?: P2;
  /** Square posts, a yellow and black band round them, wooden seats instead of steel ones. */
  square?: boolean; hazard?: boolean; wood?: boolean;
  /** Blue board and yellow one hung across: what they say. */
  way: string; wayEn: string; exit: string;
  /** People by hand, in the frame; the rest wait at the doors by number. */
  folk?: Folk[];
  /** Posts (by place along) that carry the notice and the cone of the photograph. */
  notice?: number; cone?: number;
}

const hash = (a: number, b: number) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

const sheet = (A: Atlas, k: PlatformLook) => ({
  steel: A.tile(256, 64, (g, w, h, r) => {
    fill(g, '#a9acad', w, h);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '40,44,46' : '240,242,242'},${0.1 * r()})`; g.fillRect(r() * w, r() * h, 30 + r() * 90, 1); }
    g.fillStyle = 'rgba(30,32,34,0.5)';
    g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 32, h / 2, 4, 0, 7); g.fill(); }
  }),
  /** Rough mortar beside the strip, see-through at its ragged edges. */
  grout: A.tile(512, 48, (g, w, h, r) => {
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${['64,62,58', '96,93,86', '44,43,41'][i % 3]},${0.3 + 0.5 * r()})`; const y = h / 2 + (r() + r() - 1) * h * 0.42; g.fillRect(r() * w, y, 2 + r() * 14, 1 + r() * 4); }
  }),
  gum: A.tile(256, 256, (g, w, h, r) => {
    for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(38,36,33,${0.25 + 0.4 * r()})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.2 + r() * 2.6, 1 + r() * 2, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 7; i++) { g.strokeStyle = `rgba(30,30,29,${0.14 * r()})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 20); g.stroke(); }
  }),
  /** Spilt and dried: rings and a run. */
  spill: A.tile(256, 256, (g, w, h, r) => {
    for (let k = 0; k < 4; k++) {
      const x = w * (0.3 + 0.4 * r()), y = h * (0.3 + 0.4 * r()), R = 24 + r() * 60, q = g.createRadialGradient(x, y, R * 0.2, x, y, R);
      q.addColorStop(0, 'rgba(34,31,27,0.16)'); q.addColorStop(0.85, 'rgba(34,31,27,0.24)'); q.addColorStop(1, 'rgba(34,31,27,0)');
      g.fillStyle = q; g.fillRect(0, 0, w, h);
    }
  }),
  /** The lane where people walk: paler, scuffed. */
  lane: A.tile(256, 128, (g, w, h, r) => {
    for (let i = 0; i < 260; i++) { const y = h / 2 + (r() + r() - 1) * h * 0.46; g.fillStyle = `rgba(226,222,212,${0.035 * r()})`; g.beginPath(); g.ellipse(r() * w, y, 8 + r() * 26, 2 + r() * 6, 0, 0, 7); g.fill(); }
  }),
  mend: A.tile(128, 128, (g, w, h, r) => { fill(g, '#7f7d77', w, h); grain(g, r, w, h, 900, 0.25); g.strokeStyle = 'rgba(30,30,28,0.7)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }),
  /** Notice on a post: red head, a map of blue lines, a yellow foot. */
  notice: A.tile(160, 224, (g, w, h) => {
    fill(g, '#eef0ec', w, h);
    text(g, '승강장 안내', w / 2, 24, 24, '#b1382f');
    g.fillStyle = '#d9e2e4'; g.fillRect(14, 46, w - 28, 104);
    g.strokeStyle = '#2f79a8'; g.lineWidth = 7;
    for (const x of [44, 80, 116]) { g.beginPath(); g.moveTo(x, 140); g.lineTo(x, 84); g.lineTo(x + 12, 60); g.stroke(); }
    g.fillStyle = '#5b5f60'; for (let i = 0; i < 3; i++) g.fillRect(18, 160 + i * 9, w - 40 - i * 14, 4);
    g.fillStyle = '#e2b52c'; g.fillRect(0, h - 34, w, 34);
    text(g, '뛰지 마세요', w / 2, h - 16, 21, '#2a2824');
  }),
  paper: A.tile(144, 200, (g, w, h) => {
    fill(g, '#f3f1e9', w, h);
    text(g, '분실물 찾는 곳', w / 2, 28, 20, '#24415c');
    g.fillStyle = '#7b7a74'; for (let i = 0; i < 9; i++) g.fillRect(16, 52 + i * 13, w - 32 - (i * 17) % 40, 4);
    g.strokeStyle = '#9fa19c'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4);
    text(g, '역무실', w / 2, h - 18, 16, '#4a4c4a');
  }),
  /** Post number: a small plate high up. */
  plate: A.tile(96, 64, (g, w, h) => { fill(g, '#2c4a66', w, h); text(g, '타는 곳', w / 2, 18, 18, '#f2f4f2'); text(g, '1', w / 2, 44, 28, '#f2f4f2'); }),
  hazard: A.tile(128, 256, (g, w, h, r) => { fill(g, '#d2ab32', w, h); g.fillStyle = '#242322'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64 + 64); g.lineTo(w, i * 64 + 96); g.lineTo(0, i * 64 + 32); g.fill(); } grain(g, r, w, h, 500, 0.2); }),
  wood: A.tile(256, 128, (g, w, h, r) => { for (let y = 0; y < 4; y++) { const c = 0.85 + r() * 0.3; g.fillStyle = `rgb(${142 * c},${88 * c},${50 * c})`; g.fillRect(0, y * 32, w, 29); g.fillStyle = '#2c1d12'; g.fillRect(0, y * 32 + 29, w, 3); } for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(50,28,14,${0.18 * r()})`; g.fillRect(r() * w, r() * h, 20 + r() * 70, 1); } }),
  ring: A.tile(64, 32, (g, w, h, r) => { fill(g, '#8a8d8c', w, h); grain(g, r, w, h, 100); }),
  black: A.tile(64, 64, (g, w, h, r) => { fill(g, '#26282a', w, h); grain(g, r, w, h, 120, 0.25); }),
  cone: A.tile(128, 128, (g, w, h, r) => { fill(g, '#cf4f26', w, h); g.fillStyle = '#e9e6de'; g.fillRect(0, h * 0.34, w, h * 0.2); grain(g, r, w, h, 260, 0.2); }),
  bin: A.tile(192, 256, (g, w, h, r) => {
    fill(g, '#b4b8b8', w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,64,66,${0.1 * r()})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); }
    g.fillStyle = '#1e2022'; g.beginPath(); g.roundRect(w * 0.2, h * 0.09, w * 0.6, h * 0.13, 10); g.fill();
    g.fillStyle = '#356f5c'; g.fillRect(w * 0.12, h * 0.3, w * 0.76, h * 0.2);
    text(g, '일반쓰레기', w / 2, h * 0.4, 25, '#f1f4f0');
  }),
  bin2: A.tile(192, 256, (g, w, h, r) => {
    fill(g, '#b4b8b8', w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,64,66,${0.1 * r()})`; g.fillRect(r() * w, 0, 1 + r() * 2, h); }
    for (const x of [0.32, 0.68]) { g.fillStyle = '#1e2022'; g.beginPath(); g.arc(w * x, h * 0.16, w * 0.12, 0, 7); g.fill(); }
    g.fillStyle = '#2f6086'; g.fillRect(w * 0.12, h * 0.3, w * 0.76, h * 0.2);
    text(g, '캔 · 플라스틱', w / 2, h * 0.4, 23, '#f1f4f0');
  }),
  seat: A.tile(256, 128, (g, w, h, r) => { fill(g, '#9fa4a6', w, h); g.fillStyle = 'rgba(40,44,46,0.55)'; for (let y = 10; y < h; y += 20) for (let x = 8 + (y % 40 ? 0 : 9); x < w; x += 18) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } grain(g, r, w, h, 200); }),
  ad1: A.tile(384, 256, (g, w, h, r) => {
    const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2c6f79'); q.addColorStop(1, '#b8cfc0');
    g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(244,240,222,${0.12 + 0.2 * r()})`; g.beginPath(); g.arc(r() * w, h * (0.4 + 0.6 * r()), 6 + r() * 34, 0, 7); g.fill(); }
    text(g, '한 모금의 숲', w * 0.36, h * 0.24, 42, '#f7f4e8');
    text(g, '산들물 500ml', w * 0.3, h * 0.42, 22, '#f0f3ea', '500');
    g.fillStyle = '#e6eef0'; g.beginPath(); g.roundRect(w * 0.74, h * 0.2, w * 0.13, h * 0.7, 16); g.fill();
    g.fillStyle = '#3b7f8f'; g.fillRect(w * 0.74, h * 0.46, w * 0.13, h * 0.2);
  }),
  ad2: A.tile(384, 256, (g, w, h) => {
    fill(g, '#e9dfcb', w, h);
    g.fillStyle = '#8a4a34'; g.fillRect(0, h * 0.72, w, h * 0.28);
    text(g, '새벽반 모집', w / 2, h * 0.28, 54, '#3a2f2a');
    text(g, '노들고시학원', w / 2, h * 0.53, 32, '#8a4a34');
    text(g, '개강 1월 4일 · 역에서 3분', w / 2, h * 0.86, 24, '#f4ead8', '500');
  }),
  way: A.tile(640, 120, (g, w, h) => { fill(g, '#24588c', w, h); text(g, k.way, w * 0.5, h * 0.36, 46, '#f4f7f8', 'bold', w * 0.9); text(g, k.wayEn, w * 0.5, h * 0.76, 25, '#dbe6ee', '500', w * 0.9); }),
  exit: A.tile(512, 120, (g, w, h) => { fill(g, '#dcb02e', w, h); text(g, k.exit, w * 0.5, h * 0.36, 46, '#23221e', 'bold', w * 0.9); text(g, 'Way out · Transfer', w * 0.5, h * 0.76, 25, '#37352c', '500'); }),
  marker: A.tile(64, 64, (g, w, h) => { fill(g, '#d8b35a', w, h); g.strokeStyle = '#6a5a34'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); text(g, '8', w / 2, h / 2 + 2, 40, '#3a3428'); }),
  bag: A.tile(96, 96, (g, w, h, r) => { fill(g, '#3d3a45', w, h); grain(g, r, w, h, 300, 0.2); g.strokeStyle = '#1d1c22'; g.lineWidth = 5; g.strokeRect(12, 34, w - 24, h - 46); }),
});

/** The scene of a station's roofed platforms (its plan: public/data/stations/<key>.json). */
export function platformScene(plan: PlatformPlan, k: PlatformLook) {
  const main = plan.surface.canopy?.find((q) => q.floor === k.floor)?.poly ?? plan.floors.find((q) => q.id === k.floor)!.outline;
  const mid = k.at ?? ([0, 1].map((i) => main.reduce((s, p) => s + p[i], 0) / main.length) as P2);
  // (long axis: that of the points' spread)
  const [xx, zz, xz] = main.reduce((s, p) => { const a = p[0] - mid[0], b = p[1] - mid[1]; return [s[0] + a * a, s[1] + b * b, s[2] + a * b]; }, [0, 0, 0]), turn = 0.5 * Math.atan2(2 * xz, xx - zz);
  const axis = k.axis ?? ([Math.cos(turn), Math.sin(turn)] as P2), L = Math.hypot(...axis), FRAME: Frame = { f: mid, d: [axis[0] / L, axis[1] / L] };
  const loc = ([x, z]: P2): P2 => { const a = x - mid[0], b = z - mid[1]; return [a * FRAME.d[0] + b * FRAME.d[1], -a * FRAME.d[1] + b * FRAME.d[0]]; };
  const roofs = (plan.surface.canopy ?? []).map((c) => {
    const f = plan.floors.find((q) => q.id === c.floor)!, out = f.outline.map(loc), ls = c.poly.map((p) => loc(p)[0]);
    const span = (l: number): P2 | null => {
      const v: number[] = [];
      out.forEach((a, i) => { const b = out[(i + 1) % out.length]; if (a[0] <= l !== b[0] <= l) v.push(a[1] + ((b[1] - a[1]) * (l - a[0])) / (b[0] - a[0])); });
      return v.length < 2 ? null : [Math.min(...v), Math.max(...v)];
    };
    const posts = plan.columns.filter((q) => q.floor === f.id && q.size < 1).map((q) => ({ at: loc(q.at), r: q.size / 2 })).sort((a, b) => a.at[0] - b.at[0]);
    /** Not where a stair or a lift comes up. */
    const free = (l: number, o: number, m: number) => !plan.stairs.some((s) => (s.from === f.id || s.to === f.id) && s.path.slice(1).some((q, i) => {
      const a = loc([s.path[i][0], s.path[i][1]]), b = loc([q[0], q[1]]), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.max(0, Math.min(1, ((l - a[0]) * (b[0] - a[0]) + (o - a[1]) * (b[1] - a[1])) / n / n));
      return Math.hypot(a[0] + (b[0] - a[0]) * t - l, a[1] + (b[1] - a[1]) * t - o) < s.w / 2 + m;
    })) && !(plan.lifts ?? []).some((q) => { const p = loc(q.at); return Math.hypot(p[0] - l, p[1] - o) < 1.6 + m; });
    return { id: f.id, y: f.y, top: c.y, l0: Math.min(...ls), l1: Math.max(...ls), span, posts, free, main: f.id === k.floor };
  });
  /** Edge of the platform's floor to the doors. */
  const DOOR = 0.45;

  // people: those of the photograph, and somebody at every other door or post elsewhere
  const folk: Folk[] = (k.folk ?? []).map((f) => ({ ...f, y: f.y ?? roofs.find((r) => r.main)?.y }));
  roofs.forEach((R, n) => {
    for (let l = Math.ceil(R.l0 / 4) * 4; l < R.l1 - 2; l += 4) {
      const u = hash(l, n + 3), s = R.span(l), side = hash(l, n + 17) < 0.5 ? 0 : 1;
      if (!s || u > 0.42 || (R.main && k.folk && l > -6 && l < 26)) continue;
      const o = side ? s[1] - 1.5 - hash(l, n) * 0.8 : s[0] + 1.5 + hash(l, n) * 0.8, p = l + hash(l, n + 9) * 2;
      if (!R.free(p, o, 0.9) || R.posts.some((q) => Math.hypot(q.at[0] - p, q.at[1] - o) < 0.8)) continue;
      const act = ([undefined, 'text1', 'text', undefined, 'call', 'read', 'text1', undefined] as const)[Math.floor(u * 19) % 8];
      folk.push({ at: [[p, o]], to: [0.25 * (hash(l, 5) - 0.5), side ? 1 : -1], seed: 0.05 + 0.9 * hash(l, n + 31), act, look: !act, y: R.y, hours: [5.3, 24.5] });
      if (u < 0.1) folk.push({ at: [[p + 0.8, o + 0.1]], to: [-1, side ? 0.4 : -0.4], seed: 0.05 + 0.9 * hash(l, n + 41), act: 'talk', y: R.y, hours: [5.3, 24.5] });
    }
  });

  return {
    FRAME, folk, floorY: roofs[0]?.y,
    *build(_ground: (l: number, o: number) => number, high: boolean): Generator<void, SceneParts, void> {
      const A = new Atlas(2048, 1024), T = sheet(A, k), M = sheetMats(A.tex), group = new THREE.Group(), under: number[] = [];
      yield* A.paint();
      const flat = (B: Mesher, t: UV, y: number, l0: number, l1: number, o0: number, o1: number, s = 1) => B.quad(t, [l0, y, o1], [l1, y, o1], [l1, y, o0], [l0, y, o0], s);
      const solid = (y: number, h: number, l: number, o: number, hl: number, ho: number) => { under.push(y, y + h); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) under.push(...onMap(FRAME, l + a * hl, o + b * ho)); };
      for (const [n, R] of roofs.entries()) {
        const S = new Mesher(FRAME), H = new Mesher(FRAME), G = new Mesher(FRAME), D = new Mesher(FRAME), y = R.y;
        // --- the floor: joints under steel, the walked lane, gum, spills, a mended tile
        for (let l = Math.ceil((R.l0 - 1.35) / 15) * 15 + 1.35; l < R.l1; l += 15) {
          const s = R.span(l);
          if (!s) continue;
          for (let o = s[0] + 0.35; o < s[1] - 0.4; o += 2) {
            const e = Math.min(s[1] - 0.35, o + 2);
            if (!R.free(l, (o + e) / 2, 0.6)) continue;
            H.quad(T.steel, [l - 0.045, y + 0.011, o], [l - 0.045, y + 0.011, e], [l + 0.045, y + 0.011, e], [l + 0.045, y + 0.011, o], 1);
            D.quad(T.grout, [l + 0.03, y + 0.007, o], [l + 0.03, y + 0.007, e], [l + 0.2, y + 0.007, e], [l + 0.2, y + 0.007, o], 1);
          }
        }
        for (let l = R.l0; l < R.l1 - 4; l += 4) {
          const s = R.span(l + 2);
          if (!s || !R.free(l + 2, (s[0] + s[1]) / 2, 2.2)) continue;
          for (const e of [0, 1]) flat(D, T.lane, y + 0.004, l, l + 4, e ? s[1] - 2.6 : s[0] + 1, e ? s[1] - 1 : s[0] + 2.6);
          if (high) for (const e of [0, 1]) { const o = s[0] + 0.6 + (s[1] - s[0] - 3.4) * (e + hash(l, n + e) * 0.4) * 0.7; flat(D, T.gum, y + 0.005, l + 0.6 * e, l + 2.2 + 0.6 * e, o, o + 1.6); }
          if (hash(l, n + 51) < 0.6) { const o = s[0] + 0.9 + hash(l, n + 52) * (s[1] - s[0] - 2.8), w = 0.6 + hash(l, 53); flat(D, T.spill, y + 0.006, l + 1, l + 1 + w, o, o + w); }
          if (hash(l, n + 61) < 0.16) { const o = s[0] + 1 + Math.floor(hash(l, n + 62) * 4) * 0.6; flat(D, T.mend, y + 0.0065, l + 1, l + 1.6, o, o + 0.6); }
        }
        yield;
        // --- the posts: joint of the casing, foot ring, notices, number plates, the feeder down their back
        R.posts.forEach((q, i) => {
          const [l, o] = q.at, r = q.r + 0.021, top = R.top - 0.95 - y;
          if (l < R.l0 || l > R.l1) return;
          if (!k.square) {
            H.lathe(T.ring, l, y, o, [[r + 0.02, 0], [r + 0.02, 0.05], [r, 0.07]], 14);
            H.lathe(T.ring, l, y + top - 0.52, o, [[r + 0.002, 0], [r + 0.002, 0.018]], 14);
            H.lathe(T.ring, l, y + top - 0.02, o, [[r, 0], [r + 0.02, 0.01], [r + 0.02, 0.05]], 14);
          }
          const put = (t: UV, a: number, w: number, h: number, yy: number) => k.square ? S.box(t, l + Math.round(Math.sin(a)) * (r + 0.004), y + yy, o + (Math.round(Math.sin(a)) ? 0 : Math.sign(Math.cos(a)) * (r + 0.004)), Math.round(Math.sin(a)) ? 0.016 : w, h, Math.round(Math.sin(a)) ? w : 0.016) : S.lathe(t, l, y + yy, o, [[r + 0.012, 0], [r + 0.012, h]], 4, 1, a - w / r / 2, a + w / r / 2);
          const here = R.main && k.notice !== undefined && Math.abs(l - k.notice) < 3;
          // (angle 0 looks across the platform, -pi/2 back along it)
          if (here || hash(i, n + 71) < 0.45) put(T.notice, -Math.PI / 2 - (here ? 0.75 : 0.4), 0.26, 0.37, 1.46);
          if (hash(i, n + 72) < 0.35) put(T.paper, hash(i, n + 73) * 6.28, 0.22, 0.3, 1.5);
          if (i % 3 === 0) for (const a of [0, Math.PI]) put(T.plate, a, 0.24, 0.16, 2.35);
          S.bar(T.black, [l + r + 0.012, y + 0.4, o + 0.06], [l + r + 0.012, y + top, o + 0.06], 0.022);
          if (k.hazard) S.box(T.hazard, l, y + 1.25, o, 2 * r - 0.02, 0.85, 2 * r - 0.02);
          // a cone in the lee of some posts
          if ((R.main && k.cone !== undefined && Math.abs(l - k.cone) < 3) || hash(i, n + 74) < 0.1) {
            const cl = l + 0.62, co = o - 0.3;
            S.box(T.black, cl, y, co, 0.34, 0.03, 0.34);
            S.lathe(T.cone, cl, y + 0.03, co, [[0.14, 0], [0.028, 0.62], [0, 0.63]], 14);
          }
          // seats and bins stand in the row of posts
          const g = R.posts.find((w, j) => j > i && w.at[0] - l > 4 && Math.abs(w.at[1] - o) < 2.4);
          if (!g || g.at[0] > R.l1 || g.at[0] - l < 5) return;
          const m = (l + g.at[0]) / 2, mo = (o + g.at[1]) / 2;
          if (!R.free(m, mo, 1.8)) return;
          const what = (R.main && k.cone !== undefined && m < k.cone + 8 && m > -4) ? 9 : i % 4;
          if (what === 0) {
            for (let j = 0; j < 4; j++) for (const e of [-1, 1]) {
              const x = m - 0.9 + j * 0.6;
              H.box(k.wood ? T.wood : T.seat, x, y + 0.42, mo + e * 0.27, 0.5, 0.03, 0.42);
              if (!k.wood) H.quad(T.seat, [x + e * 0.25, y + 0.5, mo + e * 0.05], [x - e * 0.25, y + 0.5, mo + e * 0.05], [x - e * 0.25, y + 0.86, mo + e * 0.01], [x + e * 0.25, y + 0.86, mo + e * 0.01], 1, true);
            }
            H.bar(T.steel, [m - 1.2, y + 0.38, mo], [m + 1.2, y + 0.38, mo], 0.07);
            for (const e of [-0.9, 0.9]) { H.bar(T.steel, [m + e, y, mo], [m + e, y + 0.38, mo], 0.06); H.box(T.steel, m + e, y, mo, 0.09, 0.02, 0.6); }
            solid(y, 0.85, m, mo, 1.25, 0.5);
            const ss = 0.05 + 0.9 * hash(i, n + 81);
            if (n < 4) folk.push({ at: [[m - 0.3, mo + 0.27]], to: [0, 1], sit: y + 0.45, seed: ss, act: undefined, hours: [5.3, 24.5] });
          } else if (what === 2) {
            for (const [e, t] of [[-0.24, T.bin], [0.24, T.bin2]] as const) { H.box(t, m + e, y + 0.05, mo, 0.44, 0.95, 0.44); S.box(T.black, m + e, y, mo, 0.38, 0.05, 0.38); }
            solid(y, 1, m, mo, 0.47, 0.23);
          } else if (what === 1) {
            // a lit frame on two legs
            for (const e of [-1, 1]) H.bar(T.steel, [m + e * 0.95, y, mo], [m + e * 0.95, y + 2.05, mo], 0.07);
            H.box(T.steel, m, y + 0.75, mo, 1.9, 1.3, 0.12);
            for (const e of [-1, 1]) G.quad(e > 0 ? T.ad1 : T.ad2, [m - e * 0.88, y + 0.82, mo + e * 0.066], [m + e * 0.88, y + 0.82, mo + e * 0.066], [m + e * 0.88, y + 1.98, mo + e * 0.066], [m - e * 0.88, y + 1.98, mo + e * 0.066]);
            solid(y, 2, m, mo, 1, 0.12);
          }
        });
        yield;
        // --- hung across: the way of the trains in blue, the way out in yellow
        for (let l = Math.ceil((R.l0 - 21) / 24) * 24 + 21; l < R.l1 - 1; l += 24) {
          const s = R.span(l);
          if (!s) continue;
          const c = (s[0] + s[1]) / 2, yb = R.top - 1.5;
          for (const [o, w, t] of [[c - 1.15, 1.75, T.way], [c + 0.72, 1.45, T.exit]] as [number, number, UV][]) {
            S.box(T.black, l, yb, o, 0.12, 0.33, w);
            for (const e of [-1, 1]) {
              G.quad(t, [l + e * 0.062, yb + 0.02, o + (e * w) / 2 * 0.98], [l + e * 0.062, yb + 0.02, o - (e * w) / 2 * 0.98], [l + e * 0.062, yb + 0.31, o - (e * w) / 2 * 0.98], [l + e * 0.062, yb + 0.31, o + (e * w) / 2 * 0.98]);
              H.bar(T.steel, [l, yb + 0.3, o + e * w * 0.35], [l, R.top - 0.3, o + e * w * 0.35], 0.035);
            }
          }
        }
        // a marker board on the contact wire
        if (R.main) { const s = R.span(9); if (s) { const o = s[0] - 1.6; for (const e of [-1, 1]) S.quad(T.marker, [9.5, y + 3.95, o - e * 0.17], [9.5, y + 3.95, o + e * 0.17], [9.5, y + 4.35, o + e * 0.17], [9.5, y + 4.35, o - e * 0.17]); } }
        for (const [B, m, name, sh] of [[S, M.solid, 'solid', true], [H, M.shiny, 'shiny', true], [G, M.glow, 'lit', false], [D, M.stain, 'stains', false]] as [Mesher, THREE.Material, string, boolean][]) {
          if (B.empty) continue;
          const q = B.mesh(`platform ${name}`, m, sh);
          if (name === 'stains') q.renderOrder = 1;
          group.add(q);
        }
        yield;
      }
      return { group, hard: [], under };
    },
  };
}

/** 노량진 line 1, 1.2 m from its doors, looking towards 용산 (the photograph's place). */
export const NORYANGJIN: PlatformLook = {
  floor: '1-34', at: [1453.6, 4768.65], axis: [0.9905, -0.13758],
  way: '용산 · 서울역 방면', wayEn: 'for Yongsan · Seoul Station', exit: '나가는 곳 · 9호선',
  notice: 6, cone: 12,
  folk: [
    { at: [[2.35, -1.0]], to: [-0.1, -1], seed: 0.37, look: true },
    { at: [[8.6, 0.62]], to: [-0.35, -1], seed: 0.63, look: true },
    { at: [[11.8, -1.35]], to: [0.1, -1], seed: 0.18, act: 'text1' },
    { at: [[16.5, 0.35]], to: [0.4, -1], seed: 0.44, act: 'bag' },
    { at: [[18.2, 0.1]], to: [-0.8, -0.4], seed: 0.81, act: 'talk' },
    { at: [[17.5, 0.75]], to: [0.8, -0.4], seed: 0.29, act: 'text1' },
    { at: [[24, -1.2], [44, -1]], v: 1.1, start: 0.1, seed: 0.55 },
    { at: [[8.0, 1.95]], to: [0.2, 1], seed: 0.7, act: 'text' },
    { at: [[22.4, 1.7]], to: [-0.2, 1], seed: 0.11, look: true },
    { at: [[-4, -1.0]], to: [0.2, -1], seed: 0.93, act: 'text1' },
    { at: [[30, 1.6], [2, 1.9]], v: 1.25, start: 0.4, seed: 0.24 },
  ].map((f) => ({ ...f, hours: [5.3, 24.5] })) as Folk[],
};

/** The other open platforms of line 1, by published photographs of each (looked at only): posts, seats and boards as seen; what stands where by number, an estimate. */
export const PLATFORMS: Record<string, PlatformLook> = {
  // (square posts of blue-green, a yellow and black band round some, wooden seats)
  대방: { floor: '1-P2', square: true, wood: true, way: '타는 곳 · 용산 / 인천 방면', wayEn: 'Tracks for Yongsan / Incheon', exit: '나가는 곳 1-6' },
  신길: { floor: '1-M', square: true, hazard: true, wood: true, way: '타는 곳 · 용산 / 인천 방면', wayEn: 'Tracks for Yongsan / Incheon', exit: '나가는 곳 · 5호선' },
  // (round posts of steel sheet with a blue band)
  남영: { floor: '1-P', way: '타는 곳 · 서울역 / 용산 방면', wayEn: 'Tracks for Seoul Station / Yongsan', exit: '나가는 곳 1' },
  영등포: { floor: '23', way: '타는 곳 · 서울역 / 인천 방면', wayEn: 'Tracks for Seoul Station / Incheon', exit: '나가는 곳 1-6' },
  신도림: { floor: '1-2', way: '타는 곳 · 서울역 / 인천 방면', wayEn: 'Tracks for Seoul Station / Incheon', exit: '나가는 곳 · 2호선' },
};
