// Two panels for the station shops' goods (play/goods.ts):
//   StorePanel  at a counter (E): the shop's goods with pictures and prices; what is bought goes
//               into the bag. The game keeps running behind it.
//   BagPanel    the bag (M, 소지품): weapons and black-market items as before, and a grid of
//               what was bought with counts: use (eat, drink, put on, hold), drop.
import { GOODS, won, type Good } from '../play/goods';
import { BAG_SLOTS, type Bag } from '../play/bag';
import { CLOTHES, BASE, SLOT_NAME, SLOT_ORDER, type Slot } from '../play/clothes';
import { goodIcon } from './goodIcons';

const CSS = `
.gd-panel { position: fixed; inset: 0; z-index: 30; display: none; place-items: center; background: rgba(6, 8, 10, 0.45); font: 500 14px/1.45 Pretendard, system-ui, sans-serif; color: #2a2b2e; user-select: none; }
.gd-panel.on { display: grid; }
.gd-box { width: min(620px, calc(100vw - 32px)); max-height: calc(100vh - 40px); display: flex; flex-direction: column; background: #f7f5f0; border-radius: 10px; box-shadow: 0 18px 50px rgba(0,0,0,0.5); overflow: hidden; }
.gd-head { display: flex; align-items: baseline; gap: 10px; padding: 12px 16px; background: #2d3a34; color: #f2efe6; flex-wrap: wrap; }
.gd-head b { font-size: 18px; }
.gd-head span { font-size: 12px; color: #b9c4bc; }
.gd-head em { margin-left: auto; font-style: normal; font-weight: 700; color: #ffe2a0; font-variant-numeric: tabular-nums; }
.gd-panel button { font: inherit; cursor: pointer; border-radius: 6px; border: 1px solid #c9c4b8; background: #fffdf8; color: #2a2b2e; padding: 6px 12px; }
.gd-panel button:hover { background: #f0ece2; }
.gd-panel button:disabled { color: #a9a49a; cursor: default; }
.gd-list { padding: 8px 14px; overflow: auto; }
.gd-row { display: grid; grid-template-columns: 22px 56px 1fr auto auto; align-items: center; gap: 10px; padding: 6px 0; border-bottom: 1px solid #e4dfd4; }
.gd-row kbd, .gd-slot kbd { font: 600 11px/16px monospace; background: #2d3a34; color: #fff; border-radius: 3px; text-align: center; padding: 0 3px; }
.gd-row img { width: 56px; height: 56px; }
.gd-row b { display: block; font-size: 15px; }
.gd-row small { color: #6f6b62; font-size: 12px; }
.gd-row i { font-style: normal; font-size: 12px; color: #4f7a46; }
.gd-row button { min-width: 96px; font-weight: 700; font-variant-numeric: tabular-nums; }
.gd-row button.poor { color: #b0a99c; }
.gd-msg { min-height: 20px; padding: 8px 16px 12px; font-size: 13px; color: #5a5850; }
.gd-msg.ok { color: #3f7a36; }
.gd-msg.no { color: #b2442f; }
.gd-sec { padding: 6px 16px 0; font-size: 12px; font-weight: 700; color: #6a7a70; letter-spacing: 1px; }
.gd-weap { padding: 2px 16px 6px; font-size: 13px; color: #3a3b3e; }
.gd-weap li.cur { color: #a8661c; font-weight: 700; }
.gd-weap ul { margin: 2px 0; padding-left: 18px; columns: 2; }
.gd-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; padding: 8px 16px; }
.gd-slot { position: relative; aspect-ratio: 1; border-radius: 8px; background: #ebe7dd; border: 2px solid transparent; display: grid; place-items: center; cursor: pointer; }
.gd-slot.sel { border-color: #c7862a; background: #fff6e2; }
.gd-slot img { width: 78%; height: 78%; pointer-events: none; }
.gd-slot span { position: absolute; right: 4px; bottom: 2px; font: 700 12px/1 Pretendard, sans-serif; color: #2a2b2e; }
.gd-slot kbd { position: absolute; left: 3px; top: 3px; }
.gd-slot em { position: absolute; left: 4px; bottom: 3px; font-style: normal; font-size: 10px; font-weight: 700; color: #fff; background: #4f7a46; border-radius: 3px; padding: 0 3px; }
.gd-slot.empty { cursor: default; background: #f0ede6; }
.gd-info { display: flex; gap: 10px; align-items: center; padding: 8px 16px; border-top: 1px solid #e4dfd4; min-height: 52px; }
.gd-info div { flex: 1; }
.gd-info b { display: block; }
.gd-info small { color: #6f6b62; }
.gd-sec small { font-weight: 500; letter-spacing: 0; color: #8a8a80; margin-left: 6px; }
.gd-ward { padding: 4px 16px 6px; display: grid; gap: 4px; }
.gd-wrow { display: grid; grid-template-columns: 44px 1fr; align-items: center; gap: 8px; }
.gd-wrow b { font-size: 13px; color: #4a5a50; }
.gd-wrow div { display: flex; flex-wrap: wrap; gap: 4px; }
.gd-panel .gd-wrow button { padding: 3px 9px; font-size: 13px; }
.gd-panel .gd-wrow button.on { border-color: #c7862a; background: #fff3d8; font-weight: 700; }
.gd-wrow button i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; border: 1px solid rgba(0,0,0,0.2); }
`;

