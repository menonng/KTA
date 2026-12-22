// node shot.mjs <port> <tag> <quality> [qo]
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, TAG, Q, QO] = process.argv.slice(2);
const OUT = outDir('shot');
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: { width: Number(process.env.VW ?? 1600), height: Number(process.env.VH ?? 900) } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=0,0&fresh&nosave&quality=${Q}&time=${process.env.T ?? 13}&date=11-28&weather=clear${QO ? '&qo=' + QO : ''}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  await page.waitForTimeout(3000);
  const variants = JSON.parse(process.env.VARS ?? '[["base",{}]]');
  for (const [vn, set] of variants) {
  const res = await page.evaluate(async (set) => {
    const k = window.__kta;
    if (set.ao !== undefined) k.post.aoStrength = set.ao;
    if (set.contact !== undefined) k.post.contactK = set.contact;
    if (set.lit !== undefined) k.post.litAO = set.lit;
    const [px, pz, py] = k.player();
    const north = set.view === 'north';
    const ex = north ? px : px - 3.2, ez = north ? pz + 5 : pz - 3.2, ey = py + 2.0;
    const tx = north ? px : px + 12, tz = north ? pz - 25 : pz + 12, ty = py + (north ? 5 : 3);
    for (let i = 0; i < 12; i++) { k.frame(ex, ey, ez, tx, ty, tz, 55, false); await new Promise((r) => setTimeout(r, 30)); }
    k.frame(ex, ey, ez, tx, ty, tz, 55, false);
    const cv = document.querySelector('canvas');
    const url = cv.toDataURL('image/jpeg', 0.92);
    const png = cv.toDataURL('image/png');
    const img = new Image();
    img.src = png;
    await img.decode();
    const c2 = document.createElement('canvas');
    c2.width = img.width; c2.height = img.height;
    const g = c2.getContext('2d');
    g.drawImage(img, 0, 0);
    const W = img.width, H = img.height;
    const stat = (x0, y0, x1, y1) => {
      const d = g.getImageData(x0 * W | 0, y0 * H | 0, (x1 - x0) * W | 0, (y1 - y0) * H | 0);
      const p = d.data; let s = 0, n = 0;
      for (let i = 0; i < p.length; i += 16) { s += 0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]; n++; }
      return +(s / n).toFixed(1);
    };
    return { url, hero: stat(0.4, 0.35, 0.6, 0.95), bldg: stat(0, 0, 1, 0.4), ground: stat(0, 0.75, 1, 1), all: stat(0, 0, 1, 1) };
  }, set);
  fs.writeFileSync(`${OUT}/${TAG}_${vn}.jpg`, Buffer.from(res.url.split(',')[1], 'base64'));
  delete res.url;
  console.log(TAG, vn, JSON.stringify(res), 'errors', errs.length);
  }
} finally { await browser.close(); }
