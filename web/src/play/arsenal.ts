// What the protagonist carries: weapons (fists always; the rest only from the street — Korea has
// no legal civilian guns, so a revolver comes from a shady 가지마켓 seller or a downed officer, and
// the heavier guns and C4 from the underground black markets) and items (body armour, a burner
// phone, fake plates, a mystery box).

export type WeaponId = 'fist' | 'stungun' | 'gasgun' | 'revolver' | 'pistol' | 'smg' | 'shotgun' | 'rifle' | 'c4' | MeleeId | ThrownId;
/** Things swung (play/acts.ts adds what they do to cars and street furniture). */
export type MeleeId = 'bat' | 'pipe' | 'umbrella';
/** Things thrown (play/throw.ts): carried by count, like C4 bricks. */
export type ThrownId = 'grenade' | 'molotov' | 'bottle' | 'brick';
export const MELEE: readonly MeleeId[] = ['bat', 'pipe', 'umbrella'];
export const THROWN: readonly ThrownId[] = ['grenade', 'molotov', 'bottle', 'brick'];
export const isThrown = (w: WeaponId): w is ThrownId => (THROWN as readonly string[]).includes(w);
export const isMelee = (w: WeaponId): w is MeleeId => (MELEE as readonly string[]).includes(w);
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
  /** Fires while the button is held. */
  auto?: boolean;
  /** Pellets per shot (shotgun) and the cone they spread over (radians, also hip-fire scatter). */
  pellets?: number;
  spread?: number;
  /** Sound / muzzle class: 0 handgun, 1 submachine gun, 2 shotgun, 3 rifle. */
  snd?: number;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  fist: { name: '주먹', range: 1.4, cd: 0.6, ranged: false, dmg: 20, stun: 0, mag: 0, reload: 0 },
  stungun: { name: '전기충격기', range: 1.6, cd: 1.2, ranged: false, dmg: 0, stun: 5, mag: 0, reload: 0 },
  gasgun: { name: '가스총', range: 6, cd: 1.0, ranged: true, dmg: 0, stun: 4, mag: 6, reload: 2.2 },
  revolver: { name: '38구경 리볼버', range: 40, cd: 0.45, ranged: true, dmg: 70, stun: 0, mag: 5, reload: 2.4, snd: 0 },
  pistol: { name: '9mm 권총', range: 50, cd: 0.26, ranged: true, dmg: 52, stun: 0, mag: 15, reload: 1.6, spread: 0.012, snd: 0 },
  smg: { name: '기관단총', range: 40, cd: 0.075, ranged: true, dmg: 30, stun: 0, mag: 30, reload: 2.0, auto: true, spread: 0.035, snd: 1 },
  shotgun: { name: '펌프 산탄총', range: 20, cd: 0.95, ranged: true, dmg: 26, stun: 0, mag: 6, reload: 3.0, pellets: 8, spread: 0.075, snd: 2 },
  rifle: { name: '돌격소총', range: 120, cd: 0.11, ranged: true, dmg: 60, stun: 0, mag: 30, reload: 2.4, auto: true, spread: 0.012, snd: 3 },
  // Placed, not fired: left click sets a charge at your feet, the detonate key sets them all off.
  c4: { name: 'C4 폭약', range: 0, cd: 0.8, ranged: false, dmg: 0, stun: 0, mag: 0, reload: 0 },
  // Swung: longer reach than a fist, a harder blow (a bat about twice a punch; play/acts.ts).
  bat: { name: '야구방망이', range: 1.9, cd: 0.75, ranged: false, dmg: 42, stun: 0, mag: 0, reload: 0 },
  pipe: { name: '쇠파이프', range: 1.8, cd: 0.85, ranged: false, dmg: 48, stun: 0, mag: 0, reload: 0 },
  umbrella: { name: '비닐우산', range: 1.7, cd: 0.55, ranged: false, dmg: 9, stun: 0, mag: 0, reload: 0 },
  // Thrown (play/throw.ts): left click throws one along the camera's aim, a mark shows the arc while aiming.
  grenade: { name: '수류탄', range: 30, cd: 0.9, ranged: false, dmg: 0, stun: 0, mag: 0, reload: 0 },
  molotov: { name: '화염병', range: 25, cd: 0.9, ranged: false, dmg: 0, stun: 0, mag: 0, reload: 0 },
  bottle: { name: '빈 병', range: 25, cd: 0.6, ranged: false, dmg: 14, stun: 0, mag: 0, reload: 0 },
  brick: { name: '돌멩이', range: 25, cd: 0.6, ranged: false, dmg: 22, stun: 0, mag: 0, reload: 0 },
};

/** Black-market price list (won). Rounds come in boxes; C4 by the brick. */
export const BM_PRICES = {
  pistol: 450000,
  smg: 1200000,
  shotgun: 900000,
  rifle: 2500000,
  c4: 300000,
  grenade: 400000,
  molotov: 60000,
  vest: 250000,
  ammo: { revolver: 30000, pistol: 40000, smg: 60000, shotgun: 50000, rifle: 80000 } as Partial<Record<WeaponId, number>>,
} as const;
/** Rounds in one box of ammunition. */
export const AMMO_BOX: Partial<Record<WeaponId, number>> = { revolver: 12, pistol: 30, smg: 60, shotgun: 16, rifle: 60 };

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

  /** C4 bricks carried (kept in reserve). */
  get c4() {
    return this.reserve.c4 ?? 0;
  }

  /** HUD line: weapon and rounds. */
  label(placed = 0) {
    const s = this.spec;
    if (this.cur === 'c4') return `${s.name} ${this.c4}개${placed ? ` · 설치 ${placed}` : ''}`;
    if (isThrown(this.cur)) return `${s.name} ${this.reserve[this.cur] ?? 0}개`;
    if (!s.mag) return s.name;
    return `${s.name} ${this.loaded[this.cur] ?? 0} / ${this.reserve[this.cur] ?? 0}${this.reloadT > 0 ? ' · 장전 중' : ''}`;
  }
}
