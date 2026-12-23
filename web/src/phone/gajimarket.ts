// 가지마켓 — a neighbourhood second-hand market app (a parody of the local used-goods apps).
// The name: 가지 (eggplant, the app's purple mascot) and "가까운 지역" (the nearby area),
// with a nod to 가지다 (to have). Sellers rate each other by 가지런 지수 (how 가지런 = tidy
// and punctual a trader is), shown like a body temperature starting at 36.5.
//
// Listings sit at real spots in the game world (pavements beside the roads), so distances
// are true and a deal is a small trip: chat, set the meeting, walk (or drive) to the purple
// marker, and the money changes hands there.
import { dongAt } from '../sim/dongs';
import * as THREE from 'three';
import type { Game } from '../wasm/kta_wasm';
import type { Lane } from '../render/traffic';
import type { Phone, PhoneApp } from './phone';
import type { Walker } from '../render/humans';
import type { Goods } from '../play/arsenal';
import { level } from '../play/level';

type Cat = 'digital' | 'furniture' | 'clothes' | 'books' | 'bike' | 'music' | 'ticket' | 'plant' | 'home' | 'free' | 'shady';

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
  /** Taken without paying. */
  stolen?: boolean;
  /** Request to buy (삽니다) instead of an offer. */
  wanted?: boolean;
  /** Under-the-counter goods: what it really is, the 가지런 지수 needed to see it, sting odds. */
  shady?: { goods: Goods; need: number; sting: number };
  /** A tip-off: the seller tells where a black market's door is (nth such listing). */
  tip?: number;
}

/**
 * Tip-offs: once the player has done a deal or two, listings that sell nothing but an address
 * start to show up — where the neighbourhood's iron door is. Each needs two more deals done.
 */
const TIPS: [string, number, string][] = [
  ['창고 정리합니다 — 직접 오셔야 보여드림', 20000, '뭘 파는지는 여기 못 적어요. 만나면 어디로 가면 되는지 알려드립니다. 현금만.'],
  ['철문 열쇠 복사해 드려요 (세 번 두드리면 열림)', 30000, '열쇠는 사실 필요 없어요. 문이 어디 있는지가 중요하죠. 아시는 분만.'],
  ['낚시 가방 팝니다 (낚시 안 하시는 분 환영)', 40000, '가방보다 가방 구하는 데가 궁금하신 분. 쪽지 주세요.'],
  ['"그런 거" 구하시는 분만 연락', 50000, '설명 안 합니다. 아시는 분은 아실 거예요. 골목 두 군데 알려드림.'],
  ['동네 맛집 지도 공유 (맛집 아님)', 60000, '지도에 표시해 드립니다. 밥 먹으러 가는 데는 아니에요.'],
  ['이사 가면서 단골집 넘깁니다', 70000, '제가 다니던 데 두 곳. 가서 제 이름은 대지 마세요.'],
];

/**
 * Shady listings, shown only to traders whose own 가지런 지수 is high (a trusted, punctual
 * buyer): coded titles for what is really for sale. Some sellers are undercover police (함정수사).
 */
const SHADY: [string, number, Goods, number, number, string][] = [
  ['어깨 마사지기 (출력 개조함)', 250000, 'stungun', 38, 0.1, '출력 세게 개조했어요 ^^ 어디 쓰실지는 안 물어봅니다. 직거래만, 쪽지 주세요.'],
  ['선불폰 팝니다 (명의 묻지 마세요)', 150000, 'burner', 38, 0.08, '개통돼 있어요. 누구 명의인지는... 묻지 마세요. 한 번 쓰고 버리셔도 됩니다.'],
  ['차량 꾸미기용 번호판 한 쌍', 300000, 'plates', 38, 0.12, '진짜 같아요. 진짜 아님. 볼트 포함. 늦은 시간 거래 원해요.'],
  ['조끼 (생각보다 무거움)', 700000, 'vest', 38, 0.1, '어디서 났는지는 비밀. 총알도 막아준다던데 확인은 안 해봄.'],
  ['정체불명 상자 — 열어보지 마세요', 500000, 'box', 38, 0, '아는 형이 맡긴 건데 연락이 안 돼서 팝니다. 안에 뭐 있는지 저도 몰라요. 흔들지 마세요.'],
  ['호신용 스프레이 권총형 (허가 X)', 600000, 'gasgun', 39, 0.15, '권총처럼 생긴 가스총이에요. 허가증은 없어요. 리필 12발 같이 드림.'],
  ['쇠로 된 장난감 (묵직, ㅅㄹ 5알)', 3000000, 'revolver', 39, 0.25, '진짜 묵직합니다. 설명 생략. 쪽지로만 연락, 늦은 밤 사람 없는 데서.'],
  ['쇠구슬 12알 (장난감용 아님)', 400000, 'ammo', 39, 0.2, '그거에 맞는 사이즈예요. 무슨 말인지 아시죠.'],
];
const SHADY_SELLERS = ['익명의가지', '밤에만거래', '연락은쪽지로', '물건은확실', '묻지마세요'];

