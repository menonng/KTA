// Whether cars are drawn on the road under them, over the whole map, in Node: no browser, no GPU
// (about 40 s). Every lane and every way on through a junction that is off the ground is looked at
// each 5 m, and every parked car by a road off the ground: the height at which the car is drawn
// against the nearest surface drawn there (the core's roads, render/overpass.ts's floors).
//
//   node tools/checks/carheights.mjs      (cd web && npm ci first; the wasm built from this core)
//
// Prints the places over OFF m apart (0.15), the leaps (over 0.4 m up or down, steeper than 45 %)
// and the points over an open channel where a deck has no underside. Ends with 1 if there are any:
// tools/checks/README.md says which are known. LIST=n: more lines; NEAR="x,z,r x,z,r": all there;
// WAYS=ids, CURVES=ids: heights along those ways and the ways on from them.
process.env.ENTRY = 'carheights.entry.ts';
await import('./stationhalls.mjs');
