// The stock exchange: a square hall under a deep brim of pale stone, the tall slab behind its shoulder, the broad one beside
// it, and the garden of pines before them (docs/districts/yeouido.md section 9).
import { fitOut } from '../../trades';
import { Face, rgb, shade, type Kit, type V2, type V3 } from '../../kit';
import { bed, bench, bollards, camera, canopy, crane, hall, paving, poles, post, racks } from './street';
import { curtain, facing, nameWall, notched, pad, punch, steps, top } from './blocks';
import { cap3, DARK, L, Plan, roofKit, STEEL } from './parts';

const STONE = rgb(190, 185, 174), PALE = rgb(200, 200, 196), SMOKE = rgb(30, 36, 42), SEA = rgb(52, 138, 140);
/** u along the front from its north corner to its west, v out of it towards the road. */
const front = (k: Kit) => new Plan(k, [222.2, 3766.4], [179.8, 3799.5]);

/** 71 m square, 24 m high; the walls of dark glass stand 5 m behind the edge of the brim, a pylon across each corner. */
export function exchange(k: Kit) {
  const p = front(k), H = 24, LO = -8.6, HI = 62.4, D = 71, c = 8.6, IN = 5.2, EAVE = 18.9;
  const brim: V2[] = [[LO + c, 0], [HI - c, 0], [HI, -c], [HI, -D + c], [HI - c, -D], [LO + c, -D], [LO, -D + c], [LO, -c]].map(([u, v]) => p.xz(u, v)), body = p.rect(LO + IN, HI - IN, -IN, -D + IN);
  // the brim: an upright band of slabs, its underside rising towards the wall, a lawn sunk in the roof
  k.ring('stone', brim, H - 3.9, H, L(STONE, 2.4, 1.3));
  const out = k.faces(brim), inn = k.faces(body);
  for (const f of inn) { const g = facing(out, f.n[0], f.n[1], 20); k.quad('stone', f.at(0, EAVE - 0.9, 0), f.at(f.len, EAVE - 0.9, 0), g.at(g.len - 0, H - 3.9, 0), g.at(0, H - 3.9, 0), L(rgb(150, 147, 140), 2.4, 1.2)); }
  out.forEach((f) => { if (f.len < 20) { const q = f.at(0, H - 3.9), r = f.at(f.len, H - 3.9), m = body.map(([x, z]) => [x, EAVE - 0.9, z] as V3).sort((a, b) => Math.hypot(a[0] - q[0], a[2] - q[2]) - Math.hypot(b[0] - q[0], b[2] - q[2]))[0]; cap3(k, 'stone', [q, r, m], [0, -1, 0], L(rgb(150, 147, 140), 2.4, 1.2)); } });
  const deck = p.rect(LO + 12, HI - 12, -11, -D + 12);
  k.cap('stone', brim, H, L(shade(STONE, 1.04), 2.4, 2.4), false, [deck]), k.cap('conc', deck, H - 1.1, L(rgb(84, 104, 58)));
  for (const f of k.faces(deck)) { const g = new Face(k, f.b, f.a); g.rect('stone', 0, g.len, H - 1.1, H, 0, L(PALE, 2.4, 0)); }
  k.detail(() => { const n = p; for (const [u, v, w, d, h] of [[2, -62, 14, 4, 2.4], [22, -62.5, 9, 3.6, 1.8], [44, -62, 12, 4, 2.2], [57, -30, 3.2, 14, 1.6]] as const) { const q = n.xz(u, v); k.box('metal', q[0], H, q[1], w / 2, h, d / 2, n.yaw, L(rgb(186, 188, 184), 1.2, 0)); } for (const f of k.faces(deck)) for (const q of [0.5, 1]) f.box('metal', 0, f.len, H + q, H + q + 0.05, 0.4, 0.45, L(STEEL)); });
  // pylons across the corners
  for (const [u, v] of [[LO + 6.3, -6.3], [HI - 6.3, -6.3], [LO + 6.3, -D + 6.3], [HI - 6.3, -D + 6.3]]) { const q = p.xz(u, v); k.box('stone', q[0], 0, q[1], 5.6, H - 3.7, 3.1, p.yaw + ((u - 27) * (v + D / 2) > 0 ? -1 : 1) * 0.785, L(STONE, 1.8, 0.9)); k.detail(() => k.box('stone', q[0], 0, q[1], 5.7, 0.5, 3.2, p.yaw + ((u - 27) * (v + D / 2) > 0 ? -1 : 1) * 0.785, L(shade(STONE, 0.7), 1.8, 0))); }
  for (const f of inn) {
    const main = f.n[0] < -0.5 && f.n[1] < -0.5, a = 5.6, b = f.len - 5.6, m = f.len / 2, LOW = 6.2;
    curtain(f, a, b, LOW + 1.3, EAVE, 0, { w: 1.5, h: 1.9, col: SMOKE, fin: [0.09, 0.2], rail: [0.12, 0.1], finCol: rgb(66, 64, 62), rows: 1 });
    f.box('metal', a, b, LOW, LOW + 1.3, -0.4, 0.35, L(rgb(44, 42, 42), 3, 0));
    f.rect('stone', 0, a, 0, EAVE, 0, L(STONE, 1.8, 0.9)), f.rect('stone', b, f.len, 0, EAVE, 0, L(STONE, 1.8, 0.9));
    if (main) {
      hall(f, a, b, 0.06, LOW, { deep: 9.5, floor: rgb(178, 172, 160), wall: rgb(170, 160, 146), ceil: rgb(206, 200, 190), lights: 'discs', col: rgb(74, 60, 46), pane: 1.6, bars: [4.1], turn: [m - 5, m + 5], doors: [m - 1.9, m + 1.9, m - 12, m + 12], seed: 31, people: 7, desk: m, lifts: 3, gates: 4, seats: [m - 18, m + 15], screen: ['ysx_board', m - 9.5], mirror: 1.1 });
      // the board that runs round the hall: rates in blue light
      k.detail(() => { for (let i = 0; i < 8; i++) f.pic('ysx_ticker', a + i * ((b - a) / 8), a + (i + 1) * ((b - a) / 8), 3.35, 3.95, -9.3, 1.5, 9.3); });
      f.letters('yeouido_ysx_square', m + 9, LOW + 0.34, 0.66, { col: rgb(96, 186, 196), d: 0.36, t: 0.1, night: 1.6, day: 0.25 });
      for (let i = 0; i <= 8; i++) { const u = a + ((b - a) * i) / 8; f.box('stone', u - 0.5, u + 0.5, 0, LOW, 0.05, 0.7, L(rgb(92, 84, 76), 1, 0.9)); }
      steps(f, m - 19, m + 19, 2, 0.1, 0.5, 0.7, rgb(150, 147, 140));
      k.detail(() => { f.wash(m - 19, m + 19, LOW - 0.1, 0.4, 0.06, rgb(130, 104, 70)); camera(f, m - 7.5, 5.6, 0.7), camera(f, m + 7.5, 5.6, 0.7); });
    } else {
      const w = (b - a) / 7;
      for (let i = 0; i < 7; i++) { const u = a + i * w; f.box('stone', u - 0.45, u + 0.45, 0, LOW, -0.3, 0.3, L(rgb(92, 84, 76), 1, 0.9)); if (i % 3 === 1) { f.rect('metal', u + 0.45, u + w - 0.45, 0, LOW, -0.1, L(rgb(70, 72, 74), 0.25, 0)); k.detail(() => { f.box('metal', u + w / 2 - 1.1, u + w / 2 + 1.1, 0.03, 2.4, -0.1, -0.02, L(rgb(96, 98, 100), 1.1, 0)), f.box('metal', u + w / 2 - 0.02, u + w / 2 + 0.02, 0.03, 2.4, -0.02, 0, L(DARK)); for (let y = 3; y < 5.6; y += 0.3) f.box('metal', u + 0.8, u + w - 0.8, y, y + 0.12, -0.1, 0.02, L(rgb(110, 112, 112))); }); } else fitOut(k, f, u + 0.45, u + w - 0.45, 0.06, 4, -0.2, i % 2 ? ['office'] : ['bank'], 40 + i), f.glass(u + 0.45, u + w - 0.45, 4, LOW, -0.2, { nu: 4, nv: 1, col: SMOKE }), k.detail(() => { for (let q = 0; q <= 4; q++) f.box('metal', u + 0.45 + ((w - 0.9) * q) / 4 - 0.03, u + 0.45 + ((w - 0.9) * q) / 4 + 0.03, 0, 4, -0.25, -0.12, L(DARK)); f.box('metal', u + 0.45, u + w - 0.45, 3.94, 4.06, -0.25, -0.1, L(DARK)); }); }
      f.box('stone', b - 0.45, b + 0.45, 0, LOW, -0.3, 0.3, L(rgb(92, 84, 76), 1, 0.9));
    }
  }
  // the name on the brim: towards the road at both ends, and round the corner
  const face = facing(out, -0.6, -0.8), side = facing(out, 0.8, -0.6), west = facing(out, -0.8, 0.6);
  face.letters('yeouido_ysx', 12, H - 2.85, 1.9, { col: SEA, d: 0.1, t: 0.25, night: 1.4, day: 0.1 }), face.letters('yeouido_ysx_ko', 19.6, H - 2.6, 1.35, { col: SEA, d: 0.1, t: 0.2, night: 1.3, day: 0.1 });
  for (const f of [side, west]) f.letters('yeouido_ysx', f.len / 2, H - 2.85, 1.9, { col: SEA, d: 0.1, t: 0.25, night: 1.4, day: 0.1 });
}

