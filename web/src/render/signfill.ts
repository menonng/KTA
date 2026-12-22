// Upper-floor shop signs and rooftop signs added when a sign cell is built (docs (74)).
//
// The map's sign data (tools: kta-datatool density pass) gives every shop wall its ground-floor
// fascias, but above them only one to four panels per building, on its longest street wall:
// measured with examples/signcover.rs, flat signs cover 3.3 % of the 2nd-4th floors of the map's
// shop walls (1.9-6.2 % round Euljiro, Jongno, Yeongdeungpo, Hongdae, Seoul Station). The street
// photographs of the survey show the tenants of those floors (academies, clinics, karaoke, pubs,
// billiards, estate agents) announcing themselves on nearly every street wall: a light-box panel
// on the band over each floor's windows, lettering on the glass, and in the markets and tool
// arcades boards that cover the windows outright. A few roofs carry a framed sign (to let, or an
// advert) facing the street.
//
// Nothing here is in the map data: the signs are made when a cell of the sign layer is built,
// from the buildings the core streams (World::facade_cell: outline, height, storeys, seed with the
// zone and facade type, shop walls), with the atlas's own artwork (fictional names, as all of it).
// The same hash of the wall's position decides everything, so a cell rebuilt later looks the same.
// `?nosignfill` leaves them out (to compare).
//
// Beyond the shop walls (docs (75)): the core also marks the street walls of buildings with no shop
// front (World::facade_cell 3 on a main road, 4 on a back street) and says which street every wall
// faces (World::wall_roads). Street photographs (the survey of (74): Euljiro, Jongno, Mapo-daero,
// Samgakji, Seoul Station, Huam-dong alleys) show the 3-8 storey blocks on a main road carrying
// tenants' signs on the 2nd-4th floors whatever their ground floor is, office towers, hotels and
// public buildings next to none, and the houses of the back streets none. So the plain walls take
// signs by the street and the neighbourhood (zone): a main road's often, a back street's only in
// the shopping and market zones, and never a housing zone's or a house's. And a main road's shop
// walls are set thicker: a storey with a panel over its windows often carries lettering on its
// glass as well (two tenants, or one announced twice), which covers more of the wall without
// stretching the atlas's artwork (25 pixels high) over bigger boards. `?nosignwide` leaves all of
// this out (the fill of (74) alone).

import type { SignAtlas, SignInst } from './signs';
import { padOf, terrainT } from './terrain';

/** A building as World::facade_cell lists it. */
export interface FillBld {
  n: number;
  h: number;
  levels: number;
  seed: number;
  kind: number;
  pts: Float32Array;
  /** Per wall: 1 a street-facing shop wall, 2 an apartment gable, 3 / 4 a street wall with no
   * shop on a main road / a back street (not apartment blocks, not use sites), 0 otherwise. */
  shop: Uint8Array;
  /** Per wall: the street it faces, 3 main road, 4 back street, 0 none (World::wall_roads). */
  road: Uint8Array;
}

/** A sign this module adds: its artwork's width at this height, and how it is mounted. */
export interface FillSign extends SignInst {
  /** Artwork width (m) at the sign's height, keeping the letters' proportions. */
  iw?: number;
  /** 1 an upper-floor panel (no storefront cladding under it), 2 a framed rooftop sign. */
  fill?: number;
  /** The height it hangs from where the land slopes (render/terrain.ts wallBase); none: the street's. */
  base?: number;
}

export const SIGN_FILL = typeof location === 'undefined' || !new URLSearchParams(location.search).has('nosignfill');
/** The fill of plain street walls and the thicker main roads (docs (75)); `?nosignwide` drops it. */
export const SIGN_WIDE = typeof location === 'undefined' || !new URLSearchParams(location.search).has('nosignwide');

