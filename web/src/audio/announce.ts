// Subway announcements: the in-car announcements of a ride (the transfer music or a chime, the
// station in Korean, English, Chinese and Japanese, the doors' side, the lines to change to,
// the doors closing, where the train is bound) and the platform's (the approach music and the
// train coming in, the screen doors).
//
// Like the real ones they are spliced from fragments: a sentence frame with the station's name
// in it, the door side, the transfer lines (public/audio/announce, made by tools/voice/
// announce_gen.py; the music and tones by tools/sfx/announce_music.py, written for the game).
// The order and the pauses follow the operators' announcements: Korean, English, then Chinese
// and Japanese at transfer and major stations and every AREX station; about half a second
// between sentences and between languages. Line 9, AREX and Korail (Gyeongui-Jungang) each
// have their own chime and wording.
//
// In the car the voice comes through small ceiling speakers (band-limited, a short boxy
// reverb); on the platform through the hall's PA (band-limited, speakers along the platform,
// a long reverb), quieter with distance and muffled from the concourse. The music ducks under
// the voice. Volumes follow the voice and music settings. Nothing loads until the player is
// underground or on a train.
import { settings } from '../settings';
import { LINES } from '../sim/stations';
import type { RideCue } from '../sim/metro';
import { level } from '../play/level';
import { T, OPEN0, CLOSE0 } from '../render/subwaytrain';

interface Box { name: string; line: number; cx: number; cz: number; yaw: number; hx: number; hz: number; y0: number }
export interface StationLike {
  boxes: Box[];
  train(b: number, i: number): { t: number; z: number | null; door: number };
  due(b: number, i: number): boolean;
}
export interface RideLike {
  inside: boolean;
  heading(b: number, i: number): { dir: number; next: string };
}

interface Index {
  clips: Record<string, number>;
  /** Korean station name → key and the real lines calling there. */
  stations: Record<string, { k: string; l: number[] }>;
  /** Transfer stations: their lines in the order they are announced. */
  xfer: Record<string, number[]>;
  /** Destination (Korean) → key. */
  dests: Record<string, string>;
  /** Content stamp per clip (tools/voice/announce_stamp.py): a regenerated clip gets a new URL. */
  v?: Record<string, string>;
}

type Bus = 'voice' | 'music';
interface Step {
  clip: string;
  bus: Bus;
  /** Music: seconds from the programme's start. Voice: pause before it (after the last voice). */
  t: number;
}
interface Programme {
  steps: Step[];
  /** When the first voice starts (s from the start). */
  voiceAt: number;
  /** Music level under the voice. */
  duck: number;
  /** Longest it may wait for the channel to be free (s) before it is dropped. */
  wait: number;
  what: string;
}

type Op = 'seoul' | 'l9' | 'arex' | 'korail';
const opOf = (line: number): Op => (line === 9 ? 'l9' : line === 31 ? 'arex' : line === 30 ? 'korail' : 'seoul');
/** Destinations by line, [towards the start of LINE_SEQ, towards its end] (when LINES has none). */
const DEST: Record<number, [string, string]> = {
  1: ['소요산', '인천'], 3: ['대화', '오금'], 4: ['진접', '오이도'], 5: ['방화', '하남검단산'], 6: ['응암', '신내'],
  7: ['장암', '석남'], 9: ['개화', '중앙보훈병원'], 30: ['문산', '용문'], 31: ['서울역', '인천공항2터미널'], 0: ['샛강', '관악산'],
};
/** The direction that gets the bell tune on the platform (상행; Line 2: the inner circle). */
const UP: Record<number, number> = { 2: 1 };
/** Stations where the line really ends (the last-stop announcement). */
const TERMINUS: Record<number, string[]> = { 31: ['서울역'] };
/** Korail stations with a KTX connection. */
const KTX = new Set(['서울역', '용산']);

const LANG_GAP = 0.6, SENT_GAP = 0.45;
/** The music and tones (tools/sfx/announce_music.py), about 0.3 MB together. */
const MUSIC = ['m_transfer', 'm_chime_in', 'm_chime_9', 'm_chime_arex', 'm_chime_korail', 'm_approach_bell', 'm_approach_brass', 'm_door_signal', 'm_door_warn', 'm_psd_warn'];

