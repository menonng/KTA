// Fare gates in every station (the lanes come from the core: Game.under_gate_pieces; drawn by
// render/faregates.ts) and the card machines beside them.
//
// The player: walking into a lane towards its flaps taps the card at the reader on the cabinet to
// his right (render the reach, beep, the reader line: play/tcard.ts). A good tap opens that lane's
// flaps (the core stops the player at shut ones, Underground::resolve_gates) until he is through;
// a refused one leaves them shut with the red X lit and says where to top up. Gate-in from the
// unpaid side, gate-out from the paid side (the paid area of a box lies between its two lines).
//
// Fare evasion: crossing a gate line anywhere but through a lane opened for the player (over a
// cabinet, the fence or shut flaps in a jump or vault, or close behind someone) sounds the alarm.
// When two or more people in the hall are within 10 m to see it, it is reported: the fare and the
// 30-fold surcharge (₩48,050), taken from cash and, for what cash does not cover, from the card.
// Nobody is kept in: tapping out always opens (the balance may go below zero, settled by the next
// top-up), and anyone found inside the paid area without an entry on the card (a debug teleport,
// a ride, respawning, being moved below ground) is treated as tapped in at that station.
//
// Transfer gates (홍대입구, 공덕, ... : a passage between two operators) lie inside the paid area: the
// same lanes, a tap that costs nothing (TapKind 'gate-through').
//
// Commuters: their routes go through lane ends (sim/commuters.ts gateLines) and the flaps open for
// whoever is in a lane close to them.
//
// Card machines (F_MACHINES, beside each gate line on the unpaid side): E in front of one opens
// the top-up panel; number keys put ₩1,000 / 5,000 / 10,000 / 50,000 of cash on the card.
import { paidAt, surfaceRows, type SurfaceRow } from '../render/surfacecols';
import type { Game } from '../wasm/kta_wasm.js';
import type { Station } from '../render/station';
import { stationDef } from '../sim/stations';
import type { Commuters } from '../sim/commuters';
import { FLAPS_IDLE_OPEN, laneDirs, readPieces, type GatePiece } from '../render/faregates';
import { FARE, type TapAt, type TCard } from './tcard';

const F_GATES = 1, F_MACHINES = 2, CONCOURSE = 0;
const GP_LANE = 2, GP_WIDE = 3;
/** Cabinet width (subway.rs GATE_CAB_W) and half length. */
const CAB_W = 0.28, HALF_L = 0.75;
const TOPUPS = [1000, 5000, 10000, 50000];
/** Flaps stand open until someone untapped is in the lane (render/faregates.ts IDLE_OPEN). */
const IDLE_OPEN = FLAPS_IDLE_OPEN;

interface Line {
  x: number;
  y: number;
  z: number;
  yaw: number;
  a: number;
  paid: number;
  /** Transfer gates across a passage: paid either side, a tap and no fare. */
  transfer: boolean;
  /** The other line of its box (-1: none). */
  pair: number;
  /** Of a station from a plan (its number in the core, -1: none): its paid ground is what the plan says. */
  plan: number;
  station: string;
  line: string;
  /** Of a station at ground level (kta-core surface_station.rs). */
  ground?: SurfaceRow;
  lanes: Lane[];
}

interface Lane {
  i: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  w: number;
  paid: number;
  line: Line;
  /** Lane centre along its line. */
  u: number;
  /** Flaps 0 shut .. 1 open (drawn), and whether the core lets the player through. */
  open: number;
  coreOpen: boolean;
  /** Opened for the player going `dir` (+1 / -1 along the line's local z) for `t` seconds more. */
  player: { dir: number; t: number } | null;
  /** Tried and refused on this approach (cleared when the player backs off). */
  tried: boolean;
  /** Seconds the red X stays lit. */
  errT: number;
  /** Someone else in the lane wants it open. */
  npc: boolean;
  /** Ways it may be walked: 1 in, 2 out, 3 both (render/faregates.ts laneDirs). */
  dirs: number;
  /** The player is in it without it being opened for him (drawn shut). */
  bar: boolean;
}

interface Machine {
  x: number;
  y: number;
  z: number;
  yaw: number;
  n: number;
}

const sideOf = (l: { x: number; z: number; yaw: number }, x: number, z: number): [number, number] => {
  const c = Math.cos(l.yaw), n = Math.sin(l.yaw), dx = x - l.x, dz = z - l.z;
  return [dx * c - dz * n, dx * n + dz * c];
};
const worldOf = (l: { x: number; z: number; yaw: number }, u: number, v: number): [number, number] => {
  const c = Math.cos(l.yaw), n = Math.sin(l.yaw);
  return [l.x + u * c + v * n, l.z - u * n + v * c];
};

