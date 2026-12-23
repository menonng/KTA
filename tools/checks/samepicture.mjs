// Is the picture the same with and without a saving? Pixel for pixel, on one page.
//   node samepicture.mjs <port> <quality> <ix,iz> '[["name",x,z,yaw,height], …]' [times 13,21] [old.json]
// Draws one frame of each view (the game stands still meanwhile, the temporal history is empty)
// twice as it is, which gives the noise of the comparison itself, then once with each switch of
// render/savings.ts off. With old.json, {group: [[new text, old text], …]}, also once a group with
// every shader that holds a new text compiled with the old one in its place: for shader terms
// written another way. ROUND=n (instead of the switches one by one): n directions round each view,
// each drawn with render/occlusion.ts on and off. WX=rain: that weather.
// Per comparison: pixels that differ at all, the greatest difference of a channel (of 255) and the
// mean one. Same means 0, or for reordered floating point what is written in the commit.
import fs from 'node:fs';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, Q = 'high', TC = '0,0', VIEWS = '[["street",0,0,0.6,1.7]]', TIMES = '13,21', OLD] = process.argv.slice(2);
const OUT = outDir('samepicture');
const b = await chromium.launch(launch);
let bad = 0;
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  p.setDefaultTimeout(0);
  p.on('pageerror', (e) => console.log('page error', String(e).slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 600)));
  await p.addInitScript((groups) => {
    window.__old = { on: '', hits: {}, groups: Object.keys(groups) };
    const P = WebGL2RenderingContext.prototype, f = P.shaderSource;
    P.shaderSource = function (s, t) {
      for (const [i, [n, o]] of (groups[window.__old.on] ?? []).entries()) if (t.includes(n)) (t = t.replaceAll(n, () => o)), (window.__old.hits[i] = (window.__old.hits[i] ?? 0) + 1);
      return f.call(this, s, t);
    };
  }, OLD ? JSON.parse(fs.readFileSync(OLD, 'utf8')) : {});
  await p.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&date=11-28&weather=clear&quality=${Q}&time=13`);
  await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { polling: 500 });
  await p.waitForTimeout(Number(process.env.SETTLE ?? 20) * 1000);
  if (process.env.WX) await p.evaluate((w) => (window.__kta.setWeather(w), window.__kta.climate.snap()), process.env.WX);
  for (const t of TIMES.split(',').map(Number)) {
    await p.evaluate((h) => window.__kta.setTime(h), t);
    for (const [name, x, z, yaw, h = 1.7] of JSON.parse(VIEWS)) {
      await p.evaluate(([a, c]) => window.__kta.teleport(a, c), [x, z]);
      await p.waitForTimeout(8000);
      const r = await p.evaluate(
        async ([ex, ez, a, up, old, round]) => {
          const k = window.__kta, post = k.post;
          const draw = (a0 = a) => {
            for (const n of ['frameNo', 'lastT']) if (n in post) post[n] = 0;
            if ('histValid' in post) post.histValid = false;
            return k.frame(ex, up, ez, ex + Math.sin(a0) * 40, up, ez + Math.cos(a0) * 40).px;
          };
          const cmp = (A, B) => {
            let n = 0, max = 0, sum = 0;
            for (let i = 0; i < A.length; i += 4) {
              const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2]));
              if (d) n++, (sum += d), (max = Math.max(max, d));
            }
            return { pixels: n, max, mean: +((sum * 4) / A.length).toFixed(5) };
          };
          if (round) {
            const out = { views: round, tested: 0, hidden: 0, draws: [0, 0], tris: [0, 0], differ: [] }, info = post.renderer.info.render;
            // (the fences of the schools and stations, once drawn wherever they stood: so again for the compare)
            const fences = [];
            k.scene.getObjectByName('facilities')?.traverse((o) => o.isInstancedMesh && o.frustumCulled && fences.push(o));
            const cull = (on) => fences.forEach((o) => (o.frustumCulled = on));
            draw();
            for (let i = 0; i < round; i++) {
              const y = a + (i / round) * Math.PI * 2;
              draw(y);
              const A = draw(y), s = k.occlusion.stats;
              out.tested += s.tested; out.hidden += s.hidden; out.draws[1] += info.calls; out.tris[1] += info.triangles;
              k.saving.hidden = false;
              cull(false);
              const B = draw(y);
              cull(true);
              out.draws[0] += info.calls; out.tris[0] += info.triangles;
              k.saving.hidden = true;
              const c = cmp(A, B), noise = cmp(A, draw(y));
              if (c.max || noise.max) out.differ.push([+y.toFixed(2), c, noise]);
            }
            out.max = Math.max(0, ...out.differ.map((d) => d[1].max));
            out.again = { max: Math.max(0, ...out.differ.map((d) => d[2].max)) };
            out.walk = k.walk?.check?.();
            return out;
          }
          // (twice first: what streams in on the first look is there on the second)
          draw();
          draw();
          const A = draw(), i = post.renderer.info.render, out = { draws: i.calls, tris: i.triangles, again: cmp(A, draw()), occlusion: { ...k.occlusion?.stats } };
          let lit = 0;
          for (let i = 0; i < A.length; i += 4) lit += A[i + 1];
          out.meanGreen = +((lit * 4) / A.length).toFixed(1);
          out.programs = [post.renderer.info.programs.length];
          for (const s of Object.keys(k.saving)) {
            let sun;
            k.scene.traverse((o) => o.isDirectionalLight && o.castShadow && (sun = o.shadow));
            const fresh = () => (sun.map?.dispose(), (sun.map = null));
            k.saving[s] = false;
            fresh();
            const B = draw(), i = post.renderer.info.render;
            out[s] = { ...cmp(A, B), draws: i.calls, tris: i.triangles };
            k.saving[s] = true;
            fresh();
          }
          out.programs.push(post.renderer.info.programs.length); // (with the savings, and once each was off)
          if (old) {
            const mats = new Set();
            const add = (m) => m?.isMaterial && mats.add(m);
            k.scene.traverse((o) => [o.material].flat().forEach(add));
            Object.values(post).forEach(add);
            const mark = (on) => {
              window.__old.on = on;
              window.__old.hits = {};
              for (const m of mats) {
                m.defines = { ...m.defines };
                if (on) m.defines['KTA_OLD_' + on] = 1;
                else for (const g of window.__old.groups) delete m.defines['KTA_OLD_' + g];
                m.needsUpdate = true;
              }
            };
            for (const g of window.__old.groups) {
              mark(g);
              out['old ' + g] = { ...cmp(A, draw()), hits: Object.keys(window.__old.hits).length };
            }
            mark('');
          }
          out.after = cmp(A, draw());
          if (k.budget && k.saving) {
            // shadings a pixel and what is handed over, with all savings and with none
            const short = (b) => ({ over: b.overdraw, MB: b.traffic.MB, gl: b.gl, main: b.tris.main.total, shadow: b.tris.shadow?.total });
            out.budget = short(await k.budget());
            for (const s of Object.keys(k.saving)) k.saving[s] = false;
            out.budgetNone = short(await k.budget());
            for (const s of Object.keys(k.saving)) k.saving[s] = true;
          }
          out.walk = k.walk?.check?.();
          return out;
        },
        [x, z, yaw, h, !!OLD, Number(process.env.ROUND ?? 0)],
      );
      console.log(name, t, JSON.stringify(r));
      await p.screenshot({ path: `${OUT}/${name}-${t}-${Q}.png` });
      for (const [n, c] of Object.entries(r)) if (c?.max > r.again.max) bad++;
      if (r.max > r.again.max) bad++;
      for (const w of Object.values(r.walk ?? {})) if (w?.bad?.length) bad++;
    }
  }
} finally {
  await b.close();
}
process.exit(bad ? 1 : 0);
