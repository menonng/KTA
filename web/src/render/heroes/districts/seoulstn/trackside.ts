// Over and beside the tracks of 서울역: the floor between the hall's glass and the stairs (kiosks, boards, lifts, tiers of seats), the
// stairs and moving stairs to six platforms, the platforms' own things, ballast and rails under the great roof, two trains that stand.
import { Face, rgb, rng, shade, type Kit, type Look, type RGB, type V2, type V3 } from '../../kit';
import { bench } from '../itaewon/extras';
import { trains, wayOver } from './hallin';
import { BRIDGE, BX0, BX1, DOWN, EDGE, FLOOR, FOOT, LX, ONBRIDGE, PF, PFEND, PFY, STEPW, TRAINS } from './inplan';
import { BLUE, DARK, INK, STEEL, WHITE, WOOD, g, person, pick, pool, sh, sheet, type Rnd } from './insides';
import { L, every, rail } from './parts';
import { escalator } from './station';

const PALE = L(rgb(182, 186, 186)), TILE = L(rgb(116, 114, 109), 0.6, 0.6), YEL = rgb(138, 112, 64), up = (p: V2, y: number): V3 => [p[0], y, p[1]];
const both = (k: Kit, x0: number, x1: number, z: number, put: (f: Face, s: number) => void) => { put(new Face(k, [x0, z], [x1, z]), 0), put(new Face(k, [x1, z], [x0, z]), 1); };
const num = (n: string) => `seoulstn_in_t${n}`;

/** What of it is seen from afar (part of the deck): the floor, its edge, the glazed roof between the hall and the great one. */
export function bridge(k: Kit) {
  k.cap('stone', BRIDGE, FLOOR, TILE), k.cap('conc', BRIDGE, FLOOR - 0.9, L(rgb(120, 120, 116), 3, 3), true);
  for (const f of k.faces(BRIDGE)) if (f.len > 3) f.rect('conc', 0, f.len, FLOOR - 0.9, FLOOR, 0, L(rgb(160, 160, 154), 3, 0));
  const north = BRIDGE.slice(1, -1), z = 384.4, y = 11.35, sheetL = L(rgb(104, 109, 114), 0.6, 0);
  for (let i = 0; i + 1 < north.length; i++) { const a = north[i], b = north[i + 1]; if (b[0] - a[0] < 0.05) continue; const glass = i % 4 === 1 || i % 4 === 2, q = [up(a, y), up(b, y), [b[0], y, z] as V3, [a[0], y, z] as V3]; if (glass && z - a[1] > 1) { k.quad('pane', q[0], q[1], q[2], q[3], { col: [1, 1, 1], aux: [0.3, 1, 0] }), k.quad('pane', q[3], q[2], q[1], q[0], { col: [1, 1, 1], aux: [0.3, 1, 0] }); } else k.quad('metal', q[3], q[2], q[1], q[0], sheetL); k.bar('metal', [a[0], y - 0.3, a[1]], [a[0], y - 0.3, z], 0.16, 0.5, PALE); }
  k.bar('metal', [BX0, y - 0.3, z], [BX1, y - 0.3, z], 0.3, 0.7, PALE);
  for (const x of every(BX0 + 2, BX1 - 2, 6)) k.tube('metal', x, z - 0.6, 0.22, FLOOR, y - 0.4, PALE, 10);
}