export class Gates {
  lines: Line[] = [];
  lanes: Lane[] = [];
  machines: Machine[] = [];
  /** The top-up panel is open (main sends it the keys). */
  panelOpen = false;
  /** Counters (debug, the report): taps through, refusals, evasions, fines. */
  stats = { in: 0, out: 0, through: 0, refused: 0, evaded: 0, fined: 0, topups: 0, npcOpen: 0 };
  /** The last evasion (debug). */
  lastEvasion: { x: number; z: number; into: boolean; seen: number; fine: number } | null = null;

  private station: Station | null = null;
  private prev: { x: number; z: number } | null = null;
  private sides = new Map<number, number>();
  private near: Lane[] = [];
  private nearAt = { x: 1e9, z: 1e9 };
  private nearLines: number[] = [];
  private machineNear: Machine | null = null;
  private offT = 0;
  private reached = new Set<Lane>();

  constructor(
    private d: {
      game: Game;
      card: TCard;
      commuters: Commuters;
      money: () => number;
      pay: (n: number) => void;
    },
  ) {}

  get ready() {
    return this.station !== null;
  }

  /** Once the stations are open: lanes, lines, machines; commuters learn the lanes. */
  init(station: Station) {
    this.station = station;
    const game = this.d.game;
    const F = game.under_features();
    const lines: Line[] = [];
    const machines: Machine[] = [];
    const ground = surfaceRows(game);
    for (let i = 0; i + 6 < F.length; i += 7) {
      if (F[i] === F_GATES) lines.push({ x: F[i + 1], y: F[i + 2], z: F[i + 3], yaw: F[i + 4], a: F[i + 5], paid: -Math.sign(F[i + 6] || 1), transfer: Math.abs(F[i + 6]) > 1.5, pair: -1, plan: -1, ground: ground.find((s) => Math.hypot(F[i + 1] - s.at[0], F[i + 3] - s.at[1]) < 120), station: '', line: '', lanes: [] });
      else if (F[i] === F_MACHINES) machines.push({ x: F[i + 1], y: F[i + 2], z: F[i + 3], yaw: F[i + 4], n: Math.round(F[i + 5]) });
    }
    // the lines of the stations from a plan: whose they are, the plan says
    const named = (k: number) => stationDef(game.map_name(station.shapes[k].name)).name;
    station.shapes.forEach((S, k) => {
      for (const g of S.gates) {
        const x = (g.a[0] + g.b[0]) / 2, z = (g.a[1] + g.b[1]) / 2;
        const L = lines.find((l) => l.plan < 0 && Math.abs(l.y - g.y) < 0.2 && Math.hypot(l.x - x, l.z - z) < 0.1);
        if (L) Object.assign(L, { plan: k, station: named(k), line: String(g.line) });
      }
    });
    // a box's two lines are pushed one after the other (subway.rs gates())
    const boxed = lines.map((_, k) => k).filter((k) => !lines[k].transfer && lines[k].plan < 0);
    for (let j = 0; j + 1 < boxed.length; j++) {
      const k = boxed[j], A = lines[k], k1 = boxed[j + 1], B = lines[k1];
      if (Math.abs(A.y - B.y) < 0.05 && Math.abs(Math.sin(A.yaw - B.yaw)) < 0.01 && A.paid !== B.paid) {
        A.pair = k1;
        B.pair = k;
        j++;
      }
    }
    // The station and line each gate line belongs to: the box whose floor it stands on says which
    // line it was built for; the stop is that line's nearest. (Without a box, the platform nearest
    // the gates' middle; of two in one stack the one the stairs go down to.)
    const S = game.under_spaces(), T = game.under_space_tags();
    const boxLine = (x: number, y: number, z: number): number | null => {
      for (let i = 0, k = 0; i + 10 < S.length; i += 11, k += 7) {
        if (S[i] !== CONCOURSE || T[k + 2] !== 0 || Math.abs(S[i + 6] - y) > 0.1) continue;
        const [u, v] = sideOf({ x: S[i + 1], z: S[i + 2], yaw: S[i + 3] }, x, z);
        if (Math.abs(u) <= S[i + 4] && Math.abs(v) <= S[i + 5]) return T[k];
      }
      return null;
    };
    for (const L of lines) {
      if (L.plan >= 0) continue;
      const P = L.pair >= 0 ? lines[L.pair] : L;
      const cx = (L.x + P.x) / 2, cz = (L.z + P.z) / 2;
      const line = boxLine(L.x, L.y, L.z);
      let best = null as Station['stops'][number] | null, bd = Infinity;
      for (const s of station.stops) {
        const down = L.y - s.platform.y;
        const d = Math.hypot(s.platform.x - cx, s.platform.z - cz) + (down < 0 ? 30 : down * 0.5) + (line !== null && Number(s.line) !== line ? 200 : 0);
        if (d < bd) {
          bd = d;
          best = s;
        }
      }
      if (best) {
        L.station = best.name;
        L.line = String(best.line);
      }
    }
    const pieces: GatePiece[] = readPieces(game.under_gate_pieces());
    const lanes: Lane[] = [];
    for (const p of pieces) {
      if (p.kind !== GP_LANE && p.kind !== GP_WIDE) continue;
      // its line: the one it lies on
      let L = lines[0], bd = Infinity;
      for (const l of lines) {
        const [u, v] = sideOf(l, p.x, p.z);
        const d = Math.abs(v) + Math.max(0, Math.abs(u) - l.a / 2) + Math.abs(l.y - p.y) * 4;
        if (d < bd) {
          bd = d;
          L = l;
        }
      }
      const lane: Lane = { i: p.lane, x: p.x, y: p.y, z: p.z, yaw: p.yaw, w: p.w, paid: p.paid, line: L, u: sideOf(L, p.x, p.z)[0], open: IDLE_OPEN ? 1 : 0, coreOpen: false, player: null, tried: false, errT: 0, npc: false, dirs: p.transfer ? 3 : laneDirs(p.kind, p.k, p.n), bar: false };
      L.lanes.push(lane);
      lanes.push(lane);
    }
    this.lines = lines;
    this.lanes = lanes;
    this.machines = machines;
    this.d.commuters.setPlans(station.shapes, game);
    this.d.commuters.gateLines = lines.map((l) => ({ x: l.x, y: l.y, z: l.z, yaw: l.yaw, a: l.a, paid: l.paid, lanes: l.lanes.map((q) => ({ u: q.u, dirs: q.dirs })) }));
  }

