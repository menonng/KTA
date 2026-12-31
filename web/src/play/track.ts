// On the tracks. A platform's screen doors keep everyone off the line, until one of their fixed
// glass panes is broken (play/glass.ts) or the staff door in the platform's end wall is used (E):
// then the player can step down onto the track bed, 1.1 m below the platform, walk along the
// line through the running tunnel to the next station, and climb back up where a pane is gone or
// at that station's staff door. Nobody is allowed down there: the wanted level goes up.
//
// The core keeps the player on the station's floors only. Down on the track it is put in its
// "driving" mode (as for a car or a swimmer, play/swim.ts) and only told where the player is.
// The walk follows the line's own track as the trains run it (sim/metroroute.ts hopPath, from
// this station to the next built one in the way the player walks), re-made at each station; the
// tunnel tube round the player is drawn by the same builder as the ride's (render/ridetunnel.ts),
// a few hundred metres of it at a time, and dropped when the player is back on a platform, so
// the map itself holds nothing more.
//
// Trains. The stations' own trains run in and out on their timetable (render/subwaytrain.ts):
// they cannot stop, and one moving at more than a walking pace kills whoever is in its way (a
// standing one is just in the way). Between stations, out of the timetable's reach, a train
// comes along the tunnel now and then: its driver sounds the horn and brakes on seeing someone,
// too late at line speed. The safe places are the refuge walkway along the tunnel wall, the gap
// between the two tracks and (in a station) the outer side of the track bed. There is no third
// rail in Seoul's tunnels (overhead conductor bar), so the track itself does not shock.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm.js';
import type { Station, StopBox } from '../render/station';
import { RideTunnel } from '../render/ridetunnel';
import { RailNet, hopPath, straightPath, trackX, type HopPath, type Path } from '../sim/metroroute';
import { LINES, seqOf } from '../sim/stations';
import { doorX, edgeOf } from '../sim/platform';
import { boxToLocal as toLocal, boxToWorld as toWorld, boxYaw, doorLz, doorS } from '../sim/boxline';
import { BIT } from '../platform/input';
import { BODY_H, BODY_L, BODY_W, CLOSE0, OPEN1, cabTex, canvasTex, roofTex, sideTex, underTex } from '../render/subwaytrain';
import type { Ride } from '../sim/metro';
import { WaterAudio } from '../audio/water';
import { STATION_GLASS } from './glass';
import type { Play } from './play';
import type { Moves } from './moves';
import type { People } from '../render/humans';
import type { Audio } from '../audio/audio';
import type { Hud } from '../hud/hud';
import type { Glass } from './glass';

type Mode = 'off' | 'drop' | 'bed' | 'climb' | 'dead';

/** Track bed below the platform floor (station.ts draws its top 1.1 m down), and in the tube. */
const BED_STATION = -1.1, BED_TUNNEL = -1.26;
/** Refuge walkway along the tunnel's outer wall: height over the car floor, width. */
const WALK_H = -0.3, WALK_W = 0.75;
/** The tube's wall from the outer track's centre (ridetunnel.ts WALL), less a body radius. */
const WALL_IN = 2.3 - 0.32;
/** A train's half width and a body radius: closer than this to a track's centre is in the way. */
const FOUL = BODY_W / 2 + 0.25;
/** Faster than this (m/s) a train kills; slower, it shoves. */
const KILL_V = 3;
const WALK_V = 1.5, RUN_V = 3.6;
/** Tunnel trains: line speed, braking, how far the driver sees in the curving dark tube. */
const LINE_V = 16.7, BRAKE = 1.1, SIGHT = 90, TCARS = 8;

interface Deps {
  game: Game;
  station: Station;
  play: Play;
  moves: Moves;
  people: People;
  audio: Audio;
  hud: Hud;
  scene: THREE.Scene;
  glass: Glass;
  ride: Ride;
  /** The map's subway tracks (Game.rails). */
  rails: () => Float32Array | null;
  /** Its track in the open with the rail levels (Game.rail_tracks). */
  tracks: () => Float32Array | null;
  /** True while the ride or a bus has the player. */
  busy: () => boolean;
}

/** A pane of the screen doors that is broken: centre, the unit normal, half width. */
interface Gap { x: number; y: number; z: number; nx: number; nz: number; hw: number }

/** A train running through the tunnel between the stations' reach: its front's s, speed, way. */
interface TunnelTrain { s: number; v: number; dir: 1 | -1; braking: boolean; stopped: number }

const IDENT = new THREE.Matrix4();

/** The staff door in a platform's end wall: grey steel, a vision panel, the sign. */
function doorTex() {
  return canvasTex(256, 512, (g) => {
    g.fillStyle = '#7d8790';
    g.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 1800; i++) {
      const v = 110 + Math.random() * 40;
      g.fillStyle = `rgba(${v},${v + 6},${v + 12},0.25)`;
      g.fillRect(Math.random() * 256, Math.random() * 512, 2, 1);
    }
    // frame and the panel lines
    g.strokeStyle = '#4c545b';
    g.lineWidth = 10;
    g.strokeRect(5, 5, 246, 502);
    g.lineWidth = 2;
    g.strokeRect(30, 40, 196, 420);
    // vision panel (wired glass)
    g.fillStyle = '#2b3338';
    g.fillRect(150, 70, 56, 110);
    g.strokeStyle = 'rgba(200,210,215,0.35)';
    for (let k = 0; k < 120; k += 12) {
      g.beginPath();
      g.moveTo(150, 70 + k);
      g.lineTo(206, 70 + k);
      g.stroke();
    }
    // push bar and the lock
    g.fillStyle = '#c9ced2';
    g.fillRect(40, 270, 176, 14);
    g.fillStyle = '#30363a';
    g.fillRect(196, 300, 14, 26);
    // the sign: red band, white letters
    g.fillStyle = '#b8231d';
    g.fillRect(40, 200, 100, 56);
    g.fillStyle = '#ffffff';
    g.font = 'bold 15px sans-serif';
    g.textAlign = 'center';
    g.fillText('관계자외', 90, 222);
    g.fillText('출입금지', 90, 244);
    g.fillStyle = '#f2f2ea';
    g.fillRect(40, 340, 176, 40);
    g.fillStyle = '#222';
    g.font = 'bold 18px sans-serif';
    g.fillText('선로 출입문', 128, 367);
    // kick plate with the hazard stripes
    for (let x = -60; x < 256; x += 28) {
      g.fillStyle = '#e0b21f';
      g.beginPath();
      g.moveTo(x, 512);
      g.lineTo(x + 14, 512);
      g.lineTo(x + 54, 470);
      g.lineTo(x + 40, 470);
      g.fill();
    }
    g.fillStyle = 'rgba(20,20,20,0.6)';
    g.fillRect(0, 466, 256, 4);
  });
}

