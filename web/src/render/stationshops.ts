// Shops in the station halls. Which trades a station has comes from the operator's lease register
// (sim/stations.ts stationShops: station, line, trade, floor area); where each unit sits along the
// hall walls, its name and its fittings are composed here. A unit is a bay opening off a concourse
// wall (a real space in the core, so the player walks in), or a flat front on the wall for a
// vacant unit (rolling shutter), a let office (frosted glazing), vending machines and lockers.
//
// Bay frame: origin at the middle of the opening on the wall line, +v into the bay, +u to the
// left of someone facing in; heights from the hall floor.

import * as THREE from 'three';
import { Builder, canvasTex, rectIndex, rng } from './station';
import { bmMaterial } from './bmtex';
import type { ShopTrade } from '../sim/stations';
import type { Walker } from './humans';
import { objTex, TEX } from './objtex';
import { buildCvs, cvsDoor, cvsKiosk } from './cvsstore';
import { paint } from './paintlater';

export type Trade = ShopTrade | 'vending' | 'locker';
export interface ShopUnit { trade: Trade; area: number }

export interface Shop {
  hall: number;
  trade: Trade;
  name: string;
  sub: string;
  /** Middle of the shop's front (out in the hall, `d` before the wall), hall floor height. */
  x: number; z: number; y: number;
  /** Unit vector from the front towards the wall behind, and its heading. */
  nx: number; nz: number; yaw: number;
  /** Width along the wall, and how far the shop stands out from it into the hall (0: a flat front on the wall). */
  w: number; d: number;
  /** Clear height of the hall at the wall. */
  clear: number;
  /** A street store (render/storefront.ts): nothing set out in front, no returns round the sides. */
  street?: boolean;
}

/** Where a shop serves (its counter, a vending machine's slot): the shop (index in the plan), its trade and name. */
export interface ShopPoint { x: number; z: number; name: string; item: string; price: number; heal: number; hall: number; shop: number; trade: Trade }
/** Someone behind a counter: the shop (index in the plan) they work in. */
export type ShopClerk = Walker & { shop: number };

interface SpaceLike { kind: number; cx: number; cz: number; yaw: number; hx: number; hz: number; level: number; y0?: number }
const CONCOURSE = 0;
const EXIT_STAIR = 2;
const PLAT_STAIR = 4;
const F_GATES = 1, F_MACHINES = 2, F_EXIT_SIGN = 3, F_ESCALATOR = 4, F_SHUTTER = 5;
/** Clear height of a bay (kta_core::subway::H_SHOP). */
const H = 2.6;
const FONT = '"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

const inRect = (r: SpaceLike, x: number, z: number, m: number) => {
  const c = Math.cos(r.yaw), s = Math.sin(r.yaw), dx = x - r.cx, dz = z - r.cz;
  return Math.abs(dx * c - dz * s) <= r.hx + m && Math.abs(dx * s + dz * c) <= r.hz + m;
};
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Front width and bay depth of a unit from its trade and let area. */
function sizeOf(u: ShopUnit): [number, number] {
  const a = Math.max(4, u.area || 12);
  if (u.trade === 'vending') return [2.4, 0];
  if (u.trade === 'locker') return [3.4, 0];
  if (u.trade === 'vacant' || u.trade === 'office') return [clamp(Math.round(Math.sqrt(a) * 2.2) / 2, 3, 6), 0];
  // Shops in the photographs are boxes built out from the wall, a few metres deep.
  // Convenience stores large enough to walk into get the depth for an aisle each side of a
  // gondola between the coolers and the window (cvsstore.ts); the small ones are kiosks.
  if (u.trade === 'cvs' && a >= 18) return [clamp(Math.round((a / 3.9) * 2) / 2, 4.8, 9), 3.9];
  const d = a >= 18 ? 3.4 : a >= 9 ? 2.9 : 2.4;
  return [clamp(Math.round((a / d) * 2) / 2, 3, 7.5), d];
}

// ------------------------------------------------------------------ names (all invented)
export const NAMES: Record<Trade, [string, string][]> = {
  cvs: [['GG24', 'CONVENIENCE STORE'], ['CUZ', '(Be)cause · 24H'], ['SIX-TEN', 'ALWAYS OPEN']],
  food: [['역전분식', '김밥 · 어묵 · 떡볶이'], ['빵굽는 승강장', 'BAKERY · COFFEE'], ['호두과자 정거장', '갓 구운 호두과자'], ['커피플랫폼', 'TAKE-OUT COFFEE'], ['토스트 3번칸', 'TOAST · JUICE'], ['만주굽는집', '한 봉지 3,000원'], ['꼬마김밥 환승점', 'GIMBAP TO GO'], ['와플대합실', 'WAFFLE · ICE CREAM'], ['엄마손김밥', '김밥 · 라면 · 우동'], ['옛날호떡 · 어묵', '따끈한 어묵 국물'], ['역전다방', '커피 · 쌍화차 · 토스트'], ['할매토스트', '계란토스트 2,500원'], ['천원빵집', '전 품목 1,000원'], ['과일정거장', '제철 과일 · 컵과일'], ['브레드앤레일', 'DAILY BAKERY'], ['천원의 빵', '카스텔라 · 크림빵'], ['밀밭제과', '매일 굽는 빵']],
  fashion: [['데일리룩 역점', 'WOMEN · CASUAL'], ['옷걸이 9900', '전 품목 균일가'], ['양말천국', 'SOCKS · INNERWEAR'], ['모자와 스카프', 'HAT · SCARF'], ['에브리웨어', 'EVERYDAY WEAR'], ['루즈핏 상점', 'KNIT · SHIRTS'], ['구두와 가방', 'SHOES · BAGS'], ['출근길 옷장', 'OFFICE LOOK'], ['보세창고 대방출', '티셔츠 5,000원 균일'], ['서울양말', '양말 · 스타킹 · 내의'], ['이모네 옷가게', '바지 · 조끼 · 몸빼'], ['점포정리 SALE', '전 품목 50%'], ['수입의류 할인매장', '구제 · 수입의류'], ['수입의류 창고', '한 벌 9,900원']],
  beauty: [['뷰티스탑', 'COSMETICS'], ['코스메 정거장', 'SKIN CARE · MAKE-UP'], ['립앤네일', 'LIP · NAIL'], ['향기노선', 'PERFUME · BODY'], ['화장품 할인매장', '정품 30~70% 할인'], ['미용재료 백화점', '가발 · 헤어핀 · 네일']],
  flower: [['꽃길 플라워', 'FLOWER · PLANT'], ['역앞 꽃집', '꽃다발 · 화분'], ['플로라 스테이션', 'FLOWER SHOP'], ['역전꽃집', '꽃바구니 · 화환 · 배달']],
  pharmacy: [['한걸음약국', '약 PHARMACY'], ['플랫폼약국', '약 PHARMACY'], ['환승약국', '약 PHARMACY']],
  misc: [['폰케이스 팩토리', 'CASE · CHARGER'], ['수선 · 열쇠 · 도장', '구두수선 30분'], ['복권방 행운역', 'LOTTERY'], ['시계 · 안경줄', '배터리 교체'], ['액세서리 1000', 'ACCESSORY'], ['우산 · 잡화', 'UMBRELLA · GOODS'], ['이어폰 상점', 'AUDIO · CABLE'], ['문구 정거장', 'STATIONERY'], ['건강잡화', '찜질 · 보호대'], ['만물잡화', '건전지 · 우산 · 장갑'], ['도장 · 열쇠 · 구두', '즉석 수선'], ['중앙복권', '로또 · 연금복권'], ['휴대폰 악세사리', '케이스 · 충전기 · 필름'], ['벨트 · 지갑 · 가방', '소가죽 만원부터'], ['효자손 건강용품', '안마기 · 파스 · 깔창']],
  print: [['무인 프린트존', 'PRINT · COPY · SCAN']],
  mealkit: [['오늘한끼', '무인 밀키트'], ['집밥정거장', 'MEAL KIT 24H']],
  office: [['사무실', 'OFFICE']],
  vacant: [['', '']],
  vending: [['', '']],
  locker: [['물품보관함', 'LOCKERS']],
};
/** Sign colours per trade: background, lettering. */
const SIGN: Record<Trade, [string, string]> = {
  cvs: ['#f4f1ea', '#2f3a8c'], food: ['#5a2f1c', '#f6e7c8'], fashion: ['#1d1d1f', '#f3efe6'], beauty: ['#f3dfe2', '#7a2a44'], flower: ['#2f4a35', '#f1ecd6'],
  pharmacy: ['#f7f7f2', '#1f7a4a'], misc: ['#23405e', '#f4f1e8'], print: ['#e9eef2', '#1c5f8a'], mealkit: ['#f2ead8', '#8a3b1e'], office: ['#d9dcdd', '#3b4246'],
  vacant: ['#b9bbb8', '#8a8c88'], vending: ['#222', '#fff'], locker: ['#3d4a55', '#f0f0ea'],
};
const CVS_SIGN: Record<string, [string, string]> = { GG24: ['#f2f4f5', '#1d6f8e'], CUZ: ['#f5f2ec', '#5c3a8a'], 'SIX-TEN': ['#f7f5ee', '#2d7a46'] };
/** What the counter sells (trades with none are for looking only). */
const SELL: Partial<Record<Trade, [string, number, number]>> = {
  food: ['간식', 3500, 20], cvs: ['삼각김밥과 음료', 2800, 15], pharmacy: ['상비약', 6000, 45], mealkit: ['밀키트', 8900, 30], vending: ['캔 음료', 1500, 6],
};

// ------------------------------------------------------------------ placement
export interface PlanHall { x: number; z: number; units: ShopUnit[]; seed: number }

/**
 * Lay each hall's units along its free concourse walls: clear of the passages, the gate lines and
 * the ticket machines, with nothing else behind the wall where a bay goes. Units that do not fit
 * are left out.
 */
export function planShops(spaces: SpaceLike[], W: Float32Array, F: Float32Array, halls: PlanHall[]): Shop[] {
  const lvl0 = spaces.filter((s) => s.level === 0);
  const concs = lvl0.filter((s) => s.kind === CONCOURSE);
  if (!concs.length || !halls.length) return [];
  const keep: [number, number, number][] = [];
  for (let i = 0; i < F.length; i += 7) {
    const [k, x, z, yaw, a] = [F[i], F[i + 1], F[i + 3], F[i + 4], F[i + 5]];
    if (k === F_MACHINES) keep.push([x, z, 5]);
    else if (k === F_EXIT_SIGN || k === F_SHUTTER) keep.push([x, z, 3.5]);
    else if (k === F_GATES) for (const e of [-1, 1]) keep.push([x + Math.cos(yaw) * e * a * 0.5, z - Math.sin(yaw) * e * a * 0.5, 2.8]);
  }
  // The shop stands in the hall: the floor it takes, and a strip in front for the goods set out
  // and the people looking at them, must be hall floor clear of the wells and the gate lines.
  const DEEP = [0.5, 1.4, 2.3, 3.2, 4.1, 4.9];
  // (platform stairs are platform-level spaces: a side platform's stair runs up beside the hall
  // wall, so its well must keep the shops off that stretch of wall), with room to step off at
  // either end of a flight
  const RUNOFF = 2.4;
  const wells: SpaceLike[] = spaces.filter((q) => q.kind === PLAT_STAIR).map((q) => ({ ...q, hz: q.hz + RUNOFF }));
  for (let i = 0; i < F.length; i += 7) if (F[i] === F_ESCALATOR) wells.push({ kind: PLAT_STAIR, cx: F[i + 1], cz: F[i + 3], yaw: F[i + 4], hx: 1.15, hz: F[i + 5] / 2 + RUNOFF, level: 0 });
  // a street stair that comes down into the hall, and its landing
  for (const q of spaces) if (q.kind === EXIT_STAIR) wells.push({ ...q, hz: q.hz + 3.3 });
  // (looked up by 32 m cell: the whole map has some 90 000 wall pieces and thousands of each)
  const concsAt = rectIndex(concs);
  const wellsAt = rectIndex(wells);
  const keepAt = rectIndex(keep.map(([x, z, r]) => ({ cx: x, cz: z, yaw: 0, hx: r, hz: r, k: [x, z, r] as [number, number, number] })));
  const kept = (px: number, pz: number, f: number) => keepAt(px, pz).some(({ k: [kx, kz, r] }) => Math.hypot(px - kx, pz - kz) < r * f);
  interface Run { hall: number; x: number; z: number; y: number; tx: number; tz: number; nx: number; nz: number; len: number; clear: number; key: number }
  const runs: Run[] = [];
  for (let i = 0; i < W.length; i += 8) {
    const [x0, z0, x1, z1, f0, f1, clear, level] = [W[i], W[i + 1], W[i + 2], W[i + 3], W[i + 4], W[i + 5], W[i + 6], W[i + 7]];
    const len = Math.hypot(x1 - x0, z1 - z0);
    if (level !== 0 || len < 5 || Math.abs(f1 - f0) > 0.01) continue;
    const tx = (x1 - x0) / len, tz = (z1 - z0) / len;
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    // the hall on this wall's floor (a box stacks a hall at each of its upper levels)
    const onFloor = (c: SpaceLike) => Math.abs((c.y0 ?? f0) - f0) < 0.01;
    const a = concsAt(mx - tz * 0.3, mz + tx * 0.3).find((c) => onFloor(c) && inRect(c, mx - tz * 0.3, mz + tx * 0.3, 0)), b = concsAt(mx + tz * 0.3, mz - tx * 0.3).find((c) => onFloor(c) && inRect(c, mx + tz * 0.3, mz - tx * 0.3, 0));
    if (!!a === !!b) continue;
    const conc = (a ?? b)!;
    // into the bay: away from the hall
    const nx = a ? tz : -tz, nz = a ? -tx : tx;
    const free = (s: number) => {
      const px = x0 + tx * s, pz = z0 + tz * s;
      if (kept(px, pz, 1)) return false;
      return !DEEP.some((d) => {
        const qx = px - nx * d, qz = pz - nz * d;
        return !inRect(conc, qx, qz, 0) || wellsAt(qx, qz).some((q) => inRect(q, qx, qz, 0.8)) || kept(qx, qz, 0.7);
      });
    };
    let hall = 0;
    halls.forEach((h, k) => {
      if (Math.hypot(h.x - mx, h.z - mz) < Math.hypot(halls[hall].x - mx, halls[hall].z - mz)) hall = k;
    });
    let s0 = -1;
    for (let s = 1; ; s += 0.5) {
      const ok = s <= len - 1 && free(s);
      if (ok && s0 < 0) s0 = s;
      if (!ok && s0 >= 0) {
        const l = s - 0.5 - s0;
        if (l >= 3) {
          const cx = x0 + tx * (s0 + l / 2), cz = z0 + tz * (s0 + l / 2);
          const lz = (cx - conc.cx) * Math.sin(conc.yaw) + (cz - conc.cz) * Math.cos(conc.yaw);
          const lx = (cx - conc.cx) * Math.cos(conc.yaw) - (cz - conc.cz) * Math.sin(conc.yaw);
          // (the top hall's walls first: the one the street exits come down to)
          // (a tall concourse's shops have fronts of the common height: render/surfacestation.ts)
          runs.push({ hall, x: x0 + tx * s0, z: z0 + tz * s0, y: f0, tx, tz, nx, nz, len: l, clear: clear > 6 ? 3.3 : clear, key: Math.round(-f0 * 10) * 10000 + Math.round(lz) * 4 + (lx > 0 ? 1 : 0) });
        }
        s0 = -1;
      }
      if (s > len - 1) break;
    }
  }
  const out: Shop[] = [];
  halls.forEach((h, hi) => {
    const rs = runs.filter((r) => r.hall === hi).sort((p, q) => p.key - q.key);
    if (!rs.length) return;
    const dims = h.units.map(sizeOf);
    const total = rs.reduce((n, r) => n + r.len, 0);
    let need = dims.reduce((n, d) => n + d[0], 0);
    // A station with more units than wall: narrower fronts (never under 3 m) before any is left out.
    const room = total * 0.9 - 1.2 * (h.units.length + rs.length);
    if (need > room) {
      const f = Math.max(0.45, room / need);
      for (const d of dims) if (d[1] > 0) d[0] = Math.max(3, Math.round(d[0] * f * 2) / 2);
      need = dims.reduce((n, d) => n + d[0], 0);
    }
    const gap = Math.max(1.2, (total - need) / (h.units.length + rs.length));
    const lead = Math.min(gap / 2, 2.5);
    const R = rng(h.seed);
    const used = new Map<Trade, number>();
    let ri = 0, cur = lead;
    h.units.forEach((u, k) => {
      const [w, d] = dims[k];
      while (ri < rs.length && cur + w > rs[ri].len) (ri++, (cur = lead));
      if (ri >= rs.length) return;
      const r = rs[ri], s = cur + w / 2;
      const list = NAMES[u.trade];
      const n = used.get(u.trade) ?? Math.floor(R() * list.length);
      used.set(u.trade, n + 1);
      const [name, sub] = list[n % list.length];
      out.push({ hall: hi, trade: u.trade, name, sub, x: r.x + r.tx * s - r.nx * d, z: r.z + r.tz * s - r.nz * d, y: r.y, nx: r.nx, nz: r.nz, yaw: Math.atan2(r.nx, r.nz), w, d, clear: r.clear });
      cur += w + gap;
    });
  });
  return out;
}

// ------------------------------------------------------------------ textures
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const lit = (map: THREE.Texture, glow: number, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: new THREE.Color(glow, glow, glow), roughness: 0.6, side: THREE.DoubleSide, ...o });

type Style = 'bag' | 'bottle' | 'box' | 'tube' | 'peg' | 'fold' | 'bucket' | 'can';
interface RowsOpt { bg: string; shelf: string; rows: number; pal: string[]; styles: Style[]; seed: number; fridge?: boolean; tags?: boolean }

