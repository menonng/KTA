// Subway stations of the built regions: what is real about each one. Line, station number and
// neighbours are the operators' published facts; the wall finish is the station's character as
// far as it is known (서울역 Line 1: red brick), otherwise the finish typical of the years its
// line was built (1974 Line 1 and 1985 Line 4: small ceramic tiles; the 1990s Lines 5–6: stone
// slabs and larger tiles; Line 2 after its refits and the 2010s rail halls: enamel panels).
// Shops come from the operator's lease register (data/station_shops.json).

import SHOPS from '../data/station_shops.json';

export interface LineDef {
  /** Identity colour of the line (the operator's own). */
  color: string;
  /** Badge text on signs. */
  badge: string;
  ko: string;
  en: string;
  /** Terminals: towards `prev`, towards `next`. */
  ends: [string, string];
  endsEn: [string, string];
  /** Destination on the train's LED and the arrival board, per direction. */
  dest: [string, string];
  /** Major stops in order (strip map). */
  stops: string[];
}

export const LINES: Record<number, LineDef> = {
  1: {
    color: '#0052a4', badge: '1', ko: '1호선', en: 'Line 1', ends: ['소요산', '인천 · 신창'], endsEn: ['Soyosan', 'Incheon · Sinchang'], dest: ['소요산행', '인천행'],
    stops: ['소요산', '의정부', '창동', '청량리', '동대문', '종로3가', '종각', '시청', '서울역', '남영', '용산', '노량진', '대방', '신길', '영등포', '신도림', '구로', '인천'],
  },
  2: {
    color: '#00a84d', badge: '2', ko: '2호선', en: 'Line 2', ends: ['외선순환', '내선순환'], endsEn: ['Outer circle', 'Inner circle'], dest: ['신도림행', '성수행'],
    stops: ['신도림', '당산', '합정', '홍대입구', '신촌', '이대', '충정로', '시청', '을지로입구', '동대문역사문화공원', '왕십리', '성수', '건대입구', '잠실', '삼성', '강남', '교대', '사당', '서울대입구', '신림', '대림'],
  },
  4: {
    color: '#00a5de', badge: '4', ko: '4호선', en: 'Line 4', ends: ['진접', '오이도'], endsEn: ['Jinjeop', 'Oido'], dest: ['진접행', '오이도행'],
    stops: ['진접', '당고개', '노원', '창동', '혜화', '동대문', '충무로', '명동', '회현', '서울역', '숙대입구', '삼각지', '신용산', '이촌', '사당', '금정', '오이도'],
  },
  5: {
    color: '#996cac', badge: '5', ko: '5호선', en: 'Line 5', ends: ['방화', '하남검단산 · 마천'], endsEn: ['Banghwa', 'Hanam Geomdansan · Macheon'], dest: ['방화행', '하남검단산행'],
    stops: ['방화', '김포공항', '목동', '양평', '영등포구청', '영등포시장', '신길', '여의도', '여의나루', '마포', '공덕', '애오개', '충정로', '서대문', '광화문', '종로3가', '왕십리', '천호', '하남검단산'],
  },
  6: {
    color: '#cd7c2f', badge: '6', ko: '6호선', en: 'Line 6', ends: ['응암', '신내'], endsEn: ['Eungam', 'Sinnae'], dest: ['응암행', '신내행'],
    stops: ['응암', '새절', '증산', '디지털미디어시티', '월드컵경기장', '마포구청', '망원', '합정', '상수', '광흥창', '대흥', '공덕', '효창공원앞', '삼각지', '녹사평', '이태원', '한강진', '약수', '동묘앞', '신내'],
  },
  3: {
    color: '#ef7c1c', badge: '3', ko: '3호선', en: 'Line 3', ends: ['대화', '오금'], endsEn: ['Daehwa', 'Ogeum'], dest: ['대화행', '오금행'],
    stops: ['대화', '원당', '삼송', '구파발', '연신내', '불광', '녹번', '홍제', '독립문', '경복궁', '종로3가', '충무로', '약수', '옥수', '고속터미널', '교대', '양재', '수서', '오금'],
  },
  7: {
    color: '#747f00', badge: '7', ko: '7호선', en: 'Line 7', ends: ['장암', '석남'], endsEn: ['Jangam', 'Seongnam'], dest: ['장암행', '석남행'],
    stops: ['장암', '노원', '태릉입구', '군자', '건대입구', '청담', '고속터미널', '이수', '숭실대입구', '보라매', '신풍', '대림', '가산디지털단지', '광명사거리', '온수', '부평구청', '석남'],
  },
  9: {
    color: '#bdb092', badge: '9', ko: '9호선', en: 'Line 9', ends: ['개화', '중앙보훈병원'], endsEn: ['Gaehwa', 'VHS Medical Center'], dest: ['개화행', '중앙보훈병원행'],
    stops: ['개화', '김포공항', '마곡나루', '가양', '염창', '신목동', '선유도', '당산', '국회의사당', '여의도', '샛강', '노량진', '동작', '고속터미널', '신논현', '종합운동장', '올림픽공원', '중앙보훈병원'],
  },
  // The Sillim light rail line (the map data gives it no number: 0).
  0: {
    color: '#6789ca', badge: '신림', ko: '신림선', en: 'Sillim Line', ends: ['샛강', '관악산'], endsEn: ['Saetgang', 'Gwanaksan'], dest: ['샛강행', '관악산행'],
    stops: ['샛강', '대방', '서울지방병무청', '보라매', '보라매공원', '보라매병원', '당곡', '신림', '서원', '서울대벤처타운', '관악산'],
  },
  30: {
    color: '#77c4a3', badge: '경의', ko: '경의중앙선', en: 'Gyeongui-Jungang Line', ends: ['문산', '용산 · 용문'], endsEn: ['Munsan', 'Yongsan · Yongmun'], dest: ['문산행', '용문행'],
    stops: ['문산', '일산', '대곡', '행신', '수색', '디지털미디어시티', '가좌', '홍대입구', '서강대', '공덕', '효창공원앞', '용산', '이촌', '서빙고', '청량리'],
  },
  31: {
    color: '#0065b3', badge: 'A', ko: '공항철도', en: 'AREX', ends: ['서울역', '인천공항2터미널'], endsEn: ['Seoul Station', "Incheon Int'l Airport"], dest: ['서울역행', '인천공항2터미널행'],
    stops: ['서울역', '공덕', '홍대입구', '디지털미디어시티', '마곡나루', '김포공항', '계양', '검암', '청라국제도시', '영종', '운서', '인천공항1터미널', '인천공항2터미널'],
  },
};

