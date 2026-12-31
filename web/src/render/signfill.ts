// The signs of a building: the map's put in order, and the upper floors' and the roof's added
// (docs (74), (75), (101)).
//
// The map's sign data (tools: kta-datatool density pass) gives every shop wall its ground-floor
// fascias, but above them only a few panels per building, at the heights of a 3.3 m storey
// whatever the building's own storeys are, some across its windows, over its projecting signs, or
// on a wall a neighbour hides. Street photographs (docs (101): Hongdae, Yeonnam-dong, Yeongdeungpo,
// Euljiro, Mapo-daero, Sejong-daero, Gongdeok, Huam-dong) and the shop register joined to the
// buildings say who announces himself above the ground floor: the tenants of commercial blocks,
// most on the 2nd floor (40-60 % of the storeys let), fewer on the 3rd and 4th (35 %, 25 %); an
// office tower at most one on its podium; the villas and houses next to none, even over a shop;
// apartments, schools and public buildings none.
//
// So every building is planned whole, from its outline, storeys and windows (render/kit/facade.ts
// `look`, what the facade shader paints) and the map's signs that hang on it:
//   - the map's are kept on their walls: cut to the wall, panels moved to the solid band between
//     two rows of windows, projecting signs clear of the fascia below; what another building
//     hides or what has no room left goes;
//   - then a shop building's front walls are let by the storey: the same units on every storey,
//     their edges on the facade's bays, one height and one make of sign for the building; a light
//     box or letters on the band over the windows, lettering on wide glass, on the 2nd floor of
//     old blocks sometimes boards over the whole window row; at most one projecting sign.
// Everything comes from fixed hashes of the building's place and seed and from data that does not
// change while the game runs (World::settle_signs), so a wall has the same signs whenever and in
// whatever order its cell is built, from the first frame. `?nosignfill` adds none (to compare).

import { massesOf, PART, topAt, type Mass } from './massing';
import type { SignAtlas, SignInst } from './signs';
import { padOf, terrainT } from './terrain';
import { kHs, look, walls, type Look, type Wall } from './kit/facade';
import { groundPlanAt, type GroundPlan } from './groundfloor';
import { BLD_HEAD, storeyOf, storeysAt, storeyY } from './storey';

