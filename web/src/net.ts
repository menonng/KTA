// Binary assets stored gzip-compressed (*.binz): the static host serves them as they are,
// the browser inflates them. A server that already sent them decoded (Content-Encoding)
// hands over plain bytes, recognised by the missing gzip magic number.
export async function fetchBinz(url: string): Promise<ArrayBuffer> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const buf = await r.arrayBuffer();
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf;
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(ds).arrayBuffer();
}
