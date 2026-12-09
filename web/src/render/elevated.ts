// Buildings that stand over a through road (kta_core::overroad): elevated stations above a
// boulevard's median, halls bridging a street. The core takes them off the ground; here they are
// drawn as what they are: a deck on piers with the road running underneath, the hall above it.
//
// Per structure: pier columns with a cap beam (the core places them clear of every lane and
// footway), the deck's soffit with its girders, a hall with a band of windows per storey under a
// shallow roof. Textures are painted here (a concrete pier, a soffit with girders, a panel-and-
// window wall), once, after the first frame.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { canvasTexture } from './bmtex';

const PIER_W = 1.8, PIER_D = 2.6;

function rnd(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Board-marked concrete with rain streaks: 2 x 4 m. */
function pierTexture() {
  const t = canvasTexture(128, 256, (g) => {
    const r = rnd(11);
    g.fillStyle = '#a9a69e';
    g.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 32) {
      g.fillStyle = `rgba(60,58,54,${0.1 + r() * 0.08})`;
      g.fillRect(0, y, 128, 1.5);
      // each lift of the pour a touch lighter or darker than the next
      g.fillStyle = r() > 0.5 ? `rgba(255,250,240,${0.03 + r() * 0.04})` : `rgba(40,40,38,${0.03 + r() * 0.04})`;
      g.fillRect(0, y + 2, 128, 30);
    }
    for (let i = 0; i < 26; i++) {
      const x = r() * 128, w = 1 + r() * 5, h = 40 + r() * 200;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(52,50,46,0.28)');
      gr.addColorStop(1, 'rgba(52,50,46,0)');
      g.fillStyle = gr;
      g.fillRect(x, 0, w, h);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() > 0.5 ? 'rgba(230,228,220,0.06)' : 'rgba(60,58,55,0.06)';
      g.fillRect(r() * 128, r() * 256, 1 + r() * 2, 1 + r() * 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The soffit: precast girders 2 m apart with shadowed gaps, a drain line, stains. 8 x 8 m. */
function soffitTexture() {
  const t = canvasTexture(256, 256, (g) => {
    const r = rnd(23);
    g.fillStyle = '#8f8c85';
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle = '#5d5b56';
      g.fillRect(x, 0, 10, 256);
      g.fillStyle = '#a29f97';
      g.fillRect(x + 10, 0, 4, 256);
      g.fillStyle = 'rgba(40,38,36,0.25)';
      g.fillRect(x + 54, 0, 10, 256);
    }
    for (let y = 0; y < 256; y += 128) {
      g.fillStyle = '#6a6862';
      g.fillRect(0, y, 256, 6);
    }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(45,44,40,${0.05 + r() * 0.1})`;
      g.beginPath();
      g.ellipse(r() * 256, r() * 256, 6 + r() * 22, 4 + r() * 10, r() * 3, 0, 7);
      g.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** The hall's wall, one 6 m bay by one 4 m storey: metal panels, a ribbon of windows, louvres. */
function wallTexture() {
  const t = canvasTexture(256, 256, (g) => {
    const r = rnd(37);
    g.fillStyle = '#c3c6c4';
    g.fillRect(0, 0, 256, 256);
    // panel joints every 1.5 m, two rows
    g.fillStyle = 'rgba(70,74,76,0.55)';
    for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 2, 256);
    g.fillRect(0, 0, 256, 3);
    g.fillRect(0, 60, 256, 2);
    g.fillRect(0, 196, 256, 2);
    // window ribbon: 1.2 m sill to 3.0 m head
    const gr = g.createLinearGradient(0, 70, 0, 186);
    gr.addColorStop(0, '#3d5560');
    gr.addColorStop(1, '#22323a');
    g.fillStyle = gr;
    g.fillRect(0, 70, 256, 116);
    g.fillStyle = '#868d90';
    for (let x = 0; x < 256; x += 64) g.fillRect(x - 2, 66, 5, 124);
    g.fillRect(0, 66, 256, 4);
    g.fillRect(0, 186, 256, 4);
    g.fillRect(0, 126, 256, 2);
    // reflections of sky in a few panes, blinds in others
    for (let x = 0; x < 256; x += 64) {
      if (r() < 0.5) {
        g.fillStyle = 'rgba(190,215,228,0.16)';
        g.beginPath();
        g.moveTo(x + 6, 184);
        g.lineTo(x + 30 + r() * 20, 72);
        g.lineTo(x + 58, 72);
        g.lineTo(x + 34 + r() * 20, 184);
        g.fill();
      } else {
        g.fillStyle = 'rgba(214,210,196,0.5)';
        g.fillRect(x + 4, 72, 56, 20 + r() * 60);
      }
    }
    // streaks under the sill and the coping
    for (let i = 0; i < 30; i++) {
      const x = r() * 256, top = r() < 0.5 ? 190 : 3;
      const gr2 = g.createLinearGradient(0, top, 0, top + 50);
      gr2.addColorStop(0, 'rgba(60,62,60,0.22)');
      gr2.addColorStop(1, 'rgba(60,62,60,0)');
      g.fillStyle = gr2;
      g.fillRect(x, top, 1 + r() * 3, 50);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Standing-seam metal roof: seams 0.5 m apart, 4 x 4 m. */
function roofTexture() {
  const t = canvasTexture(128, 128, (g) => {
    const r = rnd(51);
    g.fillStyle = '#7c8588';
    g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) {
      g.fillStyle = '#a3abad';
      g.fillRect(x, 0, 2, 128);
      g.fillStyle = '#596164';
      g.fillRect(x + 2, 0, 2, 128);
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(40,44,46,${0.04 + r() * 0.06})`;
      g.fillRect(r() * 128, r() * 128, 2 + r() * 8, 1 + r() * 3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

class Buf {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], n: number[], uva: number[], uvb: number[], uvc: number[], uvd: number[]) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < 6; i++) this.nor.push(...n);
    this.uv.push(...uva, ...uvb, ...uvc, ...uva, ...uvc, ...uvd);
  }
  tri(a: number[], b: number[], c: number[], n: number[], s: number) {
    this.pos.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) this.nor.push(...n);
    this.uv.push(a[0] * s, a[2] * s, b[0] * s, b[2] * s, c[0] * s, c[2] * s);
  }
  /** An upright box: centre x, z, yaw, half sizes, y range; side texture u per metre, v per metre. */
  box(x: number, z: number, yaw: number, hx: number, hz: number, y0: number, y1: number, su: number, sv: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (lx: number, lz: number, y: number) => [x + lx * c + lz * s, y, z - lx * s + lz * c];
    const cs = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    for (let i = 0; i < 4; i++) {
      const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) % 4];
      const len = Math.hypot(bx - ax, bz - az);
      const nl = [(bz - az) / len, -(bx - ax) / len];
      const n = [nl[0] * c + nl[1] * s, 0, -nl[0] * s + nl[1] * c];
      // wound so the face looks along n
      this.quad(P(bx, bz, y0), P(ax, az, y0), P(ax, az, y1), P(bx, bz, y1), n, [0, y0 * sv], [len * su, y0 * sv], [len * su, y1 * sv], [0, y1 * sv]);
    }
  }
  mesh(mat: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

/** Build every lifted structure into `group`; returns the piers as obstacle boxes for the core. */
export function buildElevated(game: Game, group: THREE.Group): { obstacles: number[]; count: number } {
  const d = game.lifted();
  const obstacles: number[] = [];
  if (!d.length) return { obstacles, count: 0 };
  const piers = new Buf(), soffit = new Buf(), walls = new Buf(), roof = new Buf();
  let count = 0;
  for (let o = 0; o < d.length; ) {
    const n = d[o], np = d[o + 1], H = d[o + 2], base = d[o + 3];
    o += 4;
    const pts: [number, number][] = [];
    for (let i = 0; i < n; i++, o += 2) pts.push([d[o], d[o + 1]]);
    const prs: [number, number][] = [];
    for (let i = 0; i < np; i++, o += 2) prs.push([d[o], d[o + 1]]);
    count++;
    // Long axis: the longest edge.
    let yaw = 0, best = 0;
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
      const l = Math.hypot(bx - ax, bz - az);
      if (l > best) (best = l), (yaw = Math.atan2(-(bz - az), bx - ax));
    }
    // Area sign, so walls face outwards whichever way the outline runs.
    let area = 0;
    for (let i = 0; i < n; i++) area += pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1];
    const sgn = area > 0 ? 1 : -1;
    const deck = base + 1.6;
    // Piers: column, cap beam across the axis under the deck.
    for (const [x, z] of prs) {
      piers.box(x, z, yaw, PIER_D / 2, PIER_W / 2, 0, base - 1.1, 0.5, 0.25);
      piers.box(x, z, yaw, PIER_D / 2 + 0.3, PIER_W / 2 + 2.2, base - 1.1, base, 0.5, 0.25);
      obstacles.push(x, z, yaw, PIER_D / 2, PIER_W / 2, base);
    }
    // Deck edge (a fascia girder) and the hall's walls.
    let u = 0;
    for (let i = 0; i < n; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % n];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const nx = (sgn * (bz - az)) / len, nz = (-sgn * (bx - ax)) / len;
      const A = (y: number) => [ax, y, az], B = (y: number) => [bx, y, bz];
      const q = (buf: Buf, y0: number, y1: number, su: number, sv: number, v0: number) =>
        sgn > 0
          ? buf.quad(B(y0), A(y0), A(y1), B(y1), [nx, 0, nz], [(u + len) * su, v0], [u * su, v0], [u * su, v0 + (y1 - y0) * sv], [(u + len) * su, v0 + (y1 - y0) * sv])
          : buf.quad(A(y0), B(y0), B(y1), A(y1), [nx, 0, nz], [u * su, v0], [(u + len) * su, v0], [(u + len) * su, v0 + (y1 - y0) * sv], [u * su, v0 + (y1 - y0) * sv]);
      q(piers, base, deck, 0.5, 0.25, 0);
      // whole storeys of about 4 m between the deck and the eaves
      const storeys = Math.max(1, Math.round((H - deck) / 4));
      q(walls, deck, H, 1 / 6, storeys / (H - deck), 0);
      u += len;
    }
    // Soffit and roof: the footprint triangulated.
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [i, j, k] of tris) {
      const a = pts[i], b = pts[j], cc = pts[k];
      const up = (b[0] - a[0]) * (cc[1] - a[1]) - (b[1] - a[1]) * (cc[0] - a[0]) < 0;
      const order = up ? [a, b, cc] : [a, cc, b];
      const lay = (buf: Buf, y: number, flip: boolean, sc: number) => {
        const t = flip ? [order[0], order[2], order[1]] : order;
        buf.pos.push(...t.flatMap(([x, z]) => [x, y, z]));
        for (let m = 0; m < 3; m++) buf.nor.push(0, flip ? -1 : 1, 0);
        // texture along the structure's axis, so girders and seams run across it
        buf.uv.push(...t.flatMap(([x, z]) => [(x * c - z * s) * sc, (x * s + z * c) * sc]));
      };
      lay(roof, H, false, 0.25);
      lay(soffit, base, true, 0.125);
    }
  }
  const mk = (t: THREE.Texture, rough: number, metal = 0) => new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: metal });
  const g = new THREE.Group();
  g.name = 'elevated';
  g.add(piers.mesh(mk(pierTexture(), 0.92)), soffit.mesh(mk(soffitTexture(), 0.95)), walls.mesh(mk(wallTexture(), 0.55, 0.15)), roof.mesh(mk(roofTexture(), 0.5, 0.4)));
  group.add(g);
  return { obstacles, count };
}
