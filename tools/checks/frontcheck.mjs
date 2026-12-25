// What stands before the shops (docs (117), web/src/render/frontage.ts), without a browser: the
// game's own rule over the real map.
//
//   node tools/checks/frontcheck.mjs [ix,iz[,r]]        (cd web && npm ci first)
//
// Prints the stands by kind and per 100 m of the 홍대 walk; exit code 1 when one stands in a wall,
// in a lane, in another stand, or in a doorway one walks in by.   LIST=x,z,r prints those near.
process.env.ENTRY = 'frontcheck.entry.ts';
await import('./signcheck.mjs');
