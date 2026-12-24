// The protagonist's transit card, 티마니 (docs/brand-bible.md): a prepaid balance in won, tapped at
// the subway fare gates (play/gates.ts) and on the buses' readers (one entry point, `tap`).
//
// Fares follow the Seoul rules in force since 2025-06-28, simplified but recognisable:
//   * adult card base fares: subway ₩1,550, city bus (trunk / feeder) ₩1,500, village bus ₩1,200,
//     night bus ₩2,500, wide-area bus ₩3,000; charged when boarding (gate-in / bus-in);
//   * one integrated distance fare per journey: the first 10 km (wide-area buses 30 km) are in the
//     base fare, then ₩100 per 5 km up to 50 km and ₩100 per 8 km beyond, charged on alighting
//     (gate-out / bus-out) over the whole journey's distance (straight line x a route factor);
//   * transfer (환승): boarding again within 30 game minutes of the last tap-off (60 between 21:00
//     and 07:00), up to four transfers, costs only the difference to a higher base fare. Subway
//     to subway counts only inside the gates, or through another line's gates within 15 minutes
//     and 600 m (a transfer passage outside the paid area). A bus left without tapping off
//     ends the journey (no transfer);
//   * back in through the gates of the station just left within 5 minutes costs nothing (5분
//     재개표); a subway leg never tapped out adds the base fare at the next boarding (since
//     2026-03-07);
//   * boarding needs the fare on the card; alighting may take the balance below zero (paid off by
//     the next top-up), so nobody is ever kept in;
//   * fare evasion (jumping a gate) is charged as the fare plus a 30-fold surcharge (부가금) when
//     someone sees it (play/gates.ts decides who saw).
// Game time: 2 real seconds are one game minute (main.ts), so the 30-minute window is 60 s.
//
// A tap: the reader's beep (synthesised: tools/sfx/tcard.py), a reader-style line at the bottom of
// the screen (fare and balance), and the hero's right hand going out to the reader with the card
// (the designed 'toss' reach of people_more.json played on the upper body; the card itself is
// hung on his right-hand grip). No control lock: it all happens while walking.
import * as THREE from 'three';
import type { People } from '../render/humans';
import type { Audio } from '../audio/audio';

export type TapKind = 'gate-in' | 'gate-out' | 'gate-through' | 'bus-in' | 'bus-out';
export interface TapAt {
  x: number;
  y: number;
  z: number;
}
export interface TapInfo {
  /** Station name (gates) or stop name (buses). */
  station?: string;
  /** Subway line number or bus route ("273", "마포08", "N26", "M6628", "광역 9711"). */
  line?: string;
}
export interface TapResult {
  ok: boolean;
  /** Won charged by this tap (0 for a free transfer or a refused tap). */
  fare: number;
  balance: number;
  note: string;
}

/** Fare table (₩, adult card). */
export const FARE = {
  subway: 1550,
  bus: 1500,
  village: 1200,
  night: 2500,
  wide: 3000,
  /** Distance in the base fare (km), and for wide-area buses. */
  baseKm: 10,
  wideKm: 30,
  /** Fare evasion: the fare plus this many times it. */
  surchargeX: 30,
  /** The card's ceiling. */
  maxBalance: 500000,
  /** Starting balance of a new game. */
  start: 18000,
  /** Transfer window (game minutes), and at night (21:00-07:00). */
  window: 30,
  nightWindow: 60,
  maxRides: 5,
  /** Route factor over the straight line (subway, bus). */
  subwayK: 1.25,
  busK: 1.35,
} as const;

/** Distance add-on (₩) for a journey of `km` with `base` km in the base fare. */
export function addOn(km: number, base: number = FARE.baseKm): number {
  if (km <= base) return 0;
  const mid = Math.min(km, 50) - base;
  let a = Math.ceil(mid / 5 - 1e-9) * 100;
  if (km > 50) a += Math.ceil((km - 50) / 8 - 1e-9) * 100;
  return a;
}

