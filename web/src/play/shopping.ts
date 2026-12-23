// The station shops as the player meets them: the clerks (play/clerks.ts), the counter's goods
// panel, the bag (play/bag.ts, its panel on M), using what was bought (play/use.ts) and wearing
// it (render/outfit.ts, loaded with the first thing worn). main.ts makes one and forwards keys,
// the frame and the save to it.
import type * as THREE from 'three';
import type { People } from '../render/humans';
import type { ShopPoint } from '../render/stationshops';
import type { ShopClerk } from '../render/stationshops';
import type { Outfit } from '../render/outfit';
import { Clerks, type ShopInfo, type ClerkDeps } from './clerks';
import { Bag, type BagSave } from './bag';
import { Use, type UseCtx } from './use';
import { GOODS, goodsFor, won, eul, type Good } from './goods';
import { CLOTHES, SLOT_NAME, dressed, type Slot } from './clothes';
import { StorePanel, BagPanel } from '../hud/goodsPanel';

export interface ShoppingDeps {
  people: People;
  scene: THREE.Scene;
  hudEl: HTMLElement;
  victims: ClerkDeps['victims'];
  report(stars: number, why: string): void;
  clock: ClerkDeps['clock'];
  voice: ClerkDeps['voice'];
  money(): number;
  pay(n: number): void;
  heal(n: number): void;
  toast(text: string, ms?: number): void;
  sound(name: string, vol?: number): void;
  /** The weapons list (HTML) and the black-market items for the bag panel. */
  weapons(): string;
  extras(): { name: string; n: number; use(): string }[];
  keys(): string;
  /** A panel opened or closed (main stops the controls and frees the mouse). */
  onPanel(open: boolean): void;
}

type ShopSet = { points: ShopPoint[]; clerks: ShopClerk[]; list: ShopInfo[] };

const TRADE_SUB: Record<string, string> = {
  food: '분식', bakery: '빵집', cafe: '카페', cvs: '편의점', pharmacy: '약국', fashion: '옷가게', beauty: '화장품',
  flower: '꽃집', vending: '자판기', mealkit: '무인 밀키트', misc: '잡화',
};

export class Shopping {
  readonly clerks: Clerks;
  readonly bag = new Bag();
  readonly use: Use;
  readonly store: StorePanel;
  readonly panel: BagPanel;
  private outfit: Outfit | null = null;
  private outfitP: Promise<void> | null = null;
  private at: { p: ShopPoint; s: ShopInfo } | null = null;
  private set: ShopSet | null = null;
  /** A counter outside the stations (play/stores.ts) whose panel is open: its own clerk serves. */
  private ext: { name: string; thank?: () => void; ok?: () => string; served?: (id: string) => string | null } | null = null;

  constructor(private d: ShoppingDeps) {
    this.clerks = new Clerks({ people: d.people, scene: d.scene, hudEl: d.hudEl, victims: d.victims, report: d.report, clock: d.clock, voice: d.voice });
    this.use = new Use({
      people: d.people,
      scene: d.scene,
      bag: this.bag,
      heal: d.heal,
      addMoney: (n) => d.pay(-n),
      toast: d.toast,
      wear: (g) => this.wear(g),
      sound: (k) => {
        // No eating sounds in the library: a soft rustle for a bite or a sip, the wrapper's tear
        // as velcro, a light drop for the rubbish.
        if (k === 'bite' || k === 'sip') d.sound('cloth', 0.12);
        else if (k === 'open') d.sound('velcro', 0.22);
        else if (k === 'toss') d.sound('land2', 0.18);
      },
    });
    this.store = new StorePanel({ money: d.money, count: (id) => this.bag.count(id), buy: (id) => this.buy(id) });
    this.panel = new BagPanel({
      bag: this.bag,
      weapons: d.weapons,
      extras: d.extras,
      use: (id) => this.use.start(id),
      wear: (id, slot) => this.dress(id, slot),
      drop: (id) => {
        const g = GOODS[id];
        this.bag.take(id);
        return `${eul(g.name)} 버렸습니다`;
      },
      keys: d.keys,
    });
    const redraw = this.bag.onChange;
    this.bag.onChange = () => {
      redraw?.();
      this.look();
    };
    this.store.onToggle = (open) => {
      if (!open) this.ext = null;
      d.onPanel(open || this.panel.open);
    };
    this.panel.onToggle = (open) => d.onPanel(open || this.store.open);
  }

  get open() {
    return this.store.open || this.panel.open;
  }

  /** The bag on M (instead of the old list). */
  toggleBag(on?: boolean) {
    this.store.toggle(false);
    this.panel.toggle(on);
  }

  /** Keys while a panel is open (true: taken). */
  key(code: string) {
    return this.store.key(code) || this.panel.key(code);
  }

  /** E at a counter: the goods panel, if someone serves (or a machine). False when not at one. */
  counter(): boolean {
    const at = this.at;
    if (!at) return false;
    const r = this.clerks.serve(at.p.shop);
    if (!r.ok) {
      this.d.toast(`${at.s.name} · ${r.why}`, 2200);
      return true;
    }
    const goods = goodsFor(at.s.trade, at.s.name);
    const c = this.clerks.clerkOf(at.p.shop);
    this.store.show({ name: at.s.name, sub: `${TRADE_SUB[at.s.trade] ?? ''}${r.staffed ? '' : ' · 무인'}`, staffed: r.staffed, goods }, r.staffed && c ? '어서 오세요. 천천히 고르세요.' : '화면을 눌러 고르세요.');
    return true;
  }

