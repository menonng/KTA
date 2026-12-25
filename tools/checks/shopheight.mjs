// Is a street shop entered only on its own floor? No browser: the game's own shop, convenience store and
// lobby layers run in Node with one room, the player over, under and in it at fourteen heights.
//
//   node tools/checks/shopheight.mjs        (cd web && npm ci first)
//
// Exit code 1 when a shop greets, serves, seats or reports someone who is under or over it, or
// does not know the one who is in it. Run it after changing play/level.ts, walkin.ts, stores.ts, towers.ts.
process.env.ENTRY = 'shopheight.entry.ts';
await import('./signcheck.mjs');
