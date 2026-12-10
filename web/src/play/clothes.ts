// The one table of clothes (2026-12-10): what each piece of clothing is (slot, shape, cloth,
// colours, price, name), read by the shops (play/goods.ts makes their goods from it), the bag and
// its wardrobe (play/bag.ts, hud/goodsPanel.ts), the protagonist's look (render/outfit.ts) and the
// crowd's (render/garment/crowd.ts). Pure data: the geometry and the cloth textures are built
// from these numbers the first time something is worn (render/garment/*), never at the start.
//
// Shapes are measured on the body, so the same piece fits any of the people models:
//   torso   0 at the hip joints, 1 at the neck joint (a tee's hem is a little under 0)
//   arm     0 at the shoulder joint, 0.5 about the elbow, 1 at the wrist
//   leg     0 at the hip joint, 0.5 about the knee, 1 at the ankle (beyond: the foot)
// `thick` is how far the cloth stands off the body (m), `loose` the extra room, smoothed out so
// folds of the body (chest, shoulder blades) do not show through a padded coat.
//
// The protagonist starts in the model's own clothes (white sleeveless top, its trousers and
// shoes): the `base` entries. They draw nothing (the model as it is), are never sold and can
// always be put back on. Brands are invented (docs/brand-bible.md: 뭐신사 스탠다드).

export type Slot = 'top' | 'outer' | 'bottom' | 'shoes' | 'hat';
/** Inner to outer: a later slot covers an earlier one where both lie (the coat over the top). */
export const SLOTS: readonly Slot[] = ['shoes', 'bottom', 'top', 'outer', 'hat'];
export const SLOT_NAME: Record<Slot, string> = { top: '상의', outer: '겉옷', bottom: '하의', shoes: '신발', hat: '모자' };
/** Wardrobe order on screen. */
export const SLOT_ORDER: readonly Slot[] = ['hat', 'outer', 'top', 'bottom', 'shoes'];

export type Fabric =
  | 'jersey' | 'knit' | 'check' | 'oxford' | 'fleece' | 'quilt' | 'down' | 'denim' | 'twill' | 'nylon'
  | 'flannel' | 'wool' | 'sweat' | 'canvas' | 'leather' | 'cap' | 'beanie' | 'rubber';

export interface Shape {
  /** Torso hem (torso scale); undefined: no torso part. */
  hem?: number;
  /** Sleeve end (arm scale); 0 sleeveless. */
  sleeve?: number;
  neck?: 'crew' | 'v' | 'collar' | 'stand' | 'hood';
  /** Trousers: waist (torso scale) and the legs' end (leg scale). */
  waist?: number;
  leg?: number;
  /** A long coat's skirt below the hips: its hem on the leg scale. */
  skirt?: number;
  /** Shoes: a shell over the foot from this point on the leg scale; slides: sole and strap. */
  shoe?: 'sneaker' | 'slide';
  /** Socks up to this point on the leg scale (with slides). */
  socks?: number;
  hat?: 'cap' | 'beanie';
  /** Only the front of the torso (an apron's bib and skirt). */
  front?: boolean;
  thick: number;
  loose: number;
  /** Details: a hood lying on the back, a zip or buttons down the front, ribbed cuffs and hem, a pouch pocket. */
  hood?: boolean;
  zip?: boolean;
  buttons?: boolean;
  rib?: boolean;
  pocket?: boolean;
}

/** Shapes the crowd's wardrobe meshes are built in (one mesh per body, render/garment/crowd.ts). */
export type CrowdShape = 'pants' | 'top' | 'jacket' | 'longpad' | 'coat' | 'apron' | 'cap' | 'beanie';
export const CROWD_SHAPES: readonly CrowdShape[] = ['pants', 'top', 'jacket', 'longpad', 'coat', 'apron', 'cap', 'beanie'];

export interface Cloth {
  id: string;
  slot: Slot;
  name: string;
  note: string;
  price: number;
  /** The model's own clothes: drawn as the model is, never sold, always kept. */
  base?: boolean;
  /** Only seen on others (the shops do not sell it). */
  crowdOnly?: boolean;
  col: string;
  col2?: string;
  fabric: Fabric;
  shape: Shape;
  /** Small print on the chest / label (invented brand or plain words). */
  print?: string;
  /** Crowd: the wardrobe shape it is drawn in, and who wears it (render/garment/crowd.ts). */
  crowd?: CrowdShape;
  tags?: string[];
}

