// The test mode ("/" turns it on and off, at any time and as often as wanted): everything needed to
// look the city over without playing through it. Flying through walls, floors and ceilings, jumping to a
// place from the map, a list or the point looked at, the clock's speed and hour, the date and the
// weather, the size of the crowd, the traffic held, no harm and no police, a screen with no marks.
//
// It changes nothing while it is off: every hook in main.ts reads the fields below, which rest at
// the game's own values (time at x1, the crowd by the hour, no flight), and going off puts them back.
import * as THREE from 'three';

export interface TestPlace {
  name: string;
  /** What it is, shown beside the name. */
  kind: string;
  x: number;
  z: number;
  /** Floor height of a station's hall or platform; none: the street. */
  y?: number;
  yaw?: number;
}

export interface TestHost {
  root: HTMLElement;
  toast(t: string, ms?: number): void;
  /** Out of any car, train, bus, seat or basement. */
  letGo(): void;
  /** Put the player down at (x, z): on the floor under `y` (none: the street). */
  put(x: number, z: number, y?: number): void;
  /** The camera, in the world. */
  camera: THREE.PerspectiveCamera;
  /** Where the crosshair meets a wall or a floor (within `max` m), or null. */
  look(max: number): { x: number; y: number; z: number } | null;
  where(): string;
  setYaw(y: number): void;
  hours(): number;
  setHours(h: number): void;
  day(): number;
  setDay(d: number): void;
  weather(): string;
  nextWeather(): void;
  nextSeason(): void;
  season(): string;
  places(): TestPlace[];
  heal(): void;
  counts(): string;
  freeCursor(): void;
}