/** Base fare and the distance in it for a ride of this kind. */
export function baseOf(kind: TapKind, info?: TapInfo): { base: number; km: number; bus: boolean } {
  if (kind.startsWith('gate')) return { base: FARE.subway, km: FARE.baseKm, bus: false };
  const l = (info?.line ?? '').trim();
  if (/^(M|광역|G|9\d{3}$)/.test(l)) return { base: FARE.wide, km: FARE.wideKm, bus: true };
  if (/^N/.test(l)) return { base: FARE.night, km: FARE.baseKm, bus: true };
  if (/[가-힣]+\d{2}$/.test(l) || /마을/.test(l)) return { base: FARE.village, km: FARE.baseKm, bus: true };
  return { base: FARE.bus, km: FARE.baseKm, bus: true };
}

interface Leg {
  mode: 'subway' | 'bus';
  x: number;
  z: number;
  station: string;
  line: string;
  at: number;
  /** Got in without a tap (a jump over the gates) or by a flow that put the player inside. */
  free?: boolean;
}

/** An integrated journey (환승 통합): rides so far, the highest base fare, distance, charges. */
interface Journey {
  rides: number;
  base: number;
  baseKm: number;
  km: number;
  addOn: number;
  paid: number;
  /** Game minute of the last tap-off, its mode and where (null while a leg is open). */
  off: { at: number; mode: 'subway' | 'bus'; x: number; z: number; line: string; station?: string } | null;
}

export interface CardSave {
  balance: number;
  leg: Leg | null;
  trip: Journey | null;
  /** Lifetime counts (debug, docs). */
  taps: number;
  spent: number;
}

const won = (n: number) => `${n < 0 ? '-' : ''}${Math.abs(Math.round(n)).toLocaleString('ko-KR')}원`;

/** Sound clips (tools/sfx/tcard.py). */
const CLIPS = ['tcard_ok', 'tcard_transfer', 'tcard_error', 'tcard_alarm', 'gate_flap', 'tcard_topup'] as const;
export type CardSound = (typeof CLIPS)[number];

export class TCard {
  balance: number = FARE.start;
  leg: Leg | null = null;
  trip: Journey | null = null;
  taps = 0;
  spent = 0;
  /** Game clock in minutes since day 0 00:00, and the hour (set by main). */
  clock: () => { abs: number; hour: number } = () => ({ abs: performance.now() / 2000, hour: 12 });
  /** The last tap (debug). */
  last: (TapResult & { kind: TapKind; t: number }) | null = null;

  private el: HTMLDivElement | null = null;
  private lineT = 0;
  private promptEl: HTMLDivElement | null = null;
  private bufs = new Map<string, AudioBuffer>();
  private loading: Promise<void> | null = null;
  /** Hand reach: target, time into it, the clip's length. */
  private reachAt: TapAt | null = null;
  private reachT = 0;
  private cardMesh: THREE.Mesh | null = null;
  private gp = new THREE.Vector3();
  private gf = new THREE.Vector3();
  private gpalm = new THREE.Vector3();

  constructor(
    private d: { audio: Audio; people: People; scene: THREE.Scene; camera: THREE.Camera; root: HTMLElement },
  ) {}

  // ---------------------------------------------------------------- state
  snapshot(): CardSave {
    return { balance: this.balance, leg: this.leg, trip: this.trip, taps: this.taps, spent: this.spent };
  }

  /** From a save. The position is restored on the street, so a subway leg left open is dropped. */
  restore(s: CardSave | undefined) {
    if (!s || !Number.isFinite(s.balance)) return;
    this.balance = Math.max(-100000, Math.min(FARE.maxBalance, Math.round(s.balance)));
    this.leg = s.leg && s.leg.mode === 'bus' ? s.leg : null;
    this.trip = s.trip ?? null;
    this.taps = s.taps ?? 0;
    this.spent = s.spent ?? 0;
  }

  /** Window for a transfer (game minutes) at this hour. */
  private windowAt(hour: number) {
    return hour >= 21 || hour < 7 ? FARE.nightWindow : FARE.window;
  }