  /** The reader for a walker going `dir` (+1 / -1 along local z) through lane L: on the cabinet to his right, at its end facing him. */
  reader(L: Lane, dir: number): TapAt {
    // going along +z the right is -u (moves.ts / sim.rs: right = (-fwd.z, fwd.x))
    const u = -dir * (L.w / 2 + CAB_W / 2);
    const v = -dir * (HALF_L - 0.14);
    const [x, z] = worldOf(L, u, v);
    return { x, y: L.y + 0.95, z };
  }

  /** Is (x, y, z) inside a box's paid area? Returns the line it belongs to, or null. */
  paidLine(x: number, y: number, z: number): { station: string; line: string } | null {
    if (this.nearLines.some((k) => this.lines[k].plan >= 0)) {
      const n = this.d.game.under_paid_at(x, y, z), k = n < 0 ? -1 : this.d.game.under_plan_at(x, y, z);
      if (k >= 0) {
        // (the platform's own line, which a gate line of the station need not have)
        const L = this.nearLines.map((i) => this.lines[i]).find((l) => l.plan === k);
        if (L) return { station: L.station, line: String(n) };
      }
    }
    for (const k of this.nearLines) {
      const L = this.lines[k];
      if (L.ground) {
        // a ground-level station: its paid rooms and platforms, wherever its lines stand
        if (paidAt(L.ground, x, y, z)) return L;
        continue;
      }
      if (L.pair < 0) continue;
      const P = this.lines[L.pair];
      const [u, v] = sideOf(L, x, z);
      const [, vp] = sideOf(P, x, z);
      if (Math.abs(y - L.y) < 1.2) {
        // on the gate floor: between the two lines
        if (v * L.paid > 0 && vp * P.paid > 0 && Math.abs(u) < L.a / 2 + 1.5) return L;
      } else if (y < L.y - 1.2) {
        // below it (landings, the platform), within the box's footprint
        const span = Math.hypot(P.x - L.x, P.z - L.z);
        if (Math.abs(u) < 30 && v * L.paid > -12 && v * L.paid < span + 12) return L;
      }
    }
    return null;
  }

