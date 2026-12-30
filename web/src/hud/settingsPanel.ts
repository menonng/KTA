// Settings screen (Esc / F10): graphics quality, key bindings and mouse, sound.
// The game is paused while it is open.

import { ACTIONS, CUSTOM, QUALITY, QUALITY_ORDER, Q, RESERVED, autoQuality, customized, qualityForced, bindKey, keyName, keyOf, resetKeys, saveSettings, settings, type Action, type QualityId } from '../settings';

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
  /** Custom fields being edited (applied with a reload): field -> value over the picked preset. */
  private draft: Record<string, number | boolean> = { ...settings.custom };
  private openCustom = customized;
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
      this.draft = { ...settings.custom };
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
      const mine = id === this.pick && Object.keys(this.draft).length > 0;
      return `<button class="opt-q${id === this.pick ? ' cur' : ''}" data-q="${id}">
        <b>${q.label}${mine ? ' + 사용자 지정' : ''}${id === Q.id ? ' <i>사용 중</i>' : ''}</b>
        <span>${q.note}</span>
        <small>${tags.join(' · ')}</small>
      </button>`;
    }).join('');
    const changed = this.pending();
    const n = Object.keys(this.draft).length;
    this.body.innerHTML = `
      <div class="opt-grid">${cards}</div>
      <p class="opt-note">${autoQuality ? `지금 품질은 자동으로 골랐습니다 (${esc(autoQuality.why)}${autoQuality.name ? ` · ${esc(autoQuality.name)}` : ''}). 직접 고르면 그 품질을 계속 씁니다.<br>` : ''}네 단계는 프리셋입니다. 프리셋을 고른 뒤 아래 '항목별 설정'에서 하나씩 바꿀 수 있습니다. 적용하면 화면을 다시 불러오고, 위치·시각·돈은 그대로 이어집니다.</p>
      <div class="opt-row"><button class="opt-apply"${changed && !qualityForced ? '' : ' disabled'}>${qualityForced ? '주소의 quality 인자로 고정됨' : changed ? `「${QUALITY[this.pick].label}${n ? ' + 사용자 지정 ' + n + '개' : ''}」 적용하고 다시 불러오기` : '지금 설정 그대로'}</button></div>${this.customHtml()}<details class="opt-custom opt-credits"><summary>출처</summary><div></div></details>`;
    this.credits();
    this.body.querySelectorAll<HTMLButtonElement>('.opt-q').forEach((b) =>
      b.addEventListener('click', () => {
        // a preset picked: its own values (the custom fields start over)
        this.pick = b.dataset.q as QualityId;
        this.draft = {};
        this.renderGfx();
      }),
    );
    this.body.querySelector('.opt-apply')!.addEventListener('click', () => {
      if (!this.pending() || qualityForced) return;
      settings.custom = { ...this.draft };
      settings.techOff = [];
      this.onApplyQuality?.(this.pick);
    });
    this.body.querySelector('.opt-custom')?.addEventListener('toggle', (e) => (this.openCustom = (e.target as HTMLDetailsElement).open));
    this.body.querySelectorAll<HTMLSelectElement>('.opt-cf select').forEach((sel) =>
      sel.addEventListener('change', () => {
        const k = sel.dataset.k!;
        const base = (QUALITY[this.pick] as unknown as Record<string, number | boolean>)[k];
        const v: number | boolean = sel.value === 'true' ? true : sel.value === 'false' ? false : Number(sel.value);
        if (v === base) delete this.draft[k];
        else this.draft[k] = v;
        this.renderGfx();
      }),
    );
    this.body.querySelector('.opt-custom-reset')?.addEventListener('click', () => {
      this.draft = {};
      this.renderGfx();
    });
  }

  /** The picked preset or the custom fields differ from what this page runs with. */
  private pending() {
    if (this.pick !== Q.id) return true;
    const a = settings.custom, b = this.draft;
    const ka = Object.keys(a), kb = Object.keys(b);
    return ka.length !== kb.length || kb.some((k) => a[k] !== b[k]);
  }

  /** 출처: the makers of the models that ask to be named (data/credits.json), read when opened. */
  private credits() {
    const d = this.body.querySelector<HTMLDetailsElement>('.opt-credits')!, box = d.querySelector('div')!;
    d.addEventListener('toggle', async () => {
      if (!d.open || box.childElementCount) return;
      type Item = { what: string; title: string; author: string; url: string; license: string; changes: string };
      type Credits = { licenses: Record<string, string>; groups: { name: string; items: Item[] }[] };
      const c = (await fetch('data/credits.json').then((r) => r.json()).catch(() => null)) as Credits | null;
      const link = (url: string, text: string) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(text)}</a>`;
      box.innerHTML = c
        ? c.groups.map((g) => `<b>${esc(g.name)}</b><ul>${g.items.map((i) => `<li>${esc(i.what)}: ${link(i.url, i.title)}, ${esc(i.author)}, ${link(c.licenses[i.license] ?? '#', i.license)}. ${esc(i.changes)}</li>`).join('')}</ul>`).join('')
        : '출처 목록을 불러오지 못했습니다.';
    });
  }

  /** 항목별 설정: every custom field over the picked preset, grouped. */
  private customHtml() {
    const base = QUALITY[this.pick] as unknown as Record<string, number | boolean>;
    const groups = new Map<string, string[]>();
    for (const f of CUSTOM) {
      const b = base[f.key];
      const cur = f.key in this.draft ? this.draft[f.key] : b;
      const choices = [...(f.choices ?? [])];
      if (!choices.some(([v]) => v === cur)) choices.push([cur, String(cur)]);
      if (!choices.some(([v]) => v === b)) choices.push([b, String(b)]);
      const opts = choices
        .map(([v, t]) => `<option value="${String(v)}"${v === cur ? ' selected' : ''}>${esc(t)}${v === b ? ' · 프리셋' : ''}</option>`)
        .join('');
      const row = `<label class="opt-cf${f.key in this.draft ? ' moved' : ''}"><span><b>${esc(f.label)}</b>${f.note ? `<small>${esc(f.note)}</small>` : ''}</span><select data-k="${f.key}">${opts}</select></label>`;
      const list = groups.get(f.group) ?? [];
      list.push(row);
      groups.set(f.group, list);
    }
    const n = Object.keys(this.draft).length;
    const body = [...groups].map(([g, rows]) => `<section><h4>${esc(g)}</h4>${rows.join('')}</section>`).join('');
    return `<details class="opt-custom"${this.openCustom ? ' open' : ''}><summary>항목별 설정 (사용자 지정) — 「${QUALITY[this.pick].label}」 프리셋 기준${n ? `, ${n}개 바꿈` : ''}</summary>
      <p class="opt-note">화면이 이상하거나 느리면 여기서 하나씩 바꿔 보세요. '· 프리셋' 표시가 프리셋 값입니다. 프리셋보다 높은 값은 그래픽카드에 따라 느릴 수 있습니다.</p>
      <div class="opt-cols opt-cfs">${body}</div>
      <div class="opt-row"><button class="opt-custom-reset"${n ? '' : ' disabled'}>프리셋 값으로 되돌리기</button></div></details>`;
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
        <label class="opt-check"><input type="checkbox" class="opt-today"${settings.today ? ' checked' : ''}> 새로 시작할 때 오늘 날짜의 저녁으로 (끄면 맑은 가을날 낮 1시)</label>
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
    const today = this.body.querySelector<HTMLInputElement>('.opt-today')!;
    today.addEventListener('change', () => {
      settings.today = today.checked;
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