/** The floor over the tracks. */
export function overTracks(k: Kit) {
  const R = rng(661), y = FLOOR, CASE = g(rgb(62, 66, 74), 0.2), names = ['seoulstn_in_meal', 'seoulstn_in_hodu', 'seoulstn_in_fish', 'seoulstn_in_kim'];
  let n = 0;
  k.detail(() => {
    for (const [x, z, hx, hz, h, what] of ONBRIDGE) {
      const sides = (b0: number, b1: number, l: Look) => k.ring('inn', [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]], y + b0, y + b1, l);
      if (what === 0) { // a dark kiosk with a low gable: cases and a counter to the front, its name, bills of fare to both sides
        const id = names[n++ % 4]; sides(0, 0.9, CASE), both(k, x - hx, x + hx, z + hz, () => 0);
        const f = new Face(k, [x + hx, z - hz], [x - hx, z - hz]), b = new Face(k, [x - hx, z + hz], [x + hx, z + hz]), w = hx * 2;
        for (const q of [f, b]) { q.box('inn', 0, 1.1, y, y + h, -0.1, 0, CASE), q.box('inn', w - 1.1, w, y, y + h, -0.1, 0, CASE), q.rect('face', 0.2, 0.9, y + 1, y + 2.3, 0.01, sh(pick(R, [rgb(150, 74, 50), rgb(186, 156, 96), rgb(70, 88, 120)]), 0.4, 0.85)), q.rect('face', w - 0.9, w - 0.2, y + 1, y + 2.3, 0.01, sh(pick(R, [rgb(150, 74, 50), rgb(186, 156, 96), rgb(96, 60, 52)]), 0.4, 0.85)), q.box('face', 0, w, y + h - 0.5, y + h, -0.1, 0.1, sh(rgb(44, 46, 52), 0.3, 0.5), true), q.letters(id, w / 2, y + h - 0.4, 0.34, { col: rgb(224, 218, 200), d: 0.11, t: 0.02, day: 0.6, night: 1.15 }); }
        f.box('inn', 1.1, w - 1.1, y + 0.9, y + 1, -0.6, 0.12, g(rgb(150, 112, 78), 0.24), true), b.rect('inn', 1.1, w - 1.1, y + 0.9, y + h, -0.02, CASE);
        f.pic('menu', 1.3, w / 2 - 0.1, y + 1.95, y + 2.4, -0.3, 0.8, 1), f.pic('menu', w / 2 + 0.1, w - 1.3, y + 1.95, y + 2.4, -0.3, 0.8, 1), f.rect('inn', 1.1, w - 1.1, y + 1, y + 2.4, -hz * 1.4, g(rgb(190, 176, 150), 0.45)), f.rect('inn', 1.1, w - 1.1, y + 2.38, y + 2.4, 0, CASE), sheet(k, f.at(1.1, y + 2.4, 0), f.at(1.1, y + 2.4, -2.8), f.at(w - 1.1, y + 2.4, -2.8), f.at(w - 1.1, y + 2.4, 0), g(rgb(206, 200, 186), 0.5), 3000);
        for (let u = 1.3; u < w - 1.5; u += 0.3) f.box('inn', u, u + 0.22, y + 1, y + 1.08 + R() * 0.12, -0.5, -0.15, g(pick(R, [rgb(196, 150, 90), rgb(206, 196, 170), rgb(150, 70, 54), rgb(96, 116, 76)]), 0.35)); f.pane(1.1, w - 1.1, y + 1, y + 1.45, 0.02, 0.04, 0.8);
        person(k, f.at(w * 0.35, y, -1.1), Math.PI, R), person(k, f.at(w * 0.62, y, 0.75), 0, R), person(k, f.at(w * 0.7, y, 1.5), 0.3, R);
        const r0 = y + h, r1 = y + h + 0.7; k.quad('metal', [x - hx - 0.2, r0, z - hz - 0.3], [x - hx - 0.2, r1, z], [x + hx + 0.2, r1, z], [x + hx + 0.2, r0, z - hz - 0.3], L(rgb(60, 64, 70), 0.5, 0)), k.quad('metal', [x + hx + 0.2, r0, z + hz + 0.3], [x + hx + 0.2, r1, z], [x - hx - 0.2, r1, z], [x - hx - 0.2, r0, z + hz + 0.3], L(rgb(60, 64, 70), 0.5, 0));
        for (const s of [-1, 1]) { const e = new Face(k, [x + s * hx, z - s * hz], [x + s * hx, z + s * hz]); e.rect('inn', 0, e.len, y, y + h, 0, CASE), e.plate('inn', [[0, y + h], [e.len, y + h], [hz, r1]], -0.02, 0, CASE, CASE, 'inn'); }
      } else if (what === 1) { // the booth that tells of trains: white and blue, glass all round
        const q: V2[] = [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]]; for (const f of k.faces(q)) { f.rect('inn', 0, f.len, y, y + 1, 0, g(WHITE, 0.3)), f.rect('inn', 0, f.len, y + 0.25, y + 0.7, 0.01, g(rgb(44, 84, 150), 0.3)), f.pane(0, f.len, y + 1, y + 2.2, 0, 0.05, 1), f.box('face', 0, f.len, y + 2.2, y + 2.7, -0.1, 0.1, sh(rgb(40, 74, 134), 0.35, 0.7)), f.letters('seoulstn_in_info', f.len / 2, y + 2.34, 0.25, { col: rgb(220, 222, 226), d: 0.105, t: 0, day: 0.5, night: 1.1 }); for (const u of [0.04, f.len - 0.04]) f.box('inn', u - 0.04, u + 0.04, y + 1, y + 2.2, -0.04, 0.03, g(WHITE, 0.3)); }
        k.cap('inn', q, y + 2.72, g(WHITE, 0.2)), k.cap('inn', q, y + 2.2, g(rgb(210, 208, 200), 0.6), true), person(k, [x - 0.4, y, z], Math.PI, R), person(k, [x + 0.5, y, z - 2.5], 0, R);
      } else if (what === 2) { // a lift in glass and steel, its number boards
        const q: V2[] = [[x - hx, z - hz], [x + hx, z - hz], [x + hx, z + hz], [x - hx, z + hz]]; for (const f of k.faces(q)) { f.rect('pane', 0, f.len, PFY, y + h, 0, { col: [1, 1, 1], aux: [0.25, 1.2, 0] }); for (const u of [0.05, f.len - 0.05]) f.box('metal', u - 0.06, u + 0.06, PFY, y + h, -0.06, 0.06, L(rgb(120, 140, 140))); for (const t of [0, 2.3, h - 0.1]) f.box('metal', 0, f.len, y + t, y + t + 0.12, -0.05, 0.07, L(rgb(120, 140, 140))); if (f.n[1] < -0.5) { f.box('metal', 0.5, f.len - 0.5, y, y + 2.1, -0.02, 0.05, L(rgb(168, 172, 174), 1, 0)), f.box('metal', f.len / 2 - 0.01, f.len / 2 + 0.01, y, y + 2.1, 0.05, 0.06, L(DARK)), f.box('metal', f.len - 0.4, f.len - 0.25, y + 0.95, y + 1.25, 0.06, 0.1, L(STEEL)); } }
        k.cap('metal', q, y + h, L(rgb(96, 104, 106)));
      } else if (what === 3) { // three broad steps of timber to sit on
        for (let i = 0; i < 3; i++) k.block('inn', [[x - hx, z - hz + i], [x + hx, z - hz + i], [x + hx, z + hz], [x - hx, z + hz]], y, y + (i + 1) * 0.43, g(shade(rgb(134, 100, 70), 1 - i * 0.05), 0.18)); for (let i = 0; i < 8; i++) { const r = i % 3; person(k, [x - hx + 0.6 + i * 0.88, y + (r + 1) * 0.43 + 0.03, z - hz + r + 0.45], Math.PI, R, true); if (i % 2) k.box('inn', x - hx + 1 + i * 0.88, y + 0.02, z - hz - 0.4, 0.2, 0.62, 0.13, 0.2, g(pick(R, [rgb(40, 92, 96), rgb(176, 170, 160), rgb(186, 156, 62), rgb(60, 62, 68)]), 0.2)); }
      } else if (what === 4) bench(k, new Face(k, [x + hx, z], [x - hx, z]), 0, hx * 2, 0.2, y);
      else { // the numbers of the tracks on a tall blue board beside each stair
        const t = PF.find(([a, b]) => Math.abs((a + b) / 2 - 3.9 - x) < 0.1)![2].split('·'); both(k, x - hx, x + hx, z, (f) => { const w = f.len; f.box('face', 0, w, y + 0.9, y + h, 0, 0.1, sh(rgb(40, 62, 116), 0.35, 0.7)), f.letters(num(t[1]), w / 2, y + 2.45, 0.5, { col: rgb(222, 224, 228), d: 0.105, t: 0, day: 0.5, night: 1.1 }), f.letters(num(t[0]), w / 2, y + 1.75, 0.5, { col: rgb(222, 224, 228), d: 0.105, t: 0, day: 0.5, night: 1.1 }), f.letters('seoulstn_in_go', w / 2, y + 1.35, 0.17, { col: rgb(222, 224, 228), d: 0.105, t: 0, day: 0.5, night: 1.1 }), f.box('inn', w / 2 - 0.06, w / 2 + 0.06, y, y + 0.9, 0, 0.06, g(STEEL)); });
      }
    }
    // ---- the heads of the stairs: rails, posts with their lamps, signs hung over them, yellow studs; boards of trains over the floor
    let x0 = BX0 + 0.1; const edge = new Face(k, [BX1, EDGE - 0.1], [BX0, EDGE - 0.1]), at = (x: number) => BX1 - x;
    for (const [a, b, t] of PF) {
      const m = (a + b) / 2, s = LX + 0.8, [p, q] = t.split('·'); rail(edge, at(m - s), at(x0), y, 0, 1.1, L(STEEL), 1.4), (x0 = m + s);
      for (const e of [-s, -STEPW - 0.25, STEPW + 0.25, s]) k.box('inn', m + e, y, EDGE - 0.9, 0.09, 1.15, 0.09, 0, g(STEEL, 0.25)), k.box('lamp', m + e, y + 0.85, EDGE - 1, 0.05, 0.12, 0.02, 0, { col: e < 0 ? rgb(120, 200, 130) : rgb(210, 90, 70) });
      both(k, m - 2, m + 2, EDGE - 1.2, (f, i) => { f.box('face', 0, 4, y + 3.15, y + 3.75, 0, 0.08, sh(rgb(40, 62, 116), 0.4, 0.75)), f.letters('seoulstn_in_go', 2, y + 3.33, 0.25, { col: rgb(220, 222, 228), d: 0.085, t: 0, day: 0.5, night: 1.1 }); for (const [u, id] of [[0.55, i ? q : p], [3.45, i ? p : q]] as const) f.letters(num(id), u, y + 3.28, 0.36, { col: rgb(220, 222, 228), d: 0.085, t: 0, day: 0.5, night: 1.1 }); });
      for (const e of [-1.7, 1.7]) k.bar('inn', [m + e, y + 3.75, EDGE - 1.2], [m + e, 10.6, EDGE - 1.2], 0.05, 0.05, g(STEEL));
      k.cap('stone', [[m - s, EDGE - 1.9], [m + s, EDGE - 1.9], [m + s, EDGE - 1.55], [m - s, EDGE - 1.55]], y + 0.012, L(YEL, 0.3, 0.3));
      const f = new Face(k, [m + 1.9, 398], [m - 1.9, 398]), bk = new Face(k, f.b, f.a); for (const [e, i] of [[f, 0], [bk, 1]] as const) trains(e, 1.9, y + 3.3, 3.2, 1.35, 0.12, m + i); for (const u of [0.6, 3.2]) k.bar('inn', f.at(u, y + 4.6), f.at(u, 10.6), 0.05, 0.05, g(STEEL));
    }
    rail(edge, at(BX1 - 0.1), at(x0), y, 0, 1.1, L(STEEL), 1.4);
    for (const x of [3970, 4035]) { const f = new Face(k, [x - 5, 383], [x + 5, 383]); wayOver(f, 5, y + 2.9, 3.6, 0.1, true), k.bar('inn', f.at(3.6, y + 3.4), f.at(3.6, 11), 0.05, 0.05, g(STEEL)), k.bar('inn', f.at(6.4, y + 3.4), f.at(6.4, 11), 0.05, 0.05, g(STEEL)); }
    for (const [a, b, c, d] of [[3940, 4056, 394.9, 395.2], [3965.4, 3965.7, 377, 395], [4038.4, 4038.7, 372, 395]] as const) k.cap('stone', [[a, c], [b, c], [b, d], [a, d]], y + 0.012, L(YEL, 0.3, 0.3)); for (const [a, b] of PF) { const m = (a + b) / 2; k.cap('stone', [[m - 2.2, 395], [m - 1.9, 395], [m - 1.9, EDGE - 1.9], [m - 2.2, EDGE - 1.9]], y + 0.012, L(YEL, 0.3, 0.3)); }
    // glass screens at both ends, machines along them
    for (const [x, z0, z1] of [[BX0, BRIDGE[1][1], EDGE], [BX1, EDGE, BRIDGE[BRIDGE.length - 2][1]]] as const) { const f = new Face(k, [x, z0], [x, z1]), b = new Face(k, f.b, f.a); for (const q of [f, b]) q.pane(0, q.len, y + 0.1, y + 2.6, 0, 0.1, 1), q.box('metal', 0, q.len, y, y + 0.12, -0.05, 0.05, PALE), q.box('metal', 0, q.len, y + 2.55, y + 2.65, -0.05, 0.05, PALE); for (const u of every(0, f.len, Math.round(f.len / 2))) f.box('metal', u - 0.04, u + 0.04, y, y + 2.6, -0.06, 0.06, PALE, true); }
    for (let i = 0; i < 16; i++) { const p = [3943 + R() * 110, y, 393 + R() * 6] as V3; person(k, p, R() * 6.28, R); if (R() < 0.6) k.box('inn', p[0] + 0.45, y + 0.05, p[2], 0.2, 0.62, 0.14, R() * 3, g(pick(R, [rgb(40, 92, 96), rgb(176, 170, 160), rgb(54, 60, 92), rgb(150, 66, 56)]), 0.2)); }
  });
  k.detail(() => { for (let x = BX0 + 6; x < BX1; x += 12) for (const z of [390, 403, 414]) k.box('lamp', x, 10.5, z, 0.22, 0.12, 0.22, 0, { col: rgb(255, 250, 238) }, true), pool(k, x, y + 0.03, z, 8.5, rgb(150, 146, 134)); });
}

