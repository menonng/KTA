// Fetches and unpacks pieces of the core's baked state (scripts/bakecore.mjs), several of these at once. Started by
// index.html itself, before the game's own script is in. In: [[index, url, length], …] and the byte length of a whole piece.
self.onmessage = async ({ data: [list, piece] }) => {
  const one = async ([index, url, length]) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const from = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const q = length >> 2, h = Math.ceil(q / 16384);
    if (from.length !== h + length) throw new Error(`${url}: ${from.length} bytes of ${h + length}`);
    // (the steps of its blocks, then the four byte planes: scripts/bakecore.mjs `planes`)
    const words = new Uint32Array(q), a = from.subarray(h), b = a.subarray(q), c = a.subarray(2 * q), d = a.subarray(3 * q);
    for (let k = 0; k < h; k++) {
      const s = from[k], i0 = k * 16384, i1 = Math.min(q, i0 + 16384), is = s ? i0 + s : i1;
      for (let i = i0; i < is; i++) words[i] = a[i] | (b[i] << 8) | (c[i] << 16) | (d[i] << 24);
      for (let i = is; i < i1; i++) words[i] = (a[i] | (b[i] << 8) | (c[i] << 16) | (d[i] << 24)) + words[i - s];
    }
    postMessage([index * piece, words.buffer], [words.buffer]);
  };
  try {
    // (the network works on two while one is being unpacked)
    const left = [...list], lane = async () => { while (left.length) await one(left.shift()); };
    await Promise.all([lane(), lane()]);
  } catch (e) {
    postMessage(String(e));
  }
  close();
};