/** The tall slab: 30 x 49 m, 104 m, one square window to a bay; slots and the name along its head. */
export function exchangeTower(k: Kit) {
  const p = new Plan(k, [172.2, 3830.9], [148.1, 3849.5]), U = 30.2, V = 48.6, H = 103.8, FOOT = 8.4, TOP = H - 6, ring = notched(p, 0, U, -V, 0, 1.7), w = { w: 2.66, h: 4.5, pier: 1.28, band: 2.35, deep: 0.42, col: PALE, joint: [1.33, 1.12] as V2, glass: rgb(36, 45, 54), nu: 1, line: 0.05 };
  for (const f of k.faces(ring)) {
    if (f.len < 5) { f.rect('stone', 0, f.len, 0, H, 0, L(shade(PALE, 0.94), 1.33, 1.12)); continue; }
    const road = f.n[0] < -0.5 && f.n[1] < -0.5, west = f.n[0] < 0 && f.n[1] > 0, m = f.len / 2;
    punch(f, 0, f.len, FOOT, TOP, w);
    // slots of shade in the head, a blank course over them
    punch(f, 0, f.len, TOP, H - 1.6, { ...w, h: 9, pier: 1.5, band: 0.5, deep: 0.8, glass: rgb(34, 40, 46) }), f.rect('stone', 0, f.len, H - 1.6, H, 0, L(PALE, 1.33, 0.8));
    f.box('stone', 0, f.len, FOOT - 0.9, FOOT, -0.3, 0.16, L(shade(PALE, 0.95), 1.33, 0));
    if (road || west) {
      const n = Math.round(f.len / 5.3), b = f.len / n;
      for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * b - 0.65), Math.min(f.len, i * b + 0.65), 0, FOOT - 0.9, -0.5, 0.1, L(shade(PALE, 0.93), 1.3, 0.9));
      hall(f, 0.3, f.len - 0.3, 0.06, 5.6, { d: -0.5, deep: 7.6, open: [true, true], floor: rgb(150, 146, 140), wall: rgb(174, 168, 158), ceil: rgb(214, 210, 200), lights: 'lines', col: rgb(98, 102, 104), pane: 1.77, bars: [4], turn: road ? [m] : [], doors: road ? [m - 3.1, m + 3.1] : [b * 1.5, f.len - b * 1.5], seed: road ? 51 : 52, people: road ? 4 : 5, desk: road ? NaN : m, lifts: road ? 0 : 4, gates: road ? 0 : 5, seats: road ? [] : [b * 2.6], mirror: 1.1 });
      f.glass(0.3, f.len - 0.3, 5.7, FOOT - 0.9, -0.5, { nu: Math.round(f.len / 1.77), nv: 1, col: rgb(58, 70, 80) });
      if (road) canopy(f, m - 5.4, m + 5.4, 4.4, 3.4, rgb(150, 154, 154), { d: 0.1 });
    } else {
      f.rect('stone', 0, f.len, 0, FOOT - 0.9, 0, L(shade(PALE, 0.9), 1.33, 0.9));
      const n = Math.round(f.len / 5.3), b = f.len / n;
      k.detail(() => { for (let i = 0; i < n; i++) { const u = i * b + 1; if (i % 3 === 1) { f.box('metal', u, u + b - 2, 0.02, 3.4, -0.1, 0.05, L(rgb(136, 140, 142), 0, 0.14)), f.box('metal', u - 0.1, u + b - 1.9, 3.4, 3.6, 0, 0.3, L(DARK)); } else { f.box('metal', u, u + b - 2, 2.2, 5, 0, 0.06, L(rgb(96, 100, 102), 0, 0.12)); } } f.box('metal', 0.6, 0.72, 0, 7, 0.05, 0.17, L(rgb(150, 152, 150))); camera(f, f.len / 2, 5.4, 0.02); });
    }
    k.detail(() => f.wash(0.2, f.len - 0.2, 0.2, 5, 0.1, rgb(84, 76, 62)));
  }
  top(k, ring, H, 1.5, PALE), roofKit(p, 3, 27, -46, -18, H - 1.5, 9, rgb(176, 178, 174));
  const c = p.xz(15, -10); pad(k, c, 5.4, H + 1.2, p.yaw); k.detail(() => { for (const a of [-5, 5]) for (const b of [-5, 5]) { const q = p.xz(15 + a, -10 + b); k.tube('metal', q[0], q[1], 0.16, H - 1.5, H + 0.7, L(STEEL), 8); } const g = p.xz(24, -40); crane(k, g[0], H - 1.5, g[1], [p.t[0], p.t[1]], 9, 8); });
  for (const f of k.faces(ring)) if (f.len > 5 && f.n[1] < 0) f.letters('yeouido_ysx', f.len - 7.6, H - 1.05, 2.9, { col: SEA, d: -0.3, t: 0.35, night: 1.5, day: 0.1, ms: 'metal' });
}

