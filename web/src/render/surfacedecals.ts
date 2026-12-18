import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import { Q } from '../settings';
import { lazyCanvasTexture } from './bmtex';
import { rng } from './roadside';
import { SURFACE } from './surface';

/**
 * Asphalt wear decals near the camera (surface relief, docs/implementation-plan.md 2026-12-18 (67)):
 * crack sealing (the black tar lines laid over cracks), crack networks, oil stains, small round
 * pothole repairs, grit along the gutter and tyre marks, so a carriageway does not read as one
 * texture. As in the Seoul street photographs (asphalt patched and sealed in lines, grit in the
 * gutters).
 *
 * One instanced quad layer (render/lanemarks.ts is the model): placed from the core's road lines
 * (`roads_near`) within 55 m of the player, by a hash of the place, so the same crack comes back
 * when the player does; re-gathered after 20 m of travel. Not on roads off the ground. Lit like
 * the road (standard material, the land's warp applies). Only on 높음 and 최상 (relief 2 and up);
 * built after the first frames with its atlas drawn on first use, so nothing on the first screen.
 * Snow covers them; rain makes the tar glossy.
 */

const SLOTS = 8;
const TS = 256;
/** Slots: 0 crack seal, 1 crack network, 2 oil stain, 3 round repair, 4 gutter grit, 5 tyre marks, 6 sealed long joint, 7 small cracks. */
type Slot = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