/** A synthetic impulse response: decaying noise (stereo), with a few early reflections. */
export function impulse(ctx: BaseAudioContext, sec: number, early: number[], damp: number) {
  const n = Math.floor(ctx.sampleRate * sec);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    const a = Math.exp((-2 * Math.PI * damp) / ctx.sampleRate);
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      lp = (1 - a) * (Math.random() * 2 - 1) + a * lp;
      d[i] = lp * Math.exp((-6.9 * t) / sec);
    }
    for (const e of early) {
      const i = Math.floor((e + c * 0.003) * ctx.sampleRate);
      if (i < n) d[i] += 0.5 * Math.exp((-6.9 * e) / sec);
    }
  }
  return b;
}

/** One loudspeaker system (the car's, or the platform's): its sound and what is playing on it. */
class Channel {
  readonly input: GainNode;
  readonly level: GainNode;
  readonly muffle: BiquadFilterNode;
  busyUntil = 0;
  key = '';
  private live: { s: AudioBufferSourceNode; g: GainNode }[] = [];

  constructor(private ctx: AudioContext, out: AudioNode, kind: 'car' | 'hall') {
    const c = ctx;
    this.input = c.createGain();
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kind === 'car' ? 330 : 240;
    hp.Q.value = 0.7;
    const pk = c.createBiquadFilter();
    pk.type = 'peaking';
    pk.frequency.value = kind === 'car' ? 2500 : 2000;
    pk.gain.value = kind === 'car' ? 4 : 3;
    pk.Q.value = 0.9;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = kind === 'car' ? 5500 : 7000;
    this.muffle = c.createBiquadFilter();
    this.muffle.type = 'lowpass';
    this.muffle.frequency.value = 20000;
    this.level = c.createGain();
    this.input.connect(hp).connect(pk).connect(lp);
    const dry = c.createGain();
    const conv = c.createConvolver();
    const wet = c.createGain();
    if (kind === 'car') {
      // ceiling speakers a metre or two away in a steel box: mostly direct, a short boxy tail
      conv.buffer = impulse(c, 0.45, [0.004, 0.009, 0.013], 4000);
      dry.gain.value = 0.9;
      wet.gain.value = 0.28;
      lp.connect(dry);
      lp.connect(conv);
    } else {
      // a row of speakers down the platform (each farther one later and fainter), in a long hard hall
      conv.buffer = impulse(c, 2.4, [0.021, 0.037, 0.055, 0.083], 3200);
      dry.gain.value = 0.55;
      wet.gain.value = 0.6;
      const taps = c.createGain();
      lp.connect(taps);
      for (const [d, g] of [[0.023, 0.5], [0.047, 0.33], [0.071, 0.22]]) {
        const dl = c.createDelay(0.2);
        dl.delayTime.value = d;
        const tg = c.createGain();
        tg.gain.value = g;
        lp.connect(dl).connect(tg).connect(taps);
      }
      lp.connect(dry);
      taps.connect(dry);
      taps.connect(conv);
    }
    conv.connect(wet);
    dry.connect(this.muffle);
    wet.connect(this.muffle);
    this.muffle.connect(this.level).connect(out);
  }

  /** Start a buffer at time t on bus gain g; returns the gain node (for ducking). */
  play(buf: AudioBuffer, t: number, vol: number) {
    const s = this.ctx.createBufferSource();
    s.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    s.connect(g).connect(this.input);
    s.start(t);
    const rec = { s, g };
    this.live.push(rec);
    s.onended = () => {
      const k = this.live.indexOf(rec);
      if (k >= 0) this.live.splice(k, 1);
    };
    return g;
  }

  /** Cut everything on this channel (the player stepped off, or walked to another platform). */
  stop() {
    const now = this.ctx.currentTime;
    for (const { s, g } of this.live) {
      g.gain.setTargetAtTime(0, now, 0.08);
      try {
        s.stop(now + 0.4);
      } catch {
        /* not started yet */
      }
    }
    this.live = [];
    this.busyUntil = 0;
  }
}

