// The BASE canopy (하늘결 BASE 낙하산, bought at an outdoor shop or the black market): off a tall
// roof, Space or E in the air opens it (at least 5 m up). Under it the fall slows to a glide:
// A / D turn, W dives faster and sinks more, S brakes and sinks less. It lands him on his feet
// wherever the feet come down (a roof, the street) and is used up.
//
// The fall is not a fall while the canopy is open: play/climb.ts forgets the flight each frame
// (no fall damage on landing) and play/tumble.ts does not throw the body (moves.glide); with a
// canopy in the bag a long fall does not go limp before it could be opened (moves.chuteReady).
// Opened too low to slow down, the landing is as hard as the speed it still has.
//
// The canopy is a ram-air wing of nine cells on an arc (span 7 m, chord 2.6 m: a BASE canopy of
// about 20 m²), its ripstop cloth drawn in render/intex.ts, the lines to the shoulders.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Moves } from './moves';
import type { Climb } from './climb';
import { BIT } from '../platform/input';
import { mat } from '../render/intex';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface ChuteDeps {
  game: Game;
  scene: THREE.Scene;
  moves: Moves;
  climb: Climb;
  /** The player can act (on foot, no menu). */
  free: () => boolean;
  /** How many canopies are in the bag, and one taken out. */
  have: () => number;
  take: () => void;
  /** Movement keys (platform/input.ts BIT). */
  bits: () => number;
  toast: (text: string, ms?: number) => void;
  sound: (name: string, vol?: number) => void;
}

const SPAN = 7.0, CHORD = 2.6, CELLS = 9, ARC = 0.62, RISE = 3.4;
/** Glide: forward speed and sink (m/s) for brakes, hands up, full flight. */
const SLOW = [3.6, 3.4], TRIM = [7.5, 4.6], FAST = [10.5, 6.2];
const MIN_UP = 5;

function canopyMesh(): THREE.Group {
  const g = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];
  const R = SPAN / 2 / Math.sin(ARC);
  const tips: THREE.Vector3[] = [];
  for (let i = 0; i < CELLS; i++) {
    const a = -ARC + ((i + 0.5) * 2 * ARC) / CELLS;
    const w = (2 * R * Math.sin(ARC / CELLS)) * 1.02;
    const b = new THREE.BoxGeometry(w, 0.34, CHORD, 1, 1, 1);
    // the leading edge thicker than the trailing (an airfoil's taper)
    const p = b.getAttribute('position');
    for (let k = 0; k < p.count; k++) if (p.getZ(k) < 0 && p.getY(k) > 0) p.setY(k, 0.06);
    const uv = b.getAttribute('uv');
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 4);
    b.applyMatrix4(new THREE.Matrix4().makeRotationZ(-a).setPosition(Math.sin(a) * R, Math.cos(a) * R - R, 0));
    parts.push(b.toNonIndexed());
    for (const z of [CHORD * 0.4, -CHORD * 0.1, -CHORD * 0.45]) tips.push(new THREE.Vector3(Math.sin(a) * (R - 0.17), Math.cos(a) * (R - 0.17) - R, z));
  }
  const geo = mergeGeometries(parts)!;
  for (const q of parts) q.dispose();
  const cloth = new THREE.Mesh(geo, mat('canopyCloth'));
  cloth.castShadow = true;
  g.add(cloth);
  // the lines: from the cells' undersides to the two risers at the shoulders
  const lp: number[] = [];
  for (const t of tips) {
    const sx = t.x < 0 ? -0.22 : 0.22;
    lp.push(t.x, t.y, t.z, sx, -RISE, 0.05);
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b2b }));
  g.add(lines);
  g.frustumCulled = false;
  return g;
}

export class Chute {
  /** Open over him: the heading flown, the speed, how far open (0..1). */
  open: { yaw: number; speed: number; k: number; t: number } | null = null;
  private mesh: THREE.Group | null = null;
  /** The canopy left lying after a landing (collapsing). */
  private down: { g: THREE.Group; t: number } | null = null;
  private turn = 0;
  /** The player's heading and speed last frame (Space and E come between frames). */
  private last = [0, 0];
  stats = { opened: 0, landed: 0, tooLow: 0, maxGlide: 0 };

  constructor(private d: ChuteDeps) {
    d.moves.onAirSpace = () => this.deploy();
  }

