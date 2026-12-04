// The protagonist's voice: short, rough one-liners on game events, spoken with the browser's own
// speech synthesis (no recorded voice). He is a foreigner who picked up Korean on the street: the
// lines are mostly English slang, with Korean swearing and phrases written in romanisation so an
// English voice says them with a heavy, clumsy accent ("Ssi-bal", "Nae-ryeo!").
type Line = string;

const LINES: Record<string, Line[]> = {
  jack: ['Get out the car, man!', 'Nae-ryeo! Nae-ryeo-ra-go!', 'Move! This my ride now!', 'Out! Bba-lee, bba-lee!', 'Sorry, I need this more than you, ah-jos-shi.'],
  crash: ['Damn!', 'Ah, ssi-bal!', 'Who put that there?!', 'Aw, man. My bad, my bad.', 'Shi-bal, that hurt!', 'Watch where you going!'],
  crime: ['Aw hell nah, police!', 'Ssi-bal... Kyung-chal!', 'Here we go again.', 'They ain\'t catching me!', 'Not today, man!'],
  pedHit: ['Get outta the road!', 'Bi-kyeo! Bi-kyeo!', 'Ah... jwe-song-ham-ni-da!', 'Should have moved, man!'],
  hitByCar: ['Ow! Learn to drive, fool!', 'Ya! Nun tok-ba-ro tteo!', 'Ssi-bal! You blind?!'],
  snatch: ['Kam-sa-ham-ni-da, sucker!', 'Thanks for the deal, man!', 'Ga-ji-run ji-su zero, baby!'],
  busted: ['Okay, okay! Chill!', 'Al-a-sseo, al-a-sseo...'],
  wasted: [],
  taser: ['Agh! Shi-bal-shi-bal-shi-bal!', 'Ahhh! Jeo-gi-yo, stop!'],
  blank: ['Whoa! They shooting?!', 'Ssi-bal, that\'s a real gun!'],
  armor: ['Body armor. Let\'s go.', 'Bang-tan-bok, nice.'],
  pshot: ['Eat this!', 'Bi-kyeo, ssi-bal!', 'Back off, man!'],
  punchHit: ['Ya! Gwen-chan-a?', 'Should\'ve walked away!', 'Shi-bal, my hand...'],
  sting: ['Ah ssi-bal, it\'s a cop!', 'A setup?! Ssi-bal!'],
  lost: ['Lost \'em.', 'Too slow, Kyung-chal!', 'See ya, ah-jos-shi!'],
  land: [],
  landHard: ['Agh! Ssi-bal...', 'Ow, my knees, man.'],
  vault: [],
  jump: [],
};

/** How often each event gets a line at all (the voice should not talk over everything). */
const CHANCE: Record<string, number> = { pshot: 0.3, punchHit: 0.35, sting: 1, taser: 1, blank: 0.8, armor: 0.7, jack: 0.9, crash: 0.45, crime: 0.7, pedHit: 0.6, hitByCar: 0.9, snatch: 1, busted: 1, lost: 1, landHard: 0.6 };

export class Voice {
  private voice: SpeechSynthesisVoice | null = null;
  private last = -99;
  private recent: string[] = [];
  enabled = true;

  constructor() {
    const pick = () => {
      const vs = window.speechSynthesis?.getVoices() ?? [];
      const en = vs.filter((v) => /^en[-_](US|GB)/i.test(v.lang));
      // A male, natural-sounding voice where the system has one.
      const male = /male|guy|david|daniel|mark|aaron|fred|alex|google us english|christopher|eric|roger|tom/i;
      const fem = /female|zira|samantha|susan|hazel|jenny|aria|victoria|karen/i;
      this.voice = en.find((v) => male.test(v.name) && /natural|neural|online/i.test(v.name)) ?? en.find((v) => male.test(v.name) && !fem.test(v.name)) ?? en[0] ?? null;
    };
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      pick();
      window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
  }

  say(text: string) {
    const ss = window.speechSynthesis;
    if (!ss || !this.enabled) return;
    const u = new SpeechSynthesisUtterance(text);
    if (this.voice) u.voice = this.voice;
    u.lang = this.voice?.lang ?? 'en-US';
    // Low and quick, a little louder on exclamations.
    u.pitch = 0.75 + Math.random() * 0.15;
    u.rate = 1.08 + Math.random() * 0.12;
    u.volume = /!/.test(text) ? 1 : 0.85;
    ss.cancel();
    ss.speak(u);
  }

  event(k: string, _v = 0) {
    const lines = LINES[k];
    if (!lines || !lines.length) return;
    const now = performance.now() / 1000;
    const urgent = k === 'busted' || k === 'snatch' || k === 'jack';
    if (!urgent && now - this.last < 6) return;
    if (Math.random() > (CHANCE[k] ?? 0.5)) return;
    const fresh = lines.filter((l) => !this.recent.includes(l));
    const line = (fresh.length ? fresh : lines)[Math.floor(Math.random() * (fresh.length || lines.length))];
    this.recent = [line, ...this.recent].slice(0, 6);
    this.last = now;
    this.say(line);
  }
}
