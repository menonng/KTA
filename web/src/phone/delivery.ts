// 달려요: honest work. A delivery app on the phone — food from the area's restaurants to a door
// a few streets away, or a courier run (퀵) across the map against the clock. Pick an order,
// collect it at the shop front, drop it at the pin before the time runs out; the fee is paid on
// the spot, with a tip for being quick. Fees grow a little with every run completed.
//
// The shops are the game's own (fictional signs); pick-up points are their doors, drop points
// are pavement spots beside the streets.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Lane } from '../render/traffic';
import type { PhoneApp } from './phone';
import { dongAt } from '../sim/dongs';
import { level } from '../play/level';

export interface DeliveryShop { x: number; z: number; yaw: number; name: string; cat: string }

export interface DeliveryDeps {
  game: Game;
  lanes: Lane[];
  /** Whether a spot lies among the map's buildings (drop points stay on the map). */
  built?: (x: number, z: number) => boolean;
  /** Whether a point stands inside a building's footprint (no one can walk there). */
  inBuilding?: (x: number, z: number) => boolean;
  scene: THREE.Scene;
  shops: DeliveryShop[];
  pay: (n: number) => void;
  toast: (t: string, ms?: number) => void;
  setWaypoint: (p: { x: number; z: number } | null) => void;
  event: (k: string) => void;
}

interface Order { id: number; quick: boolean; shop: string; what: string; px: number; pz: number; dx: number; dz: number; fee: number; secs: number; dist: number }