/** Storey height the map's signs assume (kta-datatool, the façade shader's default). */
const STOREY = 3.3;
/** Chance a storey (2nd, 3rd, 4th) of a shop wall has a tenant sign, by zone (kta_core::mesh::zone). */
const STOREY_P: Record<number, [number, number, number]> = {
  0: [0.38, 0.22, 0.12], // housing
  1: [0.7, 0.55, 0.38], // housing with shops
  2: [0.9, 0.78, 0.6], // shopping street
  3: [0.55, 0.4, 0.28], // offices
  4: [0.85, 0.65, 0.45], // workshops and markets
};
/** Of the storeys with a sign: a board over the windows (rest: panel over them, lettering on the glass). */
const BOARD_P: Record<number, number> = { 0: 0.15, 1: 0.3, 2: 0.38, 3: 0.22, 4: 0.55 };
const SHEET_P = 0.26;
/** Shop buildings of 3-8 storeys with a framed sign on the roof. */
const ROOF_P = 0.07;
/** Street walls with no shop (3 or more storeys): the storey chances above times this, by zone,
 * on a main road and on a back street. None in housing back streets (zone 0 and 1). */
const PLAIN_MAIN: Record<number, number> = { 0: 0.3, 1: 0.65, 2: 0.9, 3: 0.5, 4: 0.85 };
const PLAIN_BACK: Record<number, number> = { 0: 0, 1: 0, 2: 0.5, 3: 0.2, 4: 0.45 };
/** And by the building's kind (kta_core::data::kind): houses rarely (a main road's 다세대 may let
 * its 2nd floor to a clinic or an academy), public buildings and stations never. */
const PLAIN_KIND: Record<number, number> = { 0: 1, 1: 0.3, 2: 1, 3: 0, 4: 0, 5: 0, 6: 0.75, 7: 0.5 };
/** Chance a storey (2nd, 3rd, 4th) of a wall on a main road has a tenant sign, by zone (the
 * photographs: the 3rd and 4th floors of a main road's blocks are let nearly as often as the
 * 2nd). Plain walls take this times their factor below. */
const MAIN_STOREY_P: Record<number, [number, number, number]> = {
  0: [0.5, 0.35, 0.25],
  1: [0.85, 0.75, 0.6],
  2: [0.95, 0.9, 0.8],
  3: [0.7, 0.55, 0.4],
  4: [0.95, 0.85, 0.7],
};
/** A main road's walls: this much more of the signed storeys take a board over the windows (and
 * half as many only lettering on the glass). There the board is two panels stacked, two tenants'
 * names each at the artwork's own scale, instead of one stretched board. */
const MAIN_BOARD = 0.2;
/** Of a main road's storeys with a panel over the windows: lettering on the glass as well, by zone
 * (plain walls half as often). */
const DOUBLE_P: Record<number, number> = { 0: 0.3, 1: 0.6, 2: 0.75, 3: 0.45, 4: 0.65 };
/** Trades of the upper floors (the atlas's categories). */
const UPPER = ['academy', 'art_academy', 'music_academy', 'clinic', 'dentist', 'karaoke', 'coinkaraoke', 'pc', 'billiards', 'hof', 'bar', 'izakaya', 'realestate', 'pilates', 'dance', 'massage', 'travel', 'studio', 'photo', 'restaurant', 'korean', 'baekban', 'bbq', 'gukbap', 'chinese', 'sushi', 'pocha', 'cafe', 'hair', 'nail', 'optician', 'guesthouse', 'boardgame', 'escape', 'tarot'];
/** And of the markets and workshop streets (zone 4). */
const MARKET = ['tools', 'print', 'lighting', 'fabric', 'stationery', 'phone', 'kitchen', 'restaurant', 'realestate', 'baekban'];

