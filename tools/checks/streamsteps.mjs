// How long each build step of the streams takes (render/streams.ts), in Node: no browser, no GPU.
// Everything is a slice of a frame there (STEP_MS), so one long step is a stop the player feels.
//
//   node tools/checks/streamsteps.mjs      (cd web && npm ci first)
//
// Ends with 0 steps over LIMIT ms (3; a step is the least of six runs, as the machine may take the thread away for 4 ms). EVERY=1: every piece, not one in
// four. Drawing on a canvas costs nothing here: keep the strokes of a step few (`card` in render/streamtex.ts).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.env.ENTRY = 'streamsteps.entry.ts';
if (!process.env.PREPARE) {
  let best = [];
  for (let i = 0; i < 6; i++) {
    const t = JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, PREPARE: '1' }, encoding: 'utf8' }).trim().split('\n').pop());
    best = i ? best.map((v, k) => Math.min(v, t[k] ?? v)) : t;
  }
  process.env.PREPARED = JSON.stringify(best);
}
await import('./stationhalls.mjs');
