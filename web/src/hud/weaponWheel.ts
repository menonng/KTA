// The weapon wheel (hold Tab, as in GTA V): eight slots round a ring, one per weapon class; the
// mouse picks a direction, letting go selects. The game runs in slow motion while it is open.
// Number keys pick the same classes directly: 1 unarmed, 2 melee, 3 shotgun, 4 heavy,
// 5 explosives, 6 handguns, 7 submachine guns, 8 rifles.
import { WEAPONS, isThrown, type Arsenal, type WeaponId } from '../play/arsenal';

/** Slots clockwise from the top; a class may hold several weapons (the key cycles them). */
export const WHEEL: { key: number; name: string; ids: WeaponId[] }[] = [
  { key: 6, name: '권총', ids: ['pistol', 'revolver', 'gasgun'] },
  { key: 7, name: '기관단총', ids: ['smg'] },
  { key: 8, name: '소총', ids: ['rifle'] },
  { key: 4, name: '중화기', ids: [] },
  { key: 1, name: '맨손', ids: ['fist'] },
  { key: 2, name: '근접', ids: ['bat', 'pipe', 'umbrella', 'stungun'] },
  { key: 3, name: '산탄총', ids: ['shotgun'] },
  { key: 5, name: '던지기·폭발물', ids: ['grenade', 'molotov', 'bottle', 'brick', 'c4'] },
];

/** The weapon a class key selects: the next owned one in the class after the current. */
export function pickClass(a: Arsenal, key: number): WeaponId | null {
  const slot = WHEEL.find((s) => s.key === key);
  if (!slot) return null;
  const have = slot.ids.filter((w) => a.owned.includes(w) && (w !== 'c4' || a.c4 > 0) && (!isThrown(w) || (a.reserve[w] ?? 0) > 0));
  if (!have.length) return null;
  const i = have.indexOf(a.cur);
  return have[(i + 1) % have.length];
}

export class WeaponWheel {
  open = false;
  private el: HTMLElement;
  private slots: HTMLElement[] = [];
  private mid: HTMLElement;
  private vx = 0;
  private vy = 0;
  private sel = -1;
  private picks: (WeaponId | null)[] = [];

  constructor(parent: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'wwheel';
    const ring = document.createElement('div');
    ring.className = 'ww-ring';
    WHEEL.forEach((_, i) => {
      const s = document.createElement('div');
      s.className = 'ww-slot';
      const a = (i / WHEEL.length) * Math.PI * 2;
      s.style.left = `${50 + Math.sin(a) * 38}%`;
      s.style.top = `${50 - Math.cos(a) * 38}%`;
      ring.appendChild(s);
      this.slots.push(s);
    });
    this.mid = document.createElement('div');
    this.mid.className = 'ww-mid';
    ring.appendChild(this.mid);
    this.el.appendChild(ring);
    parent.appendChild(this.el);
  }

  show(a: Arsenal) {
    this.open = true;
    this.vx = this.vy = 0;
    this.sel = -1;
    this.picks = WHEEL.map((s) => {
      const have = s.ids.filter((w) => a.owned.includes(w) && (w !== 'c4' || a.c4 > 0) && (!isThrown(w) || (a.reserve[w] ?? 0) > 0));
      // The class shows the weapon in hand if it is one of its own, else its first.
      return have.includes(a.cur) ? a.cur : (have[0] ?? null);
    });
    WHEEL.forEach((s, i) => {
      const w = this.picks[i];
      const rounds = !w ? '' : w === 'c4' ? `${a.c4}개` : isThrown(w) ? `${a.reserve[w] ?? 0}개` : WEAPONS[w].mag ? `${a.loaded[w] ?? 0} / ${a.reserve[w] ?? 0}` : '';
      this.slots[i].innerHTML = `<kbd>${s.key}</kbd><b>${w ? WEAPONS[w].name : s.name}</b><small>${w ? rounds : '없음'}</small>`;
      this.slots[i].classList.toggle('empty', !w);
      this.slots[i].classList.toggle('cur', w === a.cur);
      this.slots[i].classList.remove('sel');
    });
    this.mid.textContent = WEAPONS[a.cur].name;
    this.el.classList.add('on');
  }

  /** Mouse movement while open (pixels): the direction pointed at picks the slot. */
  move(dx: number, dy: number) {
    this.vx = Math.max(-140, Math.min(140, this.vx + dx));
    this.vy = Math.max(-140, Math.min(140, this.vy + dy));
    const r = Math.hypot(this.vx, this.vy);
    let sel = -1;
    if (r > 36) {
      const a = (Math.atan2(this.vx, -this.vy) + Math.PI * 2) % (Math.PI * 2);
      sel = Math.round(a / ((Math.PI * 2) / WHEEL.length)) % WHEEL.length;
      if (!this.picks[sel]) sel = -1;
    }
    if (sel !== this.sel) {
      this.slots[this.sel]?.classList.remove('sel');
      this.slots[sel]?.classList.add('sel');
      this.sel = sel;
      const w = sel >= 0 ? this.picks[sel] : null;
      if (w) this.mid.textContent = WEAPONS[w].name;
    }
  }

  /** Close; returns the weapon chosen (null: keep the one in hand). */
  hide(): WeaponId | null {
    this.open = false;
    this.el.classList.remove('on');
    return this.sel >= 0 ? this.picks[this.sel] : null;
  }
}
