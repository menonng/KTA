// In-game smartphone: a frame at the lower right with a status bar, a home screen of apps and
// one app open at a time. P opens and closes it, Esc goes back / closes, the mouse taps.
// Apps register themselves; only 가지마켓 is a full app so far, the rest are placeholders
// for the later phone features (contacts, camera, messages...).

export interface PhoneApp {
  id: string;
  name: string;
  /** Inline SVG for the home-screen icon (drawn on the app's colour). */
  icon: string;
  color: string;
  /** Build the app's screen into `el` (called each time the app opens). */
  open?(el: HTMLElement, phone: Phone): void;
  /** Esc / back gesture inside the app: true if the app handled it (went up one screen). */
  back?(): boolean;
  /** The app was closed (home or phone put away). */
  close?(): void;
  /** Unread count shown on the home-screen icon (0 / undefined: none). */
  badge?: number;
}

const ICON = {
  map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="#fff" stroke-width="1.6"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.5 3.5l3 3-1.8 2.3a12 12 0 006.5 6.5l2.3-1.8 3 3-2 2.5C10 18.5 5.5 14 4 6.5z" fill="#fff"/></svg>',
  msg: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z" fill="#fff"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="#fff" stroke-width="1.8"/></svg>',
  set: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
};

export class Phone {
  readonly root: HTMLElement;
  private screen: HTMLElement;
  private clock: HTMLElement;
  private apps: PhoneApp[] = [];
  private current: PhoneApp | null = null;
  open = false;
  /** Called when the phone opens or closes (the game frees / recaptures the mouse). */
  onToggle: ((open: boolean) => void) | null = null;

  constructor(parent: HTMLElement, private toast: (t: string) => void) {
    this.root = document.createElement('div');
    this.root.className = 'phone';
    this.root.innerHTML = `<div class="ph-body"><div class="ph-status"><span class="ph-clock">00:00</span><span class="ph-notch"></span><span class="ph-sig">LTE ▮▮▮</span></div><div class="ph-screen"></div><div class="ph-home" title="홈"></div></div>`;
    parent.appendChild(this.root);
    this.screen = this.root.querySelector('.ph-screen')!;
    this.clock = this.root.querySelector('.ph-clock')!;
    this.root.querySelector('.ph-home')!.addEventListener('click', () => this.home());
    // Clicks on the phone must not reach the game (pointer lock, camera).
    this.root.addEventListener('mousedown', (e) => e.stopPropagation());
    this.root.addEventListener('click', (e) => e.stopPropagation());
    this.add({ id: 'map', name: '지도', icon: ICON.map, color: 'linear-gradient(160deg, #3aa0ff, #1660d6)' });
    this.add({ id: 'call', name: '전화', icon: ICON.phone, color: 'linear-gradient(160deg, #5fdc8a, #1f9d55)' });
    this.add({ id: 'msg', name: '메시지', icon: ICON.msg, color: 'linear-gradient(160deg, #ff9f7a, #ef5a4f)' });
    this.add({ id: 'cam', name: '카메라', icon: ICON.cam, color: 'linear-gradient(160deg, #5d616a, #2c2f35)' });
    this.add({ id: 'set', name: '설정', icon: ICON.set, color: 'linear-gradient(160deg, #b9bec5, #7c828a)' });
  }

  /** Register an app (an app with `open` goes first on the home screen). */
  add(app: PhoneApp) {
    if (app.open) this.apps.unshift(app);
    else this.apps.push(app);
    if (this.open && !this.current) this.home();
  }

  /** Placeholder apps can be wired up later (e.g. 지도 opens the world map). */
  bind(id: string, fn: () => void) {
    const a = this.apps.find((x) => x.id === id);
    if (a) a.open = () => fn();
  }

  setTime(hours: number) {
    if (!this.open) return;
    const t = `${String(Math.floor(hours) % 24).padStart(2, '0')}:${String(Math.floor((hours % 1) * 60)).padStart(2, '0')}`;
    if (this.clock.textContent !== t) this.clock.textContent = t;
  }

  toggle(force?: boolean) {
    const want = force ?? !this.open;
    if (want === this.open) return;
    this.open = want;
    this.root.classList.toggle('on', want);
    if (want) this.home();
    else {
      this.current?.close?.();
      this.current = null;
    }
    this.onToggle?.(want);
  }

  /** Esc: back inside the app, then home, then put the phone away. */
  back() {
    if (!this.open) return;
    if (this.current?.back?.()) return;
    if (this.current) this.home();
    else this.toggle(false);
  }

  home() {
    this.current?.close?.();
    this.current = null;
    this.screen.className = 'ph-screen ph-homescreen';
    this.screen.innerHTML = `<div class="ph-grid">${this.apps
      .map((a, i) => `<button class="ph-app" data-i="${i}"><span class="ph-ico" style="background:${a.color}">${a.icon}${a.badge ? `<i class="ph-badge">${a.badge}</i>` : ''}</span><span class="ph-name">${a.name}</span></button>`)
      .join('')}</div>`;
    this.screen.querySelectorAll<HTMLElement>('.ph-app').forEach((b) => b.addEventListener('click', () => this.launch(this.apps[Number(b.dataset.i)])));
  }

  launch(app: PhoneApp) {
    if (!app.open) return this.toast(`${app.name} 앱은 준비 중입니다`);
    if (app.id === 'map') {
      app.open(this.screen, this);
      return;
    }
    this.current = app;
    this.screen.className = `ph-screen ph-app-${app.id}`;
    this.screen.innerHTML = '';
    app.open(this.screen, this);
  }

  /**
   * A notification banner at the top of the screen (the phone need not be open): the app's icon,
   * a title and a line, for a few seconds. The app's badge goes up by one.
   */
  notify(appId: string, title: string, body: string, hint = '', ms = 7000) {
    const app = this.apps.find((a) => a.id === appId);
    if (app) app.badge = (app.badge ?? 0) + 1;
    if (this.open && !this.current) this.home();
    const el = document.createElement('div');
    el.className = 'ph-note';
    el.innerHTML = `<span class="ph-ico" style="background:${app?.color ?? '#555'}">${app?.icon ?? ''}</span><span class="ph-note-t"><b></b><span></span><small></small></span>`;
    el.querySelector('b')!.textContent = `${app?.name ?? ''} · ${title}`;
    (el.querySelector('.ph-note-t > span') as HTMLElement).textContent = body;
    el.querySelector('small')!.textContent = hint;
    el.addEventListener('mousedown', (e) => e.stopPropagation());
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      el.remove();
      this.toggle(true);
      if (app) this.launch(app);
    });
    this.root.parentElement!.appendChild(el);
    requestAnimationFrame(() => el.classList.add('on'));
    window.setTimeout(() => {
      el.classList.remove('on');
      window.setTimeout(() => el.remove(), 400);
    }, ms);
  }

  /** Open an app by id (debug / shortcuts). */
  launchId(id: string) {
    const a = this.apps.find((x) => x.id === id);
    if (a) this.launch(a);
  }
}
