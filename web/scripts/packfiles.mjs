// Vite plugin: the files the start waits for, made ready for the wire at build time.
//
// Cloudflare Pages compresses text and wasm on the way out but sends .bin and .glb as they are,
// and everything with a fixed name is asked for again on every visit. So the build puts a copy of
// these files under assets/ with a content hash in the name (cached for a year, public/_headers):
//   - a tiled region's tiles joined into the one container the core reads, gzipped (155 requests -> 1);
//   - binary files that gzip makes at least 12 % smaller, gzipped (*.binz, inflated by src/net.ts);
//   - the plans of the stations that are ready, joined (their list on the first line, then one JSON array);
//   - the other files the first frame waits for, as they are.
// The game asks for all of them by their name under public/ (src/net.ts `packed`); the table
// written into index.html says where the copy is. The dev server has no table and serves public/ itself. The
// originals stay in the build: a lighter map (?tiles=N) still reads single tiles.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

/** Copied under a hashed name (gzipped when that pays) because the first frame waits for them. */
const START = [
  'data/world.json', 'data/seoul.signs.json', 'data/seoul.terrain.bin',
  'data/seoul.realuse.json', 'data/seoul.streams.json', 'data/seoul.stops.json',
  'data/seoul.complexes.json', 'data/seoul.uses.json', 'data/seoul.campus.json', 'data/seoul.facades.json', 'data/seoul.fronts.json',
  'models/people.json', 'models/people.binz', 'models/people_anim.binz', 'models/vehicles.glb',
  'textures/walls_albedo.ktx2', 'textures/walls_normal.ktx2', 'textures/walls2_albedo.ktx2', 'textures/walls2_normal.ktx2', 'textures/ground_albedo.ktx2', 'textures/ground_normal.ktx2',
  'textures/person_hero_c_lo.ktx2', 'textures/person_hero_n_lo.ktx2',
];
/** Asked for by index.html itself, before the program is in: what the core needs to begin. */
const FIRST = ['data/world.json', 'data/seoul.map', 'data/seoul.terrain.bin', 'data/seoul.signs.json', 'data/stations.txt', 'data/seoul.streams.json', 'data/seoul.realuse.json'];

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
  let pub = '', build = false;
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
      build = c.command === 'build';
    },
    buildStart() {
      if (!build || files.size) return;
      for (const f of readdirSync(join(pub, 'data'))) {
        const m = /^(\w+)\.tiles\.json$/.exec(f);
        if (m) put(`data/${m[1]}.map`, container(pub, `data/${f}`), true);
      }
      const plans = join(pub, 'data/stations');
      if (existsSync(join(plans, 'index.json'))) {
        const list = JSON.parse(readFileSync(join(plans, 'index.json'), 'utf8'));
        const have = list.filter((s) => s.ready && existsSync(join(plans, `${s.key}.json`))).map((s) => readFileSync(join(plans, `${s.key}.json`), 'utf8'));
        put('data/stations.txt', Buffer.from(`${JSON.stringify(list)}\n[${have.join(',')}]`), false);
      }
      // (text goes out compressed anyway, and better than gzip)
      for (const f of START) if (existsSync(join(pub, f))) put(f, readFileSync(join(pub, f)), /\.(bin|glb)$/.test(f));
      for (const f of readdirSync(join(pub, 'models'))) if (f.endsWith('.glb') && !table[`models/${f}`]) put(`models/${f}`, readFileSync(join(pub, 'models', f)), 'only');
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
        const js = `window.__packed = ${JSON.stringify(table)}; for (const f of ${JSON.stringify(all)}) if (f !== ${JSON.stringify(table['data/seoul.map'])} || !/[?&]tiles=/.test(location.search)) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', crossOrigin: 'anonymous', href: './' + f }));`;
        return [{ tag: 'script', children: js, injectTo: 'head-prepend' }];
      },
    },
  };
}