/** Wall finish of a station box. */
export type WallKind = 'enamel' | 'brick' | 'tile' | 'stone';

export interface StationLine {
  n: number;
  /** Station number on that line. */
  no: string;
  prev: string;
  next: string;
  /** Direction board text, towards prev / towards next (default: the neighbour and the terminal). */
  to?: [string, string];
}

export type ShopTrade = 'fashion' | 'food' | 'misc' | 'cvs' | 'flower' | 'beauty' | 'pharmacy' | 'office' | 'print' | 'mealkit' | 'vacant';

export interface StationDef {
  name: string;
  en: string;
  hanja: string;
  /** Lines calling here; the first is the line of the built platform. */
  lines: StationLine[];
  /** The line whose box is built here, where it is not the one the map data names (서울역: Line 4, the red-tiled one). */
  box?: number;
  wall: WallKind;
  /** Four places on the station-area map (real places around the station). */
  around: [string, string, string, string];
  /** What the station is known for (documentation and the debug overlay). */
  note: string;
  /** A second name in brackets on the name boards (SUBNAME). */
  sub?: string;
}

/**
 * Station names stay the real place names, but a university in an English name or a sub-name
 * is not named (docs/brand-bible.md 3, 3.10): the English names read the Korean name (이대 Idae,
 * 서강대 Seogangdae), and the sub-names name the fictional college instead (충정로's real
 * '경기대입구' is 무악대학교's 조양캠퍼스 here).
 */
export const SUBNAME: Record<string, string> = { 충정로: '무악대 조양캠입구' };

const S = (name: string, en: string, hanja: string, wall: WallKind, lines: StationLine[], around: StationDef['around'], note: string): StationDef => ({ name, en, hanja, wall, lines, around, note });