/** A 2 m wide, 2 m tall run of shelving seen from the front: rows of goods, shelf edges, price tags. */
function rowsTex(o: RowsOpt) {
  return canvasTex(512, 512, (g) => {
    const R = rng(o.seed);
    const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
    g.fillStyle = o.bg;
    g.fillRect(0, 0, 512, 512);
    const rh = 512 / o.rows;
    for (let r = 0; r < o.rows; r++) {
      const y1 = (r + 1) * rh - 9, style = o.styles[r % o.styles.length];
      // depth shade under the shelf above
      const sh = g.createLinearGradient(0, r * rh, 0, r * rh + rh * 0.45);
      sh.addColorStop(0, o.fridge ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.32)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = sh;
      g.fillRect(0, r * rh, 512, rh * 0.45);
      let x = 3;
      while (x < 506) {
        const col = pick(o.pal);
        let w = 20, h = rh - 20;
        if (style === 'bag') (w = 26 + R() * 16), (h = rh * (0.62 + R() * 0.2));
        else if (style === 'bottle') (w = 15 + R() * 6), (h = rh * (0.6 + R() * 0.25));
        else if (style === 'can') (w = 15), (h = rh * 0.42);
        else if (style === 'box') (w = 22 + R() * 26), (h = rh * (0.4 + R() * 0.4));
        else if (style === 'tube') (w = 9 + R() * 7), (h = rh * (0.3 + R() * 0.35));
        else if (style === 'fold') (w = 54 + R() * 14), (h = rh * 0.78);
        else if (style === 'bucket') (w = 50 + R() * 20), (h = rh * 0.86);
        else if (style === 'peg') (w = 22 + R() * 10), (h = rh * 0.74);
        if (x + w > 508) break;
        const y0 = y1 - h;
        // several facings of the same product stand side by side
        const n = style === 'fold' || style === 'bucket' ? 1 : 1 + Math.floor(R() * 3);
        for (let k = 0; k < n && x + w <= 508; k++) {
          if (style === 'bottle') {
            g.fillStyle = col;
            g.fillRect(x + 1, y0 + h * 0.28, w - 2, h * 0.72);
            g.fillRect(x + w * 0.3, y0, w * 0.4, h * 0.3);
            g.fillStyle = 'rgba(255,255,255,0.85)';
            g.fillRect(x + 1, y0 + h * 0.48, w - 2, h * 0.22);
            g.fillStyle = 'rgba(20,20,20,0.75)';
            g.fillRect(x + w * 0.3, y0, w * 0.4, 4);
          } else if (style === 'can') {
            g.fillStyle = col;
            g.fillRect(x + 1, y0, w - 2, h);
            g.fillStyle = 'rgba(255,255,255,0.5)';
            g.fillRect(x + 3, y0 + 2, 3, h - 4);
            g.fillStyle = 'rgba(210,210,210,0.9)';
            g.fillRect(x + 1, y0, w - 2, 3);
          } else if (style === 'fold') {
            // a stack of folded clothes
            const layers = 4 + Math.floor(R() * 4), lh = h / layers;
            for (let q = 0; q < layers; q++) {
              g.fillStyle = q % 2 ? col : pick(o.pal);
              g.fillRect(x + 2, y0 + q * lh + 1, w - 4, lh - 2);
              g.fillStyle = 'rgba(0,0,0,0.18)';
              g.fillRect(x + 2, y0 + (q + 1) * lh - 3, w - 4, 2);
            }
          } else if (style === 'bucket') {
            // a bucket of cut flowers: leaves, heads, the bucket below
            g.fillStyle = '#3d6a3f';
            g.fillRect(x + w * 0.2, y0 + h * 0.3, w * 0.6, h * 0.4);
            for (let q = 0; q < 16; q++) {
              g.fillStyle = q % 5 === 0 ? '#4d7c48' : pick(o.pal);
              g.beginPath();
              g.arc(x + w * (0.16 + R() * 0.68), y0 + h * (0.06 + R() * 0.36), 5 + R() * 4, 0, 7);
              g.fill();
            }
            g.fillStyle = '#2b2d2f';
            g.fillRect(x + w * 0.22, y0 + h * 0.66, w * 0.56, h * 0.34);
            g.fillStyle = 'rgba(255,255,255,0.14)';
            g.fillRect(x + w * 0.26, y0 + h * 0.66, 4, h * 0.34);
          } else if (style === 'peg') {
            // a carded item hanging from a hook
            g.fillStyle = '#9a9c9e';
            g.fillRect(x + w / 2 - 1, y0 - 6, 2, 8);
            g.fillStyle = '#f1f0ec';
            g.fillRect(x + 1, y0, w - 2, h);
            g.fillStyle = col;
            g.fillRect(x + 4, y0 + h * 0.22, w - 8, h * 0.62);
            g.fillStyle = 'rgba(255,255,255,0.3)';
            g.fillRect(x + 6, y0 + h * 0.26, 3, h * 0.5);
          } else {
            g.fillStyle = col;
            g.fillRect(x + 1, y0, w - 2, h);
            // label block and a darker foot
            g.fillStyle = style === 'bag' ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.62)';
            g.fillRect(x + 4, y0 + h * 0.3, w - 8, h * (style === 'tube' ? 0.2 : 0.3));
            g.fillStyle = 'rgba(0,0,0,0.5)';
            g.fillRect(x + 6, y0 + h * 0.36, (w - 12) * (0.5 + R() * 0.5), 2);
            g.fillStyle = 'rgba(0,0,0,0.14)';
            g.fillRect(x + 1, y0 + h * 0.84, w - 2, h * 0.16);
            if (style === 'bag') {
              g.fillStyle = 'rgba(255,255,255,0.22)';
              g.fillRect(x + 1, y0, w - 2, 4);
            }
          }
          g.fillStyle = 'rgba(0,0,0,0.25)';
          g.fillRect(x + w - 1, y0, 1, h);
          x += w;
        }
        x += style === 'peg' || style === 'bucket' ? 8 : 2;
      }
      // shelf edge with price tags
      g.fillStyle = o.shelf;
      g.fillRect(0, y1, 512, 9);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(0, y1 + 7, 512, 2);
      if (o.tags !== false) {
        for (let tx = 6; tx < 500; tx += 30 + R() * 22) {
          g.fillStyle = R() < 0.18 ? '#f0d24a' : '#fbfbf7';
          g.fillRect(tx, y1 + 1, 16, 6);
          g.fillStyle = '#333';
          g.fillRect(tx + 2, y1 + 3, 8, 2);
        }
      }
    }
    if (o.fridge) {
      // glass doors: frames every 0.66 m, handles, a cold sheen
      for (let k = 0; k <= 3; k++) {
        g.fillStyle = '#2a2d30';
        g.fillRect(Math.min(506, k * 170.6), 0, 6, 512);
      }
      g.fillRect(0, 0, 512, 10);
      g.fillRect(0, 500, 512, 12);
      g.fillStyle = '#c9ccd0';
      for (let k = 0; k < 3; k++) g.fillRect(k * 170.6 + 150, 200, 5, 110);
      const sheen = g.createLinearGradient(0, 0, 512, 512);
      sheen.addColorStop(0, 'rgba(255,255,255,0.10)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(180,220,255,0.10)');
      g.fillStyle = sheen;
      g.fillRect(0, 0, 512, 512);
    }
  });
}

/** Eight garments on hangers side by side, each seen flat (transparent round them). */
function hangTex(seed: number, pal: string[]) {
  return canvasTex(512, 256, (g) => {
    const R = rng(seed);
    g.clearRect(0, 0, 512, 256);
    for (let k = 0; k < 8; k++) {
      const x = k * 64, col = pal[(k * 3 + Math.floor(R() * 3)) % pal.length], len = 150 + R() * 86, long = R() < 0.35;
      // hook and hanger
      g.strokeStyle = '#8f9396';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x + 32, 0);
      g.lineTo(x + 32, 14);
      g.moveTo(x + 8, 30);
      g.lineTo(x + 32, 14);
      g.lineTo(x + 56, 30);
      g.stroke();
      // shoulders, body, sleeves
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + 24, 20);
      g.lineTo(x + 40, 20);
      g.lineTo(x + 61, 34);
      g.lineTo(x + (long ? 62 : 58), long ? 120 : 70);
      g.lineTo(x + 50, long ? 120 : 70);
      g.lineTo(x + 50, 20 + len);
      g.lineTo(x + 14, 20 + len);
      g.lineTo(x + 14, long ? 120 : 70);
      g.lineTo(x + (long ? 2 : 6), long ? 120 : 70);
      g.lineTo(x + 3, 34);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.2)';
      g.fillRect(x + 44, 40, 6, len - 22);
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.fillRect(x + 16, 40, 5, len - 22);
      // neckline, a tag
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.beginPath();
      g.ellipse(x + 32, 22, 7, 5, 0, 0, Math.PI);
      g.fill();
      if (R() < 0.5) {
        g.fillStyle = '#f3f1ea';
        g.fillRect(x + 38, 60, 8, 12);
      }
    }
  }, true, true);
}

/** Board texture: draw with a 2D context sized w × h. */
const board = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const t = canvasTex(w, h, draw, true, false);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  return t;
};

/** How a shop presents itself: a tidy new unit, or one of the two kinds of sign the older
 * arcades are full of (a printed flex lightbox in loud colours; cut letters on white acrylic). */
type Age = 'new' | 'flex' | 'acryl';
const ageOf = (s: Shop): Age => {
  if (s.trade === 'cvs' || s.trade === 'pharmacy' || s.trade === 'print' || s.trade === 'mealkit' || s.trade === 'office' || s.trade === 'vacant' || s.trade === 'vending' || s.trade === 'locker') return 'new';
  if (s.trade === 'food' && /천원|과일|브레드|제과/.test(s.name)) return 'new';
  if (/수입의류/.test(s.name)) return 'new';
  const h = hash(s.name + '|' + s.trade) % 100;
  return h < 46 ? 'flex' : h < 74 ? 'acryl' : 'new';
};
const FLEX: [string, string, string][] = [['#e8b923', '#b3161c', '#1b1b1b'], ['#b7191f', '#fff3c2', '#ffd21f'], ['#1f4fa3', '#ffffff', '#ffd21f'], ['#1f6a3c', '#fff7b0', '#ffffff'], ['#f08a1c', '#1b1b1b', '#7a1016'], ['#5a1f6e', '#ffe45a', '#ffffff']];

/** An old lightbox sign: loud ground, heavy outlined name, what is sold, the lamp tubes showing
 * through the yellowed sheet and the grime the years left. */
