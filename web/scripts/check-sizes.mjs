// Cloudflare Pages refuses a deployment with any file over 25 MiB (and more than 20,000 files),
// and says so only in its dashboard log. Fail the build here first, naming the file.
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LIMIT = 25 * 1024 * 1024, MAX_FILES = 20000;
const big = [];
let files = 0;
const walk = (d) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p);
    else {
      files++;
      const n = statSync(p).size;
      if (n > LIMIT) big.push(`${p} (${(n / 1048576).toFixed(1)} MiB)`);
    }
  }
};
walk(fileURLToPath(new URL('../public', import.meta.url)));
if (big.length || files > MAX_FILES) {
  for (const b of big) console.error(`over 25 MiB, Cloudflare Pages will refuse it: ${b}`);
  if (files > MAX_FILES) console.error(`${files} files in public/, Cloudflare Pages allows ${MAX_FILES}`);
  process.exit(1);
}
console.log(`public/: ${files} files, none over 25 MiB`);