/** Clock speeds (x the game's own: 2 real seconds a game minute). */
const RATES = [0, 0.25, 1, 5, 20, 60, 240, 900];
/** Share of the full crowd out: by the hour, or held. */
const CROWDS: [number | null, string][] = [[null, '시간대에 따라'], [0, '없음'], [0.25, '적게'], [1, '가득'], [1.6, '넘치게']];
const SPEEDS = [2, 5, 12, 30, 80, 200];
const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
/** Eye height over the feet the flight carries along (the core's player goes with the camera). */
const EYE = 1.62;
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class TestMode {
  on = false;
  flying = false;
  /** The camera while flying. */
  readonly pos = new THREE.Vector3();
  /** Clock speed. */
  rate = 1;
  crowd: number | null = null;
  god = false;
  /** The city's own traffic held where it is. */
  held = false;
  /** Everything stands still but the camera. */
  frozen = false;
  private rateI = 2;
  private crowdI = 0;
  private speedI = 2;
  private el: HTMLElement;
  private info: HTMLElement;
  private list: HTMLElement;
  private find: HTMLInputElement;
  private slider: HTMLInputElement;
  private hidden = false;
  private drawT = 0;
  private vel = new THREE.Vector3();

  constructor(private h: TestHost) {
    this.el = document.createElement('div');
    this.el.className = 'tmode';
    this.el.innerHTML = `
      <div class="tm-head"><b>테스트 모드</b><span>/ 끄기 · Alt를 누르고 있으면 마우스로 누를 수 있습니다</span></div>
      <div class="tm-info"></div>
      <div class="tm-row"><input class="tm-time" type="range" min="0" max="24" step="0.05" aria-label="시각"></div>
      <div class="tm-row"><input class="tm-find" type="text" placeholder="장소 찾기 (역, 명소, 기준 장면)" spellcheck="false" aria-label="장소 찾기"></div>
      <div class="tm-list"></div>
      <div class="tm-keys">
        <button data-k="KeyB"><kbd>B</kbd> 비행</button><button data-k="KeyT"><kbd>T</kbd> 보는 곳으로</button><button data-k="KeyP"><kbd>P</kbd> 지도에서 골라 이동</button>
        <button data-k="BracketLeft"><kbd>[</kbd> 시간 느리게</button><button data-k="BracketRight"><kbd>]</kbd> 시간 빠르게</button><button data-k="Backslash"><kbd>\\</kbd> 보통 속도</button>
        <button data-k="Comma"><kbd>,</kbd> 1시간 전</button><button data-k="Period"><kbd>.</kbd> 1시간 뒤</button><button data-k="KeyN"><kbd>N</kbd> 다음 요일</button>
        <button data-k="KeyL"><kbd>L</kbd> 날씨</button><button data-k="KeyO"><kbd>O</kbd> 계절</button><button data-k="KeyK"><kbd>K</kbd> 사람 수</button>
        <button data-k="KeyJ"><kbd>J</kbd> 차량 멈춤</button><button data-k="KeyX"><kbd>X</kbd> 모두 멈춤</button><button data-k="KeyU"><kbd>U</kbd> 무적 · 수배 없음</button>
        <button data-k="KeyI"><kbd>I</kbd> 체력 채우기</button><button data-k="KeyH"><kbd>H</kbd> 화면 표시 숨기기</button>
      </div>`;
    h.root.parentElement!.appendChild(this.el);
    this.info = this.el.querySelector('.tm-info')!;
    this.list = this.el.querySelector('.tm-list')!;
    this.find = this.el.querySelector('.tm-find')!;
    this.slider = this.el.querySelector('.tm-time')!;
    this.el.querySelectorAll<HTMLButtonElement>('button[data-k]').forEach((b) =>
      b.addEventListener('click', () => {
        b.blur();
        if (b.dataset.k === 'KeyP') this.onMap?.();
        else this.key(b.dataset.k!);
      }),
    );
    this.slider.addEventListener('input', () => h.setHours(Math.min(23.99, Number(this.slider.value))));
    this.slider.addEventListener('change', () => this.slider.blur());
    // Typing in the box is not playing.
    for (const e of [this.find, this.slider]) for (const t of ['keydown', 'keyup'] as const) e.addEventListener(t, (k) => ((k as KeyboardEvent).code === 'Escape' && e.blur(), k.stopPropagation()));
    this.find.addEventListener('focus', () => h.freeCursor());
    this.find.addEventListener('input', () => this.fill());
    this.find.addEventListener('keydown', (e) => {
      if (e.code === 'Enter') this.list.querySelector<HTMLButtonElement>('button')?.click();
    });
  }

  onMap: (() => void) | null = null;
  /** On the page that shows the game with no marks (H). */
  onHide: ((hide: boolean) => void) | null = null;
  onToggle: ((on: boolean) => void) | null = null;

  toggle(on = !this.on) {
    if (on === this.on) return;
    this.on = on;
    this.el.classList.toggle('on', on);
    if (!on) {
      this.land();
      this.rateI = 2;
      this.rate = 1;
      this.crowdI = 0;
      this.crowd = null;
      this.god = this.held = this.frozen = false;
      this.hide(false);
      this.find.blur();
    } else {
      this.drawT = 0;
      this.fill();
    }
    this.h.toast(on ? '테스트 모드 켬' : '테스트 모드 끔', 1200);
    this.onToggle?.(on);
  }

  private hide(v: boolean) {
    this.hidden = v;
    this.el.classList.toggle('bare', v);
    this.onHide?.(v);
  }

  /** A key of the mode's own. True: taken. */
  key(code: string): boolean {
    if (!this.on) return false;
    const h = this.h;
    if (this.flying && (code === 'Space' || code === 'ControlLeft' || code === 'KeyF' || code === 'KeyR' || code === 'KeyG' || code === 'KeyE' || code === 'Tab')) return true;
    switch (code) {
      case 'KeyB':
        if (this.flying) this.land();
        else this.fly();
        break;
      case 'KeyT': {
        const p = h.look(900);
        if (!p) h.toast('보는 방향에 닿는 곳이 없습니다', 1200);
        else if (this.flying) {
          // (two and a half metres short of it)
          _w.set(p.x, p.y + 1, p.z);
          const d = this.pos.distanceTo(_w);
          this.pos.lerp(_w, Math.max(0, 1 - 2.5 / Math.max(2.5, d)));
          this.vel.set(0, 0, 0);
        } else {
          h.letGo();
          h.put(p.x, p.z, p.y + 0.4);
        }
        break;
      }
      case 'BracketLeft':
      case 'BracketRight':
        this.rateI = Math.max(0, Math.min(RATES.length - 1, this.rateI + (code === 'BracketRight' ? 1 : -1)));
        this.rate = RATES[this.rateI];
        break;
      case 'Backslash':
        this.rateI = 2;
        this.rate = 1;
        break;
      case 'Comma':
      case 'Period': {
        const t = h.hours() + (code === 'Period' ? 1 : -1);
        if (t >= 24) h.setDay((h.day() + 1) % 7);
        else if (t < 0) h.setDay((h.day() + 6) % 7);
        h.setHours((t + 24) % 24);
        break;
      }
      case 'KeyN':
        h.setDay((h.day() + 1) % 7);
        break;
      case 'KeyL':
        h.nextWeather();
        break;
      case 'KeyO':
        h.nextSeason();
        break;
      case 'KeyK':
        this.crowdI = (this.crowdI + 1) % CROWDS.length;
        this.crowd = CROWDS[this.crowdI][0];
        break;
      case 'KeyJ':
        this.held = !this.held;
        break;
      case 'KeyX':
        this.frozen = !this.frozen;
        break;
      case 'KeyU':
        this.god = !this.god;
        if (this.god) h.heal();
        break;
      case 'KeyI':
        h.heal();
        break;
      case 'KeyH':
        this.hide(!this.hidden);
        break;
      default:
        return false;
    }
    this.drawT = 0;
    return true;
  }

  /** The wheel: the flight's speed. */
  wheel(dir: number): boolean {
    if (!this.flying) return false;
    this.speedI = Math.max(0, Math.min(SPEEDS.length - 1, this.speedI - Math.sign(dir)));
    this.drawT = 0;
    return true;
  }

  fly() {
    this.pos.copy(this.h.camera.position);
    this.h.letGo();
    this.vel.set(0, 0, 0);
    this.flying = true;
  }

  land() {
    if (!this.flying) return;
    this.flying = false;
    this.h.put(this.pos.x, this.pos.z, this.pos.y - EYE + 0.3);
  }

  go(p: TestPlace) {
    this.h.letGo();
    if (this.flying) this.pos.set(p.x, (p.y ?? 0) + (p.y === undefined ? 14 : EYE), p.z);
    else this.h.put(p.x, p.z, p.y);
    if (p.yaw !== undefined) this.h.setYaw(p.yaw);
    this.drawT = 0;
  }

  /** The flight's step: along the view, `up` straight up or down. Feet of the player carried with it. */
  step(dt: number, fwd: number, side: number, up: number, fast: boolean, yaw: number, pitch: number): { x: number; y: number; z: number } {
    const v = SPEEDS[this.speedI] * (fast ? 4 : 1);
    const cp = Math.cos(pitch), sy = Math.sin(yaw), cy = Math.cos(yaw);
    const want = _w.set(-sy * cp * fwd + cy * side, -Math.sin(pitch) * fwd + up, -cy * cp * fwd - sy * side);
    if (want.lengthSq() > 1) want.normalize();
    this.vel.lerp(want.multiplyScalar(v), 1 - Math.exp(-dt * 9));
    this.pos.addScaledVector(this.vel, dt);
    this.pos.y = Math.max(-60, Math.min(900, this.pos.y));
    return { x: this.pos.x, y: this.pos.y - EYE, z: this.pos.z };
  }

  private fill() {
    const q = this.find.value.trim().toLowerCase();
    const all = this.h.places();
    const hit = (q ? all.filter((p) => (p.name + ' ' + p.kind).toLowerCase().includes(q)) : all.filter((p) => p.kind === '기준 장면')).slice(0, 14);
    this.list.innerHTML = hit.map((p, i) => `<button data-i="${i}">${esc(p.name)} <i>${esc(p.kind)}</i></button>`).join('') || (q ? '<span>찾는 장소가 없습니다</span>' : '');
    this.list.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => (b.blur(), this.find.blur(), this.go(hit[Number(b.dataset.i)]))));
  }

  /** Once a frame while on: the figures, a few times a second. */
  draw(now: number) {
    if (!this.on || this.hidden || now - this.drawT < 200) return;
    this.drawT = now;
    const h = this.h, t = h.hours();
    const hh = String(Math.floor(t)).padStart(2, '0'), mm = String(Math.floor((t % 1) * 60)).padStart(2, '0');
    const rate = this.rate === 0 ? '멈춤' : `${this.rate}배`;
    const row = (k: string, v: string) => `<div><span>${k}</span><b>${esc(v)}</b></div>`;
    this.info.innerHTML =
      row('시각', `${DAYS[h.day()]} ${hh}:${mm} · 흐름 ${rate}`) +
      row('날씨', `${h.season()} · ${h.weather()}`) +
      row('위치', h.where()) +
      row('비행', this.flying ? `초속 ${SPEEDS[this.speedI]} m · 휠로 속도, Space 위, Ctrl 아래, Shift 4배` : '꺼짐') +
      row('사람', `${CROWDS[this.crowdI][1]} · ${h.counts()}`) +
      row('상태', [this.god ? '무적' : '', this.held ? '차량 멈춤' : '', this.frozen ? '모두 멈춤' : ''].filter(Boolean).join(' · ') || '보통');
    if (document.activeElement !== this.slider) this.slider.value = String(t);
  }
}

const _w = new THREE.Vector3();