  /**
   * Treat the card as tapped in at a station without a charge (a flow that put the player straight
   * into the paid area: a debug teleport, a ride, respawning or being moved below ground).
   */
  enterAt(station: string, line: string, x: number, z: number) {
    if (this.leg?.mode === 'subway') return;
    const now = this.clock().abs;
    this.leg = { mode: 'subway', x, z, station, line, at: now, free: true };
    this.trip ??= { rides: 1, base: FARE.subway, baseKm: FARE.baseKm, km: 0, addOn: 0, paid: 0, off: null };
  }

  /** Inside the gates without a tap (fare evasion on the way in): the leg is open, nothing paid. */
  evadeIn(station: string, line: string, x: number, z: number) {
    const now = this.clock().abs;
    this.leg = { mode: 'subway', x, z, station, line, at: now, free: true };
    this.trip = { rides: 1, base: FARE.subway, baseKm: FARE.baseKm, km: 0, addOn: 0, paid: 0, off: null };
  }

  /** Out of the gates without a tap (jumped): the leg ends unpaid. */
  evadeOut() {
    this.leg = null;
    this.trip = null;
  }

  /** Back on the street with a subway leg the game opened (no tap): dropped. A tapped one stays for the no-tap-out rule. */
  leftSystem() {
    if (this.leg?.mode === 'subway' && this.leg.free) this.evadeOut();
  }

  /** Take a fine off the card's holder (cash first is the game's call; this takes it from the card). */
  charge(n: number) {
    this.balance -= n;
    this.spent += n;
  }

  /** Top up by `n` won from cash (the machine checks the cash). Returns what went on. */
  topUp(n: number): number {
    const room = FARE.maxBalance - this.balance;
    const put = Math.max(0, Math.min(n, room));
    this.balance += put;
    if (put > 0) this.sound('tcard_topup', null, 0.8);
    return put;
  }

  // ---------------------------------------------------------------- the tap
  tap(kind: TapKind, at: TapAt, info?: TapInfo): TapResult {
    const r = this.decide(kind, at, info);
    this.taps++;
    this.last = { ...r, kind, t: performance.now() };
    this.reach(at);
    const transfer = r.ok && r.note.startsWith('환승');
    this.sound(!r.ok ? 'tcard_error' : transfer ? 'tcard_transfer' : 'tcard_ok', at, 1);
    const head = kind === 'gate-through' ? '환승' : kind === 'gate-in' || kind === 'bus-in' ? (transfer ? '환승' : '승차') : '하차';
    if (r.ok) this.show(`${head} ${won(r.fare)}`, `잔액 ${won(r.balance)}`, r.note && !r.note.startsWith(head) ? r.note : '', false);
    else this.show(r.note, `잔액 ${won(r.balance)}`, this.where(kind), true);
    return r;
  }

  /** Where to top up, for a refused tap. */
  private where(kind: TapKind) {
    return kind.startsWith('gate') ? '맞이방 교통카드 충전기에서 E로 충전' : '역 충전기나 편의점에서 충전';
  }

