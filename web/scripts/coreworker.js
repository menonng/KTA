// Fetches and unpacks pieces of the core's baked state (scripts/bakecore.mjs), several of these at once. Started by
// index.html itself, before the game's own script is in. In: [[index, url, length], …] and the byte length of a whole piece.
self.onmessage = async ({ data: [list, piece] }) => {
  const one = async ([index, url, length]) => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    const from = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    if (from.length !== length) throw new Error(`${url}: ${from.length} bytes of ${length}`);
    const q = length >> 2, words = new Uint32Array(q), b = from.subarray(q), c = from.subarray(2 * q), d = from.subarray(3 * q);
    for (let i = 0; i < q; i++) words[i] = from[i] | (b[i] << 8) | (c[i] << 16) | (d[i] << 24);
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
