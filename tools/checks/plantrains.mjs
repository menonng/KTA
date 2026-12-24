// The trains at the platforms of the stations with a plan (web/public/data/stations), in Node: every
// car of every stopped train stands clear of its platform with each door at a screen door and floor
// before it, and every run to the next station takes the train over from where the platform's
// timetable leaves it, bends no tighter than the mapped track does (30 m), and ends at a stop.
//
//   node tools/checks/plantrains.mjs [ix,iz | all] - [folder of plans | none]      (cd web && npm ci first)
//
// `bad` must be 0. NAME=불광 prints one station's trains door by door.
process.env.ENTRY = 'plantrains.entry.ts';
await import('./stationhalls.mjs');
