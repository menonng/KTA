// What the player carries from the shops (play/goods.ts): counts per good in the order they were
// first picked up, and what is worn (a top, a cap) or held (flowers, an umbrella). Saved with the
// game (save.ts `bag`).
import { GOODS } from './goods';

export interface BagSave {
  items: [string, number][];
  top?: string | null;
  cap?: string | null;
  hold?: string | null;
}

/** Slots in the bag (different goods), and how many of one good fit. */
export const BAG_SLOTS = 24;
export const STACK = 20;

export class Bag {
  readonly items = new Map<string, number>();
  top: string | null = null;
  cap: string | null = null;
  hold: string | null = null;
  /** Called after any change (the panel redraws, the look updates). */
  onChange: (() => void) | null = null;

  count(id: string) {
    return this.items.get(id) ?? 0;
  }

  /** Room for one more of `id`? */
  fits(id: string) {
    const n = this.items.get(id);
    return n === undefined ? this.items.size < BAG_SLOTS : n < STACK;
  }

  add(id: string, n = 1) {
    if (!GOODS[id] || !this.fits(id)) return false;
    this.items.set(id, Math.min(STACK, this.count(id) + n));
    this.onChange?.();
    return true;
  }

  /** Take one out (used, dropped). Worn / held goods are taken off first. */
  take(id: string) {
    const n = this.count(id);
    if (n <= 0) return false;
    if (n === 1) {
      this.items.delete(id);
      if (this.top === id) this.top = null;
      if (this.cap === id) this.cap = null;
      if (this.hold === id) this.hold = null;
    } else this.items.set(id, n - 1);
    this.onChange?.();
    return true;
  }

  snapshot(): BagSave {
    return { items: [...this.items], top: this.top, cap: this.cap, hold: this.hold };
  }

  restore(s: BagSave | undefined) {
    this.items.clear();
    if (!s || !Array.isArray(s.items)) return;
    for (const [id, n] of s.items) if (GOODS[id] && n > 0 && this.items.size < BAG_SLOTS) this.items.set(id, Math.min(STACK, Math.floor(n)));
    const ok = (id: string | null | undefined) => (id && this.items.has(id) ? id : null);
    this.top = ok(s.top);
    this.cap = ok(s.cap);
    this.hold = ok(s.hold);
    this.onChange?.();
  }
}
