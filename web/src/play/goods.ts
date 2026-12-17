// What the station shops sell (render/stationshops.ts lays the shops out): per trade and shop
// name, the goods a shop of that kind really keeps, at prices seen in Seoul station arcades and
// convenience stores in 2025-26 (won). Brands are invented or the parodies in docs/brand-bible.md
// (빙글레 바나나맛우유, 팔성사이다, the GG24 / CUZ / SIX-TEN own labels); most goods carry only
// their generic name.
//
// Each good says how it is used (play/use.ts): the motion of the hands (humans/use.mjs clips),
// whether it is opened first, how many bites or sips, whether that can be done walking, the
// object in the hand (render/handheld.ts) and what is left over.

import { CLOTHES, type Slot } from './clothes';

export type Motion = 'eat2' | 'eat1' | 'sip' | 'straw' | 'pick' | 'lick' | 'swig';
export type Model =
  | 'bun' | 'toast' | 'waffle' | 'hotteok' | 'gimbap' | 'samgak' | 'skewer' | 'twist'
  | 'cupcoffee' | 'icecup' | 'milkjar' | 'tteok' | 'fruitcup' | 'cone' | 'can' | 'bottle' | 'drink' | 'pills'
  | 'bar' | 'lunchbox' | 'bouquet' | 'rose' | 'umbrella' | 'ticket' | 'tube' | 'pack' | 'clothes' | 'cap' | 'box'
  | 'pants' | 'shoes' | 'coat';
export type Trash = 'wrap' | 'cup' | 'can' | 'stick' | 'bottle' | 'box' | null;
export type Pace = 'free' | 'slow' | 'stop';

export interface Good {
  id: string;
  name: string;
  price: number;
  /** Shown in the shop and the bag. */
  note: string;
  kind: 'food' | 'drink' | 'med' | 'wear' | 'hold' | 'misc' | 'lotto';
  model: Model;
  /** Main colour of the object / packaging (CSS). */
  col: string;
  /** Second colour (label, filling, print). */
  col2?: string;
  /** Short label printed on the packaging. */
  label?: string;
  heal?: number;
  motion?: Motion;
  /** Opened first (a can's tab, a wrapper torn). */
  open?: boolean;
  /** Bites / sips (cycles of the motion). */
  bites?: number;
  pace?: Pace;
  trash?: Trash;
  /** Clothing: the piece in play/clothes.ts (its slot, shape, cloth). */
  cloth?: string;
}

const G = (g: Good) => g;
const MODEL: Record<Slot, Model> = { top: 'clothes', outer: 'coat', bottom: 'pants', shoes: 'shoes', hat: 'cap' };