function drawAtlas(g: CanvasRenderingContext2D) {
  g.clearRect(0, 0, TS * SLOTS, TS);
  const r = rng(67);
  const meander = (x0: number, w: number, lw: number, rgba: string, branches: number) => {
    // one crack line down the slot (the decal's length), wandering, with a few short branches
    g.strokeStyle = rgba;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    let x = x0 + w * (0.35 + 0.3 * r());
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(x, 6);
    const pts: [number, number][] = [];
    for (let y = 6; y < TS - 6; y += 6 + r() * 8) {
      x += (r() - 0.5) * 9;
      x = Math.min(x0 + w - 10, Math.max(x0 + 10, x));
      g.lineTo(x, y);
      pts.push([x, y]);
    }
    g.stroke();
    for (let b = 0; b < branches; b++) {
      const [bx, by] = pts[Math.floor(r() * pts.length)];
      let x1 = bx, y1 = by;
      g.lineWidth = lw * 0.7;
      g.beginPath();
      g.moveTo(x1, y1);
      const dir = r() < 0.5 ? -1 : 1;
      for (let k = 0; k < 5; k++) {
        x1 += dir * (4 + r() * 8);
        y1 += (r() - 0.3) * 10;
        g.lineTo(Math.min(x0 + w - 4, Math.max(x0 + 4, x1)), Math.min(TS - 4, Math.max(4, y1)));
      }
      g.stroke();
    }
  };
  // 0 crack seal: a band of black tar 30-50 mm wide over a crack, slightly glossy and smeared
  meander(0, TS, 20, 'rgba(12,11,10,0.9)', 3);
  meander(0, TS, 8, 'rgba(26,24,22,0.5)', 0);
  // 1 crack network: thin dark cracks, a few cells (alligator cracking starting)
  for (let i = 0; i < 4; i++) meander(TS, TS, 1.6, 'rgba(20,19,18,0.8)', 4);
  // 2 oil stain: drips along a lane centre, a faint irregular smear with a few darker drops. The
  // old one stacked 26 soft discs whose alpha added up to ~0.99 in the middle, which read as a
  // black hole in the asphalt; real stains darken the surface by a fifth to a third at most.
  {
    const cx = TS * 2 + TS / 2, cy = TS / 2;
    for (let i = 0; i < 9; i++) {
      const px = cx + (r() - 0.5) * 120, py = cy + (r() - 0.5) * 40;
      const rad = 14 + r() * 40;
      g.save();
      g.translate(px, py);
      g.scale(1, 0.45 + 0.5 * r());
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      gr.addColorStop(0, `rgba(14,13,16,${0.05 + 0.05 * r()})`);
      gr.addColorStop(0.7, `rgba(14,13,16,${0.02 + 0.03 * r()})`);
      gr.addColorStop(1, 'rgba(14,13,16,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, rad, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    for (let i = 0; i < 7; i++) {
      const px = cx + (r() - 0.5) * 100, py = cy + (r() - 0.5) * 22;
      const rad = 2 + r() * 6;
      g.fillStyle = `rgba(10,9,12,${0.1 + 0.08 * r()})`;
      g.beginPath();
      g.ellipse(px, py, rad, rad * (0.6 + 0.4 * r()), r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // 3 round repair (pothole filled with newer, darker asphalt): a ragged disc and its sealed rim
  {
    const cx = TS * 3 + TS / 2, cy = TS / 2;
    g.beginPath();
    for (let a = 0; a <= 64; a++) {
      const t = (a / 64) * Math.PI * 2;
      const rad = 96 + (r() - 0.5) * 18;
      g.lineTo(cx + Math.cos(t) * rad, cy + Math.sin(t) * rad * 0.82);
    }
    g.closePath();
    g.fillStyle = 'rgba(40,40,43,0.5)';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = 'rgba(14,14,14,0.6)';
    g.stroke();
    for (let i = 0; i < 900; i++) {
      const v = 30 + r() * 60;
      g.fillStyle = `rgba(${v},${v},${v + 4},0.3)`;
      const t = r() * Math.PI * 2, d = Math.sqrt(r()) * 90;
      g.fillRect(cx + Math.cos(t) * d, cy + Math.sin(t) * d * 0.8, 2, 2);
    }
  }
  // 4 gutter grit: sand, grit and dust banked along the kerb (the decal's long side)
  {
    const x0 = TS * 4;
    for (let i = 0; i < 2600; i++) {
      const x = r();
      const a = Math.pow(1 - x, 2.2);
      const v = 110 + r() * 60;
      g.fillStyle = `rgba(${v},${v * 0.92},${v * 0.78},${0.55 * a})`;
      g.fillRect(x0 + x * TS, r() * TS, 1 + r() * 3, 1 + r() * 3);
    }
    const gr = g.createLinearGradient(x0, 0, x0 + TS, 0);
    gr.addColorStop(0, 'rgba(120,108,88,0.5)');
    gr.addColorStop(0.5, 'rgba(120,108,88,0.1)');
    gr.addColorStop(1, 'rgba(120,108,88,0)');
    g.fillStyle = gr;
    g.fillRect(x0, 0, TS, TS);
  }
  // 5 tyre marks: two dark rubber streaks, fading at both ends
  {
    const x0 = TS * 5;
    for (const sx of [0.22, 0.78]) {
      const gr = g.createLinearGradient(0, 0, 0, TS);
      gr.addColorStop(0, 'rgba(10,10,10,0)');
      gr.addColorStop(0.3, 'rgba(10,10,10,0.5)');
      gr.addColorStop(0.8, 'rgba(10,10,10,0.35)');
      gr.addColorStop(1, 'rgba(10,10,10,0)');
      g.fillStyle = gr;
      for (let k = 0; k < 6; k++) g.fillRect(x0 + TS * sx - 14 + k * 5 + (r() - 0.5) * 2, 0, 3, TS);
    }
  }
  // 6 sealed long joint (between two paving passes): a straight tar line with smears
  {
    const x0 = TS * 6;
    g.fillStyle = 'rgba(16,15,14,0.88)';
    g.fillRect(x0 + TS / 2 - 6, 0, 12, TS);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(16,15,14,${0.2 + 0.4 * r()})`;
      g.fillRect(x0 + TS / 2 - 6 - r() * 14, r() * TS, 6 + r() * 26, 2 + r() * 8);
    }
  }
  // 7 small cracks: a few short hairline cracks
  for (let i = 0; i < 3; i++) meander(TS * 7, TS, 1.2, 'rgba(22,21,20,0.7)', 2);
}

/** Height of the carriageway ribbon by road kind (kta_core::mesh::road_y, data::road kinds 1..10);
 * the decals sit just over it (the ribbons add up to 6 mm of their own to keep apart). */
const ROAD_Y = [0.03, 0.08, 0.072, 0.064, 0.054, 0.05, 0.058, 0.046, 0.068, 0.03, 0.082];

/** Decal size (m, across x along) by slot. */
const SIZE: [number, number][] = [[0.6, 3.2], [2.2, 2.2], [1.4, 1.4], [1.1, 1.1], [0.55, 3.0], [0.9, 4.5], [0.4, 6.0], [1.2, 1.2]];

export class SurfaceDecals {
  private game!: Game;
  private mesh!: THREE.Mesh;
  private geo!: THREE.InstancedBufferGeometry;
  private iA!: THREE.InstancedBufferAttribute;
  private iB!: THREE.InstancedBufferAttribute;
  private at: [number, number] | null = null;
  readonly max = Q.relief >= 3 ? 2000 : 800;
  stats = { decals: 0, gathers: 0, gatherMs: 0 };

  /** Make the layer (empty until the first update); returns its mesh. */
  build(game: Game, scene: THREE.Scene): THREE.Mesh {
    this.game = game;
    const mat = new THREE.MeshStandardMaterial({
      map: lazyCanvasTexture(TS * SLOTS, TS, drawAtlas),
      roughness: 0.8,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    (mat.map as THREE.Texture).wrapS = (mat.map as THREE.Texture).wrapT = THREE.ClampToEdgeWrapping;
    mat.onBeforeCompile = (s) => {
      s.uniforms.uSnow = SURFACE.uSnow;
      s.uniforms.uWet = SURFACE.uWet;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iA;\nattribute vec4 iB;').replace(
        '#include <begin_vertex>',
        `// decal: centre iA.xyz, yaw iA.w (local +z along), width iB.x, length iB.y, slot iB.z, gloss iB.w
vec3 transformed = vec3(position.x * iB.x, 0.0, position.z * iB.y);
float sdC = cos(iA.w), sdS = sin(iA.w);
transformed = vec3(transformed.x * sdC + transformed.z * sdS, 0.0, -transformed.x * sdS + transformed.z * sdC) + iA.xyz;
vMapUv = vec2((iB.z + 0.01 + uv.x * 0.98) / ${SLOTS}.0, uv.y);`,
      );
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSnow;\nuniform float uWet;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= 1.0 - min(uSnow * 2.5, 1.0);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.62, 0.2, uWet);');
    };
    mat.customProgramCacheKey = () => 'kta-surface-decals-1';
    const base = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    g.setAttribute('normal', base.getAttribute('normal'));
    g.setAttribute('uv', base.getAttribute('uv'));
    this.iA = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    this.iB = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iA', this.iA);
    g.setAttribute('iB', this.iB);
    g.instanceCount = 0;
    this.geo = g;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.name = 'surface:decals'; // render/viewcull.ts: not drawn from underground
    this.mesh.renderOrder = -1; // under the painted lane marks (render/lanemarks.ts)
    scene.add(this.mesh);
    return this.mesh;
  }

  /** Follow the player: re-gather after 20 m. */
  update(x: number, z: number) {
    if (!this.mesh) return;
    if (this.at && Math.hypot(x - this.at[0], z - this.at[1]) < 20) return;
    this.at = [x, z];
    const t0 = performance.now();
    this.gather(x, z);
    this.stats.gatherMs = +(performance.now() - t0).toFixed(2);
    this.stats.gathers++;
  }

  private gather(px: number, pz: number) {
    const R = 55;
    const a = this.game.roads_near(px, pz, R);
    const A = this.iA.array as Float32Array, B = this.iB.array as Float32Array;
    let n = 0;
    let y = 0;
    const put = (x: number, z: number, yaw: number, slot: Slot, scale: number) => {
      if (n >= this.max) return;
      // not on (or under) a road off the ground: a deck within 16 m above would be at that height
      if (!Number.isNaN(this.game.level_y(x, z, 8, 8))) return;
      A.set([x, y, z, yaw], n * 4);
      B.set([SIZE[slot][0] * scale, SIZE[slot][1] * scale, slot, 0], n * 4);
      n++;
    };
    for (let i = 0; i < a.length; ) {
      const kind = a[i] & 15, w = a[i + 1], cnt = a[i + 2];
      const p = i + 3;
      i += 3 + cnt * 2;
      // alleys without a marked carriageway and pedestrian ways keep the shader's look
      if (w < 4.5 || kind === 6 || kind === 7) continue;
      y = (ROAD_Y[kind] ?? 0.03) + 0.008;
      const half = w / 2;
      for (let k = 0; k + 1 < cnt; k++) {
        const ax = a[p + k * 2], az = a[p + k * 2 + 1], bx = a[p + k * 2 + 2], bz = a[p + k * 2 + 3];
        const l = Math.hypot(bx - ax, bz - az);
        if (l < 0.5) continue;
        const dx = (bx - ax) / l, dz = (bz - az) / l;
        const nx = -dz, nz = dx;
        const yaw = Math.atan2(dx, dz);
        const lanes = Math.max(1, Math.round(w / 3.25));
        const lw = w / lanes;
        // A lane line sealed along its length (the joint between two paving passes), per road piece.
        const seal = rng((Math.floor(ax) * 92837111) ^ (Math.floor(az) * 689287499) ^ 0x2545f491);
        const sealed = lanes > 1 && seal() < 0.35 ? 1 + Math.floor(seal() * (lanes - 1)) : 0;
        // stations every 2.5 m along the segment; each draws per lane, keyed to the place so a
        // later gather (or the other end of a joined segment) puts the same thing in the same spot
        for (let s = 1.25; s < l; s += 2.5) {
          const cx = ax + dx * s, cz = az + dz * s;
          if ((cx - px) ** 2 + (cz - pz) ** 2 > R * R) continue;
          const r = rng((Math.floor(cx * 0.4) * 73856093) ^ (Math.floor(cz * 0.4) * 19349663) ^ 0x5bd1e995);
          for (let ln = 0; ln < lanes; ln++) {
            const lo = -half + (ln + 0.5) * lw; // lane centre
            const u = r();
            const off = lo + (r() - 0.5) * (lw - 0.8);
            const sc = 0.75 + 0.5 * r();
            if (u < 0.07) put(cx + nx * off, cz + nz * off, yaw + (r() - 0.5) * 0.7, 0, sc);
            else if (u < 0.1) put(cx + nx * off, cz + nz * off, r() * 6.28, 1, sc);
            else if (u < 0.15) put(cx + nx * lo, cz + nz * lo, r() * 6.28, 2, sc); // drips mid-lane
            else if (u < 0.165) put(cx + nx * off, cz + nz * off, r() * 6.28, 3, sc);
            else if (u < 0.185) put(cx + nx * (lo + (r() - 0.5) * 0.6), cz + nz * (lo + (r() - 0.5) * 0.6), yaw + (r() - 0.5) * 0.15, 5, sc);
            else if (u < 0.25) put(cx + nx * off, cz + nz * off, r() * 6.28, 7, sc);
          }
          // grit banked in the gutters
          if (w > 6) for (const side of [-1, 1]) if (r() < 0.45) put(cx + nx * side * (half - 0.28), cz + nz * side * (half - 0.28), side > 0 ? yaw : yaw + Math.PI, 4, 0.8 + 0.4 * r());
          if (sealed && Math.floor(s / 2.5) % 2 === 0) {
            const lo = -half + sealed * lw;
            put(cx + nx * lo, cz + nz * lo, yaw, 6, 1);
          }
        }
      }
    }
    this.geo.instanceCount = n;
    this.iA.addUpdateRange(0, n * 4);
    this.iB.addUpdateRange(0, n * 4);
    this.iA.needsUpdate = this.iB.needsUpdate = true;
    this.stats.decals = n;
  }
}
