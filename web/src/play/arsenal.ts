// What the protagonist carries: weapons (fists always; the rest only from the street — Korea has
// no legal civilian guns, so a revolver comes from a shady 가지마켓 seller or a downed officer) and
// items (body armour, a burner phone, fake plates, a mystery box).

export type WeaponId = 'fist' | 'stungun' | 'gasgun' | 'revolver';
export type ItemId = 'burner' | 'plates';
/** What a shady listing hands over. */
export type Goods = WeaponId | ItemId | 'ammo' | 'vest' | 'box';

export interface WeaponSpec {
  name: string;
  /** Metres. */
  range: number;
  /** Seconds between uses. */
  cd: number;
  ranged: boolean;
  /** Damage to an officer's 100 health (0: stuns instead). */
  dmg: number;
  /** Seconds a hit target stays down (stun weapons). */
  stun: number;
  /** Rounds per load (0: no ammunition). */
  mag: number;
  reload: number;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  fist: { name: '주먹', range: 1.4, cd: 0.6, ranged: false, dmg: 14, stun: 0, mag: 0, reload: 0 },
  stungun: { name: '전기충격기', range: 1.6, cd: 1.2, ranged: false, dmg: 0, stun: 5, mag: 0, reload: 0 },
  gasgun: { name: '가스총', range: 6, cd: 1.0, ranged: true, dmg: 0, stun: 4, mag: 6, reload: 2.2 },
  revolver: { name: '38구경 리볼버', range: 40, cd: 0.45, ranged: true, dmg: 55, stun: 0, mag: 5, reload: 2.4 },
};

export const ITEM_NAMES: Record<ItemId, string> = { burner: '대포폰', plates: '위조 번호판' };

export class Arsenal {
  owned: WeaponId[] = ['fist'];
  cur: WeaponId = 'fist';
  /** Rounds loaded / in reserve per weapon. */
  loaded: Partial<Record<WeaponId, number>> = {};
  reserve: Partial<Record<WeaponId, number>> = {};
  items: Partial<Record<ItemId, number>> = {};
  /** Reloading: seconds left. */
  reloadT = 0;

  get spec() {
    return WEAPONS[this.cur];
  }

  give(w: WeaponId, rounds = 0) {
    if (!this.owned.includes(w)) {
      this.owned.push(w);
      this.loaded[w] = Math.min(WEAPONS[w].mag, rounds);
      rounds -= this.loaded[w]!;
    }
    this.reserve[w] = (this.reserve[w] ?? 0) + Math.max(0, rounds);
    this.cur = w;
  }

  /** Mouse wheel / Tab: the next weapon carried. */
  cycle(dir = 1) {
    const i = this.owned.indexOf(this.cur);
    this.cur = this.owned[(i + dir + this.owned.length) % this.owned.length];
    this.reloadT = 0;
  }

  /** One round out of the loaded cylinder; false when empty. */
  fire(): boolean {
    const s = this.spec;
    if (!s.mag) return true;
    if (this.reloadT > 0) return false;
    const n = this.loaded[this.cur] ?? 0;
    if (n <= 0) return false;
    this.loaded[this.cur] = n - 1;
    return true;
  }

  canReload() {
    const s = this.spec;
    return s.mag > 0 && this.reloadT <= 0 && (this.loaded[this.cur] ?? 0) < s.mag && (this.reserve[this.cur] ?? 0) > 0;
  }

  reload() {
    if (!this.canReload()) return false;
    this.reloadT = this.spec.reload;
    return true;
  }

  update(dt: number) {
    if (this.reloadT <= 0) return;
    this.reloadT -= dt;
    if (this.reloadT <= 0) {
      const w = this.cur, s = WEAPONS[w];
      const take = Math.min(s.mag - (this.loaded[w] ?? 0), this.reserve[w] ?? 0);
      this.loaded[w] = (this.loaded[w] ?? 0) + take;
      this.reserve[w] = (this.reserve[w] ?? 0) - take;
    }
  }

  /** HUD line: weapon and rounds. */
  label() {
    const s = this.spec;
    if (!s.mag) return s.name;
    return `${s.name} ${this.loaded[this.cur] ?? 0} / ${this.reserve[this.cur] ?? 0}${this.reloadT > 0 ? ' · 장전 중' : ''}`;
  }
}
