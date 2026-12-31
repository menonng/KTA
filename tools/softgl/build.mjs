// node build.mjs <repo> <entry.ts> <outdir>: one page of the game as a module Node can load (vite, not minified).
import path from 'node:path'; import fs from 'node:fs'; import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url';
const [repo, entry, out] = process.argv.slice(2).map((x) => path.resolve(x)); const web = path.join(repo, 'web');
const { build } = await import(pathToFileURL(path.join(path.dirname(createRequire(path.join(web, 'package.json')).resolve('vite/package.json')), 'dist/node/index.js')));
const nm = (n) => path.join(fs.existsSync(path.join(web, 'node_modules')) ? web : process.env.NM, 'node_modules', n);
await build({ root: path.dirname(entry), configFile: false, base: './', publicDir: false, logLevel: 'error', resolve: { alias: { three: nm('three'), pretendard: nm('pretendard') } }, worker: { format: 'es' }, build: { target: 'esnext', outDir: out, emptyOutDir: true, assetsInlineLimit: 0, minify: false, chunkSizeWarningLimit: 99999, modulePreload: false, rollupOptions: { input: entry, output: { entryFileNames: 'page.mjs' }, preserveEntrySignatures: 'strict' } } });