/** The broad slab to the north, 60 m, and its low hall with the green roof: cream stone, windows of green glass, one glazed slot down its long side. */
export function exchangeNorth(k: Kit) {
  const p = new Plan(k, [232.5, 3719.3], [272.3, 3770.7]), W = 65, D = 24.9, H = 60, FOOT = 6.6, CREAM = rgb(194, 190, 176), GREEN = rgb(64, 104, 96), ring = p.rect(0, W, -D, 0);
  const win = { w: 2.7, h: 3.7, pier: 1.34, band: 1.95, deep: 0.3, col: CREAM, joint: [1.35, 0.92] as V2, glass: GREEN, line: 0.05 };
  for (const f of k.faces(ring)) {
    const long = f.len > 40, west = long && f.n[1] > -0.5 && f.n[0] < 0, slot = long ? (west ? 46 : W - 46) : 0, parts: V2[] = long ? [[0, slot - 3.4], [slot + 3.4, f.len]] : [[0, f.len]];
    for (const [a, b] of parts) punch(f, a, b, FOOT, H - 3.2, win), f.rect('stone', a, b, H - 3.2, H, 0, L(CREAM, 1.35, 1));
    if (long) { curtain(f, slot - 3.4, slot + 3.4, FOOT, H - 0.6, -0.5, { w: 1.7, h: 1.85, col: GREEN, fin: [0.1, 0.16], rail: [0.1, 0.1], finCol: rgb(170, 176, 172) }); for (const s of [-1, 1]) { const u = slot + s * 3.4, q = [f.at(u, FOOT, s < 0 ? 0 : -0.5), f.at(u, FOOT, s < 0 ? -0.5 : 0), f.at(u, H, s < 0 ? -0.5 : 0), f.at(u, H, s < 0 ? 0 : -0.5)] as const; k.quad('stone', ...q, L(CREAM, 1, 1)); } }
    f.box('stone', 0, f.len, FOOT - 1, FOOT, -0.4, 0.2, L(shade(CREAM, 0.94), 1.35, 0));
    const n = Math.max(3, Math.round(f.len / 5.4)), b = f.len / n;
    for (let i = 0; i <= n; i++) f.box('stone', Math.max(0, i * b - 0.5), Math.min(f.len, i * b + 0.5), 0, FOOT - 1, -0.4, 0.1, L(shade(CREAM, 0.9), 1, 0.9));
    if (f.n[0] < 0) for (let i = 0; i < n; i++) { const a = i * b + 0.5, c = (i + 1) * b - 0.5, door = i === Math.floor(n / 2); fitOut(k, f, a, c, 0.06, 4.3, -0.36, door ? ['lobby'] : i % 3 ? ['office'] : ['bank'], 70 + i * 3), f.glass(a, c, 4.3, FOOT - 1, -0.36, { nu: 3, nv: 1, col: GREEN }), k.detail(() => { for (let q = 0; q <= 3; q++) f.box('metal', a + ((c - a) * q) / 3 - 0.03, a + ((c - a) * q) / 3 + 0.03, 0, 4.3, -0.42, -0.28, L(rgb(120, 124, 122))); f.box('metal', a, c, 4.24, 4.36, -0.42, -0.26, L(rgb(120, 124, 122))), f.box('metal', a, c, 0.02, 0.14, -0.42, -0.28, L(DARK)); }); if (door) canopy(f, a - 1.5, c + 1.5, 4.2, 2.8, rgb(160, 164, 160), { d: 0.1 }); }
    else for (let i = 0; i < n; i++) f.rect('metal', i * b + 0.5, (i + 1) * b - 0.5, 0, FOOT - 1, -0.3, L(i % 2 ? rgb(120, 122, 118) : rgb(150, 150, 142), 0, 0.3));
    k.detail(() => f.wash(0.3, f.len - 0.3, 0.2, 4.4, 0.12, rgb(80, 74, 60)));
  }
  top(k, ring, H, 1.3, CREAM, rgb(104, 128, 100)), roofKit(p, 4, 30, -20, -4, H - 1.3, 14);
  pad(k, p.xz(50, -12.4), 6.2, H + 0.4, p.yaw, true, rgb(110, 146, 108));
  // the low hall between it and the exchange
  const low: V2[] = [[260.8, 3802.3], [294.2, 3774.9], [284, 3761.7], [272.3, 3770.7], [271.1, 3769.1], [248.4, 3786.4]];
  for (const f of k.faces(low)) { f.rect('stone', 0, f.len, 0, 12, 0, L(CREAM, 1.8, 1)); if (f.len > 10) for (const y of [2, 7]) { punch(f, 1.5, f.len - 1.5, y - 0.8, y + 3, { w: 2.4, h: 9, pier: 0.5, band: 0.3, deep: 0.3, col: CREAM, glass: GREEN }); } }
  top(k, low, 12, 0.9, CREAM, rgb(88, 130, 96));
}

