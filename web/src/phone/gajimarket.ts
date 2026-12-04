// 가지마켓 — a neighbourhood second-hand market app (a parody of the local used-goods apps).
// The name: 가지 (eggplant, the app's purple mascot) and "가까운 지역" (the nearby area),
// with a nod to 가지다 (to have). Sellers rate each other by 가지런 지수 (how 가지런 = tidy
// and punctual a trader is), shown like a body temperature starting at 36.5.
//
// Listings sit at real spots in the game world (pavements beside the roads), so distances
// are true and a deal is a small trip: chat, set the meeting, walk (or drive) to the purple
// marker, and the money changes hands there.
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Lane } from '../render/traffic';
import type { Phone, PhoneApp } from './phone';

type Cat = 'digital' | 'furniture' | 'clothes' | 'books' | 'bike' | 'music' | 'ticket' | 'plant' | 'home' | 'free';

interface Listing {
  id: number;
  title: string;
  price: number;
  cat: Cat;
  desc: string;
  seller: string;
  temp: number;
  x: number;
  z: number;
  /** Minutes since posted (끌올 = bumped). */
  ago: number;
  bumped: boolean;
  likes: number;
  chats: number;
  liked?: boolean;
  sold?: boolean;
  /** Request to buy (삽니다) instead of an offer. */
  wanted?: boolean;
}

const ITEMS: [string, number, Cat, string][] = [
  ['태블릿 9세대 64G 기스 없어요', 280000, 'digital', '작년에 사서 거의 안 썼습니다. 케이스, 충전기 같이 드려요. 직거래만 합니다.'],
  ['무선이어폰 왼쪽만 팝니다', 45000, 'digital', '오른쪽 잃어버리신 분... 왼쪽 상태 좋아요. 충전 케이스는 없습니다.'],
  ['자취방 전자레인지 20L', 30000, 'home', '이사 가서 팝니다. 잘 돌아가요. 무거우니 가까운 분이면 좋겠어요.'],
  ['원목 의자 무료나눔', 0, 'free', '조금 삐걱거리지만 앉는 데 문제없어요. 가져가실 분 먼저 연락 주세요!'],
  ['버스킹용 충전식 앰프', 120000, 'music', '홍대 버스킹 3년 함께한 앰프입니다. 배터리 4시간 갑니다. 마이크 1개 포함.'],
  ['LP 20장 일괄 (시티팝·재즈)', 80000, 'music', '취향 바뀌어서 정리합니다. 낱장 판매는 안 해요. 목록 사진 채팅으로 보내드림.'],
  ['롱패딩 블랙 L 한 번 입음', 60000, 'clothes', '사이즈 미스로 한 번 입었어요. 세탁 완료. 거울 셀카 있음.'],
  ['제 자전거임 (따릉이 아님)', 90000, 'bike', '초록색이라 오해 많이 받는데 개인 자전거 맞습니다. 바구니 포함.'],
  ['헬스장 회원권 양도 5개월', 150000, 'ticket', '이직해서 양도합니다. 양도비 제가 냅니다. 샤워실 깨끗해요.'],
  ['토요일 클럽 공연 티켓 2매', 40000, 'ticket', '친구가 못 가게 돼서... 입구에서 실물 티켓 드립니다.'],
  ['캠핑의자 2개 세트', 25000, 'furniture', '한강 피크닉용으로 두 번 썼어요. 파우치 있음.'],
  ['경영학원론 전공책 (필기 조금)', 10000, 'books', '형광펜 필기 앞부분만 있습니다. 시험 범위 표시 덤.'],
  ['캣타워 나눔합니다', 0, 'free', '고양이가 안 써요... 높이 150cm, 분해해서 드립니다.'],
  ['필름카메라 (작동 확인)', 180000, 'digital', '셔터, 노출계 정상입니다. 필름 한 롤 넣어드려요.'],
  ['기계식 키보드 갈축 텐키리스', 55000, 'digital', '키캡 교체했습니다. 원래 키캡도 같이 드려요. 소리 영상 가능.'],
  ['미니 냉장고 46L', 50000, 'home', '원룸에서 쓰던 냉장고. 소음 거의 없어요. 1층까지 들어드립니다.'],
  ['몬스테라 화분 (중)', 15000, 'plant', '잎 7장, 새 잎 나오는 중입니다. 화분째 드려요.'],
  ['스케이트보드 컴플리트', 70000, 'bike', '와우산로에서 연습하던 보드. 베어링 교체한 지 한 달.'],
  ['전기포트 1.7L', 8000, 'home', '새것 같아요. 선물 받았는데 이미 있어서 팝니다.'],
  ['입문용 통기타 + 가방', 65000, 'music', '줄 새로 갈았습니다. 튜너, 카포 같이 드려요.'],
  ['삽니다) 아이 블록 장난감', 20000, 'home', '대형 블록 세트 구해요. 상태 괜찮으면 가격 맞춰드립니다.'],
  ['스탠드 조명 (따뜻한 색)', 18000, 'furniture', '밝기 3단계. 이사 정리합니다.'],
  ['겨울 니트 3벌 일괄 M', 30000, 'clothes', '한두 번 입은 니트입니다. 보풀 없어요.'],
  ['소설책 10권 묶음', 12000, 'books', '다 읽은 책들이에요. 장르는 섞여 있습니다.'],
];

