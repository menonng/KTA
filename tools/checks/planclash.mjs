// The trains' tunnels between the stations (web/src/sim/metroroute.ts), in Node: where one runs
// through a room of a station (another line's platform or hall) or through another line's tube.
//
//   node tools/checks/planclash.mjs [ix,iz | all] - [folder of plans | none]      (cd web && npm ci first)
//
// LIST=1 names them, FIX=1 works out the rows of web/src/sim/railclear.ts anew. `bad` counts them.
process.env.ENTRY = 'planclash.entry.ts';
await import('./stationhalls.mjs');