/** The glow of a train's headlights in the dark (additive, no light added). */
function glowTex() {
  return canvasTex(128, 128, (g) => {
    const grd = g.createRadialGradient(64, 64, 2, 64, 64, 62);
    grd.addColorStop(0, 'rgba(255,250,230,1)');
    grd.addColorStop(0.18, 'rgba(255,236,190,0.55)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
  });
}

export class Track {
  mode: Mode = 'off';
  x = 0;
  z = 0;
  /** feet height */
  y = 0;
  yaw = 0;
  private vx = 0;
  private vz = 0;
  /** The walk: from box A to box N (-1: a dead end past A) along `hop`; s and u on its path. */
  private A = -1;
  private N = -1;
  private hop: HopPath | null = null;
  private s = 0;
  private u = 0;
  private si = 0;
  /** On the refuge walkway; beside a platform (the station's own bed) last frame. */
  private onWalk = false;
  private inBox = true;
  private net: RailNet | null | undefined;
  private tunnel = new RideTunnel();
  private anim = { t: 0, dur: 0.5, x0: 0, z0: 0, y0: 0, x1: 0, z1: 0, y1: 0, up: false };
  /** Box trains' last place (box * 2 + track → local z) for their speed. */
  private lastZ = new Map<number, number>();
  private tt: TunnelTrain | null = null;
  private ttWait = 30;
  private ttMesh: { body: THREE.InstancedMesh; cab: THREE.Mesh; glow: THREE.Sprite; band: string } | null = null;
  private doors: THREE.Mesh[] = [];
  private doorBox = -1;
  private snd: WaterAudio;
  private crimeT = -1e9;
  private toastT = -1e9;
  private clock = 0;
  private pushT = 0;
  private m = new THREE.Matrix4();
  /** Last thing that happened (tests). */
  private log: string[] = [];

  constructor(private d: Deps) {
    this.tunnel.skipPlatforms = true;
    d.scene.add(this.tunnel.group);
    this.snd = new WaterAudio(d.audio);
  }

  private boxes() {
    return this.d.station.boxes;
  }

  /** Down on the track (the ride's platform-side camera rules do not apply). */
  get active() {
    return this.mode !== 'off';
  }

  private note(s: string) {
    this.log.push(`${this.clock.toFixed(1)} ${s}`);
    if (this.log.length > 30) this.log.shift();
  }

  private say(s: string, ms = 2600) {
    if (this.clock - this.toastT < 1.5) return;
    this.toastT = this.clock;
    this.d.hud.toast(s, ms);
  }

  // ------------------------------------------------------------------ the line

  private boxOf(name: string, line: number) {
    const B = this.boxes();
    for (let j = 0; j < B.length; j++) if (B[j].name === name && B[j].line === line) return j;
    return -1;
  }

  /** The next built station from box a along the line whose platform lies `dir` along a's axis. */
  private neighbour(a: number, dir: number) {
    const B = this.boxes(), A = B[a];
    const seq = seqOf(A.line, A.name);
    const idx = seq.indexOf(A.name);
    let best = -1, bd = Infinity;
    if (idx >= 0) {
      for (const sd of [1, -1]) {
        for (let j = idx + sd; j >= 0 && j < seq.length; j += sd) {
          const b = this.boxOf(seq[j], A.line);
          if (b < 0 || b === a) continue;
          const ax = Math.sin(A.yaw) * dir, az = Math.cos(A.yaw) * dir;
          const dx = B[b].cx - A.cx, dz = B[b].cz - A.cz;
          const ahead = dx * ax + dz * az, dist = Math.hypot(dx, dz);
          if (ahead > 0.3 * dist && dist < bd) (bd = dist), (best = b);
          break;
        }
      }
    }
    return best;
  }

  private rail() {
    if (this.net === undefined) {
      const r = this.d.rails();
      this.net = r && r.length ? new RailNet(r, this.d.tracks()) : null;
    }
    return this.net;
  }

  /** The walk from box b, the way `dir` along its axis: the track running that way, to the next station. */
  private base(b: number, dir: number): boolean {
    const B = this.boxes(), A = B[b];
    const i = A.run[0] === dir ? 0 : A.run[1] === dir ? 1 : 0;
    const nb = this.neighbour(b, A.run[i]);
    if (b === this.A && nb === this.N && this.hop && A.run[i] === this.pathDirA()) return false;
    let hp: HopPath;
    if (nb >= 0) {
      const N = B[nb];
      const ux = N.cx - A.cx, uz = N.cz - A.cz;
      const dd = ux * Math.sin(N.yaw) + uz * Math.cos(N.yaw) >= 0 ? 1 : -1;
      const j = N.one ?? (N.run[0] === dd ? 0 : 1);
      hp = hopPath(this.rail(), A, i, N, j);
    } else hp = straightPath(A, i, A.hz + 200, A.hz + 420);
    this.A = b;
    this.N = nb;
    this.hop = hp;
    this.tunnel.setPath(hp.path);
    this.tt = null;
    this.project(true);
    this.note(`base ${A.name}(${A.line}) -> ${nb >= 0 ? B[nb].name : 'end'} len=${hp.path.len.toFixed(0)} s=${this.s.toFixed(1)} u=${this.u.toFixed(2)}`);
    return true;
  }

  /** The way the walk's own track runs along box A's axis. */
  private pathDirA() {
    const p = this.hop?.path;
    if (!p || this.A < 0) return 1;
    const A = this.boxes()[this.A];
    const i = Math.min(p.n - 1, Math.round(this.hop!.sA / p.step));
    return Math.sin(p.yaw[i]) * Math.sin(A.yaw) + Math.cos(p.yaw[i]) * Math.cos(A.yaw) >= 0 ? 1 : -1;
  }

  /** s and u of (x, z) on the path (nearest sample searched round the last one, or everywhere). */
  private project(all = false) {
    const p = this.hop!.path;
    let best = this.si, bd = Infinity;
    const i0 = all ? 0 : Math.max(0, this.si - 30), i1 = all ? p.n - 1 : Math.min(p.n - 1, this.si + 30);
    for (let i = i0; i <= i1; i++) {
      const dx = this.x - p.x[i], dz = this.z - p.z[i], dd = dx * dx + dz * dz;
      if (dd < bd) (bd = dd), (best = i);
    }
    this.si = best;
    const yw = p.yaw[best], dx = this.x - p.x[best], dz = this.z - p.z[best];
    this.s = best * p.step + dx * Math.sin(yw) + dz * Math.cos(yw);
    this.u = dx * Math.cos(yw) - dz * Math.sin(yw);
  }

  private at(s: number) {
    const p = this.hop!.path;
    const f = Math.max(0, Math.min(p.n - 1.0001, s / p.step)), i = Math.floor(f), t = f - i;
    const yw = p.yaw[i] + Math.atan2(Math.sin(p.yaw[i + 1] - p.yaw[i]), Math.cos(p.yaw[i + 1] - p.yaw[i])) * t;
    return { x: p.x[i] + (p.x[i + 1] - p.x[i]) * t, z: p.z[i] + (p.z[i + 1] - p.z[i]) * t, y: p.y[i] + (p.y[i + 1] - p.y[i]) * t, yaw: yw, ut: p.ut[i] + (p.ut[i + 1] - p.ut[i]) * t, cut: p.cut[i] };
  }

  /** The station box whose platform (and track bed beside it) the point is in, with local x, z. */
  private boxAt(x: number, z: number, beyond = 0): { b: number; lx: number; lz: number } | null {
    for (const b of [this.A, this.N]) {
      if (b < 0) continue;
      const B = this.boxes()[b];
      const [lx, lz] = toLocal(B, x, z);
      if (Math.abs(lz) <= B.hz + beyond && Math.abs(lx) < B.hx + 6) return { b, lx, lz };
    }
    return null;
  }

  /** The track bed's sides across box b (local x), for a walker now at local x `lx`. */
  private bedSpan(B: StopBox, lx: number): [number, number] {
    if (B.side) return [-(edgeOf(B) - 0.3), edgeOf(B) - 0.3];
    const sg = lx >= 0 ? 1 : -1;
    const a = sg * (B.hx + 0.3), b = sg * (B.hx + 5.2);
    return [Math.min(a, b), Math.max(a, b)];
  }

  /** The tube's sides at s (u), and the refuge walkway's band. */
  private tubeSpan(s: number) {
    const q = this.at(s);
    const lo = Math.min(0, q.ut) - WALL_IN, hi = Math.max(0, q.ut) + WALL_IN;
    const ow = -(Math.sign(q.ut) || 1);
    const walk: [number, number] = ow > 0 ? [hi - WALK_W + 0.1, hi] : [lo, lo + WALK_W - 0.1];
    return { lo, hi, walk, q };
  }

  // ------------------------------------------------------------------ the screen doors

  /** Broken screen-door panes near (x, z) at platform height y0. */
  private gaps(x: number, z: number, y0: number, r = 2.5): Gap[] {
    const panes = (this.d.glass as unknown as { panes: Map<string, { set: unknown; pi: number; broken: boolean; c: THREE.Vector3; n: THREE.Vector3; hw: number }> }).panes;
    const out: Gap[] = [];
    for (const p of panes.values()) {
      if (!p.broken || p.set !== STATION_GLASS) continue;
      if (STATION_GLASS.panels[p.pi]?.tag !== 'psd') continue;
      if (Math.abs(p.c.y - (y0 + 1.15)) > 0.8 || Math.hypot(p.c.x - x, p.c.z - z) > r + p.hw) continue;
      out.push({ x: p.c.x, y: p.c.y, z: p.c.z, nx: p.n.x, nz: p.n.z, hw: p.hw });
    }
    return out;
  }

  /** The platform box the player stands on (on its floor), with local x, z. */
  private platformAt(x: number, z: number, y: number) {
    const B = this.boxes();
    for (let b = 0; b < B.length; b++) {
      const s = B[b];
      if (y < s.y0 - 0.3 || y > s.y0 + 0.8) continue; // (on a bench or a box: still the platform)
      const [lx, lz] = toLocal(s, x, z);
      if (Math.abs(lz) <= s.hz + 0.5 && Math.abs(lx) <= s.hx + 0.5) return { b, lx, lz };
    }
    return null;
  }

  /** The staff doors of box b: per end and platform edge, where they stand and their facing. */
  private staffDoors(b: number) {
    const B = this.boxes()[b];
    const out: { x: number; z: number; yaw: number; lx: number; lz: number; end: number; side: number }[] = [];
    for (const end of [-1, 1]) {
      for (const side of [-1, 1]) {
        const lx = side * (B.side ? edgeOf(B) + 0.6 : B.hx - 0.6), lz = end * (B.hz - 0.04);
        const [x, z] = toWorld(B, lx, lz);
        out.push({ x, z, yaw: boxYaw(B, lz) + (end > 0 ? Math.PI : 0), lx, lz, end, side });
      }
    }
    return out;
  }

  /** The door meshes stand in the box the player is in (one set, moved). */
  private showDoors(b: number) {
    if (b === this.doorBox) return;
    this.doorBox = b;
    if (!this.doors.length) {
      const mat = new THREE.MeshStandardMaterial({ map: doorTex(), roughness: 0.55, metalness: 0.35 });
      const frame = new THREE.MeshStandardMaterial({ map: doorTex(), color: 0x6c747a, roughness: 0.6, metalness: 0.4 });
      const geo = new THREE.BoxGeometry(0.95, 2.1, 0.06);
      geo.translate(0, 1.05, 0);
      for (let k = 0; k < 4; k++) {
        const m = new THREE.Mesh(geo, [frame, frame, frame, frame, mat, mat]);
        m.name = 'staff door';
        this.doors.push(m);
        this.d.scene.add(m);
      }
    }
    const list = b >= 0 ? this.staffDoors(b) : [];
    this.doors.forEach((m, k) => {
      const q = list[k];
      m.visible = !!q;
      if (!q) return;
      const B = this.boxes()[b];
      m.position.set(q.x, B.y0, q.z);
      m.rotation.set(0, q.yaw, 0);
    });
  }

  // ------------------------------------------------------------------ entering and leaving

  /** Onto the track bed at (x1, z1) from the platform (animated step down). */
  private startDrop(pv: Float32Array, b: number, x1: number, z1: number, via: string) {
    const { game, moves } = this.d;
    const B = this.boxes()[b];
    this.x = pv[0];
    this.z = pv[2];
    this.y = pv[1];
    this.yaw = pv[3];
    this.vx = this.vz = 0;
    moves.act = 'none';
    moves.lift = 0;
    moves.vy = 0;
    game.set_player_air(0, false, 0, 0);
    game.set_driving(true);
    this.anim = { t: 0, dur: 0.55, x0: this.x, z0: this.z, y0: this.y, x1, z1, y1: B.y0 + BED_STATION, up: false };
    this.mode = 'drop';
    this.onWalk = false;
    this.lastZ.clear();
    this.ttWait = 25 + Math.random() * 20;
    // the walk starts along the box, the way the player faces
    const fz = Math.sin(this.yaw) * Math.sin(B.yaw) + Math.cos(this.yaw) * Math.cos(B.yaw);
    const savedX = this.x, savedZ = this.z;
    this.x = x1;
    this.z = z1;
    this.A = -1;
    this.base(b, fz >= 0 ? 1 : -1);
    this.x = savedX;
    this.z = savedZ;
    this.tunnel.update(this.s, IDENT, true);
    if (this.clock - this.crimeT > 60) {
      this.crimeT = this.clock;
      this.d.play.crime(1, '선로 무단 출입');
    }
    this.note(`drop ${via} at ${B.name}`);
  }

  /** Back up onto the platform at (x1, z1) (animated climb). */
  private startClimb(b: number, x1: number, z1: number) {
    const B = this.boxes()[b];
    this.anim = { t: 0, dur: 0.95, x0: this.x, z0: this.z, y0: this.y, x1, z1, y1: B.y0, up: true };
    this.mode = 'climb';
    this.vx = this.vz = 0;
    this.d.moves.events.push('clamber');
    this.note(`climb at ${B.name}`);
  }

  /** Let go of the player, wherever he is put next (play/testmode.ts). */
  letGo() {
    if (this.mode !== 'off') this.exit(null);
  }

  /** Done: back to the core on the platform floor (or just let go: teleported, respawned). */
  private exit(onFloor: [number, number, number] | null) {
    const { game } = this.d;
    this.mode = 'off';
    game.set_driving(false);
    if (onFloor) {
      game.place_under(onFloor[0], onFloor[1], onFloor[2] + 0.05);
      game.place_player(onFloor[0], onFloor[1], this.yaw, 0);
    }
    this.tunnel.clear();
    this.d.station.mouths(true);
    this.tt = null;
    this.ttHide();
    this.snd.setRumble(0);
    this.hop = null;
    this.A = this.N = -1;
    this.note('exit');
  }

  /** Keys: true when taken. */
  key(code: string, pv: Float32Array): boolean {
    const { play } = this.d;
    if (play.state !== 'play' || play.driving || this.d.busy()) return false;
    if (this.mode === 'off') {
      if (code !== 'KeyE' || !this.d.game.underground()) return false;
      const pl = this.platformAt(pv[0], pv[2], pv[1]);
      if (!pl) return false;
      const door = this.staffDoors(pl.b).find((q) => Math.hypot(q.x - pv[0], q.z - pv[2]) < 1.3);
      if (!door) return false;
      const B = this.boxes()[pl.b];
      // through the door and down its steps onto the track bed past the platform's end
      const lx = B.side ? 0 : door.side * (B.hx + 4.2);
      const [x1, z1] = toWorld(B, lx, door.end * (B.hz + 2.2));
      this.startDrop(pv, pl.b, x1, z1, 'staff door');
      return true;
    }
    if (this.mode !== 'bed') return this.mode === 'drop' || this.mode === 'climb';
    if (code === 'KeyE' || code === 'Space') return this.tryUp(code === 'Space');
    return false;
  }

  /** On the bed: up onto a platform (a broken pane beside, or a staff door at its end), or onto the walkway. */
  private tryUp(space: boolean): boolean {
    const zb = this.boxAt(this.x, this.z, 4);
    if (zb) {
      const B = this.boxes()[zb.b];
      // a gap in the screen doors within reach
      for (const g of this.gaps(this.x, this.z, B.y0, 1.6)) {
        const dx = this.x - g.x, dz = this.z - g.z;
        const along = Math.abs(dx * -g.nz + dz * g.nx), off = Math.abs(dx * g.nx + dz * g.nz);
        if (along > g.hw + 0.15 || off > 1.4) continue;
        // the platform side of the pane
        const [glx] = toLocal(B, g.x, g.z);
        const inward = B.side ? Math.sign(glx) : -Math.sign(glx);
        const [x1, z1] = toWorld(B, glx + inward * 0.7, toLocal(B, g.x, g.z)[1]);
        this.startClimb(zb.b, x1, z1);
        return true;
      }
      // the staff door at this end, from the track side
      for (const q of this.staffDoors(zb.b)) {
        // just past the platform's end, on the bed below the door (beside an island: its side)
        if (Math.abs(zb.lz - q.end * (B.hz + 1.5)) > 2.6) continue;
        if (B.side ? Math.abs(zb.lx) > edgeOf(B) + 0.4 : Math.sign(zb.lx) !== q.side) continue;
        const [x1, z1] = toWorld(B, q.lx, q.lz - q.end * 0.9);
        this.anim = { t: 0, dur: 0.8, x0: this.x, z0: this.z, y0: this.y, x1, z1, y1: B.y0, up: true };
        this.mode = 'climb';
        this.vx = this.vz = 0;
        this.note(`staff door up at ${B.name}`);
        return true;
      }
    } else if (space && this.hop && !this.onWalk) {
      const t = this.tubeSpan(this.s);
      const [a, b] = t.walk;
      if (this.u > a - 0.7 && this.u < b + 0.2) {
        this.onWalk = true;
        this.u = Math.max(a + 0.05, Math.min(b - 0.05, this.u));
        const q = t.q;
        this.x = q.x + this.u * Math.cos(q.yaw);
        this.z = q.z - this.u * Math.sin(q.yaw);
        this.d.moves.events.push('clamber');
        return true;
      }
    }
    if (space) return true;
    this.say('여기서는 올라갈 수 없습니다 · 깨진 스크린도어나 승강장 끝 직원용 문으로 가세요', 1800);
    return true;
  }

  // ------------------------------------------------------------------ every frame

  // ------------------------------------------------------------------ a blast aboard

  /** After a blast in the car the player rides: the train stops at the next station and stays, doors open. */
  private stopAt: { pending: boolean; box: number; track: number; t: number } | null = null;

  blastAboard() {
    if (this.stopAt) return;
    this.stopAt = { pending: true, box: -1, track: -1, t: 0 };
    this.d.hud.toast('비상 상황입니다 · 열차는 다음 역에서 운행을 멈춥니다', 3500);
    this.note('blast aboard');
  }

  private holdTrain(dt: number) {
    const h = this.stopAt, R = this.d.ride;
    if (!h) return;
    if (R.taken) return void (this.stopAt = null); // (the player has the controls)
    if (h.pending) {
      if (R.inside && R.phase === 'station' && R.box >= 0) {
        h.pending = false;
        h.box = R.box;
        h.track = R.track;
        h.t = 90;
        this.d.hud.toast(`${this.boxes()[R.box]?.name ?? ''}역 · 이 열차는 운행을 마칩니다 · 모두 내려 주십시오`, 4000);
        this.note(`train held at ${this.boxes()[R.box]?.name}`);
      } else if (!R.inside) this.stopAt = null;
      return;
    }
    // the doors kept open: the box's clock held short of their closing
    h.t -= dt;
    const st = this.d.station.train(h.box, h.track);
    if (st.z !== null && st.t > CLOSE0 - 1.5 && st.t < CLOSE0 + 0.5) this.d.station.trainPhase(h.box, h.track, OPEN1 + 0.5);
    if (h.t <= 0) this.stopAt = null;
  }

  /** Once a frame after the core's step: movement keys, the camera's forward. */
  update(dt: number, pv: Float32Array, bits: number, fx: number, fz: number) {
    const { game, play } = this.d;
    this.clock += dt;
    this.holdTrain(dt);
    if (this.mode === 'off') {
      if (play.state !== 'play' || play.driving || this.d.busy() || !game.underground()) {
        if (this.doorBox >= 0) this.showDoors(-1);
        return;
      }
      const pl = this.platformAt(pv[0], pv[2], pv[1]);
      this.showDoors(pl ? pl.b : -1);
      if (!pl) return;
      this.watchGap(dt, pv, bits, fx, fz, pl.b);
      return;
    }
    if (this.mode === 'dead') {
      // the wasted screen over the tunnel; the respawn takes the player away
      this.stepTrains(dt, false);
      if (play.state === 'play') this.exit(null);
      return;
    }
    if (play.state !== 'play') {
      this.mode = 'dead';
      return;
    }
    if (this.d.busy() || Math.hypot(pv[0] - this.x, pv[2] - this.z) > 2.5) return this.exit(null);
    this.d.station.mouths(false);
    if (this.mode === 'drop' || this.mode === 'climb') {
      const a = this.anim;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur), e = k * k * (3 - 2 * k);
      this.x = a.x0 + (a.x1 - a.x0) * e;
      this.z = a.z0 + (a.z1 - a.z0) * e;
      this.y = a.up ? a.y0 + (a.y1 - a.y0) * Math.min(1, k * 1.6) + 0.25 * Math.sin(k * Math.PI) : a.y0 + (a.y1 - a.y0) * k * k + 0.3 * Math.sin(k * Math.PI);
      if (k >= 1) {
        if (a.up) return this.exit([a.x1, a.z1, a.y1]);
        this.mode = 'bed';
        this.y = a.y1;
        this.d.moves.events.push('land');
        if (this.hop) this.project(true);
      }
    } else this.walk(dt, bits, fx, fz);
    if (this.hop) this.tunnel.update(this.s, IDENT);
    this.stepTrains(dt, this.mode === 'bed');
    // (struck: the wasted screen holds the player where they fell)
    if ((this.mode as Mode) === 'off') return;
    const sp = Math.hypot(this.vx, this.vz);
    game.place_player(this.x, this.z, this.yaw, this.mode === 'bed' ? sp : 0);
    pv[1] = this.y;
  }

  /** On a platform: walking into a broken screen-door pane steps down through it. */
  private gapPush = 0;
  private watchGap(dt: number, pv: Float32Array, bits: number, fx: number, fz: number, b: number) {
    const B = this.boxes()[b];
    let mx = 0, mz = 0;
    if (bits & BIT.FWD) (mx += fx), (mz += fz);
    if (bits & BIT.BACK) (mx -= fx), (mz -= fz);
    if (bits & BIT.RIGHT) (mx -= fz), (mz += fx);
    if (bits & BIT.LEFT) (mx += fz), (mz -= fx);
    const ml = Math.hypot(mx, mz);
    if (ml < 1e-3) {
      this.gapPush = 0;
      return;
    }
    mx /= ml;
    mz /= ml;
    for (const g of this.gaps(pv[0], pv[2], B.y0, 1.2)) {
      const dx = pv[0] - g.x, dz = pv[2] - g.z;
      const along = dx * -g.nz + dz * g.nx;
      if (Math.abs(along) > g.hw - 0.1 || Math.abs(dx * g.nx + dz * g.nz) > 0.75) continue;
      // which way is the track from the pane
      const [glx, glz] = toLocal(B, g.x, g.z);
      const out = B.side ? -Math.sign(glx) : Math.sign(glx);
      const [tx, tz] = toWorld(B, glx + out, glz);
      const wx = tx - g.x, wz = tz - g.z;
      if (mx * wx + mz * wz < 0.5) continue;
      this.gapPush += dt;
      if (this.gapPush < 0.2) return;
      this.gapPush = 0;
      const [x1, z1] = toWorld(B, glx + out * 0.75, glz + along * 0);
      this.startDrop(pv, b, x1, z1, 'broken screen door');
      return;
    }
    this.gapPush = 0;
  }

  /** Walking on the track bed (or the walkway): kept to the bed beside a platform, the tube between. */
  private walk(dt: number, bits: number, fx: number, fz: number) {
    let mx = 0, mz = 0;
    if (bits & BIT.FWD) (mx += fx), (mz += fz);
    if (bits & BIT.BACK) (mx -= fx), (mz -= fz);
    if (bits & BIT.RIGHT) (mx -= fz), (mz += fx);
    if (bits & BIT.LEFT) (mx += fz), (mz -= fx);
    const ml = Math.hypot(mx, mz);
    if (ml > 1e-4) (mx /= ml), (mz /= ml);
    const v = (bits & BIT.RUN) && ml > 0 ? RUN_V : WALK_V;
    this.vx += (mx * v - this.vx) * Math.min(1, dt * 8);
    this.vz += (mz * v - this.vz) * Math.min(1, dt * 8);
    if (this.pushT > 0) this.pushT -= dt;
    this.moveTo(this.x + this.vx * dt, this.z + this.vz * dt);
    if (Math.hypot(this.vx, this.vz) > 0.2) {
      const want = Math.atan2(this.vx, this.vz);
      this.yaw += Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)) * Math.min(1, dt * 12);
    }
  }

  /** Move to (nx, nz) within the bed / tube, re-making the walk at each station, and set the feet. */
  private moveTo(nx: number, nz: number) {
    if (!this.hop) return;
    // beside a platform and 30 m on past its ends the station's own track bed (its walls); the
    // running tunnel's tube beyond
    const zb = this.boxAt(nx, nz, 30);
    const fromBox = this.inBox;
    this.inBox = !!zb;
    if (zb) {
      const B = this.boxes()[zb.b];
      const [cl] = toLocal(B, this.x, this.z);
      const [a, b] = this.bedSpan(B, Math.abs(zb.lx - cl) < 2 ? cl : zb.lx);
      const lx = Math.max(a, Math.min(b, zb.lx));
      [nx, nz] = toWorld(B, lx, zb.lz);
      this.onWalk = false;
    }
    this.x = nx;
    this.z = nz;
    this.project();
    const p = this.hop.path;
    if (!zb) {
      const t = this.tubeSpan(this.s);
      let u = Math.max(t.lo, Math.min(t.hi, this.u));
      const [wa, wb] = t.walk;
      if (this.onWalk) {
        if (u < wa - 0.05 || u > wb + 0.05) this.onWalk = false; // stepped off: down to the bed
      } else if (u > wa - 0.01 && u < wb + 0.01) {
        // out of the station along the wall: onto the walkway's end; else its face keeps the
        // walker on the bed's side of it (up only with Space)
        if (fromBox) this.onWalk = true;
        else u = wa > t.lo + 0.1 ? wa : wb;
      }
      // the ends of a dead-end tunnel
      const s = Math.max(1, Math.min(p.len - (this.N < 0 ? 6 : 1), this.s));
      if (this.N < 0 && this.s > p.len - 6) this.say('터널이 막혀 있습니다 · 이 앞은 지도 밖입니다');
      if (u !== this.u || s !== this.s) {
        const q = this.at(s);
        this.x = q.x + u * Math.cos(q.yaw);
        this.z = q.z - u * Math.sin(q.yaw);
        this.s = s;
        this.u = u;
      }
    }
    // the next station's middle passed, or out behind this one: the walk is re-made from there
    const hp = this.hop;
    if (this.N >= 0 && this.s > hp.sB) {
      const N = this.boxes()[this.N];
      const q = this.at(hp.sB);
      const dir = Math.sin(q.yaw) * Math.sin(N.yaw) + Math.cos(q.yaw) * Math.cos(N.yaw) >= 0 ? 1 : -1;
      this.base(this.N, dir);
    } else if (this.A >= 0 && this.s < hp.sA - this.boxes()[this.A].hz - 40) {
      this.base(this.A, -this.pathDirA());
    }
    // feet: the bed beside the platforms and 30 m on, the tube's invert beyond, the walkway
    const near = this.boxAt(this.x, this.z, 30);
    const q = this.at(this.s);
    const floor = near ? this.boxes()[near.b].y0 + BED_STATION : q.y + (this.onWalk ? WALK_H : BED_TUNNEL);
    this.y += (floor - this.y) * Math.min(1, 0.25);
    if (Math.abs(floor - this.y) < 0.005) this.y = floor;
  }

  // ------------------------------------------------------------------ trains

  /** The stations' trains near the walk and the tunnel train: horns, shoves, the end. */
  private stepTrains(dt: number, alive: boolean) {
    const B = this.boxes();
    let rumble = 0;
    for (const b of [this.A, this.N]) {
      if (b < 0) continue;
      const S = B[b];
      const [lx, lz] = toLocal(S, this.x, this.z);
      for (let k = 0; k < 2; k++) {
        const st = this.d.station.train(b, k);
        const key = b * 2 + k;
        if (st.z === null) {
          this.lastZ.delete(key);
          continue;
        }
        const prev = this.lastZ.get(key);
        this.lastZ.set(key, st.z);
        const dz = prev === undefined ? 0 : st.z - prev;
        const v = Math.abs(dz) / Math.max(dt, 1e-3), way = Math.sign(dz) || S.run[k];
        const half = S.ncar * 10;
        const front = st.z + way * half;
        const at = doorS(S, doorX(S, k), lz);
        const dist = Math.abs(at - st.z) - half;
        rumble = Math.max(rumble, Math.max(0, 1 - Math.max(0, dist) / 220) * Math.min(1, v / 12));
        if (!alive || Math.abs(lx - trackX(S, k)) > FOUL) continue;
        const ahead = (at - front) * way;
        if (v > 2 && ahead > 0 && ahead < 160) this.snd.horn(Math.min(1, 1.4 - ahead / 160));
        if (Math.abs(at - st.z) < half + 0.3) this.struck(v, b, k, S, lx, lz, way, st.z);
      }
    }
    // the tunnel train, out of both stations' reach
    if (this.hop) {
      const hp = this.hop, p = hp.path;
      const reach = (bi: number) => (bi >= 0 ? B[bi].hz + 167 + B[bi].ncar * 10 + 40 : 0);
      const lo = hp.sA + reach(this.A), hi = this.N >= 0 ? hp.sB - reach(this.N) : p.len - 10;
      if (!this.tt && alive) {
        if (hi - lo > 120 && this.s > lo && this.s < hi) {
          this.ttWait -= dt;
          if (this.ttWait <= 0) this.spawnTrain(Math.random() < 0.5 ? 1 : -1, lo, hi);
        }
      }
      const t = this.tt;
      if (t) {
        const ut = this.at(this.s).ut;
        const tu = t.dir > 0 ? 0 : ut;
        const foul = alive && !this.onWalk && Math.abs(this.u - tu) < FOUL;
        const ahead = (this.s - t.s) * t.dir;
        if (foul && ahead > 0 && ahead < SIGHT) t.braking = true;
        if (t.braking && (!foul || ahead < 0)) t.braking = false;
        if (foul && ahead > 0 && ahead < 220) this.snd.horn(Math.min(1, 1.5 - ahead / 220));
        if (t.braking) t.v = Math.max(0, t.v - BRAKE * dt);
        else t.v = Math.min(LINE_V, t.v + 0.8 * dt);
        t.s += t.dir * t.v * dt;
        const tail = t.s - t.dir * TCARS * 20;
        const inTrain = (this.s - t.s) * t.dir <= 0.3 && (this.s - tail) * t.dir >= -0.3;
        if (foul && inTrain) this.struckTunnel(t);
        rumble = Math.max(rumble, Math.max(0, 1 - Math.max(0, Math.min(Math.abs(this.s - t.s), Math.abs(this.s - tail))) / 260) * Math.min(1, t.v / 10));
        // gone past the player far enough, or into a station's reach: the timetable takes over
        if (ahead < -TCARS * 20 - 350 || t.s < 0 || t.s > p.len || (t.dir > 0 ? t.s > hi + 150 : t.s < lo - 150)) {
          this.tt = null;
          this.ttWait = 50 + Math.random() * 40;
          this.ttHide();
        } else this.ttDraw(t);
      }
    }
    this.snd.setRumble(this.mode === 'off' ? 0 : rumble);
  }

  /** Box b's train on track k overlaps the player: killed at speed, shoved or stopped short below it. */
  private struck(v: number, b: number, k: number, S: StopBox, lx: number, lz: number, way: number, z: number) {
    if (v > KILL_V) return this.killed(`${S.name} 열차에 치였습니다`);
    // a slow or standing train: out of its way (back across the bed, or ahead of its front)
    const half = S.ncar * 10;
    const side = Math.sign(lx - trackX(S, k)) || 1;
    let nlx = lx, nlz = lz;
    if (v < 0.3) nlx = trackX(S, k) + side * (FOUL + 0.02);
    else nlz = doorLz(S, doorX(S, k), z + way * (half + 0.35));
    const [x, zz] = toWorld(S, nlx, nlz);
    this.x = x;
    this.z = zz;
    if (this.hop) this.project();
    if (v > 1 && this.pushT <= 0) {
      this.pushT = 1;
      this.d.moves.events.push('land');
    }
  }

  private struckTunnel(t: TunnelTrain) {
    if (t.v > KILL_V) return this.killed('터널에서 열차에 치였습니다');
    // stopped short: pressed against its front
    this.s = t.s + t.dir * 0.4;
    const q = this.at(this.s);
    this.x = q.x + this.u * Math.cos(q.yaw);
    this.z = q.z - this.u * Math.sin(q.yaw);
  }

  private killed(why: string) {
    const { play, hud } = this.d;
    this.snd.thud();
    this.note(`killed: ${why}`);
    hud.toast(why, 3500);
    play.execute();
    this.mode = 'dead';
    this.vx = this.vz = 0;
  }

  /** A train into the tunnel: along the walk's own track from behind (dir 1) or the other one from ahead. */
  spawnTrain(dir: 1 | -1, lo?: number, hi?: number, dist = 320) {
    if (!this.hop) return null;
    const p = this.hop.path;
    const s0 = dir > 0 ? Math.max(lo ?? 2, this.s - dist) : Math.min(hi ?? p.len - 2, this.s + dist);
    this.tt = { s: s0, v: LINE_V, dir, braking: false, stopped: 0 };
    this.d.audio.event('trainIn', 0.6);
    this.note(`tunnel train dir=${dir} from s=${s0.toFixed(0)} (player ${this.s.toFixed(0)})`);
    return this.tt;
  }

  private ttDraw(t: TunnelTrain) {
    const A = this.boxes()[this.A];
    const band = A ? A.band : '#2f9a48';
    if (!this.ttMesh || this.ttMesh.band !== band) {
      this.ttHide();
      const L = LINES[A?.line ?? 2] ?? LINES[2];
      const led = `${L.badge}  ${L.ko}`;
      const side = new THREE.MeshStandardMaterial({ map: sideTex(false, band), emissiveMap: sideTex(true, band), emissive: new THREE.Color(0.85, 0.83, 0.76), roughness: 0.32, metalness: 0.55 });
      const roof = new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.7 });
      const under = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.8 });
      const gang = new THREE.MeshStandardMaterial({ map: underTex(), roughness: 0.9, color: 0x777777 });
      const cabM = new THREE.MeshStandardMaterial({ map: cabTex(false, band, led), emissiveMap: cabTex(true, band, led), emissive: new THREE.Color(1, 1, 1), roughness: 0.35, metalness: 0.4 });
      const body = new THREE.InstancedMesh(new THREE.BoxGeometry(BODY_W, BODY_H, BODY_L), [side, side, roof, under, gang, gang], TCARS);
      body.frustumCulled = false;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(BODY_W - 0.06, BODY_H - 0.1, 0.4), [side, side, roof, under, cabM, gang]);
      cab.matrixAutoUpdate = false;
      cab.frustumCulled = false;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
      glow.scale.set(5, 5, 1);
      this.ttMesh = { body, cab, glow, band };
      this.d.scene.add(body, cab, glow);
    }
    const M = this.ttMesh;
    M.body.visible = M.cab.visible = M.glow.visible = true;
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
    const place = (s: number, out: THREE.Matrix4) => {
      const a = this.at(s);
      const u = t.dir > 0 ? 0 : a.ut;
      v.set(a.x + u * Math.cos(a.yaw), a.y + BODY_H / 2 - 0.3, a.z - u * Math.sin(a.yaw));
      q.setFromAxisAngle(up, a.yaw + (t.dir > 0 ? 0 : Math.PI));
      out.compose(v, q, sc);
      return a;
    };
    for (let c = 0; c < TCARS; c++) {
      place(t.s - t.dir * (c * 20 + BODY_L / 2), this.m);
      M.body.setMatrixAt(c, this.m);
    }
    M.body.instanceMatrix.needsUpdate = true;
    // the cab face: a thin box at the front, turned so its painted face looks forward
    const a = place(t.s - t.dir * 0.15, M.cab.matrix);
    M.cab.matrixWorldNeedsUpdate = true;
    const u = t.dir > 0 ? 0 : a.ut;
    M.glow.position.set(a.x + u * Math.cos(a.yaw) + Math.sin(a.yaw) * t.dir * 0.6, a.y + 0.2, a.z - u * Math.sin(a.yaw) + Math.cos(a.yaw) * t.dir * 0.6);
  }

  private ttHide() {
    const M = this.ttMesh;
    if (M) M.body.visible = M.cab.visible = M.glow.visible = false;
  }

  // ------------------------------------------------------------------ camera, debug

  /** In the tube: the camera kept inside it (pulled in towards the target). Distance to it. */
  cameraClamp(p: THREE.Vector3, target: THREE.Vector3) {
    if (this.mode === 'off' || !this.hop) return Infinity;
    const inside = (x: number, y: number, z: number) => {
      // in a station: the hall (platform and both beds), under its ceiling
      for (const bi of [this.A, this.N]) {
        if (bi < 0) continue;
        const B = this.boxes()[bi];
        const [lx, lz] = toLocal(B, x, z);
        if (Math.abs(lz) > B.hz + 30 || Math.abs(lx) > B.hx + 9) continue;
        // not inside a train standing or running alongside (its body is closed)
        for (let k = 0; k < 2; k++) {
          const st = this.d.station.train(bi, k);
          if (st.z !== null && Math.abs(lx - trackX(B, k)) < BODY_W / 2 + 0.15 && Math.abs(doorS(B, doorX(B, k), lz) - st.z) < B.ncar * 10 + 0.3 && y < B.y0 + BODY_H) return false;
        }
        return Math.abs(lx) < (B.side ? B.hx - 0.3 : B.hx + 5.3) && y < B.y0 + 3.3 && y > B.y0 - 1.0;
      }
      const path = this.hop!.path;
      let best = this.si, bd = Infinity;
      for (let i = Math.max(0, this.si - 8); i <= Math.min(path.n - 1, this.si + 8); i++) {
        const dd = (x - path.x[i]) ** 2 + (z - path.z[i]) ** 2;
        if (dd < bd) (bd = dd), (best = i);
      }
      const yw = path.yaw[best], u = (x - path.x[best]) * Math.cos(yw) - (z - path.z[best]) * Math.sin(yw);
      const ut = path.ut[best], py = path.y[best];
      return u > Math.min(0, ut) - 2.1 && u < Math.max(0, ut) + 2.1 && y < py + 4.2 && y > py - 1.0;
    };
    if (inside(p.x, p.y, p.z)) return p.distanceTo(target);
    let a = 0, b = 1;
    for (let k = 0; k < 7; k++) {
      const m = (a + b) / 2;
      const x = target.x + (p.x - target.x) * m, y = target.y + (p.y - target.y) * m, z = target.z + (p.z - target.z) * m;
      if (inside(x, y, z)) a = m;
      else b = m;
    }
    p.set(target.x + (p.x - target.x) * a, target.y + (p.y - target.y) * a, target.z + (p.z - target.z) * a);
    return p.distanceTo(target);
  }

  /** Debug: down onto the track beside the nearest platform (or the one the player stands on). */
  drop(pv: Float32Array) {
    if (this.mode !== 'off') return this.state();
    const B = this.boxes();
    let pl = this.platformAt(pv[0], pv[2], pv[1]);
    if (!pl) {
      let best = -1, bd = Infinity;
      for (let b = 0; b < B.length; b++) {
        const d = Math.hypot(B[b].cx - pv[0], B[b].cz - pv[2]);
        if (d < bd) (bd = d), (best = b);
      }
      if (best < 0) return null;
      const s = B[best];
      const lx = s.side ? edgeOf(s) + 1 : s.hx - 1;
      const [x, z] = toWorld(s, lx, 0);
      this.d.game.place_under(x, z, s.y0 + 0.05);
      pv[0] = x;
      pv[1] = s.y0;
      pv[2] = z;
      pl = { b: best, lx, lz: 0 };
    }
    const s = B[pl.b];
    const sg = (pl.lx >= 0 ? 1 : -1);
    // the safe side of the bed: the outer side beside an island, between the tracks between side platforms
    const lx = s.side ? 0 : sg * (s.hx + 4.4);
    const [x1, z1] = toWorld(s, lx, pl.lz);
    this.startDrop(pv, pl.b, x1, z1, 'debug');
    return { box: s.name, line: s.line, x1, z1 };
  }

  /** Debug: break the screen-door pane nearest the player; where to stand before it, facing it. */
  breakPane(pv: Float32Array) {
    const pl = this.platformAt(pv[0], pv[2], pv[1]);
    if (!pl) return null;
    const B = this.boxes()[pl.b];
    let best = -1, bd = Infinity;
    STATION_GLASS.panels.forEach((p, i) => {
      if (p.tag !== 'psd' || Math.abs(p.c.y - (B.y0 + 1.15)) > 0.8) return;
      const d = Math.hypot(p.c.x - pv[0], p.c.z - pv[2]);
      if (d < bd) (bd = d), (best = i);
    });
    if (best < 0 || bd > 12) return null;
    const P = STATION_GLASS.panels[best];
    const [glx, glz] = toLocal(B, P.c.x, P.c.z);
    const inward = B.side ? Math.sign(glx) : -Math.sign(glx);
    const [sx, sz] = toWorld(B, glx + inward * 0.6, glz);
    const face = Math.atan2(P.c.x - sx, P.c.z - sz);
    const r = this.d.glass.hit(P.c.x, P.c.y, P.c.z, face, 'rifle', 6);
    return { hit: r, pane: [P.c.x, P.c.y, P.c.z], stand: [sx, sz], face, box: B.name, gaps: this.gaps(sx, sz, B.y0).length };
  }

  /** Debug: walk along the line to s (of the walk as it is then; the walk may be re-made on the way). */
  hikeTo(sTarget: number, pv: Float32Array) {
    if (this.mode !== 'bed' || !this.hop) return null;
    const hop0 = this.hop;
    for (let n = 0; n < 40 && this.hop === hop0 && Math.abs(this.s - sTarget) > 0.6; n++) {
      const left = Math.min(50, Math.abs(sTarget - this.s)) * Math.sign(sTarget - this.s);
      const s0 = this.s;
      this.hike(left, pv);
      if (Math.abs(this.s - s0) < 0.05) break;
    }
    return this.state();
  }

  /** Debug: walk along the line `m` metres (the walk's own way; negative: back), keys as a player's. */
  hike(m: number, pv: Float32Array, side = 0) {
    if (this.mode !== 'bed' || !this.hop) return null;
    const dt = 0.05;
    let left = Math.abs(m);
    const way = Math.sign(m) || 1;
    for (let n = 0; n < 20000 && left > 0; n++) {
      const q = this.at(this.s);
      // aim at a point a little ahead on the wanted lateral place
      const s2 = this.s + way * 3, a = this.at(s2);
      const tu = side === 0 ? this.u : side;
      const tx = a.x + tu * Math.cos(a.yaw), tz = a.z - tu * Math.sin(a.yaw);
      let dx = tx - this.x, dz = tz - this.z;
      const l = Math.hypot(dx, dz) || 1;
      dx /= l;
      dz /= l;
      const x0 = this.x, z0 = this.z;
      this.vx = dx * RUN_V;
      this.vz = dz * RUN_V;
      this.moveTo(this.x + this.vx * dt, this.z + this.vz * dt);
      this.yaw = Math.atan2(dx, dz);
      left -= Math.hypot(this.x - x0, this.z - z0);
      void q;
      if (Math.hypot(this.x - x0, this.z - z0) < 0.01) break;
    }
    this.vx = this.vz = 0;
    this.y = this.boxAt(this.x, this.z, 30) ? this.boxes()[this.boxAt(this.x, this.z, 30)!.b].y0 + BED_STATION : this.y;
    this.d.game.place_player(this.x, this.z, this.yaw, 0);
    pv[0] = this.x;
    pv[1] = this.y;
    pv[2] = this.z;
    this.tunnel.update(this.s, IDENT, true);
    return this.state();
  }

  state() {
    const B = this.boxes();
    const zb = this.mode !== 'off' && this.hop ? this.boxAt(this.x, this.z) : null;
    return {
      mode: this.mode,
      x: +this.x.toFixed(2), y: +this.y.toFixed(2), z: +this.z.toFixed(2),
      s: +this.s.toFixed(1), u: +this.u.toFixed(2), onWalk: this.onWalk,
      from: this.A >= 0 ? B[this.A].name : null, to: this.N >= 0 ? B[this.N].name : null,
      len: this.hop ? +this.hop.path.len.toFixed(0) : 0, sA: this.hop ? +this.hop.sA.toFixed(0) : 0, sB: this.hop ? +this.hop.sB.toFixed(0) : 0,
      fallback: this.hop?.path.fallback ?? false,
      zone: zb ? `box ${B[zb.b].name} lx=${zb.lx.toFixed(2)} lz=${zb.lz.toFixed(1)}` : 'tunnel',
      held: this.stopAt ? { ...this.stopAt, t: +this.stopAt.t.toFixed(1) } : null,
      tunnelTrain: this.tt ? { s: +this.tt.s.toFixed(1), v: +this.tt.v.toFixed(1), dir: this.tt.dir, braking: this.tt.braking } : null,
      ttWait: +this.ttWait.toFixed(1),
      log: this.log.slice(-12),
    };
  }
}