  /**
   * The goods panel of a counter outside the stations (play/stores.ts): `ok` says why it cannot
   * sell now (empty: it can), `thank` is its clerk's thanks.
   */
  openAt(name: string, trade: string, sub: string, thank?: () => void, ok?: () => string, opt?: { goods?: string[]; served?: (id: string) => string | null; hello?: string }) {
    this.ext = null;
    this.store.show({ name, sub, staffed: true, goods: opt?.goods ?? goodsFor(trade, name) }, opt?.hello ?? '어서 오세요. 천천히 고르세요.');
    this.ext = { name, thank, ok, served: opt?.served };
  }

  /** Close the panel opened by openAt (the player walked off). */
  closeAt() {
    if (this.ext) this.store.toggle(false);
    this.ext = null;
  }

  private buy(id: string): { ok: boolean; line: string } {
    const g = GOODS[id];
    const ext = this.ext;
    if (g && ext) {
      const no = ext.ok?.() ?? '';
      if (no) return { ok: false, line: no };
      if (this.d.money() < g.price) return { ok: false, line: `잔액이 부족합니다 · ${g.name} ${won(g.price)}` };
      // eaten or used there and then (a street shop's meal, a haircut): not into the bag
      if (ext.served) {
        const line = ext.served(id);
        if (line !== null) {
          this.d.pay(g.price);
          if (g.heal) this.d.heal(g.heal);
          if (g.price) this.d.sound('cash', 0.6);
          ext.thank?.();
          return { ok: true, line };
        }
      }
      if (!this.bag.fits(id)) return { ok: false, line: '가방이 가득 찼습니다 · M에서 정리하세요' };
      this.d.pay(g.price);
      this.bag.add(id);
      this.d.sound('cash', 0.6);
      ext.thank?.();
      return { ok: true, line: `${g.name} ${won(g.price)} · 가방에 넣었습니다 (M)` };
    }
    const at = this.at;
    if (!g || !at) return { ok: false, line: '' };
    const r = this.clerks.serve(at.p.shop);
    if (!r.ok) return { ok: false, line: r.why };
    if (this.d.money() < g.price) return { ok: false, line: `잔액이 부족합니다 · ${g.name} ${won(g.price)}` };
    if (!this.bag.fits(id)) return { ok: false, line: '가방이 가득 찼습니다 · M에서 정리하세요' };
    this.d.pay(g.price);
    this.bag.add(id);
    this.d.sound('cash', 0.6);
    if (r.staffed) this.clerks.thank(at.p.shop);
    return { ok: true, line: `${g.name} ${won(g.price)} · 가방에 넣었습니다 (M)` };
  }

  /** Put on / take off. */
  private wear(g: Good): string {
    if (!g.cloth || !this.bag.wear(g.cloth)) return '';
    return this.bag.wearing(g.cloth) ? `${eul(g.name)} 입었습니다` : `${eul(g.name)} 벗었습니다`;
  }

  /** The wardrobe in the bag panel: a piece (or null: the model's own) into a slot. */
  private dress(id: string | null, slot: Slot): string {
    if (!this.bag.wear(id, slot)) return '';
    const c = id ? CLOTHES[id] : null;
    if (!c) return `${SLOT_NAME[slot]}: 원래 차림으로 돌아왔습니다`;
    return this.bag.wearing(c.id) ? `${eul(c.name)} 입었습니다` : `${eul(c.name)} 벗었습니다`;
  }

  /** The look follows the bag (the outfit module loads the first time something is worn). */
  private look() {
    const worn = this.bag.worn;
    if (!this.outfit) {
      if (dressed(worn))
        this.outfitP ??= import('../render/outfit').then((m) => {
          this.outfit = new m.Outfit(this.d.people, this.d.scene);
          this.look();
        });
      return;
    }
    this.outfit.set(worn);
  }

  /**
   * Each frame before the people: the station's shops, the clerks, the counter the player stands
   * at (a hint), and the good in his hands. Returns the counter (for main's E).
   */
  update(dt: number, set: ShopSet, px: number, py: number, pz: number, ctx: UseCtx) {
    if (set !== this.set) {
      this.set = set;
      this.clerks.sync(set);
    }
    this.clerks.update(dt, px, py, pz);
    let at: { p: ShopPoint; s: ShopInfo } | null = null;
    if (ctx.free) {
      // (under the street or in an elevated station: the counter's own height decides)
      at = this.clerks.pointNear(px, pz, 1.8);
      if (at && Math.abs(at.s.y - py) > 1.6) at = null;
    }
    if (at && at.p !== this.at?.p) {
      const r = this.clerks.serve(at.p.shop);
      this.d.toast(r.ok ? `${at.s.name} · E: 물건 보기` : `${at.s.name} · ${r.why}`, 2400);
    }
    if (!at && this.store.open && !this.ext) this.store.toggle(false);
    this.at = at;
    this.use.update(dt, ctx);
    return at;
  }

  /** Each frame after the people are drawn: the held good, the cap, the clerks' bubbles. */
  draw(dt: number, camera: THREE.Camera, w: number, h: number) {
    this.use.draw(dt);
    this.outfit?.update();
    this.clerks.draw(camera, w, h);
  }

  snapshot(): BagSave {
    return this.bag.snapshot();
  }

  restore(s: BagSave | undefined) {
    this.bag.restore(s);
  }
}
