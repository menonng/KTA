// What the player carries from the shops (play/goods.ts): counts per good in the order they were
// first picked up, what is worn in each clothing slot (play/clothes.ts: top, outer, bottom, shoes,
// hat; null = the model's own clothes) and what is held (flowers, an umbrella). Saved with the
// game (save.ts `bag`). Saves from before the wardrobe (2026-12-10) kept only `top` and `cap`;
// they are moved over (the quilted vest became an outer piece).
import { GOODS } from './goods';
import { CLOTHES, SLOTS, noneWorn, type Slot, type Worn } from './clothes';

export interface BagSave {
  items: [string, number][];
  worn?: Partial<Worn>;
  hold?: string | null;
  /** Before the wardrobe: the worn top and cap. */
  top?: string | null;
  cap?: string | null;
}

/** Slots in the bag (different goods), and how many of one good fit. */
export const BAG_SLOTS = 24;
export const STACK = 20;

export class Bag {
  readonly items = new Map<string, number>();
  worn: Worn = noneWorn();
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
      for (const s of SLOTS) if (this.worn[s] === id) this.worn[s] = null;
      if (this.hold === id) this.hold = null;
    } else this.items.set(id, n - 1);
    this.onChange?.();
    return true;
  }

  /** Can this piece of clothing be put on (the model's own always; others when in the bag)? */
  owns(id: string) {
    return !!CLOTHES[id]?.base || this.count(id) > 0;
  }

  /** Is it worn (the model's own piece counts as worn when its slot is empty)? */
  wearing(id: string) {
    const c = CLOTHES[id];
    if (!c) return false;
    return c.base ? !this.worn[c.slot] : this.worn[c.slot] === id;
  }

  /** Put a piece on (in its slot), or take it off again (back to the model's own). Null slot id: back to the model's own. */
  wear(id: string | null, slot?: Slot): boolean {
    if (id === null) {
      if (!slot) return false;
      this.worn[slot] = null;
    } else {
      const c = CLOTHES[id];
      if (!c || !this.owns(id)) return false;
      if (c.base) this.worn[c.slot] = null;
      else this.worn[c.slot] = this.worn[c.slot] === id ? null : id;
    }
    this.onChange?.();
    return true;
  }

  snapshot(): BagSave {
    return { items: [...this.items], worn: { ...this.worn }, hold: this.hold };
  }

  restore(s: BagSave | undefined) {
    this.items.clear();
    this.worn = noneWorn();
    this.hold = null;
    if (!s || !Array.isArray(s.items)) {
      this.onChange?.();
      return;
    }
    for (const [id, n] of s.items) if (GOODS[id] && n > 0 && this.items.size < BAG_SLOTS) this.items.set(id, Math.min(STACK, Math.floor(n)));
    const put = (id: string | null | undefined) => {
      const c = id ? CLOTHES[id] : null;
      if (c && !c.base && this.items.has(c.id)) this.worn[c.slot] = c.id;
    };
    if (s.worn) for (const sl of SLOTS) put(s.worn[sl]);
    else {
      // Old save: a top (the vest is an outer piece now) and a cap.
      put(s.top);
      put(s.cap);
    }
    this.hold = s.hold && this.items.has(s.hold) ? s.hold : null;
    this.onChange?.();
  }
}