  private refreshNear(px: number, pz: number) {
    if (Math.hypot(px - this.nearAt.x, pz - this.nearAt.z) < 8) return;
    this.nearAt = { x: px, z: pz };
    // lanes that leave the ring are shut
    const keep = this.lanes.filter((l) => Math.hypot(l.x - px, l.z - pz) < 45);
    for (const l of this.near) if (!keep.includes(l)) this.shut(l, true);
    this.near = keep;
    this.nearLines = [];
    this.lines.forEach((l, k) => {
      if (Math.hypot(l.x - px, l.z - pz) < 160) this.nearLines.push(k);
    });
  }

  private shut(l: Lane, now = false) {
    l.player = null;
    l.npc = false;
    if (l.coreOpen) {
      l.coreOpen = false;
      this.d.game.set_gate_open(l.i, false);
    }
    if (now) {
      l.open = IDLE_OPEN ? 1 : 0;
      l.bar = false;
      l.tried = false;
      l.errT = 0;
      this.station?.fareGates?.set(l.i, l.open, false);
    }
  }

  /**
   * Per frame. `under`: the core has the player below ground; `riding`: on a train (the leg stays
   * as it is); `air`: in a jump or vault.
   */
  update(dt: number, px: number, py: number, pz: number, under: boolean, riding: boolean) {
    const card = this.d.card;
    if (!this.station || riding) {
      this.prev = null;
      return;
    }
    // Back on the street with a subway leg open (it was never tapped out: a jump, a flow): dropped.
    if (!under) {
      this.offT += dt;
      if (this.offT > 2) card.leftSystem();
      this.prev = null;
      if (this.panelOpen) this.closePanel();
      card.prompt(null);
      this.machineNear = null;
      return;
    }
    this.offT = 0;
    this.refreshNear(px, pz);
    const prev = this.prev ?? { x: px, z: pz };
    this.prev = { x: px, z: pz };
    // (a jump across the map: which side of each line he was on means nothing now)
    if (Math.hypot(px - prev.x, pz - prev.z) > 3) this.sides.clear();
    const vx = dt > 0 ? (px - prev.x) / dt : 0, vz = dt > 0 ? (pz - prev.z) / dt : 0;

    // 1. the lane the player is in: tap when walking at its flaps
    for (const L of this.near) {
      if (Math.abs(py - L.y) > 1.0) continue;
      const [u, v] = sideOf(L.line, px, pz);
      const inLane = Math.abs(u - L.u) < L.w / 2 + 0.05 && Math.abs(v) < 1.9;
      if (!inLane) {
        L.tried = false;
        this.reached.delete(L);
        continue;
      }
      const dir = v > 0 ? -1 : 1; // the way through from where he stands
      const toward = -(vx * Math.sin(L.yaw) + vz * Math.cos(L.yaw)) * Math.sign(v); // speed towards the flaps
      const into = v * L.paid < 0; // on the unpaid side: going in
      if (L.player && L.player.dir === dir) continue;
      if (L.player && L.player.dir !== dir) {
        // through and turned back inside the lane: the opening is spent
        if (Math.abs(v) > 0.6) L.player = null;
        else continue;
      }
      const at = this.reader(L, dir);
      if (!this.reached.has(L) && Math.abs(v) < 1.9 && toward > 0.3) {
        // the hand goes out a moment before the card meets the reader
        this.reached.add(L);
        card.reach(at);
      }
      if (L.tried || Math.abs(v) > 1.25 || (toward < 0.25 && Math.abs(v) > 0.55)) continue;
      if ((L.dirs & (into ? 1 : 2)) === 0) {
        // the red X faces him: this lane runs the other way
        L.tried = true;
        L.errT = 1.6;
        card.sound('tcard_error', at, 0.8);
        card.show('진입 금지', into ? '나오는 통로입니다' : '들어가는 통로입니다', '초록 화살표가 켜진 통로로', true, 2000);
        continue;
      }
      const r = card.tap(L.line.transfer ? 'gate-through' : into ? 'gate-in' : 'gate-out', at, { station: L.line.station, line: L.line.line });
      if (r.ok) {
        L.player = { dir, t: 6 };
        if (L.line.transfer) this.stats.through++;
        else if (into) this.stats.in++;
        else this.stats.out++;
        card.sound('gate_flap', at, 0.6);
      } else {
        L.tried = true;
        L.errT = 1.6;
        this.stats.refused++;
      }
    }

    // 2. crossing a gate line other than through a lane opened for the player: fare evasion
    for (const k of this.nearLines) {
      const Ln = this.lines[k];
      if (Math.abs(py - Ln.y) > 1.6) {
        this.sides.delete(k);
        continue;
      }
      const [u, v] = sideOf(Ln, px, pz);
      if (Math.abs(u) > Ln.a / 2 + 0.3 || Math.abs(v) > 3) {
        this.sides.delete(k);
        continue;
      }
      if (Math.abs(v) < 0.05) continue;
      const s = Math.sign(v);
      const was = this.sides.get(k);
      this.sides.set(k, s);
      if (was === undefined || was === s) continue;
      // crossed: from the unpaid side when it now lies on the paid side
      const into = s * Ln.paid > 0;
      const dir = s > 0 ? 1 : -1;
      const lane = Ln.lanes.find((q) => Math.abs(u - q.u) < q.w / 2 + 0.05);
      if (lane && lane.player && lane.player.dir === dir) {
        lane.player.t = Math.min(lane.player.t, 1.2);
        continue;
      }
      if (Ln.transfer) {
        // round the reader inside the paid area: the alarm, no fare lost
        card.sound('tcard_alarm', { x: px, y: py + 1, z: pz }, 0.7);
        if (lane) lane.errT = 2;
        card.show('환승 게이트', '카드를 대고 지나갑니다', '', true, 1800);
        continue;
      }
      this.evasion(Ln, lane ?? null, px, py, pz, into);
    }

    // 3. found inside the paid area with no entry on the card: tapped in at this station
    const pl = this.paidLine(px, py, pz);
    if (pl && card.leg?.mode !== 'subway') card.enterAt(pl.station, pl.line, px, pz);

    // 4. commuters in a lane open its flaps; flaps swing; the core follows
    const cl = this.d.commuters.list;
    for (const L of this.near) {
      L.npc = false;
      for (const c of cl) {
        if (c.down || Math.abs(c.y - L.y) > 0.8 || Math.abs(c.x - L.x) > 2.2 || Math.abs(c.z - L.z) > 2.2) continue;
        const [u, v] = sideOf(L.line, c.x, c.z);
        if (Math.abs(u - L.u) < L.w / 2 + 0.3 && Math.abs(v) < 1.7) {
          if (!L.npc && L.open < 0.05) this.stats.npcOpen++;
          L.npc = true;
          break;
        }
      }
      if (L.player) {
        L.player.t -= dt;
        const [u, v] = sideOf(L.line, px, pz);
        const inside = Math.abs(u - L.u) < L.w / 2 + 0.3 && Math.abs(v) < 0.6;
        // through: on the far side of the flaps and clear of them
        const past = v * L.player.dir > 0.62 || L.player.t <= 0;
        if (past && !inside) L.player = null;
      }
      const want = !!L.player || L.npc;
      // (never shut on the player standing in the flaps' way)
      const [u, v] = sideOf(L.line, px, pz);
      const blocking = Math.abs(u - L.u) < L.w / 2 + 0.3 && Math.abs(v) < 0.33 && Math.abs(py - L.y) < 1;
      // the core lets the player through only a lane opened for him, or one he stands in
      const core = !!L.player || (blocking && L.coreOpen);
      if (core !== L.coreOpen) {
        L.coreOpen = core;
        this.d.game.set_gate_open(L.i, core);
      }
      // in the lane without it opened for him (a refused tap, close behind someone): drawn shut
      const [ub, vb] = sideOf(L.line, px, pz);
      L.bar = !L.player && Math.abs(ub - L.u) < L.w / 2 + 0.1 && Math.abs(vb) < 1.3 && Math.abs(py - L.y) < 1 && (L.tried || L.npc);
      const target = IDLE_OPEN ? (L.bar || (L.errT > 0 && !L.player) ? 0 : 1) : want ? 1 : 0;
      L.open += Math.max(-dt / 0.4, Math.min(dt / 0.3, target - L.open));
      if (L.errT > 0) L.errT -= dt;
      this.station.fareGates?.set(L.i, L.open, L.errT > 0);
    }

    // 5. card machines
    let mach: Machine | null = null;
    for (const m of this.machines) {
      if (Math.abs(py - m.y) > 1 || Math.abs(px - m.x) > 6 || Math.abs(pz - m.z) > 6) continue;
      const [u, v] = sideOf(m, px, pz);
      if (Math.abs(u) < m.n * 0.55 + 0.2 && v > 0.3 && v < 1.7) mach = m;
    }
    this.machineNear = mach;
    if (!mach && this.panelOpen) this.closePanel();
    if (this.panelOpen) this.showPanel();
    else card.prompt(mach ? `<b>E</b> 교통카드 충전 · 티마니 잔액 ${card.balance.toLocaleString('ko-KR')}원` : null);
  }