export class Announcer {
  private idx: Index | null = null;
  private loading = false;
  private bufs = new Map<string, Promise<AudioBuffer | null>>();
  private car: Channel | null = null;
  private hall: Channel | null = null;
  /** Last timetable time seen per platform track ("b:i"), for the marks. */
  private seen = new Map<string, number>();
  private hallBox = -1;
  private lastBound = '';
  /** Recent announcements (debug and tests): time, channel, what, clips. */
  readonly log: { t: number; ch: string; what: string; clips: string[] }[] = [];

  constructor(private readonly audio: () => { ctx: AudioContext; out: AudioNode } | null) {
    (window as unknown as { __ktaAnnounce?: Announcer }).__ktaAnnounce = this;
  }

  /** Fetch the index (once) and the music and the sentences every announcement uses. */
  private ensure() {
    if (this.idx || this.loading) return;
    const a = this.audio();
    if (!a) return;
    this.loading = true;
    // Always revalidated (a 304 when unchanged): the clip stamps in it decide every clip's URL.
    void fetch('audio/announce/index.json', { cache: 'no-cache' })
      .then((r) => r.json())
      .then((j: Index) => {
        this.idx = j;
        for (const k of [...MUSIC, ...Object.keys(j.clips).filter((k) => /^(ko|en)_(door|close|p_board|psd)/.test(k))]) void this.buf(k);
      })
      .catch(() => {
        /* no announcements: the rest of the sound goes on */
      });
    this.car = new Channel(a.ctx, a.out, 'car');
    this.hall = new Channel(a.ctx, a.out, 'hall');
  }

  private has(k: string) {
    return !!this.idx && (k in this.idx.clips || MUSIC.includes(k));
  }

  private buf(k: string) {
    let p = this.bufs.get(k);
    if (!p) {
      const a = this.audio();
      p = !a
        ? Promise.resolve(null)
        : fetch(`audio/announce/${k}.mp3${this.idx?.v?.[k] ? `?v=${this.idx.v[k]}` : ''}`)
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
            .then((b) => a.ctx.decodeAudioData(b))
            .catch(() => null);
      this.bufs.set(k, p);
    }
    return p;
  }

  // ------------------------------------------------------------------ the words

  private key(name: string) {
    return this.idx?.stations[name.replace(/역$/, '')]?.k ?? this.idx?.stations[name]?.k ?? '';
  }

  /** The other lines a station connects to, in announcement order (real lines, not only those built). */
  private others(name: string, line: number) {
    const k = this.key(name);
    const all = (k && this.idx?.xfer[k]) || [];
    return all.filter((n) => n !== line);
  }

  /** Destination key of a train on `line` heading `dir` along LINE_SEQ (2: the circle's way). */
  private dest(line: number, dir: number) {
    const fromLines = LINES[line]?.dest?.[dir > 0 ? 1 : 0]?.replace(/행$/, '');
    const name = fromLines ?? DEST[line]?.[dir > 0 ? 1 : 0] ?? '';
    return this.idx?.dests[name] ?? '';
  }

