// Progress kept in the browser that plays (localStorage, like the settings): where the player
// was, the clock, money, health, weapons and items, the black-market doors found, market deals
// and delivery runs. Nothing leaves the device; "새로 시작" in the pause screen wipes it.
import type { ItemId, WeaponId } from './play/arsenal';
import type { BagSave } from './play/bag';
import type { CardSave } from './play/tcard';
import type { JobRecords } from './play/jobrecords';
import type { ClimateSave } from './sim/climate';

const KEY = 'kta.save.v1';

export interface SaveData {
  v: 1;
  /** Wall-clock time of the save (ms). */
  at: number;
  /** Map the position belongs to. */
  map: string;
  x: number;
  /** The deck or ramp he stood on (absent: the street, and in older saves). */
  y?: number;
  z: number;
  yaw: number;
  hours: number;
  day: number;
  /** The coarse state at the save (older code; the calendar and weather proper are in `climate`). */
  weather: string;
  /** The calendar, the weather's seed and what the ground held (sim/climate.ts); absent in older saves. */
  climate?: ClimateSave;
  money: number;
  hp: number;
  armor: number;
  arsenal: {
    owned: WeaponId[];
    cur: WeaponId;
    loaded: Partial<Record<WeaponId, number>>;
    reserve: Partial<Record<WeaponId, number>>;
    items: Partial<Record<ItemId, number>>;
  };
  /** 동 names of the black-market doors on the map. */
  doors: string[];
  market: { trades: number; temp: number; sold: number[] };
  runs: { done: number; earned: number };
  /** Goods bought in the station shops (play/bag.ts); absent in older saves. */
  bag?: BagSave;
  /**
   * Black markets (absent in older saves): how many times each 동's market moved after a raid,
   * and the 동s whose dealer charges half again on the next visit (once) after shooting the player.
   */
  bm?: { moves: Record<string, number>; markup: string[] };
  /** The transit card (play/tcard.ts): balance and the journey under way; absent in older saves. */
  card?: CardSave;
  /** Records of the side jobs (play/jobrecords.ts); absent in older saves. */
  jobs?: JobRecords;
}

export function loadSave(): SaveData | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as SaveData;
    if (d?.v !== 1 || !Number.isFinite(d.x) || !Number.isFinite(d.z) || !Number.isFinite(d.money)) return null;
    return d;
  } catch {
    return null;
  }
}

let off = false;

export function writeSave(d: SaveData): boolean {
  if (off) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    // Private window or storage full: the game goes on unsaved.
    return false;
  }
}

/** Wipe the save and stop writing (the page is about to reload into a new game). */
export function clearSave() {
  off = true;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing stored */
  }
}