export const STATIONS: Record<string, StationDef> = {
  홍대입구: S('홍대입구', 'Hongdae-ipgu', '弘大入口', 'enamel', [
    { n: 2, no: '239', prev: '합정', next: '신촌', to: ['합정 · 당산', '신촌 · 시청'] },
    { n: 31, no: 'A03', prev: '공덕', next: '디지털미디어시티' },
    { n: 30, no: 'K314', prev: '가좌', next: '서강대' },
  ], ['홍예대학교', '연남동 경의선숲길', '걷고싶은거리', '동교동 삼거리'], '환승 통로가 길고 팬 광고판이 많은 역'),
  합정: S('합정', 'Hapjeong', '合井', 'enamel', [
    { n: 2, no: '238', prev: '당산', next: '홍대입구', to: ['당산 · 신도림', '홍대입구 · 신촌'] },
    { n: 6, no: '622', prev: '망원', next: '상수' },
  ], ['양화대교', '망원한강공원', '절두산', '합정동 카페거리'], '2·6호선 환승역, 역 안 상가가 많음'),
  상수: S('상수', 'Sangsu', '上水', 'tile', [{ n: 6, no: '623', prev: '합정', next: '광흥창' }], ['상수동 카페거리', '당인리', '한강', '와우산로'], '6호선(2000년 개통)'),
  망원: S('망원', 'Mangwon', '望遠', 'tile', [{ n: 6, no: '621', prev: '마포구청', next: '합정' }], ['망원시장', '망원한강공원', '망리단길', '성산동'], '6호선(2000년 개통)'),
  광흥창: S('광흥창', 'Gwangheungchang', '廣興倉', 'stone', [{ n: 6, no: '624', prev: '상수', next: '대흥' }], ['서강대교', '창전동', '신수동', '광흥창 터'], '6호선(2000년 개통)'),
  가좌: S('가좌', 'Gajwa', '加佐', 'enamel', [{ n: 30, no: 'K315', prev: '디지털미디어시티', next: '홍대입구' }], ['모래내시장', '홍제천', '연남동', '성산동'], '경의중앙선'),
  서강대: S('서강대', 'Seogangdae', '西江大', 'enamel', [{ n: 30, no: 'K313', prev: '홍대입구', next: '공덕' }], ['경의선숲길', '신수동', '노고산동', '대흥동'], '경의중앙선'),
  신촌: S('신촌', 'Sinchon', '新村', 'enamel', [{ n: 2, no: '240', prev: '홍대입구', next: '이대', to: ['홍대입구 · 합정', '이대 · 시청'] }], ['연세로', '신촌로터리', '창천동', '노고산동'], '2호선'),
  시청: S('시청', 'City Hall', '市廳', 'enamel', [
    { n: 2, no: '201', prev: '충정로', next: '을지로입구', to: ['충정로 · 신촌', '을지로입구 · 왕십리'] },
    { n: 1, no: '132', prev: '종각', next: '서울역' },
  ], ['서울광장', '덕수궁', '서울도서관', '무교동'], '1·2호선 환승역'),
  서울역: S('서울역', 'Seoul Station', '서울驛', 'brick', [
    { n: 1, no: '133', prev: '시청', next: '남영' },
    { n: 4, no: '426', prev: '회현', next: '숙대입구' },
    { n: 31, no: 'A01', prev: '', next: '공덕' },
  ], ['옛 서울역', '서울로', '남대문시장', '만리동'], '붉은 벽돌 벽(옛 서울역사와 맞춘 마감)'),
  회현: S('회현', 'Hoehyeon', '會賢', 'tile', [{ n: 4, no: '425', prev: '명동', next: '서울역' }], ['남대문시장', '숭례문', '남산', '한국은행'], '4호선(1985년 개통), 남대문시장 앞'),
  명동: S('명동', 'Myeong-dong', '明洞', 'tile', [{ n: 4, no: '424', prev: '충무로', next: '회현' }], ['명동거리', '명동성당', '남산', '충무로'], '4호선(1985년 개통)'),
  을지로입구: S('을지로입구', 'Euljiro 1-ga', '乙支路入口', 'enamel', [{ n: 2, no: '202', prev: '시청', next: '을지로3가', to: ['시청 · 신촌', '을지로3가 · 왕십리'] }], ['명동', '청계천', '무교동', '한국은행'], '2호선, 역 안 상가가 많음'),
  광화문: S('광화문', 'Gwanghwamun', '光化門', 'stone', [{ n: 5, no: '533', prev: '서대문', next: '종로3가' }], ['광화문광장', '세종로', '청계광장', '경희궁'], '5호선(1996년 개통)'),
  종각: S('종각', 'Jonggak', '鐘閣', 'tile', [{ n: 1, no: '131', prev: '종로3가', next: '시청' }], ['보신각', '청계천', '종로', '인사동'], '1호선(1974년 개통)'),
  서대문: S('서대문', 'Seodaemun', '西大門', 'stone', [{ n: 5, no: '532', prev: '충정로', next: '광화문' }], ['경희궁', '정동', '독립문', '충정로'], '5호선(1996년 개통)'),
};

