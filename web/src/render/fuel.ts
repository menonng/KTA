// Gas stations (주유소): the forecourts kta_core::complex::place_fuel found beside the street from
// the OSM fuel points (data/<region>.uses.json, written by examples/uses_geo.rs), loaded after the
// first frames and built near the player only.
//
// Each is a canopy on posts over one or two pump islands, a concrete apron, and a price sign at
// the corner by the street. The brand is the fictional SQ에너지 (docs/brand-bible.md) or an
// unbranded self-service station. The islands, posts and sign are solid (Game.add_obstacles,
// once per station: they stay in the core for good, like the complexes' fences). The canopy is
// high enough to drive and walk under.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import { bmMaterial } from './bmtex';
import { Acc, T, lazyCanvas, mats, noise } from './complexes';
import { packed } from '../net';

const BUILD = 300, DROP = 450;
const CANOPY_Y = 4.7, CANOPY_T = 0.85;

interface Station {
  x: number;
  z: number;
  yaw: number;
  len: number;
  dep: number;
  brand: number;
  group: THREE.Group | null;
  solid: boolean;
}

const BRAND = [
  { name: 'SQ에너지', bg: '#f4f3ef', ink: '#c8202c', band: ['#c8202c', '#e2601c'] },
  { name: '셀프주유소', bg: '#1f3550', ink: '#f2f2ee', band: ['#2d5f8a', '#7fb2d6'] },
];

let fm: ReturnType<typeof makeMats> | null = null;
function makeMats() {
  const off = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const fascia = BRAND.map((b) =>
    new THREE.MeshStandardMaterial({
      map: lazyCanvas(1024, 64, (g) => {
        g.fillStyle = b.bg;
        g.fillRect(0, 0, 1024, 64);
        // the colour band along the foot of the fascia
        const gr = g.createLinearGradient(0, 0, 1024, 0);
        gr.addColorStop(0, b.band[0]);
        gr.addColorStop(1, b.band[1]);
        g.fillStyle = gr;
        g.fillRect(0, 46, 1024, 18);
        g.fillStyle = b.ink;
        g.font = 'bold 36px sans-serif';
        g.textBaseline = 'middle';
        g.textAlign = 'center';
        g.fillText(b.name, 256, 24);
        g.fillText(b.name, 768, 24);
      }),
      roughness: 0.5,
      ...off,
    }),
  );
  const price = BRAND.map((b, k) =>
    new THREE.MeshStandardMaterial({
      map: lazyCanvas(256, 512, (g) => {
        g.fillStyle = b.bg;
        g.fillRect(0, 0, 256, 512);
        g.fillStyle = b.band[0];
        g.fillRect(0, 0, 256, 120);
        g.fillStyle = '#ffffff';
        g.font = 'bold 40px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(b.name.length > 5 ? '셀프' : b.name.slice(0, 2), 128, 62);
        // fuel prices on black LED panels
        const rows = [['휘발유', k ? '1,639' : '1,688'], ['경유', k ? '1,519' : '1,566'], ['고급', k ? '-' : '1,912']];
        rows.forEach(([lab, val], i) => {
          const y = 150 + i * 118;
          g.fillStyle = b.ink === '#f2f2ee' ? '#f2f2ee' : '#1d1d1f';
          g.font = 'bold 28px sans-serif';
          g.fillText(lab, 128, y + 8);
          g.fillStyle = '#121212';
          g.fillRect(22, y + 30, 212, 62);
          g.fillStyle = '#ff5a2a';
          g.font = 'bold 50px monospace';
          g.fillText(val, 128, y + 63);
        });
      }),
      roughness: 0.4,
      emissive: 0x3a1408,
      ...off,
    }),
  );
  const pump = new THREE.MeshStandardMaterial({
    map: lazyCanvas(128, 256, (g) => {
      noise(g, 0, 0, 128, 256, [226, 228, 228], 12, 31, 200);
      g.fillStyle = '#1c1c1e';
      g.fillRect(16, 30, 96, 52);
      g.fillStyle = '#7ad07a';
      g.font = 'bold 20px monospace';
      g.textAlign = 'center';
      g.fillText('00000', 64, 64);
      g.fillStyle = '#c8202c';
      g.fillRect(0, 100, 128, 14);
      g.fillStyle = '#3a3a3c';
      for (let k = 0; k < 3; k++) g.fillRect(18 + k * 34, 130, 24, 60);
      g.fillStyle = '#e2b01c';
      g.fillRect(18, 200, 24, 8);
      g.fillStyle = '#2a8a3a';
      g.fillRect(52, 200, 24, 8);
      g.fillStyle = '#1c1c1e';
      g.fillRect(86, 200, 24, 8);
    }),
    roughness: 0.5,
    ...off,
  });
  return { fascia, price, pump, apron: bmMaterial('brushed_concrete', 1, 1, 0xd8d6d0, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) };
}

