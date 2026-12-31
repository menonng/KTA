// The geometry of the planned stations made at build time, one file a station for ?baked
// (web/src/render/stationbaked.ts), from the same drawing the page does, run in Node.
//
//   node tools/checks/stationbake.mjs [out folder]      (cd web && npm ci, cd tools/asset-pipeline && npm ci first)
//
// Default folder: web/public/data/stations/baked (not committed). KEYS=hongik,…: these only.
// TIMES=1: builds each three times and prints what each part of the drawing costs. Each line: the
// meshes, vertices, bytes as the page makes them, and the file's size.
process.env.ENTRY = 'stationbake.entry.ts';
process.env.HALLS = '0';
const path = await import('node:path'), { fileURLToPath } = await import('node:url');
const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web');
process.argv[3] = process.argv[2] ?? `${web}/public/data/stations/baked`;
process.argv[2] = 'all';
process.argv[4] = `${web}/public/data/stations`;
await import('./stationhalls.mjs');