const ITEMS: [string, number, Cat, string][] = [
  ['태블릿 9세대 64G 기스 없어요', 280000, 'digital', '작년에 사서 거의 안 썼습니다. 케이스, 충전기 같이 드려요. 직거래만 합니다.'],
  ['무선이어폰 왼쪽만 팝니다', 45000, 'digital', '오른쪽 잃어버리신 분... 왼쪽 상태 좋아요. 충전 케이스는 없습니다.'],
  ['자취방 전자레인지 20L', 30000, 'home', '이사 가서 팝니다. 잘 돌아가요. 무거우니 가까운 분이면 좋겠어요.'],
  ['원목 의자 무료나눔', 0, 'free', '조금 삐걱거리지만 앉는 데 문제없어요. 가져가실 분 먼저 연락 주세요!'],
  ['버스킹용 충전식 앰프', 120000, 'music', '홍대 버스킹 3년 함께한 앰프입니다. 배터리 4시간 갑니다. 마이크 1개 포함.'],
  ['LP 20장 일괄 (시티팝·재즈)', 80000, 'music', '취향 바뀌어서 정리합니다. 낱장 판매는 안 해요. 목록 사진 채팅으로 보내드림.'],
  ['롱패딩 블랙 L 한 번 입음', 60000, 'clothes', '사이즈 미스로 한 번 입었어요. 세탁 완료. 거울 셀카 있음.'],
  ['제 자전거임 (또롱이 아님)', 90000, 'bike', '초록색이라 오해 많이 받는데 개인 자전거 맞습니다. 바구니 포함.'],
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

const SHOUTS = ['도둑이야!! 저 사람 잡아주세요!!', '야!! 돈 내놔!!', '가지런 지수 0도로 만들어 줄 거야!!', '경찰 부를 거예요!!'];
/** Turn angle `a` towards `b` by at most `k` (rad). */
const turn = (a: number, b: number, k: number) => {
  let d = b - a;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  return a + Math.max(-k, Math.min(k, d));
};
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
  shady: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/><path d="M10 15.5c0-1.2 1-1.5 1.6-1.9.5-.3.7-.7.6-1.2" stroke-width="1.2"/>',
};
const CAT_BG: Record<Cat, string> = {
  digital: '#4a6cf7', furniture: '#b07a46', clothes: '#5a5f6b', books: '#2bb3a8', bike: '#3fae5a',
  music: '#8b5cf6', ticket: '#f59e0b', plant: '#4d9a3f', home: '#7d8590', free: '#f43f5e', shady: '#26222c',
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
  /** Raise the wanted level (★) for a crime. */
  report: (stars: number, why: string) => void;
  /** Hand shady goods to the player; returns what they got (toast line). */
  grant: (g: Goods) => string;
  /** A tip-off bought near (x, z): mark `n` black markets on the map; returns their 동 names. */
  reveal: (x: number, z: number, n: number) => string[];
  /** A game event for sound and voice (e.g. 'sting'). */
  event: (k: string) => void;
}

