// Pictures from given places (after the picture passes), one browser for all of them.
// node views.mjs <port> <tag> <quality> <views.json> [extra url args]
// views.json: { "tc": "ix,iz", "views": [{ "name", "at": [x, z], "eye": [x, y, z], "to": [x, y, z], "fov"?, "wait"? }] }
// (map metres, heights over the local ground; "at": where the player is put, so that the near layers build)
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, Q, FILE, EXTRA = ''] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const OUT = outDir('views');
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.VW ?? 1600), height: Number(process.env.VH ?? 900) } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  const map = cfg.tc ? `tiles=1&tc=${cfg.tc}&` : '';
  await page.goto(`http://127.0.0.1:${PORT}/?${map}fresh&nosave&quality=${Q}&time=${cfg.time ?? 13}&date=${cfg.date ?? '11-28'}&weather=clear${EXTRA}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  await page.waitForTimeout(Number(process.env.WAIT ?? 15000));
  for (const v of cfg.views) {
    await page.evaluate(([x, z]) => window.__kta.teleport(x, z), v.at ?? [v.eye[0], v.eye[2]]);
    await page.waitForTimeout(v.wait ?? 5000);
    const url = await page.evaluate(async (v) => {
      const k = window.__kta;
      for (let i = 0; i < 14; i++) {
        k.frame(...v.eye, ...v.to, v.fov ?? 60, false);
        await new Promise((r) => setTimeout(r, 30));
      }
      k.frame(...v.eye, ...v.to, v.fov ?? 60, false);
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.9);
    }, v);
    fs.writeFileSync(`${OUT}/${TAG}_${v.name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    console.log(TAG, v.name);
  }
  console.log('errors', errs.length, errs.slice(0, 4));
  console.log(OUT);
} finally {
  await browser.close();
}
