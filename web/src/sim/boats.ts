// Boats at the Han's landings (render/hanriver.ts DOCK_SITES): a hire company's outboard
// runabouts and the parks' pedal duck boats, moored along each pontoon. F beside one (on the
// pontoon or swimming) takes the helm; W/S throttle, A/D steer; F again gets off onto the
// pontoon or a step if one is in reach, otherwise into the water.
//
// The boat rides the river's ripples (heave, pitch and roll from a few slow waves), squats and
// lifts its bow with speed, heels into turns and leaves a wake (foam rings stretched along its
// course, spray at the bow). It stops against the banks, the islands' shores and the bridge
// piers with a bump (hard knocks are felt by the driver). The core only learns where the
// player is (driving mode); the police lose sight of anyone out on the water, as of a swimmer.
import * as THREE from 'three';
import { BANK_EDGE, DOCK_TOP, Y_WATER, bankFloor, type HanRiver } from '../render/hanriver';
import { BoatMeshes, type BoatKind } from '../render/boats';
import { BIT } from '../platform/input';
import type { WaterFx } from '../render/splash';
import type { WaterAudio } from '../audio/water';

interface Spec {
  /** top speed ahead / astern (m/s), acceleration (m/s²), turn rate at speed (rad/s) */
  vmax: number;
  vback: number;
  acc: number;
  turn: number;
  /** half length, half beam (m), for collisions */
  hl: number;
  hb: number;
}

const SPECS: Record<BoatKind, Spec> = {
  // a 40-60 hp outboard runabout: about 50 km/h flat out
  runabout: { vmax: 14, vback: 3, acc: 3.2, turn: 0.9, hl: 2.7, hb: 1.0 },
  // pedalled: a brisk walk
  duck: { vmax: 1.7, vback: 0.8, acc: 0.6, turn: 0.7, hl: 1.45, hb: 0.95 },
};

export interface Boat {
  i: number;
  kind: BoatKind;
  name: string;
  mesh: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  /** speed along the heading (m/s), yaw rate */
  v: number;
  w: number;
  y: number;
  pitch: number;
  roll: number;
  wakeT: number;
}

/** Hire company of the runabouts and the duck boats (fictional; docs/brand-bible.md). */
const FLEET = { runabout: '물살마리나', duck: '꽥꽥나루' };
const STRIPES = ['#2a6b74', '#8c3b36', '#3d4f7a'];

export class Boats {
  readonly list: Boat[] = [];
  /** the boat the player is at the helm of */
  aboard: Boat | null = null;
  private meshes: BoatMeshes;
  private t = 0;
  private throttle = 0;

  constructor(private han: HanRiver, scene: THREE.Scene, private fx: WaterFx, private snd: WaterAudio) {
    this.meshes = new BoatMeshes(scene);
    let n = 0;
    for (const d of han.docks) {
      this.meshes.pontoon(d);
      // moored along the river side of the pontoon, bows upstream-ish (along the bank)
      const kinds: BoatKind[] = d.name === '망원' || d.name === '이촌' ? ['duck', 'duck', 'runabout'] : ['runabout', 'runabout'];
      kinds.forEach((kind, k) => {
        const off = (k - (kinds.length - 1) / 2) * (kind === 'duck' ? 3.6 : 6.2);
        const out = d.hw + SPECS[kind].hb + 0.35;
        const x = d.x + d.tx * off + d.nx * out, z = d.z + d.tz * off + d.nz * out;
        const no = `${String(++n).padStart(2, '0')}`;
        const mesh = kind === 'duck' ? this.meshes.duck(no) : this.meshes.runabout(FLEET.runabout, no, STRIPES[n % STRIPES.length]);
        this.list.push({ i: this.list.length, kind, name: `${FLEET[kind]} ${no}`, mesh, x, z, yaw: Math.atan2(d.tx, d.tz), v: 0, w: 0, y: Y_WATER, pitch: 0, roll: 0, wakeT: 0 });
      });
    }
    this.update(0, 0, 0, 0);
  }

