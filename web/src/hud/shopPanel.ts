// The black-market counter: what the dealer has under the counter, prices in cash, ammunition
// for the guns you carry. Opened with E at the hatch; the game keeps running behind it (the
// dealer waits), Esc or the button closes it.
import { WEAPONS, BM_PRICES, AMMO_BOX, type WeaponId } from '../play/arsenal';

type Buy = 'pistol' | 'smg' | 'shotgun' | 'rifle' | 'c4' | 'grenade' | 'molotov' | 'vest' | `ammo:${WeaponId}`;

const GOODS: { id: Buy; name: string; note: string }[] = [
  { id: 'pistol', name: '9mm 권총', note: '15발 탄창 · 가볍고 빠름' },
  { id: 'shotgun', name: '펌프 산탄총', note: '6발 · 가까이서 한 방' },
  { id: 'smg', name: '기관단총', note: '30발 · 누르고 있으면 연사' },
  { id: 'rifle', name: '돌격소총', note: '30발 · 멀리까지 정확' },
  { id: 'c4', name: 'C4 폭약', note: '좌클릭 설치 · X 기폭 · 차도 날아감' },
  { id: 'grenade', name: '수류탄 2개', note: '우클릭으로 궤적 보기 · 좌클릭 투척 · 3초 뒤 폭발' },
  { id: 'molotov', name: '화염병 3개', note: '깨지면 바닥에 불이 번짐 · 사람과 차에 옮겨붙음' },
  { id: 'vest', name: '방탄복', note: '방어 100 · 총알 피해 대부분 흡수' },
];

const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`;

export interface ShopDeps {
  money: () => number;
  owned: () => WeaponId[];
  rounds: (w: WeaponId) => number;
  armor: () => number;
  /** Returns the result line, or null when the money is short. */
  buy: (b: Buy) => string | null;
  /** Price factor now (1.5 for the one visit after the dealer had to shoot). */
  markup?: () => number;
  /** The dealer will not sell (null: he will), and what he says. */
  refuse?: () => string | null;
  onResult: (ok: boolean, line: string) => void;
  /** Goods besides the guns (the BASE canopy: play/freedom.ts), and buying one (null: money short). */
  extra?: () => { id: string; name: string; note: string; price: number; have: string }[];
  buyExtra?: (id: string) => string | null;
}

export class ShopPanel {
  open = false;
  onToggle: ((open: boolean) => void) | null = null;
  private el: HTMLElement;
  private body: HTMLElement;
  private cash: HTMLElement;
  private msg: HTMLElement;

  constructor(private d: ShopDeps) {
    this.el = document.createElement('div');
    this.el.className = 'bm-shop';
    this.el.innerHTML = `
      <div class="bm-box" role="dialog" aria-label="지하 상점">
        <div class="bm-head"><b>지하 창고</b><span>현금만 받음 · 영수증 없음</span><em></em><button class="bm-x">나가기 (Esc)</button></div>
        <div class="bm-list"></div>
        <div class="bm-msg"></div>
      </div>`;
    document.body.appendChild(this.el);
    this.body = this.el.querySelector('.bm-list')!;
    this.cash = this.el.querySelector('.bm-head em')!;
    this.msg = this.el.querySelector('.bm-msg')!;
    this.el.querySelector('.bm-x')!.addEventListener('click', () => this.toggle(false));
    this.el.addEventListener('pointerdown', (e) => {
      if (e.target === this.el) this.toggle(false);
    });
    this.body.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button[data-buy]') as HTMLButtonElement | null;
      if (!b) return;
      const no = this.d.refuse?.() ?? null;
      if (no) {
        this.msg.textContent = no;
        this.msg.className = 'bm-msg no';
        return;
      }
      const ex = b.dataset.buy!.startsWith('x:') ? b.dataset.buy!.slice(2) : null;
      const line = ex ? (this.d.buyExtra?.(ex) ?? null) : this.d.buy(b.dataset.buy as Buy);
      this.msg.textContent = line ?? '돈이 모자랍니다';
      this.msg.className = `bm-msg ${line ? 'ok' : 'no'}`;
      this.d.onResult(!!line, line ?? '');
      this.render();
    });
  }

  toggle(on = !this.open) {
    if (on === this.open) return;
    this.open = on;
    this.el.classList.toggle('on', on);
    if (on) {
      this.msg.textContent = '';
      this.render();
    }
    this.onToggle?.(on);
  }

  private render() {
    const owned = this.d.owned();
    const k = this.d.markup?.() ?? 1;
    this.cash.textContent = `가진 돈 ${won(this.d.money())}${k > 1 ? ` · 오늘은 ${Math.round((k - 1) * 100)}% 더 받음` : ''}`;
    const money = this.d.money();
    const rows = GOODS.map((g) => {
      const price = Math.round(BM_PRICES[g.id as 'c4'] * k);
      const have =
        g.id === 'vest' ? (this.d.armor() >= 100 ? '착용 중' : '') : g.id === 'c4' || g.id === 'grenade' || g.id === 'molotov' ? (this.d.rounds(g.id) ? `${this.d.rounds(g.id)}개 있음` : '') : owned.includes(g.id as WeaponId) ? '가지고 있음' : '';
      return `<div class="bm-row"><div><b>${g.name}</b><small>${g.note}</small></div><i>${have}</i><button data-buy="${g.id}" ${money < price ? 'class="poor"' : ''}>${won(price)}</button></div>`;
    });
    const ammo = (Object.keys(AMMO_BOX) as WeaponId[])
      .filter((w) => owned.includes(w))
      .map((w) => {
        const price = Math.round(BM_PRICES.ammo[w]! * k);
        return `<div class="bm-row ammo"><div><b>${WEAPONS[w].name} 탄약</b><small>${AMMO_BOX[w]}발 한 상자 · 지금 ${this.d.rounds(w)}발</small></div><i></i><button data-buy="ammo:${w}" ${money < price ? 'class="poor"' : ''}>${won(price)}</button></div>`;
      });
    const gear = (this.d.extra?.() ?? []).map(
      (g) => `<div class="bm-row"><div><b>${g.name}</b><small>${g.note}</small></div><i>${g.have}</i><button data-buy="x:${g.id}" ${money < g.price ? 'class="poor"' : ''}>${won(g.price)}</button></div>`,
    );
    this.body.innerHTML = `<h4>무기</h4>${rows.join('')}${ammo.length ? `<h4>탄약</h4>${ammo.join('')}` : ''}${gear.length ? `<h4>장비</h4>${gear.join('')}` : ''}`;
  }
}