  /** In the car, coming into a station. */
  private approach(name: string, line: number, side: number): Programme {
    const op = opOf(line), k = this.key(name), other = this.others(name, line);
    const lr = side > 0 ? 'l' : 'r';
    const last = (TERMINUS[line] ?? []).includes(name.replace(/역$/, '')) || (line === 31 && name.startsWith('서울역'));
    const v: Step[] = [];
    const say = (clip: string, gap = SENT_GAP) => {
      if (this.has(clip)) v.push({ clip, bus: 'voice', t: v.length ? gap : 0 });
    };
    // Korean
    if (other.length && this.has(`ko_xarr_${k}_${line}`)) say(`ko_xarr_${k}_${line}`);
    else say(`ko_arr_${k}`);
    say(`ko_door_${lr}`);
    if (last) say('ko_last');
    if (op === 'korail' && KTX.has(name.replace(/역$/, ''))) say('ko_ktx');
    // English
    const n0 = v.length;
    say(`en_arr_${k}`, LANG_GAP);
    if (op === 'korail') say(`en_no_${k}`);
    say(op === 'l9' ? `en9_door_${lr}` : `en_door_${lr}`, v.length > n0 ? SENT_GAP : LANG_GAP);
    if (other.length) say(`en_xfer_${other.join('-')}`);
    if (last) say('en_last');
    // Chinese and Japanese (made only for the stations announced in them)
    say(`zh_arr_${k}`, LANG_GAP);
    if (last && this.has(`zh_arr_${k}`)) say('zh_last');
    say(`ja_arr_${k}`, LANG_GAP);
    if (last && this.has(`ja_arr_${k}`)) say('ja_last');
    // the music first: the transfer music at a transfer station (Seoul Metro lines), else the operator's chime
    const music = op === 'l9' ? 'm_chime_9' : op === 'arex' ? 'm_chime_arex' : op === 'korail' ? 'm_chime_korail' : other.length ? 'm_transfer' : 'm_chime_in';
    const voiceAt = music === 'm_transfer' ? 2.6 : music === 'm_chime_arex' ? 1.6 : 1.1;
    return { steps: [{ clip: music, bus: 'music', t: 0 }, ...v], voiceAt, duck: 0.3, wait: 12, what: `approach ${name} L${line} ${lr}${last ? ' last' : ''}${other.length ? ' xfer ' + other.join(',') : ''}` };
  }

  /** In the car, pulling out: where the train is bound (first time on this ride or after turning back), else the next stop. */
  private depart(line: number, dir: number, next: string): Programme | null {
    const op = opOf(line);
    const bound = `${line}:${dir}`;
    const v: Step[] = [];
    const say = (clip: string, gap = SENT_GAP) => {
      if (this.has(clip)) v.push({ clip, bus: 'voice', t: v.length ? gap : 0 });
    };
    if (bound !== this.lastBound) {
      this.lastBound = bound;
      const d = this.dest(line, dir);
      if (line === 2) {
        const c = dir > 0 ? 'inner' : 'outer';
        say(`ko_${c}`);
        say(`en_${c}`, LANG_GAP);
      } else if (op === 'arex') {
        say('ko_arex_hello');
        say(`ko_arexbound_${d}`);
        say(`en_arexbound_${d}`, LANG_GAP);
      } else {
        say(`ko_bound_${d}`);
        say(`en_bound_${d}`, LANG_GAP);
      }
    } else if (next) say(`ko_next_${this.key(next)}`);
    if (!v.length) return null;
    return { steps: v, voiceAt: 2.5, duck: 1, wait: 4, what: `depart L${line} dir ${dir}${next ? ' next ' + next : ''}` };
  }

  /** In the car, the doors about to close. */
  private close(line: number): Programme {
    const op = opOf(line);
    const steps: Step[] = [];
    const say = (clip: string, gap = SENT_GAP) => {
      if (this.has(clip)) steps.push({ clip, bus: 'voice', t: steps.some((s) => s.bus === 'voice') ? gap : 0 });
    };
    if (op === 'seoul') steps.push({ clip: 'm_door_signal', bus: 'music', t: 0 });
    if (op === 'l9') {
      say('ko9_close');
      say('en_close', LANG_GAP);
    } else if (op === 'arex') {
      say('ko_arex_close');
      say('en_arex_close', LANG_GAP);
    } else if (op === 'korail') say('ko_korail_close');
    else say('ko_close');
    return { steps, voiceAt: op === 'seoul' ? 0.75 : 0, duck: 1, wait: 3, what: `close L${line}` };
  }