function oldSignTex(s: Shop, age: Age) {
  const W = Math.round(clamp(s.w * 150, 384, 1024)), Hh = 96;
  const h = hash(s.name);
  return board(W, Hh, (g) => {
    const [bg, fg, ac] = age === 'flex' ? FLEX[h % FLEX.length] : ['#f1eee2', ['#b3161c', '#1f3f93', '#1f6a3c', '#222222'][h % 4], '#b3161c'];
    g.fillStyle = bg;
    g.fillRect(0, 0, W, Hh);
    if (age === 'flex') {
      // a second colour block at one end, as printed signs have
      g.fillStyle = ac;
      g.fillRect(h % 2 ? 0 : W - 86, 0, 86, Hh);
      g.fillStyle = bg;
      g.font = `900 22px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const tag = ['세일', '할인', '도매', '균일가', '전문'][h % 5];
      g.save();
      g.translate((h % 2 ? 0 : W - 86) + 43, Hh / 2);
      g.fillText(tag, 0, 0);
      g.restore();
    } else {
      g.strokeStyle = fg;
      g.lineWidth = 5;
      g.strokeRect(5, 5, W - 10, Hh - 10);
    }
    const x0 = (age === 'flex' && h % 2 ? 86 : 0) + 22, x1 = W - (age === 'flex' && !(h % 2) ? 86 : 0) - 18;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    let size = 54;
    g.font = `900 ${size}px ${FONT}`;
    while (size > 26 && g.measureText(s.name).width > (x1 - x0) * 0.62) g.font = `900 ${(size -= 2)}px ${FONT}`;
    if (age === 'flex') {
      g.lineJoin = 'round';
      g.lineWidth = 8;
      g.strokeStyle = fg === '#1b1b1b' ? '#ffffff' : '#141414';
      g.strokeText(s.name, x0, Hh / 2 + 1);
    }
    g.fillStyle = fg;
    g.fillText(s.name, x0, Hh / 2 + 1);
    const nw = g.measureText(s.name).width;
    g.font = `700 21px ${FONT}`;
    g.fillStyle = age === 'flex' ? ac : '#333';
    const sub = s.sub, sw = g.measureText(sub).width;
    if (x0 + nw + 24 + sw < x1) {
      g.textAlign = 'right';
      g.fillText(sub, x1, Hh / 2 - 14);
      g.font = `600 17px ${FONT}`;
      g.fillStyle = age === 'flex' ? fg : '#555';
      g.fillText(`지하상가 ${1 + (h % 38)}호`, x1, Hh / 2 + 16);
    }
    // the tubes behind: brighter bands, dim ends, one tube going
    for (let x = 0; x < W; x += 4) {
      const t = (x / W) * Math.max(2, Math.round(s.w / 1.2));
      const band = 0.5 + 0.5 * Math.cos(t * Math.PI * 2);
      const dead = Math.floor(t) === h % 5 ? 0.16 : 0;
      g.fillStyle = `rgba(20,14,6,${(0.05 + 0.13 * band + dead).toFixed(3)})`;
      g.fillRect(x, 0, 4, Hh);
    }
    // yellowing, dust along the top edge, a run of dirt
    const y = g.createLinearGradient(0, 0, 0, Hh);
    y.addColorStop(0, 'rgba(70,52,20,0.34)');
    y.addColorStop(0.25, 'rgba(120,96,40,0.1)');
    y.addColorStop(1, 'rgba(90,70,30,0.16)');
    g.fillStyle = y;
    g.fillRect(0, 0, W, Hh);
    for (let k = 0; k < 5; k++) {
      const x = ((h >>> (k * 5)) % 997) / 997 * W;
      g.fillStyle = 'rgba(40,30,16,0.14)';
      g.fillRect(x, 0, 3 + (k % 3) * 2, 20 + ((h >>> k) % 50));
    }
  });
}

/** How a food unit is fitted out, from its name (each after photographs of that kind of shop). */
type FoodKind = 'cheap' | 'fruit' | 'cafe' | 'bakery' | 'snack';
const foodKind = (name: string): FoodKind => (/천원/.test(name) ? 'cheap' : /과일/.test(name) ? 'fruit' : /브레드/.test(name) ? 'cafe' : /빵|제과|와플|만주|호두|토스트|커피|다방/.test(name) ? 'bakery' : 'snack');

/** Signs of the shop kinds that have a look of their own. */
function kindSignTex(s: Shop, kind: FoodKind) {
  const W = Math.round(clamp(s.w * 150, 384, 1024)), Hh = 96;
  return board(W, Hh, (g) => {
    g.textBaseline = 'middle';
    if (kind === 'cheap') {
      // a printed yellow banner tied over the fascia
      g.fillStyle = '#f6d21c';
      g.fillRect(0, 0, W, Hh);
      g.textAlign = 'left';
      g.fillStyle = '#16335f';
      const k = Math.min(1, W / 700);
      g.font = `900 ${Math.round(44 * k)}px ${FONT}`;
      g.fillText('크림빵 · 카스텔라', 18, Hh / 2 + 2);
      const w = g.measureText('크림빵 · 카스텔라').width;
      g.lineJoin = 'round';
      g.lineWidth = 9;
      g.strokeStyle = '#ffffff';
      g.font = `900 ${Math.round(74 * k)}px ${FONT}`;
      g.strokeText('1,000원', 18 + w + 22, Hh / 2 + 4);
      g.fillStyle = '#d11a1f';
      g.fillText('1,000원', 18 + w + 22, Hh / 2 + 4);
      // eyelets and creases
      g.fillStyle = 'rgba(60,50,10,0.5)';
      for (let x = 14; x < W; x += 120) for (const y of [8, Hh - 8]) g.fillRect(x - 3, y - 3, 6, 6);
      for (let x = 90; x < W; x += 170) {
        g.fillStyle = 'rgba(120,96,0,0.12)';
        g.fillRect(x, 0, 5, Hh);
      }
    } else if (kind === 'cafe') {
      // letters standing off a wall of white slats, lit from behind
      for (let y = 0; y < Hh; y += 12) {
        g.fillStyle = '#4a4640';
        g.fillRect(0, y, W, 12);
        g.fillStyle = y % 24 ? '#f1eee6' : '#f8f6f0';
        g.fillRect(0, y, W, 9);
      }
      g.textAlign = 'center';
      g.shadowColor = 'rgba(255,236,190,0.95)';
      g.shadowBlur = 14;
      g.fillStyle = '#2f2a26';
      g.font = `800 50px ${FONT}`;
      g.fillText(s.name, W / 2, Hh / 2 - 12);
      g.font = `600 19px ${FONT}`;
      g.fillText(s.sub, W / 2, Hh / 2 + 28);
    } else {
      // cut-out lit letters on a dark band, a round mark before them
      g.fillStyle = '#1b1d1c';
      g.fillRect(0, 0, W, Hh);
      g.font = `900 56px ${FONT}`;
      const w = g.measureText(s.name).width, x0 = W / 2 - w / 2 + 34;
      g.fillStyle = '#3fae4a';
      g.beginPath();
      g.arc(x0 - 50, Hh / 2, 32, 0, 7);
      g.fill();
      g.fillStyle = '#f4f6ee';
      g.font = `800 20px ${FONT}`;
      g.textAlign = 'center';
      g.fillText('과일', x0 - 50, Hh / 2 - 9);
      g.fillText('매일', x0 - 50, Hh / 2 + 13);
      g.textAlign = 'left';
      g.font = `900 56px ${FONT}`;
      g.shadowColor = 'rgba(160,255,120,0.8)';
      g.shadowBlur = 12;
      [...s.name].forEach((ch, i) => {
        g.fillStyle = i % 2 ? '#f2d83a' : '#58c456';
        g.fillText(ch, x0 + g.measureText(s.name.slice(0, i)).width, Hh / 2 + 2);
      });
    }
  });
}

function signTex(s: Shop) {
  if (s.trade === 'food') {
    const k = foodKind(s.name);
    if (k === 'cheap' || k === 'fruit' || k === 'cafe') return kindSignTex(s, k);
  }
  const age = ageOf(s);
  if (age !== 'new') return oldSignTex(s, age);
  const [bg, fg] = (s.trade === 'cvs' ? CVS_SIGN[s.name] : undefined) ?? SIGN[s.trade];
  const W = Math.round(clamp(s.w * 150, 384, 1024)), Hh = 96;
  return board(W, Hh, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, Hh);
    if (s.trade === 'vacant') {
      // the last tenant's sign taken down: faded panel, fixing holes
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(W * 0.2, 18, W * 0.6, Hh - 36);
      g.fillStyle = '#6f716d';
      for (const x of [W * 0.2, W * 0.8]) for (const y of [22, Hh - 22]) g.fillRect(x - 2, y - 2, 4, 4);
      return;
    }
    g.fillStyle = fg;
    g.textBaseline = 'middle';
    if (s.trade === 'cvs') {
      g.fillRect(0, Hh - 14, W, 14);
      g.fillStyle = fg;
    }
    if (s.trade === 'pharmacy') {
      // green cross
      g.fillRect(34, Hh / 2 - 8, 44, 16);
      g.fillRect(48, Hh / 2 - 22, 16, 44);
    }
    const x0 = s.trade === 'pharmacy' ? 100 : 28;
    g.textAlign = 'left';
    g.font = `800 ${s.name.length > 8 ? 40 : 48}px ${FONT}`;
    g.fillText(s.name, x0, Hh / 2 - (s.trade === 'cvs' ? 6 : 0));
    const nw = g.measureText(s.name).width;
    g.font = `500 20px ${FONT}`;
    g.globalAlpha = 0.78;
    if (x0 + nw + 30 + g.measureText(s.sub).width < W - 16) {
      g.textAlign = 'right';
      g.fillText(s.sub, W - 24, Hh / 2 - (s.trade === 'cvs' ? 6 : 0));
    }
    g.globalAlpha = 1;
  });
}

/** Hand-written price cards on fluorescent paper, eight to a sheet (4 x 2). */
function cardsTex() {
  const words: [string, string][] = [['5,000', '균일가'], ['만원', '2장'], ['세일', '50%'], ['1+1', '오늘만'], ['3,000', '양말 5족'], ['창고', '대방출'], ['9,900', '바지'], ['정리', '폐업세일']];
  const paper = ['#f6f03a', '#ff7fb0', '#7af06a', '#ffa23a', '#f6f03a', '#fdfbf0', '#7ad8f6', '#ff7fb0'];
  return board(1024, 512, (g) => {
    words.forEach(([a, b], k) => {
      const x = (k % 4) * 256, y = Math.floor(k / 4) * 256;
      g.fillStyle = paper[k];
      g.fillRect(x, y, 256, 256);
      // the marker hand: heavy, leaning, never quite level
      g.save();
      g.translate(x + 128, y + 128);
      g.rotate(((k * 37) % 9 - 4) * 0.012);
      g.transform(1, 0, -0.12, 1, 0, 0);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = k % 3 === 1 ? '#151515' : '#c4161c';
      g.font = `900 ${a.length > 3 ? 84 : 104}px ${FONT}`;
      g.fillText(a, 0, -34);
      g.fillStyle = '#151515';
      g.font = `900 52px ${FONT}`;
      g.fillText(b, 0, 62);
      g.lineWidth = 7;
      g.strokeStyle = g.fillStyle;
      g.beginPath();
      g.moveTo(-92, 100);
      g.lineTo(96, 94);
      g.stroke();
      g.restore();
      // tape at the top, a curl of shade at the bottom
      g.fillStyle = 'rgba(230,225,200,0.8)';
      g.fillRect(x + 96, y, 64, 20);
      g.fillStyle = 'rgba(0,0,0,0.1)';
      g.fillRect(x, y + 236, 256, 20);
    });
  });
}

const MENU: Record<string, [string, string][]> = {
  역전분식: [['김밥', '3,500'], ['참치김밥', '4,500'], ['떡볶이', '4,500'], ['어묵 (2개)', '2,000'], ['순대', '4,500'], ['라면', '4,000']],
  '빵굽는 승강장': [['소금빵', '2,800'], ['크루아상', '3,200'], ['단팥빵', '2,000'], ['샌드위치', '4,900'], ['아메리카노', '2,500'], ['카페라테', '3,300']],
  '호두과자 정거장': [['호두과자 10개', '3,000'], ['호두과자 20개', '5,000'], ['선물세트', '12,000'], ['땅콩과자', '3,000'], ['식혜', '2,000'], ['생수', '1,000']],
  커피플랫폼: [['아메리카노', '2,000'], ['카페라테', '2,900'], ['바닐라라테', '3,400'], ['아이스티', '2,500'], ['레모네이드', '3,200'], ['쿠키', '1,800']],
  '토스트 3번칸': [['햄치즈 토스트', '3,300'], ['베이컨 토스트', '3,900'], ['감자 토스트', '3,600'], ['생과일주스', '3,500'], ['우유', '1,500'], ['커피', '2,000']],
  만주굽는집: [['만주 한 봉지', '3,000'], ['만주 두 봉지', '5,500'], ['커스터드 만주', '3,500'], ['군밤', '5,000'], ['식혜', '2,000'], ['생수', '1,000']],
  '꼬마김밥 환승점': [['꼬마김밥 6줄', '3,500'], ['꼬마김밥 10줄', '5,500'], ['유부초밥', '4,000'], ['컵떡볶이', '3,000'], ['어묵 국물', '1,000'], ['음료', '1,500']],
  와플대합실: [['생크림 와플', '2,500'], ['사과잼 와플', '2,500'], ['초코 와플', '3,000'], ['소프트 아이스크림', '2,000'], ['커피', '2,000'], ['핫초코', '2,800']],
};
/** Two standing banners side by side (invented offers). */
function bannerTex() {
  return board(512, 720, (g) => {
    const draw = (x: number, bg: string, fg: string, head: string, lines: string[], price: string) => {
      g.fillStyle = bg;
      g.fillRect(x, 0, 256, 720);
      g.fillStyle = fg;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `800 54px ${FONT}`;
      g.fillText(head, x + 128, 90);
      g.fillRect(x + 40, 140, 176, 4);
      g.font = `600 30px ${FONT}`;
      lines.forEach((l, i) => g.fillText(l, x + 128, 200 + i * 48));
      // the picture: a cup
      g.beginPath();
      g.moveTo(x + 78, 400);
      g.lineTo(x + 178, 400);
      g.lineTo(x + 162, 560);
      g.lineTo(x + 94, 560);
      g.closePath();
      g.fill();
      g.fillStyle = bg;
      g.fillRect(x + 84, 440, 88, 46);
      g.fillStyle = '#ffe14a';
      g.font = `900 60px ${FONT}`;
      g.fillText(price, x + 128, 640);
    };
    draw(0, '#1f2a33', '#f3efe6', '원두커피', ['갓 내린 한 잔', '아이스 가능'], '1,200');
    draw(256, '#f1ede2', '#7a2f1e', '도시락', ['매일 새로 들어와요', '전자레인지 무료'], '4,500');
  });
}

/** Sale posters as hung across the front of the clothes shops: two side by side. */
function saleTex() {
  return board(512, 340, (g) => {
    const draw = (x: number, head: string, sub: string) => {
      g.fillStyle = '#c9232b';
      g.fillRect(x, 0, 256, 340);
      g.strokeStyle = '#f6e9c8';
      g.lineWidth = 6;
      g.strokeRect(x + 12, 12, 232, 316);
      g.fillStyle = '#fff6e0';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `900 64px ${FONT}`;
      g.fillText(head.slice(0, 2), x + 128, 92);
      g.fillText(head.slice(2), x + 128, 168);
      g.font = `700 36px ${FONT}`;
      g.fillStyle = '#ffe14a';
      g.fillText(sub, x + 128, 262);
    };
    draw(0, '파격세일', '50~70% off');
    draw(256, '창고정리', '5,000원부터');
  });
}

/** Price sheets written by hand with a marker, as stuck on the snack carts: 8 across 4 x 2. */
function paperTex() {
  const T = [['떡', '1팩 2,000원', '2팩 3,000원'], ['옛날과자', '1봉지', '3,000원'], ['구운계란', '3개', '2,000원'], ['찹쌀약과', '', '2,000원'], ['쑥콩찰떡', '', '5,000원'], ['누룽지', '', '4,000원'], ['붕어빵', '5개', '3,000원'], ['꽈배기', '3개', '2,000원']];
  return board(1024, 512, (g) => {
    T.forEach(([a, b, c], k) => {
      const x = (k % 4) * 256, y = Math.floor(k / 4) * 256;
      g.fillStyle = '#f7f5ee';
      g.fillRect(x + 6, y + 6, 244, 244);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.save();
      g.translate(x + 128, y + 128);
      g.rotate(((k * 37) % 7 - 3) * 0.012);
      g.fillStyle = '#16171a';
      g.font = `800 ${a.length > 3 ? 54 : 78}px ${FONT}`;
      g.fillText(a, 0, -66);
      g.font = `700 40px ${FONT}`;
      if (b) g.fillText(b, 0, 6);
      g.fillStyle = '#c4202a';
      g.font = `800 50px ${FONT}`;
      g.fillText(c, 0, b ? 72 : 44);
      g.restore();
    });
  });
}

/** Shoes set out in rows on stepped shelves. */
function shoesTex(seed: number) {
  const R = rng(seed);
  return board(512, 256, (g) => {
    g.fillStyle = '#ecebe6';
    g.fillRect(0, 0, 512, 256);
    const pal = ['#1b1b1d', '#3a2a22', '#6b4a33', '#8a8d92', '#f1efe9', '#7a1f2a', '#23314a', '#c9a27a'];
    for (let r = 0; r < 4; r++) {
      const y = r * 64;
      g.fillStyle = '#cfcdc6';
      g.fillRect(0, y + 56, 512, 8);
      for (let x = 6; x < 506; x += 30 + R() * 6) {
        g.fillStyle = pal[Math.floor(R() * pal.length)];
        const h = 18 + R() * 16;
        g.beginPath();
        g.moveTo(x, y + 56);
        g.lineTo(x, y + 56 - h);
        g.quadraticCurveTo(x + 8, y + 56 - h - 4, x + 11, y + 56 - h * 0.55);
        g.quadraticCurveTo(x + 22, y + 56 - h * 0.4, x + 26, y + 50);
        g.lineTo(x + 26, y + 56);
        g.closePath();
        g.fill();
      }
    }
  });
}

/** Bread in clear wrappers heaped on a table, seen from above: loaves, buns, sponge slabs, each with its label. */
function breadTex(seed: number) {
  const R = rng(seed);
  return board(512, 512, (g) => {
    g.fillStyle = '#b98f58';
    g.fillRect(0, 0, 512, 512);
    const crust = ['#c98a3c', '#b8742c', '#d9a654', '#a8642a', '#e2c078', '#8e5524', '#d6b06a', '#e8cf9a'];
    for (let k = 0; k < 150; k++) {
      const x = R() * 512, y = R() * 512, w = 44 + R() * 34, h = 30 + R() * 22, a = (R() - 0.5) * 1.6, kind = Math.floor(R() * 3);
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = 'rgba(40,24,8,0.3)';
      g.fillRect(-w / 2 + 3, -h / 2 + 4, w, h);
      // the wrapper
      g.fillStyle = 'rgba(238,236,226,0.55)';
      g.fillRect(-w / 2, -h / 2, w, h);
      const c = crust[Math.floor(R() * crust.length)];
      g.fillStyle = c;
      g.beginPath();
      if (kind === 0) g.ellipse(0, 0, w * 0.4, h * 0.4, 0, 0, 7);
      else if (kind === 1) g.rect(-w * 0.4, -h * 0.36, w * 0.8, h * 0.72);
      else {
        g.ellipse(-w * 0.2, 0, w * 0.2, h * 0.36, 0, 0, 7);
        g.ellipse(w * 0.2, 0, w * 0.2, h * 0.36, 0, 0, 7);
      }
      g.fill();
      g.fillStyle = 'rgba(70,36,10,0.35)';
      if (kind === 1) for (let i = -2; i <= 2; i++) g.fillRect(i * w * 0.14 - 1, -h * 0.34, 2, h * 0.68);
      else g.fillRect(-w * 0.2, -h * 0.05, w * 0.4, h * 0.1);
      // glare on the film, the price sticker
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(-w * 0.42, -h * 0.42, w * 0.5, 3);
      g.fillRect(-w * 0.45, -h * 0.3, 3, h * 0.5);
      if (R() < 0.45) {
        g.fillStyle = R() < 0.5 ? '#f4f1e6' : '#e8c62a';
        g.fillRect(w * 0.1, h * 0.1, w * 0.28, h * 0.26);
        g.fillStyle = '#b01c22';
        g.fillRect(w * 0.14, h * 0.2, w * 0.2, 3);
      }
      g.restore();
    }
  });
}

/** Wooden trays of wrapped bread set at a slope on a counter, each with a white price ticket on its lip. */
function trayBreadTex(seed: number) {
  const R = rng(seed);
  return board(1024, 256, (g) => {
    g.fillStyle = '#3a2a1c';
    g.fillRect(0, 0, 1024, 256);
    const crust = ['#c98a3c', '#b8742c', '#d9a654', '#a8642a', '#e2c078', '#8e5524'];
    for (let k = 0; k < 6; k++) {
      const x0 = k * 170.6 + 4, w = 162;
      g.fillStyle = '#b07a3e';
      g.fillRect(x0, 4, w, 248);
      g.fillStyle = '#d2a468';
      g.fillRect(x0 + 8, 12, w - 16, 204);
      for (let i = 0; i < w - 16; i += 9) {
        g.fillStyle = 'rgba(90,56,22,0.12)';
        g.fillRect(x0 + 8 + i, 12, 2, 204);
      }
      const c = crust[Math.floor(R() * crust.length)], round = R() < 0.5;
      for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) {
        if (R() < 0.15) continue;
        const cx = x0 + 46 + q * 70 + (R() - 0.5) * 8, cy = 48 + r * 66 + (R() - 0.5) * 8;
        g.fillStyle = 'rgba(40,24,8,0.3)';
        g.fillRect(cx - 30, cy - 24, 64, 54);
        g.fillStyle = 'rgba(240,238,228,0.6)';
        g.fillRect(cx - 33, cy - 28, 66, 56);
        g.fillStyle = c;
        g.beginPath();
        if (round) g.ellipse(cx, cy, 26, 21, 0, 0, 7);
        else g.rect(cx - 27, cy - 19, 54, 38);
        g.fill();
        g.fillStyle = 'rgba(255,240,200,0.35)';
        g.beginPath();
        g.ellipse(cx - 6, cy - 6, 13, 8, 0, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.fillRect(cx - 30, cy - 25, 34, 3);
      }
      // ticket on the lip
      g.fillStyle = '#f6f4ec';
      g.fillRect(x0 + 44, 214, 76, 38);
      g.fillStyle = '#26272a';
      g.fillRect(x0 + 52, 222, 44, 4);
      g.fillStyle = '#b01c22';
      g.font = `800 17px ${FONT}`;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText(['1,400', '2,000', '1,800', '2,500', '3,000', '1,500'][Math.floor(R() * 6)], x0 + 82, 240);
    }
  });
}

/** Clothes thrown in a bin: sleeves and legs every way up. */
function clothHeapTex(seed: number, pal: string[]) {
  const R = rng(seed);
  return board(512, 512, (g) => {
    g.fillStyle = '#2c2a2c';
    g.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 170; k++) {
      const x = R() * 512, y = R() * 512, w = 60 + R() * 80, h = 26 + R() * 44;
      g.save();
      g.translate(x, y);
      g.rotate(R() * 6.3);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(-w / 2 + 3, -h / 2 + 5, w, h);
      g.fillStyle = pal[Math.floor(R() * pal.length)];
      g.beginPath();
      g.moveTo(-w / 2, -h / 2);
      g.quadraticCurveTo(0, -h / 2 - 8 * R(), w / 2, -h / 2 + 4);
      g.lineTo(w / 2 - 6 * R(), h / 2);
      g.quadraticCurveTo(0, h / 2 + 6 * R(), -w / 2 + 5, h / 2 - 3);
      g.closePath();
      g.fill();
      // folds
      for (let i = 0; i < 3; i++) {
        g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.22)';
        g.lineWidth = 2;
        g.beginPath();
        const fx = (R() - 0.5) * w * 0.8;
        g.moveTo(fx, -h / 2);
        g.quadraticCurveTo(fx + 10 * (R() - 0.5), 0, fx + 14 * (R() - 0.5), h / 2);
        g.stroke();
      }
      g.restore();
    }
  });
}

/** Fruit set out in round red baskets on a table, a black card with the price chalked on by each kind. */
function fruitTex(seed: number) {
  const R = rng(seed);
  const kinds: [string, string, number][] = [['#f0c232', '#c99a1c', 5], ['#e8a01e', '#b8721a', 5], ['#d8452e', '#9a2416', 5], ['#f2d9a0', '#e79a8a', 4], ['#7aa83a', '#4f7a22', 4], ['#6a2f6e', '#3a1840', 9], ['#f0e0b0', '#d9bf7a', 6], ['#e86a3a', '#b8421c', 5]];
  return board(1024, 512, (g) => {
    g.fillStyle = '#4a7a3a';
    g.fillRect(0, 0, 1024, 512);
    for (let c = 0; c < 8; c++) {
      const [a, b, n] = kinds[(c + Math.floor(R() * 3)) % kinds.length];
      for (let r = 0; r < 4; r++) {
        const cx = 64 + c * 128 + (R() - 0.5) * 6, cy = 64 + r * 128 + (R() - 0.5) * 6;
        g.fillStyle = 'rgba(0,0,0,0.3)';
        g.beginPath();
        g.ellipse(cx + 4, cy + 6, 58, 58, 0, 0, 7);
        g.fill();
        g.fillStyle = '#c8261e';
        g.beginPath();
        g.ellipse(cx, cy, 58, 58, 0, 0, 7);
        g.fill();
        g.fillStyle = '#8f1712';
        g.beginPath();
        g.ellipse(cx, cy, 48, 48, 0, 0, 7);
        g.fill();
        for (let i = 0; i < n; i++) {
          const t = (i / Math.max(1, n - 1)) * 6.283, rr = i === 0 ? 0 : 27, fr = n > 6 ? 15 : 21;
          const fx = cx + Math.cos(t) * rr, fy = cy + Math.sin(t) * rr;
          g.fillStyle = b;
          g.beginPath();
          g.ellipse(fx + 1, fy + 2, fr, fr, 0, 0, 7);
          g.fill();
          g.fillStyle = a;
          g.beginPath();
          g.ellipse(fx, fy, fr - 1.5, fr - 1.5, 0, 0, 7);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.4)';
          g.beginPath();
          g.ellipse(fx - fr * 0.3, fy - fr * 0.35, fr * 0.3, fr * 0.2, -0.6, 0, 7);
          g.fill();
        }
      }
    }
  });
}

/** Black cards with the price chalked on, eight to a sheet (4 x 2). */
function chalkTex() {
  const T: [string, string][] = [['참외', '10,000'], ['복숭아', '10,000'], ['체리 1팩', '15,000'], ['바나나', '4,000'], ['사과 5개', '10,000'], ['귤 한바구니', '5,000'], ['샤인머스캣', '12,000'], ['컵과일', '3,500']];
  return board(1024, 512, (g) => {
    T.forEach(([a, b], k) => {
      const x = (k % 4) * 256, y = Math.floor(k / 4) * 256;
      g.fillStyle = '#17181a';
      g.fillRect(x + 4, y + 4, 248, 248);
      g.save();
      g.translate(x + 128, y + 128);
      g.rotate(((k * 29) % 7 - 3) * 0.014);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#f2f0e6';
      g.font = `700 ${a.length > 4 ? 46 : 62}px ${FONT}`;
      g.fillText(a, 0, -52);
      g.fillStyle = k % 2 ? '#f4e36a' : '#f6f4ea';
      g.font = `800 72px ${FONT}`;
      g.fillText(b, 0, 44);
      g.restore();
    });
  });
}

/** White glazed brick tiles in half bond, grey joints, as on a bakery counter front. */
function brickTileTex() {
  const t = canvasTex(256, 256, (g) => {
    g.fillStyle = '#9a9c9a';
    g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
      const x = c * 64 + (r % 2) * 32, y = r * 32;
      const k = 236 + ((r * 7 + c * 13) % 5) * 3;
      g.fillStyle = `rgb(${k},${k},${k - 4})`;
      g.fillRect(x + 1.5, y + 1.5, 61, 29);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x + 4, y + 4, 54, 3);
      g.fillStyle = 'rgba(0,0,0,0.06)';
      g.fillRect(x + 2, y + 25, 60, 5);
    }
  });
  return t;
}

/** Horizontal white slats with the shadow gap between, cladding a shop's fascia. */
function slatTex() {
  return canvasTex(64, 256, (g) => {
    for (let r = 0; r < 8; r++) {
      const y = r * 32;
      g.fillStyle = '#4a4640';
      g.fillRect(0, y, 64, 32);
      const gr = g.createLinearGradient(0, y, 0, y + 24);
      gr.addColorStop(0, '#fbfaf6');
      gr.addColorStop(0.7, '#e9e6de');
      gr.addColorStop(1, '#c9c5bb');
      g.fillStyle = gr;
      g.fillRect(0, y, 64, 24);
    }
  });
}

/** The yellow printed banners of a 1,000-won bread stall: the table skirts (upper half) and a standing notice (lower half). */
function cheapTex() {
  return board(1024, 512, (g) => {
    g.fillStyle = '#f6d21c';
    g.fillRect(0, 0, 1024, 512);
    g.textBaseline = 'middle';
    const skirt = (x: number, a: string, b: string) => {
      g.textAlign = 'left';
      g.fillStyle = '#16335f';
      g.font = `900 84px ${FONT}`;
      g.fillText(a, x + 22, 128);
      const w = g.measureText(a).width;
      g.lineJoin = 'round';
      g.lineWidth = 12;
      g.strokeStyle = '#ffffff';
      g.font = `900 132px ${FONT}`;
      g.strokeText(b, x + 40 + w, 132);
      g.fillStyle = '#d11a1f';
      g.fillText(b, x + 40 + w, 132);
    };
    skirt(0, '오늘 구운 빵', '전부 다');
    g.fillStyle = '#d11a1f';
    g.fillRect(0, 250, 1024, 12);
    // lower half: two panels
    g.textAlign = 'center';
    g.fillStyle = '#d11a1f';
    g.fillRect(0, 262, 512, 250);
    g.fillStyle = '#fff6c8';
    g.font = `900 170px ${FONT}`;
    g.fillText('1,000', 230, 392);
    g.font = `900 70px ${FONT}`;
    g.fillText('원', 462, 420);
    g.fillStyle = '#16335f';
    g.font = `900 84px ${FONT}`;
    g.fillText('치즈·호두·크림', 768, 340);
    g.fillStyle = '#d11a1f';
    g.fillText('카스텔라', 768, 440);
  });
}

/** A tall standing banner of a discount clothes shop: yellow ground, two words to a line. */
function tallBannerTex() {
  return board(256, 768, (g) => {
    g.fillStyle = '#f4cf1a';
    g.fillRect(0, 0, 256, 768);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 112px ${FONT}`;
    ['수입', '의류', '할인', '매장'].forEach((t, i) => {
      g.fillStyle = i < 2 ? '#1c3f9a' : '#d11a1f';
      g.fillText(t, 128, 110 + i * 182);
    });
  });
}

/** Pale oak boards (1.2 m square): shop floors, furniture, trays. */
function oakTex() {
  const R = rng(61);
  return canvasTex(512, 512, (g) => {
    for (let b = 0; b < 8; b++) {
      const k = R();
      g.fillStyle = `rgb(${Math.round(196 + k * 26)},${Math.round(158 + k * 24)},${Math.round(108 + k * 22)})`;
      g.fillRect(b * 64, 0, 64, 512);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${R() < 0.5 ? '110,74,36' : '236,208,160'},${(0.05 + R() * 0.1).toFixed(3)})`;
        g.fillRect(b * 64 + R() * 62, 0, 1 + R() * 2, 512);
      }
      g.fillStyle = 'rgba(70,44,20,0.5)';
      g.fillRect(b * 64, 0, 1.5, 512);
      const y = R() * 512;
      g.fillRect(b * 64, y, 64, 1.5);
    }
  });
}

/** Corrugated cardboard: a carton's side with its tape and a printed mark (0.5 m). */
function cardboardTex() {
  const R = rng(62);
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#b98d5a';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '90,62,30' : '226,190,140'},${(0.03 + R() * 0.06).toFixed(3)})`;
      g.fillRect(R() * 256, R() * 256, 20 + R() * 60, 1.5);
    }
    g.fillStyle = 'rgba(214,190,140,0.75)';
    g.fillRect(0, 112, 256, 30);
    g.strokeStyle = 'rgba(60,40,20,0.55)';
    g.lineWidth = 3;
    g.strokeRect(1.5, 1.5, 253, 253);
    g.fillStyle = 'rgba(120,40,30,0.6)';
    g.fillRect(28, 176, 70, 44);
    g.fillStyle = 'rgba(50,40,30,0.55)';
    for (let k = 0; k < 3; k++) g.fillRect(120, 180 + k * 15, 100 - k * 22, 6);
  });
}