export const GOODS: Record<string, Good> = Object.fromEntries(
  [
    // ---- 분식 (gimbap, tteokbokki, fish cake)
    G({ id: 'gimbap', name: '김밥 한 줄', price: 3500, note: '은박지에 싼 야채김밥 · 걸으면서 먹기', kind: 'food', model: 'gimbap', col: '#c9ccd0', col2: '#1d2a1c', heal: 25, motion: 'eat1', bites: 4, pace: 'free', trash: 'wrap' }),
    G({ id: 'kkoma', name: '꼬마김밥', price: 3000, note: '한입 크기 여섯 개 · 걸으면서 먹기', kind: 'food', model: 'gimbap', col: '#c9ccd0', col2: '#1d2a1c', heal: 18, motion: 'eat1', bites: 3, pace: 'free', trash: 'wrap' }),
    G({ id: 'tteok', name: '컵떡볶이', price: 3000, note: '종이컵에 꼬치 · 서서 먹어야 함', kind: 'food', model: 'tteok', col: '#f2ede2', col2: '#c3341f', heal: 22, motion: 'pick', bites: 5, pace: 'stop', trash: 'cup' }),
    G({ id: 'eomuk', name: '어묵 꼬치', price: 1000, note: '국물 한 컵 덤 · 걸으면서 먹기', kind: 'food', model: 'skewer', col: '#d9b27a', col2: '#9a7442', heal: 10, motion: 'eat1', bites: 3, pace: 'free', trash: 'stick' }),
    G({ id: 'hotteok', name: '씨앗호떡', price: 2000, note: '종이컵에 끼운 뜨거운 호떡 · 천천히 걸으며', kind: 'food', model: 'hotteok', col: '#b9792f', col2: '#f4f0e6', heal: 16, motion: 'eat2', bites: 3, pace: 'slow', trash: 'cup' }),
    // ---- bakery / toast / waffle / walnut cakes
    G({ id: 'creambread', name: '크림빵', price: 2500, note: '비닐 포장 · 두 손으로', kind: 'food', model: 'bun', col: '#d79a4c', col2: '#f6f1e4', label: '크림빵', heal: 18, motion: 'eat2', open: true, bites: 3, pace: 'slow', trash: 'wrap' }),
    G({ id: 'soboro', name: '소보로빵', price: 2200, note: '비닐 포장 · 두 손으로', kind: 'food', model: 'bun', col: '#c98a3a', col2: '#efe4c8', label: '소보로', heal: 18, motion: 'eat2', open: true, bites: 3, pace: 'slow', trash: 'wrap' }),
    G({ id: 'redbean', name: '단팥빵', price: 2200, note: '비닐 포장 · 두 손으로', kind: 'food', model: 'bun', col: '#9a5a26', col2: '#efe4c8', label: '단팥빵', heal: 18, motion: 'eat2', open: true, bites: 3, pace: 'slow', trash: 'wrap' }),
    G({ id: 'castella', name: '카스텔라', price: 1000, note: '천 원 균일 · 두 손으로', kind: 'food', model: 'bun', col: '#e3b45a', col2: '#6b3f1e', label: '카스텔라', heal: 12, motion: 'eat2', open: true, bites: 2, pace: 'slow', trash: 'wrap' }),
    G({ id: 'twist', name: '꽈배기', price: 1000, note: '설탕 묻은 꽈배기 · 걸으면서', kind: 'food', model: 'twist', col: '#d0954a', col2: '#f7f4ec', heal: 10, motion: 'eat1', bites: 3, pace: 'free', trash: 'wrap' }),
    G({ id: 'toast', name: '계란토스트', price: 2500, note: '종이에 싼 토스트 · 천천히 걸으며', kind: 'food', model: 'toast', col: '#efe6d0', col2: '#e7b33c', heal: 24, motion: 'eat2', bites: 4, pace: 'slow', trash: 'wrap' }),
    G({ id: 'waffle', name: '생크림 와플', price: 3000, note: '종이 봉투에 반 접은 와플', kind: 'food', model: 'waffle', col: '#d9a253', col2: '#f6f1e6', heal: 18, motion: 'eat2', bites: 3, pace: 'slow', trash: 'wrap' }),
    G({ id: 'hodu', name: '호두과자 한 봉지', price: 3000, note: '갓 구운 열 알 · 하나씩 집어 먹기', kind: 'food', model: 'pack', col: '#efe4cc', col2: '#8a5a2a', label: '호두과자', heal: 16, motion: 'eat1', bites: 4, pace: 'free', trash: 'wrap' }),
    G({ id: 'manju', name: '만주 한 봉지', price: 3000, note: '팥 앙금 만주 · 하나씩 집어 먹기', kind: 'food', model: 'pack', col: '#f1e8d6', col2: '#a8662a', label: '만주', heal: 16, motion: 'eat1', bites: 4, pace: 'free', trash: 'wrap' }),
    G({ id: 'croissant', name: '크루아상', price: 3800, note: '종이 봉투 · 두 손으로', kind: 'food', model: 'bun', col: '#c98a3c', col2: '#f2e9d6', label: 'BREAD', heal: 18, motion: 'eat2', bites: 3, pace: 'slow', trash: 'wrap' }),
    // ---- coffee, juice, ice cream
    G({ id: 'americano', name: '아메리카노', price: 2500, note: '뜨거운 테이크아웃 컵 · 걸으면서 마시기', kind: 'drink', model: 'cupcoffee', col: '#f3f0e8', col2: '#7a4a2a', heal: 8, motion: 'sip', bites: 4, pace: 'free', trash: 'cup' }),
    G({ id: 'latte', name: '카페라테', price: 3500, note: '뜨거운 테이크아웃 컵', kind: 'drink', model: 'cupcoffee', col: '#f3f0e8', col2: '#b58a5a', heal: 10, motion: 'sip', bites: 4, pace: 'free', trash: 'cup' }),
    G({ id: 'icedcoffee', name: '아이스 아메리카노', price: 3000, note: '얼음 컵에 빨대', kind: 'drink', model: 'icecup', col: '#3a2416', col2: '#e8eef0', heal: 8, motion: 'straw', bites: 3, pace: 'free', trash: 'cup' }),
    G({ id: 'ssanghwa', name: '쌍화차', price: 3000, note: '종이컵 · 노른자 동동', kind: 'drink', model: 'cupcoffee', col: '#f1ece0', col2: '#5a2f1c', heal: 14, motion: 'sip', bites: 3, pace: 'free', trash: 'cup' }),
    G({ id: 'juice', name: '생과일주스', price: 3500, note: '컵에 빨대 · 걸으면서', kind: 'drink', model: 'icecup', col: '#e8862a', col2: '#e8eef0', heal: 10, motion: 'straw', bites: 3, pace: 'free', trash: 'cup' }),
    G({ id: 'softcone', name: '소프트아이스크림', price: 2000, note: '콘 · 핥아 먹기', kind: 'food', model: 'cone', col: '#f6f1e2', col2: '#c48a48', heal: 10, motion: 'lick', bites: 4, pace: 'free', trash: 'wrap' }),
    // ---- fruit
    G({ id: 'fruitcup', name: '컵과일', price: 4000, note: '파인애플·멜론 · 포크로 · 서서 먹기', kind: 'food', model: 'fruitcup', col: '#f2c84a', col2: '#9fc96a', heal: 16, motion: 'pick', bites: 4, pace: 'stop', trash: 'cup' }),
    // ---- convenience store
    G({ id: 'samgak', name: '삼각김밥 참치마요', price: 1500, note: '필름 벗기고 · 걸으면서', kind: 'food', model: 'samgak', col: '#f2f2ee', col2: '#1d2a1c', label: '참치마요', heal: 15, motion: 'eat1', open: true, bites: 3, pace: 'free', trash: 'wrap' }),
    G({ id: 'bananamilk', name: '빙글레 바나나맛우유', price: 1700, note: '단지 모양 우유 · 빨대로', kind: 'drink', model: 'milkjar', col: '#f4d35a', col2: '#2f6a3a', label: '바나나맛우유', heal: 8, motion: 'straw', bites: 3, pace: 'free', trash: 'bottle' }),
    G({ id: 'cancoffee', name: '캔커피', price: 1400, note: '따서 마시기', kind: 'drink', model: 'can', col: '#3b2a20', col2: '#d9b07a', label: 'COFFEE', heal: 6, motion: 'swig', open: true, bites: 3, pace: 'free', trash: 'can' }),
    G({ id: 'cider', name: '팔성사이다 캔', price: 1500, note: '따서 마시기', kind: 'drink', model: 'can', col: '#2f8a4a', col2: '#f3f6f2', label: '팔성사이다', heal: 6, motion: 'swig', open: true, bites: 3, pace: 'free', trash: 'can' }),
    G({ id: 'ion', name: '이온음료 캔', price: 1500, note: '따서 마시기', kind: 'drink', model: 'can', col: '#e9f0f6', col2: '#2c5aa0', label: '이온음료', heal: 7, motion: 'swig', open: true, bites: 3, pace: 'free', trash: 'can' }),
    G({ id: 'water', name: '생수 500ml', price: 1000, note: '뚜껑 열고 마시기', kind: 'drink', model: 'bottle', col: '#dcecf4', col2: '#3a8ac0', label: '생수', heal: 5, motion: 'swig', bites: 3, pace: 'free', trash: 'bottle' }),
    G({ id: 'cupcoffee', name: '컵커피 카페라테', price: 2200, note: '컵에 빨대 꽂아서', kind: 'drink', model: 'icecup', col: '#c7a37a', col2: '#f2ede4', heal: 8, motion: 'straw', bites: 3, pace: 'free', trash: 'cup' }),
    G({ id: 'icecone', name: '아이스크림 콘', price: 2000, note: '포장 벗기고 핥아 먹기', kind: 'food', model: 'cone', col: '#f2e6d6', col2: '#7a4a2a', heal: 8, motion: 'lick', open: true, bites: 4, pace: 'free', trash: 'wrap' }),
    G({ id: 'chocobar', name: '땅콩 초코바', price: 1200, note: '포장 뜯고 · 걸으면서', kind: 'food', model: 'bar', col: '#6a2f22', col2: '#e9c46a', label: 'CHOCO', heal: 9, motion: 'eat1', open: true, bites: 3, pace: 'free', trash: 'wrap' }),
    G({ id: 'cvsumbrella', name: '비닐우산', price: 6000, note: '손에 들기 · 비 오는 날', kind: 'hold', model: 'umbrella', col: '#e6eef0', col2: '#c9d6da' }),
    // ---- meal kits (unstaffed: the kiosk)
    G({ id: 'salad', name: '샐러드 컵', price: 5900, note: '포크로 · 서서 먹기', kind: 'food', model: 'fruitcup', col: '#7fb05a', col2: '#e2d6b0', heal: 20, motion: 'pick', bites: 4, pace: 'stop', trash: 'cup' }),
    G({ id: 'dosirak', name: '제육 도시락', price: 6500, note: '데우지 않아도 됨 · 서서 먹기', kind: 'food', model: 'lunchbox', col: '#1f1f22', col2: '#b8432a', heal: 35, motion: 'pick', bites: 6, pace: 'stop', trash: 'box' }),
    G({ id: 'mealkit', name: '부대찌개 밀키트', price: 8900, note: '집에서 끓여야 함 · 들고 다니기만', kind: 'misc', model: 'box', col: '#e9dfc8', col2: '#c0392b', label: '밀키트' }),
    // ---- pharmacy
    G({ id: 'tonic', name: '피로회복 드링크', price: 1000, note: '갈색 병 · 단숨에', kind: 'med', model: 'drink', col: '#5a3214', col2: '#f2d24a', heal: 15, motion: 'swig', open: true, bites: 1, pace: 'free', trash: 'bottle' }),
    G({ id: 'digest', name: '소화제 드링크', price: 1000, note: '갈색 병 · 단숨에', kind: 'med', model: 'drink', col: '#4a2a12', col2: '#7ac0e0', heal: 10, motion: 'swig', open: true, bites: 1, pace: 'free', trash: 'bottle' }),
    G({ id: 'painkiller', name: '진통제', price: 3500, note: '두 알 · 물 없이 삼키기', kind: 'med', model: 'pills', col: '#f2f2f0', col2: '#2f7fb5', label: '진통제', heal: 40, motion: 'eat1', bites: 1, pace: 'free', trash: 'wrap' }),
    G({ id: 'bandage', name: '밴드 한 통', price: 2000, note: '상처에 붙이기', kind: 'med', model: 'box', col: '#e9d2b8', col2: '#c0392b', label: '밴드', heal: 12, motion: 'eat1', bites: 0, open: true, pace: 'free', trash: 'box' }),
    // ---- clothes: from the clothes table (below)
    G({ id: 'socks', name: '양말 세 켤레', price: 5000, note: '신어도 겉으로는 안 보임', kind: 'misc', model: 'pack', col: '#3a3d44', col2: '#e8e4da', label: '양말' }),
    // ---- beauty, flowers, odds and ends
    G({ id: 'handcream', name: '핸드크림', price: 6000, note: '손에 바르기', kind: 'misc', model: 'tube', col: '#f3dfe2', col2: '#7a2a44', label: '핸드크림' }),
    G({ id: 'lipbalm', name: '립밤', price: 4000, note: '입술에 바르기', kind: 'misc', model: 'tube', col: '#e8b8a6', col2: '#7a2a44', label: '립밤' }),
    G({ id: 'maskpack', name: '마스크팩', price: 1000, note: '집에 가서 쓰기', kind: 'misc', model: 'ticket', col: '#c7d9d2', col2: '#2f5a4a', label: '마스크팩' }),
    G({ id: 'bouquet', name: '꽃다발', price: 15000, note: '손에 들기 · 선물용', kind: 'hold', model: 'bouquet', col: '#d9435a', col2: '#f2e9df' }),
    G({ id: 'rose', name: '장미 한 송이', price: 3000, note: '손에 들기', kind: 'hold', model: 'rose', col: '#b8233a', col2: '#3f7a3a' }),
    G({ id: 'umbrella', name: '장우산', price: 9000, note: '손에 들기', kind: 'hold', model: 'umbrella', col: '#23324a', col2: '#1a2433' }),
    G({ id: 'lotto', name: '즉석복권', price: 1000, note: '긁어서 확인 · 당첨금은 바로 지급', kind: 'lotto', model: 'ticket', col: '#f2d24a', col2: '#c0392b', label: '즉석복권' }),
    G({ id: 'hotpack', name: '핫팩', price: 1000, note: '흔들어서 손 녹이기', kind: 'med', model: 'pack', col: '#e9e4da', col2: '#d0582a', label: '핫팩', heal: 4 }),
    G({ id: 'cable', name: '충전 케이블', price: 5000, note: 'C타입 1m', kind: 'misc', model: 'box', col: '#f2f2f0', col2: '#2a2d33', label: 'USB-C' }),
    G({ id: 'battery', name: '건전지 AA 4개', price: 3000, note: '그냥 가지고 다니기', kind: 'misc', model: 'box', col: '#2a2d33', col2: '#e0a12a', label: 'AA' }),
    G({ id: 'pen', name: '볼펜', price: 1000, note: '검정 0.5', kind: 'misc', model: 'tube', col: '#f2f2f0', col2: '#1d1d1f', label: '볼펜' }),
    // ---- street shops (play/walkin.ts): eaten or used there and then, never in the bag
    // (prices from menu boards of 2025-26 in Mapo; the services are a price, a line and a rest)
    G({ id: 's_tteok', name: '떡볶이 1인분', price: 4500, note: '자리에서 먹고 가기', kind: 'food', model: 'tteok', col: '#f2ede2', col2: '#c3341f', heal: 30 }),
    G({ id: 's_sundae', name: '순대 1인분', price: 4500, note: '소금·막장 찍어서', kind: 'food', model: 'tteok', col: '#3a2a2a', col2: '#efe4d8', heal: 30 }),
    G({ id: 's_twigim', name: '모둠튀김', price: 5000, note: '떡볶이 국물에 찍어서', kind: 'food', model: 'tteok', col: '#d9a35a', col2: '#c3341f', heal: 28 }),
    G({ id: 's_ramen', name: '라면', price: 4500, note: '분식집 냄비 라면', kind: 'food', model: 'lunchbox', col: '#d9a040', col2: '#b8432a', heal: 32 }),
    G({ id: 's_kimchijjigae', name: '김치찌개 백반', price: 9000, note: '공기밥·반찬 포함', kind: 'food', model: 'lunchbox', col: '#b8432a', col2: '#f2ede2', heal: 55 }),
    G({ id: 's_jeyuk', name: '제육볶음', price: 10000, note: '공기밥 포함', kind: 'food', model: 'lunchbox', col: '#a8401f', col2: '#f2ede2', heal: 58 }),
    G({ id: 's_gukbap', name: '돼지국밥', price: 9500, note: '부추·새우젓', kind: 'food', model: 'lunchbox', col: '#e9e2d0', col2: '#5a8a3a', heal: 60 }),
    G({ id: 's_bibim', name: '비빔밥', price: 9500, note: '고추장 따로', kind: 'food', model: 'lunchbox', col: '#c98a3a', col2: '#4a7a3a', heal: 52 }),
    G({ id: 's_samgyeop', name: '삼겹살 2인분', price: 32000, note: '숯불에 구워서 · 쌈 채소', kind: 'food', model: 'lunchbox', col: '#e8b8a6', col2: '#4a7a3a', heal: 80 }),
    G({ id: 's_moksal', name: '목살 1인분', price: 16000, note: '숯불에 구워서', kind: 'food', model: 'lunchbox', col: '#d89a86', col2: '#4a7a3a', heal: 45 }),
    G({ id: 's_naengmyeon', name: '후식 냉면', price: 6000, note: '고기 먹은 뒤에', kind: 'food', model: 'lunchbox', col: '#5a3a2a', col2: '#e9e2d0', heal: 20 }),
    G({ id: 's_soju', name: '소주 한 병', price: 5000, note: '초록 병 · 취기는 없음', kind: 'drink', model: 'bottle', col: '#3f8a52', col2: '#e9f0e6', heal: 4 }),
    G({ id: 's_beer', name: '생맥주 500cc', price: 4500, note: '시원하게 한 잔', kind: 'drink', model: 'bottle', col: '#e0a83a', col2: '#f6f2e6', heal: 6 }),
    G({ id: 's_chicken', name: '후라이드치킨', price: 18000, note: '한 마리 · 무 포함', kind: 'food', model: 'lunchbox', col: '#c98a3a', col2: '#f2ede2', heal: 70 }),
    G({ id: 's_nogari', name: '노가리', price: 8000, note: '고추장 마요', kind: 'food', model: 'lunchbox', col: '#d9c39a', col2: '#b8432a', heal: 18 }),
    G({ id: 's_americano', name: '아메리카노 (매장)', price: 3500, note: '머그잔 · 앉아서', kind: 'drink', model: 'cupcoffee', col: '#f3f0e8', col2: '#7a4a2a', heal: 10 }),
    G({ id: 's_latte', name: '카페라테 (매장)', price: 4500, note: '머그잔 · 앉아서', kind: 'drink', model: 'cupcoffee', col: '#f3f0e8', col2: '#b58a5a', heal: 12 }),
    G({ id: 's_cake', name: '치즈케이크', price: 6500, note: '포크로', kind: 'food', model: 'bun', col: '#f2e2b0', col2: '#c9a36a', heal: 18 }),
    G({ id: 's_cut', name: '커트', price: 15000, note: '샴푸·드라이 포함', kind: 'misc', model: 'box', col: '#2a2a2a', col2: '#e9e2d0' }),
    G({ id: 's_perm', name: '펌', price: 60000, note: '두 시간쯤', kind: 'misc', model: 'box', col: '#2a2a2a', col2: '#e9e2d0' }),
    G({ id: 's_scalp', name: '두피 스케일링', price: 25000, note: '머리가 시원해짐', kind: 'misc', model: 'box', col: '#2a2a2a', col2: '#e9e2d0', heal: 10 }),
    G({ id: 's_pc1', name: 'PC 1시간', price: 1500, note: '아무 자리나 · 회원 아니어도 됨', kind: 'misc', model: 'ticket', col: '#14161c', col2: '#7fc4e8' }),
    G({ id: 's_pcramen', name: 'PC방 라면', price: 4000, note: '자리로 가져다줌', kind: 'food', model: 'lunchbox', col: '#d9a040', col2: '#b8432a', heal: 30 }),
    G({ id: 's_room1', name: '노래방 1시간', price: 20000, note: '빈 방 아무 데나', kind: 'misc', model: 'ticket', col: '#24182e', col2: '#e0c77a' }),
    G({ id: 's_coin', name: '코인 노래 4곡', price: 2000, note: '한 곡 500원', kind: 'misc', model: 'ticket', col: '#24182e', col2: '#e0c77a' }),
    G({ id: 's_consult', name: '매물 상담', price: 0, note: '원룸·투룸·상가 · 계약은 안 함', kind: 'misc', model: 'ticket', col: '#fbfaf5', col2: '#2a4a7a' }),
    // ---- the outdoor shop: a canopy for jumping off roofs (play/chute.ts), carried in the bag
    G({ id: 'parachute', name: '하늘결 BASE 낙하산', price: 180000, note: '공중에서 Space 또는 E로 펼침 · 한 번 쓰면 끝', kind: 'misc', model: 'pack', col: '#33493a', col2: '#c85a2c', label: '하늘결' }),
    // Clothes: every piece the shops sell, from play/clothes.ts (the one table).
    ...Object.values(CLOTHES)
      .filter((c) => !c.base && !c.crowdOnly)
      .map((c) => G({ id: c.id, name: c.name, price: c.price, note: c.note, kind: 'wear', model: MODEL[c.slot], col: c.col, col2: c.col2, cloth: c.id })),
  ].map((g) => [g.id, g]),
);