  /** On the platform: a train coming in on track i of box b. */
  private platformApproach(b: number, line: number, dir: number): Programme {
    const op = opOf(line), d = this.dest(line, dir);
    const v: Step[] = [];
    const say = (clip: string, gap = SENT_GAP) => {
      if (this.has(clip)) v.push({ clip, bus: 'voice', t: v.length ? gap : 0 });
    };
    if (line === 2) {
      const c = dir > 0 ? 'inner' : 'outer';
      say(`ko_p_${c}`);
      say('ko_p_board');
      say(`en_p_${c}`, LANG_GAP);
    } else {
      say(op === 'l9' && this.has(`ko9_pbound_${d}`) ? `ko9_pbound_${d}` : `ko_pbound_${d}`);
      say('ko_p_board');
      say(op === 'l9' && this.has(`en9_pbound_${d}`) ? `en9_pbound_${d}` : `en_pbound_${d}`, LANG_GAP);
    }
    const up = dir === (UP[line] ?? -1);
    const music = op === 'l9' ? 'm_chime_9' : op === 'arex' ? 'm_chime_arex' : op === 'korail' ? 'm_chime_korail' : up ? 'm_approach_bell' : 'm_approach_brass';
    const voiceAt = music.startsWith('m_approach') ? 4.6 : 1.4;
    return { steps: [{ clip: music, bus: 'music', t: 0 }, ...v], voiceAt, duck: 0.35, wait: 8, what: `platform ${this.boxName(b)} L${line} dir ${dir} → ${d || '?'}` };
  }

  private boxName(b: number) {
    return this.lastStation?.boxes[b]?.name ?? String(b);
  }

  // ------------------------------------------------------------------ playing

  /** Schedule a programme on a channel once its clips are in. */
  private async run(ch: Channel, p: Programme, chName: string) {
    const a = this.audio();
    if (!a) return;
    const bufs = await Promise.all(p.steps.map((s) => this.buf(s.clip)));
    const ctx = a.ctx;
    const now = ctx.currentTime + 0.05;
    const start = Math.max(now, ch.busyUntil ? ch.busyUntil + 0.5 : 0);
    if (start - now > p.wait) {
      this.note(chName, `dropped (${p.what})`, []);
      return;
    }
    let tv = start + p.voiceAt;
    let musicEnd = start, firstVoice = -1;
    const musicGains: GainNode[] = [];
    const played: string[] = [];
    p.steps.forEach((s, k) => {
      const b = bufs[k];
      if (!b) return;
      if (s.bus === 'music') {
        const t = start + s.t;
        musicGains.push(ch.play(b, t, settings.music * 0.9));
        musicEnd = Math.max(musicEnd, t + b.duration);
      } else {
        tv += s.t;
        if (firstVoice < 0) firstVoice = tv;
        ch.play(b, tv, settings.voice);
        tv += b.duration;
      }
      played.push(s.clip);
    });
    // The music steps back under the voice and fades out by its end.
    if (firstVoice >= 0 && p.duck < 1) {
      for (const g of musicGains) {
        const v = g.gain.value;
        g.gain.setValueAtTime(v, firstVoice - 0.35);
        g.gain.linearRampToValueAtTime(v * p.duck, firstVoice);
        if (musicEnd > firstVoice + 0.5) g.gain.setTargetAtTime(0, Math.max(firstVoice + 0.6, musicEnd - 1.2), 0.35);
      }
    }
    ch.busyUntil = Math.max(tv, musicEnd - (p.duck < 1 ? 1 : 0));
    this.note(chName, p.what, played, start - ctx.currentTime);
  }

  private note(ch: string, what: string, clips: string[], delay = 0) {
    this.log.push({ t: Math.round(performance.now()) / 1000 + delay, ch, what, clips });
    if (this.log.length > 200) this.log.shift();
  }

  // ------------------------------------------------------------------ the game's side

  /** A moment of the ride (sim/metro.ts cues). */
  cue(c: RideCue) {
    this.ensure();
    const ch = this.car;
    if (!ch || !this.idx) return;
    switch (c.k) {
      case 'board':
        ch.stop();
        this.lastBound = '';
        this.hall?.stop();
        break;
      case 'alight':
        ch.stop();
        break;
      case 'approach':
        if (!c.back) void this.run(ch, this.approach(c.name, c.line, c.side), 'car');
        break;
      case 'close':
        // The doors' buzzer goes as they move, whatever is being said.
        void this.buf('m_door_warn').then((b) => {
          const a = this.audio();
          if (b && a) ch.play(b, a.ctx.currentTime + (opOf(c.line) === 'seoul' ? 2.1 : 1.6), settings.music * 0.8);
        });
        void this.run(ch, this.close(c.line), 'car');
        break;
      case 'depart': {
        const p = this.depart(c.line, c.dir, c.next);
        if (p) void this.run(ch, p, 'car');
        break;
      }
    }
  }