  private decide(kind: TapKind, at: TapAt, info?: TapInfo): TapResult {
    const { abs: now, hour } = this.clock();
    const res = (ok: boolean, fare: number, note: string): TapResult => ({ ok, fare, balance: this.balance, note });
    const pay = (n: number) => {
      this.balance -= n;
      this.spent += n;
    };
    const station = info?.station ?? '';
    const line = info?.line ?? '';
    const b = baseOf(kind, info);
    const mode: 'subway' | 'bus' = b.bus ? 'bus' : 'subway';
    if (kind === 'gate-through') {
      // transfer gates between two operators: the journey goes on, nothing to pay
      if (this.leg?.mode !== 'subway') this.enterAt(station, line, at.x, at.z);
      return res(true, 0, '환승입니다');
    }
    if (kind === 'gate-in' || kind === 'bus-in') {
      const open = this.leg;
      let penalty = 0;
      if (open) {
        if (open.mode === 'subway' && kind === 'gate-in' && open.station === station && now - open.at < 5 && !open.free) {
          return res(true, 0, '이미 처리된 카드입니다');
        }
        // A leg left open: a bus not tapped off (the journey ends: no transfer), or a subway leg
        // never tapped out (since 2026-03-07 the next boarding adds the base fare; a leg the
        // game opened without a tap is just dropped).
        if (open.mode === 'subway' && !open.free) penalty = FARE.subway;
        this.leg = null;
        this.trip = null;
      }
      const t = this.trip;
      const off = t?.off;
      // 5-minute re-entry: back in at the station just left, within 5 minutes, costs nothing.
      if (kind === 'gate-in' && t && off && off.mode === 'subway' && now - off.at <= 5 && off.station === station && !penalty) {
        this.leg = { mode, x: at.x, z: at.z, station, line, at: now };
        t.off = null;
        return res(true, 0, '5분 내 재개표 · 추가요금 없음');
      }
      const inWindow = !!(t && off && now - off.at <= this.windowAt(hour) && t.rides < FARE.maxRides);
      // Subway after subway counts only through another line's gates close by (a transfer
      // passage outside the paid area), not after leaving the system.
      const subwayAgain = off?.mode === 'subway' && mode === 'subway';
      const passage = subwayAgain && off && now - off.at <= 15 && Math.hypot(at.x - off.x, at.z - off.z) < 600 && off.line !== line;
      const transfer = inWindow && (!subwayAgain || passage);
      const fare = (transfer ? Math.max(0, b.base - t!.base) : b.base) + penalty;
      if (this.balance < fare || this.balance <= 0) return res(false, 0, this.balance < 0 ? `미납 ${won(-this.balance)} · 충전 후 이용` : '잔액이 부족합니다');
      pay(fare);
      if (penalty) {
        this.leg = { mode, x: at.x, z: at.z, station, line, at: now };
        this.trip = { rides: 1, base: b.base, baseKm: b.km, km: 0, addOn: 0, paid: fare, off: null };
        return res(true, fare, `하차 미태그 · 기본운임 ${won(penalty)} 추가`);
      }
      if (transfer) {
        t!.rides++;
        t!.base = Math.max(t!.base, b.base);
        t!.baseKm = Math.max(t!.baseKm, b.km);
        t!.paid += fare;
        t!.off = null;
      } else this.trip = { rides: 1, base: b.base, baseKm: b.km, km: 0, addOn: 0, paid: fare, off: null };
      this.leg = { mode, x: at.x, z: at.z, station, line, at: now };
      return res(true, fare, transfer ? '환승입니다' : mode === 'bus' ? '승차입니다' : '');
    }
    // gate-out / bus-out
    const leg = this.leg;
    if (!leg || leg.mode !== mode) {
      if (mode === 'bus') return res(false, 0, '승차 처리되지 않은 카드입니다');
      // Through the exit gates with no entry on the card (cannot happen by walking in; a stale
      // state): the base fare, and out.
      const fare = FARE.subway;
      pay(fare);
      this.leg = null;
      this.trip = { rides: 1, base: fare, baseKm: FARE.baseKm, km: 0, addOn: 0, paid: fare, off: { at: now, mode, x: at.x, z: at.z, line, station } };
      return res(true, fare, '승차 기록 없음 · 기본운임');
    }
    const t = this.trip ?? (this.trip = { rides: 1, base: b.base, baseKm: b.km, km: 0, addOn: 0, paid: 0, off: null });
    const k = mode === 'bus' ? FARE.busK : FARE.subwayK;
    t.km += (Math.hypot(at.x - leg.x, at.z - leg.z) / 1000) * k;
    const due = Math.max(0, addOn(t.km, t.baseKm) - t.addOn);
    // A leg entered without a tap (a flow that put the player inside) still pays its base fare here.
    const owed = leg.free && t.paid === 0 ? Math.min(FARE.subway, t.base) : 0;
    const fare = due + owed;
    pay(fare);
    t.addOn += due;
    t.paid += fare;
    t.off = { at: now, mode, x: at.x, z: at.z, line, station };
    this.leg = null;
    const note = this.balance < 0 ? `잔액 부족 · 다음 충전 때 ${won(-this.balance)} 정산` : due > 0 ? `거리 추가 ${won(due)} · ${t.km.toFixed(1)} km` : mode === 'bus' ? '하차입니다' : '';
    return res(true, fare, note);
  }

