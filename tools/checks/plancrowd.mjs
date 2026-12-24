// The people of the stations with a plan (web/public/data/stations), in Node: at every one of them
// commuters come down from the exits, wait at the doors, get off the trains, change lines and go
// up again; each stands on the floor of the plan and clear of its walls all the way.
//
//   node tools/checks/plancrowd.mjs [ix,iz | all] - [folder of plans]      (cd web && npm ci first)
//
// `bad` must be 0. NAME=합정 runs one station and prints where people stand wrong.
process.env.ENTRY = 'plancrowd.entry.ts';
await import('./stationhalls.mjs');