// 서울역 is known for the red tile and brick of its Line 4 box: that is the one built.
STATIONS.서울역.box = 4;

/**
 * Each line's stations in this map, in order (towards `next`, the second of LineDef.ends). Rides
 * run along these between the boxes that are built; stations not described above take their
 * neighbours from here.
 */
/** Loops with one track that trains go round one way, off the start of LINE_SEQ: from the station they leave the line at, in the order they are run. */
export const LINE_LOOP: Record<number, string[]> = { 6: ['응암', '역촌', '불광', '독바위', '연신내', '구산'] };

export const LINE_SEQ: Record<number, string[]> = {
  1: ['동대문', '종로5가', '종로3가', '종각', '시청', '서울역', '남영', '용산', '노량진', '대방', '신길', '영등포', '신도림', '구로'],
  // The circle, from its south-west round to the centre (towards the end: the inner circle's way).
  2: ['신대방', '구로디지털단지', '대림', '신도림', '문래', '영등포구청', '당산', '합정', '홍대입구', '신촌', '이대', '아현', '충정로', '시청', '을지로입구', '을지로3가', '을지로4가'],
  3: ['지축', '구파발', '연신내', '불광', '녹번', '홍제', '무악재', '독립문', '경복궁', '안국', '종로3가', '을지로3가', '충무로', '동대입구', '약수'],
  4: ['혜화', '동대문', '동대문역사문화공원', '충무로', '명동', '회현', '서울역', '숙대입구', '삼각지', '신용산', '이촌', '동작'],
  5: ['오목교', '양평', '영등포구청', '영등포시장', '신길', '여의도', '여의나루', '마포', '공덕', '애오개', '충정로', '서대문', '광화문', '종로3가', '을지로4가', '동대문역사문화공원'],
  // The one-way loop at the Eungam end, laid out the way trains go round it (응암 → 역촌 → 불광 →
  // 독바위 → 연신내 → 구산) when read towards the start; a train then turns back at 구산 here,
  // where the real one runs on to 응암.
  6: ['구산', '연신내', '독바위', '불광', '역촌', '응암', '새절', '증산', '디지털미디어시티', '월드컵경기장', '마포구청', '망원', '합정', '상수', '광흥창', '대흥', '공덕', '효창공원앞', '삼각지', '녹사평', '이태원', '한강진', '버티고개', '약수'],
  7: ['장승배기', '신대방삼거리', '보라매', '신풍', '대림', '남구로', '가산디지털단지'],
  9: ['염창', '신목동', '선유도', '당산', '국회의사당', '여의도', '샛강', '노량진', '노들', '흑석', '동작'],
  30: ['화전', '수색', '디지털미디어시티', '가좌', '홍대입구', '서강대', '공덕', '효창공원앞', '용산', '이촌', '서빙고', '한남', '옥수'],
  31: ['서울역', '공덕', '홍대입구', '디지털미디어시티', '마곡나루'],
  0: ['샛강', '대방', '서울지방병무청', '보라매', '보라매공원', '보라매병원', '당곡', '신림'],
};

/** Branches off a line's main run: Line 2's Sinjeong branch, the Gyeongui line's spur to 서울역. */
export const LINE_BRANCH: Record<number, string[][]> = {
  2: [['까치산', '신정네거리', '양천구청', '도림천', '신도림']],
  30: [['가좌', '신촌', '서울역']],
};

/** The run of `line` that station `name` is on: the main one, else a branch (else the main one). */
export function seqOf(line: number, name: string): string[] {
  const main = LINE_SEQ[line] ?? [];
  const key = name.replace(/역$/, ''), on = (q: string[]) => q.some((s) => s === key || s === `${key}역`);
  if (on(main)) return main;
  return (LINE_BRANCH[line] ?? []).find(on) ?? main;
}