/** A train that stands: its middle line, from its nose to the far end; livery 0 pale and blue, 1 grey and red. */
function train(k: Kit, x: number, z0: number, z1: number, kind: number) {
  const y = PFY - 0.75, S: V2[] = [[1.28, 0], [1.44, 0.55], [1.46, 1.75], [1.4, 2.5], [1.1, 3.05], [0.55, 3.3], [0, 3.36]], C = kind ? [rgb(90, 92, 96), rgb(90, 92, 96), rgb(56, 58, 62), rgb(112, 50, 48), rgb(112, 50, 48), rgb(120, 122, 124)] : [rgb(186, 188, 186), rgb(50, 68, 106), rgb(170, 172, 170), rgb(174, 176, 174), rgb(176, 178, 178), rgb(160, 163, 164)], car = 18.9;
  const ring = (za: number, zb: number, sa: [number, number], sb: [number, number]) => { for (const s of [-1, 1]) for (let i = 0; i + 1 < S.length; i++) { const V = (p: V2, z: number, q: [number, number]): V3 => [x + s * p[0] * q[0], y + p[1] * q[1], z], q = [V(S[i], za, sa), V(S[i], zb, sb), V(S[i + 1], zb, sb), V(S[i + 1], za, sa)]; if (s > 0) q.reverse(); k.quad('metal', q[0], q[1], q[2], q[3], L(C[i])); } };
  // the nose: five rings, a dark screen, lamps
  const N: [number, number, number][] = [[0, 0.3, 0.34], [0.7, 0.62, 0.5], [1.9, 0.84, 0.66], [3.6, 0.96, 0.9], [5.2, 1, 1]];
  for (let i = 0; i + 1 < N.length; i++) ring(z0 + N[i][0], z0 + N[i + 1][0], [N[i][1], N[i][2]], [N[i + 1][1], N[i + 1][2]]);
  { const f = new Face(k, [x + 0.4, z0], [x - 0.4, z0]); f.rect('metal', 0, 0.8, y, y + 1.14, 0, L(C[1])), k.quad('glass', [x + 0.95, y + 2.02, z0 + 2.1], [x - 0.95, y + 2.02, z0 + 2.1], [x - 0.62, y + 3.02, z0 + 3.7], [x + 0.62, y + 3.02, z0 + 3.7], { col: rgb(24, 30, 36), aux: [0.02, 0.02, -1] }); for (const s of [-1, 1]) k.box('lamp', x + s * 0.72, y + 0.95, z0 + 0.62, 0.14, 0.1, 0.1, 0, { col: rgb(255, 250, 230) }); }
  for (let z = z0 + 5.2, c = 0; z < z1 - 2; z += car, c++) {
    const e = Math.min(z + car - 0.5, z1); ring(z, e, [1, 1], [1, 1]), k.box('metal', x, y + 0.1, e + 0.25, 1.2, 3, 0.26, 0, L(DARK)), k.box('metal', x, y - 0.5, (z + e) / 2, 1.2, 0.5, (e - z) / 2 - 0.6, 0, L(rgb(52, 54, 56)));
    for (const s of [-1, 1]) { const f = s > 0 ? new Face(k, [x + 1.47, e], [x + 1.47, z]) : new Face(k, [x - 1.47, z], [x - 1.47, e]), w = f.len; f.rect('glass', 2.2, w - 2.2, y + 1.55, y + 2.25, 0.005, { col: rgb(26, 32, 38), aux: [0.02, 0.02, -1] });
      k.detail(() => { for (let u = 2.2; u < w - 2.2; u += 1.9) f.rect('face', u + 0.1, u + 1.75, y + 1.62, y + 2.18, 0.008, { col: rgb(120, 112, 96), aux: [0.12, 0.85, 0] }); for (const u of [1.3, w - 1.3]) { f.box('metal', u - 0.5, u + 0.5, y + 0.62, y + 2.5, 0, 0.03, L(kind ? rgb(170, 172, 172) : rgb(56, 106, 108))), f.rect('glass', u - 0.25, u + 0.25, y + 1.5, y + 2.2, 0.035, { col: rgb(26, 32, 38), aux: [0.02, 0.02, -1] }), f.rect('face', u + 0.6, u + 0.95, y + 1.3, y + 1.6, 0.01, sh(rgb(60, 92, 150), 0.1, 0.4)); } }); }
  }
}

