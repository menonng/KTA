// What a car carries besides its body: number plates (white for private cars, yellow for taxis, a
// number of its own each), the taxi's roof sign, its lit "빈차" board behind the windscreen and the
// name on its doors, the lettering of the box trucks, and the open bed of the drop-side 1-tonne
// truck with what lies on it. One sheet and one material for all types; which number, livery and
// load a car has comes with its per-instance aTag (traffic.ts tagOf).
//
// The numbers begin with 00: none is issued (docs/brand-bible.md).
import * as THREE from 'three';
import type { CarPart, CarType } from './cars';

/** Private plates 4 x 6, taxi plates 4 x 2 below them, 256 x 54 each, from the sheet's top. */
export const PLATES = 24;
const S = 1024, PW = 256, PH = 54;
/** Cells (x, y, w, h) in pixels from the top left. */
const CELL = {
  plate: [0, 0, PW, PH], cab: [0, 6 * PH, PW, PH],
  sign: [0, 432, 256, 96], cap: [260, 440, 40, 80], empty: [320, 440, 160, 80], black: [500, 440, 40, 80],
  door: [0, 528, 512, 72], ad: [0, 816, 512, 208],
  bed: [528, 536, 116, 116], bedBlue: [656, 536, 116, 116], floor: [784, 536, 116, 116],
  carton: [528, 668, 116, 116], tarp: [656, 668, 116, 116], crate: [784, 668, 116, 116], frame: [912, 536, 100, 116],
} as const;
type Cell = keyof typeof CELL;
/** How a piece reads aTag: 1 its private number, 2 its taxi number, 3 shown while the taxi is free, 4 the doors' lettering by livery, 5 / 6 a load, 7 the box's lettering, 8 the bed's paint. */
const enum Kind { Still, Plate, Cab, Free, Door, Cartons, Tarp, Ad, Bed }