const FOOD = /^(snack|dessert|restaurant|cafe|pocha|chinese|sushi|western|baekban|bakery|bbq|ramen|pizza|chicken|korean|hof|burger|vietnamese|japanese|icecream|izakaya|tteokbokki|mala|gukbap|thai|mexican|italian)$/;
const MENU: Record<string, string[]> = {
  chicken: ['후라이드 한 마리', '반반 치킨 + 콜라', '순살 양념 두 마리'],
  hof: ['후라이드 한 마리 + 생맥주 팩', '골뱅이무침 + 소면'],
  burger: ['버거 세트 2개', '치즈버거 세트', '버거 단체 주문 6세트'],
  cafe: ['아이스 아메리카노 4잔', '라테 2잔 + 케이크', '아메리카노 10잔 (사무실)'],
  dessert: ['마카롱 12구', '조각 케이크 3개', '크로플 2개'],
  icecream: ['파인트 2통', '아이스크림 케이크'],
  bakery: ['소금빵 6개', '식빵 + 크루아상'],
  chinese: ['짜장면 2 · 탕수육 소', '짬뽕 1 · 볶음밥 1', '마파두부 덮밥'],
  mala: ['마라탕 1인분 (2단계)', '마라샹궈 2인분 + 꿔바로우'],
  sushi: ['초밥 모둠 12피스', '연어 덮밥 2개', '회덮밥 + 우동'],
  japanese: ['돈가스 정식 2개', '가츠동 + 냉모밀'],
  izakaya: ['야키토리 모둠', '가라아게 + 오뎅탕'],
  ramen: ['돈코츠 라멘 2그릇', '차슈 덮밥 + 교자'],
  pizza: ['페퍼로니 라지', '반반 피자 + 스파게티'],
  western: ['크림 파스타 + 리소토', '스테이크 덮밥 2개'],
  italian: ['봉골레 파스타 2인분'],
  bbq: ['삼겹살 도시락 2개', '제육볶음 3인분'],
  baekban: ['김치찌개 2인분', '된장찌개 + 제육 정식', '백반 도시락 4개'],
  korean: ['비빔밥 2그릇', '불고기 정식'],
  gukbap: ['순대국밥 3그릇', '돼지국밥 2그릇 (다대기 따로)'],
  snack: ['떡볶이 세트', '김밥 4줄 + 라면', '튀김 모둠 + 순대'],
  tteokbokki: ['엽기 떡볶이 중간맛', '로제 떡볶이 + 주먹밥'],
  pocha: ['닭발 + 주먹밥', '계란말이 + 어묵탕'],
  vietnamese: ['쌀국수 2그릇', '분짜 + 짜조'],
  thai: ['팟타이 + 똠얌꿍'],
  mexican: ['타코 6개 + 나초'],
  restaurant: ['오늘의 정식 2인분', '도시락 5개 (회의용)'],
};
const PARCELS = ['서류 봉투', '시제품 상자', '꽃바구니', '노트북 가방', '도장 찍힌 계약서', '촬영 소품 상자', '급한 약 봉투'];
const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`;
const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
const SCOOTER = '<svg viewBox="0 0 24 24"><circle cx="6" cy="17" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="18" cy="17" r="2.6" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M8.6 17h6.2l2.2-7h-2.4M11 10h3.5M9 13.5h4.5" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><rect x="3.5" y="8" width="5" height="4.2" rx="0.8" fill="#fff"/></svg>';

export class Delivery implements PhoneApp {
  readonly id = 'run';
  readonly name = '달려요';
  readonly icon = SCOOTER;
  readonly color = 'linear-gradient(160deg, #f0a23a, #d9641c)';
  /** Runs completed, and won earned. */
  done = 0;
  earned = 0;
  private orders: Order[] = [];
  private job: { o: Order; stage: 'pickup' | 'drop'; left: number } | null = null;
  private el: HTMLElement | null = null;
  private line: HTMLElement;
  private marker: THREE.Group;
  private refreshT = 0;
  private clock = 0;
  private px = 0;
  private pz = 0;
  private seed = 20261;
  private next = 1;

  constructor(private d: DeliveryDeps) {
    this.line = document.createElement('div');
    this.line.className = 'job-line';
    document.getElementById('hud')?.appendChild(this.line);
    // A column of light over the pick-up or drop point, and a ring on the ground.
    const g = new THREE.Group();
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 9, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb648, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    col.position.y = 4.5;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 28), new THREE.MeshBasicMaterial({ color: 0xffc56a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(col, ring);
    g.visible = false;
    d.scene.add(g);
    this.marker = g;
  }

  private rnd() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  /** A free pavement spot beside a street, between `lo` and `hi` metres from (x, z). */
  private spot(x: number, z: number, lo: number, hi: number): [number, number] | null {
    // Lane points within the distance band. (Drawing lanes at random from the whole city and
    // keeping those in the band found one only now and then on a map this size: orders came
    // up empty.)
    const cand: number[] = [];
    this.d.lanes.forEach((L, li) => {
      if (L.tunnel) return;
      for (let k = 0; k + 3 < L.pts.length; k += 2) {
        const dd = Math.hypot(L.pts[k] - x, L.pts[k + 1] - z);
        if (dd >= lo && dd <= hi) cand.push(li, k);
      }
    });
    for (let tries = 0; tries < 60 && cand.length; tries++) {
      const c = 2 * Math.floor(this.rnd() * (cand.length / 2));
      const L = this.d.lanes[cand[c]], k = cand[c + 1];
      const x0 = L.pts[k], z0 = L.pts[k + 1];
      const hx = L.pts[k + 2] - x0, hz = L.pts[k + 3] - z0, hl = Math.hypot(hx, hz) || 1;
      if (hl < 0.5) continue;
      // Out from the lane to its kerb side, to the first stretch of pavement clear of walls. (A
      // fixed offset put the drop in the carriageway of wide roads and, beside narrow streets,
      // inside the buildings, where no one could reach it.) Pavement stands a kerb above the
      // road; inside a building there is no pavement; median bus platforms stand higher.
      let spot: [number, number] | null = null;
      for (let o = 2.5; o <= 16 && !spot; o += 0.5) {
        const sx = x0 - (hz / hl) * o, sz = z0 + (hx / hl) * o;
        const gy = this.d.game.ground_y(sx, sz);
        if (gy < 0.1 || gy > 0.2) continue;
        const r = this.d.game.resolve_circle(sx, sz, 0.8);
        if (Math.abs(r[0] - sx) + Math.abs(r[1] - sz) > 1e-3 || this.d.inBuilding?.(sx, sz)) continue;
        spot = [sx, sz];
      }
      if (!spot) continue;
      const [sx, sz] = spot;
      // a road can run on past the built streets (the map's edge): no customer lives out there
      if (this.d.built && !this.d.built(sx, sz)) continue;
      return [sx, sz];
    }
    return null;
  }

  /** The shop's door: just out from under its sign, on open ground. A sign can face a yard or
   * stand back from the building line, so try further out, then the other way, before giving
   * the shop up. */
  private door(s: DeliveryShop): [number, number] | null {
    for (const dir of [1, -1]) {
      for (const o of [1.6, 2.4, 3.4]) {
        const [x, z] = this.d.game.resolve_circle(s.x + Math.sin(s.yaw) * o * dir, s.z + Math.cos(s.yaw) * o * dir, 0.5);
        if (!this.d.inBuilding?.(x, z)) return [x, z];
      }
    }
    return this.d.inBuilding ? null : [s.x + Math.sin(s.yaw) * 1.6, s.z + Math.cos(s.yaw) * 1.6];
  }

  /** Fresh orders around the player: three food runs and a courier job. */
  private refresh() {
    this.orders = [];
    const near = this.d.shops.filter((s) => Math.hypot(s.x - this.px, s.z - this.pz) < 420);
    const food = near.filter((s) => FOOD.test(s.cat));
    const bonus = 1 + Math.min(0.3, this.done * 0.02);
    const add = (s: DeliveryShop, quick: boolean) => {
      const door = this.door(s);
      if (!door) return;
      const [fx, fz] = door;
      const drop = this.spot(fx, fz, quick ? 450 : 140, quick ? 1100 : 420);
      if (!drop) return;
      const dist = Math.hypot(drop[0] - fx, drop[1] - fz);
      const menu = MENU[s.cat] ?? MENU.restaurant;
      const fee = quick ? 16000 + Math.round(dist * 28) : 3800 + Math.round(dist * 11);
      this.orders.push({
        id: this.next++, quick, shop: s.name, what: quick ? PARCELS[Math.floor(this.rnd() * PARCELS.length)] : menu[Math.floor(this.rnd() * menu.length)],
        px: fx, pz: fz, dx: drop[0], dz: drop[1], dist,
        fee: Math.round((fee * bonus) / 100) * 100,
        // On foot at a run for food (about 4 m/s with slack); a courier run needs wheels.
        secs: Math.round(quick ? 45 + dist / 8.5 : 60 + dist / 3.4),
      });
    };
    for (let k = 0; k < 12 && this.orders.length < 3 && food.length; k++) add(food[Math.floor(this.rnd() * food.length)], false);
    for (let k = 0; k < 6 && this.orders.filter((o) => o.quick).length < 1 && near.length; k++) add(near[Math.floor(this.rnd() * near.length)], true);
    this.refreshT = 90;
  }

  open(el: HTMLElement) {
    this.el = el;
    if (!this.orders.length) this.refresh();
    this.render();
  }

  close() {
    this.el = null;
  }

  private render() {
    const el = this.el;
    if (!el) return;
    const j = this.job;
    const head = `<header class="dv-head"><span class="dv-logo">${SCOOTER}</span><b>달려요</b><small>완료 ${this.done}건 · ${won(this.earned)}</small></header>`;
    if (j) {
      el.innerHTML = `${head}<div class="dv-now"><h4>${j.stage === 'pickup' ? '픽업하러 가는 중' : '배달 중'}</h4><p><b>${j.o.shop}</b> · ${j.o.what}</p><p>${j.stage === 'pickup' ? '가게 앞 표시로 가서 받으세요' : `${dongAt(j.o.dx, j.o.dz)} 배달지 · 남은 시간 ${mmss(j.left)}`}</p><p class="dv-fee">${won(j.o.fee)}</p><button data-x="cancel">배달 취소</button></div>`;
    } else {
      const rows = this.orders
        .map((o) => {
          const dp = Math.hypot(o.px - this.px, o.pz - this.pz);
          return `<button class="dv-row" data-id="${o.id}"><span class="dv-tag${o.quick ? ' q' : ''}">${o.quick ? '퀵' : '음식'}</span><span class="dv-info"><b>${o.shop}</b><small>${o.what}</small><small>픽업 ${Math.round(dp)}m · 배달 ${Math.round(o.dist)}m · ${mmss(o.secs)} 안에</small></span><strong>${won(o.fee)}</strong></button>`;
        })
        .join('');
      el.innerHTML = `${head}<div class="dv-list">${rows || '<p class="dv-empty">근처에 들어온 주문이 없습니다. 가게가 많은 골목으로 가 보세요.</p>'}</div><p class="dv-note">퀵은 거리가 멀어 탈것이 필요합니다. 빨리 갈수록 팁이 붙습니다.</p>`;
    }
    el.querySelectorAll<HTMLElement>('.dv-row').forEach((b) => b.addEventListener('click', () => this.accept(Number(b.dataset.id))));
    el.querySelector('[data-x="cancel"]')?.addEventListener('click', () => this.cancel('배달을 취소했습니다'));
  }

  private accept(id: number) {
    const o = this.orders.find((x) => x.id === id);
    if (!o || this.job) return;
    this.orders = this.orders.filter((x) => x !== o);
    this.job = { o, stage: 'pickup', left: o.secs };
    this.d.setWaypoint({ x: o.px, z: o.pz });
    this.d.toast(`${o.shop}에서 ${o.what} 픽업 · 지도 표시를 따라가세요`, 3200);
    this.render();
  }

  private cancel(why: string) {
    if (!this.job) return;
    this.job = null;
    this.marker.visible = false;
    this.line.classList.remove('on');
    this.d.setWaypoint(null);
    this.d.toast(why, 2400);
    this.render();
  }

  /** Each frame: arrivals, the clock, the banner. */
  update(dt: number, px: number, pz: number, py: number) {
    this.px = px;
    this.pz = pz;
    this.clock += dt;
    if ((this.refreshT -= dt) <= 0 && !this.job) {
      this.refresh();
      if (this.el) this.render();
    }
    const j = this.job;
    if (!j) return;
    const tx = j.stage === 'pickup' ? j.o.px : j.o.dx, tz = j.stage === 'pickup' ? j.o.pz : j.o.dz;
    this.marker.visible = true;
    this.marker.position.set(tx, this.d.game.ground_y(tx, tz), tz);
    this.marker.children[1].scale.setScalar(1 + 0.08 * Math.sin(this.clock * 4));
    const near = level.same(py, 0) && level.street && Math.hypot(px - tx, pz - tz) < 2.6;
    if (j.stage === 'pickup') {
      this.line.textContent = `달려요 · ${j.o.shop} 픽업 ${Math.round(Math.hypot(px - tx, pz - tz))}m`;
      if (near) {
        j.stage = 'drop';
        this.d.setWaypoint({ x: j.o.dx, z: j.o.dz });
        this.d.event('cash');
        this.d.toast(`${j.o.what} 받았습니다 · ${dongAt(j.o.dx, j.o.dz)}까지 ${mmss(j.left)} 안에`, 3000);
        if (this.el) this.render();
      }
    } else {
      j.left -= dt;
      const late = j.left < 0;
      this.line.textContent = `달려요 · 배달지 ${Math.round(Math.hypot(px - tx, pz - tz))}m · ${late ? '늦음' : mmss(j.left)}`;
      this.line.classList.toggle('late', late);
      if (near) {
        // On time: the fee and a tip for every fifth of the time left; late: half the fee.
        const tip = late ? 0 : Math.round((j.o.fee * 0.5 * (j.left / j.o.secs)) / 100) * 100;
        const pay = late ? Math.round(j.o.fee / 200) * 100 : j.o.fee + tip;
        this.d.pay(-pay);
        this.done++;
        this.earned += pay;
        this.d.event('cash');
        this.d.toast(late ? `늦었습니다: "다 식었잖아요..." · ${won(pay)}` : `배달 완료 · ${won(j.o.fee)}${tip ? ` + 팁 ${won(tip)}` : ''}`, 3200);
        this.job = null;
        this.marker.visible = false;
        this.line.classList.remove('on', 'late');
        this.d.setWaypoint(null);
        this.refreshT = Math.min(this.refreshT, 4);
        if (this.el) this.render();
        return;
      }
      if (j.left < -j.o.secs) return this.cancel('주문이 취소되었습니다 · 너무 늦었습니다');
    }
    this.line.classList.add('on');
  }
}
