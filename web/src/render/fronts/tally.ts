// How many of each thing the surveyed fronts put up (tools/checks/density.entry.ts reads it and
// sets it beside the counts taken from the photographs). Off in the game.
export const tally = { on: false, n: {} as Record<string, number> };
export const count = (k: string, n = 1) => {
  if (tally.on) tally.n[k] = (tally.n[k] ?? 0) + n;
};
