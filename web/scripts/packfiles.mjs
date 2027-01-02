// Vite plugin: the files the start waits for, made ready for the wire at build time.
//
// Cloudflare Pages compresses text and wasm on the way out but sends .bin and .glb as they are,
// and everything with a fixed name is asked for again on every visit. So the build puts a copy of
// these files under assets/ with a content hash in the name (cached for a year, public/_headers):
//   - a tiled region's tiles joined into the one container the core reads, gzipped (155 requests -> 1);
//   - binary files that gzip makes at least 12 % smaller, gzipped (*.binz, inflated by src/net.ts);
//   - the plans of the stations that are ready, joined (their list on the first line, then one JSON array);
//   - the other files the first frame waits for, as they are.
//   - the core's state after its set-up, in pieces (bakecore.mjs), fetched by workers index.html starts.
// The game asks for all of them by their name under public/ (src/net.ts `packed`); the table
// written into index.html says where the copy is. The dev server has no table and serves public/ itself. The
// originals stay in the build: a lighter map (?tiles=N) still reads single tiles.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { bakeCore, PIECE } from './bakecore.mjs';

/** Copied under a hashed name (gzipped when that pays) because the first frame waits for them. */
const START = [
  'data/world.json', 'data/seoul.signs.json', 'data/seoul.terrain.bin', 'data/puffs.bin',
  'data/seoul.realuse.json', 'data/seoul.streams.json', 'data/seoul.stops.json',
  'data/seoul.complexes.json', 'data/seoul.uses.json', 'data/seoul.campus.json', 'data/seoul.facades.json', 'data/seoul.fronts.json',
  'models/people.json', 'models/people.binz', 'models/people_anim.binz', 'models/vehicles.glb',
  'textures/walls_albedo.ktx2', 'textures/walls_normal.ktx2', 'textures/walls2_albedo.ktx2', 'textures/walls2_normal.ktx2', 'textures/ground_albedo.ktx2', 'textures/ground_normal.ktx2',
  'textures/person_hero_c_lo.ktx2', 'textures/person_hero_n_lo.ktx2',
];
/** Asked for by index.html itself, before the program is in: what the core needs to begin. */
const FIRST = ['data/world.json', 'data/seoul.map', 'data/seoul.terrain.bin', 'data/seoul.signs.json', 'data/stations.txt', 'data/seoul.streams.json', 'data/seoul.realuse.json'];

/** What in the address makes the start set the core up by itself. */
const OTHER = '/[?&](tiles|map|flat|nocore|noplans|allplans|baked|nostreams|nouses|nocampus)\\b/';

/** "KTAM", tile count, byte length of each tile, the tiles (crates/kta-core/src/data.rs MULTI). */
function container(pub, manifest) {
  const parts = JSON.parse(readFileSync(join(pub, manifest), 'utf8')).tiles.map((t) => readFileSync(join(pub, 'data', t.file)));
  const head = Buffer.alloc(8 + 4 * parts.length);
  head.write('KTAM', 0, 'latin1');
  head.writeUInt32LE(parts.length, 4);
  parts.forEach((p, i) => head.writeUInt32LE(p.length, 8 + 4 * i));
  return Buffer.concat([head, ...parts]);
}