export class FuelStations {
  list: Station[] = [];
  private wait = 0;
  private t = 0;
  constructor(private game: Game, private scene: THREE.Scene) {}

  static async load(region: string, game: Game, scene: THREE.Scene) {
    const r = await fetch(packed(`data/${region}.uses.json`)).catch(() => null);
    if (!r || !r.ok) return null;
    const d = (await r.json()) as { fuel?: number[] };
    const f = new FuelStations(game, scene);
    const a = d.fuel ?? [];
    for (let k = 0; k + 5 < a.length; k += 6) f.list.push({ x: a[k], z: a[k + 1], yaw: a[k + 2], len: a[k + 3], dep: a[k + 4], brand: a[k + 5] | 0, group: null, solid: false });
    return f;
  }

  update(dt: number, px: number, pz: number) {
    this.t += dt;
    if (this.t < this.wait) return;
    this.wait = this.t + 0.7;
    for (const s of this.list) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (s.group && d > DROP) {
        this.scene.remove(s.group);
        s.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
        s.group = null;
      } else if (!s.group && d < BUILD) this.build(s);
    }
  }

  private build(s: Station) {
    const M = (fm ??= makeMats());
    const A = mats();
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.yaw;
    const obj = new Acc(), fascia = new Acc(), price = new Acc(), pump = new Acc(), apron = new Acc();
    const { len, dep } = s;
    const hx = dep / 2, hz = len / 2;
    // apron (uvs in metres / 3)
    apron.quad([-hx - 0.3, 0.04, -hz - 0.3], [-hx - 0.3, 0.04, hz + 0.3], [hx + 0.3, 0.04, hz + 0.3], [hx + 0.3, 0.04, -hz - 0.3], [(-hz - 0.3) / 3, (-hx - 0.3) / 3, (hz + 0.3) / 3, (hx + 0.3) / 3], [0, 1, 0]);
    // canopy slab: white body, the fascia on its four sides
    obj.color(0xf2f2ee).box(0, CANOPY_Y, 0, 0, dep, CANOPY_T, len, T.PLASTIC);
    const y0 = CANOPY_Y + 0.05, y1 = CANOPY_Y + CANOPY_T - 0.02, e = 0.02;
    // (each wound to face out, its text reading left to right from outside)
    fascia.quad([-hx - e, y0, -hz], [-hx - e, y0, hz], [-hx - e, y1, hz], [-hx - e, y1, -hz], [0, 0, 1, 1]);
    fascia.quad([hx + e, y0, hz], [hx + e, y0, -hz], [hx + e, y1, -hz], [hx + e, y1, hz], [0, 0, 1, 1]);
    fascia.quad([hx, y0, -hz - e], [-hx, y0, -hz - e], [-hx, y1, -hz - e], [hx, y1, -hz - e], [0, 0, dep / len, 1]);
    fascia.quad([-hx, y0, hz + e], [hx, y0, hz + e], [hx, y1, hz + e], [-hx, y1, hz + e], [0, 0, dep / len, 1]);
    // pump islands with posts up to the canopy and two dispensers each
    const islands = dep >= 8 ? [-dep / 4, dep / 4] : [0];
    const il = Math.min(len - 3, 7.5);
    const solid: number[] = [];
    for (const ix of islands) {
      obj.color(0xd8d6d0).box(ix, 0, 0, 0, 1.2, 0.2, il, T.CONC);
      for (const ez of [-il / 2, il / 2]) obj.color(0xffffff).box(ix, 0.2, ez, 0, 1.2, 0.02, 0.3, T.STRIPE_YK);
      for (const pz of [-il / 2 + 0.4, il / 2 - 0.4]) obj.color(0xf2f2ee).box(ix, 0.2, pz, 0, 0.36, CANOPY_Y - 0.2, 0.36, T.PLASTIC);
      for (const dz of [-il / 4, il / 4]) {
        obj.color(0xe8e8e6).box(ix, 0.2, dz, 0, 0.55, 1.75, 0.95, T.PANEL);
        for (const sx of [-1, 1]) {
          const x = ix + sx * 0.285;
          const a = [x, 0.35, dz + 0.42 * sx], b = [x, 0.35, dz - 0.42 * sx], c = [x, 1.85, dz - 0.42 * sx], d = [x, 1.85, dz + 0.42 * sx];
          pump.quad(a, b, c, d, [0, 0, 1, 1]);
        }
      }
      solid.push(ix, 0, 0.62, il / 2, 1.9);
    }
    // the price sign at the street corner, across the street's line so both ways can read it
    const sx0 = -hx + 1.0, sz0 = hz - 0.3;
    obj.color(0x55585c).box(sx0, 0, sz0, 0, 0.3, 1.0, 0.3, T.STEEL);
    obj.color(0x2a2b2d).box(sx0, 1.0, sz0, 0, 1.5, 3.3, 0.28, T.DARK);
    for (const sgn of [-1, 1]) {
      const z = sz0 + sgn * 0.15;
      const a = [sx0 - 0.7 * sgn, 1.1, z], b = [sx0 + 0.7 * sgn, 1.1, z], c = [sx0 + 0.7 * sgn, 4.2, z], d = [sx0 - 0.7 * sgn, 4.2, z];
      price.quad(a, b, c, d, [0, 0, 1, 1]);
    }
    solid.push(sx0, sz0, 0.78, 0.2, 4.3);
    g.add(apron.mesh(M.apron));
    g.add(obj.mesh(A.obj, true));
    g.add(fascia.mesh(M.fascia[s.brand] ?? M.fascia[0]));
    g.add(price.mesh(M.price[s.brand] ?? M.price[0]));
    g.add(pump.mesh(M.pump));
    for (const m of g.children) m.matrixAutoUpdate = false;
    g.updateMatrixWorld(true);
    this.scene.add(g);
    s.group = g;
    if (!s.solid) {
      // local boxes to the map: x, z, yaw, half x, half z, height
      const out: number[] = [];
      const sn = Math.sin(s.yaw), cs = Math.cos(s.yaw);
      for (let k = 0; k < solid.length; k += 5) {
        const lx = solid[k], lz = solid[k + 1];
        out.push(s.x + cs * lx + sn * lz, s.z - sn * lx + cs * lz, s.yaw, solid[k + 2], solid[k + 3], solid[k + 4]);
      }
      this.game.add_obstacles(new Float32Array(out));
      s.solid = true;
    }
  }

  /** Debug (window.__kta.fuel). */
  stats() {
    return { stations: this.list.length, built: this.list.filter((s) => s.group).length };
  }
  nearest(x: number, z: number) {
    return [...this.list].sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 3).map((s) => ({ x: Math.round(s.x), z: Math.round(s.z), yaw: +s.yaw.toFixed(2), len: s.len, dep: s.dep, brand: BRAND[s.brand]?.name, built: !!s.group }));
  }
}

