// Bundles roofs.entry.ts (see there) with the game's own vite and runs it.
import { mkdtempSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), dir = mkdtempSync(join(tmpdir(), 'roofs-'));
const run = (...a) => spawnSync('node', a, { stdio: 'inherit' }).status ?? 1;
try {
  process.exitCode = run(join(here, '../softgl/build.mjs'), join(here, '../..'), join(here, 'roofs.entry.ts'), dir) || run(join(dir, 'page.mjs'), ...process.argv.slice(2));
} finally {
  rmSync(dir, { recursive: true });
}