/** A building as World::facade_cell lists it. */
export interface FillBld {
  id: number;
  n: number;
  h: number;
  levels: number;
  seed: number;
  zone: number;
  kind: number;
  style: number;
  ground: number;
  storey: number;
  gf: GroundPlan;
  pts: Float32Array;
  /** Per wall: 1 a street-facing shop wall, 2 an apartment gable, 3 / 4 a street wall with no
   * shop on a main road / a back street (not apartment blocks, not use sites), 0 otherwise. */
  shop: Uint8Array;
  /** Per wall: the street it faces, 3 main road, 4 back street, 5 a pedestrian
   * shopping street, 0 none (World::wall_roads). */
  road: Uint8Array;
  /** What the overlays leave it (kta_core::shopsense::site): 0 free, 1 bare, 2 ground floor only. */
  site: number;
  /** Its surveyed facade (facades.json), where that sets the storeys and windows. */
  row?: SurveyedLook;
  /** Stretches of other kinds of wall, storeys set back (render/massing.ts). */
  mass?: Mass;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

/** What a surveyed facade says about storeys and windows (render/facadetable.ts FacadeEntry). */
export interface SurveyedLook {
  x: number;
  z: number;
  storey?: number;
  winW?: number;
  winH?: number;
  bay?: number;
}

/** The surveyed facades that set storeys or windows (<region>.facades.json). */
export function surveyedLooks(doc: unknown, toXZ: (lat: number, lon: number) => [number, number]): SurveyedLook[] {
  const list = (Array.isArray(doc) ? doc : (doc as { buildings?: unknown[] } | null)?.buildings ?? []) as { at?: [number, number]; ll?: [number, number]; storey?: number; winW?: number; winH?: number; bay?: number }[];
  return list.flatMap((e) => {
    const p = e.at ?? (e.ll ? toXZ(e.ll[0], e.ll[1]) : null);
    return p ? [{ x: p[0], z: p[1], storey: e.storey, winW: e.winW, winH: e.winH, bay: e.bay }] : [];
  });
}

/** A sign as it is drawn: its artwork's width at this height, and how it is mounted. */
export interface FillSign extends SignInst {
  /** Artwork width (m) at the sign's height, keeping the letters' proportions. */
  iw?: number;
  /** 1 added on a wall (no storefront cladding under it), 2 a framed rooftop sign. */
  fill?: number;
  /** The height it hangs from where the land slopes (render/terrain.ts wallBase); none: the street's. */
  base?: number;
}

export const SIGN_FILL = typeof location === 'undefined' || !new URLSearchParams(location.search).has('nosignfill');

/** Storey height the map's signs assume (kta-datatool). */
const STOREY = 3.3;
/** Over the top of the ground-floor fascias (3.55 + 0.575 m). */
const FASCIA_TOP = 4.22;
/** Chance a storey (2nd, 3rd, 4th) of a commercial block's front carries tenants' signs, by zone
 * (kta_core::mesh::zone), on a main road and on a back street. */
const LET_MAIN: Record<number, [number, number, number]> = { 0: [0.4, 0.2, 0.1], 1: [0.85, 0.7, 0.5], 2: [0.96, 0.92, 0.82], 3: [0.65, 0.4, 0.25], 4: [0.9, 0.75, 0.55] };
const LET_BACK: Record<number, [number, number, number]> = { 0: [0.2, 0.08, 0], 1: [0.5, 0.3, 0.15], 2: [0.82, 0.64, 0.44], 3: [0.45, 0.25, 0.15], 4: [0.65, 0.4, 0.2] };
/** And on a pedestrian shopping street (streetwall WALK: 레드로드, 명동), where nearly every upper
 * floor is a shop or a bar with its own stair (photographs of 2019-2026, docs (117)). */
const LET_WALK: Record<number, [number, number, number]> = { 0: [0.6, 0.35, 0.2], 1: [0.88, 0.72, 0.5], 2: [0.98, 0.94, 0.84], 3: [0.8, 0.55, 0.35], 4: [0.9, 0.75, 0.55] };
/** A house with a shop: its 2nd floor alone, now and then, in the shopping streets; on a pedestrian
 * one half of them are shops up there too. */
const LET_HOUSE_WALK = 0.55;
const LET_HOUSE: Record<number, number> = { 1: 0.06, 2: 0.18 };
/** Commercial blocks on a main road whose ground floor is no shop: of the chances above. */
const NO_SHOP = 0.5;
/** Old blocks whose 2nd-floor windows are boarded over with signs, by zone; on a main road twice that. */
const BOARD_P: Record<number, number> = { 1: 0.08, 2: 0.14, 4: 0.25 };
/** Houses that keep the map's signs over their shop. */
const HOUSE_UP = 0.3;
/** Lettering on the glass in place of a panel, and under one on a main road's shopping street. */
const SHEET_P = 0.15;
const DOUBLE_P: Record<number, number> = { 1: 0.35, 2: 0.6, 4: 0.4 };
/** A projecting sign on a let block that has none, on a main road / a back street. */
const BLADE_MAIN = 0.8, BLADE_BACK = 0.55;
/** On a pedestrian shopping street: a projecting sign at each joint between two tenants, the 2nd
 * floor's windows boarded over, and lit boxes rather than bare letters (photographs, docs (122)). */
const BLADE_WALK = 0.7, BOARD_WALK = 0.4, BOX_WALK = 0.8;
/** And in the lanes behind it, in the shopping quarters (zone 2): the projecting signs at the
 * joints (photographs, docs (127)). */
const BLADE_LANE = 0.45;
/** Shop blocks of 3-8 storeys with a framed sign on the roof. */
const ROOF_P = 0.06;

/** Trades of the upper floors (the atlas's categories). */
const UPPER = ['academy', 'art_academy', 'music_academy', 'clinic', 'dentist', 'karaoke', 'coinkaraoke', 'pc', 'billiards', 'hof', 'bar', 'izakaya', 'realestate', 'pilates', 'dance', 'massage', 'travel', 'studio', 'photo', 'restaurant', 'korean', 'baekban', 'bbq', 'gukbap', 'chinese', 'sushi', 'pocha', 'cafe', 'hair', 'nail', 'optician', 'guesthouse', 'boardgame', 'escape', 'tarot'];
/** And of the markets and workshop streets (zone 4), and of an office block. */
const MARKET = ['tools', 'print', 'lighting', 'fabric', 'stationery', 'phone', 'kitchen', 'restaurant', 'realestate', 'baekban'];
const OFFICE = ['clinic', 'dentist', 'academy', 'realestate', 'travel', 'studio', 'cafe', 'optician'];
const BLADES = ['karaoke', 'hof', 'bar', 'pc', 'billiards', 'clinic', 'dentist', 'academy', 'restaurant', 'cafe', 'hair', 'snack', 'massage', 'pocha', 'chinese', 'baekban', 'pilates', 'studio', 'nail', 'pharmacy', 'travel', 'realestate', 'sushi', 'guesthouse', 'mart'];

interface Art {
  l: number;
  /** Artwork aspect (width / height in pixels; of a projecting sign height / width). */
  aspect: number;
}
/** What hangs on a wall: along it (m from its first corner) and up it. */
type Rect = [number, number, number, number];

export function inPoly(x: number, z: number, p: ArrayLike<number>) {
  let c = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const zi = p[i + 1], zj = p[j + 1];
    if (zi > z !== zj > z && x < ((p[j] - p[i]) * (z - zi)) / (zj - zi) + p[i]) c = !c;
  }
  return c;
}

/** signs.ts MOUNT.decal. */
const MOUNT_DECAL = 1;

/** The buildings near a place (signBuildings). */
export type Around = (x: number, z: number) => readonly FillBld[];

const looks = new WeakMap<FillBld, { lk: Look; w: Wall[] }>();
/** The building's walls and what its facade does. The surveyed row is laid over by hand: the
 * table the shader reads (facadetable.ts) comes in at its own time, the signs must not wait. */
function lookOf(b: FillBld) {
  let v = looks.get(b);
  if (!v) {
    const s = { ...b, id: -1, cx: 0, cz: 0, r: 0 };
    const lk = look(s);
    if (b.row) {
      if (b.row.storey) lk.floorH = lk.groundH = Math.round(b.row.storey * 20) / 20;
      if (b.row.winH) lk.winH = b.row.winH;
      if (b.row.winW) lk.winW = b.row.winW;
      if (b.row.bay) lk.colW = b.row.bay;
    }
    looks.set(b, (v = { lk, w: walls(s) }));
  }
  return v;
}