  private lastStation: StationLike | null = null;

  /**
   * Each frame: the platform's own announcements around the player (not while riding), with the
   * level and muffling of where the player stands.
   */
  update(s: { station: StationLike; ride: RideLike; px: number; py: number; pz: number }) {
    if (!s.ride.inside && s.py > -3 && level.place !== 'aloft') {
      if (this.hall && this.hallBox >= 0) this.hall.level.gain.setTargetAtTime(0, this.audio()!.ctx.currentTime, 0.3);
      this.hallBox = -1;
      return;
    }
    this.ensure();
    const hall = this.hall, a = this.audio();
    if (!hall || !a || !this.idx) return;
    this.lastStation = s.station;
    const now = a.ctx.currentTime;
    if (s.ride.inside) {
      hall.level.gain.setTargetAtTime(0, now, 0.2);
      this.hallBox = -1;
      return;
    }
    // The platform the player is on or over: nearest box within reach.
    const B = s.station.boxes;
    let best = -1, bd = Infinity, bk = 0, bm = 20000;
    for (let b = 0; b < B.length; b++) {
      const q = B[b];
      const dx = s.px - q.cx, dz = s.pz - q.cz;
      const c = Math.cos(q.yaw), n = Math.sin(q.yaw);
      const lx = dx * c - dz * n, lz = dx * n + dz * c;
      const ox = Math.max(0, Math.abs(lx) - q.hx), oz = Math.max(0, Math.abs(lz) - q.hz);
      const d = Math.hypot(ox, oz);
      const dy = s.py - q.y0;
      if (d > 60 || dy < -2 || dy > 16) continue;
      // on the platform: full; a level up (the concourse): faint and dull through the stairwells
      const k = (dy < 3 ? 1 : 0.22) / (1 + d / 18);
      const score = d + (dy < 3 ? 0 : 30);
      if (score < bd) (bd = score), (best = b), (bk = k), (bm = dy < 3 ? 20000 : 1400);
    }
    if (best !== this.hallBox) {
      hall.stop();
      this.hallBox = best;
      // start watching this box's tracks afresh (no marks from the jump)
      for (const key of [...this.seen.keys()]) this.seen.delete(key);
    }
    hall.level.gain.setTargetAtTime(best >= 0 ? bk * 0.9 : 0, now, 0.25);
    hall.muffle.frequency.setTargetAtTime(bm, now, 0.25);
    if (best < 0) return;
    const q = B[best];
    for (let i = 0; i < 2; i++) {
      const st = s.station.train(best, i);
      const id = `${best}:${i}`;
      const t0 = this.seen.get(id);
      this.seen.set(id, st.t);
      if (t0 === undefined || Math.abs(st.t - t0) > 5 && Math.abs(st.t - t0) < T - 5) continue;
      const crossed = (m: number) => (t0 <= st.t ? t0 < m && st.t >= m : t0 < m || st.t >= m);
      // (no train, nothing said: after the last one)
      if (st.z === null && !s.station.due(best, i)) continue;
      if (crossed(T - 6)) {
        const h = s.ride.heading(best, i);
        void this.run(hall, this.platformApproach(best, q.line, h.dir), 'hall');
      }
      if (crossed(OPEN0 + 0.4) && this.has('ko_psd_open')) void this.run(hall, { steps: [{ clip: 'ko_psd_open', bus: 'voice', t: 0 }], voiceAt: 0, duck: 1, wait: 2, what: `psd open ${q.name} ${i}` }, 'hall');
      if (crossed(CLOSE0 - 1.2)) {
        void this.buf('m_psd_warn').then((b) => b && hall.play(b, a.ctx.currentTime + 0.9, settings.music * 0.8));
        if (this.has('ko_psd_close')) void this.run(hall, { steps: [{ clip: 'ko_psd_close', bus: 'voice', t: 0 }], voiceAt: 0, duck: 1, wait: 2.5, what: `psd close ${q.name} ${i}` }, 'hall');
      }
    }
  }
}
