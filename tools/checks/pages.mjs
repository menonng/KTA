// A static server that answers like Cloudflare Pages: text types compressed on the way out, other
// files sent as they are, ETag / 304 on every file, the build's own _headers applied. Load times
// and download sizes measured against `vite preview` (nothing compressed, no rules) say little.
//   node pages.mjs <build folder> <port>          plain HTTP/1.1 (six requests at a time in a browser)
//   H2=1 node pages.mjs <build folder> <port>     HTTP/2 over TLS with a throwaway certificate, as deployed
import http from 'node:http';
import http2 from 'node:http2';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';

const [ROOT, PORT] = process.argv.slice(2);
const root = path.resolve(ROOT);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8',
};
// (what Cloudflare compresses by default, of the types a build holds; .bin, .binz, .ktx2 and .glb are not in it)
const SQUEEZED = /^(text\/|application\/(javascript|json|wasm)|image\/svg)/;

const rules = [];
const rf = path.join(root, '_headers');
if (fs.existsSync(rf))
  for (const line of fs.readFileSync(rf, 'utf8').split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (/^\S/.test(line)) rules.push({ re: new RegExp(`^${line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`), set: [] });
    else {
      const i = line.indexOf(':');
      rules.at(-1).set.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }

const cache = new Map();
const load = (file) => {
  let e = cache.get(file);
  if (!e) {
    const raw = fs.readFileSync(file);
    const type = TYPES[path.extname(file)] ?? 'application/octet-stream';
    const br = SQUEEZED.test(type) && raw.length > 48 ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }) : null;
    cache.set(file, (e = { type, body: br ?? raw, br: !!br, etag: `"${createHash('md5').update(raw).digest('hex')}"` }));
  }
  return e;
};

const answer = (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, url.endsWith('/') ? `${url}index.html` : url);
  if (!file.startsWith(root) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return void res.writeHead(404).end();
  const e = load(file);
  const h = { 'Content-Type': e.type, 'Cache-Control': 'public, max-age=0, must-revalidate', ETag: e.etag };
  for (const r of rules) if (r.re.test(url)) for (const [k, v] of r.set) h[k] = v;
  if (req.headers['if-none-match'] === e.etag) return void res.writeHead(304, h).end();
  if (e.br) h['Content-Encoding'] = 'br';
  h['Content-Length'] = e.body.length;
  res.writeHead(200, h).end(e.body);
};

let server;
if (process.env.H2) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'kta-tls-'));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=127.0.0.1', '-keyout', path.join(d, 'k'), '-out', path.join(d, 'c')], { stdio: 'ignore' });
  // (Node refuses further files on a connection once 10 MB wait to go out; the start asks for more at once)
  server = http2.createSecureServer({ maxSessionMemory: 1024, key: fs.readFileSync(path.join(d, 'k')), cert: fs.readFileSync(path.join(d, 'c')) }, answer);
} else server = http.createServer(answer);
server.listen(Number(PORT), '127.0.0.1', () => console.log(`pages: ${root} on ${PORT}`));