/** The stairs, the platforms' things, the tracks between them, the trains. */
export function platforms(k: Kit) {
  const R = rng(671), y = PFY, CONC = L(rgb(150, 150, 144), 2.4, 1.2), gr: Rnd = R;
  // the wall under the floor, ballast, sleepers and rails
  { const f = new Face(k, [3937, 386.8], [4062, 386.8]); f.rect('conc', 0, 125, y - 1.7, FLOOR - 0.9, 0, L(rgb(96, 96, 92), 3, 2)); k.detail(() => { for (let i = 0; i < 9; i++) f.box('lamp', 6 + i * 14, 7.2 + i * 14, FLOOR - 1.5, FLOOR - 1.38, 0, 0.2, { col: rgb(255, 244, 220) }, true); }); }
  const gaps: V2[] = PF.slice(0, -1).map((p, i) => [p[1], PF[i + 1][0]]); gaps.push([4052.5, 4061.5]), gaps.unshift([3934, 3941.6]);
  for (const [a, b] of gaps) {
    k.cap('conc', [[a, 386.8], [b, 386.8], [b, 546.4], [a, 546.4]], y - 1.1 + 0.28, L(rgb(108, 102, 94), 0, 0));
    for (const x of b - a > 9 ? [a + 1.7, (a + b) / 2 + 0.2, b - 1.7] : b - a < 7.7 ? [b - 1.9] : [a + 1.65, b - 1.65]) { for (const s of [-0.72, 0.72]) k.bar('metal', [x + s, y - 0.7, 387], [x + s, y - 0.7, 546.4], 0.07, 0.16, L(rgb(126, 112, 100))); k.detail(() => { for (let z = 388; z < 546; z += 0.9) k.quad('conc', [x - 1.2, y - 0.8, z + 0.13], [x + 1.2, y - 0.8, z + 0.13], [x + 1.2, y - 0.8, z - 0.13], [x - 1.2, y - 0.8, z - 0.13], L(rgb(140, 138, 132))); k.bar('metal', [x, y + 5.2, 420], [x, y + 5.2, 546], 0.02, 0.02, L(DARK)); }); }
  }
  for (const l of DOWN) escalator(k, [l.p[0], l.yp, l.p[1]], [l.q[0], l.yq, l.q[1]], 1.05);
  for (const [n, [a, b, t]] of PF.entries()) {
    const m = (a + b) / 2, [p, q] = t.split('·');
    // the steps with a landing half way, their sides
    const N = 46, h = (FLOOR - y) / N, run = FOOT - EDGE, s = (run - 1.4) / N, W = STEPW; let d = 0;
    for (let i = 0; i < N; i++) { const e = d + s + (i === 22 ? 1.4 : 0), z = FOOT - d, v = FOOT - e, Y = y + (i + 1) * h; k.quad('stone', [m - W, Y - h, z], [m + W, Y - h, z], [m + W, Y, z], [m - W, Y, z], L(rgb(150, 146, 138), 1.5, 0)), k.quad('stone', [m - W, Y, z], [m + W, Y, z], [m + W, Y, v], [m - W, Y, v], L(rgb(160, 156, 148), 1.5, 0)); if (i % 2 === 0) k.detail(() => k.quad('metal', [m - W, Y - 0.04, z + 0.004], [m + W, Y - 0.04, z + 0.004], [m + W, Y - 0.01, z + 0.004], [m - W, Y - 0.01, z + 0.004], L(rgb(110, 106, 98)))); d = e; }
    for (const e of [-1, 1]) { const u = m + e * (W + 0.06), P = (k0: number, z: number, o: number): V3 => [u, k0 + o, z], A = [P(y, FOOT, -0.3), P(FLOOR, EDGE, -0.9), P(FLOOR, EDGE, 0.1), P(y, FOOT, 0.25)]; k.quad('metal', A[0], A[1], A[2], A[3], L(rgb(140, 144, 146))), k.detail(() => { for (const o of [0.95, 0.65]) k.bar('metal', P(y, FOOT, o), P(FLOOR, EDGE, o), 0.05, 0.05, L(STEEL)); for (let j = 0; j <= 10; j++) { const g0 = j / 10, z = FOOT + (EDGE - FOOT) * g0, yy = y + (FLOOR - y) * g0; k.bar('metal', [u, yy, z], [u, yy + 0.95, z], 0.04, 0.04, L(STEEL)); } }); }
    k.quad('conc', [m + W, FLOOR - 1, EDGE], [m - W, FLOOR - 1, EDGE], [m - W, y + 0.1, FOOT - 0.8], [m + W, y + 0.1, FOOT - 0.8], CONC);
    k.detail(() => {
      const end = Math.min(PFEND[n], 545);
      for (let z = 440; z < end; z += 10.5) pool(k, m, y + 0.03, z, 6.5, rgb(132, 130, 120)); // (from the lamps under the great roof)
      for (const z of [393, 403, 413]) pool(k, m, y + 0.03, z, 6, rgb(140, 134, 120));
      // names of the station on posts, numbers hung, boards of the next train, seats back to back, machines, a booth on the broad ones
      for (let z = 446; z < end; z += 30) { both(k, m - 1.5, m + 1.5, z + 3, (f, i) => { f.box('face', 0, 3, y + 2.5, y + 3.3, 0, 0.06, sh(WHITE, 0.25, 0.6)), f.rect('face', 0, 3, y + 2.5, y + 2.66, 0.065, sh(rgb(44, 78, 140), 0.3, 0.6)), f.letters('seoulstn_in_seoul', 1.5, y + 2.86, 0.32, { col: INK, d: 0.065, t: 0, day: 0.15, night: 0.3 }), f.letters('seoulstn_in_seoul2', 1.5, y + 2.7, 0.12, { col: INK, d: 0.065, t: 0, day: 0.15, night: 0.3 }); void i; }); for (const e of [-1.3, 1.3]) k.bar('metal', [m + e, y + 3.3, z + 3], [m + e, y + 9.5, z + 3], 0.05, 0.05, L(STEEL)); }
      for (const z of [440, 500]) both(k, m - 1.9, m + 1.9, z, (f, i) => { f.box('face', 0, 3.8, y + 3.6, y + 4.15, 0, 0.06, sh(rgb(40, 62, 116), 0.4, 0.75)), f.letters('seoulstn_in_go', 1.9, y + 3.76, 0.22, { col: rgb(220, 222, 228), d: 0.065, t: 0, day: 0.5, night: 1.1 }), f.letters(num(i ? q : p), 0.5, y + 3.7, 0.34, { col: rgb(220, 222, 228), d: 0.065, t: 0, day: 0.5, night: 1.1 }), f.letters(num(i ? p : q), 3.3, y + 3.7, 0.34, { col: rgb(220, 222, 228), d: 0.065, t: 0, day: 0.5, night: 1.1 }); });
      for (const z of [458, 488, 518]) { const e = (n % 2 ? 1 : -1) * 0.1; for (const [dx, c] of [[-0.55, rgb(112, 52, 48)], [0.55, rgb(48, 68, 104)]] as [number, RGB][]) { k.box('metal', m + e + dx, y, z, 0.45, 1.85, 0.36, 0, L(c)); both(k, m + e + dx - 0.4, m + e + dx + 0.4, z, (f) => f.rect('face', 0.06, 0.6, y + 0.75, y + 1.7, 0.37, sh(rgb(150, 160, 160), 0.35, 0.95))); } }
      if (n === 3) { const x = m, z = 491, f = k.faces([[x - 1.6, z - 3], [x + 1.6, z - 3], [x + 1.6, z + 3], [x - 1.6, z + 3]]); for (const e of f) { e.rect('inn', 0, e.len, y, y + 1, 0, g(rgb(130, 92, 60), 0.2)), e.rect('face', 0.1, e.len - 0.1, y + 1, y + 2.2, -0.02, sh(rgb(196, 166, 112), 0.35, 0.8)), e.box('face', 0, e.len, y + 2.2, y + 2.75, -0.1, 0.15, sh(rgb(54, 60, 50), 0.25, 0.5)), e.letters('seoulstn_in_hodu', e.len / 2, y + 2.35, 0.28, { col: rgb(224, 210, 170), d: 0.155, t: 0, day: 0.5, night: 1.1 }); } k.cap('inn', [[x - 1.7, z - 3.1], [x + 1.7, z - 3.1], [x + 1.7, z + 3.1], [x - 1.7, z + 3.1]], y + 2.76, g(DARK)); }
      for (let i = 0; i < 6; i++) { const c: V3 = [(gr() < 0.5 ? a + 1.3 : b - 1.3) + (gr() - 0.5) * 0.5, y, 440 + gr() * (end - 444)]; person(k, c, gr() * 6.28, R); if (gr() < 0.5) k.box('inn', c[0] + 0.4, y + 0.04, c[2], 0.2, 0.6, 0.13, gr() * 3, g(pick(R, [rgb(40, 92, 96), rgb(176, 170, 160), rgb(54, 60, 92)]), 0.2)); }
      for (const z of every(394, 414, 2)) k.box('lamp', m, FLOOR - 1.05, z, 0.9, 0.08, 0.12, 0, { col: rgb(255, 246, 226) }, true);
      for (let z = 441; z < 545; z += 3.4) for (const e of [a + 0.55, b - 0.55]) k.cap('conc', [[e - 0.25, z], [e + 0.25, z], [e + 0.25, z + 0.35], [e - 0.25, z + 0.35]], y + 0.014, L(rgb(60, 84, 130))); // (where the doors stop)
    });
  }
  for (const [x, z0, z1, c] of TRAINS) train(k, x, z0, z1, c);
  void BLUE, void WOOD;
}