function menuTex(name: string) {
  const rows = MENU[name] ?? MENU['역전분식'];
  return board(768, 256, (g) => {
    g.fillStyle = '#1f1b18';
    g.fillRect(0, 0, 768, 256);
    g.fillStyle = '#e9d9b0';
    g.font = `700 30px ${FONT}`;
    g.textBaseline = 'middle';
    g.fillText('MENU', 28, 36);
    g.fillStyle = '#6d5d48';
    g.fillRect(28, 60, 712, 2);
    g.font = `500 28px ${FONT}`;
    rows.forEach(([n, p], i) => {
      const col = i % 2, r = Math.floor(i / 2);
      const x = 28 + col * 366, y = 98 + r * 54;
      g.fillStyle = '#f3efe6';
      g.textAlign = 'left';
      g.fillText(n, x, y);
      g.fillStyle = '#e2b765';
      g.textAlign = 'right';
      g.fillText(p, x + 336, y);
    });
  });
}

/** Counter display seen from above / the front: pastries, kimbap rolls, accessories under glass. */
function trayTex(seed: number, pal: string[], round: boolean) {
  return canvasTex(512, 128, (g) => {
    const R = rng(seed);
    g.fillStyle = '#e9e5dc';
    g.fillRect(0, 0, 512, 128);
    for (let k = 0; k < 6; k++) {
      const x0 = 6 + k * 84.5;
      g.fillStyle = '#cfc9bd';
      g.fillRect(x0, 8, 78, 112);
      g.fillStyle = '#f6f3ec';
      g.fillRect(x0 + 3, 11, 72, 106);
      const col = pal[Math.floor(R() * pal.length)];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
        if (R() < 0.12) continue;
        const cx = x0 + 15 + i * 24, cy = 24 + j * 26;
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.beginPath();
        g.ellipse(cx + 1, cy + 2, 10, round ? 10 : 8, 0, 0, 7);
        g.fill();
        g.fillStyle = col;
        g.beginPath();
        if (round) g.ellipse(cx, cy, 10, 9, 0, 0, 7);
        else g.rect(cx - 10, cy - 7, 20, 14);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.fillRect(cx - 6, cy - 5, 6, 3);
      }
    }
  });
}

function ceilTex(emit: boolean) {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = emit ? '#000' : '#e7e6e1';
    g.fillRect(0, 0, 256, 256);
    if (!emit) {
      g.strokeStyle = '#c5c4bf';
      g.lineWidth = 2;
      g.strokeRect(1, 1, 254, 254);
      g.beginPath();
      g.moveTo(128, 0);
      g.lineTo(128, 256);
      g.moveTo(0, 128);
      g.lineTo(256, 128);
      g.stroke();
    }
    // one flat LED panel per 1.2 m module
    g.fillStyle = emit ? '#fff8ea' : '#fdfbf4';
    g.fillRect(142, 14, 100, 100);
  });
}

function vendingTex(seed: number, body: string) {
  return board(256, 480, (g) => {
    const R = rng(seed);
    g.fillStyle = body;
    g.fillRect(0, 0, 256, 480);
    g.fillStyle = '#f4f6f6';
    g.fillRect(14, 14, 172, 286);
    const pal = ['#b3272d', '#2a5ea8', '#e3a51b', '#2f8a57', '#7a4a2a', '#d9d9d9', '#1c1c1c', '#e06a2a', '#5b3a8c'];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        const x = 20 + c * 23.5, y = 22 + r * 70;
        g.fillStyle = pal[Math.floor(R() * pal.length)];
        g.fillRect(x, y + (r > 1 ? 6 : 0), 19, r > 1 ? 40 : 46);
        g.fillStyle = 'rgba(255,255,255,0.7)';
        g.fillRect(x, y + 20, 19, 10);
        g.fillStyle = '#20262b';
        g.fillRect(x, y + 50, 19, 12);
        g.fillStyle = R() < 0.12 ? '#c8362f' : '#49c06c';
        g.fillRect(x + 6, y + 54, 7, 4);
      }
    }
    // payment panel: screen, card reader, coin slot
    g.fillStyle = '#16191c';
    g.fillRect(196, 60, 48, 150);
    g.fillStyle = '#9fd7e8';
    g.fillRect(201, 68, 38, 30);
    g.fillStyle = '#3a4046';
    g.fillRect(203, 112, 34, 46);
    g.fillStyle = '#d7d9da';
    g.fillRect(212, 172, 16, 5);
    // delivery flap
    g.fillStyle = '#101214';
    g.fillRect(24, 360, 160, 62);
    g.fillStyle = 'rgba(255,255,255,0.12)';
    g.fillRect(28, 364, 152, 8);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.font = `700 22px ${FONT}`;
    g.fillText('음료  DRINKS', 24, 334);
  });
}

function lockerTex() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = '#a9b0b5';
    g.fillRect(0, 0, 512, 512);
    const cols = 5, rows = 4;
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      const x = c * 102.4 + 4, y = r * 128 + 4, w = 94.4, h = 120;
      if (c === 2 && r < 2) {
        if (r === 1) continue;
        // payment panel in the middle column
        g.fillStyle = '#2a3036';
        g.fillRect(x, y, w, 248);
        g.fillStyle = '#8fd0e6';
        g.fillRect(x + 12, y + 20, w - 24, 70);
        g.fillStyle = '#4a525a';
        for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) g.fillRect(x + 16 + i * 22, y + 110 + j * 22, 16, 16);
        g.fillStyle = '#e8eaea';
        g.font = `700 18px ${FONT}`;
        g.fillText('무인보관', x + 10, y + 226);
        continue;
      }
      g.fillStyle = '#dfe3e5';
      g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(0,0,0,0.12)';
      g.fillRect(x, y + h - 4, w, 4);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x, y, w, 3);
      g.fillStyle = '#3d454c';
      g.fillRect(x + w - 20, y + h / 2 - 12, 10, 24);
      g.fillStyle = (c * 7 + r * 3) % 5 === 0 ? '#c0443a' : '#4aa367';
      g.fillRect(x + w - 18, y + h / 2 - 20, 6, 5);
      g.fillStyle = '#5a636b';
      g.font = `600 17px ${FONT}`;
      g.fillText(String(c * rows + r + 1).padStart(2, '0'), x + 8, y + 22);
    }
  });
}

function noticeTex() {
  return board(256, 320, (g) => {
    g.fillStyle = '#f7f5ee';
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#b8322c';
    g.fillRect(0, 0, 256, 70);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `800 40px ${FONT}`;
    g.fillText('임대문의', 128, 36);
    g.fillStyle = '#2a2a2a';
    g.font = `600 22px ${FONT}`;
    g.fillText('상가 입찰 안내', 128, 112);
    g.font = `400 17px ${FONT}`;
    g.fillStyle = '#555';
    ['공개경쟁입찰로 임차인을', '모집합니다.', '', '문의: 역무실 · 고객안내센터'].forEach((l, i) => g.fillText(l, 128, 158 + i * 28));
    g.strokeStyle = '#c9c6bc';
    g.strokeRect(14, 268, 228, 36);
    g.fillStyle = '#777';
    g.fillText('SPACE FOR LEASE', 128, 287);
  });
}

function officeTex() {
  return canvasTex(512, 512, (g) => {
    // frosted glazing in aluminium frames, light behind
    const bgd = g.createLinearGradient(0, 0, 0, 512);
    bgd.addColorStop(0, '#eef2f2');
    bgd.addColorStop(1, '#cfd6d7');
    g.fillStyle = bgd;
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.fillRect(0, 150, 512, 150);
    g.fillStyle = '#8e9599';
    for (const x of [0, 252, 504]) g.fillRect(x, 0, 8, 512);
    g.fillRect(0, 0, 512, 8);
    g.fillRect(0, 104, 512, 6);
    g.fillRect(0, 500, 512, 12);
    // shapes behind the frosting
    g.fillStyle = 'rgba(70,80,88,0.16)';
    g.fillRect(60, 300, 120, 200);
    g.fillRect(330, 250, 90, 250);
  }, true, true);
}

function screenTex(title: string, lines: string[], accent: string) {
  return board(256, 320, (g) => {
    g.fillStyle = '#10171d';
    g.fillRect(0, 0, 256, 320);
    g.fillStyle = accent;
    g.fillRect(0, 0, 256, 60);
    g.fillStyle = '#fff';
    g.font = `700 26px ${FONT}`;
    g.textBaseline = 'middle';
    g.fillText(title, 14, 31);
    g.font = `500 20px ${FONT}`;
    lines.forEach((l, i) => {
      g.fillStyle = '#1e2a33';
      g.fillRect(14, 78 + i * 58, 228, 46);
      g.fillStyle = '#dfe9ee';
      g.fillText(l, 26, 102 + i * 58);
    });
  });
}

// ------------------------------------------------------------------ build
export interface ShopCtx {
  steel: THREE.Material;
  dark: THREE.Material;
  glass: THREE.Material;
  /** Make a box solid: frame, level, centre (u, v), half sizes, top height. */
  solid: (s: { cx: number; cz: number; yaw: number; hx: number; hz: number }, level: number, lx: number, lz: number, hx: number, hz: number, top: number) => void;
}

export interface ShopSet {
  /** Meshes per hall index. */
  meshes: Map<number, THREE.Mesh[]>;
  points: ShopPoint[];
  clerks: ShopClerk[];
}

const MATS = new WeakMap<THREE.Material, object>();