let sheet: THREE.CanvasTexture | null = null;
function trimSheet() {
  if (sheet) return sheet;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d')!, font = '"Pretendard", "Noto Sans KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  const draw = () => {
    let q = 7;
    const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
    g.clearRect(0, 0, S, S);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const text = (s: string, x: number, y: number, px: number, w: number, weight = 700) => { g.font = `${weight} ${px}px ${font}`; g.fillText(s, x, y, w); };
    const letters = '가나다라마거너더러머버서어저고노도로모보소오조구누두루무부수우주';
    for (let i = 0; i < 32; i++) {
      const cab = i >= PLATES, x = (i % 4) * PW, y = (i >> 2) * PH;
      g.fillStyle = cab ? '#e7b021' : '#eceeed';
      g.fillRect(x, y, PW, PH);
      g.strokeStyle = cab ? '#3b2d06' : '#2a2c2e';
      g.lineWidth = 2;
      g.strokeRect(x + 3, y + 3, PW - 6, PH - 6);
      const four = String(1000 + Math.floor(rnd() * 9000));
      if (cab) {
        g.fillStyle = '#1b1608';
        text('서', x + 22, y + 18, 18, 24);
        text('울', x + 22, y + 38, 18, 24);
        text(`00${'아바사자'[i % 4]} ${four}`, x + 144, y + 29, 45, 200);
      } else {
        // (the newer ones: a blue strip at the left)
        const strip = i % 3 === 0;
        if (strip) { g.fillStyle = '#2b5a9a'; g.fillRect(x + 4, y + 4, 22, PH - 8); g.fillStyle = '#dfe7ef'; text('KOR', x + 15, y + 41, 9, 20); }
        g.fillStyle = '#17181a';
        text(`00${i % 2 ? Math.floor(rnd() * 10) : ''}${letters[Math.floor(rnd() * letters.length)]} ${four}`, x + (strip ? 140 : 128), y + 29, 45, strip ? 214 : 236);
      }
    }
    // the roof sign's face, its plain ends; the lit board of a free cab
    let [x, y, w, h]: readonly number[] = CELL.sign;
    const f = g.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, '#fffdf2');
    f.addColorStop(1, '#e9e2c4');
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
    g.fillStyle = '#b8791f';
    g.fillRect(x, y + h - 14, w, 14);
    g.fillStyle = '#1d1f22';
    text('택시', x + 92, y + 42, 62, 150, 800);
    text('TAXI', x + 206, y + 46, 30, 80, 800);
    [x, y, w, h] = CELL.cap;
    g.fillStyle = f;
    g.fillRect(x, y, w, h);
    [x, y, w, h] = CELL.empty;
    g.fillStyle = '#120605';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#ff3a22';
    text('빈차', x + w / 2, y + h / 2 + 3, 66, 150, 800);
    g.fillStyle = 'rgba(18,6,5,0.5)';
    for (let i = 0; i < w; i += 5) g.fillRect(x + i, y, 1.4, h);
    for (let i = 0; i < h; i += 5) g.fillRect(x, y + i, w, 1.4);
    [x, y, w, h] = CELL.black;
    g.fillStyle = '#17181a';
    g.fillRect(x, y, w, h);
    // the doors: orange, white, black (large cabs), 도토리택시
    [x, y, w, h] = CELL.door;
    ([['#2a1c0e', 'TAXI', '서울'], ['#33383d', 'TAXI', '개인'], ['#d7b25a', 'TAXI', '모범'], ['#f0ead2', '도토리택시', '']] as const).forEach(([c, a, b], i) => {
      const yy = y + i * h + h / 2 + 3;
      g.fillStyle = c;
      g.textAlign = 'left';
      text(a, x + 8, yy, 60, 300, 800);
      const tw = Math.min(300, g.measureText(a).width);
      if (b) text(b, x + 26 + tw, yy + 4, 38, 100, 600);
      else {
        // an acorn
        const cx = x + 44 + tw;
        g.beginPath(); g.ellipse(cx, yy + 6, 14, 19, 0, 0, 7); g.fill();
        g.fillStyle = '#b98a4a';
        g.beginPath(); g.ellipse(cx, yy - 8, 18, 11, 0, 0, 7); g.fill();
        g.fillRect(cx - 2, yy - 26, 4, 10);
      }
      g.textAlign = 'center';
    });
    // the box trucks' flanks
    [x, y, w, h] = CELL.ad;
    g.fillStyle = '#1f3d74';
    text('CZ대한통운', x + w / 2, y + 74, 84, 470, 800);
    g.fillStyle = '#c8571f';
    g.fillRect(x + 26, y + 130, w - 52, 12);
    g.fillStyle = '#3c4148';
    text('내일이면 도착합니다', x + w / 2, y + 172, 34, 420, 600);
    g.fillStyle = '#5b2f78';
    text('가지마켓', x + w + 270, y + 70, 92, 380, 800);
    g.beginPath(); g.ellipse(x + w + 62, y + 74, 27, 44, 0.5, 0, 7); g.fill();
    g.fillStyle = '#4c8a3f';
    g.beginPath(); g.ellipse(x + w + 80, y + 34, 15, 9, 0.5, 0, 7); g.fill();
    g.fillStyle = '#4a4e53';
    text('동네에서 사고팔고', x + w + 256, y + 160, 40, 420, 600);
    // painted steel, a chequered floor, cartons, a tarpaulin, plastic crates, bare tube
    const steel = (c: Cell, base: string, rust: string) => {
      const [a, b, m, n] = CELL[c];
      g.fillStyle = base;
      g.fillRect(a - 6, b - 6, m + 12, n + 12);
      for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '20,22,24' : '255,255,255'},${rnd() * 0.12})`; g.fillRect(a + rnd() * m, b + rnd() * n, 1 + rnd() * 18, 1); }
      for (let i = 0; i < 14; i++) { g.fillStyle = rust; g.globalAlpha = 0.2 + rnd() * 0.5; g.fillRect(a + rnd() * m, b + n * (0.55 + rnd() * 0.42), 1 + rnd() * 6, 1 + rnd() * 5); g.globalAlpha = 1; }
      g.fillStyle = 'rgba(30,28,24,0.28)';
      g.fillRect(a, b + n * 0.86, m, n * 0.14);
    };
    steel('bed', '#dcdedd', '#7d4a26');
    steel('bedBlue', '#2a55a0', '#5e3519');
    steel('frame', '#33373a', '#6a4124');
    [x, y, w, h] = CELL.floor;
    g.fillStyle = '#5c5f60';
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) { g.save(); g.translate(x + (i + 0.5) * (w / 12), y + (k + 0.5) * (h / 12)); g.rotate((i + k) % 2 ? 0.8 : -0.8); g.fillStyle = '#7d8182'; g.fillRect(-3.4, -1, 6.8, 2); g.restore(); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(70,46,28,${rnd() * 0.3})`; g.fillRect(x + rnd() * w * 0.9, y + rnd() * h * 0.9, 3 + rnd() * 16, 2 + rnd() * 7); }
    [x, y, w, h] = CELL.carton;
    g.fillStyle = '#b08a5c';
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    for (let i = 0; i < w; i += 3) { g.fillStyle = `rgba(90,60,30,${0.05 + rnd() * 0.08})`; g.fillRect(x + i, y, 1, h); }
    g.fillStyle = '#cdb48c';
    g.fillRect(x + w * 0.42, y, w * 0.16, h);
    g.fillStyle = '#efeee8';
    g.fillRect(x + 10, y + 58, 38, 26);
    g.fillStyle = '#2d2f31';
    for (let i = 0; i < 12; i++) g.fillRect(x + 13 + i * 2.7, y + 62, rnd() * 2, 12);
    [x, y, w, h] = CELL.tarp;
    g.fillStyle = '#1f6b52';
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    for (let i = 0; i < w; i += 2) { g.fillStyle = `rgba(${i % 4 ? '255,255,255' : '0,0,0'},0.06)`; g.fillRect(x + i, y, 1, h); g.fillRect(x, y + i, w, 1); }
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(0,0,0,${0.1 + rnd() * 0.16})`; g.lineWidth = 2 + rnd() * 4; g.beginPath(); g.moveTo(x + rnd() * w, y); g.quadraticCurveTo(x + rnd() * w, y + h / 2, x + rnd() * w, y + h); g.stroke(); }
    [x, y, w, h] = CELL.crate;
    g.fillStyle = '#a3402a';
    g.fillRect(x - 6, y - 6, w + 12, h + 12);
    g.fillStyle = 'rgba(30,10,6,0.55)';
    for (let i = 0; i < 6; i++) for (let k = 0; k < 5; k++) g.fillRect(x + 6 + i * 18.5, y + 8 + k * 22, 11, 13);
    if (sheet) sheet.needsUpdate = true;
  };
  sheet = new THREE.CanvasTexture(cv);
  sheet.colorSpace = THREE.SRGBColorSpace;
  sheet.anisotropy = 8;
  draw();
  void document.fonts?.load?.(`700 45px Pretendard`, '택시빈차').then(draw, () => {});
  return sheet;
}

let mat: THREE.MeshStandardMaterial | null = null;
function trimMaterial(night: { value: number }) {
  if (mat) return mat;
  const m = new THREE.MeshStandardMaterial({ map: trimSheet(), roughness: 0.5, metalness: 0.05, alphaTest: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aKind;\nattribute float aTag;\nvarying float vGlow;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>
float kNo = mod(floor(aTag), 32.0), kLiv = floor(aTag / 32.0), kIs = floor(aKind.x + 0.5);
vGlow = aKind.y;
if (kIs == 1.0) vMapUv += vec2(mod(kNo, 4.0) * ${PW / S}, -floor(kNo / 4.0) * ${(PH / S).toFixed(6)});
else if (kIs == 2.0) vMapUv += vec2(mod(kNo, 4.0) * ${PW / S}, -mod(floor(kNo / 4.0), 2.0) * ${(PH / S).toFixed(6)});
else if (kIs == 4.0) vMapUv.y -= kLiv * ${(72 / S).toFixed(6)};
else if (kIs == 7.0) vMapUv.x += mod(kNo, 2.0) * 0.5;
else if (kIs == 8.0) vMapUv.x += step(0.5, kLiv) * 0.125;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float kLoad = mod(kNo, 4.0);
  if ((kIs == 3.0 && fract(aTag) < 0.25) || (kIs == 5.0 && kLoad != 1.0) || (kIs == 6.0 && kLoad != 2.0) || (kIs == 7.0 && (kLoad > 1.5 || kLiv > 5.0))) transformed = vec3(0.0);
}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * mix(0.35, 1.0, uNight);');
  };
  m.customProgramCacheKey = () => 'kta-cartrim-1';
  return (mat = m);
}

type P3 = [number, number, number];
class Pieces {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; kind: number[] = [];
  /** Corners seen from outside: bottom left, bottom right, top right, top left. */
  quad(q: P3[], cell: Cell, kind: Kind = Kind.Still, glow = 0, part: [number, number, number, number] = [0, 0, 1, 1]) {
    const [x, y, w, h] = CELL[cell], n = new THREE.Vector3().crossVectors(new THREE.Vector3(...q[1]).sub(new THREE.Vector3(...q[0])), new THREE.Vector3(...q[3]).sub(new THREE.Vector3(...q[0]))).normalize();
    const u = [part[0], part[2], part[2], part[0]], v = [part[1], part[1], part[3], part[3]];
    for (const i of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(...q[i]);
      this.nor.push(n.x, n.y, n.z);
      this.uv.push((x + u[i] * w) / S, 1 - (y + (1 - v[i]) * h) / S);
      this.kind.push(kind, glow);
    }
  }
  box(cx: number, cy: number, cz: number, w: number, h: number, l: number, cell: Cell, kind: Kind = Kind.Still, m = 1) {
    const [a, b, c, d, e, f] = [cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - l / 2, cz + l / 2], cut = (u: number, v: number): [number, number, number, number] => [0, 0, Math.min(1, u / m), Math.min(1, v / m)];
    this.quad([[a, c, f], [b, c, f], [b, d, f], [a, d, f]], cell, kind, 0, cut(w, h));
    this.quad([[b, c, e], [a, c, e], [a, d, e], [b, d, e]], cell, kind, 0, cut(w, h));
    this.quad([[b, c, f], [b, c, e], [b, d, e], [b, d, f]], cell, kind, 0, cut(l, h));
    this.quad([[a, c, e], [a, c, f], [a, d, f], [a, d, e]], cell, kind, 0, cut(l, h));
    this.quad([[a, d, f], [b, d, f], [b, d, e], [a, d, e]], cell, kind, 0, cut(w, l));
  }
  part(night: { value: number }): CarPart {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.kind, 2));
    g.computeBoundingSphere();
    return { geo: g, mat: trimMaterial(night), tint: false, shadow: false, tag: true };
  }
}

/** The outermost point of a body along `axis` (0 x, 2 z) towards `s`, at the two other coordinates; null beside it. */
function skin(geo: THREE.BufferGeometry, axis: 0 | 2, s: number, y: number, o: number): number | null {
  const p = geo.getAttribute('position').array as Float32Array, I = geo.index!.array, b = axis === 0 ? 2 : 0;
  let best: number | null = null;
  for (let i = 0; i < I.length; i += 3) {
    const [A, B, C] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], y0 = p[A + 1] - y, y1 = p[B + 1] - y, y2 = p[C + 1] - y;
    if ((y0 > 0 && y1 > 0 && y2 > 0) || (y0 < 0 && y1 < 0 && y2 < 0)) continue;
    const x0 = p[A + b] - o, x1 = p[B + b] - o, x2 = p[C + b] - o, u = x1 * y2 - x2 * y1, v = x2 * y0 - x0 * y2, w = x0 * y1 - x1 * y0, d = u + v + w;
    if (Math.abs(d) < 1e-9 || !((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0))) continue;
    const at = (u * p[A + axis] + v * p[B + axis] + w * p[C + axis]) / d;
    if (best === null || at * s > best * s) best = at;
  }
  return best;
}

/** Heights and widths of the number plates, front and rear, where each model has its recess. */
const PLATE_AT: Partial<Record<CarType, [number, number, number, number]>> = {
  sedan: [0.47, 0.52, 0.353, 0.52], taxi: [0.47, 0.52, 0.353, 0.52], large: [0.485, 0.52, 0.365, 0.52], compact: [0.381, 0.52, 0.718, 0.52], suv: [0.484, 0.5, 0.766, 0.52], smallsuv: [0.61, 0.52, 0.8, 0.5], truck: [0.528, 0.48, 0.575, 0.42],
};

function plates(P: Pieces, t: CarType, body: THREE.BufferGeometry) {
  const at = PLATE_AT[t];
  if (!at) return;
  for (const s of [1, -1]) {
    const y = s > 0 ? at[0] : at[2], w = s > 0 ? at[1] : at[3], h = w * 0.225;
    // the plate stands on the furthest of what lies behind it, leaning with it
    const z = (yy: number) => Math.max(...[-0.45, -0.2, 0, 0.2, 0.45].map((k) => (skin(body, 2, s, yy, k * w) ?? 0) * s));
    const lo = z(y - h * 0.45), hi = z(y + h * 0.45), top = Math.abs(hi - lo) < 0.07 ? hi : Math.max(hi, lo), bot = Math.abs(hi - lo) < 0.07 ? lo : top;
    const e = 0.012 + Math.max(0, ...[-0.3, -0.15, 0, 0.15, 0.3].map((k) => z(y + k * h) - bot - (top - bot) * (k + 0.5))), x = (w / 2) * s;
    P.quad([[-x, y - h / 2, (bot + e) * s], [x, y - h / 2, (bot + e) * s], [x, y + h / 2, (top + e) * s], [-x, y + h / 2, (top + e) * s]], 'plate', t === 'taxi' ? Kind.Cab : Kind.Plate, 0.05);
  }
}

/** The taxi: roof sign, the lit board of a free cab, the lettering on the front doors laid on the metal. */
function taxi(P: Pieces, body: THREE.BufferGeometry, glass: THREE.BufferGeometry | null, at: P3, near: boolean) {
  const [x0, y0, z0] = at, w = 0.25, d = 0.1, h = 0.17;
  const R = [[-w, 0, d], [w, 0, d], [w * 0.9, h, d * 0.55], [-w * 0.9, h, d * 0.55]] as P3[], ring = R.map(([x, y, z]) => [x + x0, y + y0, z + z0] as P3), back = R.map(([x, y, z]) => [-x + x0, y + y0, -z + z0] as P3), G = 0.55;
  P.quad(ring, 'sign', Kind.Still, G);
  P.quad(back, 'sign', Kind.Still, G);
  P.quad([ring[1], back[0], back[3], ring[2]], 'cap', Kind.Still, G);
  P.quad([back[1], ring[0], ring[3], back[2]], 'cap', Kind.Still, G);
  P.quad([ring[3], ring[2], back[3], back[2]], 'cap', Kind.Still, G);
  P.box(x0, y0 - 0.012, z0, 0.44, 0.03, 0.13, 'black');
  if (!near) return;
  const y = 1.0, z = glass && skin(glass, 2, 1, y + 0.05, -0.42);
  if (z) P.quad([[-0.53, y - 0.045, z - 0.13], [-0.31, y - 0.045, z - 0.13], [-0.31, y + 0.065, z - 0.17], [-0.53, y + 0.065, z - 0.17]], 'empty', Kind.Free, 1.3);
  const zA = 0.98, zB = -0.02, yA = 0.665, yB = 0.665 + (1 * 72) / 512, n = 6;
  for (const s of [1, -1]) {
    const X = (yy: number, zz: number) => (skin(body, 0, s, yy, zz) ?? s * 0.85) + s * 0.007;
    // (read from the bonnet back on the left flank, from the back on the right)
    const zs = (k: number) => (s > 0 ? zA + ((zB - zA) * k) / n : zB + ((zA - zB) * k) / n), ym = (yA + yB) / 2;
    for (let k = 0; k < n; k++) for (const [a, b, u, v] of [[yA, ym, 0, 0.5], [ym, yB, 0.5, 1]]) {
      const [p, q] = [zs(k), zs(k + 1)];
      P.quad([[X(a, p), a, p], [X(a, q), a, q], [X(b, q), b, q], [X(b, p), b, p]], 'door', Kind.Door, 0, [k / n, u, (k + 1) / n, v]);
    }
  }
}

/** A box truck's body without its box and wind deflector: the cab, the frame and the bed's floor. */
export function withoutBox(geo: THREE.BufferGeometry) {
  const p = geo.getAttribute('position').array as Float32Array, I = geo.index!.array, keep: number[] = [];
  for (let i = 0; i < I.length; i += 3) {
    const v = [I[i], I[i + 1], I[i + 2]], top = Math.max(...v.map((k) => p[k * 3 + 1])), z = Math.max(...v.map((k) => p[k * 3 + 2]));
    if (z < 0.76 ? top > 1.5 : top > 1.735) continue;
    keep.push(...v);
  }
  const g = geo.clone();
  g.setIndex(keep);
  g.computeBoundingSphere();
  return g;
}

/** The drop sides, the guard behind the cab, and its load: nothing, cartons, or something under a tarpaulin. */
function bed(P: Pieces, near: boolean) {
  const z0 = -2.54, z1 = 0.62, w = 0.8, y0 = 0.7, y1 = 1.1, L = z1 - z0, cz = (z0 + z1) / 2;
  P.quad([[-w, y0 + 0.02, z1], [w, y0 + 0.02, z1], [w, y0 + 0.02, z0], [-w, y0 + 0.02, z0]], 'floor');
  for (const s of [1, -1]) P.box(s * w, (y0 + y1) / 2, cz, 0.035, y1 - y0, L, 'bed', Kind.Bed, 1.2);
  for (const z of [z0, z1]) P.box(0, (y0 + y1) / 2, z, w * 2, y1 - y0, 0.035, 'bed', Kind.Bed, 1.2);
  if (near) {
    // pressed ribs and hinges outside, latches at the corners, the frame's lip under them
    for (const s of [1, -1]) {
      for (const y of [y0 + 0.13, y0 + 0.27]) P.box(s * (w + 0.022), y, cz, 0.014, 0.05, L - 0.12, 'bed', Kind.Bed, 1.2);
      for (let k = 0; k < 5; k++) P.box(s * (w + 0.026), y0 + 0.03, z0 + 0.3 + (k * (L - 0.6)) / 4, 0.02, 0.1, 0.07, 'frame');
      for (const z of [z0 + 0.05, z1 - 0.05]) P.box(s * (w + 0.028), y1 - 0.1, z, 0.03, 0.16, 0.05, 'frame');
      P.box(s * (w - 0.02), y0 - 0.03, cz, 0.05, 0.07, L, 'frame');
    }
    for (const y of [y0 + 0.13, y0 + 0.27]) P.box(0, y, z0 - 0.022, w * 2 - 0.16, 0.05, 0.014, 'bed', Kind.Bed, 1.2);
    for (const x of [-0.5, 0, 0.5]) P.box(x, y0 + 0.03, z0 - 0.026, 0.07, 0.1, 0.02, 'frame');
  }
  // the cab's back, its small window
  for (const [z, s] of [[0.7, -1], [0.74, 1]]) {
    const a = 0.76 * s, b = 0.63 * s, c = 0.5 * s;
    P.quad([[-a, 0.62, z], [a, 0.62, z], [a, 1.2, z], [-a, 1.2, z]], 'bed', Kind.Bed);
    P.quad([[-a, 1.2, z], [a, 1.2, z], [b, 1.69, z], [-b, 1.69, z]], 'bed', Kind.Bed);
    P.quad([[-c, 1.22, z + 0.006 * s], [c, 1.22, z + 0.006 * s], [c, 1.56, z + 0.006 * s], [-c, 1.56, z + 0.006 * s]], 'black');
  }
  const top = 1.68;
  for (const x of [-w + 0.03, w - 0.03]) P.box(x, (y0 + top) / 2, z1, 0.05, top - y0, 0.05, 'frame');
  for (const y of near ? [1.3, 1.49, top] : [top]) P.box(0, y, z1, w * 2, 0.04, 0.04, 'frame');
  if (near) for (const x of [-0.4, 0, 0.4]) P.box(x, (y1 + top) / 2, z1, 0.025, top - y1, 0.025, 'frame');
  // the loads
  let q = 11;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  if (near) for (let z = z1 - 0.32; z > z0 + 0.5; z -= 0.5) for (const x of [-0.5, 0, 0.5]) {
    if (rnd() < 0.16) continue;
    let y = y0 + 0.03;
    for (let k = 0, n = 1 + Math.floor(rnd() * 2.7); k < n; k++) {
      const h = 0.24 + rnd() * 0.16, crate = rnd() < 0.25;
      P.box(x + (rnd() - 0.5) * 0.05, y + h / 2, z + (rnd() - 0.5) * 0.05, 0.42 + rnd() * 0.05, h, 0.4 + rnd() * 0.06, crate ? 'crate' : 'carton', Kind.Cartons, 0.46);
      y += h;
    }
  }
  // (a heap under a tarpaulin tied over the sides)
  const nz = near ? 8 : 3, nx = near ? 6 : 2, H = (i: number, k: number) => (i === 0 || i === nx ? y1 + 0.01 : y1 + 0.16 + 0.26 * Math.sin((k / nz) * 2.6 + 0.35) * (0.7 + 0.3 * Math.sin(i * 1.7 + k * 1.1)));
  const V = (i: number, k: number): P3 => [((i / nx) * 2 - 1) * (w + 0.03), H(i, k), z1 - 0.06 - ((L - 0.12) * k) / nz];
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) P.quad([V(i, k), V(i + 1, k), V(i + 1, k + 1), V(i, k + 1)], 'tarp', Kind.Tarp);
  for (const [k, s] of [[0, 1], [nz, -1]]) for (let i = 0; i < nx; i++) { const [a, b] = s > 0 ? [V(i, k), V(i + 1, k)] : [V(i + 1, k), V(i, k)]; P.quad([[a[0], y1, a[2]], [b[0], y1, b[2]], b, a], 'tarp', Kind.Tarp); }
  if (near) for (const s of [1, -1]) for (let k = 0; k < nz; k++) { const [a, b] = s > 0 ? [V(nx, k), V(nx, k + 1)] : [V(0, k + 1), V(0, k)], d = 0.1 + 0.05 * Math.sin(k * 2.1); P.quad([[a[0], y1 - d, a[2]], [b[0], y1 - d, b[2]], b, a], 'tarp', Kind.Tarp, 0, [0, 0, 1, 0.3]); }
}

/** The pieces of a type's near or far detail (null: none). `open`: the drop-side truck. */
export function trimOf(t: CarType, body: THREE.BufferGeometry, glass: THREE.BufferGeometry | null, near: boolean, night: { value: number }, sign: P3 | null, open = false): CarPart | null {
  const P = new Pieces();
  if (near) plates(P, t, body);
  if (t === 'taxi' && sign) taxi(P, body, glass, sign, near);
  if (t === 'truck' && open) bed(P, near);
  if (t === 'truck' && !open) for (const s of [1, -1]) {
    const x = (Math.abs(skin(body, 0, s, 1.5, -0.9) ?? 0.78) + 0.006) * s, a = -2.05 * s, b = 0.25 * s, c = 1.03, d = 1.03 + (2.3 * 208) / 512;
    P.quad([[x, c, -0.9 + (b - a) / 2], [x, c, -0.9 - (b - a) / 2], [x, d, -0.9 - (b - a) / 2], [x, d, -0.9 + (b - a) / 2]], 'ad', Kind.Ad);
  }
  return P.pos.length ? P.part(night) : null;
}