  /** The nearest boat within reach of (x, z), or null. */
  near(x: number, z: number, reach = 2.2): Boat | null {
    let best: Boat | null = null, bd = Infinity;
    for (const b of this.list) {
      const s = SPECS[b.kind];
      const dx = x - b.x, dz = z - b.z;
      const ca = Math.cos(b.yaw), sa = Math.sin(b.yaw);
      const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
      const d = Math.max(0, Math.abs(lx) - s.hb) + Math.max(0, Math.abs(lz) - s.hl);
      if (d < reach && d < bd) (best = b), (bd = d);
    }
    return best;
  }

  /** Is (x, z) inside a boat's hull (grown by r)? */
  hullAt(x: number, z: number, r: number, except?: Boat | null): Boat | null {
    for (const b of this.list) {
      if (b === except) continue;
      const s = SPECS[b.kind];
      const dx = x - b.x, dz = z - b.z;
      const ca = Math.cos(b.yaw), sa = Math.sin(b.yaw);
      const lx = dx * ca - dz * sa, lz = dx * sa + dz * ca;
      if (Math.abs(lx) < s.hb + r && Math.abs(lz) < s.hl + r) return b;
    }
    return null;
  }

  board(b: Boat) {
    this.aboard = b;
    this.throttle = 0;
  }

  leave() {
    const b = this.aboard;
    this.aboard = null;
    this.snd.setMotor(false);
    return b;
  }

  /** Where the driver sits (world), and the boat's heading. */
  seat(b: Boat): { x: number; y: number; z: number; yaw: number } {
    const [sx, sy, sz] = b.mesh.userData.seat as number[];
    const p = new THREE.Vector3(sx, sy, sz).applyQuaternion(b.mesh.quaternion).add(b.mesh.position);
    return { x: p.x, y: p.y, z: p.z, yaw: b.yaw };
  }

  /** Ground or water bottom height under (x, z) (the bank's section, islands, pontoons). */
  private bottom(x: number, z: number) {
    const s = this.han.sdf(x, z);
    let f = bankFloor(s);
    const i = this.han.islandFloor(x, z);
    if (i !== null) f = Math.max(f, i);
    if (this.han.dockAt(x, z)) f = Math.max(f, DOCK_TOP);
    return f;
  }

  /** Hits where the hull would be: the bow and stern corners against shallows, piers, pontoons and other boats. */
  private blocked(b: Boat, x: number, z: number, yaw: number) {
    const s = SPECS[b.kind];
    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    for (const [lx, lz] of [[0, s.hl], [s.hb, s.hl * 0.6], [-s.hb, s.hl * 0.6], [s.hb, -s.hl], [-s.hb, -s.hl], [0, -s.hl]]) {
      const wx = x + lx * ca + lz * sa, wz = z - lx * sa + lz * ca;
      if (this.bottom(wx, wz) > Y_WATER - 0.45) return true;
      if (this.han.pierAt(wx, wz, 0.1)) return true;
    }
    return !!this.hullAt(x, z, 0.2, b);
  }

