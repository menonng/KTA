// The checks of signcheck.mjs (bundled and run in Node; see there).
import { Game, GameBoot, initSync } from '../../web/src/wasm/kta_wasm.js';
import { loadTerrain, setTerrain, terrainForCore, setCorePad, setCoreWallPad } from '../../web/src/render/terrain';
import { buildSigns, SignView, type SignAtlas } from '../../web/src/render/signs';
import { surveyedLooks, type FillSign } from '../../web/src/render/signfill';
import { look, walls, type Bld, type Look, type Wall } from '../../web/src/render/kit/facade';
import { BLD_HEAD, storeysAt, storeyY } from '../../web/src/render/storey';
import { fromDoor, garageStep, garageWidth, groundClass, groundPlanAt, groundWin, isLobby } from '../../web/src/render/groundfloor';
import { FACADE_ROWS, loadFacadeTable } from '../../web/src/render/facadetable';

interface Env { ix: number; iz: number; r: number; env: Record<string, string | undefined>; readFile(f: string): Uint8Array }
interface House extends Bld { lk: Look; w: Wall[]; road: number[]; used: boolean; cls: string; housing: boolean; forbidden: boolean; may: boolean; x0: number; z0: number; x1: number; z1: number }

const inPoly = (x: number, z: number, p: ArrayLike<number>) => {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
  return c;
};