const C = (c: Cloth) => c;

export const CLOTHES: Record<string, Cloth> = Object.fromEntries(
  [
    // ---- the protagonist's own (the model as it is)
    C({ id: 'base_top', slot: 'top', name: '흰 민소매', note: '처음부터 입은 옷 · 팔지 않음', price: 0, base: true, col: '#eeece6', fabric: 'jersey', shape: { thick: 0, loose: 0 } }),
    C({ id: 'base_bottom', slot: 'bottom', name: '연청 바지', note: '처음부터 입은 옷 · 팔지 않음', price: 0, base: true, col: '#9fb2b8', fabric: 'denim', shape: { thick: 0, loose: 0 } }),
    C({ id: 'base_shoes', slot: 'shoes', name: '베이지 운동화', note: '처음부터 신은 신발 · 팔지 않음', price: 0, base: true, col: '#b4a888', fabric: 'leather', shape: { thick: 0, loose: 0 } }),
    // ---- tops (the seven sold before 2026-12-10 keep their ids: old saves)
    C({ id: 'tee_white', slot: 'top', name: '무지 반팔 티셔츠', note: '흰색 면 저지', price: 5000, col: '#ecebe6', fabric: 'jersey', shape: { hem: -0.1, sleeve: 0.24, neck: 'crew', thick: 0.006, loose: 0.008 }, crowd: 'top', tags: ['young', 'adult'] }),
    C({ id: 'tee_navy', slot: 'top', name: '반팔 티셔츠', note: '남색 · 가슴에 작은 글씨', price: 9900, col: '#24324a', col2: '#e8e4da', fabric: 'jersey', print: 'SEOUL', shape: { hem: -0.1, sleeve: 0.24, neck: 'crew', thick: 0.006, loose: 0.008 }, crowd: 'top', tags: ['young', 'adult'] }),
    C({ id: 'knit', slot: 'top', name: '케이블 니트', note: '오트밀색 꽈배기 무늬 · 긴소매', price: 29000, col: '#cdbb98', fabric: 'knit', shape: { hem: -0.08, sleeve: 0.95, neck: 'crew', thick: 0.011, loose: 0.014, rib: true }, crowd: 'top', tags: ['adult', 'old', 'f', 'm', 'winter'] }),
    C({ id: 'shirt', slot: 'top', name: '체크 셔츠', note: '적갈색·먹색 체크 플란넬 · 긴소매', price: 25000, col: '#7c3328', col2: '#1d1d22', fabric: 'check', shape: { hem: -0.15, sleeve: 0.96, neck: 'collar', thick: 0.007, loose: 0.012, buttons: true }, crowd: 'top', tags: ['young', 'adult', 'm'] }),
    C({ id: 'oxford', slot: 'top', name: '옥스퍼드 셔츠', note: '하늘색 · 출근룩 · 긴소매', price: 25000, col: '#a9c4e0', col2: '#8aa8c8', fabric: 'oxford', shape: { hem: -0.15, sleeve: 0.96, neck: 'collar', thick: 0.006, loose: 0.01, buttons: true }, crowd: 'top', tags: ['adult', 'office', 'm', 'f'] }),
    C({ id: 'hoodie', slot: 'top', name: '후드티', note: '회색 기모 · 후드와 앞주머니', price: 19900, col: '#8a8d92', col2: '#6e7176', fabric: 'fleece', shape: { hem: -0.12, sleeve: 0.95, neck: 'hood', thick: 0.012, loose: 0.02, hood: true, rib: true, pocket: true }, crowd: 'top', tags: ['young', 'student', 'm', 'f'] }),
    C({ id: 'mtm', slot: 'top', name: '맨투맨', note: '먹색 기모 맨투맨 · 가슴에 작은 상표', price: 22000, col: '#2e3138', col2: '#c9c3b6', fabric: 'sweat', print: '뭐신사', shape: { hem: -0.1, sleeve: 0.95, neck: 'crew', thick: 0.011, loose: 0.016, rib: true }, crowd: 'top', tags: ['young', 'student', 'adult', 'm', 'f'] }),
    C({ id: 'pj_top', slot: 'top', name: '잠옷 상의', note: '회청색 줄무늬 면 플란넬 · 단추', price: 15000, col: '#8c9bb0', col2: '#e9e6de', fabric: 'flannel', shape: { hem: -0.13, sleeve: 0.97, neck: 'v', thick: 0.008, loose: 0.02, buttons: true } }),
    // ---- outer
    C({ id: 'vest', slot: 'outer', name: '누빔 조끼', note: '카키색 · 가볍게 걸치기', price: 15000, col: '#5a6448', col2: '#4a5238', fabric: 'quilt', shape: { hem: -0.06, sleeve: 0, neck: 'stand', thick: 0.018, loose: 0.02, zip: true }, crowd: 'jacket', tags: ['adult', 'old', 'm', 'f'] }),
    C({ id: 'longpad', slot: 'outer', name: '롱패딩', note: '검정 · 무릎 아래까지 오는 거위털 패딩', price: 89000, col: '#1c1d21', col2: '#3a3c42', fabric: 'down', print: '뭐신사', shape: { hem: -0.2, sleeve: 0.99, neck: 'stand', skirt: 0.64, thick: 0.035, loose: 0.03, zip: true }, crowd: 'longpad', tags: ['young', 'student', 'adult', 'old', 'm', 'f', 'winter'] }),
    C({ id: 'shortpad', slot: 'outer', name: '숏패딩', note: '감청색 · 엉덩이까지 오는 오리털 패딩', price: 59000, col: '#27304a', col2: '#3b4566', fabric: 'down', shape: { hem: -0.13, sleeve: 0.99, neck: 'stand', thick: 0.03, loose: 0.028, zip: true }, crowd: 'jacket', tags: ['young', 'adult', 'm', 'f', 'winter'] }),
    C({ id: 'coat', slot: 'outer', name: '울 코트', note: '낙타색 · 무릎 길이', price: 79000, col: '#a5835c', col2: '#7a5f40', fabric: 'wool', shape: { hem: -0.2, sleeve: 0.99, neck: 'collar', skirt: 0.55, thick: 0.014, loose: 0.02, buttons: true }, crowd: 'coat', tags: ['adult', 'office', 'old', 'f', 'm', 'winter'] }),
    C({ id: 'apron', slot: 'outer', name: '앞치마', note: '가게 점원 앞치마', price: 0, crowdOnly: true, col: '#30383a', col2: '#c9c2b0', fabric: 'canvas', shape: { hem: -0.2, sleeve: 0, neck: 'v', skirt: 0.42, front: true, thick: 0.012, loose: 0.01 }, crowd: 'apron', tags: ['clerk'] }),
    // ---- bottoms
    C({ id: 'jeans', slot: 'bottom', name: '청바지', note: '진청 데님 · 일자핏', price: 39000, col: '#2e4462', col2: '#c89a52', fabric: 'denim', shape: { waist: 0.16, leg: 0.99, thick: 0.009, loose: 0.01 }, crowd: 'pants', tags: ['young', 'student', 'adult', 'm', 'f'] }),
    C({ id: 'shorts', slot: 'bottom', name: '반바지', note: '남색 면 반바지 · 무릎 위', price: 15000, col: '#26324a', col2: '#d9d4c8', fabric: 'twill', shape: { waist: 0.16, leg: 0.42, thick: 0.009, loose: 0.02 } }),
    C({ id: 'track', slot: 'bottom', name: '트레이닝 바지', note: '검정 저지 · 옆줄 한 줄 · 밑단 고무줄', price: 25000, col: '#1f2024', col2: '#bfc3c8', fabric: 'sweat', shape: { waist: 0.16, leg: 0.97, thick: 0.009, loose: 0.018, rib: true }, crowd: 'pants', tags: ['young', 'student', 'old', 'm'] }),
    C({ id: 'slacks', slot: 'bottom', name: '슬랙스', note: '짙은 회색 · 출근룩', price: 35000, col: '#45474d', col2: '#2c2d31', fabric: 'wool', shape: { waist: 0.16, leg: 0.99, thick: 0.008, loose: 0.012 }, crowd: 'pants', tags: ['adult', 'office', 'old', 'm', 'f'] }),
    C({ id: 'chino', slot: 'bottom', name: '면바지', note: '베이지 치노', price: 29000, col: '#b9a47e', col2: '#8a7656', fabric: 'twill', shape: { waist: 0.16, leg: 0.99, thick: 0.008, loose: 0.012 }, crowd: 'pants', tags: ['adult', 'old', 'm'] }),
    C({ id: 'pj_pants', slot: 'bottom', name: '잠옷 바지', note: '회청색 줄무늬 면 플란넬', price: 13000, col: '#8c9bb0', col2: '#e9e6de', fabric: 'flannel', shape: { waist: 0.15, leg: 0.97, thick: 0.009, loose: 0.025 } }),
    // ---- shoes
    C({ id: 'sneakers', slot: 'shoes', name: '흰 운동화', note: '흰 가죽 · 고무 밑창', price: 59000, col: '#efede8', col2: '#d8d2c4', fabric: 'leather', shape: { shoe: 'sneaker', thick: 0.008, loose: 0.004 } }),
    C({ id: 'slides', slot: 'shoes', name: '슬리퍼와 흰 양말', note: '검정 슬리퍼 · 흰 목양말', price: 12000, col: '#22262c', col2: '#f2f1ec', fabric: 'rubber', shape: { shoe: 'slide', socks: 0.74, thick: 0.004, loose: 0.0 } }),
    // ---- hats
    C({ id: 'cap', slot: 'hat', name: '야구모자', note: '검정 · 머리에 씀', price: 12000, col: '#202226', col2: '#e8e4da', fabric: 'cap', shape: { hat: 'cap', thick: 0.008, loose: 0 }, crowd: 'cap', tags: ['young', 'student', 'adult', 'm', 'f'] }),
    C({ id: 'cap_beige', slot: 'hat', name: '야구모자', note: '베이지 · 머리에 씀', price: 12000, col: '#cdb995', col2: '#5a4a32', fabric: 'cap', shape: { hat: 'cap', thick: 0.008, loose: 0 }, crowd: 'cap', tags: ['young', 'adult', 'old', 'm', 'f'] }),
    C({ id: 'beanie', slot: 'hat', name: '비니', note: '먹색 골지 니트 모자', price: 10000, col: '#2b2d31', col2: '#47494f', fabric: 'beanie', shape: { hat: 'beanie', thick: 0.01, loose: 0 }, crowd: 'beanie', tags: ['young', 'student', 'adult', 'm', 'f', 'winter'] }),
    // ---- crowd-only colourways (more variety in the street, same shapes as above)
    C({ id: 'x_knit_navy', slot: 'top', name: '니트', note: '', price: 0, crowdOnly: true, col: '#2c3550', fabric: 'knit', shape: { hem: -0.08, sleeve: 0.95, neck: 'crew', thick: 0.011, loose: 0.014, rib: true }, crowd: 'top', tags: ['adult', 'old', 'office', 'm', 'f'] }),
    C({ id: 'x_knit_wine', slot: 'top', name: '니트', note: '', price: 0, crowdOnly: true, col: '#6a2f38', fabric: 'knit', shape: { hem: -0.08, sleeve: 0.95, neck: 'crew', thick: 0.011, loose: 0.014, rib: true }, crowd: 'top', tags: ['adult', 'old', 'f'] }),
    C({ id: 'x_fleece', slot: 'top', name: '플리스', note: '', price: 0, crowdOnly: true, col: '#d9d3c3', fabric: 'fleece', shape: { hem: -0.1, sleeve: 0.95, neck: 'stand', thick: 0.014, loose: 0.02, zip: true }, crowd: 'top', tags: ['young', 'adult', 'old', 'm', 'f', 'winter'] }),
    C({ id: 'x_pad_black', slot: 'outer', name: '숏패딩', note: '', price: 0, crowdOnly: true, col: '#1b1c20', fabric: 'down', shape: { hem: -0.13, sleeve: 0.99, neck: 'stand', thick: 0.03, loose: 0.028, zip: true }, crowd: 'jacket', tags: ['young', 'student', 'adult', 'm', 'f', 'winter'] }),
    C({ id: 'x_pad_ivory', slot: 'outer', name: '숏패딩', note: '', price: 0, crowdOnly: true, col: '#e4dfd2', fabric: 'down', shape: { hem: -0.13, sleeve: 0.99, neck: 'stand', thick: 0.03, loose: 0.028, zip: true }, crowd: 'jacket', tags: ['young', 'f', 'winter'] }),
    C({ id: 'x_longpad_navy', slot: 'outer', name: '롱패딩', note: '', price: 0, crowdOnly: true, col: '#222a3c', fabric: 'down', shape: { hem: -0.2, sleeve: 0.99, neck: 'stand', skirt: 0.64, thick: 0.035, loose: 0.03, zip: true }, crowd: 'longpad', tags: ['adult', 'old', 'm', 'f', 'winter'] }),
    C({ id: 'x_longpad_grey', slot: 'outer', name: '롱패딩', note: '', price: 0, crowdOnly: true, col: '#6b6e73', fabric: 'down', shape: { hem: -0.2, sleeve: 0.99, neck: 'stand', skirt: 0.64, thick: 0.035, loose: 0.03, zip: true }, crowd: 'longpad', tags: ['adult', 'old', 'f', 'winter'] }),
    C({ id: 'x_coat_char', slot: 'outer', name: '코트', note: '', price: 0, crowdOnly: true, col: '#34363b', fabric: 'wool', shape: { hem: -0.2, sleeve: 0.99, neck: 'collar', skirt: 0.55, thick: 0.014, loose: 0.02, buttons: true }, crowd: 'coat', tags: ['adult', 'office', 'm', 'f', 'winter'] }),
    C({ id: 'x_coat_navy', slot: 'outer', name: '코트', note: '', price: 0, crowdOnly: true, col: '#28304a', fabric: 'wool', shape: { hem: -0.2, sleeve: 0.99, neck: 'collar', skirt: 0.55, thick: 0.014, loose: 0.02, buttons: true }, crowd: 'coat', tags: ['adult', 'office', 'old', 'm', 'f', 'winter'] }),
    C({ id: 'x_apron_brown', slot: 'outer', name: '앞치마', note: '', price: 0, crowdOnly: true, col: '#6b4a32', col2: '#d8cbb2', fabric: 'canvas', shape: { hem: -0.2, sleeve: 0, neck: 'v', skirt: 0.42, front: true, thick: 0.012, loose: 0.01 }, crowd: 'apron', tags: ['clerk'] }),
    C({ id: 'x_jeans_light', slot: 'bottom', name: '청바지', note: '', price: 0, crowdOnly: true, col: '#6f88a8', col2: '#c89a52', fabric: 'denim', shape: { waist: 0.16, leg: 0.99, thick: 0.009, loose: 0.01 }, crowd: 'pants', tags: ['young', 'student', 'm', 'f'] }),
    C({ id: 'x_slacks_black', slot: 'bottom', name: '슬랙스', note: '', price: 0, crowdOnly: true, col: '#1e1f23', col2: '#2c2d31', fabric: 'wool', shape: { waist: 0.16, leg: 0.99, thick: 0.008, loose: 0.012 }, crowd: 'pants', tags: ['adult', 'office', 'young', 'm', 'f'] }),
    C({ id: 'x_cap_navy', slot: 'hat', name: '모자', note: '', price: 0, crowdOnly: true, col: '#25304a', col2: '#d8d2c4', fabric: 'cap', shape: { hat: 'cap', thick: 0.008, loose: 0 }, crowd: 'cap', tags: ['old', 'adult', 'm'] }),
    C({ id: 'x_beanie_oat', slot: 'hat', name: '비니', note: '', price: 0, crowdOnly: true, col: '#cfc3ab', fabric: 'beanie', shape: { hat: 'beanie', thick: 0.01, loose: 0 }, crowd: 'beanie', tags: ['young', 'f', 'winter'] }),
  ].map((c) => [c.id, c]),
);

/** The model's own piece in each slot (null: nothing, e.g. no coat, no hat). */
export const BASE: Record<Slot, string | null> = { top: 'base_top', outer: null, bottom: 'base_bottom', shoes: 'base_shoes', hat: null };

/** What is worn per slot (null: the model's own / nothing). */
export type Worn = Record<Slot, string | null>;
export const noneWorn = (): Worn => ({ top: null, outer: null, bottom: null, shoes: null, hat: null });

/** Anything that draws (not only the model's own clothes)? */
export function dressed(w: Worn): boolean {
  return SLOTS.some((s) => {
    const id = w[s];
    return !!id && !CLOTHES[id]?.base;
  });
}