  /**
   * Once a frame. `bits`: movement keys of the driver (0 for none); returns the hardest knock this
   * frame (m/s of speed lost against something), for the driver's health.
   */
  update(dt: number, bits: number, _px: number, _pz: number): number {
    this.t += dt;
    let knock = 0;
    for (const b of this.list) {
      const s = SPECS[b.kind];
      const me = b === this.aboard;
      if (me) {
        const want = bits & BIT.FWD ? 1 : bits & BIT.BACK ? -1 : 0;
        this.throttle += (want - this.throttle) * Math.min(1, dt * 3);
        const steer = (bits & BIT.LEFT ? 1 : 0) - (bits & BIT.RIGHT ? 1 : 0);
        const vt = this.throttle > 0 ? this.throttle * s.vmax : this.throttle * s.vback;
        b.v += Math.sign(vt - b.v) * Math.min(Math.abs(vt - b.v), (vt === 0 ? s.acc * 0.5 : s.acc) * dt);
        // a boat turns about a point ahead of its stern; even slowly the rudder bites a little
        const wt = steer * s.turn * Math.min(1, 0.25 + Math.abs(b.v) / (s.vmax * 0.35)) * Math.sign(b.v || 1);
        b.w += (wt - b.w) * Math.min(1, dt * 2.5);
        if (b.kind === 'runabout') this.snd.setMotor(true, Math.abs(this.throttle), Math.abs(b.v) / s.vmax);
      } else {
        b.v *= 1 - Math.min(1, dt * 0.6);
        b.w *= 1 - Math.min(1, dt * 2);
      }
      if (Math.abs(b.v) > 0.01 || Math.abs(b.w) > 0.001) {
        const yaw = b.yaw + b.w * dt;
        const x = b.x + Math.sin(yaw) * b.v * dt, z = b.z + Math.cos(yaw) * b.v * dt;
        if (this.blocked(b, x, z, yaw)) {
          const hit = Math.abs(b.v);
          if (hit > 2) {
            this.fx.splash(b.x + Math.sin(b.yaw) * s.hl, Y_WATER + 0.1, b.z + Math.cos(b.yaw) * s.hl, Math.min(1.5, hit * 0.12));
            this.snd.splash(Math.min(1, hit * 0.07));
          }
          if (me) knock = Math.max(knock, hit);
          b.v *= -0.25;
          b.w *= 0.3;
        } else {
          b.x = x;
          b.z = z;
          b.yaw = yaw;
        }
      }
      // ripples: three slow waves; planing lifts the bow, a turn heels the boat over
      const sp = Math.abs(b.v);
      const wave = (k: number, a: number, f: number) => a * Math.sin(this.t * f + b.x * k * 0.7 + b.z * k);
      const heave = wave(0.11, 0.05, 1.3) + wave(0.23, 0.025, 2.1);
      const plane = b.kind === 'runabout' ? Math.min(1, sp / 6) * (1 - Math.max(0, (sp - 9) / 10)) : 0;
      b.pitch += ((-0.11 * plane + wave(0.17, 0.02, 1.7)) - b.pitch) * Math.min(1, dt * 3);
      b.roll += ((b.w * sp * 0.035 + wave(0.13, 0.03, 1.1)) - b.roll) * Math.min(1, dt * 3);
      b.y = Y_WATER + heave + plane * 0.08 - (b.kind === 'duck' ? 0.12 : 0.18);
      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.set(b.pitch, b.yaw, b.roll, 'YXZ');
      // wake
      if (sp > 0.5) {
        b.wakeT -= dt;
        if (b.wakeT <= 0) {
          b.wakeT = b.kind === 'runabout' ? Math.max(0.08, 0.35 - sp * 0.02) : 0.5;
          const sx = b.x - Math.sin(b.yaw) * s.hl, sz = b.z - Math.cos(b.yaw) * s.hl;
          this.fx.ring(sx, Y_WATER + 0.03, sz, s.hb * 0.8, s.hb * 2 + sp * 0.5, 2.5 + sp * 0.15, Math.min(0.9, 0.35 + sp * 0.05), b.yaw, 1.6 + sp * 0.06);
          if (sp > 5) this.fx.splash(b.x + Math.sin(b.yaw) * s.hl * 0.6, Y_WATER + 0.15, b.z + Math.cos(b.yaw) * s.hl * 0.6, Math.min(0.5, sp * 0.03), Math.sin(b.yaw) * sp, Math.cos(b.yaw) * sp);
        }
      }
    }
    return knock;
  }

  /** Debug list. */
  info() {
    return this.list.map((b) => ({ i: b.i, kind: b.kind, name: b.name, x: +b.x.toFixed(1), z: +b.z.toFixed(1), yaw: +b.yaw.toFixed(2), v: +b.v.toFixed(2), aboard: b === this.aboard, edge: BANK_EDGE }));
  }
}
