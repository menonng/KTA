// The card through the gates of the stations with a plan (web/public/data/stations), in Node: from
// the first exit down to a platform, over to each other line's platform and up again, at a walk
// along the core's own way, with the game's gates and card.
//
//   node tools/checks/cardwalk.mjs [ix,iz | all] - [folder of plans]      (cd web && npm ci first)
//
// `bad` must be 0: no gate line crossed but through a lane the card opened, none refused, and no
// transfer gate that can be walked round. NAME=당산 prints that station's taps.
process.env.ENTRY = 'cardwalk.entry.ts';
await import('./stationhalls.mjs');
