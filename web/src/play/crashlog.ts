// What the player's car runs into, how hard, and where — for reports from a real GPU, where the
// game cannot be watched from here. Rules for what counts (play.ts):
//  - a scrape: into the wall slower than SCRAPE_V, or at a shallow angle (under about 25°) and
//    slower than GLANCE_V — a grinding sound and a little speed lost, no dent, no line, no harm;
//  - a crash: anything harder. Its sound, dent and the driver's line come once per knock: the
//    same contact does not raise another until CRASH_COOLDOWN has passed, unless it is a harder hit.
// `?crashlog` in the address shows the last knocks in a corner of the screen and writes each to
// the console ("[crashlog] ..."); `__kta.crashlog` holds them all (x, z in game metres).

/** Into-the-wall speed (m/s) under which a contact is a scrape whatever the angle (11 km/h). */
export const SCRAPE_V = 3.0;
/** A shallow contact (into-the-wall speed under 0.42 of the car's speed) up to this speed is a scrape (25 km/h). */
export const GLANCE_V = 7.0;
export const GLANCE_RATIO = 0.42;
/** Seconds before the same car can raise another crash (unless it hits half as hard again). */
export const CRASH_COOLDOWN = 0.6;

/** What `Game.contact_at` names (kind 1..6). */
const KINDS = ['', '벽(건물)', '입간판', '주차 차량', '가로 시설물', '골목 잡동사니', '추가 장애물(강변 난간·교각·광장)'];

export interface Knock {
  /** seconds since the page opened */
  t: number;
  x: number;
  z: number;
  /** what was hit */
  what: string;
  /** speed into it (m/s) */
  v: number;
  crash: boolean;
}

export const CRASHLOG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('crashlog');

export function contactName(kind: number): string {
  return KINDS[kind] ?? '알 수 없음';
}

class Log {
  readonly all: Knock[] = [];
  private el: HTMLDivElement | null = null;

  add(k: Knock) {
    this.all.push(k);
    if (this.all.length > 400) this.all.shift();
    const w = window as unknown as { __kta?: Record<string, unknown> };
    if (w.__kta && !w.__kta.crashlog) w.__kta.crashlog = this.all;
    const line = `${k.crash ? '충돌' : '스침'} ${k.what} ${(k.v * 3.6).toFixed(0)} km/h @ (${k.x.toFixed(0)}, ${k.z.toFixed(0)})`;
    console.info(`[crashlog] t=${k.t.toFixed(1)}s ${line}`);
    if (!this.el) {
      this.el = document.createElement('div');
      Object.assign(this.el.style, {
        position: 'fixed',
        left: '8px',
        top: '8px',
        zIndex: '50',
        pointerEvents: 'none',
        font: '12px/1.45 ui-monospace, monospace',
        color: '#ece7dc',
        background: 'rgba(22, 24, 28, 0.72)',
        padding: '6px 8px',
        borderRadius: '4px',
        whiteSpace: 'pre',
      });
      document.body.appendChild(this.el);
    }
    this.el.textContent = ['crashlog (최근 8개)', ...this.all.slice(-8).map((e) => `${e.t.toFixed(1).padStart(6)}s ${e.crash ? '충돌' : '스침'} ${e.what} ${(e.v * 3.6).toFixed(0)} km/h (${e.x.toFixed(0)}, ${e.z.toFixed(0)})`)].join('\n');
  }
}

export const crashLog = new Log();