export async function run(e: Env): Promise<number> {
  const json = (f: string) => JSON.parse(new TextDecoder().decode(e.readFile(`public/data/${f}`)));
  initSync({ module: e.readFile('src/wasm/kta_wasm_bg.wasm') });
  // ---- the map, as main.ts loadRegion packs it
  const man = json('seoul.tiles.json') as { origin: [number, number]; tiles: { file: string; ix: number; iz: number }[] };
  const parts = man.tiles.filter((t) => Math.max(Math.abs(t.ix - e.ix), Math.abs(t.iz - e.iz)) <= e.r).map((t) => e.readFile(`public/data/${t.file}`));
  const bin = new Uint8Array(8 + 4 * parts.length + parts.reduce((a, b) => a + b.length, 0));
  const dv = new DataView(bin.buffer);
  bin.set([0x4b, 0x54, 0x41, 0x4d]);
  dv.setUint32(4, parts.length, true);
  let o = 8 + 4 * parts.length;
  parts.forEach((b, i) => (dv.setUint32(8 + 4 * i, b.length, true), bin.set(b, o), (o += b.length)));
  const gb = new GameBoot(bin, 20261127, 0);
  const td = (await loadTerrain('data/seoul.terrain.bin'))!;
  gb.set_land(...terrainForCore(td));
  // (REAL=off: without the buildings' real uses, as the game was before them)
  const real = (json('seoul.realuse.json') as { flat: number[] }).flat;
  if (e.env.REAL !== 'off') console.log(`real uses found by ${gb.set_real_uses(new Float32Array(real))} buildings`);
  while (!gb.step());
  const game: Game = gb.finish();
  setTerrain(td);
  game.set_terrain(...terrainForCore(td));
  setCorePad((x, z) => game.pad_of(x, z));
  setCoreWallPad((x, z) => game.pad_at(x, z));

  // ---- the layer, through the game's loading order
  const atlas = json('seoul.signs.json') as SignAtlas;
  const uses = json('seoul.uses.json') as { restyle: number[] };
  const complexes = (json('seoul.complexes.json') as { flat: number[] }).flat, campus = (json('seoul.campus.json') as { flat: number[] }).flat;
  const toXZ = (la: number, lo: number): [number, number] => [(lo - man.origin[1]) * 111320 * Math.cos((man.origin[0] * Math.PI) / 180), (man.origin[0] - la) * 110574];
  const t0 = performance.now();
  game.settle_signs(new Float32Array(complexes), new Float32Array(uses.restyle), new Float32Array(campus));
  console.log(`settling the signs for the overlays: ${(performance.now() - t0).toFixed(0)} ms`);
  const list = SignView.all(game.signs());
  const layer = buildSigns(atlas, list, { value: 0 });
  layer.setBuildings(game, surveyedLooks(json('seoul.facades.json'), toXZ));
  const keys = layer.keys();
  const id = (s: FillSign) => `${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)},${s.w.toFixed(2)},${s.h.toFixed(2)},${s.label}`;
  const snap = () => new Map(keys.map((k) => [k, new Set(layer.placed(k).map(id))]));
  type Snap = ReturnType<typeof snap>;
  const diff = (a: Snap, b: Snap) => {
    let gone = 0, came = 0, cells = 0;
    for (const [k, s] of a) {
      const t = b.get(k)!;
      const g = [...s].filter((x) => !t.has(x)).length, c = [...t].filter((x) => !s.has(x)).length;
      (gone += g), (came += c), (cells += g || c ? 1 : 0);
    }
    return { gone, came, cells };
  };
  const steps: { name: string; gone: number; came: number; cells: number }[] = [];
  const took: number[] = [];
  for (const k of keys) {
    const t0 = performance.now();
    layer.placed(k);
    took.push(performance.now() - t0);
  }
  took.sort((a, b) => a - b);
  console.log(`planning a 128 m cell (ms): median ${took[took.length >> 1].toFixed(1)}, p95 ${took[Math.floor(took.length * 0.95)].toFixed(1)}, most ${took[took.length - 1].toFixed(1)}`);
  let was = snap();
  // (each time the buildings are read again, as if their cells had been dropped and came back)
  const then = (name: string) => {
    layer.setBuildings(game);
    const now = snap();
    steps.push({ name, ...diff(was, now) });
    was = now;
  };
  keys.reverse();
  then('built from the other end');
  game.set_complexes(new Float32Array(complexes));
  then('apartment complexes in');
  game.set_uses(new Float32Array(uses.restyle));
  then('uses in (churches, hospitals ...)');
  game.set_campus(new Float32Array(campus));
  then('campuses in');
  await loadFacadeTable(game, 'seoul', toXZ);
  then('surveyed facades in');

  // ---- a walk through the layer: every cell built within 150 m of the walker at every step,
  // and nothing in it replaced while he goes there, stands and comes back
  {
    const [kx, kz] = keys.map((k) => k.split(',').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[keys.length >> 1];
    const x = (kx + 0.5) * 128, z = (kz + 0.5) * 128;
    if (e.env.RADIUS) layer.radius = +e.env.RADIUS; // (to see the check fail)
    layer.update(x - 900, z, Infinity);
    const built = new Map<string, number>();
    let changed = 0, late = 0, slow = 0;
    const walk = (px: number) => {
      const t0 = performance.now();
      layer.update(px, z);
      slow = Math.max(slow, performance.now() - t0);
      for (const o of layer.group.children) {
        const c = (o as { boundingSphere?: { center: { x: number; z: number } } }).boundingSphere?.center ?? o.position;
        const near = Math.hypot(c.x - px, c.z - z) < 250;
        if (near && !built.has(o.uuid) && px > x - 890) late++;
        built.set(o.uuid, 1);
      }
    };
    const a = new Set<string>();
    for (let q = -900; q <= 0; q += 0.5) walk(x + q);
    for (const o of layer.group.children) a.add(o.uuid);
    for (let q = 0; q < 300; q++) walk(x);
    const b = new Set(layer.group.children.map((o) => o.uuid));
    for (const u of a) if (!b.has(u)) changed++;
    for (let q = 0; q <= 900; q += 0.5) walk(x - q);
    console.log(`walk of 900 m there and back: cells that came within 250 m of the walker ${late} of ${built.size} meshes, meshes replaced while he stood ${changed}, slowest call ${slow.toFixed(1)} ms`);
    steps.push({ name: 'walking', gone: changed, came: late, cells: 0 });
  }

  // ---- the buildings as they end up
  const houses: House[] = [];
  const storeys = [0, 0];
  const grid = new Map<string, House[]>();
  const cs = game.ground_cell_size();
  const seen = new Set<string>();
  for (const k of keys) {
    const [ix, iz] = k.split(',').map(Number);
    // (a building is filed by its first corner: the longest reach over from the next cell)
    for (const dx of [-150, 278]) for (const dz of [-150, 278]) seen.add(`${Math.floor((ix * 128 + dx) / cs)},${Math.floor((iz * 128 + dz) / cs)}`);
    seen.add(`${Math.floor(((ix + 0.5) * 128) / cs)},${Math.floor(((iz + 0.5) * 128) / cs)}`);
  }
  for (const k of seen) {
    const [cx, cz] = k.split(',').map(Number);
    const d = game.facade_cell(cx, cz), rd = game.wall_roads(cx, cz);
    for (let i = 0, q = 0; i < d.length; ) {
      const n = d[i + 1], seed = d[i + 3], levels = d[i + 6];
      const b = { id: d[i], n, h: d[i + 2], seed, zone: Math.floor(seed / 8192), kind: d[i + 4], style: d[i + 5], pts: new Float32Array(n * 2), shop: new Uint8Array(n), cx: 0, cz: 0, r: 0, road: [], used: false } as unknown as House;
      Object.assign(b, storeysAt(d, i), { gf: groundPlanAt(d, i) });
      i += BLD_HEAD;
      for (let j = 0; j < n; j++, i += 3) (b.pts[j * 2] = d[i]), (b.pts[j * 2 + 1] = d[i + 1]), (b.shop[j] = d[i + 2]), b.road.push(rd[q++] & 7);
      const xs = [...b.pts].filter((_, j) => !(j & 1)), zs = [...b.pts].filter((_, j) => j & 1);
      (b.x0 = Math.min(...xs)), (b.x1 = Math.max(...xs)), (b.z0 = Math.min(...zs)), (b.z1 = Math.max(...zs));
      b.lk = look(b);
      b.w = walls(b);
      // (rows of storeys the layers draw, as kta_core::storey::drawn counts them)
      let rows = 1;
      while (storeyY(b.lk, rows + 0.3) < b.lk.fH - 0.9) rows++;
      storeys[rows === levels ? 0 : 1]++;
      houses.push(b);
      for (let gx = Math.floor((b.x0 - 3) / 32); gx <= Math.floor((b.x1 + 3) / 32); gx++)
        for (let gz = Math.floor((b.z0 - 3) / 32); gz <= Math.floor((b.z1 + 3) / 32); gz++) {
          const g = `${gx},${gz}`;
          (grid.get(g) ?? grid.set(g, []).get(g)!).push(b);
        }
    }
  }
  console.log(`storeys drawn as the map counts them: ${storeys[0]} of ${storeys[0] + storeys[1]} buildings`);
  const at = (x: number, z: number) => grid.get(`${Math.floor(x / 32)},${Math.floor(z / 32)}`) ?? [];
  const bare = new Set<House>();
  for (let k = 0; k < uses.restyle.length; k += 4) for (const b of at(uses.restyle[k], uses.restyle[k + 1])) if (inPoly(uses.restyle[k], uses.restyle[k + 1], b.pts)) ((b.used = true), uses.restyle[k + 3] & 1 && bare.add(b));
  // (kta_core::realuse::class: below 30 no place of trade; `shut` never a shop, whatever the map has)
  const realOf = new Map<House, number>();
  for (let k = 0; k < real.length; k += 3) for (const b of at(real[k], real[k + 1])) if (!realOf.has(b) && inPoly(real[k], real[k + 1], b.pts)) realOf.set(b, real[k + 2]);
  const shutUse = (c: number) => (c >= 1 && c <= 7) || c === 10 || c === 13 || c === 14 || c === 16 || c === 17 || c === 19;
  for (const b of houses) {
    const shop = b.shop.includes(1), main = b.road.includes(3);
    b.housing = b.kind === 1 || b.kind === 5;
    b.cls = b.kind === 5 ? 'apartment block' : b.zone === 6 ? 'school' : b.zone === 7 ? 'university' : b.used ? (bare.has(b) ? 'church, hall, hospital (own building)' : 'hospital, hotel, church in a block') : b.kind === 3 ? 'government, public' : b.kind === 4 ? 'station, transport'
      : b.kind === 7 ? 'warehouse, factory' : b.kind === 6 ? 'office building' : b.kind === 1 ? `${b.h > 9 && b.h < 21 ? 'villa' : 'house'}, ${main ? 'main road' : 'alley'}${shop ? ', shop below' : ''}` : `${b.kind === 2 ? 'commercial' : 'other'}, ${main ? 'main road' : 'back street'}${shop ? '' : ', no shop'}`;
    b.forbidden = b.kind === 7 || b.kind === 3 || b.kind === 4 || b.kind === 5 || b.zone === 6 || b.zone === 7 || bare.has(b) || (b.kind === 1 && !shop);
    const use = realOf.get(b) ?? 0;
    if (use > 0 && use < 30) b.forbidden = true;
    // (a shop the map itself has in a public building or a house stays)
    b.may = (b.kind === 7 || b.kind === 3 || b.kind === 4 || b.kind === 1) && b.zone < 6 && !bare.has(b) && !shutUse(use);
  }

  // ---- every sign against its wall
  const F = { forbidden: 0, blank: 0, hidden: 0, floating: 0, edge: 0, top: 0, windows: 0, overlap: 0, ground: 0, plan: 0, front: 0 };
  const eg: Record<string, string[]> = {};
  const fault = (k: keyof typeof F, s: FillSign, b?: House) => {
    F[k]++;
    if ((eg[k] ??= []).length < 6) eg[k].push(`(${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}) ${s.vertical ? 'blade' : `${s.w.toFixed(1)}x${s.h.toFixed(1)}`} ${s.fill ? 'added' : 'map'} ${atlas.signs[s.label]?.st} "${atlas.signs[s.label]?.t.slice(0, 12)}"${b ? ` on ${b.cls} h${b.h.toFixed(1)} zone${b.zone} floor ${b.lk.floorH.toFixed(2)}` : ''}`);
  };
  // (a shop front on a building that is none: the walk-in shops and the shop's kit go by it)
  for (const b of houses) if (shutUse(realOf.get(b) ?? 0) && b.shop.includes(1)) (F.front++, (eg.front ??= []).length < 6 && eg.front.push(`(${b.pts[0].toFixed(0)}, ${b.pts[1].toFixed(0)}) ${b.cls}`));
  const T = new Map<string, number[]>(); // buildings, ground map, upper map, upper added, blades, roofs
  const row = (c: string) => T.get(c) ?? T.set(c, [0, 0, 0, 0, 0, 0, 0]).get(c)!;
  for (const b of houses) row(b.cls)[0]++;
  const on = new Map<Wall, { s: FillSign; a0: number; a1: number; y0: number; y1: number; blade: boolean }[]>();
  const signed = new Set<House>();
  // boards that cover a whole row of windows at u (two boxes one on the other): all the signs first
  const all: FillSign[] = keys.flatMap((k) => layer.placed(k));
  const by = new Map<string, FillSign[]>();
  for (const s of all) (by.get(`${Math.floor(s.x / 32)},${Math.floor(s.z / 32)}`) ?? by.set(`${Math.floor(s.x / 32)},${Math.floor(s.z / 32)}`, []).get(`${Math.floor(s.x / 32)},${Math.floor(s.z / 32)}`)!).push(s);
  const boarded = (_b: House, w: Wall, y0: number, y1: number, u: number) => {
    const x = w.ax + ((w.bx - w.ax) * u) / w.len, z = w.az + ((w.bz - w.az) * u) / w.len;
    let lo = 99, hi = 0;
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) for (const s of by.get(`${Math.floor(x / 32) + gx},${Math.floor(z / 32) + gz}`) ?? []) if (s.fill === 1 && !s.vertical && Math.hypot(s.x - x, s.z - z) < 0.6 && s.y + s.h / 2 > y0 && s.y - s.h / 2 < y1) (lo = Math.min(lo, s.y - s.h / 2)), (hi = Math.max(hi, s.y + s.h / 2));
    return lo < y0 + 0.02 && hi > y1 - 0.02;
  };
  /** What stands on the ground floor of a wall with no shop: runs along u and heights. */
  const groundItems = (b: House, w: Wall) => {
    const c = groundClass(b.gf, w.i, w.shop), W = b.lk.colW, out: { a: number; c: number; y0: number; y1: number; what: string }[] = [];
    if (!c || FACADE_ROWS.has(b.id)) return out;
    for (let k = Math.max(0, Math.floor(w.u0 / W)); k <= Math.floor(w.u1 / W); k++) {
      const g = groundWin(b, b.lk, c, k), m = (k + 0.5) * W;
      if (g) out.push({ a: m - (g.w * W) / 2, c: m + (g.w * W) / 2, y0: g.sill, y1: g.sill + g.h, what: g.lobby ? 'lobby' : 'window' });
    }
    if (c === 3) {
      const m = (b.gf.bay + 0.5) * W, g = garageStep(b.gf);
      out.push({ a: m - (isLobby(b.gf) ? 1 : 0.66), c: m + (isLobby(b.gf) ? 1 : 0.66), y0: 0, y1: isLobby(b.gf) ? 2.26 : 2.74, what: 'door' });
      if (g) out.push({ a: m + g * W - garageWidth(b.seed) / 2, c: m + g * W + garageWidth(b.seed) / 2, y0: 0, y1: 2.55, what: 'shutter' });
    }
    return out;
  };
  const LIST = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.LIST;
  // ---- the ground floors themselves: every entrance and shutter whole in its wall, nothing over another
  const gt = new Map<string, number[]>(); // buildings with a plan, entrance, lobby, shutter, windows, bare street walls, street walls
  for (const b of houses) {
    if (!b.gf.on || FACADE_ROWS.has(b.id)) continue;
    const v = gt.get(b.cls) ?? gt.set(b.cls, [0, 0, 0, 0, 0, 0, 0]).get(b.cls)!;
    v[0]++;
    for (const w of b.w) {
      const it = groundItems(b, w), c = groundClass(b.gf, w.i, w.shop);
      if (c === 3) v[isLobby(b.gf) ? 2 : 1]++, garageStep(b.gf) && v[3]++;
      v[4] += it.filter((q) => q.what === 'window').length;
      if (c > 1 && w.len > 3.2) v[6]++, it.length || v[5]++;
      for (const q of it) {
        const cut = (q.what === 'door' || q.what === 'shutter') && (q.a < w.u0 || q.c > w.u1);
        const over = it.some((o) => o !== q && q.what !== 'lobby' && o.what !== 'lobby' && Math.min(o.c, q.c) - Math.max(o.a, q.a) > 0.01 && Math.min(o.y1, q.y1) - Math.max(o.y0, q.y0) > 0.01);
        if (cut || over || q.y1 > b.h) {
          F.plan++;
          if ((eg.plan ??= []).length < 8) eg.plan.push(`${q.what} ${cut ? 'cut by the wall end' : over ? 'over another' : 'over the roof'} at ${w.ax.toFixed(1)}, ${w.az.toFixed(1)} u ${q.a.toFixed(2)}..${q.c.toFixed(2)} of ${w.u0.toFixed(2)}..${w.u1.toFixed(2)} ${b.cls} zone ${b.zone} h ${b.h.toFixed(1)}`);
        }
      }
      if (c === 3 && fromDoor(b.gf, b.gf.bay) !== 0) F.plan++;
      // LIST=<part of a class name>: the walls with an entrance, for a picture of one
      if (c === 3 && LIST && b.cls.includes(LIST)) {
        const m = (b.gf.bay + 0.5) * b.lk.colW, x = w.ax + ((w.bx - w.ax) * m) / w.len, z = w.az + ((w.bz - w.az) * m) / w.len;
        console.log(`entrance ${b.cls}: door ${x.toFixed(1)}, ${z.toFixed(1)} facing ${w.nx.toFixed(2)}, ${w.nz.toFixed(2)} wall ${w.len.toFixed(1)} m, h ${b.h.toFixed(1)}, ${isLobby(b.gf) ? 'lobby' : garageStep(b.gf) ? 'shutter' : 'door'}, road ${b.road[w.i]}`);
      }
    }
  }
  let total = 0;
  for (const k of keys)
    for (const s of layer.placed(k)) {
      const st = atlas.signs[s.label]?.st;
      if (!atlas.signs[s.label] || st === 'exit' || st === 'board' || s.mount === 3 || s.mount === 6) continue;
      total++;
      const across = s.vertical || s.mount === 4;
      const bx = across && s.mount !== 5 ? Math.cos(s.yaw) : Math.sin(s.yaw), bz = across && s.mount !== 5 ? -Math.sin(s.yaw) : Math.cos(s.yaw);
      // (the wall it stands before: one it is past the end of only when there is no other)
      let best: { b: House; w: Wall; off: number; u: number } | null = null, bd = 1e9;
      const want = across && s.mount !== 5 ? 0.62 : s.mount === 1 || s.mount === 2 ? 0.05 : 0.25;
      for (const b of at(s.x, s.z))
        for (const w of b.w) {
          if (w.nx * bx + w.nz * bz < 0.92) continue;
          const rx = s.x - w.ax, rz = s.z - w.az, off = rx * w.nx + rz * w.nz, u = (rx * (w.bx - w.ax) + rz * (w.bz - w.az)) / w.len;
          if (off < -3.2 || off > 2 || u < -1.5 || u > w.len + 1.5) continue;
          const d = Math.abs(off - want) + Math.max(0, -u, u - w.len);
          if (d < bd) (bd = d), (best = { b, w, off, u });
        }
      if (!best) {
        fault('floating', s);
        continue;
      }
      const { b, w, off, u } = best, roof = s.mount === 5 || s.fill === 2;
      signed.add(b);
      const r = row(b.cls);
      r[roof ? 5 : across ? 4 : s.y < 4.6 ? 1 : s.fill ? 3 : 2]++;
      if (b.forbidden && !(b.may && !s.fill)) fault('forbidden', s, b);
      if (roof) continue;
      if (b.shop[w.i] === 0 || b.shop[w.i] === 2) fault('blank', s, b);
      const reach = across ? s.w / 2 + 0.75 : s.mount === 1 || s.mount === 2 ? 0.3 : 0.62;
      if (off > reach || off < -0.05) fault('floating', s, b), e.env.EG && eg.floating.length < 7 && eg.floating.push(`   off ${off.toFixed(2)} u ${u.toFixed(2)} of ${w.len.toFixed(2)}`);
      if (!across && (u - s.w / 2 < -0.12 || u + s.w / 2 > w.len + 0.12)) fault('edge', s, b);
      if (across && (u < 0 || u > w.len)) fault('edge', s, b);
      if (s.y > 4.6 ? s.y + s.h / 2 > b.h + 0.3 : s.y - s.h / 2 > b.h - 0.2) fault('top', s, b);
      const px = w.ax + ((w.bx - w.ax) * Math.max(0, Math.min(w.len, u))) / w.len + w.nx * 0.8, pz = w.az + ((w.bz - w.az) * Math.max(0, Math.min(w.len, u))) / w.len + w.nz * 0.8;
      if (at(px, pz).some((h) => h !== b && inPoly(px, pz, h.pts))) fault('hidden', s, b);
      // across the glass of an upper storey: more than a quarter of the board's height (letters cut
      // out for the glass and vacancy banners belong there)
      if (!across && s.y > 4.6 && st !== 'sheet' && st !== 'banner' && s.mount === 0) {
        const { winH } = b.lk;
        let c = 0, whole = false;
        for (let j = 1; storeyY(b.lk, j + 0.3) < b.lk.fH - 0.9; j++) {
          const y0 = storeyY(b.lk, j + 0.3), y1 = Math.min(storeyY(b.lk, j + 0.3 + winH), b.lk.fH - 0.9);
          whole ||= boarded(b, w, y0, y1, u);
          c += Math.max(0, Math.min(s.y + s.h / 2, y1) - Math.max(s.y - s.h / 2, y0));
        }
        if (c > s.h * 0.25 && !whole) fault('windows', s, b);
      }
      // over a ground-floor window, an entrance or a shutter (render/groundfloor.ts)
      const lowY = s.y - s.h / 2, gc = groundClass(b.gf, w.i, w.shop);
      if (gc && lowY < b.lk.groundH) {
        const hw = across ? 0.15 : s.w / 2, uu = w.u0 + u;
        for (const g of groundItems(b, w)) if (uu + hw > g.a + 0.03 && uu - hw < g.c - 0.03 && s.y + s.h / 2 > g.y0 && lowY < g.y1) {
          fault('ground', s, b);
          break;
        }
      }
      if (s.mount === 0 || s.mount === 4) {
        const v = on.get(w) ?? on.set(w, []).get(w)!;
        const me = { s, a0: across ? u - 0.15 : u - s.w / 2, a1: across ? u + 0.15 : u + s.w / 2, y0: s.y - s.h / 2, y1: s.y + s.h / 2, blade: across };
        if (v.some((q) => Math.min(q.a1, me.a1) - Math.max(q.a0, me.a0) > 0.06 && Math.min(q.y1, me.y1) - Math.max(q.y0, me.y0) > 0.06)) fault('overlap', s, b);
        v.push(me);
      }
    }

  // ---- upper-storey cover of the street walls of buildings with a shop, by street
  const cover: Record<string, [number, number]> = {};
  for (const b of houses)
    for (const w of b.w) {
      if (!w.shop || w.len < 3.2 || b.h < 5) continue;
      const k = `${b.kind === 1 ? 'house with a shop' : b.kind === 6 ? 'office building' : `shop block, zone ${b.zone}`}, ${b.road[w.i] === 3 ? 'main road' : 'back street'}`;
      const c = (cover[k] ??= [0, 0]), top = Math.min(b.h, 13.2);
      c[1] += w.len * (top - 4.2);
      for (const q of on.get(w) ?? []) if (!q.blade) c[0] += Math.min(q.s.w, w.len) * Math.max(0, Math.min(q.y1, top) - Math.max(q.y0, 4.2));
    }

  console.log(`tiles ${parts.length} round ${e.ix},${e.iz}: buildings ${houses.length} (${signed.size} with a sign), wall and roof signs ${total}`);
  console.log(`${'building'.padEnd(40)} number   ground  upper(map) upper(added)  blades   roof`);
  for (const [c, r] of [...T].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${c.padEnd(40)} ${r.slice(0, 6).map((v) => String(v).padStart(7)).join('  ')}`);
  if (e.env.WHY) {
    const m = new Map<string, number[]>();
    for (const b of houses) for (const w of b.w) if (w.shop && w.len >= 4 && b.kind === 2 && b.h > 7) {
      const v = m.get(`${b.zone}${b.road[w.i] === 3 ? 'M' : 'b'}`) ?? m.set(`${b.zone}${b.road[w.i] === 3 ? 'M' : 'b'}`, [0, 0, 0, 0, 0, 0]).get(`${b.zone}${b.road[w.i] === 3 ? 'M' : 'b'}`)!;
      const q = on.get(w) ?? [];
      v[0]++, (v[1] += b.lk.floorH * (1 - b.lk.winH)), (v[2] += +b.lk.curtain), (v[3] += b.lk.podStoreys), (v[4] += +q.some((o) => !!o.s.fill)), (v[5] += b.h);
    }
    for (const [k, v] of m) console.log(k, v[0], ...v.slice(1).map((q) => (q / v[0]).toFixed(2)));
  }
  console.log('upper storeys covered:', Object.entries(cover).sort().map(([k, v]) => `${k} ${((100 * v[0]) / Math.max(1, v[1])).toFixed(1)} %`).join('; '));
  console.log('signs that change when a cell is built again:', steps.map((s) => `${s.name}: -${s.gone} +${s.came} in ${s.cells} cells`).join('; '));
  // ---- street walls with no shop (3.2 m or longer), and how many of them carry a sign all the same
  const bare0: Record<string, [number, number]> = {};
  for (const b of houses)
    for (const w of b.w) {
      if (w.len < 3.2 || (b.shop[w.i] !== 3 && b.shop[w.i] !== 4)) continue;
      const v = (bare0[b.shop[w.i] === 3 ? 'main road' : 'back street'] ??= [0, 0]);
      v[0]++;
      if (on.get(w)?.length) v[1]++;
    }
  console.log('street walls with no shop that carry a sign:', Object.entries(bare0).sort().map(([k, v]) => `${k} ${v[1]} of ${v[0]} (${((100 * v[1]) / v[0]).toFixed(1)} %)`).join('; '));
  console.log(`${'ground floors with no shop'.padEnd(40)} plans  entrance  lobby  shutter  windows  street walls bare / all`);
  for (const [c, v] of [...gt].sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${c.padEnd(40)} ${v.slice(0, 5).map((q) => String(q).padStart(6)).join('  ')}   ${v[5]} / ${v[6]}`);
  let bad = 0;
  for (const [k, v] of Object.entries(F)) {
    console.log(`${v ? 'FAULT' : 'ok   '} ${k.padEnd(10)} ${v}`);
    for (const x of e.env.EG ? eg[k] ?? [] : []) console.log(`        ${x}`);
    bad += v;
  }
  return bad + steps.reduce((a, s) => a + s.gone + s.came, 0);
}
