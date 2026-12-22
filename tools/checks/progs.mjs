// First-frame shader programs. node progs.mjs <port> <quality> <tc>
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, Q, TC] = process.argv.slice(2);
const browser = await chromium.launch(launch);
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&quality=${Q}&time=13&date=11-28&weather=clear`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  console.log(Q, TC, JSON.stringify(await page.evaluate(() => ({ programs: window.__kta.programs().length, loadMs: window.__kta.stats().loadMs }))), 'errors', errs.length);
} finally { await browser.close(); }