  private evasion(Ln: Line, lane: Lane | null, px: number, py: number, pz: number, into: boolean) {
    const card = this.d.card;
    this.stats.evaded++;
    const at = { x: px, y: py + 1, z: pz };
    card.sound('tcard_alarm', at, 1);
    if (lane) lane.errT = 2.5;
    else for (const q of Ln.lanes) if (Math.abs(sideOf(Ln, px, pz)[0] - q.u) < 1.6) q.errT = 2.5;
    if (into) card.evadeIn(Ln.station, Ln.line, px, pz);
    else card.evadeOut();
    // seen?
    let seen = 0;
    for (const c of this.d.commuters.list) if (!c.down && Math.abs(c.y - py) < 2 && Math.hypot(c.x - px, c.z - pz) < 10) seen++;
    let fine = 0;
    if (seen >= 2) {
      fine = FARE.subway * (1 + FARE.surchargeX);
      const cash = Math.max(0, Math.min(this.d.money(), fine));
      this.d.pay(cash);
      if (fine > cash) card.charge(fine - cash);
      this.stats.fined++;
      card.show('부정승차 적발', `부가금 ${fine.toLocaleString('ko-KR')}원`, cash < fine ? `현금 ${cash.toLocaleString('ko-KR')}원 · 나머지는 카드에서` : '현금으로 냄', true, 3600);
    } else card.show('부정승차', '경보가 울렸습니다', '보는 사람이 없었습니다', true, 2600);
    this.lastEvasion = { x: px, z: pz, into, seen, fine };
  }

