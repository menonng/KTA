// Shared by the browser checks: Playwright from the project, the cloud container or a global
// install; the browser's arguments; the folder results go to.
//   KTA_GPU=1   draw on the real graphics card (a local machine); default: the software renderer
//   KTA_OUT     output folder (default: <system temp>/kta-checks)
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function load() {
  const roots = [import.meta.url, '/usr/lib/node_modules/'];
  try {
    roots.push(path.join(execSync('npm root -g', { encoding: 'utf8' }).trim(), path.sep));
  } catch {}
  for (const r of roots) {
    try {
      return createRequire(r)('playwright');
    } catch {}
  }
  throw new Error('playwright not found: npm i -g playwright && npx playwright install chromium');
}
export const { chromium } = load();
const gpu = process.env.KTA_GPU === '1';
export const launch = gpu
  ? { headless: false, args: ['--ignore-gpu-blocklist'] }
  : { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
export const outDir = (name) => {
  const d = path.join(process.env.KTA_OUT ?? path.join(os.tmpdir(), 'kta-checks'), name);
  fs.mkdirSync(d, { recursive: true });
  return d;
};
