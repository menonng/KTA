// Shader branches that cost both sides. Windows only (Chrome draws through ANGLE on Direct3D 11).
//   KTA_GPU=1 node flatcheck.mjs <port> <quality> [ix,iz]
// ANGLE writes [flatten] on every `if` whose body holds a loop with an operation that needs screen
// derivatives (texture(), dFdx, fwidth; also inside a function it calls): the card then runs both
// sides for every pixel, whatever the condition. One such loop in the glass code doubled the cost
// of every wall. Inside a loop use textureLod(…, 0.0), textureGrad or texelFetch and take
// derivatives before the loop (in a loop ANGLE reads level 0 anyway: same picture).
// Visits the street by day and night, broken glass and a platform, then reads the translated HLSL
// of every live program. Prints the programs with a flattened branch; exit code 1 if there are any.
// Programs from Chrome's shader cache have no HLSL, so each is compiled again (minutes on ultra).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, launch, outDir } from './pw.mjs';
const [PORT, Q = 'ultra', TC = '0,0'] = process.argv.slice(2);
const OUT = outDir('flatcheck');
const ctx = await chromium.launchPersistentContext(process.env.PROFILE ?? fs.mkdtempSync(path.join(os.tmpdir(), 'kta-prof-')), { ...launch, viewport: { width: 1280, height: 720 } });
let bad = 0;
try {
  const p = ctx.pages()[0] ?? (await ctx.newPage());
  p.setDefaultTimeout(0);
  await p.goto(`http://127.0.0.1:${PORT}/?fresh&nosave&quality=${Q}&tiles=1&tc=${TC}&time=13&date=11-28&weather=clear`);
  await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { timeout: 300000, polling: 200 });
  await p.waitForTimeout(Number(process.env.SETTLE ?? 40) * 1000);
  const seen = await p.evaluate(async () => {
    const k = window.__kta, wait = (s) => new Promise((r) => setTimeout(r, s * 1000)), done = ['day'];
    const go = async (name, f, s) => { try { await f(); await wait(s); done.push(name); } catch (e) { done.push(`${name} FAILED ${e}`); } };
    await go('glass', () => {
      const [x, z] = k.player(), all = Object.values(k.glass.samples(x, z, 90, 2)).flat();
      if (!all.length) throw new Error('no glass near');
      for (const a of all) k.glass.hit(a.x, a.y, a.z, a.face, 'blast', 3);
      const a = all[0];
      k.teleport(a.x - Math.sin(a.face) * 6, a.z - Math.cos(a.face) * 6);
    }, 6);
    await go('night', () => k.setTime(21), 8);
    await go('rain', () => k.setWeather('rain'), 6);
    await go('platform', () => k.station('platform'), 10);
    return done;
  });
  console.log('visited:', seen.join(', '));
  const list = await p.evaluate(() => {
    const r = window.__kta.post.renderer, gl = r.getContext(), x = gl.getExtension('WEBGL_debug_shaders');
    const hlsl = (q) => {
      const t = x.getTranslatedShaderSource(q.fragmentShader);
      if (t.includes('COMPILER INPUT HLSL')) return t;
      const p = gl.createProgram(), sh = [];
      for (const [type, s] of [[gl.VERTEX_SHADER, q.vertexShader], [gl.FRAGMENT_SHADER, q.fragmentShader]]) {
        const n = gl.createShader(type);
        // (a function of a new name: another text, so not found in the cache)
        gl.shaderSource(n, `${gl.getShaderSource(s)}\nfloat zz${Math.floor(Math.random() * 1e9)}(float a) { return a; }`);
        gl.compileShader(n);
        gl.attachShader(p, n);
        sh.push(n);
      }
      gl.linkProgram(p);
      gl.getProgramParameter(p, gl.LINK_STATUS);
      const s = x.getTranslatedShaderSource(sh[1]);
      for (const n of sh) gl.deleteShader(n);
      gl.deleteProgram(p);
      return s;
    };
    const keep = new Set(), out = [];
    for (const q of r.info.programs) {
      const src = gl.getShaderSource(q.fragmentShader);
      if (keep.has(src)) continue;
      keep.add(src);
      const t = hlsl(q), i = t.lastIndexOf('COMPILER INPUT HLSL BEGIN');
      const n = i < 0 ? -1 : t.slice(i).split('FLATTEN if').length - 1;
      out.push({ name: q.name, key: (String(q.cacheKey).match(/kta-[\w-]+/g) ?? []).join(' '), n, src: n ? src : '', hlsl: n > 0 ? t.slice(i) : '' });
    }
    return out;
  });
  const none = list.filter((q) => q.n < 0).length;
  list.forEach((q, i) => {
    if (q.n <= 0) return;
    bad++;
    fs.writeFileSync(path.join(OUT, `${Q}_${i}.hlsl`), q.hlsl);
    fs.writeFileSync(path.join(OUT, `${Q}_${i}.glsl`), q.src);
    console.log(`FLATTEN ${q.n}  ${q.name} ${q.key}  → ${path.join(OUT, `${Q}_${i}.hlsl`)}`);
  });
  console.log(`${Q}: ${list.length} programs, ${bad} with flattened branches${none ? `, ${none} without HLSL (not Direct3D?)` : ''}`);
  if (none) bad++;
} finally {
  await ctx.close();
}
process.exit(bad ? 1 : 0);