/** Two horns rising out of one ring of bronze: what stands on the plaza (not the beast of the photographs, which is somebody's work). */
function horns(k: Kit, c: V2, yaw: number) {
  k.box('stone', c[0], 0, c[1], 1.9, 0.35, 1.3, yaw, L(rgb(108, 62, 54), 1.2, 0)), k.box('stone', c[0], 0.35, c[1], 1.55, 0.12, 1, yaw, L(rgb(74, 72, 70), 1, 0));
  const C = Math.cos(yaw), S = Math.sin(yaw), G = 8, N = 16, at = (s: number, t: number): [V3, number] => { const a = -1.35 + t * 2.75; return [[c[0] + C * s * (0.25 + 1.15 * Math.cos(a)) - S * 0.3 * s * t, 1.75 + 1.3 * Math.sin(a) + 0.5 * t, c[1] - S * s * (0.25 + 1.15 * Math.cos(a)) - C * 0.3 * s * t], 0.36 * (1 - t) ** 0.7 + 0.02]; };
  for (const s of [-1, 1]) { let o: V3[] | null = null; for (let i = 0; i <= N; i++) { const [q, r] = at(s, i / N), [q2] = at(s, (i + 0.5) / N), d = [q2[0] - q[0], q2[1] - q[1], q2[2] - q[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), e: V3 = [-S, 0, -C], g: V3 = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]]; const ring = Array.from({ length: G }, (_, j): V3 => { const a = (j / G) * 6.2832; return [q[0] + r * (e[0] * Math.cos(a) + g[0] * Math.sin(a)), q[1] + r * (e[1] * Math.cos(a) + g[1] * Math.sin(a)), q[2] + r * (e[2] * Math.cos(a) + g[2] * Math.sin(a))]; }); if (o) for (let j = 0; j < G; j++) k.quad('metal', o[j], o[(j + 1) % G], ring[(j + 1) % G], ring[j], L(shade(rgb(74, 116, 100), 0.85 + 0.3 * ((j * 7 + i) % 3) * 0.5))); o = ring; } }
}
/** The garden: beds of pines left and right, the pale plaza with its bronze, the wall with the name at the gate, the guards' booth, the tall sign. */
export function exchangeYard(k: Kit) {
  const p = front(k), R = (a: number, b: number, c: number, d: number) => p.rect(a, b, c, d), lines: [V2, V2][] = [];
  for (let u = 9; u < 48; u += 3) lines.push([p.xz(u, 2), p.xz(u, 40)]);
  paving(k, R(6, 48, 1, 41), rgb(160, 158, 152), 0.9, { lines, col: rgb(132, 130, 126), w: 0.3 }), paving(k, R(20, 31, 41, 53), rgb(120, 118, 114), 0.4);
  bed(k, R(-16, 3, 5, 24), { seed: 3, pines: [7.5, 6.4, 8, 6.8, 7.2], col: rgb(166, 160, 150), h: 0.5, dense: 0.5 }), bed(k, R(-16, 3, 27, 41), { seed: 8, pines: [7, 8.2, 6.5], col: rgb(166, 160, 150), h: 0.5, dense: 0.5 });
  bed(k, R(51, 69, 5, 24), { seed: 12, pines: [7.8, 6.6, 8.4, 7], col: rgb(166, 160, 150), h: 0.5, dense: 0.5 }), bed(k, R(51, 69, 27, 41), { seed: 17, pines: [7.2, 6.2, 8], col: rgb(166, 160, 150), h: 0.5, dense: 0.5 });
  horns(k, p.xz(36, 22), p.yaw + 0.3);
  // the gate: a curved kerb of rough stone with a hedge, the wall with the name, the lattice fence in dark blue on both sides
  for (const [a, b, s] of [[32, 44, 1], [7, 19, 0]] as const) { bed(k, R(a, b, 47.2, 49.6), { seed: 21 + s, h: 0.75, col: rgb(150, 142, 130), dense: 1.6 }); nameWall(k, p.xz(a + 0.6, 46.2), p.xz(b - 0.6, 46.2), 2.1, 0.45, rgb(158, 154, 148), (f) => { if (s) f.letters('yeouido_ysx', 4, 0.95, 0.7, { col: rgb(48, 112, 132), d: 0.01, t: 0.06, night: 0.9, day: 0.05 }), f.letters('yeouido_ysx_ko', 7.9, 1, 0.5, { col: rgb(48, 112, 132), d: 0.01, t: 0.05, night: 0.9, day: 0.05 }); }); }
  const fence = (a: number, b: number) => { const f = new Face(k, p.xz(a, 47), p.xz(b, 47)), c = L(rgb(38, 52, 96)), n = Math.round(f.len / 2.4), w = f.len / n; for (let i = 0; i <= n; i++) f.box('metal', i * w - 0.08, i * w + 0.08, 0, 1.75, -0.08, 0.08, c, true); k.detail(() => { for (let i = 0; i < n; i++) for (const [x0, y0, x1, y1] of [[0, 0.25, 1, 0.3], [0, 1.5, 1, 1.55], [0.33, 0.3, 0.36, 1.5], [0.64, 0.3, 0.67, 1.5], [0, 0.62, 0.36, 0.67], [0.64, 0.62, 1, 0.67], [0.33, 0.95, 0.67, 1], [0, 1.18, 0.36, 1.23], [0.64, 1.18, 1, 1.23]]) f.box('metal', i * w + x0 * w, i * w + x1 * w, y0, y1, -0.03, 0.03, c, true); }); };
  fence(-16, 6), fence(45, 69);
  // the booth and its barriers
  const B = p.rect(16.6, 19, 42.6, 45); for (const f of k.faces(B)) { f.rect('metal', 0, f.len, 0, 0.9, 0, L(rgb(150, 154, 154), 0.8, 0)), f.pane(0, f.len, 0.9, 2.3, 0, 0.12, 1.1); f.box('metal', 0, f.len, 2.3, 2.75, -0.1, 0.25, L(rgb(190, 192, 190))); for (const u of [0.05, f.len - 0.05]) f.box('metal', u - 0.05, u + 0.05, 0, 2.3, -0.05, 0.05, L(rgb(180, 182, 180))); }
  k.cap('metal', B, 2.76, L(rgb(170, 174, 172))), k.cap('inn', B, 0.1, { col: rgb(120, 116, 110), aux: [0, 1, 1] });
  k.detail(() => { const g = p.xz(17.8, 43.8); k.box('inn', g[0], 0.1, g[1], 0.7, 0.9, 0.3, p.yaw, { col: rgb(140, 110, 80), aux: [0, 1, 1] }); for (const [u, s] of [[20.4, 1], [30.6, -1]] as const) { const q = p.xz(u, 44.6); k.box('metal', q[0], 0, q[1], 0.22, 1.05, 0.22, p.yaw, L(rgb(196, 160, 74))); for (let i = 0; i < 6; i++) k.bar('metal', p.p(u + s * i * 0.75, 0.95, 44.6), p.p(u + s * (i + 1) * 0.75, 0.95, 44.6), 0.09, 0.06, L(i % 2 ? rgb(176, 58, 46) : rgb(212, 210, 202))); } const q = p.xz(31.6, 45.4); k.tube('metal', q[0], q[1], 0.12, 0, 2, L(rgb(130, 132, 130)), 8), k.tube('face', q[0], q[1], 0.16, 2, 2.4, { col: rgb(186, 52, 40), aux: [0.1, 1.4, 0] }, 10); });
  // the tall sign: a three-sided blade tapering up, sea green, white edges
  { const c = p.xz(56, 45.2), y1 = 11.5, r = (t: number) => 1.15 - 0.42 * t, a0 = -p.yaw + 2.6, P = (i: number, t: number): V3 => [c[0] + Math.cos(a0 + i * 2.0944) * r(t), 0.3 + (y1 - 0.3) * t, c[1] + Math.sin(a0 + i * 2.0944) * r(t)]; k.tube('stone', c[0], c[1], 1.7, 0, 0.3, L(rgb(140, 136, 130)), 18); for (let i = 0; i < 3; i++) { const a = P(i + 1, 0), b = P(i, 0), e = P(i, 1), d = P(i + 1, 1); k.quad('metal', a, b, e, d, L(SEA, 0, 2.3)); k.bar('metal', b, e, 0.13, 0.13, L(rgb(208, 210, 206))); const f = new Face(k, [a[0], a[2]], [b[0], b[2]]); f.letters('yeouido_ysx', f.len / 2, 9.6, 0.5, { col: rgb(214, 218, 214), d: -0.19, t: 0.06, night: 1.4, day: 0.15 }), f.letters('yeouido_ysx_ko', f.len / 2, 8.3, 0.62, { col: rgb(214, 218, 214), d: -0.13, t: 0.13, night: 1.4, day: 0.15, down: 1.35 }); } cap3(k, 'metal', [P(0, 1), P(1, 1), P(2, 1)], [0, 1, 0], L(rgb(208, 210, 206))); }
  poles(k, p.xz(10, 30), p.xz(10, 38), 3, 12);
  k.detail(() => { for (const [u, v] of [[8, 14], [46, 14], [8, 27], [46, 34]]) { const q = p.xz(u, v); post(k, q[0], q[1], 5.5, p.yaw + (u > 20 ? Math.PI : 0)); } for (const v of [9, 15, 29, 34]) bench(k, p.xz(4.2, v), p.xz(4.2, v + 2), { wood: true, w: 0.46 }), bench(k, p.xz(49.8, v), p.xz(49.8, v + 2), { wood: true, w: 0.46 }); racks(k, p.xz(52, 2.4), p.xz(60, 2.4), 9); bollards(k, p.xz(21, 52.4), p.xz(30, 52.4), 5); const f = new Face(k, p.xz(14.5, 41.6), p.xz(11.5, 41.6)); f.box('metal', 0, 3, 0.9, 2.5, -0.1, 0, L(rgb(44, 84, 132)), true), f.pic('ysx_map', 0.1, 2.9, 1, 2.4, 0.01, 0.1, 0, 'sign'); for (const u of [0.3, 2.7]) f.box('metal', u - 0.05, u + 0.05, 0, 0.9, -0.1, 0, L(STEEL), true); });
}
