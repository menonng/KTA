// In-car radio: four stations playing recorded CC0 music (OpenGameArt; sources in
// public/audio/CREDITS.md). Each station runs "live" like a real broadcast: its playlist keeps
// going while you are not listening, so tuning back in lands mid-song. Tracks stream through an
// <audio> element (nothing is downloaded until a station is first heard) into a light "car radio"
// chain: band-limited and gently compressed. Tuning between stations crackles with static.

interface Station {
  name: string;
  /** Files in public/audio/radio and their lengths (s). */
  tracks: [string, number][];
}

const STATIONS: Station[] = [
  { name: 'FM 와우산 · 힙합 펑크', tracks: [['hiphop_jam', 189.3], ['funked_up', 66.3], ['midnight_cruiser', 144.4]] },
  { name: '망원 로파이 라디오', tracks: [['lofi_hiphop', 150.1], ['chill_lofi', 125.1]] },
  { name: '합정 하우스 FM', tracks: [['funky_house', 68.8], ['wednesday_night', 176.6]] },
  { name: '상수 재즈 카페', tracks: [['cafe_jazz', 156.0], ['jazzy_blues', 52.6]] },
];

export class Radio {
  readonly stations = STATIONS;
  index = 0;
  on = false;
  private out: GainNode;
  private el: HTMLAudioElement;
  private src: MediaElementAudioSourceNode | null = null;
  /** Broadcast clock origin per station (performance.now seconds), random so stations differ. */
  private epoch = STATIONS.map(() => performance.now() / 1000 - Math.random() * 600);
  private playing: string | null = null;

  constructor(readonly ctx: AudioContext, private dest: AudioNode, private noiseBuf: AudioBuffer) {
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 70;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 11000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;
    this.out.connect(hp).connect(lp).connect(comp).connect(this.dest);
    this.el = new Audio();
    this.el.preload = 'none';
    this.el.crossOrigin = 'anonymous';
    this.el.addEventListener('ended', () => this.tune());
    this.index = Math.floor(Math.random() * STATIONS.length);
  }

  get station() {
    return this.stations[this.index];
  }

  /** Next station (Q). Returns its name. */
  cycle() {
    this.index = (this.index + 1) % (this.stations.length + 1);
    this.static();
    if (this.index === this.stations.length) {
      this.el.pause();
      this.playing = null;
      return '라디오 끔';
    }
    if (this.on) this.tune();
    return this.station.name;
  }

  /** Where the station's broadcast is now: track and offset. */
  private now() {
    const st = this.station;
    const total = st.tracks.reduce((a, t) => a + t[1], 0);
    let p = (performance.now() / 1000 - this.epoch[this.index]) % total;
    for (const [f, len] of st.tracks) {
      if (p < len) return { f, at: p };
      p -= len;
    }
    return { f: st.tracks[0][0], at: 0 };
  }

  /** Start the current station's broadcast at its live position. */
  private tune() {
    if (!this.station) return;
    if (!this.src) this.src = this.ctx.createMediaElementSource(this.el);
    this.src.disconnect();
    this.src.connect(this.out);
    const { f, at } = this.now();
    const url = `audio/radio/${f}.mp3`;
    if (this.playing !== url) {
      this.el.src = url;
      this.playing = url;
    }
    const seek = () => {
      try {
        this.el.currentTime = at;
      } catch {
        /* not seekable yet */
      }
    };
    if (this.el.readyState >= 1) seek();
    else this.el.addEventListener('loadedmetadata', seek, { once: true });
    void this.el.play().catch(() => {});
  }

  private static() {
    const t = this.ctx.currentTime;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    s.connect(f).connect(g).connect(this.dest);
    s.start(t, Math.random(), 0.4);
  }

  update(inVehicle: boolean) {
    const want = inVehicle && this.index < this.stations.length;
    const t = this.ctx.currentTime;
    if (want && !this.on) {
      this.on = true;
      this.tune();
    } else if (!want && this.on) {
      this.on = false;
      // Fade, then stop streaming.
      window.setTimeout(() => {
        if (!this.on) this.el.pause();
      }, 600);
    }
    this.out.gain.setTargetAtTime(want ? 0.8 : 0, t, want ? 0.3 : 0.15);
  }
}
