// How many textures each program reads (WebGL2 promises 16 a stage, and ANGLE on Windows gives no more).
//   node samplers.mjs <port> <quality> <ix,iz> [times 13,21] [extra url args]
// Lists the programs with the fewest units left: total, those the fragment shader declares, names.
import { chromium, launch } from './pw.mjs';
const [PORT, Q = 'ultra', TC = '0,0', TIMES = '13,21', EXTRA = ''] = process.argv.slice(2);
const b = await chromium.launch(launch);
try {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  p.setDefaultTimeout(0);
  p.on('pageerror', (e) => console.log('page error', String(e).slice(0, 300)));
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 600)));
  await p.goto(`http://127.0.0.1:${PORT}/?tiles=1&tc=${TC}&fresh&nosave&date=11-28&weather=clear&quality=${Q}&time=13${EXTRA}`);
  await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'), null, { polling: 500 });
  await p.waitForTimeout(Number(process.env.SETTLE ?? 25) * 1000);
  for (const t of TIMES.split(',')) {
    await p.evaluate((h) => window.__kta.setTime(h), Number(t));
    await p.waitForTimeout(5000);
    const r = await p.evaluate(() => {
      const R = window.__kta.post.renderer, gl = R.getContext(), out = [];
      const kinds = new Set([gl.SAMPLER_2D, gl.SAMPLER_3D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW, gl.SAMPLER_CUBE_SHADOW, gl.INT_SAMPLER_2D, gl.UNSIGNED_INT_SAMPLER_2D]);
      for (const q of R.info.programs) {
        const P = q.program, frag = gl.getAttachedShaders(P).find((s) => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER);
        const src = gl.getShaderSource(frag) ?? '';
        let all = 0, fs = 0;
        const names = [];
        for (let i = 0; i < gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i++) {
          const u = gl.getActiveUniform(P, i);
          if (!kinds.has(u.type)) continue;
          all += u.size;
          const n = u.name.replace(/\[0\]$/, ''), f = new RegExp(`sampler\\w+\\s+${n}\\b`).test(src);
          if (f) fs += u.size;
          names.push(n + (u.size > 1 ? `*${u.size}` : '') + (f ? '' : '(vertex)'));
        }
        out.push({ all, fs, lit: src.includes('RE_IndirectDiffuse('), name: q.name, names: names.sort().join(' ') });
      }
      out.sort((a, c) => c.fs - a.fs);
      return { max: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS), maxAll: gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS), max3D: gl.getParameter(gl.MAX_3D_TEXTURE_SIZE), n: out.length, out };
    });
    console.log(`time ${t}: ${r.n} programs, units a stage ${r.max}, together ${r.maxAll}, 3D size ${r.max3D}`);
    const lit = r.out.filter((o) => o.lit), hist = {};
    for (const o of lit) hist[o.fs] = (hist[o.fs] ?? 0) + 1;
    console.log('lit programs by fragment units', JSON.stringify(hist));
    for (const o of r.out.slice(0, 14)) console.log(o.fs, 'of', o.all, o.lit ? 'lit' : '   ', o.name, '|', o.names);
  }
} finally {
  await b.close();
}