  // ---------------------------------------------------------------- reader line
  private ensureEl() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.className = 'tcard-line';
    Object.assign(el.style, {
      position: 'absolute', left: '50%', bottom: '19%', transform: 'translateX(-50%)', padding: '6px 14px 7px',
      borderRadius: '6px', background: 'rgba(14,22,26,0.86)', border: '1px solid rgba(160,190,200,0.35)',
      font: '700 15px "Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif', color: '#d6f5e4',
      textShadow: 'none', letterSpacing: '0.02em', whiteSpace: 'nowrap', opacity: '0', transition: 'opacity 0.18s', pointerEvents: 'none',
    } as CSSStyleDeclaration);
    this.d.root.appendChild(el);
    this.el = el;
    return el;
  }

  /** A short reader-style line: what happened, the balance, an optional note (red when refused). */
  show(a: string, b: string, c = '', bad = false, ms = 2200) {
    const el = this.ensureEl();
    const tag = '<span style="color:#9ec9d8;font-weight:800;margin-right:8px">티마니</span>';
    const col = bad ? '#ff9c8a' : '#d6f5e4';
    el.innerHTML = `${tag}<span style="color:${col}">${a}</span> <span style="opacity:.55">·</span> ${b}${c ? ` <span style="opacity:.55">·</span> <span style="color:#c9d2d6;font-weight:600">${c}</span>` : ''}`;
    el.style.opacity = '1';
    this.lineT = ms / 1000;
  }

  /** A standing prompt (near a top-up machine); null hides it. */
  prompt(html: string | null) {
    if (!html) {
      if (this.promptEl) this.promptEl.style.opacity = '0';
      return;
    }
    if (!this.promptEl) {
      const el = document.createElement('div');
      Object.assign(el.style, {
        position: 'absolute', left: '50%', bottom: '24%', transform: 'translateX(-50%)', padding: '5px 12px',
        borderRadius: '6px', background: 'rgba(14,22,26,0.78)', font: '600 14px "Pretendard","Malgun Gothic","Noto Sans KR",sans-serif',
        color: '#e8eef0', textShadow: 'none', whiteSpace: 'nowrap', opacity: '0', transition: 'opacity 0.18s', pointerEvents: 'none',
      } as CSSStyleDeclaration);
      this.d.root.appendChild(el);
      this.promptEl = el;
    }
    if (this.promptEl.innerHTML !== html) this.promptEl.innerHTML = html;
    this.promptEl.style.opacity = '1';
  }

  // ---------------------------------------------------------------- sound
  /** Fetch the clips (once, about 40 kB). Called near the gates and on the first tap. */
  warm() {
    void this.d.people.more();
    const ctx = this.d.audio.ctx;
    if (this.loading || !ctx) return;
    this.loading = Promise.all(
      CLIPS.map(async (k) => {
        try {
          const b = await fetch(`audio/tcard/${k}.mp3`).then((r) => r.arrayBuffer());
          this.bufs.set(k, await ctx.decodeAudioData(b));
        } catch {
          /* a missing clip only silences that sound */
        }
      }),
    ).then(() => undefined);
  }

  /** Play a clip at a place (null: at the listener). */
  sound(name: CardSound, at: TapAt | null, vol = 1) {
    this.warm();
    const ctx = this.d.audio.ctx, buf = this.bufs.get(name);
    if (!ctx || !buf || this.d.audio.muted) return;
    let att = 1, pan = 0;
    if (at) {
      const e = this.d.camera.matrixWorld.elements;
      const dx = at.x - e[12], dy = at.y - e[13], dz = at.z - e[14];
      const dd = Math.hypot(dx, dy, dz);
      pan = dd > 0.5 ? Math.max(-0.7, Math.min(0.7, (dx * e[0] + dy * e[1] + dz * e[2]) / dd)) : 0;
      att = 1 / (1 + Math.max(0, dd - 3) / 6);
    }
    if (att * vol < 0.02) return;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol * att;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    s.connect(p).connect(g).connect(this.d.audio.sfx);
    s.start();
  }

  // ---------------------------------------------------------------- hand
  /** The right hand goes out to `at` (a reader) for a moment; a reach already under way goes on. */
  reach(at: TapAt) {
    this.warm();
    if (this.reachAt && this.reachT < 0.5) {
      this.reachAt = at;
      return;
    }
    this.reachAt = at;
    this.reachT = 0;
  }

  /** Seconds the reach takes (out, a touch, back). */
  static readonly REACH_S = 0.9;

  /**
   * Per frame, after the hands' own update (play/use.ts) and before People.update: the reach on
   * the upper body, the card in the hand, the reader line fading.
   */
  frame(dt: number) {
    if (this.lineT > 0) {
      this.lineT -= dt;
      if (this.lineT <= 0 && this.el) this.el.style.opacity = '0';
    }
    const people = this.d.people;
    if (!this.reachAt) return;
    this.reachT += dt;
    const u = this.reachT / TCard.REACH_S;
    if (u >= 1) {
      this.reachAt = null;
      if (this.cardMesh) this.cardMesh.visible = false;
      return;
    }
    // (eating or drinking keeps its own clip: the card goes out without the arm then)
    if (people.heroUse === null || people.heroUse.clip === 'toss') {
      const w = Math.min(1, u * 6, (1 - u) * 5);
      people.heroUse = { clip: 'toss', u: Math.min(0.999, u), w, once: true };
    }
  }

  /** After People.update: hang the card on the right hand while reaching. */
  afterPeople() {
    if (!this.reachAt) return;
    const m = this.ensureCard();
    if (!this.d.people.heroGrip(1, this.gp, this.gf, this.gpalm)) {
      m.visible = false;
      return;
    }
    // Card face across the palm, its long side along the fingers.
    const x = this.gf.clone().normalize();
    const n = this.gpalm.clone().normalize();
    const z = new THREE.Vector3().crossVectors(x, n).normalize();
    const y = new THREE.Vector3().crossVectors(z, x).normalize();
    m.matrix.makeBasis(x, y, z).setPosition(this.gp.clone().addScaledVector(n, 0.012).addScaledVector(x, 0.02));
    m.matrixWorldNeedsUpdate = true;
    m.visible = true;
  }

  private ensureCard() {
    if (this.cardMesh) return this.cardMesh;
    // 85.6 x 54 mm (ID-1), drawn: the brand's teal-to-ink face, the chip, the name.
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 162;
    const g = cv.getContext('2d')!;
    const gr = g.createLinearGradient(0, 0, 256, 162);
    gr.addColorStop(0, '#1f6f78');
    gr.addColorStop(1, '#14232b');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 162);
    g.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 9; i++) g.fillRect(0, 18 * i + 4, 256, 2);
    g.fillStyle = '#c9b37a';
    g.fillRect(24, 56, 38, 30);
    g.strokeStyle = 'rgba(80,60,20,0.6)';
    g.strokeRect(24, 56, 38, 30);
    g.fillStyle = '#f2f6f5';
    g.font = '800 34px "Pretendard","Malgun Gothic","Noto Sans KR",sans-serif';
    g.fillText('티마니', 112, 70);
    g.font = '600 14px "Pretendard","Malgun Gothic","Noto Sans KR",sans-serif';
    g.fillStyle = '#b8d8dc';
    g.fillText('T-MANY  교통카드', 112, 96);
    g.fillText('))))', 214, 140);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.0856, 0.0008, 0.054), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
    // (local x along the fingers: the long side)
    m.matrixAutoUpdate = false;
    m.visible = false;
    m.frustumCulled = false;
    this.d.scene.add(m);
    this.cardMesh = m;
    return m;
  }

  /** Debug and the bus hook: the state in one object. */
  state() {
    return { balance: this.balance, leg: this.leg, trip: this.trip, taps: this.taps, spent: this.spent, last: this.last, reach: this.reachAt ? +this.reachT.toFixed(2) : null, cardShown: !!this.cardMesh?.visible };
  }
}