/** How much of a shop list to build (the stations build their halls one at a time, render/station.ts). */
export interface ShopOpts {
  /** Canvas drawing queued here instead of done at once (render/paintlater.ts); the caller draws them before showing the meshes. */
  paints?: (() => void)[];
  /** Only the shops of this hall, for their meshes (their points, clerks and solid boxes come again but are not wanted). */
  only?: number;
  /** Lay out without drawing: the solid boxes, points and clerks, no materials, textures or meshes. */
  bare?: boolean;
  /**
   * The random state at the start of each shop: written by a full (or bare) run, read by an `only`
   * run, so a hall built on its own gets the numbers it would have in the whole list.
   */
  rngAt?: number[];
}

/** Placeholder material of a bare layout (never drawn). */
const NOMAT = new THREE.MeshBasicMaterial();

export function buildShops(shops: Shop[], ctx: ShopCtx, opts: ShopOpts = {}): ShopSet {
  const g = buildShopsSteps(shops, ctx, opts, () => false);
  let r = g.next();
  while (!r.done) r = g.next();
  return r.value;
}

/** `buildShops` a shop at a time: it yields between shops once `late()` says the slice is over. */
export function* buildShopsSteps(shops: Shop[], ctx: ShopCtx, opts: ShopOpts, late: () => boolean): Generator<void, ShopSet, void> {
  const set: ShopSet = { meshes: new Map(), points: [], clerks: [] };
  if (!shops.length) return set;
  const bare = !!opts.bare;
  const m2 = (id: Parameters<typeof bmMaterial>[0], size: number, tint: number, o: THREE.MeshStandardMaterialParameters = {}) => bmMaterial(id, 1 / size, 1 / size, tint, { side: THREE.DoubleSide, ...o });
  // every fitting gets the texture of what it is made of (objtex.ts)
  const flatMat = (color: number, rough = 0.6, o: THREE.MeshStandardMaterialParameters = {}, layer: number = TEX.PLASTIC, scale = 1.5) =>
    objTex(new THREE.MeshStandardMaterial({ color, roughness: rough, side: THREE.DoubleSide, ...o }), { layer, scale });
  const snack = ['#c8402f', '#e0a12a', '#2f6fb0', '#3f9a5a', '#7a3f92', '#e8e2d2', '#d86a2a', '#20242a', '#c9537a', '#5aa7b8'];
  const soft = ['#e7c9cf', '#f1e6d6', '#c7d9d2', '#d9cfe6', '#f3f0ea', '#e8b8a6', '#b9c9dd', '#2f2f33', '#c79aa6'];
  const cloth = ['#2b2f3a', '#6d7078', '#c8b79a', '#8a2f38', '#d9d4c8', '#3c5a74', '#4a5b40', '#b98a5a', '#e6e2da', '#1e1e20', '#9a6a7c'];
  const bloom = ['#d9435a', '#f0b83a', '#f2e9df', '#e78aa6', '#8a55b0', '#f08a4a', '#f6f3ea'];
  // The materials (thirty-odd canvas textures) are made once per glass material and kept: the
  // street stores (render/storefront.ts) build one shop at a time.
  const makeM = () => {
  const M = {
    wood: m2('wood_planks_grey', 1.6, 0xffffff),
    tile: m2('granite_tile', 1.2, 0xe6e2da),
    plaster: m2('plastered_wall_04', 2.2, 0xf1ede4),
    plasterWarm: m2('plastered_wall_04', 2.2, 0xe9d8bf),
    plasterDark: m2('plastered_wall_04', 2.2, 0x55504c),
    shutter: m2('painted_metal_shutter', 1.4, 0xc9ccca, { metalness: 0.4 }),
    ceil: new THREE.MeshStandardMaterial({ map: ceilTex(false), emissiveMap: ceilTex(true), emissive: new THREE.Color(1, 0.97, 0.9), emissiveIntensity: 2.3, roughness: 0.8, side: THREE.DoubleSide }),
    white: flatMat(0xe9e8e3, 0.45, {}, TEX.ENAMEL, 0.8),
    laminate: flatMat(0xd8d2c6, 0.5),
    counterDark: flatMat(0x3a2f29, 0.55, {}, TEX.WOOD, 1),
    counterTop: flatMat(0x2a2b2d, 0.3, {}, TEX.GRANITE, 1),
    fascia: flatMat(0x232527, 0.6, {}, TEX.PAINT, 1),
    snacks: lit(rowsTex({ bg: '#dcdad4', shelf: '#f2f1ec', rows: 5, pal: snack, styles: ['bag', 'box', 'bag', 'can', 'box'], seed: 11 }), 0.3),
    daily: lit(rowsTex({ bg: '#dcdad4', shelf: '#f2f1ec', rows: 6, pal: snack, styles: ['box', 'tube', 'bottle', 'box', 'bag', 'can'], seed: 12 }), 0.3),
    fridge: lit(rowsTex({ bg: '#eef4f6', shelf: '#dfe6e9', rows: 5, pal: ['#b3272d', '#2a5ea8', '#e3a51b', '#2f8a57', '#f1f1ec', '#7a4a2a', '#1c1c1c', '#e06a2a', '#8cc3d9'], styles: ['bottle', 'can', 'bottle', 'can', 'bottle'], seed: 13, fridge: true }), 0.75),
    chilled: lit(rowsTex({ bg: '#eef4f6', shelf: '#dfe6e9', rows: 4, pal: ['#e8e2d2', '#c8402f', '#3f9a5a', '#e0a12a', '#f6f3ea', '#7a4a2a'], styles: ['box', 'box', 'bag', 'box'], seed: 14, fridge: true }), 0.75),
    medicine: lit(rowsTex({ bg: '#e6e8e6', shelf: '#f6f6f2', rows: 6, pal: ['#f4f4f0', '#dfe9f2', '#e9f1e4', '#2f7fb5', '#3f9a6a', '#d9534a', '#f1e3c2'], styles: ['box', 'box', 'tube', 'box', 'bottle', 'box'], seed: 15 }), 0.3),
    cosmetic: lit(rowsTex({ bg: '#f3eeee', shelf: '#ffffff', rows: 6, pal: soft, styles: ['tube', 'bottle', 'tube', 'box', 'tube', 'bottle'], seed: 16 }), 0.4),
    peg: lit(rowsTex({ bg: '#d9d5cc', shelf: '#c9c5bb', rows: 5, pal: ['#2a2d33', '#c8402f', '#2f6fb0', '#e0a12a', '#e6e2da', '#3f9a5a', '#7a3f92', '#d98aa6'], styles: ['peg'], seed: 17, tags: false }), 0.3),
    fold: lit(rowsTex({ bg: '#e9e4da', shelf: '#b9a88e', rows: 4, pal: cloth, styles: ['fold'], seed: 18, tags: false }), 0.3),
    flowers: lit(rowsTex({ bg: '#39413a', shelf: '#5a4a3a', rows: 3, pal: bloom, styles: ['bucket'], seed: 19, tags: false }), 0.35),
    hang: new THREE.MeshStandardMaterial({ map: hangTex(21, cloth), roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.5 }),
    pastry: lit(trayTex(22, ['#c98a3c', '#a8662a', '#e2b76a', '#7a4a26', '#d9a05a'], true), 0.35),
    rolls: lit(trayTex(23, ['#2a2d2a', '#3b4a34', '#c8402f', '#e2c58a'], false), 0.35),
    trinkets: lit(trayTex(24, ['#c9a23a', '#2f6fb0', '#c8402f', '#e6e2da', '#2a2d33', '#d98aa6'], false), 0.35),
    locker: new THREE.MeshStandardMaterial({ map: lockerTex(), roughness: 0.45, metalness: 0.3 }),
    office: lit(officeTex(), 0.45, { roughness: 0.25 }),
    notice: lit(noticeTex(), 0.15),
    vendA: lit(vendingTex(31, '#b62f2a'), 0.55, { roughness: 0.35 }),
    vendB: lit(vendingTex(32, '#2c4f8f'), 0.55, { roughness: 0.35 }),
    print: lit(screenTex('무인 프린트', ['문서 출력', '복사 · 스캔', '사진 인화', '증명사진'], '#1c6f9a'), 0.8, { roughness: 0.25 }),
    kiosk: lit(screenTex('셀프 계산', ['상품 바코드 스캔', '카드 · 간편결제', '영수증 출력', '직원 호출'], '#8a3b1e'), 0.8, { roughness: 0.25 }),
    pos: lit(screenTex('POS', ['합계', '카드 결제', '현금', '적립'], '#2f6a4a'), 0.7, { roughness: 0.25 }),
    cards: lit(cardsTex(), 0.12, { roughness: 0.85 }),
    table: flatMat(0x8a8378, 0.7),
    carton: m2('wood_planks_grey', 1.2, 0xffffff),
    banner: lit(bannerTex(), 0.25, { roughness: 0.7 }),
    sale: lit(saleTex(), 0.2, { roughness: 0.8 }),
    paper: lit(paperTex(), 0.18, { roughness: 0.9 }),
    shoes: lit(shoesTex(41), 0.3),
    amber: new THREE.MeshStandardMaterial({ color: 0x241a10, emissive: new THREE.Color(1, 0.72, 0.36), emissiveIntensity: 1.5, roughness: 0.6 }),
    stainless: objTex(new THREE.MeshStandardMaterial({ color: 0xb9bcbd, roughness: 0.32, metalness: 0.85 }), { layer: TEX.HAIRLINE, scale: 2 }),
    crate: flatMat(0x3d5f8a, 0.6),
    bread: lit(breadTex(51), 0.22, { roughness: 0.55 }),
    trayBread: lit(trayBreadTex(52), 0.25, { roughness: 0.6 }),
    heap: lit(clothHeapTex(53, cloth), 0.15, { roughness: 0.95 }),
    fruit: lit(fruitTex(54), 0.3, { roughness: 0.6 }),
    chalk: lit(chalkTex(), 0.12, { roughness: 0.9 }),
    brickTile: new THREE.MeshStandardMaterial({ map: (() => { const t = brickTileTex(); t.repeat.set(1 / 0.6, 1 / 0.6); return t; })(), roughness: 0.25, side: THREE.DoubleSide }),
    slat: new THREE.MeshStandardMaterial({ map: (() => { const t = slatTex(); t.repeat.set(1, 1 / 0.72); return t; })(), roughness: 0.6, side: THREE.DoubleSide }),
    cheap: lit(cheapTex(), 0.3, { roughness: 0.75 }),
    tall: lit(tallBannerTex(), 0.25, { roughness: 0.75 }),
    plasterOrange: m2('plastered_wall_04', 2.2, 0xe98a3a),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: new THREE.Color(1, 0.9, 0.72), emissiveIntensity: 3.2, roughness: 0.5 }),
    cage: flatMat(0x2f5fa8, 0.45, { metalness: 0.5 }, TEX.PAINT, 2),
    sack: flatMat(0xdedcd4, 0.8, {}, TEX.TARP, 2),
    steel: ctx.steel, dark: ctx.dark, glass: ctx.glass,
  };
  // The plank photo is a dark weathered grey: lift it to a pale oak.
  for (const [m, t, size] of [[M.wood, oakTex(), 1.2], [M.carton, cardboardTex(), 0.5]] as [THREE.MeshStandardMaterial, THREE.Texture, number][]) {
    t.repeat.set(1 / size, 1 / size);
    m.map = t;
    m.normalMap = m.roughnessMap = m.aoMap = null;
    m.roughness = 0.75;
    m.color.setRGB(1, 1, 1);
  }
  M.tile.color.setRGB(1.7, 1.66, 1.58);
  M.plasterDark.color.setRGB(0.5, 0.56, 0.5);
  // (kept for good: a station hall let go disposes only what it made itself)
  for (const m of Object.values(M)) m.userData.keep = true;
  return M;
  };
  type Mats = ReturnType<typeof makeM>;
  // (a station hall's build draws the canvases later, a slice at a time: render/paintlater.ts)
  const queued = <T,>(f: () => T): T => {
    if (!opts.paints) return f();
    paint.queue = opts.paints;
    try {
      return f();
    } finally {
      paint.queue = null;
    }
  };
  const M: Mats = bare ? (new Proxy({}, { get: () => NOMAT }) as Mats) : ((MATS.get(ctx.glass) as Mats | undefined) ?? queued(makeM));
  if (!bare) MATS.set(ctx.glass, M);
  const cache = new Map<string, THREE.Material>();
  const once = (key: string, make: () => THREE.Material) => (bare ? NOMAT : cache.get(key) ?? (cache.set(key, queued(make)), cache.get(key)!));

  // Builders per hall and material.
  const bags = new Map<number, Map<THREE.Material, Builder>>();
  const NOB = new Builder(true);
  // (the random state can be saved and set again: opts.rngAt)
  let rs = 7331;
  const R = () => ((rs = (rs * 1664525 + 1013904223) >>> 0) / 4294967296);

  let si = -1;
  for (const s of shops) {
    si++;
    if (opts.only !== undefined && s.hall !== opts.only) continue;
    if (late()) yield;
    if (opts.rngAt) {
      if (opts.only !== undefined) rs = opts.rngAt[si];
      else opts.rngAt[si] = rs;
    }
    let bag = bags.get(s.hall);
    if (!bag) bags.set(s.hall, (bag = new Map()));
    const B = (m: THREE.Material) => {
      if (bare) return NOB;
      let b = bag!.get(m);
      if (!b) bag!.set(m, (b = new Builder()));
      return b;
    };
    const tx = s.nz, tz = -s.nx; // +u
    const P = (u: number, v: number): [number, number] => [s.x + tx * u + s.nx * v, s.z + tz * u + s.nz * v];
    const frame = { cx: s.x, cz: s.z, yaw: s.yaw, hx: 0, hz: 0 };
    const box = (m: THREE.Material, u: number, v: number, y: number, su: number, sy: number, sv: number, uvScale = 1) => {
      const [x, z] = P(u, v);
      B(m).box(x, s.y + y, z, s.yaw, su, sy, sv, uvScale);
    };
    const solid = (u: number, v: number, su: number, sv: number, top: number) => ctx.solid(frame, 0, u, v, su / 2, sv / 2, s.y + top);
    /** Upright quad centred at (u, v), width w, from y0 to y1, facing `n`; uv rectangle. */
    const face = (m: THREE.Material, n: '-v' | '+v' | '-u' | '+u', u: number, v: number, w: number, y0: number, y1: number, uv: [number, number, number, number] = [0, 0, 1, 1]) => {
      const h = w / 2;
      const [a, b] = n === '-v' ? [[u + h, v], [u - h, v]] : n === '+v' ? [[u - h, v], [u + h, v]] : n === '-u' ? [[u, v - h], [u, v + h]] : [[u, v + h], [u, v - h]];
      const pa = P(a[0], a[1]), pb = P(b[0], b[1]);
      B(m).quad([pa[0], s.y + y0, pa[1]], [pb[0], s.y + y0, pb[1]], [pb[0], s.y + y1, pb[1]], [pa[0], s.y + y1, pa[1]], [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
    };
    /** Level quad over u0..u1, v0..v1 at height y; uv in metres (tiled materials) or 0..1. */
    const level = (m: THREE.Material, u0: number, v0: number, u1: number, v1: number, y: number, unit = false) => {
      const c = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
      const U = unit ? [[0, 0], [1, 0], [1, 1], [0, 1]] : c.map(([x, z]) => [x, z]);
      B(m).quad([c[0][0], s.y + y, c[0][1]], [c[3][0], s.y + y, c[3][1]], [c[2][0], s.y + y, c[2][1]], [c[1][0], s.y + y, c[1][1]], U[0], U[3], U[2], U[1]);
    };
    const clerk = (u: number, v: number, towards: '-v' | '-u' | '+u') => {
      const [x, z] = P(u, v);
      const [dx, dz] = towards === '-v' ? [-s.nx, -s.nz] : towards === '-u' ? [-tx, -tz] : [tx, tz];
      set.clerks.push({ x, y: s.y, z, yaw: Math.atan2(dx, dz), v: 0, u: R(), seed: R(), scale: 0.95 + R() * 0.1, civ: true, role: 'clerk', shop: si });
    };
    const sell = (u: number, v: number) => {
      const it = SELL[s.trade] ?? ['물건', 0, 0];
      const [x, z] = P(u, v);
      set.points.push({ x, z, name: s.name || '자판기', item: it[0], price: it[1], heal: it[2], hall: s.hall, shop: si, trade: s.trade });
    };
    const hw = s.w / 2, d = s.d;
    const sign = once(`sign|${s.trade}|${s.name}|${s.sub}|${s.w}`, () => lit(signTex(s), s.trade === 'vacant' ? 0.05 : 0.85, { roughness: 0.4 }));

    // ---- flat fronts on the hall side of the wall
    if (d === 0) {
      if (s.trade === 'vending') {
        [M.vendA, M.vendB].forEach((m, k) => {
          const u = (k - 0.5) * 1.12;
          box(M.dark, u, -0.4, 0.915, 1.02, 1.83, 0.78);
          face(m, '-v', u, -0.795, 0.98, 0.03, 1.8);
          solid(u, -0.4, 1.02, 0.78, 1.83);
        });
        sell(0, -1.4);
        continue;
      }
      if (s.trade === 'locker') {
        box(M.steel, 0, -0.3, 0.93, s.w, 1.86, 0.58);
        face(M.locker, '-v', 0, -0.595, s.w - 0.06, 0.06, 1.82, [0, 0, s.w / 3.4, 1]);
        solid(0, -0.3, s.w, 0.58, 1.86);
        face(sign, '-v', 0, -0.03, Math.min(s.w, 2.4), 2.0, 2.32);
        continue;
      }
      // a shopfront filling the wall up to the sign band
      box(M.fascia, 0, -0.07, (H - 0.05 + s.clear) / 2, s.w, s.clear - H + 0.05, 0.14);
      face(sign, '-v', 0, -0.145, s.w - 0.12, H + 0.02, s.clear - 0.07);
      for (const e of [-1, 1]) box(M.dark, e * (hw - 0.05), -0.06, H / 2, 0.1, H, 0.12);
      if (s.trade === 'vacant') {
        // an empty unit: half of them shuttered, the others glazed and dark, a notice taped to the glass
        if (hash(s.name + s.w + s.x.toFixed(0)) & 1) {
          box(M.shutter, 0, -0.045, (H - 0.05) / 2, s.w - 0.2, H - 0.05, 0.05);
          box(M.steel, 0, -0.06, 0.06, s.w - 0.2, 0.12, 0.08);
        } else {
          box(M.fascia, 0, -0.02, (H - 0.05) / 2, s.w - 0.2, H - 0.05, 0.02);
          box(M.glass, 0, -0.06, (H - 0.05) / 2, s.w - 0.2, H - 0.05, 0.015);
          for (let k = 0, m = Math.max(2, Math.round(s.w / 1.3)); k <= m; k++) box(M.steel, -hw + 0.1 + ((s.w - 0.2) * k) / m, -0.06, H / 2, 0.06, H, 0.06);
          box(M.steel, 0, -0.06, 0.05, s.w - 0.2, 0.1, 0.06);
        }
        face(M.notice, '-v', -hw + 1.1, -0.075, 0.5, 1.15, 1.775);
      } else {
        // let office: frosted glazing, a door with a name plate
        face(M.office, '-v', 0, -0.03, s.w - 0.2, 0, H - 0.05, [0, 0, (s.w - 0.2) / 2.4, 1]);
        const du = hw - 1.0;
        box(M.steel, du, -0.045, 1.05, 0.95, 2.1, 0.05);
        box(M.dark, du - 0.36, -0.08, 1.0, 0.04, 0.22, 0.05);
        face(once(`plate|${s.name}`, () => lit(board(256, 80, (g) => {
          g.fillStyle = '#f4f3ee';
          g.fillRect(0, 0, 256, 80);
          g.fillStyle = '#30363a';
          g.font = `700 34px ${FONT}`;
          g.textBaseline = 'middle';
          g.textAlign = 'center';
          g.fillText('사무실  OFFICE', 128, 42);
        }), 0.3)), '-v', du, -0.075, 0.5, 1.55, 1.7);
      }
      continue;
    }

    // ---- a bay: shell
    const wood = s.trade === 'fashion' || s.trade === 'beauty' || s.trade === 'food' || s.trade === 'flower';
    const fk = s.trade === 'food' ? foodKind(s.name) : null;
    const discount = s.trade === 'fashion' && /수입의류/.test(s.name);
    const wall = fk === 'fruit' ? M.plasterOrange : fk === 'cheap' || fk === 'cafe' ? M.plaster : s.trade === 'food' || s.trade === 'fashion' ? M.plasterWarm : s.trade === 'flower' ? M.plasterDark : M.plaster;
    level(wood && fk !== 'cheap' ? M.wood : M.tile, -hw, -0.02, hw, d, 0.005);
    box(M.steel, 0, 0, 0.006, s.w, 0.012, 0.1);
    {
      // ceiling: LED panel modules of 1.2 m
      const c = [P(-hw, -0.02), P(hw, -0.02), P(hw, d), P(-hw, d)];
      const U = [[0, 0], [s.w / 1.2, 0], [s.w / 1.2, d / 1.2], [0, d / 1.2]];
      B(M.ceil).quad([c[0][0], s.y + H, c[0][1]], [c[1][0], s.y + H, c[1][1]], [c[2][0], s.y + H, c[2][1]], [c[3][0], s.y + H, c[3][1]], U[0], U[1], U[2], U[3]);
    }
    const wallQ = (n: '-v' | '-u' | '+u', u: number, v: number, w: number) => face(wall, n, u, v, w, 0, H, [0, 0, w, H]);
    wallQ('-v', 0, d - 0.03, s.w);
    wallQ('-u', hw, d / 2, d);
    wallQ('+u', -hw, d / 2, d);
    // The box stands out from the hall wall: side walls of film-covered glazing in aluminium
    // frames, a dark band from the door head to the hall ceiling round the three open sides.
    const fh = s.clear - H + 0.06, fy = (H - 0.06 + s.clear) / 2;
    for (const e of [-1, 1]) {
      box(M.steel, e * (hw + 0.035), d / 2, H / 2, 0.07, H, d);
      face(M.office, e > 0 ? '+u' : '-u', e * (hw + 0.075), d / 2, d - 0.12, 0.12, H - 0.08, [0, 0, (d - 0.12) / 2.4, 1]);
      box(M.fascia, e * (hw + 0.03), d / 2 - 0.02, fy, 0.2, fh, d + 0.04);
      solid(e * (hw + 0.035), d / 2, 0.12, d, s.clear);
      // corner posts
      box(M.dark, e * (hw - 0.05), 0.04, H / 2, 0.1, H, 0.3);
    }
    box(M.fascia, 0, -0.04, fy, s.w + 0.26, fh, 0.22);
    face(sign, '-v', 0, -0.155, s.w - 0.12, H + 0.02, s.clear - 0.07);
    if (fk === 'cafe' || fk === 'cheap') {
      // cladding over the band and the returns: white slats down to the floor (the bakery café),
      // or the same yellow banner carried round the corners (the 1,000-won stall)
      for (const e of [-1, 1]) {
        const n = e > 0 ? '+u' : '-u', u = e * (hw + 0.135);
        if (fk === 'cafe') face(M.slat, n, u, d / 2 - 0.02, d + 0.04, 0, s.clear, [0, 0, (d + 0.04) / 0.5, s.clear]);
        else face(M.cheap, n, u, d / 2 - 0.02, d + 0.04, H + 0.02, s.clear - 0.07, e > 0 ? [0, 0.52, 0.62, 1] : [0.5, 0, 1, 0.49]);
      }
      if (fk === 'cafe') for (const e of [-1, 1]) face(M.slat, '-v', e * (hw + 0.065), -0.152, 0.13, 0, s.clear, [0, 0, 0.26, s.clear]);
    }
    // ---- the front. Counter trades and the older open shops stay open across the whole width;
    // the others get a glazed front with a doorway, and their goods set out on wheeled racks
    // along the glass (every in-station store in the photographs does this).
    const kiosk = s.trade === 'cvs' && cvsKiosk(s.w, d);
    const glazed = (s.trade === 'cvs' && !kiosk) || s.trade === 'pharmacy' || s.trade === 'beauty' || s.trade === 'mealkit' || s.trade === 'print' || discount;
    const door = Math.min(1.7, s.w * 0.36);
    const du = s.trade === 'cvs' ? cvsDoor(hw, door) : s.trade === 'beauty' ? Math.min(0.5, hw - door / 2 - 1.2) : 0;
    if (glazed) {
      const outGoods = s.trade === 'cvs' ? [M.snacks, M.daily] : s.trade === 'pharmacy' ? [M.medicine, M.daily] : s.trade === 'beauty' ? [M.cosmetic, M.cosmetic] : s.trade === 'mealkit' ? [M.chilled, M.snacks] : [];
      const hh = hash(s.name + s.w);
      let n = 0;
      for (const [u0, u1] of [[-hw + 0.1, du - door / 2], [du + door / 2, hw - 0.1]]) {
        const w = u1 - u0, u = (u0 + u1) / 2;
        if (w < 0.3) continue;
        box(M.glass, u, 0.02, (H - 0.3) / 2 + 0.1, w, H - 0.5, 0.02);
        box(M.steel, u, 0.02, 0.06, w, 0.12, 0.06);
        box(M.steel, u, 0.02, H - 0.2, w, 0.1, 0.06);
        for (let k = 0, m = Math.max(1, Math.round(w / 1.3)); k <= m; k++) box(M.steel, u0 + (w * k) / m, 0.02, H / 2, 0.05, H, 0.06);
        // the colour band of film along the glass at hand height
        box(M.fascia, u, 0.005, 0.95, w - 0.06, 0.07, 0.012);
        solid(u, 0.02, w, 0.1, H);
        if (discount) for (let k = 0, m = Math.max(1, Math.floor(w / 0.9)); k < m; k++) {
          const q = (hh >>> (k + n * 2)) % 8;
          face(M.cards, '-v', u0 + (w * (k + 0.5)) / m, 0.005, 0.36, 1.25 + (q % 3) * 0.12, 1.61 + (q % 3) * 0.12, [(q % 4) / 4 + 0.004, q < 4 ? 0.504 : 0.004, (q % 4) / 4 + 0.246, q < 4 ? 0.996 : 0.496]);
          n++;
        }
        // racks outside: wire shelving on castors, goods facing the hall
        if (!outGoods.length || s.street) continue;
        const rw = 0.92, cnt = Math.floor((w - 0.15) / (rw + 0.05));
        for (let k = 0; k < cnt; k++, n++) {
          const ru = u0 + 0.1 + rw / 2 + k * (rw + 0.05) + (u1 > du ? w - 0.15 - cnt * (rw + 0.05) : 0);
          const byDoor = u1 > du ? k === 0 : k === cnt - 1;
          if (s.trade === 'cvs' && (byDoor || (hh >>> n) % 5 === 0)) {
            // an ice cream chest instead
            box(M.white, ru, -0.42, 0.42, rw, 0.84, 0.62);
            box(M.glass, ru, -0.42, 0.86, rw - 0.06, 0.03, 0.56);
            level(M.chilled, ru - rw / 2 + 0.06, -0.68, ru + rw / 2 - 0.06, -0.16, 0.8, true);
            solid(ru, -0.42, rw, 0.62, 0.88);
            continue;
          }
          const rh = 1.55 + ((hh >>> (n + 3)) & 1) * 0.2, g = outGoods[(n + (hh & 1)) % 2], o = ((hh >>> n) & 3) * 0.17;
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(M.white, ru + a * (rw / 2 - 0.012), -0.36 + b * 0.19, rh / 2 + 0.04, 0.024, rh, 0.024);
          for (let y = 0.14; y < rh; y += 0.34) box(M.white, ru, -0.36, y, rw, 0.016, 0.4);
          face(g, '-v', ru, -0.5, rw - 0.05, 0.14, rh, [o, 0.02, o + (rw - 0.05) / 2, 0.98]);
          face(g, '+v', ru, -0.22, rw - 0.05, 0.14, rh, [o + 0.3, 0.02, o + 0.3 + (rw - 0.05) / 2, 0.98]);
          if (((hh >>> (n + 5)) & 1) === 0) face(M.cards, '-v', ru, -0.565, 0.3, rh - 0.02, rh + 0.28, [((hh >>> n) % 4) / 4 + 0.004, 0.504, ((hh >>> n) % 4) / 4 + 0.246, 0.996]);
          solid(ru, -0.36, rw, 0.42, rh);
        }
      }
      // door head, and what stands by the door: a banner on a stand, cartons, a crate
      box(M.steel, du, 0.02, H - 0.2, door, 0.1, 0.06);
      const be = hh & 8 ? 1 : -1, bu = be * (hw + 0.55);
      if ((s.trade === 'cvs' || s.trade === 'beauty') && !s.street) {
        box(M.dark, bu, -0.3, 0.02, 0.5, 0.04, 0.3);
        box(M.dark, bu, -0.3, 0.85, 0.02, 1.7, 0.02);
        face(M.banner, '-v', bu, -0.32, 0.6, 0.12, 1.72, [(hh >>> 6) % 2 ? 0.5 : 0, 0, (hh >>> 6) % 2 ? 1 : 0.5, 1]);
        solid(bu, -0.3, 0.6, 0.3, 1.7);
      }
      if (s.trade === 'cvs' && !s.street) {
        const cu = -be * (hw + 0.5);
        box(M.carton, cu, 0.5, 0.2, 0.5, 0.4, 0.4);
        box(M.carton, cu + 0.04, 0.48, 0.58, 0.44, 0.36, 0.36);
        box(M.crate, cu, 1.05, 0.15, 0.56, 0.3, 0.38);
        box(M.crate, cu, 1.05, 0.46, 0.56, 0.3, 0.38);
        solid(cu, 0.75, 0.56, 1.0, 0.76);
      }
    }

    // ---- fittings
    /** Shelving against the back wall between u0 and u1. */
    const backShelf = (m: THREE.Material, u0: number, u1: number, h = 2.0) => {
      const w = u1 - u0, u = (u0 + u1) / 2;
      box(M.white, u, d - 0.2, h / 2, w, h, 0.4);
      face(m, '-v', u, d - 0.405, w - 0.04, 0.08, h - 0.02, [0, 0, w / 2, 1]);
      solid(u, d - 0.2, w, 0.4, h);
    };
    /** Shelving against a side wall (e = +1: the +u wall) between v0 and v1. */
    const sideShelf = (m: THREE.Material, e: number, v0: number, v1: number, h = 2.0) => {
      const w = v1 - v0, v = (v0 + v1) / 2, u = e * (hw - 0.2);
      box(M.white, u, v, h / 2, 0.4, h, w);
      face(m, e > 0 ? '-u' : '+u', e * (hw - 0.405), v, w - 0.04, 0.08, h - 0.02, [0, 0, w / 2, 1]);
      solid(u, v, 0.4, w, h);
    };
    /** Island shelving along v, goods on both long faces. */
    const gondola = (m: THREE.Material, u: number, v0: number, v1: number) => {
      const w = v1 - v0, v = (v0 + v1) / 2;
      box(M.white, u, v, 0.72, 0.7, 1.44, w);
      face(m, '+u', u + 0.355, v, w - 0.04, 0.08, 1.42, [0, 0, w / 2, 0.71]);
      face(m, '-u', u - 0.355, v, w - 0.04, 0.08, 1.42, [0.3, 0, 0.3 + w / 2, 0.71]);
      solid(u, v, 0.7, w, 1.44);
    };
    /** Counter: body, top, till. */
    const counter = (u: number, v: number, su: number, sv: number, body: THREE.Material, till: [number, number] | null) => {
      box(body, u, v, 0.45, su, 0.9, sv);
      box(M.counterTop, u, v, 0.92, su + 0.04, 0.04, sv + 0.04);
      solid(u, v, su, sv, 0.96);
      if (till) {
        box(M.dark, till[0], till[1], 1.0, 0.3, 0.12, 0.3);
        box(M.dark, till[0], till[1], 1.2, 0.04, 0.3, 0.04);
      }
    };
    /** Glass display on a counter top, goods on a tray inside. */
    const display = (m: THREE.Material, u: number, v: number, su: number, sv: number) => {
      box(M.glass, u, v, 1.14, su, 0.4, sv);
      box(M.steel, u, v, 1.345, su + 0.02, 0.02, sv + 0.02);
      level(m, u - su / 2 + 0.03, v - sv / 2 + 0.03, u + su / 2 - 0.03, v + sv / 2 - 0.03, 0.97, true);
    };

    /** Goods heaped on a surface: a mound of facets, low at the rim. */
    const heap = (m: THREE.Material, u0: number, v0: number, u1: number, v1: number, y: number, h: number, seed: number) => {
      const nu = Math.max(2, Math.round((u1 - u0) / 0.28)), nv = Math.max(2, Math.round((v1 - v0) / 0.24)), Rh = rng(seed);
      const hs: number[][] = [];
      for (let j = 0; j <= nv; j++) {
        hs.push([]);
        for (let i = 0; i <= nu; i++) hs[j].push(y + (i === 0 || i === nu || j === 0 || j === nv ? 0.03 + 0.05 * Rh() : h * (0.5 + 0.5 * Rh())));
      }
      const su = Math.min(1, (u1 - u0) / 1.7), sv = Math.min(1, (v1 - v0) / 1.7), ou = (1 - su) * Rh(), ov = (1 - sv) * Rh();
      const pt = (i: number, j: number) => {
        const [x, z] = P(u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv);
        return [x, s.y + hs[j][i], z];
      };
      const uv = (i: number, j: number) => [ou + (su * i) / nu, ov + (sv * j) / nv];
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) B(m).quad(pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j), uv(i, j), uv(i, j + 1), uv(i + 1, j + 1), uv(i + 1, j));
      // the rim hangs over the edge a little
      face(m, '-v', (u0 + u1) / 2, v0, u1 - u0, y - 0.02, y + 0.06, [ou, ov, ou + su, ov + 0.04]);
    };
    /** A sloping top between (v0, y0) and (v1, y1); the texture's foot is on the near edge. */
    const slope = (m: THREE.Material, u0: number, u1: number, v0: number, y0: number, v1: number, y1: number, uv: [number, number, number, number] = [0, 0, 1, 1]) => {
      const a = P(u0, v0), b = P(u0, v1), c = P(u1, v1), e = P(u1, v0);
      B(m).quad([a[0], s.y + y0, a[1]], [b[0], s.y + y1, b[1]], [c[0], s.y + y1, c[1]], [e[0], s.y + y0, e[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]], [uv[0], uv[1]]);
    };
    /** A sign on a stand out in the hall. */
    const standing = (m: THREE.Material, u: number, w: number, h: number, uv: [number, number, number, number]) => {
      box(M.dark, u, -0.3, 0.02, w - 0.08, 0.04, 0.3);
      box(M.dark, u, -0.3, h / 2, 0.02, h, 0.02);
      face(m, '-v', u, -0.32, w, 0.12, h + 0.02, uv);
      solid(u, -0.3, w, 0.3, h);
    };
    /** A trolley of baking trays. */
    const trolley = (u: number, v: number, seed: number) => {
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(M.stainless, u + a * 0.24, v + b * 0.3, 0.85, 0.025, 1.7, 0.025);
      for (let y = 0.25; y < 1.7; y += 0.16) {
        box(M.stainless, u, v, y, 0.46, 0.012, 0.6);
        if ((seed >>> Math.round(y * 10)) & 1) level(M.pastry, u - 0.2, v - 0.27, u + 0.2, v + 0.27, y + 0.012, true);
      }
      solid(u, v, 0.5, 0.64, 1.7);
    };

    if (fk === 'cheap') {
      // The 1,000-won bread stall as photographed: no counter and no glass, trestles across the
      // whole front heaped with wrapped bread, a printed yellow skirt round them, cartons of
      // stock stacked wherever there is room, a plastic stool, the seller standing behind.
      const hh = hash(s.name + '|k'), e = hh & 1 ? 1 : -1;
      const gap = 0.75, tw = s.w - 0.3 - gap, tu = -e * (gap / 2);
      box(M.table, tu, -0.15, 0.71, tw, 0.04, 0.96);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.steel, tu + a * (tw / 2 - 0.06), -0.15 + b * 0.42, 0.35, 0.035, 0.7, 0.035);
      face(M.cheap, '-v', tu, -0.635, tw, 0.06, 0.73, [0, 0.52, 1, 1]);
      face(M.cheap, e > 0 ? '+u' : '-u', tu + e * (tw / 2 + 0.005), -0.15, 0.96, 0.06, 0.73, [0, 0, 0.5, 0.49]);
      heap(M.bread, tu - tw / 2 + 0.02, -0.62, tu + tw / 2 - 0.02, 0.0, 0.73, 0.24, hh);
      // a step at the back of the table, more bread on it, price cards stuck in
      box(M.carton, tu, 0.17, 0.86, tw - 0.1, 0.26, 0.3);
      heap(M.bread, tu - tw / 2 + 0.06, 0.02, tu + tw / 2 - 0.06, 0.32, 0.99, 0.18, hh >>> 3);
      for (let k = 0, n = Math.max(2, Math.round(tw / 0.9)); k < n; k++) {
        const u = tu - tw / 2 + ((k + 0.5) * tw) / n, q = (hh >>> k) % 8;
        box(M.dark, u, -0.02, 1.02, 0.008, 0.34, 0.008);
        face(M.paper, '-v', u, -0.03, 0.26, 1.06, 1.32, [(q % 4) / 4, q < 4 ? 0.5 : 0, (q % 4) / 4 + 0.25, q < 4 ? 1 : 0.5]);
      }
      solid(tu, -0.15, tw, 0.96, 1.1);
      // the big price hung under the band at the open end
      face(M.cheap, '-v', e * (hw - 0.55), -0.165, 0.86, H - 0.44, H - 0.02, [0, 0, 0.5, 0.49]);
      // stock: cartons against the back wall, a few out by the table end, the stool
      for (let u = -hw + 0.35; u < hw - 0.3; u += 0.56) {
        const n = 1 + ((hh >>> Math.round(u * 3 + 20)) % 4);
        for (let k = 0; k < n; k++) box(M.carton, u + ((k * 7) % 3) * 0.015, d - 0.3, 0.19 + k * 0.38, 0.52, 0.37, 0.42);
      }
      solid(0, d - 0.3, s.w - 0.3, 0.44, 1.2);
      const cu = -e * (hw + 0.42);
      box(M.carton, cu, -0.25, 0.19, 0.5, 0.38, 0.4);
      box(M.carton, cu + 0.03, -0.27, 0.56, 0.46, 0.36, 0.38);
      solid(cu, -0.25, 0.52, 0.42, 0.75);
      const su = e * (hw - 0.3);
      box(M.crate, su, -0.75, 0.42, 0.3, 0.035, 0.3);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.crate, su + a * 0.13, -0.75 + b * 0.13, 0.2, 0.03, 0.4, 0.03);
      solid(su, -0.75, 0.3, 0.3, 0.44);
      trolley(-e * (hw - 0.4), d - 1.15, hh);
      clerk(tu * 0.4, 0.95, '-v');
      sell(tu, -1.25);
    } else if (fk === 'fruit') {
      // The fruit shop as photographed: orange walls, the front wide open, two stepped tables of
      // red baskets out in the hall either side of the way in, black cards with the prices in
      // chalk, glass-door fridges inside, spotlights on a track under the band.
      const hh = hash(s.name + '|k');
      const B8 = 0.25;
      for (const e of [-1, 1]) {
        const tw = Math.floor((hw - 0.7) / B8) * B8, tu = e * (hw - tw / 2 - 0.08), cols = Math.round(tw / B8);
        const o = (((hh >>> (e + 1)) % 3) / 8);
        const uvA: [number, number, number, number] = [o, 0, o + Math.min(8, cols) / 8, 0.75], uvB: [number, number, number, number] = [o, 0.25, o + Math.min(8, cols) / 8, 1];
        box(M.wood, tu, -0.5, 0.3, tw, 0.6, 0.76);
        slope(M.fruit, tu - tw / 2, tu + tw / 2, -0.88, 0.605, -0.12, 0.66, uvA);
        box(M.wood, tu, 0.25, 0.44, tw, 0.88, 0.74);
        slope(M.fruit, tu - tw / 2, tu + tw / 2, -0.12, 0.89, 0.62, 1.0, uvB);
        for (let k = 0; k < cols; k += 2) {
          const u = tu - tw / 2 + (k + 0.5) * B8, q = (hh >>> k) % 8;
          const uv: [number, number, number, number] = [(q % 4) / 4 + 0.004, q < 4 ? 0.504 : 0.004, (q % 4) / 4 + 0.246, q < 4 ? 0.996 : 0.496];
          face(M.chalk, '-v', u, -0.9 + (k % 4 ? 0 : 0.78), 0.2, k % 4 ? 0.62 : 0.92, k % 4 ? 0.82 : 1.12, uv);
        }
        solid(tu, -0.13, tw, 1.5, 1.0);
        // lamps on the track
        box(M.dark, tu, 0.18, H - 0.06, tw + 0.3, 0.04, 0.05);
        for (let u = tu - tw / 2 + 0.2; u < tu + tw / 2; u += 0.62) {
          box(M.dark, u, 0.18, H - 0.17, 0.09, 0.18, 0.09);
          box(M.lamp, u, 0.18, H - 0.265, 0.07, 0.012, 0.07);
        }
      }
      sideShelf(M.fridge, -1, 0.9, d - 0.45, 2.0);
      face(M.glass, '+u', -hw + 0.43, (0.9 + d - 0.45) / 2, d - 1.35, 0.1, 1.98);
      {
        // boxed fruit stepped up the back wall
        const w = s.w - 0.9;
        for (let t = 0; t < 3; t++) {
          box(M.wood, 0.35, d - 0.25 - (2 - t) * 0.0, 0.3 + t * 0.52, w, 0.04, 0.5);
          slope(M.fruit, 0.35 - w / 2, 0.35 + w / 2, d - 0.5, 0.34 + t * 0.52, d - 0.04, 0.6 + t * 0.52, [(t * 3) / 8 % 0.5, t / 4, ((t * 3) / 8 % 0.5) + Math.min(0.5, w / 4), t / 4 + 0.5]);
        }
        solid(0.35, d - 0.25, w, 0.5, 1.7);
      }
      counter(hw - 0.5, d - 1.35, 0.6, 1.1, M.wood, [hw - 0.5, d - 1.5]);
      box(M.stainless, hw - 0.5, d - 1.05, 1.0, 0.34, 0.1, 0.3);
      clerk(hw - 1.2, d - 1.3, '-v');
      sell(0, -0.6);
    } else if (fk === 'cafe') {
      // The bakery café as photographed: the box clad in white slats, a glass showcase and the
      // till inside under hanging lamps, tables and wooden chairs set out on the hall floor.
      const hh = hash(s.name + '|k'), e = hh & 1 ? 1 : -1;
      const cw = Math.max(2.2, s.w * 0.56), cu = -e * (hw - 0.15 - cw / 2);
      face(M.slat, '-v', 0, d - 0.035, s.w - 0.1, 0, H, [0, 0, (s.w - 0.1) / 0.5, H]);
      counter(cu, 1.2, cw, 0.7, M.white, [cu + e * (cw / 2 - 0.4), 1.2]);
      face(M.slat, '-v', cu, 0.845, cw, 0.02, 0.9, [0, 0, cw / 0.5, 0.9]);
      display(M.pastry, cu - e * 0.35, 1.12, cw - 1.1, 0.5);
      box(M.amber, cu - e * 0.35, 1.12, 1.33, cw - 1.16, 0.015, 0.44);
      face(M.pos, '+v', cu + e * (cw / 2 - 0.4), 1.36, 0.26, 1.07, 1.37);
      for (let k = 0, n = Math.max(2, Math.round(cw / 0.9)); k < n; k++) {
        const u = cu - cw / 2 + ((k + 0.5) * cw) / n;
        box(M.dark, u, 1.0, H - 0.32, 0.01, 0.64, 0.01);
        box(M.dark, u, 1.0, H - 0.68, 0.2, 0.1, 0.2);
        box(M.lamp, u, 1.0, H - 0.76, 0.16, 0.06, 0.16);
      }
      // back counter: oven, machines, the menu over them; a bread wall beside
      box(M.steel, 0, d - 0.32, 0.45, s.w - 0.1, 0.9, 0.6);
      box(M.dark, -hw + 0.7, d - 0.32, 1.18, 0.7, 0.55, 0.5);
      box(M.stainless, 0.2, d - 0.32, 1.12, 0.5, 0.44, 0.42);
      for (let t = 0; t < 3; t++) {
        const u = e * (hw - 0.85);
        box(M.wood, u, d - 0.2, 1.05 + t * 0.4, 1.3, 0.03, 0.34);
        slope(M.trayBread, u - 0.62, u + 0.62, d - 0.36, 1.08 + t * 0.4, d - 0.06, 1.2 + t * 0.4, [(t * 0.17) % 0.5, 0.1, ((t * 0.17) % 0.5) + 0.5, 0.86]);
      }
      const menu = once(`menu|${s.name}`, () => lit(menuTex('빵굽는 승강장'), 0.8, { roughness: 0.4 }));
      face(menu, '-v', -e * 0.6, d - 0.05, 1.8, 1.7, 2.3);
      solid(0, d - 0.32, s.w - 0.1, 0.6, 1.4);
      clerk(cu, 1.95, '-v');
      sell(cu, 0.3);
      // tables and chairs outside
      const chair = (u: number, v: number, back: number) => {
        box(M.wood, u, v, 0.45, 0.4, 0.035, 0.4);
        for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.wood, u + a * 0.17, v + b * 0.17, 0.225, 0.035, 0.45, 0.035);
        box(M.wood, u + back * 0.19, v, 0.72, 0.03, 0.34, 0.38);
        for (const b of [-1, 1]) box(M.wood, u + back * 0.19, v + b * 0.17, 0.62, 0.03, 0.34, 0.035);
        solid(u, v, 0.42, 0.42, 0.9);
      };
      for (let k = 0, n = s.w >= 5 ? 3 : 2; k < n; k++) {
        const u = -hw + 0.9 + ((s.w - 1.8) * k) / Math.max(1, n - 1), v = -0.75;
        box(M.wood, u, v, 0.72, 0.62, 0.035, 0.62);
        box(M.steel, u, v, 0.36, 0.05, 0.7, 0.05);
        box(M.steel, u, v, 0.015, 0.4, 0.03, 0.4);
        solid(u, v, 0.6, 0.6, 0.74);
        chair(u - 0.6, v, -1);
        chair(u + 0.6, v, 1);
      }
    } else if (s.trade === 'food' || s.trade === 'misc') {
      // counter service across the front: nobody walks in, the clerk serves over the counter
      const food = s.trade === 'food';
      const tiled = fk === 'bakery';
      counter(0, 0.45, s.w - 0.24, 0.7, tiled ? M.brickTile : food ? M.counterDark : M.laminate, [-hw + 0.6, 0.5]);
      face(M.pos, '+v', -hw + 0.6, 0.66, 0.26, 1.07, 1.37);
      if (tiled) {
        // As photographed: a counter faced in white brick tile, wooden trays of wrapped bread
        // sloping towards the customer in two steps, a ticket on every tray, notices on the tiles.
        const u0 = -hw + 1.15, u1 = hw - 0.14, w = u1 - u0, n = Math.max(2, Math.round(w / 0.42)), o = (hash(s.name) % 3) / 6;
        const span = Math.min(6, n) / 6;
        box(M.counterDark, (u0 + u1) / 2, 0.36, 1.0, w, 0.12, 0.5);
        slope(M.trayBread, u0, u1, 0.06, 0.96, 0.46, 1.1, [o * 0, 0, span, 1]);
        box(M.counterDark, (u0 + u1) / 2, 0.62, 1.12, w, 0.3, 0.3);
        slope(M.trayBread, u0, u1, 0.46, 1.2, 0.8, 1.34, [1 - span, 0, 1, 1]);
        box(M.wood, -hw + 0.6, 0.45, 0.99, 0.6, 0.1, 0.5);
        const h2 = hash(s.name + '|p');
        for (let k = 0; k < 2; k++) {
          const q = (h2 >>> (k * 3)) % 8, u = -hw + 1.0 + k * 0.55 + (h2 & 1) * (s.w - 2.6);
          face(M.paper, '-v', u, 0.094, 0.4, 0.3, 0.7, [(q % 4) / 4, q < 4 ? 0.5 : 0, (q % 4) / 4 + 0.25, q < 4 ? 1 : 0.5]);
        }
      } else display(food ? (hash(s.name) & 1 ? M.pastry : M.rolls) : M.trinkets, 0.35, 0.36, s.w - 1.7, 0.46);
      // the counter front: a lit showcase of the goods (snack counters: pictures of what is sold)
      if (!tiled) {
        const m = food ? (hash(s.name) & 1 ? M.pastry : M.rolls) : M.trinkets, cw = s.w - 0.6;
        box(M.steel, 0, 0.09, 0.5, cw + 0.06, 0.52, 0.02);
        face(m, '-v', 0, 0.075, cw, 0.27, 0.73, [0, 0, cw / 2.2, 1]);
      }
      clerk(0.2, 1.3, '-v');
      if (food) {
        // back counter with the machines, menu above
        box(M.steel, 0, d - 0.32, 0.45, s.w - 0.1, 0.9, 0.6);
        box(M.dark, -hw + 0.7, d - 0.32, 1.18, 0.7, 0.55, 0.5);
        box(M.steel, 0.2, d - 0.32, 1.12, 0.5, 0.44, 0.42);
        box(M.steel, hw - 0.5, d - 0.36, 0.95, 0.7, 1.9, 0.62);
        const menu = once(`menu|${s.name}`, () => lit(menuTex(s.name), 0.8, { roughness: 0.4 }));
        const mw = Math.min(s.w - 1.2, 2.4);
        face(menu, '-v', -0.3, d - 0.02, mw, 1.62, 1.62 + mw / 3);
      } else {
        backShelf(M.peg, -hw + 0.05, hw - 0.05, 2.1);
        if (d > 2.4) {
          face(M.peg, '-u', hw - 0.02, d / 2 + 0.3, d - 1.6, 0.9, 2.1, [0, 0.36, (d - 1.6) / 2, 0.84]);
          face(M.peg, '+u', -hw + 0.02, d / 2 + 0.3, d - 1.6, 0.9, 2.1, [0.4, 0.36, 0.4 + (d - 1.6) / 2, 0.84]);
        }
      }
      sell(0, -0.7);
      if (food) {
        const hh = hash(s.name + '|f');
        if (fk === 'bakery') {
          // A station bakery as photographed: slatted wood behind the counter, the showcase lit
          // amber, a table of bagged bread out in front, a trolley of trays, a banner on a stand.
          face(M.wood, '-v', 0, d - 0.035, s.w - 0.1, 0.9, H, [0, 0, (s.w - 0.1) / 1.6, (H - 0.9) / 1.6]);
          const tw = Math.min(1.8, s.w * 0.45), tu = (hh & 1 ? 1 : -1) * (hw - tw / 2 - 0.2);
          box(M.wood, tu, -0.55, 0.38, tw, 0.76, 0.7);
          for (let k = 0, n = Math.max(2, Math.round(tw / 0.5)); k < n; k++) {
            const bu = tu - tw / 2 + (k + 0.5) * (tw / n);
            box(M.wood, bu, -0.55, 0.8, tw / n - 0.06, 0.09, 0.56);
            level(hh >>> k & 1 ? M.pastry : M.rolls, bu - tw / n / 2 + 0.05, -0.8, bu + tw / n / 2 - 0.05, -0.3, 0.85, true);
          }
          face(M.cards, '-v', tu, -0.905, 0.3, 0.3, 0.6, [0.504, 0.504, 0.746, 0.996]);
          solid(tu, -0.55, tw, 0.7, 0.86);
          // tray trolley by the side wall
          const ru = -Math.sign(tu) * (hw - 0.42);
          for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) box(M.stainless, ru + a * 0.24, 1.55 + b * 0.3, 0.85, 0.025, 1.7, 0.025);
          for (let y = 0.25; y < 1.7; y += 0.16) {
            box(M.stainless, ru, 1.55, y, 0.46, 0.012, 0.6);
            if ((hh >>> Math.round(y * 10)) & 1) level(M.pastry, ru - 0.2, 1.28, ru + 0.2, 1.82, y + 0.012, true);
          }
          solid(ru, 1.55, 0.5, 0.64, 1.7);
          const bu2 = -Math.sign(tu) * (hw + 0.5);
          box(M.dark, bu2, -0.3, 0.02, 0.5, 0.04, 0.3);
          box(M.dark, bu2, -0.3, 0.85, 0.02, 1.7, 0.02);
          face(M.banner, '-v', bu2, -0.32, 0.6, 0.12, 1.72, [0, 0, 0.5, 1]);
          solid(bu2, -0.3, 0.6, 0.3, 1.7);
        } else {
          // A snack counter: a steel cart on castors out in front heaped with packs, sheets of
          // paper with the prices in marker stuck all over it, a glass warmer, a fan.
          const cw = Math.min(2.6, s.w * 0.6), cu = (hh & 1 ? 1 : -1) * (hw - cw / 2 - 0.15);
          box(M.stainless, cu, -0.6, 0.5, cw, 0.76, 0.7);
          box(M.stainless, cu, -0.6, 0.9, cw + 0.06, 0.04, 0.76);
          for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.dark, cu + a * (cw / 2 - 0.1), -0.6 + b * 0.27, 0.06, 0.07, 0.12, 0.07);
          const n = Math.max(3, Math.round(cw / 0.45));
          for (let k = 0; k < n; k++) {
            const pu = cu - cw / 2 + (k + 0.5) * (cw / n);
            level(k % 2 ? M.rolls : M.pastry, pu - cw / n / 2 + 0.03, -0.9, pu + cw / n / 2 - 0.03, -0.3, 0.925 + (k % 3) * 0.012, true);
            const q = (hh >>> k) % 8;
            const uv: [number, number, number, number] = [(q % 4) / 4, q < 4 ? 0.5 : 0, (q % 4) / 4 + 0.25, q < 4 ? 1 : 0.5];
            if (k % 2 === 0) face(M.paper, '-v', pu, -0.955, 0.34, 0.42, 0.76, uv);
            else {
              box(M.dark, pu, -0.4, 1.12, 0.012, 0.4, 0.012);
              face(M.paper, '-v', pu, -0.41, 0.3, 1.2, 1.5, uv);
            }
          }
          // warmer and fan
          const wu = cu - Math.sign(cu || 1) * (cw / 2 - 0.3);
          box(M.glass, wu, -0.55, 1.12, 0.5, 0.4, 0.4);
          box(M.amber, wu, -0.55, 0.935, 0.46, 0.02, 0.36);
          box(M.stainless, wu, -0.55, 1.33, 0.52, 0.03, 0.42);
          solid(cu, -0.6, cw, 0.76, 0.95);
        }
      }
    } else if (s.trade === 'pharmacy') {
      // dispensing counter across the back, medicine shelves behind it
      counter(-0.4, d - 1.5, s.w - 0.9, 0.6, M.white, [-0.2, d - 1.5]);
      face(M.pos, '+v', -0.2, d - 1.34, 0.26, 1.07, 1.37);
      backShelf(M.medicine, -hw + 0.05, hw - 0.05);
      clerk(-0.2, d - 0.85, '-v');
      if (d - 2.3 > 1.2) {
        sideShelf(M.medicine, 1, 0.5, d - 2.2, 1.6);
        sideShelf(M.daily, -1, 0.5, d - 2.2, 1.6);
      }
      sell(-0.2, d - 2.3);
    } else if (s.trade === 'cvs') {
      buildCvs({
        hw, d, du, door, R,
        box, face, solid, clerk, sell,
        quad: (m, a, b, c, e, ua, ub, uc, ue) => {
          const pa = P(a[0], a[2]), pb = P(b[0], b[2]), pc = P(c[0], c[2]), pe = P(e[0], e[2]);
          B(m).quad([pa[0], s.y + a[1], pa[1]], [pb[0], s.y + b[1], pb[1]], [pc[0], s.y + c[1], pc[1]], [pe[0], s.y + e[1], pe[1]], ua, ub, uc, ue);
        },
        M: { white: M.white, steel: M.steel, dark: M.dark, glass: M.glass, stainless: M.stainless, counterTop: M.counterTop, fascia: M.fascia, pos: M.pos, shutter: M.shutter, carton: M.carton },
      });
    } else if (s.trade === 'beauty' || s.trade === 'mealkit') {
      const cvs = false as boolean, kit = s.trade === 'mealkit';
      const goods = cvs ? M.snacks : kit ? M.chilled : M.cosmetic;
      backShelf(cvs ? M.fridge : goods, -hw + 0.05, hw - 0.05);
      sideShelf(cvs ? M.daily : goods, -1, 0.5, d - 0.45);
      if (kit) {
        sideShelf(M.chilled, 1, 1.6, d - 0.45);
        // self-checkout by the door
        box(M.white, hw - 0.4, 0.8, 0.7, 0.5, 1.4, 0.45);
        face(M.kiosk, '-u', hw - 0.66, 0.8, 0.36, 0.9, 1.35);
        solid(hw - 0.4, 0.8, 0.5, 0.45, 1.4);
        sell(hw - 1.2, 0.8);
      } else {
        // counter along the +u wall by the door, the clerk between counter and wall
        counter(hw - 1.05, 1.35, 0.55, 1.7, cvs ? M.white : M.laminate, [hw - 1.05, 1.0]);
        face(M.pos, '+u', hw - 0.97, 1.0, 0.26, 1.07, 1.37);
        face(cvs ? M.daily : M.cosmetic, '-u', hw - 0.02, 1.35, 1.9, 1.2, 2.2, [0, 0.5, 0.95, 1]);
        clerk(hw - 0.4, 1.4, '-u');
        if (d - 0.45 - 2.6 > 0.8) sideShelf(goods, 1, 2.6, d - 0.45);
        sell(hw - 1.8, 1.35);
      }
      if (s.w >= 5.4 && d >= 4) gondola(goods, -0.35, 1.3, d - 1.5);
      else if (!cvs && !kit && s.w >= 4.4 && d >= 3.4) {
        // island table
        box(M.white, -0.3, d / 2, 0.42, 1.2, 0.84, 0.7);
        level(M.trinkets, -0.86, d / 2 - 0.3, 0.26, d / 2 + 0.3, 0.845, true);
        solid(-0.3, d / 2, 1.2, 0.7, 0.84);
      }
    } else if (s.trade === 'fashion' || s.trade === 'flower') {
      const fashion = s.trade === 'fashion';
      if (fashion) {
        // rails of clothes along both sides, folded stock at the back, a table in the middle
        for (const e of [-1, 1]) {
          const u = e * (hw - 0.34), v0 = 0.5, v1 = d - 0.55, w = v1 - v0;
          box(M.steel, u, (v0 + v1) / 2, 1.66, 0.03, 0.03, w);
          for (const v of [v0, v1]) box(M.steel, u, v, 0.83, 0.03, 1.66, 0.03);
          // garments hang across the rail, a hand's width apart: seen flat from the door, edge-on from the aisle
          for (let v = v0 + 0.1; v < v1 - 0.06; v += 0.085 + R() * 0.03) {
            const k = Math.floor(R() * 8), drop = 0.02 + R() * 0.03;
            face(M.hang, '-v', u, v, 0.46, 1.66 - 1.12 - drop, 1.66 + 0.03 - drop, [k / 8, 0, (k + 1) / 8, 1]);
          }
          solid(u, (v0 + v1) / 2, 0.5, w, 1.7);
        }
        backShelf(M.fold, -hw + 0.6, hw - 0.6, 2.1);
        if (s.w >= 4 && d >= 3.4) {
          box(M.wood, 0, d / 2 - 0.1, 0.38, 1.3, 0.76, 0.7);
          face(M.fold, '-v', 0, d / 2 - 0.1, 1.2, 0.76, 0.98, [0.05, 0.03, 0.65, 0.2]);
          solid(0, d / 2 - 0.1, 1.3, 0.7, 0.98);
        }
        clerk(hw - 1.1, d - 1.0, '-v');
        sell(Math.max(-hw + 0.8, hw - 1.6), Math.max(0.4, d - 2.1));
        // As photographed: the front wide open, rails wheeled out into the hall, sale posters
        // hung across the front, more clothes high on the walls. Shoe shops: stepped shelves.
        const hh = hash(s.name + '|w');
        const shoesShop = /구두|신발/.test(s.name);
        if (discount || (hh & 6) === 0) {
          // a tall banner on a stand at one side; at the other the roll cage the stock came in
          const be = hh & 8 ? 1 : -1;
          if (discount) standing(M.tall, be * (hw + 0.5), 0.62, 1.8, [0, 0, 1, 1]);
          const cu = -be * (hw + 0.55), cv = 0.55;
          box(M.cage, cu, cv, 0.14, 0.7, 0.04, 0.8);
          for (const a of [-1, 1]) for (const b of [-1, 1]) {
            box(M.cage, cu + a * 0.34, cv + b * 0.39, 0.9, 0.03, 1.56, 0.03);
            box(M.dark, cu + a * 0.3, cv + b * 0.34, 0.06, 0.06, 0.12, 0.06);
          }
          for (let y = 0.5; y < 1.7; y += 0.38) for (const a of [-1, 1]) box(M.cage, cu + a * 0.34, cv, y, 0.02, 0.02, 0.8);
          for (let y = 0.5; y < 1.7; y += 0.38) box(M.cage, cu, cv + 0.39, y, 0.7, 0.02, 0.02);
          box(M.sack, cu, cv, 0.45, 0.6, 0.56, 0.68);
          box(M.sack, cu + 0.03, cv - 0.02, 0.95, 0.52, 0.4, 0.6);
          solid(cu, cv, 0.72, 0.82, 1.7);
        }
        for (const e of [-1, 1]) {
          const ru = e * hw * 0.5, rw = Math.min(1.7, hw - 0.5);
          if (!shoesShop && e === (hh & 16 ? 1 : -1) && (discount || hh & 32)) {
            // bins on castors: boarded sides, clothes thrown in to be rummaged through
            const bw = Math.min(1.15, rw / 2 - 0.03);
            for (const a of [-1, 1]) {
              const bu = ru + a * (bw / 2 + 0.03);
              box(M.wood, bu, -0.6, 0.47, bw, 0.6, 0.66);
              box(M.carton, bu, -0.6, 0.8, bw + 0.04, 0.08, 0.7);
              for (const p of [-1, 1]) for (const q of [-1, 1]) box(M.dark, bu + p * (bw / 2 - 0.08), -0.6 + q * 0.25, 0.085, 0.06, 0.17, 0.06);
              heap(M.heap, bu - bw / 2 + 0.03, -0.9, bu + bw / 2 - 0.03, -0.3, 0.78, 0.26, hh + a);
              const q = (hh >>> (a + 2)) % 8;
              box(M.dark, bu, -0.6, 1.1, 0.01, 0.4, 0.01);
              face(M.cards, '-v', bu, -0.61, 0.3, 1.14, 1.44, [(q % 4) / 4 + 0.004, q < 4 ? 0.504 : 0.004, (q % 4) / 4 + 0.246, q < 4 ? 0.996 : 0.496]);
              solid(bu, -0.6, bw, 0.68, 1.05);
            }
          } else if (shoesShop) {
            for (let t = 0; t < 4; t++) {
              box(M.white, ru, -0.25 - t * 0.2, 0.2 + t * 0.14, rw, 0.4 + t * 0.28 - (t ? 0.28 * t : 0), 0.2);
              box(M.white, ru, -0.25 - (3 - t) * 0.2, 0.2 + t * 0.16, rw, 0.03, 0.2);
            }
            face(M.shoes, '-v', ru, -0.96, rw, 0.05, 0.95, [0, 0, rw / 2.2, 1]);
            box(M.white, ru, -0.6, 0.45, rw, 0.9, 0.7);
            level(M.shoes, ru - rw / 2, -0.95, ru + rw / 2, -0.25, 0.905, true);
            solid(ru, -0.6, rw, 0.72, 0.95);
          } else {
            box(M.steel, ru, -0.6, 1.58, rw, 0.03, 0.03);
            for (const a of [-1, 1]) {
              box(M.steel, ru + a * rw / 2, -0.6, 0.8, 0.03, 1.6, 0.03);
              box(M.steel, ru + a * rw / 2, -0.6, 0.04, 0.04, 0.05, 0.5);
            }
            for (let u = ru - rw / 2 + 0.08; u < ru + rw / 2 - 0.05; u += 0.075 + R() * 0.03) {
              const k = Math.floor(R() * 8), drop = 0.02 + R() * 0.03;
              face(M.hang, '-u', u, -0.6, 0.46, 1.58 - 1.12 - drop, 1.6 - drop, [k / 8, 0, (k + 1) / 8, 1]);
            }
            solid(ru, -0.6, rw, 0.5, 1.6);
          }
          const q = ((hh >>> (e + 1)) & 1) * 0.5;
          box(M.dark, ru, -0.06, H - 0.07, 0.006, 0.14, 0.006);
          face(M.sale, '-v', ru, -0.07, 0.62, H - 0.96, H - 0.14, [q, 0, q + 0.5, 1]);
          // clothes shown flat, high on the side walls
          const n = Math.max(2, Math.floor((d - 0.8) / 0.5));
          face(M.hang, e > 0 ? '-u' : '+u', e * (hw - 0.03), 0.4 + (n * 0.5) / 2, n * 0.5, 1.72, 2.5, [((hh >>> 3) % 3) / 8, 0, ((hh >>> 3) % 3) / 8 + n / 8, 1]);
        }
      } else {
        // buckets on tiered stands along one side and the back, a work table on the other side
        sideShelf(M.flowers, -1, 0.3, d - 0.45, 1.75);
        backShelf(M.flowers, -hw + 0.45, hw - 0.05, 1.75);
        counter(hw - 0.5, d / 2 - 0.2, 0.7, Math.min(1.8, d - 1.6), M.wood, null);
        box(M.white, hw - 0.5, d / 2 - 0.2, 1.02, 0.1, 0.16, 0.9);
        clerk(hw - 1.25, d / 2 - 0.1, '-v');
        sell(0, 0.45);
        // buckets set out at the front, by the jamb
        box(M.dark, -hw + 0.75, 0.42, 0.2, 0.9, 0.4, 0.5);
        face(M.flowers, '-v', -hw + 0.75, 0.41, 0.9, 0.36, 1.0, [0.02, 0.36, 0.44, 0.66]);
        solid(-hw + 0.75, 0.42, 0.9, 0.5, 0.9);
      }
    } else if (s.trade === 'print') {
      // two self-service machines and a standing table
      for (const u of [-0.75, 0.55]) {
        box(M.white, u, d - 0.4, 0.6, 0.8, 1.2, 0.7);
        box(M.dark, u, d - 0.4, 1.25, 0.82, 0.1, 0.72);
        face(M.print, '-v', u, d - 0.76, 0.34, 0.72, 1.14);
        box(M.dark, u, d - 0.8, 0.5, 0.5, 0.04, 0.2);
        solid(u, d - 0.4, 0.8, 0.7, 1.3);
      }
      counter(hw - 0.4, d / 2 - 0.3, 0.55, Math.min(1.6, d - 1.6), M.laminate, null);
      face(M.print, '-u', hw - 0.02, d / 2 - 0.3, 0.6, 1.3, 2.05);
    }

    // ---- an older shop spills out of its bay: price cards hung under the sign, a trestle of
    // goods out on the hall floor, a plastic crate turned over for a seat, a note taped up
    const age = ageOf(s);
    if (age !== 'new') {
      const h = hash(s.name + '|c');
      const card = (k: number, u: number, v: number, y0: number, size: number) => {
        const cu = (k % 4) / 4, cv = Math.floor((k % 8) / 4) / 2;
        face(M.cards, '-v', u, v, size, y0, y0 + size, [cu + 0.004, 0.5 - cv + 0.004, cu + 0.246, 1 - cv - 0.004]);
      };
      // cards on strings under the sign band, at uneven heights
      const n = Math.max(2, Math.min(6, Math.floor(s.w / 1.1)));
      for (let k = 0; k < n; k++) {
        const u = -hw + 0.55 + ((s.w - 1.1) * k) / Math.max(1, n - 1);
        const drop = 0.05 + (((h >>> (k * 3)) & 7) / 7) * 0.22;
        card((h >>> k) + k * 3, u, -0.17, H - 0.36 - drop, 0.34);
        box(M.dark, u, -0.17, H - drop / 2 - 0.01, 0.006, drop + 0.02, 0.006);
      }
      if (s.trade !== 'food') {
        // the trestle: goods in a heap, its own card stuck in
        const tw = Math.min(1.5, s.w * 0.42), tu = (h % 2 ? -1 : 1) * (hw - tw / 2 - 0.35);
        box(M.table, tu, -0.5, 0.36, tw, 0.72, 0.6);
        const top = s.trade === 'fashion' ? M.fold : s.trade === 'flower' ? M.flowers : M.trinkets;
        box(M.white, tu, -0.5, 0.75, tw - 0.04, 0.06, 0.56);
        level(top, tu - tw / 2 + 0.03, -0.77, tu + tw / 2 - 0.03, -0.23, 0.785, true);
        face(top, '-v', tu, -0.805, tw - 0.04, 0.5, 0.74, [0, 0.1, 1, 0.3]);
        card(h >>> 4, tu, -0.5, 0.8, 0.3);
        solid(tu, -0.5, tw, 0.6, 0.8);
        // the crate the owner sits on
        const cu2 = tu - Math.sign(tu) * (tw / 2 + 0.38);
        box(M.crate, cu2, -0.42, 0.16, 0.36, 0.32, 0.3);
        solid(cu2, -0.42, 0.36, 0.3, 0.32);
      }
      // a taped note on the jamb
      face(M.notice, '-v', (h % 2 ? 1 : -1) * (hw - 0.05), -0.125, 0.09, 1.2, 1.5, [0.1, 0.2, 0.5, 0.9]);
    }
  }

  for (const [hall, bag] of bags) {
    const list: THREE.Mesh[] = [];
    for (const [m, b] of bag) {
      const g = b.geometry();
      if (!g) continue;
      g.computeBoundingSphere();
      const mesh = new THREE.Mesh(g, m);
      mesh.matrixAutoUpdate = false;
      mesh.name = 'station shops';
      list.push(mesh);
    }
    set.meshes.set(hall, list);
  }
  return set;
}