const has = (name: string, re: RegExp) => re.test(name);

/** What a shop keeps: from its trade and name (stationshops.ts NAMES). */
export function goodsFor(trade: string, name: string): string[] {
  switch (trade) {
    case 'cvs':
      return ['samgak', 'bananamilk', 'cupcoffee', 'cancoffee', 'cider', 'ion', 'water', 'icecone', 'chocobar', 'cvsumbrella', 'lotto'];
    case 'vending':
      return ['cancoffee', 'cider', 'ion', 'water'];
    case 'mealkit':
      return ['salad', 'dosirak', 'mealkit', 'water'];
    case 'pharmacy':
      return ['tonic', 'digest', 'painkiller', 'bandage', 'hotpack'];
    case 'beauty':
      return ['handcream', 'lipbalm', 'maskpack'];
    case 'flower':
      return ['bouquet', 'rose'];
    case 'fashion':
      if (has(name, /양말/)) return ['socks', 'slides', 'tee_white', 'pj_top', 'pj_pants'];
      if (has(name, /모자|스카프/)) return ['cap', 'cap_beige', 'beanie'];
      if (has(name, /구두|가방|벨트|신발|슈즈/)) return ['sneakers', 'slides', 'socks', 'cap'];
      if (has(name, /니트|루즈/)) return ['knit', 'mtm', 'shirt', 'tee_navy', 'beanie'];
      if (has(name, /출근|오피스/)) return ['oxford', 'shirt', 'slacks', 'chino', 'coat', 'vest'];
      if (has(name, /이모네/)) return ['vest', 'pj_top', 'pj_pants', 'track', 'slides', 'tee_white', 'socks'];
      if (has(name, /수입|구제/)) return ['hoodie', 'knit', 'shirt', 'jeans', 'shortpad', 'cap'];
      return ['tee_white', 'tee_navy', 'hoodie', 'mtm', 'jeans', 'shorts', 'track', 'longpad', 'sneakers'];
    case 'misc':
      if (has(name, /복권/)) return ['lotto'];
      if (has(name, /우산/)) return ['umbrella', 'cvsumbrella', 'hotpack'];
      if (has(name, /폰|이어폰|휴대폰/)) return ['cable', 'battery'];
      if (has(name, /문구/)) return ['pen', 'battery'];
      if (has(name, /건강|효자/)) return ['hotpack', 'socks'];
      return ['battery', 'hotpack', 'cvsumbrella', 'pen'];
    case 'food': {
      if (has(name, /천원/)) return ['castella', 'creambread', 'twist'];
      if (has(name, /과일/)) return ['fruitcup', 'juice'];
      if (has(name, /호떡|어묵/)) return ['hotteok', 'eomuk'];
      if (has(name, /김밥|분식/)) return has(name, /꼬마/) ? ['kkoma', 'tteok', 'eomuk'] : ['gimbap', 'tteok', 'eomuk'];
      if (has(name, /다방/)) return ['ssanghwa', 'americano', 'toast'];
      if (has(name, /토스트/)) return ['toast', 'juice', 'americano'];
      if (has(name, /커피/)) return ['americano', 'latte', 'icedcoffee', 'creambread'];
      if (has(name, /와플/)) return ['waffle', 'softcone', 'americano'];
      if (has(name, /호두/)) return ['hodu', 'americano'];
      if (has(name, /만주/)) return ['manju'];
      if (has(name, /브레드/)) return ['croissant', 'americano', 'latte'];
      return ['creambread', 'soboro', 'redbean', 'bananamilk'];
    }
  }
  return [];
}

/** Opening hours category of a station shop (sim/hours.ts). */
export function hoursCat(trade: string, name: string): string {
  if (trade === 'cvs') return 'convenience';
  if (trade === 'pharmacy') return 'pharmacy';
  if (trade === 'fashion') return 'clothes';
  if (trade === 'beauty') return 'cosmetics';
  if (trade === 'food') return /커피|다방|브레드/.test(name) ? 'cafe' : /빵|제과|와플|만주|호두/.test(name) ? 'bakery' : 'snack';
  return 'retail';
}

export const won = (n: number) => `₩${n.toLocaleString('ko-KR')}`;

/** The name with its object particle (을 after a final consonant, 를 after a vowel). */
export function eul(name: string): string {
  const c = name.charCodeAt(name.length - 1);
  if (c >= 0xac00 && c <= 0xd7a3) return name + ((c - 0xac00) % 28 ? '을' : '를');
  // Latin letters and digits, as read out in Korean.
  return name + (/[lmnLMN0136780]$/.test(name) ? '을' : '를');
}
