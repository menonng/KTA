// Same-spot comparison sheets: a reference photo (or a video frame) beside the game drawn from the
// same eye, target and field of view.
//
//   node tools/compare/compare.mjs <config.json> [--port 5261] [--out <dir>]
//
// The game must already be served (vite dev or `vite preview --outDir <copy>`) on the port. The
// config (see example.json) names the page arguments, the viewport and the shots:
//   {
//     "base": "/?tiles=1&tc=2,-1&fresh&nosave&quality=low&time=13&date=11-28&weather=clear",
//     "viewport": [360, 586],                       // the photo's aspect after the crop
//     "ready": "window.__kta.hill !== undefined",   // optional: waited for after loading
//     "prep": "window.__kta.hill?.buildNow()",      // optional: run at each shot after the teleport
//     "out": "sheet.png",
//     "shots": [{ "name": "stairs-down", "photo": "frames/f_026.jpg", "crop": [0, 75, 310, 505],
//                 "eye": [2999, 1.6, -437], "target": [2966, 0, -422], "fov": 68, "note": "..." }]
//   }
// eye / target are the game's local coordinates (x, height above the ground under it, z), as in
// __kta.frame. Photo paths are relative to the config file. Writes one PNG per shot (photo | game)
// and the sheet of all rows. Reference photos stay in the scratchpad: never commit them.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => {
  const i = args.indexOf(k);
  return i >= 0 ? args[i + 1] : d;
};
const cfgPath = path.resolve(args[0] ?? '');
if (!args[0] || !fs.existsSync(cfgPath)) {
  console.error('usage: node tools/compare/compare.mjs <config.json> [--port 5261] [--out <dir>]');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const dir = path.dirname(cfgPath);
const port = +opt('--port', cfg.port ?? 5173);
const outDir = path.resolve(opt('--out', dir));
fs.mkdirSync(outDir, { recursive: true });
const [W, H] = cfg.viewport ?? [360, 586];

const { chromium } = createRequire('/usr/lib/node_modules/')('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`http://127.0.0.1:${port}${cfg.base}`, { timeout: 120000 });
  await page.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 500 });
  if (cfg.ready) await page.waitForFunction(cfg.ready, null, { timeout: 120000, polling: 500 });
  const frames = (n) => page.evaluate((n) => new Promise((r) => { let k = 0; const f = () => (++k >= n ? r(0) : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const rows = [];
  for (const s of cfg.shots) {
    // the player 2.5 m behind the eye (out of the picture; the streaming follows him)
    const bx = s.eye[0] - s.target[0], bz = s.eye[2] - s.target[2], bl = Math.hypot(bx, bz) || 1;
    await page.evaluate(([x, z]) => window.__kta.teleport(x, z), [s.eye[0] + (bx / bl) * 2.5, s.eye[2] + (bz / bl) * 2.5]);
    await frames(6);
    if (cfg.prep) await page.evaluate(cfg.prep);
    await frames(cfg.settle ?? 12);
    const game = await page.evaluate(([e, t, fov]) => {
      window.__kta.frame(e[0], e[1], e[2], t[0], t[1], t[2], fov, false);
      return document.querySelector('canvas').toDataURL('image/png');
    }, [s.eye, s.target, s.fov ?? 60]);
    const ph = path.resolve(dir, s.photo);
    const mime = /\.png$/i.test(ph) ? 'image/png' : 'image/jpeg';
    const photo = `data:${mime};base64,${fs.readFileSync(ph).toString('base64')}`;
    rows.push({ name: s.name, note: s.note ?? '', crop: s.crop ?? null, photo, game, eye: s.eye, target: s.target, fov: s.fov ?? 60 });
    console.log(`shot ${s.name}`);
  }
  // Compose in the page: each row photo | game at the viewport's size, a caption under it.
  const out = await page.evaluate(async ([rows, W, H]) => {
    const load = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = src; });
    const CAP = 34, GAP = 8;
    const row = async (r) => {
      const c = document.createElement('canvas');
      c.width = W * 2 + GAP * 3;
      c.height = H + CAP + GAP;
      const g = c.getContext('2d');
      g.fillStyle = '#1d1f22';
      g.fillRect(0, 0, c.width, c.height);
      const p = await load(r.photo), m = await load(r.game);
      const [sx, sy, sw, sh] = r.crop ?? [0, 0, p.width, p.height];
      // the crop fitted into W x H, centred (cover)
      const k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k;
      g.save();
      g.beginPath();
      g.rect(GAP, GAP, W, H);
      g.clip();
      g.drawImage(p, sx, sy, sw, sh, GAP + (W - dw) / 2, GAP + (H - dh) / 2, dw, dh);
      g.restore();
      g.drawImage(m, GAP * 2 + W, GAP, W, H);
      g.fillStyle = '#e8e6e1';
      g.font = '13px sans-serif';
      g.fillText(`${r.name}  ref | game`, GAP, H + GAP + 14);
      g.fillStyle = '#a9a6a0';
      g.font = '11px sans-serif';
      g.fillText(`eye ${r.eye.map((v) => +v.toFixed(1)).join(',')}  target ${r.target.map((v) => +v.toFixed(1)).join(',')}  fov ${r.fov}  ${r.note}`.slice(0, 110), GAP, H + GAP + 29);
      return c;
    };
    const cs = [];
    for (const r of rows) cs.push(await row(r));
    const sheet = document.createElement('canvas');
    sheet.width = cs[0].width;
    sheet.height = cs.reduce((a, c) => a + c.height, 0);
    const g = sheet.getContext('2d');
    let y = 0;
    for (const c of cs) (g.drawImage(c, 0, y), (y += c.height));
    return { rows: cs.map((c) => c.toDataURL('image/png')), sheet: sheet.toDataURL('image/png') };
  }, [rows, W, H]);
  const save = (name, url) => fs.writeFileSync(path.join(outDir, name), Buffer.from(url.split(',')[1], 'base64'));
  out.rows.forEach((u, i) => save(`${rows[i].name}.png`, u));
  save(cfg.out ?? 'sheet.png', out.sheet);
  console.log(`wrote ${path.join(outDir, cfg.out ?? 'sheet.png')} (${rows.length} rows), page errors ${errors.length}`);
  for (const e of errors.slice(0, 5)) console.log('  ' + e);
} finally {
  await browser.close();
}