/** The wall of `b` a sign hangs on, and how far its place is from where its kind belongs. */
function hangs(b: FillBld, s: SignInst): { w: Wall; u: number; off: number; d: number } | null {
  if (s.x < b.x0 - 1.6 || s.x > b.x1 + 1.6 || s.z < b.z0 - 1.6 || s.z > b.z1 + 1.6) return null;
  const across = s.mount !== 5 && (s.vertical || s.mount === 4);
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  const bx = across ? c : n, bz = across ? -n : c;
  const want = s.mount === 5 ? -1.2 : across ? 0.62 : s.mount === 2 || s.mount === 1 ? 0.05 : 0.25;
  let best: { w: Wall; u: number; off: number; d: number } | null = null;
  for (const w of lookOf(b).w) {
    if (w.nx * bx + w.nz * bz < 0.92) continue;
    const rx = s.x - w.ax, rz = s.z - w.az;
    const off = rx * w.nx + rz * w.nz, u = (rx * (w.bx - w.ax) + rz * (w.bz - w.az)) / w.len;
    const past = Math.max(0, -u, u - w.len);
    const d = Math.abs(off - want) + past;
    if (d < 0.7 && (!best || d < best.d)) best = { w, u, off, d };
  }
  return best;
}

export function makeSignFill(atlas: SignAtlas) {
  const pick = (ok: (m: SignAtlas['signs'][number]) => boolean, tall = false): Art[] => {
    const out: Art[] = [];
    atlas.signs.forEach((m, l) => {
      if (m.px[0] > 0 && m.px[1] > 0 && ok(m)) out.push({ l, aspect: tall ? m.px[1] / m.px[0] : m.px[0] / m.px[1] });
    });
    return out;
  };
  const up = new Set(UPPER), mk = new Set(MARKET), of = new Set(OFFICE), bl = new Set(BLADES);
  const boxes = pick((m) => m.st === 'flex' && !!m.c && up.has(m.c));
  const plates = pick((m) => m.st === 'galva' && !!m.c && up.has(m.c));
  const letters = pick((m) => m.st === 'channel' && !!m.c && up.has(m.c));
  const market = pick((m) => (m.st === 'flex' || m.st === 'galva') && !!m.c && mk.has(m.c));
  const office = pick((m) => m.st === 'channel' && !!m.c && of.has(m.c));
  const sheets = pick((m) => m.st === 'sheet' && !!m.c && up.has(m.c));
  const blades = pick((m) => m.st === 'vflex' && !!m.c && bl.has(m.c), true);
  const rents = pick((m) => m.st === 'banner' && m.c === 'rent');
  const ads = pick((m) => m.st === 'board');
  const stats = { buildings: 0, kept: 0, moved: 0, hidden: 0, noRoom: 0, panels: 0, sheets: 0, boards: 0, blades: 0, roofs: 0 };

  /** All the signs of building `b`: those of `map` that are its own, in order, and the added. */
  function plan(b: FillBld, map: readonly SignInst[], around: Around): FillSign[] {
    const { lk, w: W } = lookOf(b);
    const out: FillSign[] = [];
    // ---- the map's signs that hang on this building and on no other nearer to them
    const mine: { s: SignInst; w: Wall; u: number; off: number }[] = [];
    for (const s of map) {
      const h = hangs(b, s);
      if (!h) continue;
      let own = true;
      for (const o of around(s.x, s.z)) {
        if (o === b) continue;
        const g = hangs(o, s);
        if (g && (g.d < h.d - 1e-3 || (g.d < h.d + 1e-3 && o.id < b.id))) {
          own = false;
          break;
        }
      }
      if (own) mine.push({ s, w: h.w, u: h.u, off: h.off });
    }
    const front = b.shop.includes(1);
    if (!mine.length && !front && b.kind !== 2) return out;
    stats.buildings++;
    if (b.site === 1 || b.zone >= 6) return out; // (schools and universities: none)

    const { floorH: fh, winH, winW, colW } = lk;
    const Y = (j: number) => storeyY(lk, j);
    /** Something stands right before the wall at u (another building: nobody would see a sign). */
    const shut = (w: Wall, u: number) => {
      const t = Math.max(0.05, Math.min(w.len - 0.05, u)) / w.len;
      const x = w.ax + (w.bx - w.ax) * t + w.nx * 0.8, z = w.az + (w.bz - w.az) * t + w.nz * 0.8;
      return around(x, z).some((o) => o !== b && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && inPoly(x, z, o.pts));
    };
    /** At this place the sign stands before another building's wall rather than this one's, or
     * behind that building. */
    const amiss = (s: FillSign, w: Wall, u: number) => {
      if (shut(w, u)) return true;
      const h = hangs(b, s);
      if (!h || h.w !== w) return true;
      return around(s.x, s.z).some((o) => o !== b && (hangs(o, s)?.d ?? 9) < h.d + 0.02);
    };
    const occ = new Map<Wall, Rect[]>();
    const taken = (w: Wall, r: Rect, gap = 0) => (occ.get(w) ?? []).some((o) => r[0] < o[1] + gap && r[1] > o[0] - gap && r[2] < o[3] + gap && r[3] > o[2] - gap);
    const take = (w: Wall, r: Rect) => void (occ.get(w) ?? occ.set(w, []).get(w)!).push(r);
    const put = (s: SignInst, w: Wall, u: number, off: number, y: number, sw: number, sh: number, extra?: Partial<FillSign>) => {
      const t = u / w.len;
      if (b.mass && y > lk.groundH) {
        // (none over a terrace, nor across a stair's strip of glass)
        const top = (v: number) => topAt(b.mass, b.pts, b.h, w.ax + ((w.bx - w.ax) * v) / w.len - w.nx * 0.3, w.az + ((w.bz - w.az) * v) / w.len - w.nz * 0.3);
        const hw = s.mount === 0 && !s.vertical ? sw / 2 : 0.3;
        if (y + sh / 2 > Math.min(top(Math.max(0, u - hw)), top(Math.min(w.len, u + hw))) + 0.15) return stats.hidden++, false;
        if (!s.vertical && b.mass.zones.some((z) => z.wall === w.i && z.kind === PART.STAIR && u + hw > z.u0 + 0.05 && u - hw < z.u1 - 0.05)) return stats.hidden++, false;
      }
      const o: FillSign = { x: w.ax + (w.bx - w.ax) * t + w.nx * off, y, z: w.az + (w.bz - w.az) * t + w.nz * off, yaw: s.yaw, w: sw, h: sh, label: s.label, vertical: s.vertical, mount: s.mount, ...extra };
      if (amiss(o, w, u)) return stats.hidden++, false;
      return out.push(o), true;
    };
    /** The solid band over storey s's windows (s = 1: the 2nd floor): up to the next row's sills,
     * on the top storey to the parapet's head. */
    const band = (s: number): [number, number] => {
      const lo = Math.max(Y(s + 0.3 + winH) + 0.04, FASCIA_TOP);
      const next = Y(s + 1.3) < lk.fH - 0.9; // (the shader paints glass up to 0.9 m under the roof)
      return [lo, next ? Y(s + 1.3) - 0.04 : b.h + 0.1];
    };
    /** Storeys with a row of windows (or room for one). */
    const lv = Math.max(1, Math.floor(storeyOf(lk, lk.fH + 0.15) - 0.3 - winH) + 1);

    // ---- ground floor: as the map has it, on the wall
    const upper: typeof mine = [], standing: typeof mine = [];
    for (const q of mine) {
      const { s, w } = q;
      const flag = b.shop[w.i];
      if (s.mount === 5) {
        if (b.site === 0) out.push({ x: s.x, y: s.y, z: s.z, yaw: s.yaw, w: s.w, h: s.h, label: s.label, vertical: s.vertical, mount: s.mount });
        continue;
      }
      // a wall that faces no street, or an apartment block's gable: nothing hangs there
      if (flag === 0) continue;
      if (flag === 2 || w.len < 1.2) continue;
      // (a sticker for shop glass on a wall with none: there are doors and house windows there)
      if (flag !== 1 && s.mount === MOUNT_DECAL) continue;
      if (s.vertical && s.mount === 0) standing.push(q);
      else if (s.mount === 0 && s.y >= 4.6) upper.push(q);
      else {
        const sw = Math.min(s.w, w.len - 0.1), disc = s.mount === 4;
        const u = disc ? Math.max(0.3, Math.min(w.len - 0.3, q.u)) : Math.max(sw / 2 + 0.05, Math.min(w.len - sw / 2 - 0.05, q.u));
        // (a shop lower than its fascia wears it on the edge of its roof)
        const y = s.mount === 0 ? Math.min(s.y, b.h - 0.35 + s.h / 2) : s.y;
        if (sw < 1 && !disc && s.mount === 0) continue;
        const r: Rect = disc ? [u - 0.15, u + 0.15, y - s.h / 2, y + s.h / 2] : [u - sw / 2, u + sw / 2, y - s.h / 2, y + s.h / 2];
        if (s.mount === 0 || disc) {
          if (taken(w, r, -0.03)) {
            stats.noRoom++;
            continue;
          }
        }
        if (!put(s, w, u, s.mount === 1 || s.mount === 2 ? Math.max(0.03, Math.min(q.off, 0.2)) : Math.max(0.08, Math.min(q.off, 0.6)), y, disc ? s.w : sw, s.h)) continue;
        if (s.mount === 0 || disc) take(w, r);
        stats.kept++;
      }
    }

    // ---- projecting signs: over the fascia, inside the wall, one above the other
    if (b.site === 0) {
      let n = 0;
      const home = b.kind === 1 && kHs((Math.imul(Math.round(b.pts[0] * 4), 73856093) ^ Math.imul(Math.round(b.pts[1] * 4), 19349663) ^ b.seed) >>> 0, 59) >= HOUSE_UP;
      const most = home ? 0 : b.kind === 1 ? 1 : 9;
      for (const { s, w, u: u0, off } of standing) {
        const u = Math.max(0.4, Math.min(w.len - 0.4, u0));
        if (n >= most || w.len < 1.6) continue;
        const head = b.h + 0.1;
        let y0 = Math.max(s.y - s.h / 2, FASCIA_TOP + 0.05);
        for (const o of occ.get(w) ?? []) if (u + 0.35 > o[0] && u - 0.35 < o[1] && o[3] + 0.15 > y0) y0 = Math.max(y0, o[3] + 0.15);
        const k = Math.min(1, (head - y0) / s.h);
        if (k < 0.55 || s.h * k < 1.5) {
          stats.noRoom++;
          continue;
        }
        // (a smaller sign keeps its artwork's shape and its inner edge's gap to the wall)
        const sw = s.w * k, sh = s.h * k;
        if (!put(s, w, u, off - (s.w - sw) / 2, y0 + sh / 2, sw, sh, { iw: (atlas.signs[s.label]?.iw ?? s.w) * k })) continue;
        take(w, [u - 0.3, u + 0.3, y0, y0 + sh]);
        n++;
      }
      // ---- the map's upper panels: on the band over their storey's windows, lettering and
      // vacancy banners on the glass
      n = 0;
      for (const { s, w, u: u0, off } of upper) {
        const m = atlas.signs[s.label];
        if (!m || w.len < 1.8 || home || (b.kind === 1 && out.some((o) => o.vertical || o.y > 4.6))) continue;
        const glass = m.st === 'sheet' || m.st === 'banner';
        // (the data tool put panels 3.55 m and lettering 1.4-1.75 m over a storey's floor)
        const fl = s.y / STOREY, part = fl - Math.floor(fl);
        const want = Math.max(1, Math.min(lv - 1, Math.floor(fl) - (part < 0.25 ? 1 : 0)));
        let sw = Math.min(s.w, w.len - 0.3), done = false;
        let u = Math.max(sw / 2 + 0.15, Math.min(w.len - sw / 2 - 0.15, u0));
        // beside a projecting sign: the wider side of it
        for (const o of occ.get(w) ?? []) {
          if (o[1] - o[0] > 0.7 || o[1] < u - sw / 2 || o[0] > u + sw / 2) continue;
          const l = o[0] - 0.1 - (u - sw / 2), r = u + sw / 2 - (o[1] + 0.1);
          const a = l >= r ? u - sw / 2 : o[1] + 0.1;
          sw = Math.max(l, r);
          u = a + sw / 2;
        }
        if (sw < 1.6) {
          stats.noRoom++;
          continue;
        }
        for (const st of [want, want - 1, want + 1]) {
          if (st < 1 || st >= lv || st < lk.podStoreys) continue;
          let y: number, h = s.h;
          if (glass) {
            h = Math.min(h, winH * fh - 0.2);
            y = Y(st + 0.3 + winH / 2);
          } else {
            const [lo, hi] = band(st);
            h = Math.min(h, hi - lo - 0.04);
            y = (lo + hi) / 2;
            if (hi > b.h) y = Math.min(y, lo + 0.1 + h / 2);
          }
          if (h < 0.55 || taken(w, [u - sw / 2, u + sw / 2, y - h / 2, y + h / 2], 0.05)) continue;
          if (!put(s, w, u, Math.max(glass ? 0.05 : 0.15, Math.min(off, 0.6)), y, sw, h, h < s.h ? { iw: (m.iw * h) / s.h } : undefined)) break;
          take(w, [u - sw / 2, u + sw / 2, y - h / 2, y + h / 2]);
          (n++, (done = true), stats.kept++);
          if (Math.abs(y - s.y) > 0.05) stats.moved++;
          break;
        }
        if (!done) stats.noRoom++;
      }
    }
    if (!SIGN_FILL || b.site !== 0 || !boxes.length) return out;

    // ---- the floors to let: commercial and office blocks, the unknown ones and houses with a shop
    const z = b.zone, k = b.kind;
    if (z > 4 || k === 3 || k === 4 || k === 5 || k === 7 || lv < 2) return out;
    if (!front && k !== 2) return out;
    const s0 = b.seed;
    // (its place as well as its seed: many buildings share a seed)
    const hx = Math.round(b.pts[0] * 4) | 0, hz = Math.round(b.pts[1] * 4) | 0;
    const key = (Math.imul(hx, 73856093) ^ Math.imul(hz, 19349663) ^ s0) >>> 0;
    const rnd = (salt: number) => kHs(key, salt);
    // its fronts: the shop walls on the main road, or the longest one; of a corner block a second
    const fronts: { w: Wall; main: boolean; share: number }[] = [];
    {
      const c = W.filter((w) => w.len >= 4 && (b.shop[w.i] === 1 || (!front && b.shop[w.i] === 3)));
      const first = (w: Wall) => (b.road[w.i] === 3 ? 1000 : b.road[w.i] === 5 ? 500 : 0) + w.len;
      c.sort((p, q) => first(q) - first(p) || p.i - q.i);
      for (const w of c) {
        const main = b.road[w.i] === 3 || b.road[w.i] === 5;
        if (fronts.length && (k === 1 || (!main && w.len < fronts[0].w.len * 0.5))) continue;
        // (walls in a row are one front, broken by a step; round the corner: fewer)
        const turn = fronts.length > 0 && !fronts.some((o) => o.w.nx * w.nx + o.w.nz * w.nz > 0.9);
        if (turn && fronts.some((o) => o.share < 1)) continue;
        if (shut(w, w.len / 2)) continue;
        fronts.push({ w, main, share: turn ? 0.7 : 1 });
      }
    }
    if (!fronts.length) return out;
    const tower = (lk.curtain && b.h > 24) || (z === 3 && b.h > 24) || (k === 6 && b.h > 20) || b.h > 40;
    // one make of sign and one height for the building
    const make = rnd(61);
    const lane = fronts.some((q) => b.road[q.w.i] === 5) && !tower && rnd(69) < BOX_WALK;
    const set = lane ? boxes : tower ? (office.length ? office : letters) : z === 4 && market.length && make < 0.6 ? market : make < 0.55 ? boxes : make < 0.78 && plates.length ? plates : letters.length ? letters : boxes;
    const full = !tower && rnd(63) < 0.75; // panels from one end of the unit to the other
    const tall = 0.74 + 0.22 * rnd(65); // of the band between the windows
    let added = 0;
    for (const { w, main, share } of fronts) {
      const walk = b.road[w.i] === 5;
      const P = k === 1 ? ([walk ? LET_HOUSE_WALK : (LET_HOUSE[z] ?? 0), 0, 0] as const) : (walk ? LET_WALK : main ? LET_MAIN : LET_BACK)[z];
      const less = share * (front ? 1 : NO_SHOP) * (tower ? 0.5 : 1);
      // clear of the ends: the corner, and the projecting signs that stand there
      const ends: Rect[] = (occ.get(w) ?? []).filter((o) => o[1] - o[0] < 0.7);
      const a = ends.some((o) => o[0] < 1.5) ? 1.25 : 0.35, e = ends.some((o) => o[1] > w.len - 1.5) ? 1.25 : 0.35;
      const span = w.len - a - e;
      if (span < 2.2) continue;
      const units = Math.max(1, Math.round(span / (tower ? 14 : 6.5 + 2.5 * rnd(67))));
      // unit edges on the bays' edges, the same on every storey
      const cut: number[] = [];
      for (let q = 0; q <= units; q++) {
        let u = a + (span * q) / units;
        if (q > 0 && q < units) {
          const g = (Math.round((w.u0 + u) / colW) * colW) - w.u0;
          if (Math.abs(g - u) < span / units / 3) u = g;
        }
        cut.push(u);
      }
      const yaw = Math.atan2(w.nx, w.nz);
      const sign = (art: Art, u: number, off: number, y: number, sw: number, h: number) => {
        if (!put({ x: 0, y: 0, z: 0, yaw, w: sw, h, label: art.l, vertical: false, mount: 0 }, w, u, off, y, sw, h, { iw: h * art.aspect, fill: 1 })) return false;
        take(w, [u - sw / 2, u + sw / 2, y - h / 2, y + h / 2]);
        added++;
        return true;
      };
      const wide = winW >= 0.74 && !lk.curtain; // (narrow windows: letters would run over the piers)
      for (let s = Math.max(1, lk.podStoreys); s <= (tower ? 1 : 3) && s < lv; s++) {
        const salt = w.i * 64 + s * 16;
        // the storey as a whole is let or stands plain, a unit of it now and then the other way
        const let_ = rnd(1000 + salt) < P[s - 1] * less;
        const [lo, hi] = band(s);
        const h = Math.min(1.35, tall * (hi - lo), hi - lo - 0.06), y = hi > b.h ? lo + 0.05 + h / 2 : (lo + hi) / 2;
        const y0 = Y(s + 0.3), y1 = Y(s + 0.3 + winH);
        const board = !tower && s === 1 && lk.fH < 17 && y1 - y0 < 2.4 && rnd(1001 + salt) < (walk ? BOARD_WALK : (BOARD_P[z] ?? 0) * (main ? 2 : 1));
        for (let q = 0; q < units; q++) {
          const r = 1002 + salt * 8 + q * 101;
          if (let_ ? rnd(r) > 0.88 : rnd(r) > 0.05 * less || k === 1) continue;
          const uw = cut[q + 1] - cut[q], um = (cut[q] + cut[q + 1]) / 2;
          if (uw < 2.2 || shut(w, um) || shut(w, cut[q] + 0.3) || shut(w, cut[q + 1] - 0.3)) continue;
          const art = (v: Art[], j: number) => v[Math.floor(rnd(r + j) * v.length)];
          const clear = (u: number, sw: number, b0: number, b1: number) => !taken(w, [u - sw / 2, u + sw / 2, b0, b1], 0.12);
          if (board && y0 - 0.05 > FASCIA_TOP) {
            // over the whole window row, two tenants' boxes one on the other
            const sw = uw - (walk ? 0.85 : 0.3), h1 = (y1 - y0 + 0.1 - 0.1) / 2;
            if (clear(um, sw, y0 - 0.05, y1 + 0.05)) {
              const v = z === 4 && market.length ? market : boxes;
              if (h1 > 0.6) {
                if (sign(art(v, 7), um, 0.25, y0 - 0.05 + h1 / 2, sw, h1)) sign(art(v, 8), um, 0.25, y1 + 0.05 - h1 / 2, sw, h1);
              } else sign(art(v, 7), um, 0.25, (y0 + y1) / 2, sw, y1 - y0 + 0.1);
              stats.boards++;
              continue;
            }
          }
          const v = art(set, 7), natural = Math.max(2.4, h * v.aspect * 1.12 + 0.3);
          const sw = tower ? Math.min(uw - 0.6, h * v.aspect) : full ? uw - (walk ? 0.85 : 0.25) : Math.min(uw - 0.4, natural);
          const onGlass = wide && sheets.length > 0 && !tower;
          const lettering = () => {
            const g = art(sheets, 9), gh = Math.min(0.95, winH * fh - 0.35);
            const gw = Math.min(uw - 0.5, Math.max(1.9, gh * g.aspect));
            const gy = Y(s + 0.3 + winH * 0.5);
            if (gh < 0.5 || !clear(um, gw, gy - gh / 2, gy + gh / 2)) return;
            sign(g, um, 0.06, gy, gw, gh);
            stats.sheets++;
          };
          if (onGlass && rnd(r + 3) < SHEET_P) {
            lettering();
            continue;
          }
          if (h >= 0.6 && sw >= 1.6 && clear(um, sw, y - h / 2, y + h / 2)) {
            sign(v, um, 0.25, y, sw, h);
            stats.panels++;
            if (main && onGlass && rnd(r + 4) < (DOUBLE_P[z] ?? 0)) lettering();
          } else if (onGlass) lettering();
        }
      }
    }

    // ---- and on a pedestrian street and in the lanes round it, at the joints between its tenants
    for (const { w } of fronts) {
      const rate = b.road[w.i] === 5 ? BLADE_WALK : b.road[w.i] === 4 && z === 2 && front ? BLADE_LANE : 0;
      if (!rate || tower || !blades.length || lk.fH < 5.5 || w.len < 4) continue;
      const n = Math.max(1, Math.round(w.len / 6.5));
      for (let q = 0; q <= n; q++) {
        const r = 1500 + w.i * 32 + q * 5, u = Math.min(w.len - 0.55, Math.max(0.55, (w.len * q) / n));
        if (rnd(r) > rate || shut(w, u)) continue;
        const v = blades[Math.floor(rnd(r + 1) * blades.length)], sw = 0.62 + 0.2 * rnd(r + 2);
        const y0 = FASCIA_TOP + 0.15 + 0.5 * rnd(r + 3), sh = Math.min(b.h - 0.15 - y0, sw * v.aspect);
        if (sh < 1.3 || taken(w, [u - 0.3, u + 0.3, y0, y0 + sh], 0.05)) continue;
        if (put({ x: 0, y: 0, z: 0, yaw: Math.atan2(w.nx, w.nz) - Math.PI / 2, w: sw, h: sh, label: v.l, vertical: true, mount: 0 }, w, u, 0.2 + sw / 2, y0 + sh / 2, sw, sh, { fill: 1 })) {
          take(w, [u - 0.3, u + 0.3, y0, y0 + sh]);
          stats.blades++;
        }
      }
    }

    // ---- one projecting sign for a let block that has none, at the first end of its front
    // (always the same end: two neighbours' never meet at their common corner)
    const any = [...occ.values()].some((v) => v.some((o) => o[1] - o[0] < 0.7));
    if (!any && added > 0 && k !== 1 && !tower && lv >= 3 && blades.length) {
      const { w, main } = fronts[0];
      const v = blades[Math.floor(rnd(83) * blades.length)], u = 0.55, sw = 0.72;
      const top = Math.min(b.h - 0.2, Y(3.3 + winH)), sh = Math.min(top - FASCIA_TOP - 0.1, sw * v.aspect);
      const y0 = FASCIA_TOP + 0.1, off = 0.62;
      if (rnd(81) < (main ? BLADE_MAIN : BLADE_BACK) && sh > 2 && w.len > 5) {
        if (!taken(w, [u - 0.3, u + 0.3, y0, y0 + sh]) && put({ x: 0, y: 0, z: 0, yaw: Math.atan2(w.nx, w.nz) - Math.PI / 2, w: sw, h: sh, label: v.l, vertical: true, mount: 0 }, w, u, off, y0 + sh / 2, sw, sh, { fill: 1 })) stats.blades++;
      }
    }

    // ---- a framed sign on the roof over the main front: to let (임대), or an advert
    if (front && k !== 1 && !tower && z > 0 && lv >= 3 && lv <= 8 && fronts[0].w.len >= 6 && (rents.length || ads.length) && rnd(71) < ROOF_P) {
      const { w } = fronts[0];
      const rent = !ads.length || rnd(72) < 0.6;
      const v = rent && rents.length ? rents : ads, art = v[Math.floor(rnd(73) * v.length)];
      const h = rent ? 1.4 + 0.5 * rnd(74) : 2.2 + 0.8 * rnd(74);
      const sw = Math.min(w.len * 0.7, h * art.aspect * (rent ? 0.75 : 1), rent ? 7 : 10);
      const t = 0.5 + (rnd(75) - 0.5) * Math.max(0, 1 - (sw + 0.6) / w.len);
      // set back 0.8 m from the parapet, its foot 1.1 m over the roof (which is lifted by the pad)
      const x = w.ax + (w.bx - w.ax) * t - w.nx * 0.8, zz = w.az + (w.bz - w.az) * t - w.nz * 0.8;
      out.push({ x, y: b.h + padOf(b.pts) - terrainT(x, zz) + 1.1 + h / 2, z: zz, yaw: Math.atan2(w.nx, w.nz), w: sw, h, label: art.l, vertical: false, mount: 0, iw: h * art.aspect, fill: 2 });
      stats.roofs++;
    }
    return out;
  }
  return { plan, stats };
}