function css() {
  if (document.getElementById('kta-goods-css')) return;
  const st = document.createElement('style');
  st.id = 'kta-goods-css';
  st.textContent = CSS;
  document.head.appendChild(st);
}

export interface StoreShop { name: string; sub: string; staffed: boolean; goods: string[] }

export interface StoreDeps {
  money(): number;
  count(id: string): number;
  /** Buy one: the line to show, ok or not. */
  buy(id: string): { ok: boolean; line: string };
}

export class StorePanel {
  open = false;
  onToggle: ((open: boolean) => void) | null = null;
  private el: HTMLElement;
  private body: HTMLElement;
  private title: HTMLElement;
  private sub: HTMLElement;
  private cash: HTMLElement;
  private msg: HTMLElement;
  private shop: StoreShop | null = null;

  constructor(private d: StoreDeps) {
    css();
    this.el = document.createElement('div');
    this.el.className = 'gd-panel';
    this.el.innerHTML = `
      <div class="gd-box" role="dialog" aria-label="가게">
        <div class="gd-head"><b></b><span></span><em></em><button class="gd-x">나가기 (Esc)</button></div>
        <div class="gd-list"></div>
        <div class="gd-msg"></div>
      </div>`;
    document.body.appendChild(this.el);
    this.body = this.el.querySelector('.gd-list')!;
    this.title = this.el.querySelector('.gd-head b')!;
    this.sub = this.el.querySelector('.gd-head span')!;
    this.cash = this.el.querySelector('.gd-head em')!;
    this.msg = this.el.querySelector('.gd-msg')!;
    this.el.querySelector('.gd-x')!.addEventListener('click', () => this.toggle(false));
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.toggle(false);
    });
    this.body.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button[data-buy]') as HTMLButtonElement | null;
      if (b) this.buy(b.dataset.buy!);
    });
  }

  show(shop: StoreShop, greeting = '') {
    this.shop = shop;
    this.title.textContent = shop.name;
    this.sub.textContent = shop.sub;
    this.msg.textContent = greeting;
    this.msg.className = 'gd-msg';
    this.toggle(true);
  }

  toggle(on = !this.open) {
    if (on === this.open) return;
    this.open = on;
    this.el.classList.toggle('on', on);
    if (on) this.render();
    this.onToggle?.(on);
  }

  /** Keys while open: 1-9 buy that line, Esc / E close. Returns true when handled. */
  key(code: string) {
    if (!this.open) return false;
    if (code === 'Escape' || code === 'KeyE') this.toggle(false);
    else if (/^Digit[1-9]$/.test(code)) {
      const id = this.shop?.goods[Number(code.slice(5)) - 1];
      if (id) this.buy(id);
    }
    return true;
  }

  private buy(id: string) {
    const r = this.d.buy(id);
    this.msg.textContent = r.line;
    this.msg.className = `gd-msg ${r.ok ? 'ok' : 'no'}`;
    this.render();
  }

  private render() {
    if (!this.shop) return;
    const money = this.d.money();
    this.cash.textContent = `가진 돈 ${won(money)}`;
    this.body.innerHTML = this.shop.goods
      .map((id, i) => {
        const g = GOODS[id];
        const n = this.d.count(id);
        return `<div class="gd-row"><kbd>${i + 1}</kbd><img alt="" src="${goodIcon(g)}"><div><b>${g.name}</b><small>${g.note}${g.heal ? ` · 체력 +${g.heal}` : ''}</small></div><i>${n ? `가방에 ${n}개` : ''}</i><button data-buy="${id}" ${money < g.price ? 'class="poor"' : ''}>${won(g.price)}</button></div>`;
      })
      .join('');
  }
}

