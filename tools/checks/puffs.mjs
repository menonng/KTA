// node tools/checks/puffs.mjs : web/public/data/puffs.bin (render/skypano.ts loadPuffs) made again; says whether it changed.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(here, '../..'), out = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-puffs-'));
execFileSync('node', [path.join(repo, 'tools/softgl/build.mjs'), repo, path.join(here, 'puffs.entry.ts'), out], { stdio: 'inherit' });
globalThis.location ??= { search: '?quality=ultra', href: 'http://localhost/', hostname: 'localhost' };
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.sessionStorage ??= globalThis.localStorage;
globalThis.window ??= globalThis;
globalThis.document ??= { createElement: () => ({ style: {}, getContext: () => null, addEventListener() {} }), createElementNS: () => ({ style: {} }), getElementById: () => null, addEventListener() {}, documentElement: { style: {} }, body: {} };
const { work } = await import(path.join(out, 'page.mjs')), d = work(), to = path.join(repo, 'web/public/data/puffs.bin');
console.log(d.length, fs.existsSync(to) && Buffer.compare(fs.readFileSync(to), Buffer.from(d)) === 0 ? 'the same as before' : 'written');
fs.writeFileSync(to, d);
fs.rmSync(out, { recursive: true });