export function packFiles() {
  let pub = '', web = '', build = false, core = null;
  const table = {}, files = new Map();
  const put = (name, raw, squeeze) => {
    const gz = squeeze ? gzipSync(raw, { level: 9 }) : null;
    const zip = gz !== null && gz.length < raw.length * 0.88;
    if (squeeze === 'only' && !zip) return;
    const body = zip ? gz : raw;
    const ext = extname(name);
    const hash = createHash('sha256').update(body).digest('base64url').slice(0, 8);
    const fileName = `assets/${basename(name, ext)}-${hash}${zip ? '.binz' : ext}`;
    table[name] = fileName;
    files.set(fileName, body);
  };
  return {
    name: 'kta-pack-files',
    configResolved(c) {
      pub = c.publicDir;
      web = c.root;
      build = c.command === 'build';
    },
    async buildStart() {
      if (!build || files.size) return;
      for (const f of readdirSync(join(pub, 'data'))) {
        const m = /^(\w+)\.tiles\.json$/.exec(f);
        if (!m) continue;
        const map = container(pub, `data/${f}`);
        put(`data/${m[1]}.map`, map, true);
        if (m[1] === 'seoul' && !process.env.NO_CORE) core = { map };
      }
      const plans = join(pub, 'data/stations');
      if (existsSync(join(plans, 'index.json'))) {
        const list = JSON.parse(readFileSync(join(plans, 'index.json'), 'utf8'));
        const have = list.filter((s) => s.ready && existsSync(join(plans, `${s.key}.json`))).map((s) => readFileSync(join(plans, `${s.key}.json`), 'utf8'));
        if (core) core.plans = have.length ? `[${have.join(',')}]` : '';
        put('data/stations.txt', Buffer.from(`${JSON.stringify(list)}\n[${have.join(',')}]`), false);
      }
      // (text goes out compressed anyway, and better than gzip)
      for (const f of START) if (existsSync(join(pub, f))) put(f, readFileSync(join(pub, f)), /\.(bin|glb)$/.test(f));
      for (const f of readdirSync(join(pub, 'models'))) if (f.endsWith('.glb') && !table[`models/${f}`]) put(`models/${f}`, readFileSync(join(pub, 'models', f)), 'only');
    },
    async buildEnd(err) {
      if (err || !core || core.pieces) return;
      const t = Date.now(), b = await bakeCore({ web, id: 'seoul', map: core.map, plans: core.plans ?? '' }).catch((e) => void this.warn(`no core state: ${e?.stack ?? e}`));
      if (!b) return void (core = null); // (the game sets itself up as it did before)
      const name = (head, body, ext) => `assets/${head}-${createHash('sha256').update(body).digest('base64url').slice(0, 8)}${ext}`;
      const list = b.pieces.map(([i, z]) => {
        const f = name(`core${i}`, z, '.binz');
        files.set(f, z);
        return [i, f, Math.min(PIECE, b.bytes - i * PIECE)];
      });
      const js = readFileSync(join(web, 'scripts/coreworker.js')), worker = name('coreworker', js, '.js');
      files.set(worker, js);
      core = { ptr: b.ptr, bytes: b.bytes, people: b.people, folded: b.folded, pieces: list, worker };
      console.log(`core state: ${(b.bytes / 1e6).toFixed(0)} MB in ${list.length} pieces, ${(b.pieces.reduce((n, p) => n + p[1].length, 0) / 1e6).toFixed(0)} MB packed, ${((Date.now() - t) / 1000).toFixed(0)} s`);
    },
    generateBundle() {
      for (const [fileName, source] of files) this.emitFile({ type: 'asset', fileName, source });
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html;
        const wasm = Object.keys(ctx.bundle).find((f) => /kta_wasm_bg-[^/]*\.wasm$/.test(f));
        const all = [wasm, ...FIRST.map((f) => table[f])].filter(Boolean);
        // (a lighter test map does not read the whole one)
        const js = `window.__packed = ${JSON.stringify(table)}; for (const f of ${JSON.stringify(all)}) if (f !== ${JSON.stringify(table['data/seoul.map'])} || !window.__core && !/[?&]tiles=/.test(location.search)) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: './' + f }));`;
        // The baked core (src/corestate.ts): unless the address asks for another map or another set-up.
        const baked = core?.pieces ? `if (!${OTHER}.test(location.search) && window.Worker && window.DecompressionStream) {
  const c = ${JSON.stringify(core)}, k = window.__core = { ptr: c.ptr, bytes: c.bytes, people: c.people, folded: c.folded, pieces: c.pieces.length, got: [] };
  const n = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 2)), say = (m) => (k.got.push(m), k.tell?.());
  for (let i = 0; i < n; i++) {
    const w = new Worker('./' + c.worker);
    w.onmessage = (e) => say(e.data);
    w.onerror = (e) => say(e.message || 'worker failed');
    w.postMessage([c.pieces.filter((_, j) => j % n === i).map(([p, f, l]) => [p, new URL('./' + f, location.href).href, l]), ${PIECE}]);
  }
}` : '';
        return [{ tag: 'script', children: `${baked}\n${js}`, injectTo: 'head-prepend' }];
      },
    },
  };
}