const SELLERS = ['망원동불주먹', '연남동고양이', '서교동새벽', '합정러버', '상수역7번출구', '동교동집순이', '홍대앞버스커', '와우산다람쥐', '경의선숲길러', '신촌뚜벅이', '가지무침장인', '극장앞붕어빵'];

/** Neighbourhood name for a world position (game metres from 홍대입구역; z points south). */
export function dongAt(x: number, z: number): string {
  if (x < -1200) return '망원동';
  if (z < 0) return x > 0 ? '동교동' : '연남동';
  if (z > 900) return '상수동';
  if (x < -600) return '합정동';
  return '서교동';
}

const won = (n: number) => (n === 0 ? '나눔' : `${n.toLocaleString('ko-KR')}원`);
const ago = (m: number) => (m < 60 ? `${Math.max(1, Math.round(m))}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`);
const dist = (d: number) => (d < 1000 ? `${Math.round(d / 10) * 10}m` : `${(d / 1000).toFixed(1)}km`);

/** Small line icons per category (thumbnails). */
const CAT_ICON: Record<Cat, string> = {
  digital: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M11 17h2"/>',
  furniture: '<path d="M7 4v9h10V4M6 13h12M7 13v7M17 13v7"/>',
  clothes: '<path d="M9 4l-5 3 2 4 2-1v10h8V10l2 1 2-4-5-3c0 2-1.5 3-3 3S9 6 9 4z"/>',
  books: '<path d="M5 5h6v14H5zM11 5h3l4 14h-3z"/>',
  bike: '<circle cx="6.5" cy="15" r="3.5"/><circle cx="17.5" cy="15" r="3.5"/><path d="M6.5 15L10 8h5l2.5 7M10 8l2.5 7"/>',
  music: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  ticket: '<path d="M4 8h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z"/><path d="M14 8v10" stroke-dasharray="2 2"/>',
  plant: '<path d="M8 15h8l-1 5H9zM12 15V9M12 11c-3 0-4-2-4-4 2 0 4 1 4 4zM12 10c0-3 2-4 4-4 0 2-1 4-4 4z"/>',
  home: '<rect x="4" y="6" width="16" height="12" rx="1.5"/><rect x="6.5" y="8.5" width="8" height="7"/><path d="M17 9v1M17 12v1"/>',
  free: '<path d="M5 10h14v10H5zM4 7h16v3H4zM12 7v13M12 7c-2-3-5-3-5-1s3 1 5 1zM12 7c2-3 5-3 5-1s-3 1-5 1z"/>',
};
const CAT_BG: Record<Cat, string> = {
  digital: '#4a6cf7', furniture: '#b07a46', clothes: '#5a5f6b', books: '#2bb3a8', bike: '#3fae5a',
  music: '#8b5cf6', ticket: '#f59e0b', plant: '#4d9a3f', home: '#7d8590', free: '#f43f5e',
};
const thumb = (c: Cat, big = false) =>
  `<span class="gm-thumb${big ? ' big' : ''}" style="background:${CAT_BG[c]}"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${CAT_ICON[c]}</svg></span>`;
const EGGPLANT = '<svg viewBox="0 0 24 24"><path d="M14.5 6.5c3 1.5 4.5 5 3 8.5-1.6 3.8-6.5 6-9.7 3.6C5 16.5 6 12 8.6 9.6c1.7-1.6 3.4-3.6 5.9-3.1z" fill="#fff"/><path d="M14 7c.3-1.6 1.3-3 3-3.5-.1 1-.6 1.9-1.3 2.5 1 .1 2 .6 2.6 1.4-1.4.4-3 .3-4.3-.4z" fill="#b7f0a8"/></svg>';
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/></svg>';
const CHAT = '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>';

export interface MarketDeps {
  game: Game;
  lanes: Lane[];
  scene: THREE.Scene;
  money: () => number;
  pay: (n: number) => void;
  toast: (t: string, ms?: number) => void;
  setWaypoint: (p: { x: number; z: number } | null) => void;
}

