// The player's records from the side activities (the taxi shift, the night races, the body shop):
// a few numbers kept in the save (save.ts `jobs`) and shown in the phone (phone/records.ts).
// Loaded with the game, so it holds nothing but the numbers.

export interface JobRecords {
  taxi: { shifts: number; rides: number; fares: number; tips: number; bestFare: number; bestTip: number; dodged: number; caught: number; angry: number };
  /** By course id: best time (s, 0 none), races finished, wins, prize money. */
  race: Record<string, { best: number; runs: number; wins: number; prize: number }>;
  shop: { visits: number; spent: number; cleared: number };
}

export const records: JobRecords = {
  taxi: { shifts: 0, rides: 0, fares: 0, tips: 0, bestFare: 0, bestTip: 0, dodged: 0, caught: 0, angry: 0 },
  race: {},
  shop: { visits: 0, spent: 0, cleared: 0 },
};

/** Take over what was saved (known numbers only; anything else in there is dropped). */
export function restoreRecords(s: Partial<JobRecords> | undefined) {
  if (!s) return;
  const into = (a: Record<string, number>, b: unknown) => {
    for (const k of Object.keys(a)) {
      const v = (b as Record<string, unknown> | undefined)?.[k];
      if (typeof v === 'number' && Number.isFinite(v)) a[k] = v;
    }
  };
  into(records.taxi, s.taxi);
  into(records.shop, s.shop);
  for (const [id, r] of Object.entries(s.race ?? {})) into((records.race[id] = { best: 0, runs: 0, wins: 0, prize: 0 }), r);
}