export interface BagDeps {
  bag: Bag;
  /** Weapons list (HTML) and the black-market items: name, count, use. */
  weapons(): string;
  extras(): { name: string; n: number; use(): string }[];
  /** Use / put on / hold a good: the line to show, and whether to close the bag (to watch it). */
  use(id: string): { line: string; close?: boolean };
  /** The wardrobe: put a piece (null: the model's own) into its slot; the line to show. */
  wear(id: string | null, slot: Slot): string;
  drop(id: string): string;
  /** Key names for the footer. */
  keys(): string;
}

export class BagPanel {
  open = false;
  onToggle: ((open: boolean) => void) | null = null;
  private el: HTMLElement;
  private sel: string | null = null;
  private msg = '';

  constructor(private d: BagDeps) {
    css();
    this.el = document.createElement('div');
    this.el.className = 'gd-panel';
    document.body.appendChild(this.el);
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.toggle(false);
    });
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const slot = t.closest('[data-slot]') as HTMLElement | null;
      if (slot?.dataset.slot) {
        this.sel = slot.dataset.slot;
        this.render();
        return;
      }
      const wr = t.closest('button[data-wear]') as HTMLButtonElement | null;
      if (wr) {
        const id = wr.dataset.wear!;
        this.say(this.d.wear(id === '-' ? null : id, wr.dataset.ws as Slot));
        return;
      }
      const act = t.closest('button[data-act]') as HTMLButtonElement | null;
      if (act) this.act(act.dataset.act!);
      const ex = t.closest('button[data-extra]') as HTMLButtonElement | null;
      if (ex) {
        const it = this.d.extras()[Number(ex.dataset.extra)];
        if (it) this.say(it.use());
      }
      if (t.closest('.gd-x')) this.toggle(false);
    });
    this.el.addEventListener('dblclick', (e) => {
      const slot = (e.target as HTMLElement).closest('[data-slot]') as HTMLElement | null;
      if (slot?.dataset.slot) {
        this.sel = slot.dataset.slot;
        this.act('use');
      }
    });
    d.bag.onChange = () => this.open && this.render();
  }

  toggle(on = !this.open) {
    if (on === this.open) return;
    this.open = on;
    this.el.classList.toggle('on', on);
    if (on) {
      this.msg = '';
      this.render();
    }
    this.onToggle?.(on);
  }

  private ids() {
    return [...this.d.bag.items.keys()];
  }

  /** Keys while open: 1-9 use that slot, E / Enter use the selected, X / Delete drop it, Esc close. */
  key(code: string) {
    if (!this.open) return false;
    if (code === 'Escape' || code === 'KeyM') this.toggle(false);
    else if (/^Digit[1-9]$/.test(code)) {
      const id = this.ids()[Number(code.slice(5)) - 1];
      if (id) {
        this.sel = id;
        this.act('use');
      }
    } else if (code === 'KeyE' || code === 'Enter') this.act('use');
    else if (code === 'KeyX' || code === 'Delete') this.act('drop');
    else if (code.startsWith('Arrow')) {
      const ids = this.ids();
      const i = Math.max(0, this.sel ? ids.indexOf(this.sel) : -1);
      const step = code === 'ArrowLeft' ? -1 : code === 'ArrowRight' ? 1 : code === 'ArrowUp' ? -6 : 6;
      this.sel = ids[Math.max(0, Math.min(ids.length - 1, i + step))] ?? null;
      this.render();
    }
    return true;
  }

  private say(line: string) {
    this.msg = line;
    this.render();
  }

  private act(what: string) {
    const id = this.sel;
    if (!id || !this.d.bag.count(id)) return;
    if (what === 'drop') return this.say(this.d.drop(id));
    const r = this.d.use(id);
    this.say(r.line);
    // Eating and drinking happen in the world: close the bag to watch.
    if (r.close) this.toggle(false);
  }

  private verb(g: Good) {
    const b = this.d.bag;
    if (g.kind === 'wear') return g.cloth && b.wearing(g.cloth) ? '벗기' : '입기';
    if (g.kind === 'hold') return b.hold === g.id ? '내려놓기' : '손에 들기';
    if (g.kind === 'food') return '먹기';
    if (g.kind === 'drink' || g.kind === 'med') return g.model === 'pills' || g.model === 'box' || g.model === 'pack' ? '쓰기' : '마시기';
    if (g.kind === 'lotto') return '긁기';
    return '쓰기';
  }

  /** One row per clothing slot: what is on, and every piece he has for it (the model's own first). */
  private wardrobe() {
    const b = this.d.bag;
    return SLOT_ORDER.map((slot) => {
      const base = BASE[slot];
      const opts: string[] = [];
      const cur = b.worn[slot];
      opts.push(`<button data-wear="-" data-ws="${slot}" class="${cur === null ? 'on' : ''}">${base ? CLOTHES[base].name : '없음'}</button>`);
      for (const id of b.items.keys()) {
        const c = CLOTHES[id];
        if (!c || c.slot !== slot) continue;
        opts.push(`<button data-wear="${id}" data-ws="${slot}" class="${cur === id ? 'on' : ''}" title="${c.note}"><i style="background:${c.col}"></i>${c.name}</button>`);
      }
      return `<div class="gd-wrow"><b>${SLOT_NAME[slot]}</b><div>${opts.join('')}</div></div>`;
    }).join('');
  }

  private render() {
    const b = this.d.bag;
    const ids = this.ids();
    if (this.sel && !b.count(this.sel)) this.sel = null;
    if (!this.sel) this.sel = ids[0] ?? null;
    const slots: string[] = [];
    for (let i = 0; i < BAG_SLOTS; i++) {
      const id = ids[i];
      if (!id) {
        slots.push('<div class="gd-slot empty"></div>');
        continue;
      }
      const g = GOODS[id];
      const on = (g.cloth && b.wearing(g.cloth)) || b.hold === id;
      slots.push(`<div class="gd-slot${id === this.sel ? ' sel' : ''}" data-slot="${id}" title="${g.name}">${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}<img alt="" src="${goodIcon(g)}"><span>×${b.count(id)}</span>${on ? `<em>${g.kind === 'hold' ? '손' : '착용'}</em>` : ''}</div>`);
    }
    const g = this.sel ? GOODS[this.sel] : null;
    const info = g
      ? `<div><b>${g.name} ×${b.count(g.id)}</b><small>${g.note}${g.heal ? ` · 체력 +${g.heal}` : ''}</small></div><button data-act="use">${this.verb(g)} (E)</button><button data-act="drop">버리기 (X)</button>`
      : '<div><small>가방이 비어 있습니다 · 역 상가에서 산 물건이 여기 들어옵니다</small></div>';
    const ex = this.d.extras();
    this.el.innerHTML = `
      <div class="gd-box" role="dialog" aria-label="소지품">
        <div class="gd-head"><b>소지품</b><span>${this.d.keys()}</span><em></em><button class="gd-x">닫기</button></div>
        <div class="gd-sec">무기</div><div class="gd-weap">${this.d.weapons()}</div>
        ${ex.length ? `<div class="gd-sec">특수 물건</div><div class="gd-weap">${ex.map((e, i) => `<button data-extra="${i}" ${e.n ? '' : 'disabled'}>${e.name} × ${e.n}</button>`).join(' ')}</div>` : ''}
        <div class="gd-sec">옷장 <small>누르면 입고, 입은 것을 다시 누르면 벗습니다</small></div>
        <div class="gd-ward">${this.wardrobe()}</div>
        <div class="gd-sec">가방 (${ids.length}/${BAG_SLOTS})</div>
        <div class="gd-grid">${slots.join('')}</div>
        <div class="gd-info">${info}</div>
        <div class="gd-msg">${this.msg}</div>
      </div>`;
  }
}
