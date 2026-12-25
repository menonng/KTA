// Is the street open over the streams? Asked of the picture itself: from 1.5 m over the middle of a
// channel, straight down, the frame is drawn with and without the channels. Where the street
// covers the channel, both are the same.
//   node tools/checks/streamcut.mjs <port> <tx,tz> [quality]
//   ONLY=0,2 (streams), AT=x,z (only the first of the two questions, there), EVERY=<n> far samples
// 1. After a jump to each stream in the light map, with the game running: how many frames until the
//    channel ahead stands, and is the street open wherever a channel stands (`late`: the most frames one
//    was drawn under a closed street).
// 2. Every section of every stream in the light map: open from near by (the 1 m window of the cut
//    mask), and from far off (the 4 m window). Prints the sections that are closed; none may be.
import { chromium, launch } from './pw.mjs';

const [port, tc = '-3,7', quality = 'low'] = process.argv.slice(2);
const T0 = Date.now(), say = (...m) => console.log(`${((Date.now() - T0) / 1000).toFixed(0)}s`, ...m);
const b = await chromium.launch(launch);
const p = await b.newPage({ viewport: { width: 200, height: 112 } });
p.setDefaultTimeout(300000);
const errs = [];
p.on('pageerror', (e) => errs.push(e.message.slice(0, 200)));
await p.goto(`http://127.0.0.1:${port}/?tiles=1&tc=${tc}&fresh&nosave&quality=${quality}&time=13&date=11-28&weather=clear&crowd=0`);
await p.waitForFunction(() => window.__kta && document.getElementById('loading')?.classList.contains('hidden'));
await p.waitForFunction(() => window.__kta.streams);
say('loaded');
await p.evaluate((only) => {
  const S = __kta.streams, gl = document.querySelector('canvas').getContext('webgl2'), px = new Uint8Array(4 * 9);
  // (the world is there: three square tiles of 1000 m each way about the middle one)
  const roads = __kta.roadsNear;
  const mid = [];
  S.streams.forEach((st, k) => {
    if (only.length && !only.includes(k)) return;
    for (let i = 0; i + 1 < st.n; i++) {
      const c = st.c, a = i * 13;
      const x = (c[a] + c[a + 13]) / 2, z = (c[a + 1] + c[a + 14]) / 2;
      if (S.game.stream_void(x, z) && roads(x, z, 150).roads.length) mid.push({ k, i, x, z });
    }
  });
  const look = (q) => {
    __kta.shot(q.x, 1.5, q.z, q.x + 0.05, 0.2, q.z, 40);
    gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return Array.from(px);
  };
  window.CUT = {
    mid,
    open(q) {
      const differs = (q) => {
        const a = look(q);
        S.group.visible = false;
        const b = look(q);
        S.group.visible = true;
        return a.some((v, i) => Math.abs(v - b[i]) > 3);
      };
      if (differs(q)) return true;
      // (a viaduct's pier may stand just there: then 4 m to both sides of it)
      const c = S.streams[q.k].c, a = q.i * 13;
      return [-4, 4].every((d) => differs({ x: q.x + c[a + 2] * d, z: q.z + c[a + 3] * d }));
    },
    // (between two sections: not under the eye, which would see the top of his head)
    stand(q) {
      const c = S.streams[q.k].c, a = q.i * 13;
      __kta.teleport(c[a + 13], c[a + 14]);
    },
    piece: (q) => S.pieces.find((o) => o.k === q.k && q.i >= o.a && q.i < o.b),
  };
}, (process.env.ONLY ?? '').split(',').filter(Boolean).map(Number));
const names = ['도림천', '불광천', '홍제천', '안양천'];
const ks = await p.evaluate(() => [...new Set(CUT.mid.map((q) => q.k))]);
say('sections over open channel in the light map', await p.evaluate(() => CUT.mid.length), ks.map((k) => names[k]).join(' '));
let bad = 0;
// 1. with the game running
const at = process.env.AT?.split(',').map(Number);
for (const k of ks) {
  const r = await p.evaluate(async ([k, at]) => {
    const own = CUT.mid.filter((q) => q.k === k);
    const d = (q) => Math.hypot(q.x - at[0], q.z - at[1]);
    const q = at ? own.reduce((a, b) => (d(b) < d(a) ? b : a)) : own[own.length >> 1];
    CUT.stand(q);
    const S = __kta.streams, o = CUT.piece(q), t0 = performance.now();
    let f = 0, stands = -1, open = -1, all = -1, late = 0;
    const under = new Map();
    while (f < 4000 && performance.now() - t0 < 200000) {
      await new Promise(requestAnimationFrame);
      f++;
      const on = new Set(S.on);
      for (const p of S.pieces) {
        if (p.loft?.visible && !on.has((p.k << 16) | p.a)) {
          const n = (under.get(p) ?? 0) + 1;
          under.set(p, n);
          late = Math.max(late, n);
        } else under.delete(p);
      }
      if (stands < 0 && o.loft) stands = f;
      if (open < 0 && o.loft && on.has((o.k << 16) | o.a)) open = f;
      if (open > 0 && !S.job && !S.dirty && !S.pieces.some((p) => Math.hypot(p.x - q.x, p.z - q.z) - p.r < 400 && !p.loft)) { all = f; break; }
    }
    return { x: q.x, z: q.z, stands, open, all, late, ms: Math.round(performance.now() - t0), seen: open > 0 ? CUT.open(q) : false };
  }, [k, at]);
  say(names[k], `at ${r.x.toFixed(0)},${r.z.toFixed(0)}: the channel stands after ${r.stands} frames, open after ${r.open}, all within 400 m after ${r.all}; late ${r.late}; seen open ${r.seen}; ${r.ms} ms`);
  if (!r.seen || r.late > 20) bad++;
}
// 2. every section, near and far
if (!at) {
  for (const k of ks) {
    const r = await p.evaluate(async ([k, every]) => {
      const S = __kta.streams, own = CUT.mid.filter((q) => q.k === k), near = [], far = [];
      let n = 0, m = 0, last = null;
      for (let i = 0; i < own.length; i++) {
        const q = own[i];
        if (!last || Math.hypot(q.x - last.x, q.z - last.z) > 110) {
          last = q;
          CUT.stand(q);
          await S.buildNow(q.x, q.z);
          for (let j = 0; j < 3; j++) await new Promise(requestAnimationFrame);
          const reach = Math.max(...S.pieces.filter((p) => p.loft).map((p) => Math.hypot(p.x - q.x, p.z - q.z)));
          const w = own.filter((o) => { const e = Math.hypot(o.x - q.x, o.z - q.z); return e > 400 && e < Math.min(1000, reach - 60) && CUT.piece(o).loft; });
          for (let j = 0; j < w.length; j += every) {
            m++;
            if (!CUT.open(w[j])) far.push([w[j].i, Math.round(w[j].x), Math.round(w[j].z)]);
          }
        }
        n++;
        if (!CUT.open(q)) near.push([q.i, Math.round(q.x), Math.round(q.z)]);
      }
      return { n, m, near, far };
    }, [k, Number(process.env.EVERY ?? 9)]);
    bad += r.near.length + r.far.length;
    say(names[k], `near: ${r.n} sections, closed ${r.near.length}; far: ${r.m} samples, closed ${r.far.length}`, JSON.stringify(r.near.slice(0, 12)), JSON.stringify(r.far.slice(0, 12)));
  }
}
say(bad ? `WRONG ${bad}` : 'ok', 'page errors', errs.length, errs.slice(0, 3));
await b.close();
process.exit(bad ? 1 : 0);