  // ---------------------------------------------------------------- top-up
  /** E on foot below ground: the top-up panel when at a machine. True when it took the key. */
  key(): boolean {
    if (!this.machineNear) return false;
    if (this.panelOpen) this.closePanel();
    else {
      this.panelOpen = true;
      this.d.card.warm();
      this.showPanel();
    }
    return true;
  }

  private showPanel() {
    const card = this.d.card;
    const cash = this.d.money();
    const opts = TOPUPS.map((n, i) => `<b>${i + 1}</b> ${n.toLocaleString('ko-KR')}원`).join(' · ');
    card.prompt(`티마니 충전 (현금) · ${opts} · <b>E</b>/Esc 닫기<br><small>잔액 ${card.balance.toLocaleString('ko-KR')}원 · 현금 ${Math.round(cash).toLocaleString('ko-KR')}원 · 1,000원 단위, 한도 ${FARE.maxBalance.toLocaleString('ko-KR')}원</small>`);
  }

  closePanel() {
    this.panelOpen = false;
    this.d.card.prompt(null);
  }

  /** A key while the panel is open. */
  panelKey(code: string) {
    if (code === 'Escape' || code === 'KeyE' || code === 'Backspace') return this.closePanel();
    const k = /^(Digit|Numpad)([1-4])$/.exec(code);
    if (!k) return;
    this.topUp(TOPUPS[Number(k[2]) - 1]);
  }

  /** Put `n` won of cash on the card (debug and the panel). */
  topUp(n: number): boolean {
    const card = this.d.card;
    if (this.d.money() < n) {
      card.show('현금이 부족합니다', `현금 ${Math.round(this.d.money()).toLocaleString('ko-KR')}원`, '', true);
      return false;
    }
    const put = card.topUp(n);
    if (put <= 0) {
      card.show('충전 한도입니다', `잔액 ${card.balance.toLocaleString('ko-KR')}원`, '', true);
      return false;
    }
    this.d.pay(put);
    this.stats.topups++;
    card.show(`충전 ${put.toLocaleString('ko-KR')}원`, `잔액 ${card.balance.toLocaleString('ko-KR')}원`, card.balance < 0 ? '미납금 정산 중' : '', false);
    return true;
  }

  /** Debug: the lanes near the player, their state. */
  nearInfo(px: number, pz: number) {
    return this.near
      .map((l) => ({ i: l.i, d: Math.hypot(l.x - px, l.z - pz), x: l.x, y: l.y, z: l.z, yaw: l.yaw, w: l.w, paid: l.paid, open: l.open, core: l.coreOpen, player: !!l.player, npc: l.npc, err: l.errT > 0, station: l.line.station }))
      .sort((a, b) => a.d - b.d);
  }
}
