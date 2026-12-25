// 애겸타워's mall without a browser: every shop, door, escalator end and lift of each floor can be
// walked to, and how long the steps of building it take (tools/checks/mallcheck.entry.ts).
//
//   node tools/checks/mallcheck.mjs      (cd web && npm ci first)
//   OBS=<file> node …                    also writes the tower's obstacle boxes, for lanecheck and drivecheck (PARKOBS=<file>)
//
// Ends with an error when something cannot be reached or a step is over 3 ms at its best.
process.env.ENTRY = 'mallcheck.entry.ts';
await import('./stationhalls.mjs');
