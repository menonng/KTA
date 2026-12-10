// Glass sounds (tools/sfx/glass.py, synthesised) and the shop alarm bell: fetched the first time
// glass is hit or a little after the game starts, never with the first screen. Placed by distance
// and side from the listener (the camera).
import type * as THREE from 'three';
import type { Audio } from './audio';

const NAMES = ['glass_break', 'glass_break_small', 'glass_tempered', 'glass_crack', 'glass_bullet', 'glass_knock', 'glass_ping', 'glass_tinkle', 'alarm_bell'];
/** Seconds a shop alarm rings. */
const ALARM_S = 30;

export class GlassAudio {
  private bufs = new Map<string, AudioBuffer>();
  private loading: Promise<void> | null = null;
  private alarms: { src: AudioBufferSourceNode; g: GainNode; p: StereoPannerNode; x: number; y: number; z: number; t: number }[] = [];
  private pending: { x: number; y: number; z: number }[] = [];

  constructor(private audio: Audio, private camera: THREE.Camera) {}

  /** Fetch and decode the clips (once; about 120 kB). */
  load() {
    const ctx = this.audio.ctx;
    if (this.loading || !ctx) return;
    this.loading = Promise.all(
      NAMES.map(async (k) => {
        try {
          const b = await fetch(`audio/glass/${k}.mp3`).then((r) => r.arrayBuffer());
          this.bufs.set(k, await ctx.decodeAudioData(b));
        } catch {
          /* a missing clip only silences that sound */
        }
      }),
    ).then(() => {
      for (const a of this.pending.splice(0)) this.alarm(a.x, a.y, a.z);
    });
  }

  private place(x: number, y: number, z: number): [number, number] {
    const e = this.camera.matrixWorld.elements;
    const dx = x - e[12], dy = y - e[13], dz = z - e[14];
    const d = Math.hypot(dx, dy, dz);
    // camera right = first column
    const pan = d > 0.5 ? Math.max(-0.85, Math.min(0.85, (dx * e[0] + dy * e[1] + dz * e[2]) / d)) : 0;
    return [1 / (1 + d / 9), pan];
  }

  play(name: string, x: number, y: number, z: number, vol: number, rate = 1) {
    this.load();
    const ctx = this.audio.ctx, buf = this.bufs.get(name);
    if (!ctx || !buf || this.audio.muted) return;
    const [att, pan] = this.place(x, y, z);
    if (att * vol < 0.01) return;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = vol * att;
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    s.connect(p).connect(g).connect(this.audio.sfx);
    s.start();
  }

  /** A shop's alarm bell starts ringing at (x, y, z) (one per place; at most three at once). */
  alarm(x: number, y: number, z: number) {
    this.load();
    const ctx = this.audio.ctx, buf = this.bufs.get('alarm_bell');
    if (this.alarms.some((a) => Math.hypot(a.x - x, a.z - z) < 12)) return;
    if (!ctx || !buf) {
      if (this.pending.length < 3) this.pending.push({ x, y, z });
      return;
    }
    if (this.alarms.length >= 3) this.stop(0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const g = ctx.createGain();
    g.gain.value = 0;
    const p = ctx.createStereoPanner();
    src.connect(p).connect(g).connect(this.audio.sfx);
    src.start(ctx.currentTime + 0.4);
    this.alarms.push({ src, g, p, x, y, z, t: 0 });
  }

  private stop(i: number) {
    const a = this.alarms[i];
    try {
      a.src.stop();
    } catch {
      /* already stopped */
    }
    a.src.disconnect();
    this.alarms.splice(i, 1);
  }

  /** Alarms follow the listener and stop after ALARM_S. */
  update(dt: number) {
    for (let i = this.alarms.length - 1; i >= 0; i--) {
      const a = this.alarms[i];
      a.t += dt;
      if (a.t > ALARM_S) {
        this.stop(i);
        continue;
      }
      const [att, pan] = this.place(a.x, a.y, a.z);
      a.g.gain.value = this.audio.muted ? 0 : 0.5 * att * Math.min(1, (ALARM_S - a.t) / 2);
      a.p.pan.value = pan;
    }
  }

  get ringing() {
    return this.alarms.length + this.pending.length;
  }
}