/** Romanised names of the stations that have no description above (the operators' own spellings). */
const EN: Record<string, string> = {
  당산: 'Dangsan', 영등포구청: 'Yeongdeungpo-gu Office', 문래: 'Mullae', 신도림: 'Sindorim', 구로디지털단지: 'Guro Digital Complex', 신대방: 'Sindaebang', 대림: 'Daerim', 도림천: 'Dorimcheon',
  이대: 'Idae', 아현: 'Ahyeon', 충정로: 'Chungjeongno', 연신내: 'Yeonsinnae', 구파발: 'Gupabal', 녹번: 'Nokbeon', 불광: 'Bulgwang',
  신용산: 'Sinyongsan', 숙대입구: 'Sukdae-ipgu', 삼각지: 'Samgakji', 이촌: 'Ichon', 여의도: 'Yeouido', 신길: 'Singil', 영등포시장: 'Yeongdeungpo Market',
  양평: 'Yangpyeong', 여의나루: 'Yeouinaru', 마포: 'Mapo', 애오개: 'Aeogae', 공덕: 'Gongdeok', 응암: 'Eungam', 역촌: 'Yeokchon', 구산: 'Gusan', 증산: 'Jeungsan',
  새절: 'Saejeol', 월드컵경기장: 'World Cup Stadium', 디지털미디어시티: 'Digital Media City', 마포구청: 'Mapo-gu Office', 대흥: 'Daeheung', 효창공원앞: 'Hyochang Park',
  녹사평: 'Noksapyeong', 한강진: 'Hangangjin', 이태원: 'Itaewon', 버티고개: 'Beotigogae', 보라매: 'Boramae', 신풍: 'Sinpung', 국회의사당: 'National Assembly',
  선유도: 'Seonyudo', 신목동: 'Sinmokdong', 샛강: 'Saetgang', 대방: 'Daebang', 영등포: 'Yeongdeungpo', 용산: 'Yongsan', 서빙고: 'Seobinggo', 서울: 'Seoul Station', 한남: 'Hannam', 수색: 'Susaek', 남영: 'Namyeong', 노량진: 'Noryangjin',
  서울지방병무청: 'Seoul Regional Military Manpower Office', 신촌: 'Sinchon', 서울역: 'Seoul Station', 홍대입구: 'Hongdae-ipgu', 합정: 'Hapjeong', 시청: 'City Hall',
};

/** The finish typical of the years a line was built (see the head of this file). */
const WALL_OF: Record<number, WallKind> = { 1: 'tile', 3: 'tile', 4: 'tile', 5: 'stone', 6: 'stone', 7: 'stone', 9: 'enamel', 0: 'enamel' };

/**
 * A station by the name on the map (with or without 역). Stations not described above get a
 * plain box of the line the map gives (`line`), with their neighbours from LINE_SEQ.
 */
export function stationDef(name: string, line?: number): StationDef {
  const key = name.replace(/역$/, '');
  const known = STATIONS[name] ?? STATIONS[key] ?? STATIONS[key + '역'];
  // A box of a line the description does not cover (신촌 on the Gyeongui-Jungang line, a
  // station of its own) gets the plain box of that line.
  if (known && (line === undefined || !LINES[line] || line === known.box || known.lines.some((l) => l.n === line))) return SUBNAME[known.name] && !known.sub ? { ...known, sub: SUBNAME[known.name] } : known;
  const n = line !== undefined && LINES[line] ? line : 2;
  const seq = seqOf(n, key);
  const i = seq.findIndex((s) => s === key || s === `${key}역`);
  const def = S(key || '역', EN[key] ?? '', '', WALL_OF[n] ?? 'enamel', [{ n, no: '', prev: i > 0 ? seq[i - 1] : '', next: i >= 0 && i + 1 < seq.length ? seq[i + 1] : '' }], ['', '', '', ''], '');
  if (SUBNAME[key]) def.sub = SUBNAME[key];
  return def;
}

/** How many shops the official map of a station shows, where it was read (data/stations/index.json `shops`). */
export const MAP_SHOPS = new Map<string, number>();

/** Shop units of a station from the lease register: [line, trade, area m²]. */
export function stationShops(name: string): [number, ShopTrade, number][] {
  const d = (SHOPS as unknown as { stations: Record<string, [number, string, number][]> }).stations;
  return (d[name] ?? d[name.replace(/역$/, '')] ?? []) as [number, ShopTrade, number][];
}

/** Direction boards of a line at a station: [towards prev, towards next], each [main, sub]. */
export function directions(st: StationDef, ln: StationLine): [[string, string], [string, string]] {
  const L = LINES[ln.n] ?? LINES[2];
  const main = (i: 0 | 1) => ln.to?.[i] ?? [i ? ln.next : ln.prev, L.ends[i]].filter(Boolean).join(' · ');
  const sub = (i: 0 | 1) => (ln.n === 2 ? `${L.ends[i]}  ${L.endsEn[i]}` : `${L.ko}  ${L.en}  ·  ${L.endsEn[i]}`);
  void st;
  return [[main(0), sub(0)], [main(1), sub(1)]];
}