/** The player's own 가지런 지수 needed to see the first and the second tier of shady listings. */
export const SHADY_TIERS = [38, 39];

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
  /** The other party of a deal: a person waiting at the spot, then chasing a thief or walking off. */
  private trader: (Walker & { mode: 'wait' | 'chase' | 'leave'; t: number; l: Listing }) | null = null;
  private offered = false;
  /** The player's own 가지런 지수: up with each honest deal, down hard for a 먹튀. */
  myTemp = 36.5;
  /** Deals done (paid, sold or run off with): tip-offs appear as this grows. */
  trades = 0;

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
    const lanes = this.d.lanes.filter((l) => !l.busOnly && !l.tunnel && l.len > 30);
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
    // Shady listings: in the same streets, hidden until the player is trusted enough.
    for (let i = 0; i < SHADY.length && lanes.length; i++) {
      for (let tries = 0; tries < 60; tries++) {
        const L = lanes[Math.floor(rnd() * lanes.length)];
        const k = 2 * Math.floor(rnd() * (L.pts.length / 2 - 1));
        const x0 = L.pts[k], z0 = L.pts[k + 1];
        const hx = L.pts[k + 2] - x0, hz = L.pts[k + 3] - z0;
        const hl = Math.hypot(hx, hz) || 1;
        const x = x0 - (hz / hl) * 6.5, z = z0 + (hx / hl) * 6.5;
        const r = this.d.game.resolve_circle(x, z, 0.8);
        if (Math.abs(r[0] - x) + Math.abs(r[1] - z) > 1e-3) continue;
        if (used.some(([ux, uz]) => Math.hypot(ux - x, uz - z) < 60)) continue;
        used.push([x, z]);
        const [title, price, goods, need, sting, desc] = SHADY[i];
        this.list.push({
          id: 100 + i, title, price, cat: 'shady', desc, x, z,
          seller: SHADY_SELLERS[Math.floor(rnd() * SHADY_SELLERS.length)],
          temp: Math.round((30 + rnd() * 6) * 10) / 10,
          ago: rnd() * 40, bumped: false, likes: 0, chats: Math.floor(rnd() * 4),
          shady: { goods, need, sting },
        });
        break;
      }
    }
    // Tip-offs (see TIPS).
    for (let i = 0; i < TIPS.length && lanes.length; i++) {
      for (let tries = 0; tries < 60; tries++) {
        const L = lanes[Math.floor(rnd() * lanes.length)];
        const k = 2 * Math.floor(rnd() * (L.pts.length / 2 - 1));
        const x0 = L.pts[k], z0 = L.pts[k + 1];
        const hx = L.pts[k + 2] - x0, hz = L.pts[k + 3] - z0;
        const hl = Math.hypot(hx, hz) || 1;
        const x = x0 - (hz / hl) * 6.5, z = z0 + (hx / hl) * 6.5;
        const r = this.d.game.resolve_circle(x, z, 0.8);
        if (Math.abs(r[0] - x) + Math.abs(r[1] - z) > 1e-3) continue;
        if (used.some(([ux, uz]) => Math.hypot(ux - x, uz - z) < 60)) continue;
        used.push([x, z]);
        const [title, price, desc] = TIPS[i];
        this.list.push({
          id: 200 + i, title, price, cat: 'shady', desc, x, z,
          seller: SHADY_SELLERS[Math.floor(rnd() * SHADY_SELLERS.length)],
          temp: Math.round((31 + rnd() * 5) * 10) / 10,
          ago: rnd() * 30, bumped: false, likes: 0, chats: Math.floor(rnd() * 3), tip: i,
        });
        break;
      }
    }
  }

  /** Listings the player can see (shady ones only above their tier, tip-offs after some deals). */
  private visible(l: Listing) {
    if (l.tip !== undefined) return this.trades >= 1 + l.tip * 2;
    return !l.shady || this.myTemp >= l.shady.need;
  }

  /** What the saved game keeps: deals done, the player's 가지런 지수, listings gone. */
  snapshot() {
    return { trades: this.trades, temp: this.myTemp, sold: this.list.filter((l) => l.sold).map((l) => l.id) };
  }

  restore(m?: { trades: number; temp: number; sold: number[] }) {
    if (!m) return;
    this.trades = m.trades ?? 0;
    this.myTemp = m.temp ?? 36.5;
    for (const l of this.list) if (m.sold?.includes(l.id)) l.sold = true;
  }

  /** One more deal done: a new tip-off may have appeared. */
  private traded() {
    this.trades++;
    if (this.list.some((l) => l.tip !== undefined && !l.sold && this.trades === 1 + l.tip * 2)) {
      setTimeout(() => this.d.toast('가지마켓 알림: 근처에 수상한 판매글이 올라왔습니다 · "직접 오셔야 보여드림"', 4500), 3600);
    }
  }

  /** Change the player's 가지런 지수; tell them when a new tier of offers opens. */
  private rate(delta: number) {
    const before = this.myTemp;
    this.myTemp = Math.round((this.myTemp + delta) * 10) / 10;
    for (const t of SHADY_TIERS) {
      if (before < t && this.myTemp >= t) {
        setTimeout(() => this.d.toast(t === SHADY_TIERS[0] ? '익명 쪽지: "가지런하시네요. 특별한 물건도 보실래요? 목록 새로고침 해보세요."' : '익명 쪽지: "믿을 만한 분이시네요. 진짜 물건 몇 개 올려뒀어요. 조용히."', 5000), 3400);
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
    this.updateTrader(dt, px, pz);
    if (!this.deal) return;
    const m = this.marker;
    m.position.set(this.deal.x, 0, this.deal.z);
    m.children[0].scale.setScalar(1 + 0.05 * Math.sin(this.clock * 4));
    // (the seller waits in the street: not met from the station under it, nor from a deck over it)
    const near = level.street && Math.hypot(px - this.deal.x, pz - this.deal.z) < 2.4;
    if (near && !this.offered) {
      this.offered = true;
      const l = this.deal;
      this.d.toast(l.wanted ? `${l.seller}님: "가져오셨어요?" · E 건네주기` : `${l.seller}님: "${l.title} 여기요~" · E 결제하고 받기 · G 들고 튀기`, 4000);
    } else if (!near) this.offered = false;
  }

  /** The trader: faces the player while waiting, sprints after a thief, then walks off and leaves. */
  private updateTrader(dt: number, px: number, pz: number) {
    const w = this.trader;
    if (!w) return;
    w.t += dt;
    const dx = px - w.x, dz = pz - w.z;
    const d = Math.hypot(dx, dz);
    let vx = 0, vz = 0;
    if (w.mode === 'wait') {
      w.v = 0;
      if (d < 25) w.yaw = turn(w.yaw, Math.atan2(dx, dz), dt * 4);
    } else if (w.mode === 'chase') {
      // Chases the thief at a hard run; gives up after a while or when far behind.
      w.v = 4.6;
      w.yaw = turn(w.yaw, Math.atan2(dx, dz), dt * 6);
      if (d < 1.0) w.v = 0;
      if (w.t > 14 || d > 45) {
        w.mode = 'leave';
        w.t = 0;
        this.d.toast(`${w.l.seller}님: "헉헉... 신고할 거예요!!"`, 2500);
      } else if (Math.floor(w.t / 3.5) !== Math.floor((w.t - dt) / 3.5)) {
        this.d.toast(`${w.l.seller}님: "${SHOUTS[Math.floor(w.t / 3.5) % SHOUTS.length]}"`, 1800);
      }
    } else {
      w.v = 1.3;
      if (d < 4) w.yaw = turn(w.yaw, Math.atan2(-dx, -dz), dt * 3);
      if (w.t > 25 || d > 120) this.trader = null;
    }
    if (!this.trader) return;
    vx = Math.sin(w.yaw) * w.v;
    vz = Math.cos(w.yaw) * w.v;
    const r = this.d.game.resolve_circle(w.x + vx * dt, w.z + vz * dt, 0.3);
    w.x = r[0];
    w.z = r[1];
    w.y = this.d.game.ground_y(w.x, w.z);
  }

  /** People on foot to draw (the trader). */
  walkers(): Walker[] {
    return this.trader ? [this.trader] : [];
  }

  /** E: pay and take the item (or hand it over), G: grab it and run. */
  key(code: string) {
    const l = this.deal;
    if (!l || !this.trader || !level.street || Math.hypot(this.px - this.trader.x, this.pz - this.trader.z) > 3.5) return false;
    if (code === 'KeyE') {
      this.complete();
      return true;
    }
    if (code === 'KeyG' && !l.wanted) {
      // 먹튀: the item is the player's, the seller gives chase and the theft is reported.
      l.sold = true;
      l.stolen = true;
      this.bought.push(l);
      this.deal = null;
      this.marker.visible = false;
      this.d.setWaypoint(null);
      this.trader.mode = 'chase';
      this.trader.t = 0;
      this.rate(-2.5);
      this.traded();
      if (l.tip !== undefined) {
        // Nothing to grab: the address is in the seller's head.
        this.d.toast(`${l.seller}: "뭘 들고 튀어? 난 아무것도 안 갖고 나왔는데?"`, 3000);
        if (this.el) this.render();
        return true;
      }
      if (l.shady) {
        // Nobody calls the police over stolen contraband: the seller just chases harder.
        const got = this.d.grant(l.shady.goods);
        this.d.toast(`들고 튀었습니다! ${got} · ${l.seller}: "야 이 ××야!! 거기 안 서?!"`, 3200);
      } else {
        this.d.toast(`${l.title} 들고 튀었습니다! ${l.seller}님: "야!! 거기 서!!"`, 2600);
        this.d.report(1, '중고거래 절도');
      }
      if (this.el) this.render();
      return true;
    }
    return false;
  }

  private complete() {
    const l = this.deal!;
    if (!l.wanted && this.d.money() < l.price) {
      this.d.toast(`잔액이 부족합니다 (${won(l.price - this.d.money())} 모자람) · G 들고 튀기`, 2800);
      return;
    }
    if (this.trader) {
      this.trader.mode = 'leave';
      this.trader.t = 0;
    }
    if (l.shady && Math.random() < l.shady.sting) {
      // 함정수사: the seller was a police officer.
      l.sold = true;
      this.deal = null;
      this.marker.visible = false;
      this.d.setWaypoint(null);
      this.d.event('sting');
      this.d.toast(`${l.seller}: "경찰입니다. 불법 거래 현행범으로 체포합니다!" · 함정수사였습니다`, 3600);
      this.d.report(3, '불법 거래 함정수사');
      if (this.el) this.render();
      return;
    }
    if (l.tip !== undefined) {
      this.d.pay(l.price);
      l.sold = true;
      this.deal = null;
      this.marker.visible = false;
      this.traded();
      const where = this.d.reveal(l.x, l.z, l.tip === 0 ? 1 : 2);
      this.d.setWaypoint(null);
      this.d.toast(where.length ? `${l.seller}: "${where.join(', ')} 골목 철문. 세 번 두드려요." · 지도에 표시됨` : `${l.seller}: "아는 데는 다 알려드렸어요."`, 4200);
      if (this.el) this.render();
      return;
    }
    this.traded();
    if (l.shady) {
      this.d.pay(l.price);
      l.sold = true;
      this.bought.push(l);
      this.deal = null;
      this.marker.visible = false;
      this.d.setWaypoint(null);
      this.rate(0.2);
      this.d.toast(`${l.seller}: "못 본 걸로 할게요." · ${this.d.grant(l.shady.goods)}`, 3600);
      if (this.el) this.render();
      return;
    }
    this.rate(l.wanted ? 0.3 : 0.4);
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
          if (this.trader) this.trader.mode = 'leave';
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
      .filter(({ l, d }) => d <= this.range && !l.sold && this.visible(l))
      .sort((a, b) => a.l.ago - b.l.ago);
    const rows = near
      .map(({ l, d }) => `<button class="gm-row${l.shady ? ' gm-shady' : ''}" data-go="item:${l.id}">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${dongAt(l.x, l.z)} · ${dist(d)} · ${l.bumped ? '끌올 ' : ''}${ago(l.ago)}</small><strong>${won(l.price)}</strong><span class="gm-meta">${l.chats ? `<i>${CHAT}${l.chats}</i>` : ''}${l.likes ? `<i>${HEART}${l.likes}</i>` : ''}</span></span></button>`)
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
      <footer class="gm-foot">${l.sold ? '<span class="gm-sold">거래완료</span>' : active ? '<button class="gm-cta ghost" data-go="cancel">약속 취소</button>' : `<button class="gm-cta wide" data-go="meet:${l.id}">거래 약속 잡기 · ${dist(Math.hypot(l.x - this.px, l.z - this.pz))}</button>`}</footer>`;
  }

  private mineHtml() {
    const rows = this.bought.map((l) => `<div class="gm-row">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${l.seller} · ${l.stolen ? '먹튀' : '거래완료'}</small><strong>${won(l.price)}</strong></span></div>`).join('');
    const liked = this.list.filter((l) => l.liked && !l.sold).map((l) => `<button class="gm-row" data-go="item:${l.id}">${thumb(l.cat)}<span class="gm-info"><b>${l.title}</b><small>${dongAt(l.x, l.z)}</small><strong>${won(l.price)}</strong></span></button>`).join('');
    return `<header class="gm-head"><span class="gm-logo">${EGGPLANT}</span><b>나의 가지</b></header>
      <div class="gm-list"><div class="gm-wallet">가지페이 잔액 <b>${won(this.d.money())}</b></div>
      <div class="gm-wallet">나의 가지런 지수 <b>${this.myTemp.toFixed(1)}</b><small>${this.myTemp >= SHADY_TIERS[1] ? '아는 사람만 아는 물건까지 보여요' : this.myTemp >= SHADY_TIERS[0] ? '특별한 물건이 보이기 시작했어요' : '약속 잘 지키는 거래를 하면 올라가요'}</small></div>
      <h4>구매 내역</h4>${rows || '<p class="gm-empty">아직 거래한 물건이 없어요.</p>'}
      <h4>관심 목록</h4>${liked || '<p class="gm-empty">♡를 눌러 관심 물건을 모아 보세요.</p>'}</div>${this.tabs('mine')}`;
  }

  private meet(l: Listing) {
    this.deal = l;
    this.offered = false;
    // The other party is already there, waiting by the spot.
    this.trader = { x: l.x + 0.6, y: this.d.game.ground_y(l.x + 0.6, l.z), z: l.z, yaw: 0, v: 0, u: 0, seed: (l.id * 0.6180339) % 1, scale: 1, civ: true, mode: 'wait', t: 0, l };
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