/** Side of the squares the buildings are looked up by (m). */
const GRID = 32;
/** How far round a sign cell the buildings are read (m): the longest buildings are filed by their
 * first corner. */
const MARGIN = 150;

/** The buildings round the sign cells (CELL m), from the core's streaming cells, kept a few at a time. */
export function signBuildings(game: { ground_cell_size(): number; facade_cell(cx: number, cz: number): Float32Array | number[]; wall_roads(cx: number, cz: number): Uint8Array | number[]; masses(cx: number, cz: number): Float32Array | number[] }, CELL: number, surveyed: SurveyedLook[] = []) {
  const cs = game.ground_cell_size();
  const big = new Map<string, FillBld[]>();
  const grid = new Map<string, FillBld[]>();
  const squares = (b: FillBld, f: (k: string) => void) => {
    for (let gx = Math.floor((b.x0 - 2) / GRID); gx <= Math.floor((b.x1 + 2) / GRID); gx++) for (let gz = Math.floor((b.z0 - 2) / GRID); gz <= Math.floor((b.z1 + 2) / GRID); gz++) f(`${gx},${gz}`);
  };
  const parse = (bx: number, bz: number) => {
    const key = `${bx},${bz}`;
    const had = big.get(key);
    if (had) {
      // (the least lately used goes first)
      big.delete(key);
      big.set(key, had);
      return;
    }
    const list: FillBld[] = [];
    const d = game.facade_cell(bx, bz);
    // (the same walls in the same order, a byte each)
    const rd = game.wall_roads(bx, bz);
    const masses = massesOf(game, bx, bz);
    let o = 0, w = 0;
    while (o < d.length) {
      const n = d[o + 1], seed = d[o + 3];
      const b: FillBld = { id: d[o], n, h: d[o + 2], seed, zone: Math.floor(seed / 8192), kind: d[o + 4], style: d[o + 5], levels: d[o + 6], ...storeysAt(d, o), gf: groundPlanAt(d, o), pts: new Float32Array(n * 2), shop: new Uint8Array(n), road: new Uint8Array(n), site: 0, mass: masses.get(d[o]), x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
      o += BLD_HEAD;
      for (let i = 0; i < n; i++) {
        const x = (b.pts[i * 2] = d[o]), z = (b.pts[i * 2 + 1] = d[o + 1]);
        (b.x0 = Math.min(b.x0, x)), (b.x1 = Math.max(b.x1, x)), (b.z0 = Math.min(b.z0, z)), (b.z1 = Math.max(b.z1, z));
        b.shop[i] = d[o + 2];
        b.road[i] = rd[w] & 7;
        b.site = rd[w] >> 3;
        o += 3;
        w++;
      }
      list.push(b);
      squares(b, (k) => void (grid.get(k) ?? grid.set(k, []).get(k)!).push(b));
    }
    for (const r of surveyed) {
      const b = (grid.get(`${Math.floor(r.x / GRID)},${Math.floor(r.z / GRID)}`) ?? []).find((q) => inPoly(r.x, r.z, q.pts));
      if (b) (b.row = r), looks.delete(b);
    }
    big.set(key, list);
  };
  const NONE: FillBld[] = [];
  return {
    /** The buildings of the 32 m square of (x, z). */
    around: (x: number, z: number): readonly FillBld[] => grid.get(`${Math.floor(x / GRID)},${Math.floor(z / GRID)}`) ?? NONE,
    /** Read what sign cell (ix, iz) needs; the buildings that touch it (within 2 m). */
    touching(ix: number, iz: number): FillBld[] {
      const x0 = ix * CELL, z0 = iz * CELL;
      for (let cx = Math.floor((x0 - MARGIN) / cs); cx <= Math.floor((x0 + CELL + MARGIN) / cs); cx++) for (let cz = Math.floor((z0 - MARGIN) / cs); cz <= Math.floor((z0 + CELL + MARGIN) / cs); cz++) parse(cx, cz);
      while (big.size > 12) {
        const [k, list] = big.entries().next().value!;
        big.delete(k);
        const gone = new Set(list);
        const seen = new Set<string>();
        for (const b of list)
          squares(b, (q) => {
            if (seen.has(q)) return;
            seen.add(q);
            const v = grid.get(q)!.filter((p) => !gone.has(p));
            if (v.length) grid.set(q, v);
            else grid.delete(q);
          });
      }
      const out = new Set<FillBld>();
      for (let gx = Math.floor((x0 - 2) / GRID); gx <= Math.floor((x0 + CELL + 2) / GRID); gx++)
        for (let gz = Math.floor((z0 - 2) / GRID); gz <= Math.floor((z0 + CELL + 2) / GRID); gz++)
          for (const b of grid.get(`${gx},${gz}`) ?? NONE) if (b.x1 > x0 - 2 && b.x0 < x0 + CELL + 2 && b.z1 > z0 - 2 && b.z0 < z0 + CELL + 2) out.add(b);
      return [...out];
    },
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
