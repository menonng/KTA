// What each layer of the scene costs a frame: draws, triangles (picture and shadow maps) and shaded
// fragments per pixel, plus the frame's budget (__kta.budget) and the CPU sections (?prof).
//   node layercost.mjs <port> <quality> <ix,iz> '[["name",eyeX,eyeY,eyeZ,toX,toY,toZ], …]' [out name] [extra url args]
//   STREAM=<s>  seconds each view may stream in (default 40);  TIME=<hour>
// Counts only: they are the same on any machine, times of a software renderer say nothing about a graphics card.
import fs from 'node:fs';
import path from 'node:path';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, Q = 'ultra', TC = '0,0', VIEWS, NAME = 'layers', EXTRA = ''] = process.argv.slice(2);
const b = await chromium.launch(launch);
try {
  const p = await b.newPage({ viewport: { width: 480, height: 270 } });
  p.setDefaultTimeout(0);
  p.on('pageerror', (e) => console.log('page error', String(e).slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 400)));
  await p.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&nowarm&prof&date=11-28&weather=clear&quality=${Q}&time=${process.env.TIME ?? 13}${EXTRA}`);
  await p.waitForFunction(() => window.__kta?.stats().firstFrameMs > 0, null, { polling: 300 });
  const out = {};
  for (const [name, ...v] of JSON.parse(VIEWS)) {
    await p.evaluate((v) => window.__kta.teleport(v[0], v[2]), v);
    await p.waitForTimeout(Number(process.env.STREAM ?? 40) * 1000);
    const r = await p.evaluate(async (v) => {
      const k = window.__kta;
      const prof = { ...k.prof };
      k.frame(...v, 60, false);
      k.frame(...v, 60, false);
      const budget = await k.budget();
      const layers = await k.layerCosts();
      return { budget, layers, prof };
    }, v);
    out[name] = r;
    const B = r.budget, L = r.layers, sum = (f) => L.reduce((s, l) => s + l[f], 0);
    console.log(`\n${Q} ${name}: draws ${sum('calls')} + shadow ${sum('shadowCalls')}, triangles ${(sum('tris') / 1e6).toFixed(2)} M + shadow ${(sum('shadowTris') / 1e6).toFixed(2)} M, shaded ${sum('shaded').toFixed(2)}/px, overdraw ${JSON.stringify(B.overdraw)}, programs switched ${B.gl.programSwitches}, moved ${B.traffic.MB} MB, heap ${B.heapMB} MB, textures ${B.textures}, geometries ${B.geometries}`);
    console.log('layer'.padEnd(34), 'draws', ' tris k', 'sh.draws', 'sh.tris k', 'shaded/px');
    for (const l of L.slice(0, 26)) console.log(l.layer.padEnd(34), String(l.calls).padStart(5), (l.tris / 1000).toFixed(0).padStart(7), String(l.shadowCalls).padStart(8), (l.shadowTris / 1000).toFixed(0).padStart(9), l.shaded.toFixed(3).padStart(9));
  }
  fs.writeFileSync(path.join(outDir('layercost'), `${NAME}.json`), JSON.stringify(out));
} finally {
  await b.close();
}
