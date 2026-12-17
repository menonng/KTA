// Settings screen (Esc / F10): graphics quality, key bindings and mouse, sound.
// The game is paused while it is open.

import { ACTIONS, QUALITY, QUALITY_ORDER, Q, RESERVED, TECHS, autoQuality, qualityForced, bindKey, keyName, keyOf, resetKeys, saveSettings, settings, type Action, type QualityId } from '../settings';

type Tab = 'gfx' | 'keys' | 'sound';

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class SettingsPanel {
  open = false;
  onToggle: ((open: boolean) => void) | null = null;
  /** Reload with a new quality tier (main stores where the player was first). */
  onApplyQuality: ((q: QualityId, pin?: boolean) => void) | null = null;
  /** Ask main to route the next key press here (null: stop). */
  onCapture: ((fn: ((code: string) => void) | null) => void) | null = null;
  /** Open the full map from the pause screen. */
  onMap: (() => void) | null = null;
  /** "새로 시작": wipe the saved game and reload. */
  onNewGame: (() => void) | null = null;
  /**
   * The calendar and the weather (main.ts hands sim/climate.ts in): calendar days per game day and
   * a held weather (null: as it comes). Both live in the saved game with the date, not in settings.
   */
  climate: { pace(): number; setPace(n: number): void; forced(): string | null; force(f: string | null): void; states: readonly string[] } | null = null;

  private el: HTMLElement;
  private body: HTMLElement;
  private tab: Tab = 'gfx';
  private pick: QualityId = Q.id;
  private waiting: Action | null = null;

  constructor() {
    this.el = document.createElement('div');
    this.el.className = 'opt';
    this.el.innerHTML = `
      <div class="opt-box" role="dialog" aria-label="설정">
        <div class="opt-head">
          <b>일시정지</b>
          <nav>
            <button data-tab="gfx">그래픽</button>
            <button data-tab="keys">조작</button>
            <button data-tab="sound">소리 · 화면</button>
          </nav>
          <span class="opt-sp"></span>
          <button class="opt-new" title="이 브라우저에 저장된 진행 상황을 지우고 처음부터">새로 시작</button>
          <button class="opt-map">지도</button>
          <button class="opt-x">계속하기</button>
        </div>
        <div class="opt-body"></div>
      </div>`;
    document.body.appendChild(this.el);
    this.body = this.el.querySelector('.opt-body')!;
    this.el.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) =>
      b.addEventListener('click', () => {
        this.tab = b.dataset.tab as Tab;
        this.render();
      }),
    );
    this.el.querySelector('.opt-x')!.addEventListener('click', () => this.toggle(false));
    // Two clicks: the first arms it.
    const fresh = this.el.querySelector<HTMLButtonElement>('.opt-new')!;
    fresh.addEventListener('click', () => {
      if (fresh.classList.contains('arm')) return this.onNewGame?.();
      fresh.classList.add('arm');
      fresh.textContent = '저장 지우고 새로 시작?';
      setTimeout(() => {
        fresh.classList.remove('arm');
        fresh.textContent = '새로 시작';
      }, 4000);
    });
    this.el.querySelector('.opt-map')!.addEventListener('click', () => {
      this.toggle(false);
      this.onMap?.();
    });
    // A click on the dimmed backdrop continues the game.
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.toggle(false);
    });
  }

  toggle(on = !this.open) {
    if (on === this.open) return;
    // Esc while waiting for a key only cancels the capture.
    if (!on && this.waiting) {
      this.stopCapture();
      this.render();
      return;
    }
    this.open = on;
    this.el.classList.toggle('on', on);
    if (on) {
      this.pick = Q.id;
      this.render();
    }
    this.onToggle?.(on);
  }

  private stopCapture() {
    this.waiting = null;
    this.onCapture?.(null);
  }

  private render() {
    this.el.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) => b.classList.toggle('cur', b.dataset.tab === this.tab));
    if (this.tab === 'gfx') this.renderGfx();
    else if (this.tab === 'keys') this.renderKeys();
    else this.renderSound();
  }

  private renderGfx() {
    const cards = QUALITY_ORDER.map((id) => {
      const q = QUALITY[id];
      const tags = [
        q.shadow ? `그림자 ${q.shadow}` : '발밑 음영',
        q.ao ? '주변광 차폐' : '',
        q.ssrSteps ? '노면 반사' : '',
        q.shafts ? '빛줄기' : '',
        `행인 ${q.crowd}명`,
        q.animFps ? `동작 초당 ${q.animFps}장` : '동작 부드럽게',
      ].filter(Boolean);
      return `<button class="opt-q${id === this.pick ? ' cur' : ''}" data-q="${id}">
        <b>${q.label}${id === Q.id ? ' <i>사용 중</i>' : ''}</b>
        <span>${q.note}</span>
        <small>${tags.join(' · ')}</small>
      </button>`;
    }).join('');
    const changed = this.pick !== Q.id;
    this.body.innerHTML = `
      <div class="opt-grid">${cards}</div>
      <p class="opt-note">${autoQuality ? `지금 품질은 자동으로 골랐습니다 (${esc(autoQuality.why)}${autoQuality.name ? ` · ${esc(autoQuality.name)}` : ''}). 직접 고르면 그 품질을 계속 씁니다.<br>` : ''}품질을 바꾸면 화면을 다시 불러옵니다. 위치, 시각, 돈은 그대로 이어집니다.</p>
      <div class="opt-row"><button class="opt-apply"${changed ? '' : ' disabled'}>${changed ? `「${QUALITY[this.pick].label}」로 바꾸고 다시 불러오기` : '지금 품질 그대로'}</button></div>${this.techHtml()}`;
    this.body.querySelectorAll<HTMLButtonElement>('.opt-q').forEach((b) =>
      b.addEventListener('click', () => {
        this.pick = b.dataset.q as QualityId;
        this.renderGfx();
      }),
    );
    this.body.querySelector('.opt-apply')!.addEventListener('click', () => {
      if (this.pick !== Q.id) this.onApplyQuality?.(this.pick);
    });
    this.body.querySelectorAll<HTMLInputElement>('.opt-tech input').forEach((c) =>
      c.addEventListener('change', () => {
        const k = c.dataset.k!;
        settings.techOff = settings.techOff.filter((x) => x !== k);
        if (!c.checked) settings.techOff.push(k);
        saveSettings();
        this.renderGfx();
      }),
    );
    this.body.querySelector('.opt-tech-apply')?.addEventListener('click', () => this.onApplyQuality?.(Q.id, false));
  }

  /** Per-technique switches of the running tier (최상·높음): find the one that misbehaves. */
  private techHtml() {
    const base = QUALITY[Q.id] as unknown as Record<string, unknown>;
    const list = TECHS.filter((t) => base[t.key]);
    if (!list.length) return '';
    const now = Q as unknown as Record<string, unknown>;
    const pending = list.some((t) => !!now[t.key] === settings.techOff.includes(t.key));
    const rows = list
      .map((t) => `<label class="opt-tech"><input type="checkbox" data-k="${t.key}"${settings.techOff.includes(t.key) ? '' : ' checked'}> <b>${t.label}</b> <small>${t.note}</small></label>`)
      .join('');
    return `<section class="opt-techs"><h4>세부 기법 — 화면이 이상하면 하나씩 꺼 보고 알려 주세요</h4>${rows}
      <div class="opt-row"><button class="opt-apply opt-tech-apply"${pending && !qualityForced ? '' : ' disabled'}>${qualityForced ? '주소의 quality 인자로 고정됨' : pending ? '적용하고 다시 불러오기' : '지금 설정 그대로'}</button></div></section>`;
  }

  private renderKeys() {
    const group = (title: string, mode: Action['mode']) =>
      `<section><h4>${title}</h4>${ACTIONS.filter((a) => a.mode === mode)
        .map((a) => {
          const wait = this.waiting === a;
          const moved = keyOf(a) !== a.code;
          return `<div class="opt-key"><span>${a.label}</span><button data-a="${a.id}" class="${wait ? 'wait' : moved ? 'moved' : ''}">${wait ? '키를 누르세요…' : keyName(keyOf(a))}</button></div>`;
        })
        .join('')}</section>`;
    this.body.innerHTML = `
      <div class="opt-cols">${group('도보', 'foot')}${group('차량', 'car')}${group('공통', 'any')}</div>
      <p class="opt-note">바꿀 칸을 누른 다음 원하는 키를 누릅니다. 이미 쓰는 키를 고르면 두 동작의 키가 서로 바뀝니다. Esc는 취소입니다.<br>
      고정: 좌클릭 공격 · 우클릭 조준 · 휠 무기 · Esc/F10 설정 · F3 정보 · F6 낮/밤 · F7 날씨 · F8 계절 · F9 소리 끄기 · Alt 커서</p>
      <div class="opt-row">
        <label>마우스 감도 <input type="range" class="opt-sens" min="0.3" max="2.5" step="0.05" value="${settings.sens}"><output>${settings.sens.toFixed(2)}</output></label>
        <label class="opt-check"><input type="checkbox" class="opt-inv"${settings.invertY ? ' checked' : ''}> 상하 반전</label>
        <span class="opt-sp"></span>
        <button class="opt-reset">키 기본값으로</button>
      </div>`;
    this.body.querySelectorAll<HTMLButtonElement>('.opt-key button').forEach((b) =>
      b.addEventListener('click', () => {
        const a = ACTIONS.find((x) => x.id === b.dataset.a)!;
        if (this.waiting === a) {
          this.stopCapture();
          this.renderKeys();
          return;
        }
        this.waiting = a;
        this.onCapture?.((code) => {
          if (code !== 'Escape' && !RESERVED.has(code)) bindKey(a, code);
          this.stopCapture();
          this.renderKeys();
        });
        this.renderKeys();
      }),
    );
    const sens = this.body.querySelector<HTMLInputElement>('.opt-sens')!;
    sens.addEventListener('input', () => {
      settings.sens = Number(sens.value);
      (sens.nextElementSibling as HTMLElement).textContent = settings.sens.toFixed(2);
      saveSettings();
    });
    const inv = this.body.querySelector<HTMLInputElement>('.opt-inv')!;
    inv.addEventListener('change', () => {
      settings.invertY = inv.checked;
      saveSettings();
    });
    this.body.querySelector('.opt-reset')!.addEventListener('click', () => {
      resetKeys();
      this.renderKeys();
    });
  }

  private renderSound() {
    const slider = (key: 'master' | 'music' | 'voice', label: string) =>
      `<label class="opt-vol">${label} <input type="range" data-k="${key}" min="0" max="1" step="0.05" value="${settings[key]}"><output>${Math.round(settings[key] * 100)}</output></label>`;
    this.body.innerHTML = `
      <div class="opt-list">
        ${slider('master', '전체 음량')}
        ${slider('music', '라디오 음악')}
        ${slider('voice', '목소리 · 대사')}
        <label class="opt-check"><input type="checkbox" class="opt-hint"${settings.hint ? ' checked' : ''}> 화면 아래 조작 안내 보이기</label>
      </div>
      <p class="opt-note">대사와 지하철 안내방송 음성은 기계로 합성한 목소리입니다. 음악은 차 안과 지하철 안내방송에서 나옵니다.</p>
      ${this.climateHtml()}`;
    this.body.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((r) =>
      r.addEventListener('input', () => {
        settings[r.dataset.k as 'master' | 'music' | 'voice'] = Number(r.value);
        (r.nextElementSibling as HTMLElement).textContent = String(Math.round(Number(r.value) * 100));
        saveSettings();
      }),
    );
    const hint = this.body.querySelector<HTMLInputElement>('.opt-hint')!;
    hint.addEventListener('change', () => {
      settings.hint = hint.checked;
      saveSettings();
    });
    const c = this.climate;
    if (!c) return;
    this.body.querySelectorAll<HTMLButtonElement>('.opt-pace button').forEach((b) =>
      b.addEventListener('click', () => {
        c.setPace(Number(b.dataset.pace));
        this.renderSound();
      }),
    );
    const sel = this.body.querySelector<HTMLSelectElement>('.opt-wx');
    sel?.addEventListener('change', () => {
      c.force(sel.value === 'auto' ? null : sel.value);
      this.renderSound();
    });
  }

  private climateHtml() {
    const c = this.climate;
    if (!c) return '';
    const pace = c.pace(), f = c.forced();
    const paces: [number, string][] = [[1, '하루에 하루'], [7, '하루에 일주일'], [30, '하루에 한 달']];
    const btns = paces.map(([n, t]) => `<button data-pace="${n}"${Math.abs(pace - n) < 0.01 ? ' class="cur"' : ''}>${t}</button>`).join('');
    const opts = [`<option value="auto"${f ? '' : ' selected'}>자동 (평년 기후를 따름)</option>`, ...c.states.map((s) => `<option value="${s}"${f === s ? ' selected' : ''}>${WX_NAME[s] ?? s} 고정</option>`)].join('');
    return `<section class="opt-climate"><h4>계절 · 날씨</h4>
      <div class="opt-row opt-pace">달력 속도 ${btns}</div>
      <label class="opt-row">날씨 <select class="opt-wx">${opts}</select></label>
      <p class="opt-note">게임 하루가 지날 때 달력이 넘어가는 날수입니다(지금 ${Number.isInteger(pace) ? pace : pace.toFixed(1)}일). 오늘 날짜는 그대로 두고 앞으로의 속도만 바뀝니다. 날씨 고정은 F7로도 바꿉니다.</p></section>`;
  }
}

/** Names of the weathers that can be held (sim/climate.ts FORCED). */
const WX_NAME: Record<string, string> = { clear: '맑음', cloudy: '흐림', drizzle: '이슬비', rain: '비', storm: '뇌우', sleet: '진눈깨비', snow: '눈', blizzard: '눈보라', fog: '안개', dust: '황사' };