export class GajiMarket implements PhoneApp {
  id = 'gaji';
  name = '가지마켓';
  icon = EGGPLANT;
  color = 'linear-gradient(160deg, #9b5cf0, #5a24a8)';
  private list: Listing[] = [];
  private el: HTMLElement | null = null;
  private view: { k: 'home' } | { k: 'item'; id: number } | { k: 'chat'; id: number } | { k: 'mine' } = { k: 'home' };
  private range = 1500;
  private px = 0;
  private pz = 0;
  /** The meeting in progress: listing and the marker in the world. */
  private deal: Listing | null = null;
  private marker: THREE.Group;
  private bought: Listing[] = [];
  private clock = 0;

  constructor(private d: MarketDeps) {
    this.generate();
    // Meeting marker: a purple light column and a ring on the pavement.
    this.marker = new THREE.Group();
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 2.2, 24, 1, true).translate(0, 1.1, 0),
      new THREE.MeshBasicMaterial({ color: 0x9b4dd6, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }),
    );
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.82, 32).rotateX(-Math.PI / 2).translate(0, 0.04, 0), new THREE.MeshBasicMaterial({ color: 0xc58cff, transparent: true, opacity: 0.85, toneMapped: false }));
    this.marker.add(col, ring);
    this.marker.visible = false;
    d.scene.add(this.marker);
  }

  /** Seeded listings on the pavements beside the roads, all around the map. */
  private generate() {
    let seed = 20261203;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    const lanes = this.d.lanes.filter((l) => !l.busOnly && l.len > 30);
    const used: [number, number][] = [];
    for (let i = 0; i < ITEMS.length && lanes.length; i++) {
      for (let tries = 0; tries < 40; tries++) {
        const L = lanes[Math.floor(rnd() * lanes.length)];
        const k = 2 * Math.floor(rnd() * (L.pts.length / 2 - 1));
        const x0 = L.pts[k], z0 = L.pts[k + 1];
        const hx = L.pts[k + 2] - x0, hz = L.pts[k + 3] - z0;
        const hl = Math.hypot(hx, hz) || 1;
        // Right-hand pavement (traffic drives on the right): offset across the lane.
        const x = x0 - (hz / hl) * 6.5, z = z0 + (hx / hl) * 6.5;
        const r = this.d.game.resolve_circle(x, z, 0.8);
        if (Math.abs(r[0] - x) + Math.abs(r[1] - z) > 1e-3) continue;
        if (used.some(([ux, uz]) => Math.hypot(ux - x, uz - z) < 60)) continue;
        used.push([x, z]);
        const [title, price, cat, desc] = ITEMS[i];
        this.list.push({
          id: i, title, price, cat, desc, x, z,
          seller: SELLERS[Math.floor(rnd() * SELLERS.length)],
          temp: Math.round((36.5 + (rnd() - 0.3) * 12) * 10) / 10,
          ago: rnd() < 0.4 ? rnd() * 50 : rnd() * 4000,
          bumped: rnd() < 0.25,
          likes: Math.floor(rnd() * rnd() * 30),
          chats: Math.floor(rnd() * rnd() * 12),
          wanted: title.startsWith('삽니다'),
        });
        break;
      }
    }
  }

  open(el: HTMLElement) {
    this.el = el;
    this.view = { k: 'home' };
    this.render();
  }

  back() {
    if (this.view.k === 'chat') this.view = { k: 'item', id: this.view.id };
    else if (this.view.k !== 'home') this.view = { k: 'home' };
    else return false;
    this.render();
    return true;
  }

  close() {
    this.el = null;
  }

  /** Each frame: the player's position (distances) and arrival at a meeting. */
  update(dt: number, px: number, pz: number) {
    this.px = px;
    this.pz = pz;
    this.clock += dt;
    for (const l of this.list) l.ago += dt / 60;
    if (!this.deal) return;
    const m = this.marker;
    m.position.set(this.deal.x, 0, this.deal.z);
    m.children[0].scale.setScalar(1 + 0.05 * Math.sin(this.clock * 4));
    if (Math.hypot(px - this.deal.x, pz - this.deal.z) < 1.6) this.complete();
  }

  private complete() {
    const l = this.deal!;
    if (!l.wanted && this.d.money() < l.price) {
      this.d.toast(`잔액이 부족합니다 (${won(l.price)})`, 2500);
      // Step back out of the marker before trying again.
      this.deal = null;
      this.marker.visible = false;
      this.d.setWaypoint(null);
      return;
    }
    if (l.wanted) this.d.pay(-l.price);
    else this.d.pay(l.price);
    l.sold = true;
    if (!l.wanted) this.bought.push(l);
    this.deal = null;
    this.marker.visible = false;
    this.d.setWaypoint(null);
    this.d.toast(l.wanted ? `${l.seller}님께 팔았습니다 · +${won(l.price)}` : `거래 완료! ${l.title} · ${l.seller}님 가지런 지수 +0.1`, 3200);
    l.temp = Math.round((l.temp + 0.1) * 10) / 10;
    if (this.el) this.render();
  }

  private item(id: number) {
    return this.list.find((l) => l.id === id)!;
  }

  // ------------------------------------------------------------------ screens
  private render() {
    const el = this.el;
    if (!el) return;
    const v = this.view;
    if (v.k === 'home') el.innerHTML = this.homeHtml();
    else if (v.k === 'item') el.innerHTML = this.itemHtml(this.item(v.id));
    else if (v.k === 'chat') el.innerHTML = this.chatHtml(this.item(v.id));
    else el.innerHTML = this.mineHtml();
    el.querySelectorAll<HTMLElement>('[data-go]').forEach((b) =>
      b.addEventListener('click', () => {
        const [k, id] = b.dataset.go!.split(':');
        if (k === 'range') this.range = Number(id);
        else if (k === 'like') {
          const l = this.item(Number(id));
          l.liked = !l.liked;
          l.likes += l.liked ? 1 : -1;
        } else if (k === 'meet') return this.meet(this.item(Number(id)));
        else if (k === 'cancel') {
          this.deal = null;
          this.marker.visible = false;
          this.d.setWaypoint(null);
        } else this.view = (id !== undefined ? { k, id: Number(id) } : { k }) as typeof this.view;
        this.render();
      }),
    );
  }

  private tabs(active: string) {
    const t = (k: string, label: string) => `<button class="gm-tab${active === k ? ' on' : ''}" data-go="${k}">${label}</button>`;
    return `<nav class="gm-tabs">${t('home', '홈')}<button class="gm-tab off">동네생활</button>${t('mine', '나의 가지')}</nav>`;
  }

  private homeHtml() {
    const dong = dongAt(this.px, this.pz);
    const near = this.list
      .map((l) => ({ l, d: Math.hypot(l.x - this.px, l.z - this.pz) }))
      .filter(({ l, d }) => d <= this.range && !l.sold)
      .sort((a, b) => a.l.ago - b.l.ago);
    const rows = near
      .map(({ l, d }) => `<button class="gm-row" data-go="item:${l.id}">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${dongAt(l.x, l.z)} · ${dist(d)} · ${l.bumped ? '끌올 ' : ''}${ago(l.ago)}</small><strong>${won(l.price)}</strong><span class="gm-meta">${l.chats ? `<i>${CHAT}${l.chats}</i>` : ''}${l.likes ? `<i>${HEART}${l.likes}</i>` : ''}</span></span></button>`)
      .join('');
    const r = (m: number, label: string) => `<button class="gm-chip${this.range === m ? ' on' : ''}" data-go="range:${m}">${label}</button>`;
    const deal = this.deal ? `<div class="gm-deal">약속 장소로 이동 중 · ${this.deal.title} · ${dist(Math.hypot(this.deal.x - this.px, this.deal.z - this.pz))}<button data-go="cancel">취소</button></div>` : '';
    return `<header class="gm-head"><span class="gm-logo">${EGGPLANT}</span><b>${dong} ▾</b><span class="gm-sub">가까운 지역, 가지마켓</span></header>
      <div class="gm-chips">${r(300, '300m')}${r(800, '800m')}${r(1500, '1.5km')}${r(4000, '전체')}</div>${deal}
      <div class="gm-list">${rows || '<p class="gm-empty">이 범위에는 올라온 물건이 없어요.<br>동네 범위를 넓혀 보세요.</p>'}</div>${this.tabs('home')}`;
  }

  private itemHtml(l: Listing) {
    const d = Math.hypot(l.x - this.px, l.z - this.pz);
    const tw = Math.max(4, Math.min(100, ((l.temp - 20) / 30) * 100));
    const tc = l.temp >= 45 ? '#f97316' : l.temp >= 37 ? '#22a55a' : l.temp >= 33 ? '#14b8a6' : '#3b82f6';
    return `<header class="gm-head gm-back"><button data-go="home">‹</button><b>${l.wanted ? '삽니다' : '판매글'}</b></header>
      <div class="gm-detail">${thumb(l.cat, true)}
        <div class="gm-seller"><span class="gm-avatar">${l.seller[0]}</span><span><b>${l.seller}</b><small>${dongAt(l.x, l.z)} · ${dist(d)}</small></span>
          <span class="gm-temp"><b style="color:${tc}">${l.temp.toFixed(1)}</b><i><em style="width:${tw}%;background:${tc}"></em></i><small>가지런 지수</small></span></div>
        <h3>${l.title}</h3><small class="gm-cat">${ago(l.ago)} · 관심 ${l.likes} · 채팅 ${l.chats}</small>
        <p>${l.desc}</p></div>
      <footer class="gm-foot"><button class="gm-like${l.liked ? ' on' : ''}" data-go="like:${l.id}">${HEART}</button><strong>${won(l.price)}</strong>
        ${l.sold ? '<span class="gm-sold">거래완료</span>' : `<button class="gm-cta" data-go="chat:${l.id}">채팅하기</button>`}</footer>`;
  }

  private chatHtml(l: Listing) {
    const place = `${dongAt(l.x, l.z)} 길가`;
    const me = (t: string) => `<p class="gm-me">${t}</p>`;
    const them = (t: string) => `<p class="gm-them"><span class="gm-avatar sm">${l.seller[0]}</span><span>${t}</span></p>`;
    const msgs = l.wanted
      ? [me('안녕하세요, 혹시 아직 구하시나요? 저한테 하나 있어요.'), them('네! 상태만 괜찮으면 바로 살게요.'), them(`${place}에서 뵐까요? 지도에 찍어 드릴게요.`)]
      : [me('안녕하세요~ 아직 판매하시나요?'), them('네 가능해요!'), me(l.price ? '혹시 네고 가능할까요?' : '나눔 받고 싶어요 ㅎㅎ'), them(l.price ? '죄송해요 이미 싸게 올렸어요 ㅠㅠ' : '네 오세요~'), them(`${place}에서 뵐게요. 지도에 위치 보내드려요.`)];
    const active = this.deal?.id === l.id;
    return `<header class="gm-head gm-back"><button data-go="item:${l.id}">‹</button><b>${l.seller}</b><small class="gm-sub">가지런 ${l.temp.toFixed(1)}</small></header>
      <div class="gm-chatitem">${thumb(l.cat)}<span><b>${l.title}</b><strong>${won(l.price)}</strong></span></div>
      <div class="gm-chat">${msgs.join('')}${active ? '<p class="gm-sys">약속을 잡았어요. 보라색 표시로 가면 거래가 돼요.</p>' : ''}</div>
      <footer class="gm-foot">${l.sold ? '<span class="gm-sold">거래완료</span>' : active ? '<button class="gm-cta ghost" data-go="cancel">약속 취소</button>' : !l.wanted && l.price > this.d.money() ? `<span class="gm-sold wide">잔액이 부족해요 · ${won(l.price - this.d.money())} 더 필요</span>` : `<button class="gm-cta wide" data-go="meet:${l.id}">거래 약속 잡기 · ${dist(Math.hypot(l.x - this.px, l.z - this.pz))}</button>`}</footer>`;
  }

  private mineHtml() {
    const rows = this.bought.map((l) => `<div class="gm-row">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${l.seller} · 거래완료</small><strong>${won(l.price)}</strong></span></div>`).join('');
    const liked = this.list.filter((l) => l.liked && !l.sold).map((l) => `<button class="gm-row" data-go="item:${l.id}">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${dongAt(l.x, l.z)}</small><strong>${won(l.price)}</strong></span></button>`).join('');
    return `<header class="gm-head"><span class="gm-logo">${EGGPLANT}</span><b>나의 가지</b></header>
      <div class="gm-list"><div class="gm-wallet">가지페이 잔액 <b>${won(this.d.money())}</b></div>
      <h4>구매 내역</h4>${rows || '<p class="gm-empty">아직 거래한 물건이 없어요.</p>'}
      <h4>관심 목록</h4>${liked || '<p class="gm-empty">♡를 눌러 관심 물건을 모아 보세요.</p>'}</div>${this.tabs('mine')}`;
  }

  private meet(l: Listing) {
    this.deal = l;
    this.marker.visible = true;
    this.marker.position.set(l.x, 0, l.z);
    this.d.setWaypoint({ x: l.x, z: l.z });
    this.d.toast(`약속 장소가 지도에 표시되었습니다 · ${dist(Math.hypot(l.x - this.px, l.z - this.pz))}`, 2500);
    this.render();
  }

  /** Debug: the listings with their positions. */
  debugList() {
    return this.list.map((l) => ({ id: l.id, title: l.title, x: l.x, z: l.z, sold: !!l.sold }));
  }
}