  /** Space or E in the air: the canopy out (false: none, or too low, or not falling). */
  deploy(): boolean {
    const { moves } = this.d;
    if (this.open || moves.act !== 'air' || !this.d.free() || this.d.game.underground()) return false;
    if (this.d.have() <= 0) return false;
    if (moves.lift < MIN_UP) {
      this.stats.tooLow++;
      this.d.toast('너무 낮아서 낙하산을 펼 수 없습니다', 1400);
      return false;
    }
    this.d.take();
    this.open = { yaw: this.last[0], speed: Math.max(2, this.last[1]), k: 0, t: 0 };
    this.mesh ??= canopyMesh();
    this.d.scene.add(this.mesh);
    this.mesh.visible = true;
    this.stats.opened++;
    this.d.sound('cloth_roll', 0.9);
    this.d.toast('낙하산을 폈습니다 · A/D 방향, W 빠르게, S 감속', 2400);
    return true;
  }

  /** Before climb.pre (the flight is forgotten while under the canopy). */
  update(dt: number, pv: Float32Array) {
    const { moves, climb } = this.d;
    moves.chuteReady = !this.open && this.d.have() > 0;
    this.last = [pv[3], pv[4]];
    this.collapse(dt);
    const o = this.open;
    if (!o) return;
    if (moves.act !== 'air' || this.d.game.underground() || pv[1] < -1) {
      this.land(pv);
      return;
    }
    o.t += dt;
    o.k = Math.min(1, o.t / 1.1);
    const bits = this.d.bits();
    const want = (bits & BIT.LEFT ? 1 : 0) - (bits & BIT.RIGHT ? 1 : 0);
    this.turn += (want - this.turn) * Math.min(1, dt * 3);
    o.yaw += this.turn * 0.95 * dt;
    const [sp, sink] = bits & BIT.FWD ? FAST : bits & BIT.BACK ? SLOW : TRIM;
    // (fully open only after a second: the sink and the speed come to the glide's as it fills)
    o.speed += (sp * (0.4 + 0.6 * o.k) - o.speed) * Math.min(1, dt * 1.2);
    moves.glide = { sink: sink + (1 - o.k) * 6, vx: Math.sin(o.yaw) * o.speed, vz: Math.cos(o.yaw) * o.speed };
    this.d.game.place_player(pv[0], pv[2], o.yaw, o.speed);
    climb.clearFall();
    this.stats.maxGlide = Math.max(this.stats.maxGlide, Math.round(moves.lift));
    // the canopy over him, banked into the turn
    const m = this.mesh!;
    const feet = pv[1] + Math.max(0, moves.lift);
    const s = 0.2 + 0.8 * o.k;
    m.position.set(pv[0] + Math.sin(o.yaw) * 0.3, feet + 1.45 + RISE * (0.5 + 0.5 * o.k), pv[2] + Math.cos(o.yaw) * 0.3);
    m.rotation.set(0, 0, 0);
    m.rotateY(o.yaw);
    m.rotateZ(-this.turn * 0.3);
    m.rotateX(-0.08 - (bits & BIT.BACK ? 0.12 : 0));
    m.scale.set(s, 0.6 + 0.4 * o.k, 0.7 + 0.3 * o.k);
  }

  /** Down: the canopy comes down behind him and is put away. */
  private land(pv: Float32Array) {
    this.open = null;
    this.d.moves.glide = null;
    this.d.climb.clearFall();
    this.stats.landed++;
    this.d.sound('cloth', 0.7);
    if (this.mesh) {
      this.down = { g: this.mesh, t: 0 };
      this.mesh = null;
    }
    void pv;
  }

  private collapse(dt: number) {
    const c = this.down;
    if (!c) return;
    c.t += dt;
    const k = Math.min(1, c.t / 1.6);
    const g = c.g;
    g.position.y -= dt * 5.5 * (1 - k * 0.5);
    // gathered in as it drops, so it does not hang over the camera
    g.scale.y = Math.max(0.05, g.scale.y * (1 - dt * 1.5));
    g.scale.x = g.scale.z = Math.max(0.15, g.scale.x * (1 - dt * 1.2));
    g.rotateX(dt * 0.9);
    if (k >= 1) {
      this.d.scene.remove(g);
      this.mesh = g;
      g.visible = false;
      this.down = null;
    }
  }

  state() {
    const o = this.open;
    return { open: o ? { yaw: +o.yaw.toFixed(2), speed: +o.speed.toFixed(2), k: +o.k.toFixed(2) } : null, have: this.d.have(), ready: this.d.moves.chuteReady, lift: +this.d.moves.lift.toFixed(2), act: this.d.moves.act, ...this.stats };
  }
}
