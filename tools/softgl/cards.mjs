// node cards.mjs [hours=13,17.2] [out.jpg prefix]: sun against shade on plain grey cards (tools/checks/lightcards.entry.ts)
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import './dom.mjs'; await import(pathToFileURL(path.join(process.env.DIST, 'page.mjs')));
while (!globalThis.ready && !globalThis.err) await new Promise((r) => setTimeout(r, 50));
if (globalThis.err) { console.log(globalThis.err); process.exit(1); }
for (const h of (process.argv[2] ?? '13,17.2').split(',').map(Number)) {
  const r = await globalThis.view({ h }); if (process.argv[3]) fs.writeFileSync(`${process.argv[3]}_${h}.jpg`, Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
  const by = (k) => (0.2126 * r[k].rgb[0] + 0.7152 * r[k].rgb[1] + 0.0722 * r[k].rgb[2]), q = (a, b) => (by(a) / by(b)).toFixed(2);
  console.log(`${h}h`, JSON.stringify(r.ratio)); console.log(`   picture values: wall/shade ${q('wallSun', 'wallShade')} wall/cast ${q('wallSun', 'wallCast')} ground ${q('groundSun', 'groundShade')}  b/r ${['wallSun', 'wallCast', 'wallShade', 'groundSun', 'groundShade'].map((k) => (r[k].rgb[2] / r[k].rgb[0]).toFixed(2))}`); for (const k of ['wallSun', 'wallCast', 'wallShade', 'groundSun', 'groundShade']) console.log('  ', k.padEnd(12), `scene ${r[k].scene} b/r ${r[k].sceneBR}`.padEnd(28), `screen ${r[k].screen} b/r ${r[k].screenBR} rgb ${r[k].rgb}`);
}
process.exit(0);