const hash = (x: number, z: number, k: number) => {
  let h = (Math.imul(Math.round(x * 10) | 0, 73856093) ^ Math.imul(Math.round(z * 10) | 0, 19349663) ^ Math.imul(k, 83492791)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

interface Art {
  l: number;
  /** Artwork aspect (width / height in pixels). */
  aspect: number;
}

export function makeSignFill(atlas: SignAtlas) {
  const pick = (ok: (m: SignAtlas['signs'][number]) => boolean): Art[] => {
    const out: Art[] = [];
    atlas.signs.forEach((m, l) => {
      if (m.px[1] > 0 && ok(m)) out.push({ l, aspect: m.px[0] / m.px[1] });
    });
    return out;
  };
  const up = new Set(UPPER), mk = new Set(MARKET);
  const panels = pick((m) => (m.st === 'flex' || m.st === 'galva' || m.st === 'channel') && !!m.c && up.has(m.c));
  const market = pick((m) => (m.st === 'flex' || m.st === 'galva') && !!m.c && mk.has(m.c));
  const sheets = pick((m) => m.st === 'sheet');
  const boards = pick((m) => m.st === 'flex' && !!m.c && (up.has(m.c) || mk.has(m.c)) && m.box !== null);
  const rents = pick((m) => m.st === 'banner' && m.c === 'rent');
  const ads = pick((m) => m.st === 'board');
  const stats = { walls: 0, panels: 0, sheets: 0, boards: 0, roofs: 0, noRoom: 0, clash: 0, plainWalls: 0, plainSigns: 0, doubled: 0, stacked: 0, gaveWay: 0 };

  /** Existing flat signs on a wall (along-wall extent and height band), to keep clear of. */
  type Occ = [number, number, number, number];

  /** The signs to add for these buildings (`input`: the cell's signs from the map). */
  function fill(input: SignInst[], blds: FillBld[]): FillSign[] {
    if (!panels.length) return [];
    const out: FillSign[] = [];
    for (const b of blds) {
      const zone = Math.floor(b.seed / 8192);
      if (zone > 4 || b.kind === 5) continue;
      const fen = Math.floor((Math.floor(b.seed / 256) % 32) / 8);
      const lv = Math.max(1, Math.min(b.levels || Math.round(b.h / STOREY), Math.floor((b.h - 0.3) / STOREY)));
      // how likely the walls' storeys are signed, relative to a shop wall's (0: no fill)
      const wallP = (i: number) => {
        const f = b.shop[i];
        if (f === 1) return 1;
        if (!SIGN_WIDE || (f !== 3 && f !== 4) || lv < 3) return 0;
        // a tower lets its podium at most (the storeys counted here are its 2nd-4th anyway)
        return (f === 3 ? PLAIN_MAIN[zone] : PLAIN_BACK[zone]) * (PLAIN_KIND[b.kind] ?? 0) * (lv > 12 ? 0.6 : 1);
      };
      let anyWall = false;
      for (let i = 0; i < b.n; i++) if (wallP(i) > 0) anyWall = true;
      if (!anyWall) continue;
      const sp = STOREY_P[zone];
      let roofWall = -1, roofLen = 0, roofRank = 0, roofP = 0;
      for (let i = 0; i < b.n; i++) {
        const wp = wallP(i);
        if (wp <= 0) continue;
        const plain = b.shop[i] !== 1;
        const main = SIGN_WIDE && b.road[i] === 3;
        const j = (i + 1) % b.n;
        const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 4) continue;
        // the roof sign faces the longest wall, a main road's first
        if (!plain || b.shop[i] === 3) {
          const rank = len * (main ? 2 : 1);
          if (rank > roofRank) (roofRank = rank), (roofLen = len), (roofWall = i), (roofP = plain ? wp : 1);
        }
        const tx = (bx - ax) / len, tz = (bz - az) / len;
        const nx = tz, nz = -tx; // outward (as the core's signs and the façade kit)
        const yaw = Math.atan2(nx, nz);
        // the map's flat signs on this wall, and its projecting ones near the ends
        const occ: Occ[] = [];
        let endA = false, endB = false;
        for (const s of input) {
          const rx = s.x - ax, rz = s.z - az;
          const along = rx * tx + rz * tz, off = rx * nx + rz * nz;
          if (along < -1 || along > len + 1 || off < -0.6 || off > 1.6) continue;
          if (s.vertical) {
            if (along < 2) endA = true;
            if (along > len - 2) endB = true;
            continue;
          }
          occ.push([along - s.w * 0.5, along + s.w * 0.5, s.y - s.h * 0.5, s.y + s.h * 0.5]);
        }
        const free = (a0: number, a1: number, y0: number, y1: number) => !occ.some((o) => a0 < o[1] + 0.3 && a1 > o[0] - 0.3 && y0 < o[3] + 0.15 && y1 > o[2] - 0.15);
        // keep off the ends (projecting signs, the neighbour's corner)
        const m0 = endA ? 1.2 : 0.5, m1 = endB ? 1.2 : 0.5;
        const span = len - m0 - m1;
        if (span < 2.4) continue;
        stats.walls++;
        if (plain) stats.plainWalls++;
        const cx = ax + tx * len * 0.5, cz = az + tz * len * 0.5;
        // tenants per storey: one a 4-11 m of wall
        const units = Math.max(1, Math.round(span / (7 + 3 * hash(cx, cz, 5))));
        const uw = span / units;
        for (let s = 1; s <= 3 && s < lv; s++) {
          if (fen === 3 && s > 1) break; // glass towers: a sign at most on the 2nd floor
          for (let u = 0; u < units; u++) {
            const um = m0 + uw * (u + 0.5);
            const hx = ax + tx * um, hz = az + tz * um;
            if (hash(hx, hz, 11 + s) > Math.min(0.95, (main ? MAIN_STOREY_P[zone] : sp)[s - 1] * wp) * (fen === 3 ? 0.4 : 1)) continue;
            const r = hash(hx, hz, 21 + s);
            const bp = BOARD_P[zone] + (main ? MAIN_BOARD : 0);
            let first = r < bp ? 'board' : r < bp + SHEET_P * (main ? 0.5 : 1) ? 'sheet' : 'panel';
            // the top storey has no band over its windows but the parapet: a board on it instead
            if (first === 'panel' && (s + 1) * STOREY + 0.2 + 0.6 > b.h - 0.25) first = 'board';
            const wr = hash(hx, hz, 31 + s);
            // On a main road a sign that meets one of the map's (or has no room) gives way to a
            // smaller kind on the same storey: board, then panel, then lettering on the glass.
            const tries = !main ? [first] : first === 'board' ? ['board', 'panel', 'sheet'] : first === 'panel' ? ['panel', 'sheet'] : ['sheet'];
            let kind = '', w = 0, h = 0, y = 0, off = 0;
            let set: Art[] = panels;
            for (const k of tries) {
              if (k === 'board') {
                // a board over the storey's windows (most of it), up to 1.5-2.3 m
                // (its foot clear of the fascia band of the storey below: 1.0 m over the floor)
                h = Math.min(1.5 + 0.8 * hash(hx, hz, 41 + s), b.h - 0.3 - s * STOREY - 1.0);
                w = Math.min(uw - 0.3, Math.max(2.6, uw * (0.8 + 0.18 * wr)), 12);
                y = s * STOREY + 1.0 + h * 0.5;
                set = zone === 4 && market.length && hash(hx, hz, 51) < 0.6 ? market : boards.length ? boards : panels;
                off = 0.25;
              } else if (k === 'sheet') {
                // cut lettering on the glass
                h = 0.75 + 0.3 * hash(hx, hz, 41 + s);
                w = Math.min(uw - 0.4, Math.max(2.0, uw * (0.45 + 0.35 * wr)), 7);
                y = s * STOREY + 1.75;
                set = sheets.length ? sheets : panels;
                off = 0.06;
              } else {
                // a light-box panel on the band over the storey's windows
                h = 0.85 + 0.35 * hash(hx, hz, 41 + s);
                w = Math.min(uw - 0.3, Math.max(2.4, uw * (0.65 + 0.33 * wr)), 11);
                y = (s + 1) * STOREY + 0.2;
                set = zone === 4 && market.length && hash(hx, hz, 52) < 0.5 ? market : panels;
                off = 0.25;
              }
              if (w < 1.8 || h < 0.7 || y + h * 0.5 > b.h - 0.25) {
                stats.noRoom++;
                continue;
              }
              if (!free(um - w * 0.5, um + w * 0.5, y - h * 0.5, y + h * 0.5)) {
                stats.clash++;
                continue;
              }
              kind = k;
              break;
            }
            if (!kind) continue;
            if (kind !== first) stats.gaveWay++;
            occ.push([um - w * 0.5, um + w * 0.5, y - h * 0.5, y + h * 0.5]);
            const art = set[Math.floor(hash(hx, hz, 61 + s * 7 + u) * set.length)];
            if (kind === 'board' && main && h >= 1.6 && set !== market) {
              // two panels stacked over the windows (a gap of 0.12 m between their boxes), the
              // upper one as wide or a little narrower
              const h1 = (h - 0.12) * (0.45 + 0.1 * hash(hx, hz, 91 + s)), h2 = h - 0.12 - h1;
              const w2 = w * (0.82 + 0.18 * hash(hx, hz, 92 + s));
              const a1 = panels[Math.floor(hash(hx, hz, 93 + s * 7 + u) * panels.length)];
              const a2 = panels[Math.floor(hash(hx, hz, 94 + s * 7 + u) * panels.length)];
              const y0 = y - h * 0.5;
              out.push({ x: hx + nx * off, y: y0 + h1 * 0.5, z: hz + nz * off, yaw, w, h: h1, label: a1.l, vertical: false, mount: 0, iw: h1 * a1.aspect, fill: 1 });
              out.push({ x: hx + nx * off, y: y0 + h1 + 0.12 + h2 * 0.5, z: hz + nz * off, yaw, w: w2, h: h2, label: a2.l, vertical: false, mount: 0, iw: h2 * a2.aspect, fill: 1 });
              stats.boards++;
              stats.stacked++;
              if (plain) stats.plainSigns++;
              continue;
            }
            out.push({ x: hx + nx * off, y, z: hz + nz * off, yaw, w, h, label: art.l, vertical: false, mount: 0, iw: h * art.aspect, fill: 1 });
            if (kind === 'board') stats.boards++;
            else if (kind === 'sheet') stats.sheets++;
            else stats.panels++;
            if (plain) stats.plainSigns++;
            // A main road: the storey under a panel often has lettering on its glass too (a
            // second tenant), to one side of the unit, as wide as the sheets.
            if (kind === 'panel' && main && sheets.length && hash(hx, hz, 81 + s) < DOUBLE_P[zone] * (plain ? 0.5 : 1)) {
              const sh = 0.7 + 0.3 * hash(hx, hz, 82 + s);
              const sw = Math.min(uw - 0.6, Math.max(1.8, uw * (0.35 + 0.25 * hash(hx, hz, 83 + s))), 6);
              const side = (hash(hx, hz, 84 + s) < 0.5 ? -1 : 1) * Math.max(0, (uw - sw) * 0.5 - 0.3) * hash(hx, hz, 85 + s);
              const sy = s * STOREY + 1.7;
              if (sw >= 1.8 && free(um + side - sw * 0.5, um + side + sw * 0.5, sy - sh * 0.5, sy + sh * 0.5)) {
                occ.push([um + side - sw * 0.5, um + side + sw * 0.5, sy - sh * 0.5, sy + sh * 0.5]);
                const sa = sheets[Math.floor(hash(hx, hz, 86 + s * 7 + u) * sheets.length)];
                out.push({ x: hx + tx * side + nx * 0.06, y: sy, z: hz + tz * side + nz * 0.06, yaw, w: sw, h: sh, label: sa.l, vertical: false, mount: 0, iw: sh * sa.aspect, fill: 1 });
                stats.sheets++;
                stats.doubled++;
                if (plain) stats.plainSigns++;
              }
            }
          }
        }
      }
      // A framed sign on the roof over the main street wall: to let (임대), or an advert.
      if (roofWall >= 0 && roofLen >= 6 && lv >= 3 && lv <= 8 && fen !== 3 && (rents.length || ads.length)) {
        const i = roofWall, j = (i + 1) % b.n;
        const ax = b.pts[i * 2], az = b.pts[i * 2 + 1], bx = b.pts[j * 2], bz = b.pts[j * 2 + 1];
        const tx = (bx - ax) / roofLen, tz = (bz - az) / roofLen;
        const nx = tz, nz = -tx;
        const cx = ax + tx * roofLen * 0.5, cz = az + tz * roofLen * 0.5;
        if (hash(cx, cz, 71) < ROOF_P * roofP * (zone === 2 || zone === 4 ? 1.4 : zone === 0 ? 0.5 : 1)) {
          const rent = !ads.length || hash(cx, cz, 72) < 0.6;
          const set = rent && rents.length ? rents : ads;
          const art = set[Math.floor(hash(cx, cz, 73) * set.length)];
          const h = rent ? 1.4 + 0.5 * hash(cx, cz, 74) : 2.2 + 0.8 * hash(cx, cz, 74);
          const w = Math.min(roofLen * 0.7, h * art.aspect * (rent ? 0.75 : 1), rent ? 7 : 10);
          const along = roofLen * (0.3 + 0.4 * hash(cx, cz, 75));
          // set back 0.8 m from the parapet, its foot 1.1 m over the roof. (On a slope the
          // building is drawn lifted by its pad, the signs by the ground under them:
          // render/terrain.ts. The roof sign stands on the roof.)
          const x = ax + tx * along - nx * 0.8, z = az + tz * along - nz * 0.8;
          const lift = padOf(b.pts) - terrainT(x, z);
          out.push({ x, y: b.h + lift + 1.1 + h * 0.5, z, yaw: Math.atan2(nx, nz), w, h, label: art.l, vertical: false, mount: 0, iw: h * art.aspect, fill: 2 });
          stats.roofs++;
        }
      }
    }
    return out;
  }
  return { fill, stats };
}

/** The buildings of the sign cells (CELL m), from the core's streaming cells, kept a few at a time. */
export function signBuildings(game: { ground_cell_size(): number; facade_cell(cx: number, cz: number): Float32Array | number[]; wall_roads?(cx: number, cz: number): Uint8Array | number[] }, CELL: number) {
  const cs = game.ground_cell_size();
  const big = new Map<string, Map<string, FillBld[]>>();
  const order: string[] = [];
  const parse = (bx: number, bz: number) => {
    const key = `${bx},${bz}`;
    let m = big.get(key);
    if (m) return m;
    m = new Map();
    const d = game.facade_cell(bx, bz);
    // (the same walls in the same order, a byte each)
    const rd = game.wall_roads ? game.wall_roads(bx, bz) : null;
    let o = 0, w = 0;
    while (o < d.length) {
      const n = d[o + 1];
      const b: FillBld = { n, h: d[o + 2], seed: d[o + 3], kind: d[o + 4], levels: d[o + 6], pts: new Float32Array(n * 2), shop: new Uint8Array(n), road: new Uint8Array(n) };
      o += 7;
      for (let i = 0; i < n; i++) {
        b.pts[i * 2] = d[o];
        b.pts[i * 2 + 1] = d[o + 1];
        b.shop[i] = d[o + 2];
        b.road[i] = rd ? rd[w] : 0;
        o += 3;
        w++;
      }
      // by the first corner, as the core files them (kta_core::stream::CellIndex)
      const k = `${Math.floor(b.pts[0] / CELL)},${Math.floor(b.pts[1] / CELL)}`;
      let v = m.get(k);
      if (!v) m.set(k, (v = []));
      v.push(b);
    }
    big.set(key, m);
    order.push(key);
    while (order.length > 6) big.delete(order.shift()!);
    return m;
  };
  /** The buildings whose first corner lies in sign cell (ix, iz). */
  return (ix: number, iz: number): FillBld[] => {
    const x = (ix + 0.5) * CELL, z = (iz + 0.5) * CELL;
    return parse(Math.floor(x / cs), Math.floor(z / cs)).get(`${ix},${iz}`) ?? [];
  };
}

/** Which walls `coverOf` measures: the shop walls (as examples/signcover.rs by default), those on
 * a main road, the plain street walls on a main road / a back street (signcover WALLS=main /
 * minor), or every street wall. */
export type CoverWalls = 'shop' | 'shopMain' | 'plainMain' | 'plainBack' | 'street';
const COVER_SEL: Record<CoverWalls, (b: FillBld, i: number) => boolean> = {
  shop: (b, i) => b.shop[i] === 1,
  shopMain: (b, i) => b.shop[i] === 1 && b.road[i] === 3,
  plainMain: (b, i) => b.shop[i] === 3,
  plainBack: (b, i) => b.shop[i] === 4,
  street: (b, i) => b.shop[i] === 1 || b.shop[i] === 3 || b.shop[i] === 4,
};

/**
 * Sign cover of the shop walls, as examples/signcover.rs measures the map: of each street-facing
 * shop wall (3.2 m or longer), the share of 0-4.2 m (shop glass and fascia) and of 4.2-13.2 m
 * (the 2nd-4th floors, as far as the building goes) that flat signs cover, and the projecting
 * signs per wall. `which` picks other walls.
 */
export function coverOf(signs: SignInst[], blds: FillBld[], which: CoverWalls = 'shop') {
  const sel = COVER_SEL[which];
  let walls = 0, gA = 0, gC = 0, uA = 0, uC = 0, blades = 0;
  for (const b of blds) {
    for (let i = 0; i < b.n; i++) {
      if (!sel(b, i)) continue;
      const j = (i + 1) % b.n;
      const ax = b.pts[i * 2], az = b.pts[i * 2 + 1];
      const dx = b.pts[j * 2] - ax, dz = b.pts[j * 2 + 1] - az;
      const len = Math.hypot(dx, dz);
      if (len < 3.2) continue;
      const tx = dx / len, tz = dz / len;
      walls++;
      const top = Math.min(b.h, 13.2);
      gA += len * 4.2;
      if (top > 4.2) uA += len * (top - 4.2);
      for (const s of signs) {
        const rx = s.x - ax, rz = s.z - az;
        const along = rx * tx + rz * tz, off = Math.abs(rx * tz - rz * tx);
        if (along < -0.5 || along > len + 0.5 || off > 1.3) continue;
        if (s.vertical) {
          if (s.mount === 0 || s.mount === 4) blades++;
          continue;
        }
        if (s.mount > 1) continue;
        const y0 = s.y - s.h * 0.5, y1 = s.y + s.h * 0.5, w = Math.min(s.w, len);
        gC += w * Math.max(0, Math.min(y1, 4.2) - Math.max(y0, 0));
        uC += w * Math.max(0, Math.min(y1, top) - Math.max(y0, 4.2));
      }
    }
  }
  const pc = (a: number, b: number) => +((100 * a) / Math.max(b, 1)).toFixed(1);
  return { walls, ground: pc(gC, gA), upper: pc(uC, uA), bladesPerWall: +(blades / Math.max(walls, 1)).toFixed(2) };
}
