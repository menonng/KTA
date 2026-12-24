// Sign design generator: turns a sign request (kind, business category,
// size) into a concrete design spec. Deterministic per request seed.
//
// Names follow common Korean naming habits rather than random word mixes:
//   한식: 지역 + 음식(의정부부대찌개), 사람 + 음식(할매순대국), 수식 + 음식(원조닭한마리)
//   오락·서비스: 영어 단어의 한글 표기 + 업종(드림PC방, 블룸헤어)
//   병원·학원·부동산: 동네 이름이나 흔한 수식어 + 업종(홍대바른정형외과)
//   외국 음식점·외국 브랜드: 원래 언어와 글자, 그 나라 간판 양식(居酒屋 月, 北京飯店, Phở)
// All names are fictional generic patterns; real chains arrive already renamed
// to their parody names (brand-bible.md). Phone numbers use 02-0xxx / 010-0xxx,
// which are never assigned in Korea.

export function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.pick = (arr) => arr[Math.floor(f() * arr.length) % arr.length];
  f.chance = (p) => f() < p;
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  return f;
}

// Names of real universities, their hospitals and companies that no sign may carry (real_names.mjs;
// place and station names such as 홍대 and 이대 are the neighbourhoods', not the schools').
export const REAL = /연세|세브란스|이화여|이화의|이대서울|서강대|홍익|고려|삼성|현대(백|카|자|해|아)|엘지|SKT|SK텔|롯데|LOTTE|신세계|하이마트|한양대|경희|성균|건국대|동국대|숭실|숙명|명지|가톨릭|순천향|우리은행|하나은행|국민은행|신한은행|신한카드|기업은행|농협|카카오|네이버|NAVER|스타벅스|맥도날드|버거킹|엔제리너스|본죽|이디야|파리바게|뚜레쥬르|올리브영|다이소|세븐일레븐|이마트|교보|한화|두산/i;

// ---------------------------------------------------------------- word lists
// English words as used on Korean signs: [Latin, Hangul spelling].
const TR = [
  ['MOMENT', '모먼트'], ['DAILY', '데일리'], ['MELLOW', '멜로우'], ['SLOW', '슬로우'], ['COZY', '코지'], ['BLOOM', '블룸'],
  ['SUNDAY', '선데이'], ['PLAIN', '플레인'], ['WEEKEND', '위켄드'], ['IVORY', '아이보리'], ['ROUTINE', '루틴'], ['LAYER', '레이어'],
  ['UNION', '유니온'], ['STONE', '스톤'], ['CLOUD', '클라우드'], ['MAPLE', '메이플'], ['OLIVE', '올리브'], ['HONEY', '허니'],
  ['PEACH', '피치'], ['LEMON', '레몬'], ['MINT', '민트'], ['BUTTER', '버터'], ['VELVET', '벨벳'], ['RETRO', '레트로'],
  ['ECHO', '에코'], ['LOOP', '루프'], ['GROOVE', '그루브'], ['JAZZ', '재즈'], ['SOUL', '소울'], ['URBAN', '어반'],
  ['LUNA', '루나'], ['STELLA', '스텔라'], ['NOVA', '노바'], ['HARBOR', '하버'], ['CORNER', '코너'], ['GARDEN', '가든'],
  ['LUCKY', '럭키'], ['HAPPY', '해피'], ['STAR', '스타'], ['MOON', '문'], ['SKY', '스카이'], ['BLUE', '블루'], ['GOLD', '골드'],
  ['DREAM', '드림'], ['ACE', '에이스'], ['TOP', '탑'], ['KING', '킹'], ['SUNNY', '써니'], ['ROSE', '로즈'], ['JELLY', '젤리'],
  ['CANDY', '캔디'], ['SUPER', '슈퍼'], ['HERO', '히어로'], ['LEGEND', '레전드'], ['BEAT', '비트'], ['PLAY', '플레이'],
  ['SMILE', '스마일'], ['PRIME', '프라임'], ['POP', '팝'], ['PINK', '핑크'], ['CHERRY', '체리'], ['ONE', '원'], ['FRIENDS', '프렌즈'],
  ['NEW YORK', '뉴욕'], ['PARIS', '파리'], ['HAWAII', '하와이'], ['MIRACLE', '미라클'], ['FOREST', '포레스트'],
];
// Words that suit games / karaoke / PC rooms (loud, simple).
const TR_FUN = ['럭키', '스타', '드림', '에이스', '탑', '킹', '해피', '슈퍼', '히어로', '레전드', '비트', '플레이', '골드', '블루', '뉴욕', '팝', '미라클', '프렌즈', '스마일'];
// English names for cafes, bars, boutiques (Latin script on the sign).
const EN = [
  'Moment', 'Daily', 'Mellow', 'Slow', 'Cozy', 'Bloom', 'Haze', 'Sunday', 'Plain', 'Ordinary', 'Weekend', 'Nook', 'Lumen', 'Ivory',
  'Oat', 'Fig', 'Routine', 'Layer', 'Blank', 'Union', 'North', 'Stone', 'Folk', 'Tide', 'Cloud', 'Maple', 'Olive', 'Honey',
  'Velvet', 'Retro', 'Echo', 'Loop', 'Groove', 'Soul', 'Urban', 'Luna', 'Stella', 'Nova', 'Harbor', 'Corner', 'Alley', 'Attic',
  'Garden', 'Yard', 'Common', 'Pause', 'Archive', 'Field', 'Paper', 'Linen', 'Grain', 'Amber', 'Marble',
];
// Calm Korean words for cafes and small shops.
const KO_SOFT = ['온기', '하루', '다락', '공간', '소담', '온도', '모퉁이', '오후', '한낮', '이음', '쉼표', '달', '별', '구름', '담장', '마당', '골목', '숲', '볕', '틈', '결', '우물', '나무', '바람'];
// Neighbourhood names around the map.
const PLACE = ['홍대', '서교', '연남', '합정', '상수', '동교', '망원', '마포', '신촌', '와우'];
// Per region: neighbourhood names and the few lists that name the area. setRegion() swaps them
// in before a region's signs are designed (the Hongdae lists are the ones the first atlas used).
const REGIONS = {
  hongdae: { place: [...PLACE], bbq: ['마포', '홍대', '연남', '제주', '포천', '수원', '서교'], vintage: ['홍대', '동묘', '광장', '서교'], art: ['홍예', '와우', '서교'], church: ['홍대', '서교'], branch: ['홍대점', '홍대입구역점'] },
  sinchon: { place: ['신촌', '이대', '아현', '창천', '대현', '노고산', '대흥', '북아현', '염리', '연희'], bbq: ['마포', '신촌', '아현', '제주', '포천', '수원', '창천'], vintage: ['신촌', '이대', '동묘', '광장'], art: ['신촌', '이화', '창천'], church: ['신촌', '아현'], branch: ['신촌점', '신촌역점'] },
  junggu: { place: ['명동', '을지로', '충무로', '남대문', '시청', '회현', '소공', '북창', '정동', '무교'], bbq: ['마포', '명동', '을지로', '제주', '포천', '수원', '북창'], vintage: ['명동', '동묘', '광장', '남대문'], art: ['충무로', '을지', '명동'], church: ['명동', '정동'], branch: ['명동점', '시청역점'] },
  // 영등포구·용산구·은평구 (tools/world/areas.py): 법정동·행정동 and station names of each area.
  yeouido: { place: ['여의도', '여의', '여의나루', '샛강', '한강', '국회'], bbq: ['여의도', '영등포', '제주', '포천', '수원'], vintage: ['여의도', '동묘', '광장'], art: ['여의', '한강'], church: ['여의도', '순복음'], branch: ['여의도점', '여의도역점'] },
  yeongdeungpo: { place: ['영등포', '영등포동', '영등포시장', '도림', '경인', '영중', '타임'], bbq: ['영등포', '도림', '제주', '포천', '수원'], vintage: ['영등포', '동묘', '광장'], art: ['영등포', '도림'], church: ['영등포', '도림'], branch: ['영등포점', '영등포역점'] },
  mullae: { place: ['문래', '당산', '양평', '선유', '양화', '철공', '영등포구청'], bbq: ['문래', '당산', '제주', '포천', '수원'], vintage: ['문래', '동묘', '광장'], art: ['문래', '선유', '당산'], church: ['당산', '양평'], branch: ['당산점', '문래역점'] },
  singil: { place: ['신길', '신풍', '대방', '보라매', '영신', '우신'], bbq: ['신길', '대방', '제주', '포천', '수원'], vintage: ['신길', '동묘', '광장'], art: ['신길', '보라매'], church: ['신길', '대방'], branch: ['신길점', '신풍역점'] },
  daerim: { place: ['대림', '도림천', '구로', '신대방', '대동', '중앙'], bbq: ['대림', '연변', '제주', '포천', '수원'], vintage: ['대림', '동묘', '광장'], art: ['대림', '도림'], church: ['대림', '신대방'], branch: ['대림점', '대림역점'] },
  yongsan: { place: ['용산', '삼각지', '한강로', '원효', '신용산', '전자'], bbq: ['용산', '삼각지', '제주', '포천', '수원'], vintage: ['용산', '동묘', '광장'], art: ['용산', '원효'], church: ['용산', '원효'], branch: ['용산점', '용산역점'] },
  itaewon: { place: ['이태원', '한남', '녹사평', '경리단', '해방촌', '한강진', '보광'], bbq: ['이태원', '한남', '제주', '포천', '수원'], vintage: ['이태원', '동묘', '광장', '한남'], art: ['한남', '이태원', '해방'], church: ['이태원', '한남'], branch: ['이태원점', '한남점'] },
  huam: { place: ['후암', '남영', '청파', '효창', '숙대', '갈월', '서계'], bbq: ['남영', '후암', '제주', '포천', '수원'], vintage: ['청파', '동묘', '광장'], art: ['효창', '청파', '후암'], church: ['후암', '청파'], branch: ['남영점', '숙대입구역점'] },
  ichon: { place: ['이촌', '동부이촌', '서빙고', '한강', '용산가족'], bbq: ['이촌', '서빙고', '제주', '포천', '수원'], vintage: ['이촌', '동묘', '광장'], art: ['이촌', '서빙고'], church: ['이촌', '서빙고'], branch: ['이촌점', '이촌역점'] },
  susaek: { place: ['수색', '증산', '디엠시', '상암', '새절', '가좌'], bbq: ['수색', '증산', '제주', '포천', '수원'], vintage: ['수색', '동묘', '광장'], art: ['수색', '증산'], church: ['수색', '증산'], branch: ['수색점', '증산역점'] },
  eungam: { place: ['응암', '역촌', '대림시장', '새절', '백련산', '신사'], bbq: ['응암', '역촌', '제주', '포천', '수원'], vintage: ['응암', '동묘', '광장'], art: ['응암', '역촌'], church: ['응암', '역촌'], branch: ['응암점', '응암역점'] },
  nokbeon: { place: ['녹번', '불광', '대조', '북한산', '독바위', '홍제천'], bbq: ['불광', '녹번', '제주', '포천', '수원'], vintage: ['불광', '동묘', '광장'], art: ['불광', '녹번'], church: ['불광', '녹번'], branch: ['불광점', '녹번역점'] },
  yeonsinnae: { place: ['연신내', '갈현', '구산', '대조', '불광', '연서'], bbq: ['연신내', '갈현', '제주', '포천', '수원'], vintage: ['연신내', '동묘', '광장'], art: ['연서', '갈현'], church: ['연신내', '갈현'], branch: ['연신내점', '연신내역점'] },
  jingwan: { place: ['진관', '구파발', '은평뉴타운', '북한산', '삼송', '지축'], bbq: ['진관', '구파발', '제주', '포천', '수원'], vintage: ['진관', '동묘', '광장'], art: ['진관', '북한'], church: ['진관', '구파발'], branch: ['구파발점', '은평점'] },
};
let HERE = REGIONS.hongdae;
export function setRegion(id) {
  HERE = REGIONS[id] ?? REGIONS.hongdae;
  PLACE.splice(0, PLACE.length, ...HERE.place);
  SUBS_KO[3] = HERE.branch[0];
}
// Plain modifiers for everyday shops (laundry, mart, pharmacy, estate agent).
const K_SHOP = ['행복', '우리', '제일', '한빛', '미소', '사랑', '늘봄', '새봄', '하나', '대박', '행운', '으뜸', '친절', '365', '24시', '한가족', '알뜰', '싱싱', '백조', '명품', '크린'];
// Modifiers clinics actually use.
// (no name of a real university or company: REAL below, docs/brand-bible.md 3.6)
const K_MED = ['해맑은', '서울', '바른', '밝은', '맑은', '튼튼', '365', '우리', '미소', '하나', '새봄', '고운', '참', '편한'];
const PERSON = ['할매', '할머니', '엄마', '이모', '고모', '삼촌', '김씨네', '박씨네', '이가네', '최가네', '정가네', '윤씨네', '한씨네', '시골집', '큰집'];
const MOD_FOOD = ['원조', '옛날', '소문난', '진짜', '착한', '정직한', '명가', '본가', '토속', '시골', '고향', '맛있는', '일등', '황금', '큰손', '대박'];
const ACADEMY = ['이룸', '명문', '탑클래스', '일등', '해냄', '바른', '생각하는', '다온', '한빛', '최상위', '정상', '참'];

// 지역 + 음식 pairs that read as natural Korean restaurant names.
const REGION_DISH = [
  ['전주', '콩나물국밥'], ['전주', '비빔밥'], ['의정부', '부대찌개'], ['춘천', '닭갈비'], ['안동', '찜닭'], ['마산', '아구찜'],
  ['부산', '돼지국밥'], ['병천', '순대'], ['나주', '곰탕'], ['평양', '냉면'], ['함흥', '냉면'], ['남원', '추어탕'],
  ['통영', '충무김밥'], ['제주', '흑돼지'], ['포천', '이동갈비'], ['수원', '왕갈비'], ['담양', '떡갈비'], ['진주', '냉면'],
  ['광장', '빈대떡'], ['신당동', '떡볶이'], ['마포', '소금구이'], ['마포', '돼지갈비'], ['장충동', '족발'], ['을지로', '노가리'],
  ['영천', '순대국'], ['서교동', '감자탕'], ['연남동', '칼국수'], ['홍대', '곱창'], ['강릉', '초당순두부'], ['여수', '돌게장'],
];
const DISH_KO = ['순대국', '국밥', '해장국', '설렁탕', '곰탕', '감자탕', '뼈해장국', '순두부', '김치찌개', '백반', '제육볶음', '칼국수', '수제비', '냉면', '쌈밥', '보쌈', '족발', '닭한마리', '닭갈비', '부대찌개', '추어탕', '육개장', '갈비탕', '생선구이', '김치찜', '쭈꾸미', '낙지볶음'];
const DISH_BBQ = ['삼겹살', '소금구이', '돼지갈비', '숯불갈비', '곱창', '막창', '생고기', '한우', '목살', '갈매기살', '양갈비'];
const DISH_SNACK = ['김밥', '떡볶이', '분식', '튀김', '순대', '라볶이', '즉석떡볶이'];

// Foreign-language names: [native, Korean reading]
const JA_NAME = [['花', '하나'], ['夢', '유메'], ['桜', '사쿠라'], ['月', '츠키'], ['空', '소라'], ['風', '카제'], ['鳥', '토리'], ['山', '야마'], ['海', '우미'], ['森', '모리'], ['春', '하루'], ['灯', '아카리'], ['縁', '엔'], ['竹', '타케'], ['凛', '린']];
const ZHK_PRE = [['북경', '北京'], ['상해', '上海'], ['천진', '天津'], ['만리', '萬里'], ['황금', '黃金'], ['용', '龍'], ['봉황', '鳳凰'], ['복', '福'], ['태화', '太和'], ['대성', '大成'], ['동해', '東海'], ['금', '金'], ['신', '新'], ['홍', '鴻']];
const ZHK_SUF = [['반점', '飯店'], ['각', '閣'], ['루', '樓'], ['성', '城'], ['원', '園'], ['관', '館']];
const ZH_MALA = [['샤오롱', '小龙'], ['촨웨이', '川味'], ['슈샹', '蜀香'], ['하오츠', '好吃'], ['라오탕', '老汤'], ['훙윈', '鸿运'], ['푸만', '福满']];
const VI_NAME = ['Hà Nội', 'Sài Gòn', 'Việt', 'Huế', 'Đà Nẵng', 'Hạ Long', 'Hội An'];
const IT_NAME = ['Bella', 'Luna', 'Sole', 'Nonna', 'Amici', 'Piccolo', 'Gusto', 'Vino', 'Roma', 'Napoli', 'Mia', 'Dolce'];
const FR_NAME = ['Lumière', 'Petit', 'Belle', 'Maison', 'Douce', 'Soleil', 'Matin', 'Blanc', 'Chérie'];
const MX_NAME = ['El Sol', 'La Casa', 'Amigos', 'Fiesta', 'Chile', 'Sabor', 'Luna'];
const TH = [['ครัวไทย', 'Krua Thai'], ['สยาม', 'Siam'], ['สวัสดี', 'Sawasdee'], ['บางกอก', 'Bangkok'], ['เชียงใหม่', 'Chiang Mai']];

// Foreign brands keep their original Latin-script look (parody names).
export const BRAND_LATIN = {
  스타덕스: ['STARDUCKS', 'COFFEE'], 식스텐: ['SIX-TEN', ''], 올리브올드: ['OLIVE OLD', ''], 다사소: ['DASASO', '다사소'],
  라떼리아: ['LATTERIA', ''], 라떼시네마: ['LATTE CINEMA', ''], 기가박스: ['GIGABOX', ''], 기가커피: ['GIGA COFFEE', ''],
  심송: ['SIMSONG', ''], 뭐신사: ['MWOSINSA', ''], '뭐신사 스탠다드': ['MWOSINSA STANDARD', ''],
  맥로날드: ["McRonald's", ''], 버거퀸: ['BURGER QUEEN', ''], 맘스펀치: ["MOM'S PUNCH", ''], '노네임 버거': ['NO NAME BURGER', ''],
  KFZ: ['KFZ', ''], 써브와이: ['SUBWHY', ''], 쉐이크쇼크: ['SHAKE SHOCK', ''],
};

// ---------------------------------------------------------------- categories
// v: vibe (font/style family), i: icon emoji, m: sub lines (menu, services)
const CAT = {
  restaurant: { v: 'trad', i: ['🍲', '🍚', '🥘'], m: ['점심특선 · 저녁 · 포장', '단체석 완비', '정성을 다하는 집', '포장 · 배달'] },
  korean: { v: 'trad', i: ['🍲', '🥣'], m: ['순대국 · 수육 · 머릿고기', '24시 영업', '가마솥 사골육수'] },
  baekban: { v: 'trad', i: ['🍚', '🥢'], m: ['오늘의 백반 · 제육 · 찌개', '한식 뷔페'] },
  gukbap: { v: 'trad', i: ['🍲'], m: ['국밥 · 수육 · 소주', '24시'] },
  bbq: { v: 'trad', i: ['🥩', '🐷', '🔥'], m: ['삼겹살 · 목살 · 항정살', '국내산 생고기', '숯불 직화구이'] },
  snack: { v: 'snack', i: ['🍢', '🍙'], m: ['떡볶이 · 순대 · 튀김 · 김밥', '포장 전문', '라면 · 김밥 · 돈까스'] },
  tteokbokki: { v: 'snack', i: ['🌶️', '🍢'], m: ['매운맛 · 순한맛 · 치즈', '즉석 떡볶이'] },
  chicken: { v: 'snack', i: ['🍗', '🐔'], m: ['후라이드 · 양념 · 간장 · 파닭', '배달 · 포장', '치킨 & 호프'] },
  japanese: { v: 'ja', i: ['🍱', '🍤'], m: [] },
  ramen: { v: 'ja', i: ['🍜'], m: [] },
  izakaya: { v: 'ja', i: ['🏮', '🍶'], m: [] },
  sushi: { v: 'ja', i: ['🍣'], m: [] },
  chinese: { v: 'zhk', i: ['🥟'], m: ['짜장 · 짬뽕 · 탕수육', '중화요리', '배달 됩니다'] },
  mala: { v: 'zh', i: ['🌶️'], m: [] },
  vietnamese: { v: 'vi', i: ['🍜'], m: [] },
  thai: { v: 'th', i: ['🍛'], m: [] },
  italian: { v: 'it', i: ['🍝', '🍕'], m: [] },
  pizza: { v: 'it', i: ['🍕'], m: [] },
  western: { v: 'latin', i: ['🍝', '🍷'], m: ['PASTA · STEAK · WINE', 'BRUNCH'] },
  mexican: { v: 'mx', i: ['🌮'], m: [] },
  indian: { v: 'latin', i: ['🍛'], m: ['인도 커리 · 난 · 탄두리'] },
  burger: { v: 'latin', i: ['🍔'], m: ['HANDMADE BURGER', 'BURGER & BEER'] },
  cafe: { v: 'cafe', i: ['☕'], m: ['COFFEE · TEA · DESSERT', 'specialty coffee', 'coffee & dessert'] },
  dessert: { v: 'cafe', i: ['🍰', '🧁'], m: ['cake & coffee', 'DESSERT CAFE'] },
  bakery: { v: 'cafe', i: ['🍞', '🥐'], m: ['매일 아침 굽는 빵', 'BREAD · CAKE · COFFEE'] },
  icecream: { v: 'cafe', i: ['🍦'], m: ['GELATO'] },
  hof: { v: 'night', i: ['🍺'], m: ['생맥주 · 치킨 · 노가리', '시원한 생맥주'] },
  pocha: { v: 'trad', i: ['🍶'], m: ['닭발 · 오돌뼈 · 계란말이', '안주 · 소주 · 맥주'] },
  bar: { v: 'latin', i: ['🍸', '🍷'], m: ['COCKTAIL · WHISKEY · WINE', 'LIVE MUSIC'] },
  club: { v: 'latin', i: ['🎧'], m: ['EVERY FRI & SAT', 'HIPHOP · EDM · HOUSE'] },
  karaoke: { v: 'night', i: ['🎤'], m: ['최신곡 · 단체룸', '노래연습장'] },
  coinkaraoke: { v: 'night', i: ['🎤'], m: ['1곡 500원 · 24시', '무인 운영'] },
  pc: { v: 'night', i: ['🖥️', '🎮'], m: ['최신사양 · 고급의자 · 24시', 'PC CAFE'] },
  billiards: { v: 'night', i: ['🎱'], m: ['포켓볼 · 3쿠션 · 4구', '당구클럽'] },
  arcade: { v: 'night', i: ['🕹️', '🎮'], m: ['인형뽑기 · 리듬게임', '게임센터'] },
  roomcafe: { v: 'night', i: ['🛋️'], m: ['보드게임 · 영화 · 음료 무한리필'] },
  manga: { v: 'night', i: ['📚'], m: ['만화 · 라면 · 음료'] },
  boardgame: { v: 'night', i: ['🎲'], m: ['보드게임 300여종'] },
  escape: { v: 'night', i: ['🔑'], m: ['테마 6종 · 예약제'] },
  hair: { v: 'beauty', i: ['✂️'], m: ['CUT · PERM · COLOR', '커트 · 펌 · 염색 · 클리닉'] },
  nail: { v: 'beauty', i: ['💅'], m: ['젤네일 · 속눈썹 · 왁싱'] },
  cosmetics: { v: 'latin', i: ['💄'], m: ['SKINCARE · MAKEUP'] },
  clinic: { v: 'pro', i: ['🩺'], m: ['감기 · 예방접종 · 건강검진', '진료시간 09:00 - 19:00', '전문의 진료'] },
  dentist: { v: 'pro', i: ['🦷'], m: ['임플란트 · 교정 · 충치치료', '야간진료'] },
  pharmacy: { v: 'pro', i: ['💊'], m: ['처방조제 · 일반의약품'] },
  realestate: { v: 'pro', i: ['🏠'], m: ['매매 · 전세 · 월세 · 상가', '원룸 · 투룸 · 사무실'] },
  academy: { v: 'pro', i: ['✏️'], m: ['초 · 중 · 고 · 내신 · 수능', '소수정예 · 1:1 관리'] },
  music_academy: { v: 'pro', i: ['🎸', '🎵'], m: ['보컬 · 기타 · 드럼 · 작곡', '입시 · 취미 · 오디션'] },
  pilates: { v: 'pro', i: ['🧘'], m: ['1:1 PT · 그룹레슨', 'GX · PT · 필라테스'] },
  studio: { v: 'night', i: ['📷', '🎙️'], m: ['합주실 · 녹음 · 연습실', '셀프 사진관'] },
  guesthouse: { v: 'latin', i: ['🛏️'], m: ['DORMITORY · PRIVATE ROOM'] },
  hotel: { v: 'pro', i: ['🛎️'], m: ['대실 · 숙박'] },
  clothes: { v: 'latin', i: ['👕'], m: ['NEW ARRIVAL', 'MEN · WOMEN'] },
  vintage: { v: 'latin', i: ['👖'], m: ['VINTAGE · USED', '구제 의류'] },
  shoes: { v: 'latin', i: ['👟'], m: ['SNEAKERS'] },
  mart: { v: 'pro', i: ['🛒'], m: ['신선식품 · 생활용품 · 배달', '연중무휴'] },
  gift: { v: 'cafe', i: ['🎁'], m: ['소품 · 문구 · 선물'] },
  stationery: { v: 'pro', i: ['✏️'], m: ['문구 · 팬시 · 복사'] },
  books: { v: 'cafe', i: ['📚'], m: ['독립출판 · 중고책'] },
  music: { v: 'pro', i: ['🎸'], m: ['기타 · 앰프 · 수리'] },
  liquor: { v: 'latin', i: ['🍷'], m: ['WINE · WHISKY'] },
  photo: { v: 'night', i: ['📷'], m: ['증명사진 · 여권사진', '셀프 사진관'] },
  tattoo: { v: 'latin', i: ['🖋️'], m: ['TATTOO & PIERCING'] },
  // Trades that mark Hongdae out (store register kinds and names, see the datatool).
  art_academy: { v: 'pro', i: ['🎨', '✏️'], m: ['홍예대 실기 · 기초디자인 · 소묘', '입시미술 · 발상과 표현 · 수채화', '예비반 모집 · 실기대회 대비'] },
  artshop: { v: 'pro', i: ['🖌️', '🎨'], m: ['미술재료 · 캔버스 · 액자', '화구 · 물감 · 켄트지 · 석고상'] },
  livehall: { v: 'night', i: ['🎸', '🎤'], m: ['LIVE EVERY NIGHT', '인디밴드 공연 · 금 · 토 20:00', 'ROCK · INDIE · JAZZ'] },
  photobooth: { v: 'cafe', i: ['📸'], m: ['SELF PHOTO STUDIO', '4컷 · 6컷 · 흑백', '24시 무인 사진관'] },
  tarot: { v: 'night', i: ['🔮', '🃏'], m: ['타로 · 사주 · 궁합', '연애운 · 취업운 · 신년운세'] },
  toy: { v: 'night', i: ['🧸', '🤖'], m: ['피규어 · 가챠 · 굿즈', '프라모델 · 랜덤박스'] },
  record: { v: 'latin', i: ['💿', '🎵'], m: ['LP · CD · TAPE', 'USED & NEW VINYL'] },
  // 중구: the print shops of 을지로·충무로, 남대문 market trades, 명동's tourist shops.
  print: { v: 'pro', i: ['🖨️'], m: ['명함 · 전단 · 스티커 · 현수막', '옵셋 · 디지털 인쇄 · 제본', '당일 출력 · 소량 인쇄'] },
  jewelry: { v: 'pro', i: ['💍'], m: ['14K · 18K · 순금 · 다이아몬드', '예물 · 커플링 · 금 매입', '시계 수리 · 배터리 교환'] },
  travel: { v: 'pro', i: ['✈️'], m: ['항공권 · 패키지 · 비자', '단체 여행 · 기업 출장', 'TOUR · TICKET · VISA'] },
  fabric: { v: 'pro', i: ['🧵'], m: ['원단 · 부자재 · 단추 · 지퍼', '커튼 · 침구 · 맞춤 제작'] },
  bag: { v: 'latin', i: ['👜'], m: ['BAG · WALLET · BELT', '도매 · 소매'] },
  kitchen: { v: 'pro', i: ['🍳'], m: ['그릇 · 냄비 · 수저 · 업소용 주방', '도매 · 소매 · 혼수'] },
  lighting: { v: 'pro', i: ['💡'], m: ['LED · 샹들리에 · 스탠드', '조명 도소매 · 시공'] },
  tools: { v: 'pro', i: ['🔧'], m: ['전동공구 · 절삭공구 · 안전용품', '철물 · 볼트 · 베어링'] },
  exchange: { v: 'pro', i: ['💱'], m: ['USD · JPY · CNY · EUR', 'MONEY EXCHANGE · 환전'] },
  souvenir: { v: 'pro', i: ['🎎'], m: ['KOREAN SOUVENIR · GIFT', '김 · 홍삼 · 전통 공예품', 'TAX FREE'] },
  dance: { v: 'pro', i: ['💃', '🕺'], m: ['K-POP · 힙합 · 걸스힙합', '살사 · 탱고 · 스윙', '오디션반 · 취미반 · 대관'] },
  flower: { v: 'cafe', i: ['💐', '🌷'], m: ['꽃다발 · 화분 · 꽃배달', 'FLOWER & PLANT'] },
  massage: { v: 'th', i: ['💆'], m: [] },
  laundry: { v: 'pro', i: ['🧺'], m: ['드라이클리닝 · 수선', '24시 무인 빨래방'] },
  optician: { v: 'pro', i: ['👓'], m: ['안경 · 콘택트렌즈'] },
  phone: { v: 'pro', i: ['📱'], m: ['번호이동 · 기기변경'] },
  church: { v: 'pro', i: ['⛪'], m: ['주일예배 11:00'] },
  bank: { v: 'pro', i: ['🏦'], m: ['ATM 24시'] },
  rent: { v: 'pro', i: [], m: [] },
};

export function phone(r) {
  const d = (n) => Array.from({ length: n }, () => r.int(0, 9)).join('');
  return r.chance(0.6) ? `02-0${d(3)}-${d(4)}` : `010-0${d(3)}-${d(4)}`;
}

const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
const isLatin = (t) => !/[ㄱ-힝぀-ヿ一-鿿฀-๿]/.test(t);
const tr = (r) => r.pick(TR);

/**
 * Natural shop name: { main, sub?, script, flavor }.
 * script: ko | latin | ja | zhT (traditional hanja) | zhS (simplified) | th
 */
export function makeName(cat, r) {
  const p = r.pick;
  const ko = (main, sub) => ({ main, sub, script: 'ko', flavor: 'ko' });
  const la = (main, sub) => ({ main, sub, script: 'latin', flavor: 'latin' });
  switch (cat) {
    case 'restaurant':
    case 'korean':
    case 'baekban':
    case 'gukbap': {
      const k = r();
      if (k < 0.3) { const [rg, dish] = p(REGION_DISH); return ko(`${rg}${dish}`); }
      if (k < 0.55) return ko(`${p(PERSON)}${p(DISH_KO)}`);
      if (k < 0.75) return ko(`${p(MOD_FOOD)}${p(DISH_KO)}`);
      if (k < 0.88) return ko(`${p(DISH_KO)}${p(['집', '전문점', ' 본점', '명가'])}`);
      return ko(`${p([...PLACE, '시골', '고향', '토담', '장독대'])}${p(['식당', '밥상', '한식'])}`);
    }
    case 'bbq': {
      const k = r();
      if (k < 0.3) return ko(`${p(HERE.bbq)}${p(DISH_BBQ)}`);
      if (k < 0.55) return ko(`${p(PERSON)}${p(DISH_BBQ)}`);
      if (k < 0.8) return ko(`${p(MOD_FOOD)}${p(DISH_BBQ)}`);
      return ko(`${p(DISH_BBQ)}${p(['집', '구이', ' 전문점'])}`);
    }
    case 'snack':
    case 'tteokbokki': {
      const k = r();
      if (k < 0.35) return ko(`${p(PERSON)}${p(DISH_SNACK)}`);
      if (k < 0.6) return ko(`${p([...PLACE, '신당동', '학교앞', '시장'])}${p(DISH_SNACK)}`);
      return ko(`${p(MOD_FOOD)}${p(DISH_SNACK)}`);
    }
    case 'chicken': {
      const k = r();
      if (k < 0.3) return ko(`${p(['옛날', '시장', '원조', '동네', '추억의'])}통닭`);
      if (k < 0.6) return ko(`${p([...PLACE, '바삭', '정직한', '착한', '우리동네'])}치킨`);
      return ko(`${tr(r)[1]}치킨`);
    }
    case 'pocha': return ko(`${p([...KO_SOFT, ...PLACE, '옛날', '청춘', '골목'])}${p(['포차', '포장마차', '주막'])}`);
    case 'hof': {
      if (r.chance(0.5)) return ko(`${p([...K_SHOP.slice(0, 12), ...PLACE])}${p(['호프', '생맥주', '맥주'])}`);
      return ko(`${tr(r)[1]}${p(['비어', '호프', ' 펍'])}`);
    }
    case 'japanese':
    case 'ramen':
    case 'izakaya':
    case 'sushi': {
      const [kj, kr] = p(JA_NAME);
      const kind = cat === 'japanese' ? p(['katsu', 'udon', 'shokudo']) : cat;
      const forms = {
        izakaya: [`居酒屋 ${kj}`, `이자카야 ${kr}`],
        ramen: [p([`らーめん ${kj}`, `${kj}ラーメン`, `麺屋 ${kj}`]), `라멘 ${kr}`],
        sushi: [p([`寿司 ${kj}`, `${kj}鮨`]), `스시 ${kr}`],
        katsu: [`とんかつ ${kj}`, `돈카츠 ${kr}`],
        udon: [`${kj} うどん`, `우동 ${kr}`],
        shokudo: [`${kj}食堂`, `${kr} 식당`],
      }[kind];
      return { main: forms[0], sub: forms[1], script: 'ja', flavor: 'ja' };
    }
    case 'chinese': {
      const [pk, pz] = p(ZHK_PRE);
      // Avoid doubled syllables (대성성) by re-picking the suffix.
      let [sk, sz] = p(ZHK_SUF);
      if (pk.endsWith(sk)) [sk, sz] = ZHK_SUF[0];
      return { main: `${pk}${sk}`, sub: `${pz}${sz}`, script: 'ko', flavor: 'zhk' };
    }
    case 'mala': {
      const [nk, nz] = p(ZH_MALA);
      const dish = r.chance(0.7) ? ['麻辣烫', '마라탕'] : ['羊肉串', '양꼬치'];
      return { main: `${nz}${dish[0]}`, sub: `${nk} ${dish[1]}`, script: 'zhS', flavor: 'zh' };
    }
    case 'vietnamese': return { main: `Phở ${p(VI_NAME)}`, sub: '베트남 쌀국수', script: 'latin', flavor: 'vi' };
    case 'thai': { const [t, l] = p(TH); return { main: t, sub: `${l} · 태국 음식`, script: 'th', flavor: 'th' }; }
    case 'massage': { const [t] = p(TH); return { main: `${p(['타이', '정통 타이', '스파'])}마사지`, sub: t, script: 'ko', flavor: 'th' }; }
    case 'italian':
    case 'pizza': return { main: `${p(cat === 'pizza' ? ['Pizzeria', 'Pizza'] : ['Trattoria', 'Osteria', 'Cucina'])} ${p(IT_NAME)}`, sub: p(['화덕피자 · 파스타', 'PIZZA · PASTA · VINO', '이탈리안 레스토랑']), script: 'latin', flavor: 'it' };
    case 'mexican': return { main: `${p(['Taquería', 'Tacos'])} ${p(MX_NAME)}`, sub: '타코 · 부리또 · 나초', script: 'latin', flavor: 'mx' };
    case 'indian': return la(p(['NAMASTE', 'TAJ CURRY', 'INDIA GATE', 'MASALA']), '인도 커리 · 난 · 탄두리');
    case 'burger': return r.chance(0.6) ? la(`${p(EN)} Burger`, 'HANDMADE BURGER') : ko(`${tr(r)[1]}버거`, '수제버거');
    case 'western': return la(`${p(EN)} ${p(['Bistro', 'Kitchen', 'Dining', 'Table'])}`);
    case 'cafe':
    case 'dessert':
    case 'icecream': {
      const k = r();
      const word = cat === 'dessert' ? p(['Bake', 'Sweets', 'Cake', 'Dessert']) : cat === 'icecream' ? 'Gelato' : p(['Coffee', 'Coffee', 'Roasters', 'Cafe']);
      if (k < 0.55) return la(r.chance(0.5) ? `${p(EN)} ${word}` : p(EN));
      if (k < 0.8) return ko(`카페 ${p(KO_SOFT)}`);
      return ko(`${p(KO_SOFT)}${p(['커피', '다방', '제과'])}`);
    }
    case 'bakery':
      if (r.chance(0.3)) return { main: `Boulangerie ${p(FR_NAME)}`, sub: '베이커리', script: 'latin', flavor: 'fr' };
      return r.chance(0.5) ? ko(`${p([...KO_SOFT, ...K_SHOP.slice(0, 10)])}${p(['베이커리', '제과', '빵집'])}`) : la(`${p(EN)} Bakery`);
    case 'bar': return la(p([`${p(EN)} Bar`, `Bar ${p(EN)}`, `${p(EN)} Pub`, `${p(EN)} Lounge`, `LP Bar ${p(EN)}`]));
    case 'club': return la(r.chance(0.5) ? `Club ${p(EN)}` : p(EN).toUpperCase());
    case 'karaoke': return ko(`${p(TR_FUN)}${p(['노래연습장', '노래방', '노래타운'])}`);
    case 'coinkaraoke': return ko(`${p(TR_FUN)}${p(['코인노래방', '코인노래연습장'])}`);
    case 'pc': return ko(`${p(TR_FUN)}${p(['PC방', 'PC방', ' PC CAFE', 'PC'])}`);
    case 'billiards': return ko(`${p([...TR_FUN, ...K_SHOP.slice(0, 8)])}${p(['당구장', '당구클럽'])}`);
    case 'arcade': return ko(r.chance(0.5) ? `${p(TR_FUN)}${p(['게임랜드', '게임센터', '오락실'])}` : `인형뽑기 ${p(TR_FUN)}`);
    case 'roomcafe': return ko(`${tr(r)[1]} 룸카페`);
    case 'manga': return ko(`${p([...KO_SOFT, ...TR_FUN])} 만화카페`);
    case 'boardgame': return ko(`${tr(r)[1]} 보드게임카페`);
    case 'escape': return ko(`${tr(r)[1]} 방탈출`);
    case 'hair': {
      const k = r();
      if (k < 0.3) return ko(`${tr(r)[1]}헤어`, 'HAIR SALON');
      if (k < 0.5) return ko(`헤어${tr(r)[1]}`);
      if (k < 0.7) return ko(`${p(['장미', '명동', '행복', '미소', '청담', '사랑', '보라', '단골'])}미용실`);
      if (k < 0.85) return ko(`${p(['지수', '민지', '수진', '현아', '은영', '준호', '태민', '하린'])} 헤어`, 'hair studio');
      return la(`${p(EN)} hair`, 'HAIR SALON');
    }
    case 'nail': return r.chance(0.6) ? ko(`${tr(r)[1]}네일`, 'NAIL & LASH') : la(`${p(EN)} Nail`);
    case 'cosmetics': return la(`${p(EN)} ${p(['Beauty', 'Cosmetics', 'Skin'])}`);
    case 'clinic': {
      const dept = p(['내과', '이비인후과', '피부과', '정형외과', '소아청소년과', '안과', '가정의학과', '재활의학과', '한의원', '비뇨의학과']);
      const name = r.chance(0.4) ? `${p(PLACE)}${p(K_MED)}${dept}` : `${p(K_MED)}${dept}`;
      return ko(dept === '한의원' || r.chance(0.5) ? name : `${name}의원`);
    }
    case 'dentist': return ko(r.chance(0.4) ? `${p(PLACE)}${p(K_MED)}치과` : `${p(K_MED)}치과의원`);
    case 'pharmacy': return ko(`${p([...K_MED, ...PLACE, '사랑', '늘봄', '건강'])}약국`);
    case 'optician': return ko(`${p(['밝은', '맑은', '으뜸', ...PLACE])}안경`);
    case 'realestate': {
      const k = r();
      if (k < 0.4) return ko(`${p(PLACE)}공인중개사사무소`);
      if (k < 0.75) return ko(`${p(K_SHOP)}부동산`);
      return ko(`${p([...PLACE, ...K_SHOP])} 공인중개사`);
    }
    case 'academy': {
      const subj = p(['수학학원', '수학', '영어학원', '영어', '입시학원', '국어', '논술', '미술학원', '코딩학원']);
      return ko(r.chance(0.2) ? `${tr(r)[1]} 잉글리쉬` : `${p(ACADEMY)}${subj}`);
    }
    case 'music_academy': return ko(r.chance(0.5) ? `${tr(r)[1]}${p(['실용음악학원', '실용음악', ' 보컬', ' 드럼'])}` : `${tr(r)[1]} ${p(['댄스', '댄스스튜디오', '댄스아카데미'])}`);
    case 'pilates': return r.chance(0.7) ? ko(`${tr(r)[1]}${p(['필라테스', '요가', '휘트니스', ' PT'])}`) : la(`${p(EN)} ${p(['GYM', 'PILATES', 'FITNESS'])}`);
    case 'studio': return ko(r.chance(0.5) ? `${tr(r)[1]} ${p(['스튜디오', '녹음실', '합주실', '연습실'])}` : `셀프사진관 ${tr(r)[1]}`);
    case 'photo': return ko(r.chance(0.5) ? `${p(K_SHOP)}사진관` : `${tr(r)[1]} 포토`);
    case 'guesthouse': return la(`${p(EN)} ${p(['Guesthouse', 'Hostel', 'Stay'])}`);
    case 'hotel': return ko(r.chance(0.5) ? `호텔 ${tr(r)[1]}` : `${tr(r)[1]}${p(['모텔', '호텔'])}`);
    case 'clothes': return la(r.chance(0.6) ? p(EN) : `${p(EN)} ${p(['Store', 'Select', 'Studio', 'Shop'])}`);
    case 'vintage': return r.chance(0.7) ? la(`${p(EN)} Vintage`) : ko(`${p(HERE.vintage)}구제`);
    case 'shoes': return la(`${p(EN)} ${p(['Shoes', 'Sneakers'])}`);
    case 'mart': return ko(`${p(K_SHOP)}${p(['마트', '슈퍼', '식자재마트', '할인마트'])}`);
    case 'gift': return r.chance(0.5) ? la(`${p(EN)} ${p(['Shop', 'Object', 'Goods'])}`) : ko(`${p(KO_SOFT)} 소품샵`);
    case 'stationery': return ko(`${p(K_SHOP)}${p(['문구', '문구센터', '팬시'])}`);
    case 'books': return r.chance(0.5) ? ko(`책방 ${p(KO_SOFT)}`) : la(`${p(EN)} Books`);
    case 'music': return ko(`${p(TR_FUN)}${p(['악기', '뮤직', '기타'])}`);
    case 'liquor': return la(`${p(EN)} ${p(['Wine', 'Bottle Shop', 'Liquor'])}`);
    case 'tattoo': return la(`${p(EN)} ${p(['Tattoo', 'Ink'])}`);
    case 'art_academy': {
      const k = r();
      if (k < 0.45) return ko(`${p(ACADEMY)}미술학원`, p(['입시미술 전문', '홍예대 실기 전문']));
      if (k < 0.75) return ko(`${p(['창조의', '선과', '그리는', '색채', '아침', '소묘', '화실'])}${p(['아틀리에', '화실', '미술학원', '디자인학원'])}`);
      return ko(`${tr(r)[1]} ${p(['입시미술', '디자인 아카데미', '드로잉'])}`);
    }
    case 'artshop': return ko(`${p([...K_SHOP, ...HERE.art])}${p(['화방', '화방', '화구', '미술재료'])}`);
    case 'livehall': return la(p([`Club ${p(EN)}`, `${p(EN)} Live`, `${p(EN)} Hall`, `Live Club ${p(EN)}`, `${p(EN)} Stage`]));
    case 'photobooth': return r.chance(0.5) ? ko(`${p(KO_SOFT)}${p(['네컷', '필름', '포토'])}`) : la(`${p(EN)} ${p(['Film', 'Photo', 'Cut'])}`);
    case 'tarot': return ko(`${p([...KO_SOFT, '달빛', '별자리', '고양이'])} ${p(['타로', '타로카페', '사주타로'])}`);
    case 'toy': return r.chance(0.5) ? ko(`${p(TR_FUN)}${p(['토이', '피규어', '가챠샵', '굿즈샵'])}`) : la(`${p(EN)} ${p(['Toys', 'Figure', 'Gacha'])}`);
    case 'record': return la(`${p(EN)} ${p(['Records', 'Vinyl', 'Music'])}`);
    case 'dance': {
      const k = r();
      if (k < 0.5) return ko(`${tr(r)[1]} ${p(['댄스스튜디오', '댄스학원', '댄스아카데미'])}`);
      if (k < 0.75) return ko(`${tr(r)[1]} ${p(['살사', '탱고', '스윙', '폴댄스', '발레'])}`);
      return ko(`${tr(r)[1]}${p(['연기학원', ' 연기뮤지컬학원'])}`);
    }
    case 'flower': return r.chance(0.5) ? ko(`${p(KO_SOFT)}${p(['꽃집', '플라워', '화원'])}`) : la(`${p(EN)} ${p(['Flower', 'Fleur', 'Garden'])}`);
    case 'laundry': return ko(r.chance(0.6) ? `${p(K_SHOP)}${p(['세탁', '세탁소'])}` : `${tr(r)[1]} 코인빨래방`);
    case 'phone': return ko(`${p(TR_FUN)}${p(['모바일', '텔레콤', '폰'])}`);
    case 'print': return ko(`${p([...K_SHOP.slice(0, 10), ...PLACE, '대한', '삼화', '동양', '신흥'])}${p(['인쇄', '인쇄사', '기획', '프린팅', '문화사', '출력센터'])}`);
    case 'jewelry': return ko(`${p(['금강', '황금', '로얄', '귀빈', '한성', '보령', ...PLACE])}${p(['당', '사', ' 주얼리', '귀금속', '금은방', ' 시계보석'])}`);
    case 'travel': return ko(`${p(['세계로', '하늘', '온누리', '코리아', '한라', '백두', '파란', ...PLACE])}${p(['여행사', '투어', '관광', '항공여행'])}`);
    case 'fabric': return ko(`${p([...K_SHOP.slice(0, 10), '남대문', '서울', '삼화'])}${p(['직물', '상사', '원단', '부자재', '실크'])}`);
    case 'bag': return r.chance(0.5) ? la(`${p(EN)} ${p(['Bag', 'Leather', 'Collection'])}`) : ko(`${p(K_SHOP)}${p(['가방', '피혁', '잡화'])}`);
    case 'kitchen': return ko(`${p([...K_SHOP.slice(0, 12), '남대문', '서울', '동양'])}${p(['주방', '그릇', '상회', '주방백화점'])}`);
    case 'lighting': return ko(`${p([...K_SHOP.slice(0, 10), '을지', '서울', '태양', '샛별'])}${p(['조명', '전기', '라이팅', '조명백화점'])}`);
    case 'tools': return ko(`${p([...K_SHOP.slice(0, 10), '을지', '청계', '대한', '동양'])}${p(['공구', '철물', '종합상사', '베어링'])}`);
    case 'exchange': return r.chance(0.5) ? la('MONEY EXCHANGE', '환전') : ko(`${p(PLACE)}환전소`, 'EXCHANGE');
    case 'souvenir': return r.chance(0.5) ? la(`${p(['Seoul', 'Korea', 'Hanbit', 'Arirang'])} ${p(['Souvenir', 'Gift', 'Mart'])}`) : ko(`${p(['아리랑', '한국', '서울', '고려'])}${p(['기념품', '특산품', '인삼', '토산품'])}`);
    case 'church': return ko(`${p([...HERE.church, '사랑의', '은혜', '새생명', '소망'])}교회`);
    case 'bank': return ko(`${p(['새봄', '한울', '누리'])}은행`);
    default: return ko(`${p(K_SHOP)}상회`);
  }
}

// Short names for projecting signs and tenant directories.
const SHORT = {
  restaurant: ['식당', '한식', '기사식당'], korean: ['국밥', '해장국'], baekban: ['백반'], gukbap: ['국밥'], snack: ['분식', '김밥'], tteokbokki: ['떡볶이'],
  chicken: ['치킨', '통닭'], bbq: ['고기', '삼겹살', '갈비', '곱창'], hof: ['호프', '생맥주'], pocha: ['포차'], bar: ['BAR', 'PUB'], club: ['CLUB'],
  karaoke: ['노래방', '노래연습장'], coinkaraoke: ['코인노래방'], pc: ['PC방', 'PC'], billiards: ['당구장', '당구클럽'], arcade: ['오락실', '게임장'],
  roomcafe: ['룸카페'], manga: ['만화카페'], boardgame: ['보드게임'], escape: ['방탈출'], hair: ['헤어', '미용실'], nail: ['네일'], cafe: ['CAFE', '카페', 'COFFEE'],
  clinic: ['내과', '의원', '피부과', '한의원', '정형외과'], dentist: ['치과'], pharmacy: ['약국'], realestate: ['부동산'], academy: ['학원', '수학', '영어'],
  music_academy: ['실용음악', '보컬', '댄스'], pilates: ['필라테스', '요가', '헬스'], studio: ['스튜디오', '연습실'], hotel: ['HOTEL', '모텔'], photo: ['사진관'],
  massage: ['마사지'], laundry: ['세탁'], mart: ['마트', '슈퍼'],
  art_academy: ['미술학원', '입시미술', '화실'], artshop: ['화방'], livehall: ['LIVE', 'LIVE CLUB'], photobooth: ['포토', '네컷'], tarot: ['타로', '사주'],
  toy: ['피규어', '가챠'], record: ['LP', 'RECORDS'], dance: ['댄스', '댄스학원', '연기학원'], flower: ['꽃집'], tattoo: ['TATTOO'], vintage: ['구제', 'VINTAGE'],
  guesthouse: ['GUESTHOUSE', 'HOSTEL'],
  print: ['인쇄', '출력'], jewelry: ['귀금속', '금은방'], travel: ['여행사', 'TOUR'], fabric: ['원단'], bag: ['가방'], kitchen: ['주방', '그릇'], lighting: ['조명'],
  tools: ['공구', '철물'], exchange: ['환전', 'EXCHANGE'], souvenir: ['기념품', 'GIFT'],
};

export function shortName(cat, r) {
  const pre = {
    karaoke: TR_FUN, coinkaraoke: TR_FUN, pc: TR_FUN, billiards: TR_FUN, arcade: TR_FUN, hair: TR.map((t) => t[1]), nail: TR.map((t) => t[1]),
    clinic: K_MED, dentist: K_MED, pharmacy: K_MED, realestate: K_SHOP, academy: ACADEMY, mart: K_SHOP, laundry: K_SHOP,
  }[cat];
  const w = r.pick(SHORT[cat] || SHORT.restaurant);
  if (pre && !isLatin(w) && r.chance(0.6)) {
    const p = r.pick(pre);
    if ([...(p + w)].length <= 6) return p + w;
  }
  return w;
}

// ---------------------------------------------------------------- fonts
export const FONTS = {
  gothic: ['900 Noto Sans KR', '900 Gothic A1', '800 Gothic A1', 'Black Han Sans', 'Do Hyeon', '700 Noto Sans KR'],
  headline: ['Black Han Sans', 'Do Hyeon', '900 Noto Sans KR', '900 Gothic A1'],
  round: ['Jua', '700 Sunflower', '700 Dongle', 'Gowun Dodum'],
  serif: ['900 Noto Serif KR', 'Song Myung', '800 Nanum Myeongjo', '700 Gowun Batang', '800 Hahmlet'],
  brush: ['Nanum Brush Script', 'East Sea Dokdo', 'Yeon Sung', 'Dokdo'],
  hand: ['Nanum Pen Script', '700 Gaegu', 'Hi Melody'],
  retro: ['Gugi', 'Orbit'],
  enBold: ['Bebas Neue', '700 Oswald', 'Anton', 'Archivo Black', '800 Montserrat', 'Bungee'],
  enScript: ['Pacifico', 'Lobster', 'Great Vibes'],
  enSerif: ['700 Playfair Display', 'Abril Fatface', '500 Playfair Display'],
  enNeon: ['Monoton', 'Righteous', 'Pacifico', 'Permanent Marker', 'Lobster'],
  enMin: ['500 Montserrat', '300 Oswald', '400 Playfair Display', '600 Montserrat'],
  jaBrush: ['Yuji Syuku', 'Yuji Boku'],
  jaMincho: ['800 Shippori Mincho', '900 Noto Serif JP', 'Zen Antique'],
  jaGothic: ['900 Noto Sans JP', 'Dela Gothic One', 'RocknRoll One', 'Kosugi Maru'],
  zhT: ['900 Noto Serif TC', '700 LXGW WenKai TC', '900 Noto Sans TC'],
  zhS: ['Ma Shan Zheng', 'ZCOOL XiaoWei', '900 Noto Serif SC'],
  th: ['700 Kanit', 'Sriracha', '700 Noto Sans Thai'],
};
export const EMOJI = 'Noto Emoji';
// Fallback chain per script (glyphs missing from a display font).
export const FALLBACK = {
  ko: ['Noto Sans KR'],
  latin: ['Noto Sans KR'],
  ja: ['Noto Sans JP', 'Noto Sans KR'],
  zhT: ['Noto Serif TC', 'Noto Sans KR'],
  zhS: ['Noto Serif SC', 'Noto Sans KR'],
  th: ['Noto Sans Thai', 'Noto Sans KR'],
};

// Korean font families per vibe (weights of groups).
const VIBE_FONTS = {
  trad: [['gothic', 35], ['headline', 15], ['brush', 30], ['serif', 20]],
  snack: [['headline', 45], ['gothic', 25], ['round', 25], ['brush', 5]],
  night: [['headline', 45], ['gothic', 35], ['retro', 20]],
  pro: [['gothic', 80], ['serif', 12], ['headline', 8]],
  beauty: [['serif', 40], ['gothic', 40], ['round', 20]],
  cafe: [['round', 30], ['serif', 30], ['hand', 25], ['gothic', 15]],
  latin: [['gothic', 70], ['serif', 30]],
};

function weighted(r, list) {
  const total = list.reduce((s, x) => s + x[1], 0);
  let v = r() * total;
  for (const [k, w] of list) if ((v -= w) < 0) return k;
  return list[0][0];
}

function koFont(r, vibe) {
  return r.pick(FONTS[weighted(r, VIBE_FONTS[vibe] || VIBE_FONTS.pro)]);
}
function latinFont(r, vibe) {
  if (vibe === 'cafe' || vibe === 'beauty') return r.pick(FONTS[weighted(r, [['enSerif', 35], ['enMin', 30], ['enScript', 25], ['enBold', 10]])]);
  return r.pick(FONTS[weighted(r, [['enBold', 50], ['enSerif', 20], ['enMin', 20], ['enScript', 10]])]);
}

// ---------------------------------------------------------------- colors
const FLEX = [
  ['#D7191C', '#FFFFFF', '#FFE14D'], ['#B5121B', '#FFE14D', '#FFFFFF'], ['#FFD200', '#C8102E', '#111111'],
  ['#FFD200', '#111111', '#C8102E'], ['#00843D', '#FFFFFF', '#FFE14D'], ['#0055A5', '#FFFFFF', '#FFE14D'],
  ['#1B2A5B', '#FFFFFF', '#F5C518'], ['#111111', '#FFD200', '#FFFFFF'], ['#111111', '#FFFFFF', '#E8272C'],
  ['#F5F5F0', '#C8102E', '#1B2A5B'], ['#F5F5F0', '#0055A5', '#D7191C'], ['#F5F5F0', '#111111', '#00843D'],
  ['#F07F1A', '#FFFFFF', '#5A2A0A'], ['#6B3E26', '#F3E6C4', '#FFD200'], ['#009B9B', '#FFFFFF', '#FFE14D'],
  ['#7A1F2B', '#F3E6C4', '#FFD200'], ['#F3E6C4', '#6B3E26', '#B5121B'], ['#2E7D32', '#FFF8E1', '#FFCA28'], ['#FFFFFF', '#E65100', '#4E342E'],
];
const NIGHT = [
  ['#1B2A5B', '#FFFFFF', '#F5C518'], ['#111111', '#FFD200', '#FFFFFF'], ['#6A2C91', '#FFFFFF', '#FFD200'], ['#D7191C', '#FFFFFF', '#FFE14D'],
  ['#0055A5', '#FFFFFF', '#FFE14D'], ['#E85A9B', '#FFFFFF', '#5B1A3A'], ['#263238', '#80DEEA', '#FFFFFF'], ['#009B9B', '#FFFFFF', '#FFE14D'],
];
const PRO = [
  ['#FFFFFF', '#0B4EA2', '#00843D'], ['#FFFFFF', '#00843D', '#0B4EA2'], ['#0B4EA2', '#FFFFFF', '#9BD3F5'],
  ['#00843D', '#FFFFFF', '#E8F5E9'], ['#F5F5F0', '#1B2A5B', '#D7191C'], ['#1B2A5B', '#FFFFFF', '#FFD200'],
  ['#FFFFFF', '#5B2C83', '#00A0B0'], ['#00A0B0', '#FFFFFF', '#FFFFFF'],
];
const GALVA = [
  ['#2B2B2B', '#EDE7D9'], ['#151515', '#D4AF37'], ['#F2F2EE', '#222222'], ['#5C4033', '#F3E6C4'], ['#1F2A44', '#E8E2D0'],
  ['#3A3F44', '#FFFFFF'], ['#9AA0A6', '#111111'], ['#E9E2D3', '#3B2F2F'], ['#0E3B2E', '#E8D9B5'], ['#6E1E1E', '#F3E6C4'],
];
const CHANNEL = ['#FFFFFF', '#FFFFFF', '#FFD200', '#E8272C', '#1E88E5', '#43A047', '#FF7043', '#111111', '#F5E6C8'];
const NEON = ['#FF4FA3', '#3FE0FF', '#FFE14D', '#FF3B30', '#B266FF', '#4CFF7A', '#FFF1DC', '#FF8A3D'];
const SHEET = ['#FFFFFF', '#FFFFFF', '#FFD200', '#2F6FD6', '#D7191C', '#18A558', '#FF8A00'];
const BOX_ALU = '#A7ABB0';

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  const c = [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- designs
// Construction types seen on Korean streets (weights per trade vibe):
//   flex    : printed, internally lit light box (most common, older shops)
//   galva   : painted / brushed metal panel with 3D letters (갈바 + 입체문자)
//   channel : individual LED channel letters on the wall or on a raceway
//   neon    : neon tubes (bars)
//   sheet   : cut-vinyl lettering on upper-floor windows
const STYLE_W = {
  fascia: {
    trad: [['flex', 50], ['galva', 30], ['channel', 20]],
    snack: [['flex', 68], ['channel', 20], ['galva', 12]],
    night: [['flex', 45], ['channel', 28], ['neon', 15], ['galva', 12]],
    pro: [['flex', 52], ['channel', 26], ['galva', 22]],
    beauty: [['galva', 42], ['channel', 40], ['flex', 18]],
    cafe: [['galva', 46], ['channel', 38], ['flex', 10], ['neon', 6]],
    latin: [['galva', 38], ['channel', 34], ['neon', 14], ['flex', 14]],
  },
  // Upper-floor panels sit on the band between floors; window lettering is
  // its own request kind ('sheet', placed on the glass by the datatool).
  upper: {
    trad: [['flex', 85], ['galva', 15]],
    snack: [['flex', 90], ['channel', 10]],
    night: [['flex', 75], ['neon', 12], ['channel', 13]],
    pro: [['flex', 80], ['channel', 12], ['galva', 8]],
    beauty: [['flex', 45], ['channel', 35], ['galva', 20]],
    cafe: [['flex', 30], ['channel', 40], ['galva', 30]],
    latin: [['flex', 30], ['channel', 40], ['neon', 15], ['galva', 15]],
  },
};

const SUBS_KO = ['포장 · 배달', '24시', '연중무휴', '홍대점', '본점', '2호점', '단체석 완비', '예약 환영', '주차 가능'];
// Seal stamps on traditional Korean restaurants (낙관 style).
const SEAL_TXT = ['元祖', '本家', '名家', '味', '福', '眞味', '家', '正直', '一品', '老鋪', '手製', '傳統'];
// Storefront cladding colours (aluminium composite panels around the glass).
const CLAD = ['#F2F2EF', '#E4E4E1', '#2B2E33', '#3A3F44', '#1F2226', '#8A8F94', '#5C4033', '#C9C3B6'];

function emblemFor(icon, pal) {
  const eb = pal[2] && pal[2] !== pal[0] ? pal[2] : '#FFFFFF';
  return { type: 'badge', glyph: icon, bg: eb, fg: pal[1] === eb ? pal[0] : pal[1], ring: pal[1] === eb ? pal[0] : pal[1] };
}

const initial = (t) => {
  const s = t.replace(/^(카페|cafe|Cafe|The|THE)\s+/, '').trim();
  return isLatin(s) ? s[0].toUpperCase() : [...s][0];
};

// Logo mark for a shop: a symbol beside the name instead of plain text only.
// fg/bg are the colours it sits on (sign face colour, letter colour).
function markFor(r, cat, name, latin, face, ink, accent) {
  const info = CAT[cat] || CAT.restaurant;
  const icon = info.i.length ? r.pick(info.i) : null;
  const v = info.v;
  const k = r();
  const acc = accent && accent !== face ? accent : ink;
  if (v === 'trad' && k < 0.4) return { type: 'seal', text: r.pick(SEAL_TXT), bg: '#B5121B', fg: '#FFF4E6' };
  if (latin && k < 0.45) return { type: 'mono', letter: initial(name), shape: r.pick(['circle', 'circle', 'hex', 'shield', 'diamond', 'ring2']), fg: ink, font: r.pick(['700 Playfair Display', 'Abril Fatface', '800 Montserrat', 'Archivo Black', 'Pacifico']) };
  if (!icon) return null;
  if (v === 'pro') return r.chance(0.6) ? { type: 'tile', glyph: icon, bg: acc, fg: face } : { type: 'mono', letter: initial(name), shape: r.pick(['circle', 'hex']), fg: ink, font: '900 Noto Sans KR' };
  if (v === 'night') return r.chance(0.5) ? { type: 'tile', glyph: icon, bg: acc, fg: face } : { type: 'picto', glyph: icon, fg: acc };
  if (v === 'cafe' || v === 'beauty') return r.pick([{ type: 'picto', glyph: icon, fg: ink }, { type: 'badge', glyph: icon, bg: face, fg: ink, ring: ink }, { type: 'roundel', glyph: icon, bg: face, fg: ink, ring: ink, ringText: (latin ? name.toUpperCase() : '') }]);
  return r.pick([{ type: 'badge', glyph: icon, bg: acc === ink ? '#FFFFFF' : acc, fg: acc === ink ? face : ink, ring: ink }, { type: 'tile', glyph: icon, bg: acc, fg: face }, { type: 'picto', glyph: icon, fg: acc }]);
}

function pills(r, pal) {
  return r.chance(0.35) ? (pal[2] && pal[2] !== pal[0] ? pal[2] : shade(pal[0], 0.7)) : null;
}

export function makeDesign(req, index) {
  const r = rng(req.s ^ (index * 2654435761));
  const kind = req.k;
  const cat = req.c === 'brand' ? 'brand' : CAT[req.c] ? req.c : 'restaurant';
  const info = CAT[cat] || CAT.restaurant;
  const d = { i: index, kind, cat, w: req.w, h: req.h, sub: [], mark: null, off: 0, box: null, fb: 'ko' };

  if (kind === 'board') return boardDesign(req, r, d);
  if (kind === 'banner') return bannerDesign(r, d);
  if (kind === 'stack') return stackDesign(req, r, d);
  if (kind === 'decal') return decalDesign(req, r, d);
  if (kind === 'stand') return standDesign(req, r, d);
  if (kind === 'awning') return awningDesign(req, r, d);
  if (kind === 'disc') return discDesign(req, r, d);
  if (kind === 'band') return bandDesign(req, r, d);
  if (kind === 'cross') return crossDesign(d);
  if (cat === 'church' && kind !== 'vert') return churchDesign(req, r, d);
  if (kind === 'exit') {
    // Generic metro exit sign (no operator logo): number tile + 출구.
    Object.assign(d, { style: 'exit', text: `${req.t} 출구`, no: req.t, glow: 'face', box: { color: '#2A2E36', depth: 0.12 } });
    return d;
  }
  if (cat === 'brand') return brandDesign(req, r, d);
  if (kind === 'vert') return vertDesign(r, d, info.v, null);

  const nm = makeName(cat, r);
  d.text = nm.sub ? `${nm.main} ${nm.sub}` : nm.main;
  d.fb = nm.script;
  const icon = info.i.length ? r.pick(info.i) : null;
  const menu = info.m.length ? r.pick(info.m) : null;
  const upper = kind === 'upper' || kind === 'sheet';

  // Foreign-origin shops follow their own sign traditions.
  if (nm.flavor === 'ja') return japaneseDesign(r, d, nm, icon, upper);
  if (nm.flavor === 'zhk') return koChineseDesign(r, d, nm, menu, upper);
  if (nm.flavor === 'zh') return chineseDesign(r, d, nm, upper);
  if (['vi', 'th', 'it', 'fr', 'mx'].includes(nm.flavor)) return worldDesign(r, d, nm, icon, upper);

  const latin = nm.script === 'latin';
  // Latin-named shops in Korean trades (e.g. a hair salon) keep their trade's look.
  const vibe = latin && !['night', 'trad', 'snack', 'pro', 'beauty', 'cafe'].includes(info.v) ? 'latin' : info.v;
  const style = kind === 'sheet' ? 'sheet' : weighted(r, (STYLE_W[upper ? 'upper' : 'fascia'][vibe]) || STYLE_W.fascia.pro);
  d.style = style;
  const mainFont = latin ? latinFont(r, vibe) : koFont(r, info.v);

  if (style === 'flex') {
    const pal = r.pick(info.v === 'pro' ? PRO : info.v === 'night' ? NIGHT : FLEX);
    d.bg = { type: weighted(r, [['solid', 45], ['vgrad', 25], ['band', 20], ['panel', 10]]), c1: pal[0], c2: r.chance(0.5) ? shade(pal[0], 0.78) : pal[2] };
    d.main = { text: nm.main, font: mainFont, color: pal[1], stroke: r.chance(0.3) ? shade(pal[0], 0.45) : null, shadow: r.chance(0.3) };
    if (r.chance(info.v === 'pro' ? 0.5 : 0.62)) d.mark = markFor(r, cat, nm.main, latin, pal[0], pal[1], pal[2]);
    // Split face: a colour block at one end carrying the mark.
    if (d.mark && r.chance(0.3)) {
      const blk = pal[2] && pal[2] !== pal[0] ? pal[2] : shade(pal[0], 0.7);
      d.split = { c: blk, k: 1.35 };
      d.mark = markFor(r, cat, nm.main, latin, blk, pal[0] === blk ? pal[1] : pal[0], pal[1]);
    }
    const subs = [nm.sub || menu || r.pick(SUBS_KO), r.chance(0.6) ? phone(r) : r.pick(SUBS_KO)];
    const n = r.chance(0.78) ? (r.chance(0.5) ? 2 : 1) : 0;
    const pill = pills(r, pal);
    for (let k = 0; k < n; k++) d.sub.push({ text: subs[k], color: k === 0 ? pal[1] : pal[2] === pal[0] ? pal[1] : pal[2], font: r.pick(['700 Noto Sans KR', '500 Noto Sans KR', '700 Gothic A1']), pill: k === 1 && pill ? pill : null });
    d.layout = d.split ? r.pick(['right', 'below']) : r.pick(['right', 'below', 'right', 'band']);
    if (r.chance(0.22) && d.layout !== 'band') d.stripes = [{ c: pal[2] === pal[0] ? shade(pal[0], 0.6) : pal[2], t: 0.06 }];
    d.box = { color: r.chance(0.5) ? BOX_ALU : shade(pal[0], 0.55), depth: upper ? 0.16 : 0.22 };
    if (!upper && r.chance(0.2)) d.box.frame = r.pick(CLAD);
    d.glow = 'face';
  } else if (style === 'galva') {
    // Painted or brushed panel with raised letters (often back-lit or front-lit).
    const pal = r.pick(GALVA);
    const minimal = (info.v === 'cafe' || info.v === 'beauty' || latin) && r.chance(0.35);
    d.bg = minimal ? { type: 'panel', c1: r.pick(['#F4F2EC', '#FFFFFF', '#EDEAE3']) } : { type: weighted(r, [['brushed', 40], ['panel', 45], ['wood', 15]]), c1: pal[0] };
    if (d.bg.type === 'wood') d.bg.c1 = r.pick(['#8A5A33', '#A0703F', '#6B4426', '#C49A62']);
    const ink = minimal ? r.pick(['#1A1A1A', '#2B2B2B', '#3B2F2F', '#1F3A5F']) : d.bg.type === 'wood' ? r.pick(['#F3E6C4', '#1A1410', '#FFFFFF']) : pal[1];
    d.main = { text: nm.main, font: mainFont, color: ink, metal: !minimal && r.chance(0.45), spacing: latin ? r.int(2, 10) : r.int(0, 4) };
    d.main.extrude = { k: minimal ? 0.03 : 0.05, color: shade(ink === '#FFFFFF' || ink === '#F3E6C4' ? '#9A9A96' : ink, 0.55) };
    if (!minimal && r.chance(0.3)) d.main.halo = r.pick(['#FFF4D6', '#FFFFFF', '#CFE8FF']);
    const sub = nm.sub || (latin ? r.pick(['since ' + r.int(1998, 2023), 'EST. ' + r.int(2005, 2023), menu || '']) : menu);
    if (sub && r.chance(0.6)) d.sub.push({ text: sub, color: ink, font: isLatin(sub) ? r.pick(FONTS.enMin) : '500 Noto Sans KR', spacing: 4 });
    if (r.chance(minimal ? 0.75 : 0.55)) d.mark = markFor(r, cat, nm.main, latin, d.bg.c1, ink, null);
    d.layout = r.pick(['below', 'center', 'center']);
    d.box = { color: d.bg.type === 'wood' ? '#4A3020' : d.bg.c1, depth: 0.08 };
    if (!upper && r.chance(0.4)) d.box.frame = minimal ? r.pick(['#F2F2EF', '#2B2E33', '#E4E4E1']) : r.pick(CLAD);
    d.glow = d.main.halo ? 'halo' : r.chance(0.4) ? 'letters' : 'none';
  } else if (style === 'channel') {
    // LED channel letters: coloured faces, deep returns, optional raceway.
    const col = r.pick(CHANNEL);
    d.bg = { type: 'none' };
    const ret = col === '#111111' ? '#4A4A4A' : col === '#FFFFFF' ? '#9C9C9C' : shade(col, 0.5);
    d.main = { text: nm.main, font: mainFont, color: col, stroke: shade(ret, 0.8), strokeW: 0.02, extrude: { k: 0.05, color: ret } };
    d.raceway = r.chance(0.45) ? r.pick(['#2B2B2B', '#8A8F94', '#D9D4C7', shade(col, 0.4)]) : null;
    if (nm.sub && r.chance(0.5)) d.sub.push({ text: nm.sub, color: col, font: isLatin(nm.sub) ? r.pick(FONTS.enMin) : '700 Noto Sans KR' });
    if (r.chance(0.45)) {
      const mk = markFor(r, cat, nm.main, latin, lum(col) > 0.6 ? '#1A1A1A' : '#FFFFFF', col, null);
      // Cut-out marks must be solid shapes (no see-through holes on the wall).
      if (mk && mk.type !== 'picto') mk.solid = true;
      d.mark = mk;
    }
    d.layout = d.sub.length ? 'below' : 'center';
    d.off = 0.14;
    d.glow = 'letters';
  } else if (style === 'neon') {
    const tube = r.pick(NEON);
    d.bg = r.chance(0.6) ? { type: 'solid', c1: r.pick(['#0B0B10', '#111317', '#1A0E14', '#0E1418']) } : { type: 'none' };
    d.main = { text: nm.main, font: latin ? r.pick(FONTS.enNeon) : r.pick([...FONTS.round, ...FONTS.headline]), color: tube, neon: true };
    if (latin && r.chance(0.4)) d.sub.push({ text: r.pick(['OPEN', 'BAR', 'LIVE', 'PUB']), color: r.pick(NEON), font: r.pick(FONTS.enNeon), neon: true });
    if (icon && r.chance(0.4)) d.mark = { type: 'neon', glyph: icon, fg: r.pick(NEON) };
    d.layout = 'center';
    d.box = d.bg.type === 'none' ? null : { color: d.bg.c1, depth: 0.05 };
    d.off = d.bg.type === 'none' ? 0.16 : 0.08;
    d.glow = 'letters';
  } else {
    // Window lettering (cut vinyl) on upper floors.
    const col = r.pick(SHEET);
    d.bg = { type: 'none' };
    d.main = { text: nm.main, font: latin ? r.pick(FONTS.enBold) : r.pick([...FONTS.gothic, ...FONTS.headline]), color: col, stroke: r.chance(0.4) ? '#1A1A1A' : null };
    if (r.chance(0.75)) d.sub.push({ text: r.chance(0.6) ? phone(r) : menu || phone(r), color: r.chance(0.5) ? col : '#FFFFFF', font: r.pick(['700 Noto Sans KR', 'Do Hyeon', 'Black Han Sans']) });
    if (r.chance(0.35)) d.floorTag = { text: `${(req.f || 1) + 1}F`, color: col };
    if (icon && r.chance(0.35)) d.mark = { type: 'picto', glyph: icon, fg: col };
    d.layout = r.pick(['below', 'right']);
    d.off = 0.22;
    d.glow = 'none';
  }
  return d;
}

// Japanese restaurants: dark noren-style boards with white brush lettering,
// natural wood boards with black brush, or red-on-white ramen boards; the
// Korean reading goes underneath in small type.
function japaneseDesign(r, d, nm, icon, upper) {
  const look = r.pick(['noren', 'wood', 'white', 'noren']);
  const pal = { noren: ['#1E2A44', '#F4EFE6', '#C8102E'], wood: ['#C9A46A', '#1A1410', '#8A1C1C'], white: ['#F4F1EA', '#B5121B', '#111111'] }[look];
  d.style = upper || look === 'white' ? 'flex' : 'galva';
  d.bg = { type: look === 'wood' ? 'wood' : look === 'noren' ? 'noren' : 'band', c1: pal[0], c2: pal[2] };
  d.main = { text: nm.main, font: r.pick(look === 'white' ? [...FONTS.jaGothic, ...FONTS.jaBrush] : [...FONTS.jaBrush, ...FONTS.jaMincho]), color: pal[1] };
  d.sub.push({ text: nm.sub, color: pal[1], font: r.pick(['700 Noto Sans KR', '700 Noto Serif KR']) });
  if (r.chance(0.6)) {
    d.mark = icon && r.chance(0.5)
      ? { type: 'badge', glyph: icon === '🍣' || icon === '🍜' ? icon : '🍶', bg: '#B5121B', fg: '#F4EFE6', ring: '#F4EFE6' }
      : { type: 'seal', text: r.pick(['味', '本', '和', '亭', '旨']), bg: '#B5121B', fg: '#F4EFE6' };
  }
  d.layout = 'below';
  d.fb = 'ja';
  d.box = { color: look === 'wood' ? '#5A3E22' : shade(pal[0], 0.6), depth: d.style === 'galva' ? 0.08 : 0.2 };
  if (!upper && r.chance(0.35)) d.box.frame = look === 'wood' ? '#3A2A1A' : '#1F2226';
  d.glow = d.style === 'galva' ? (r.chance(0.5) ? 'letters' : 'none') : 'face';
  return d;
}

// Korean-Chinese restaurants: red or yellow boards, Korean name with the
// hanja name beside or below, gold rules.
function koChineseDesign(r, d, nm, menu, upper) {
  const pal = r.pick([['#B5121B', '#FFD34D', '#FFD34D'], ['#B5121B', '#FFFFFF', '#FFD34D'], ['#FFD200', '#B5121B', '#B5121B'], ['#111111', '#FFD34D', '#B5121B']]);
  d.style = 'flex';
  d.bg = { type: 'band', c1: pal[0], c2: pal[2] };
  const hanjaBig = r.chance(0.35);
  d.main = { text: hanjaBig ? nm.sub : nm.main, font: hanjaBig ? r.pick(FONTS.zhT) : r.pick([...FONTS.headline, ...FONTS.serif]), color: pal[1], stroke: r.chance(0.3) ? shade(pal[0], 0.45) : null };
  d.fb = hanjaBig ? 'zhT' : 'ko';
  d.sub.push({ text: hanjaBig ? nm.main : nm.sub, color: pal[1], font: hanjaBig ? '700 Noto Sans KR' : r.pick(FONTS.zhT), fb: hanjaBig ? 'ko' : 'zhT' });
  if (menu && r.chance(0.6)) d.sub.push({ text: menu, color: pal[1], font: '700 Noto Sans KR' });
  if (r.chance(0.55)) d.mark = r.chance(0.5) ? { type: 'badge', glyph: '🥟', bg: pal[1], fg: pal[0], ring: pal[1] } : { type: 'seal', text: r.pick(['福', '龍', '囍', '中華']), bg: pal[1] === '#FFFFFF' ? '#FFD34D' : pal[1], fg: pal[0] };
  d.layout = r.pick(['right', 'below']);
  d.box = { color: shade(pal[0], 0.55), depth: upper ? 0.16 : 0.22 };
  d.glow = 'face';
  return d;
}

// Chinese-run mala / skewer shops: simplified characters dominate.
function chineseDesign(r, d, nm, upper) {
  const pal = r.pick([['#C8102E', '#FFE14D', '#111111'], ['#111111', '#FF3B30', '#FFD34D'], ['#FFD200', '#C8102E', '#111111']]);
  d.style = 'flex';
  d.bg = { type: r.chance(0.5) ? 'band' : 'solid', c1: pal[0], c2: pal[2] };
  d.main = { text: nm.main, font: r.pick(FONTS.zhS), color: pal[1] };
  d.sub.push({ text: nm.sub, color: pal[1], font: '900 Noto Sans KR' });
  if (r.chance(0.5)) d.mark = { type: 'badge', glyph: '🌶️', bg: pal[1], fg: pal[0], ring: pal[1] };
  d.layout = 'right';
  d.fb = 'zhS';
  d.box = { color: shade(pal[0], 0.55), depth: upper ? 0.16 : 0.22 };
  d.glow = 'face';
  return d;
}

// Vietnamese, Thai, Italian, French, Mexican: their own script and colours.
function worldDesign(r, d, nm, icon, upper) {
  const P = {
    vi: [['#0F6B3A', '#FFE14D', '#C8102E'], ['#FFF6E0', '#0F6B3A', '#C8102E']],
    th: [['#5B2C83', '#FFD34D', '#FFFFFF'], ['#1F4E3D', '#F5D27A', '#FFFFFF']],
    it: [['#F7F3EA', '#1F5E3B', '#C8102E'], ['#1F5E3B', '#F7F3EA', '#C8102E']],
    fr: [['#1F2A44', '#F3E6C4', '#C9A46A'], ['#F3E6C4', '#1F2A44', '#C9A46A']],
    mx: [['#FFB000', '#C8102E', '#00897B'], ['#00897B', '#FFFFFF', '#FFB000']],
  }[nm.flavor];
  const pal = r.pick(P);
  d.style = upper ? 'flex' : r.chance(0.5) ? 'flex' : 'galva';
  d.bg = { type: d.style === 'flex' ? r.pick(['band', 'solid']) : 'panel', c1: pal[0], c2: pal[2] };
  let font;
  if (nm.script === 'th') font = r.pick(FONTS.th);
  else if (nm.script === 'ko') font = r.pick(FONTS.headline);
  else if (nm.flavor === 'mx') font = r.pick(['Bungee', 'Lobster', 'Righteous']);
  else if (nm.flavor === 'vi') font = r.pick(['700 Montserrat', 'Lobster', '700 Playfair Display']);
  else font = r.pick([...FONTS.enSerif, ...FONTS.enScript]);
  d.main = { text: nm.main, font, color: pal[1] };
  if (d.style === 'galva') d.main.extrude = { k: 0.04, color: shade(pal[1], 0.55) };
  d.sub.push({ text: nm.sub, color: pal[1], font: /[฀-๿]/.test(nm.sub) ? '700 Kanit' : '700 Noto Sans KR', fb: /[฀-๿]/.test(nm.sub) ? 'th' : 'ko' });
  if (icon && r.chance(0.5)) d.mark = r.chance(0.5) ? emblemFor(icon, pal) : { type: 'mono', letter: initial(nm.main), shape: 'circle', fg: pal[1], font: '700 Playfair Display' };
  if (nm.flavor === 'it' && r.chance(0.5)) d.stripes = [{ c: '#1F5E3B', t: 0.05 }, { c: '#F7F3EA', t: 0.05 }, { c: '#C8102E', t: 0.05 }];
  d.layout = 'below';
  d.box = { color: shade(pal[0], 0.55), depth: d.style === 'galva' ? 0.06 : 0.2 };
  if (!upper && r.chance(0.3)) d.box.frame = r.pick(CLAD);
  d.glow = d.style === 'galva' ? 'letters' : 'face';
  return d;
}

// ---------------------------------------------------------------- brands
// Parody chains keep the real shop-front grammar: logo placement, panel
// colour, accent stripes and the cladding around the glass (brand-bible.md).
//   parts: wordmark pieces with their own colours; mark: logo symbol;
//   stripes: accent bands at the bottom of the fascia; frame: cladding colour.
const BRAND_STYLE = {
  // Current shop fronts (Commons photos, 2022): charcoal fascia, white GS + sky-blue 25,
  // sky-blue corner brackets with 'Lifestyle Platform'; bronze canopy under it.
  GG24: { bg: { type: 'panel', c1: '#2B2D31' }, parts: [['GG', '#FFFFFF'], ['24', '#3AB7EA']], font: 'Archivo Black', layout: 'gg', full: true, frame: '#2B2D31' },
  // Current CU fronts: purple fascia, 'Nice to CU' in white and a long lime bar; dark canopy.
  CUZ: { bg: { type: 'panel', c1: '#5F2B8A' }, parts: [['CUZ', '#FFFFFF']], font: 'Archivo Black', layout: 'cu', full: true, frame: '#3A3A3E' },
  // The real store's fascia: orange / green / red bands running the full width,
  // the logo in a white box in the middle.
  식스텐: { bg: { type: 'panel', c1: '#FFFFFF' }, parts: [['SIX-TEN', '#008C45']], font: 'Archivo Black', layout: 'bands7', bands: ['#F58220', '#008C45', '#E4002B'], mark: { type: 'six', fg: '#F58220', fg2: '#E4002B', text: 'SIX-TEN', ink: '#008C45' }, frame: '#F4F5F6' },
  스타덕스: { bg: { type: 'brushed', c1: '#25292C' }, parts: [['STARDUCKS', '#FFFFFF']], font: '700 Montserrat', spacing: 14, mark: { type: 'roundel', draw: 'duck', bg: '#00704A', fg: '#FFFFFF', ring: '#00704A', ringText: 'STARDUCKS', ringText2: 'COFFEE' }, frame: '#2A2F33', glow: 'letters' },
  기가커피: { bg: { type: 'panel', c1: '#FFD400' }, parts: [['GIGA COFFEE', '#2B1A10']], font: 'Archivo Black', sub: ['기가커피', '#2B1A10', '900 Noto Sans KR'], frame: '#2B1A10' },
  빡다방: { bg: { type: 'panel', c1: '#FFE600' }, parts: [['빡다방', '#1B3A8F']], font: 'Black Han Sans', sub: ["PPAK'S COFFEE", '#1B3A8F', '800 Montserrat'], mark: { type: 'tile', glyph: '☕', bg: '#1B3A8F', fg: '#FFE600' }, frame: '#1B3A8F' },
  올리브올드: { bg: { type: 'panel', c1: '#FFFFFF' }, parts: [['OLIVE OLD', '#8DB51E']], font: '700 Montserrat', spacing: 6, mark: { type: 'leaf', fg: '#8DB51E' }, frame: '#EEF3E2' },
  다사소: { bg: { type: 'panel', c1: '#E60012' }, parts: [['DASASO', '#FFFFFF']], font: 'Archivo Black', sub: ['다사소', '#FFFFFF', '900 Noto Sans KR'], frame: '#B5000E' },
  라떼리아: { bg: { type: 'panel', c1: '#DA291C' }, parts: [['LATTERIA', '#FFFFFF']], font: 'Archivo Black', mark: { type: 'badge', glyph: '🍔', bg: '#FFFFFF', fg: '#DA291C', ring: '#FFFFFF' }, frame: '#A51E14' },
  기겁떡볶이: { bg: { type: 'panel', c1: '#141414' }, parts: [['기겁', '#FF2A2A'], ['떡볶이', '#FFFFFF']], font: 'Black Han Sans', mark: { type: 'tile', glyph: '🌶️', bg: '#E01B1B', fg: '#FFFFFF' }, stripes: [{ c: '#E01B1B', t: 0.08 }], frame: '#1A1A1A' },
  인생여덟컷: { bg: { type: 'panel', c1: '#111111' }, parts: [['인생여덟컷', '#FFFFFF']], font: '900 Noto Sans KR', mark: { type: 'film', fg: '#FFFFFF' }, frame: '#111111' },
  너희은행: { bg: { type: 'panel', c1: '#0067AC' }, parts: [['너희은행', '#FFFFFF']], font: '900 Noto Sans KR', mark: { type: 'sun', fg: '#FFFFFF', acc: '#5BC2E7' }, frame: '#E9EDF1' },
  SQ텔레콤: { bg: { type: 'panel', c1: '#FFFFFF' }, parts: [['SQ', '#EA002C'], ['텔레콤', '#3A3A3A']], font: '900 Noto Sans KR', mark: { type: 'tile', glyph: '📱', bg: '#EA002C', fg: '#FFFFFF' }, frame: '#F2F2F2' },
  QT: { bg: { type: 'panel', c1: '#1A1A1A' }, parts: [['QT', '#FF3B30']], font: 'Archivo Black', sub: ['플라자', '#FFFFFF', '700 Noto Sans KR'], frame: '#1A1A1A' },
  'LZ U-': { bg: { type: 'panel', c1: '#FFFFFF' }, parts: [['LZ U', '#E6007E'], ['-', '#333333']], font: 'Archivo Black', frame: '#F2F2F2' },
  CZV: { bg: { type: 'panel', c1: '#E71A0F' }, parts: [['CZV', '#FFFFFF']], font: 'Archivo Black', frame: '#B5150C' },
  기가박스: { bg: { type: 'panel', c1: '#351F66' }, parts: [['GIGABOX', '#FFFFFF']], font: '800 Montserrat', spacing: 6, frame: '#2A1852' },
  라떼시네마: { bg: { type: 'panel', c1: '#ED1C24' }, parts: [['LATTE CINEMA', '#FFFFFF']], font: '800 Montserrat', frame: '#B5151B' },
  뭐신사: { bg: { type: 'panel', c1: '#FFFFFF' }, parts: [['MWOSINSA', '#111111']], font: '800 Montserrat', spacing: 10, frame: '#E8E8E6' },
  '뭐신사 스탠다드': { bg: { type: 'panel', c1: '#F4F4F2' }, parts: [['MWOSINSA STANDARD', '#111111']], font: '700 Montserrat', spacing: 8, frame: '#E8E8E6' },
  // Fast food (parodies of the real fronts): charcoal front with the yellow
  // double arch; brown front with the bun logo; red/white bucket stripes;
  // green front with arrowed SUB/WAY lettering; yellow No Brand front.
  맥로날드: { bg: { type: 'panel', c1: '#27272A' }, parts: [["McRonald's", '#FFFFFF']], font: '800 Montserrat', mark: { type: 'arches', fg: '#FFC72C' }, sub: ['24시 · 맥딜리버리', '#FFC72C', '700 Noto Sans KR'], frame: '#27272A', glow: 'letters' },
  버거퀸: { bg: { type: 'panel', c1: '#502314' }, parts: [['BURGER QUEEN', '#D62300']], font: 'Archivo Black', layout: 'bk', full: true, frame: '#3A190E' },
  맘스펀치: { bg: { type: 'panel', c1: '#D7141A' }, parts: [["MOM'S PUNCH", '#FFFFFF']], font: 'Archivo Black', sub: ['맘스펀치 · 싸이버거', '#FFD400', '900 Noto Sans KR'], mark: { type: 'badge', glyph: '🍔', bg: '#FFD400', fg: '#D7141A', ring: '#FFFFFF' }, frame: '#A50F14' },
  '노네임 버거': { bg: { type: 'panel', c1: '#FFD400' }, parts: [['NO NAME BURGER', '#111111']], font: 'Archivo Black', sub: ['NNB', '#111111', '800 Montserrat'], frame: '#FFD400' },
  KFZ: { bg: { type: 'panel', c1: '#C8102E' }, parts: [['KFZ', '#FFFFFF']], font: 'Archivo Black', layout: 'kfz', full: true, frame: '#A00D25' },
  써브와이: { bg: { type: 'panel', c1: '#00873C' }, parts: [['SUB', '#FFFFFF'], ['WHY', '#FFC20E']], font: 'Archivo Black', layout: 'subway', full: true, frame: '#006A2F' },
  쉐이크쇼크: { bg: { type: 'brushed', c1: '#202124' }, parts: [['SHAKE SHOCK', '#FFFFFF']], font: '700 Montserrat', spacing: 8, mark: { type: 'tile', glyph: '🍔', bg: '#7AC143', fg: '#202124' }, frame: '#2A2B2E', glow: 'letters' },
  또롱이: { bg: { type: 'panel', c1: '#3BAA34' }, parts: [['또롱이', '#FFFFFF']], font: 'Jua', mark: { type: 'badge', glyph: '🚲', bg: '#FFFFFF', fg: '#3BAA34', ring: '#FFFFFF' }, frame: null },
};

function brandDesign(req, r, d) {
  if (d.kind === 'vert') return vertDesign(r, d, 'night', req);
  const sp = BRAND_STYLE[req.t];
  const lat = BRAND_LATIN[req.t];
  d.dens = 1.4; // few signs, seen up close: render sharper
  if (!sp) {
    // Group renames (라떼마트, 신세기백화점 ...): panel + wordmark in the group colours.
    const main = lat ? lat[0] : req.t;
    d.text = lat ? `${main} ${req.t}` : req.t;
    d.style = 'flex';
    d.bg = { type: 'panel', c1: req.bg };
    d.main = { text: main, font: isLatin(main) ? r.pick(['Archivo Black', '800 Montserrat']) : r.pick(['Black Han Sans', '900 Noto Sans KR']), color: req.fg, spacing: isLatin(main) ? 2 : 0 };
    const sub = lat && lat[1] ? lat[1] : r.chance(0.5) ? r.pick(HERE.branch) : null;
    if (sub) d.sub.push({ text: sub, color: req.fg, font: isLatin(sub) ? '600 Montserrat' : '700 Noto Sans KR', spacing: isLatin(sub) ? 6 : 0 });
    d.layout = sub ? 'below' : 'center';
    d.box = { color: shade(req.bg, 0.6), depth: 0.22, frame: shade(req.bg, 0.75) };
    d.glow = 'face';
    return d;
  }
  const text = sp.parts.map((p) => p[0]).join('');
  d.text = text === req.t ? text : `${text} ${req.t}`;
  d.style = 'flex';
  d.bg = { ...sp.bg };
  d.main = { text, parts: sp.parts.map(([t, c]) => ({ text: t, color: c })), font: sp.font, color: sp.parts[0][1], spacing: sp.spacing || (isLatin(text) ? 2 : 0) };
  if (d.bg.type === 'brushed') d.main.extrude = { k: 0.035, color: '#8E9396' };
  if (sp.sub) d.sub.push({ text: sp.sub[0], color: sp.sub[1], font: sp.sub[2], spacing: isLatin(sp.sub[0]) ? 6 : 0 });
  d.mark = sp.mark ? { ...sp.mark } : null;
  d.dot = sp.dot || null;
  d.stripes = sp.stripes || null;
  d.layout = sp.layout || (d.sub.length ? 'below' : 'center');
  d.full = !!sp.full;
  d.bands = sp.bands || null;
  d.box = { color: d.bg.type === 'brushed' ? '#1E2124' : shade(d.bg.c1, 0.85), depth: 0.2, frame: sp.frame || null };
  d.glow = sp.glow || 'face';
  return d;
}

// Window band of the convenience chains (repeated logo + goods, printed
// light box over the glass). Drawn as a horizontal tile.
const CVS_BAND = {
  식스텐: { mark: { type: 'six', fg: '#F58220', fg2: '#E4002B', text: 'SIX-TEN', ink: '#008C45' }, name: '식스텐', goods: '삼각김밥', glyph: '🍙', ink: '#3A3A3A', bg: '#F2F1EC' },
  GG24: { mark: { type: 'tile', letter: 'G', font: 'Archivo Black|latin', bg: '#1C5DB8', fg: '#FFFFFF' }, name: 'GG24', goods: '도시락 · 원두커피', glyph: '☕', ink: '#1C5DB8', bg: '#FFFFFF' },
  CUZ: { mark: { type: 'tile', letter: 'C', font: 'Archivo Black|latin', bg: '#652F8D', fg: '#A6CE39' }, name: 'CUZ', goods: '택배 · ATM', glyph: '📦', ink: '#652F8D', bg: '#FFFFFF' },
};
function bandDesign(req, r, d) {
  const b = CVS_BAND[req.t] || CVS_BAND['식스텐'];
  Object.assign(d, { style: 'band', w: 3.4, text: `${b.name} ${b.goods}`, band: b, tile: true, dens: 1.2, box: { color: '#D9D9D4', depth: 0.1 }, glow: 'face' });
  return d;
}

// Churches: white board with a cross and the name in dark navy; the rooftop
// carries a red neon cross.
const CHURCH = ['사랑', '은혜', '소망', '새생명', '순복음', '빛과소금', '열린', '하늘', '평강', '임마누엘'];
function churchDesign(req, r, d) {
  const name = `${r.pick(CHURCH)}교회`;
  d.style = 'flex';
  d.text = name;
  d.bg = { type: 'panel', c1: r.pick(['#F6F5F0', '#FFFFFF', '#EEF1F5']) };
  const ink = r.pick(['#1B2A5B', '#222222', '#3A2A6B']);
  d.main = { text: name, font: r.pick(['900 Noto Serif KR', '800 Nanum Myeongjo', '900 Noto Sans KR']), color: ink };
  d.mark = { type: 'cross', fg: ink };
  if (r.chance(0.6)) d.sub.push({ text: r.pick(['주일예배 오전 11시', '대한예수교장로회', '기독교대한감리회', '새벽기도 05:30']), color: ink, font: '500 Noto Sans KR' });
  d.layout = d.sub.length ? 'below' : 'center';
  d.box = { color: '#C9CCD1', depth: 0.12 };
  d.glow = 'face';
  return d;
}

function crossDesign(d) {
  Object.assign(d, { style: 'cross', text: '십자가', glow: 'letters', box: { color: '#2A2A2A', depth: 0.06, cross: true } });
  return d;
}

// Round projecting sign (the coffee chain's blade sign): the roundel alone.
function discDesign(req, r, d) {
  const sp = BRAND_STYLE[req.t];
  d.style = 'disc';
  d.text = req.t + ' (원형)';
  d.dens = 1.4;
  d.mark = sp && sp.mark ? { ...sp.mark } : { type: 'badge', glyph: '☕', bg: req.bg, fg: req.fg, ring: req.fg };
  d.box = { color: '#2A2F33', depth: 0.1, disc: true };
  d.glow = 'face';
  return d;
}

function vertDesign(r, d, vibe, brandReq) {
  d.style = 'vflex';
  if (d.cat === 'church') return Object.assign(d, { text: '교회', bg: { type: 'solid', c1: '#1B2A5B' }, main: { text: r.pick(['사랑교회', '은혜교회', '소망교회', '새생명교회']), font: r.pick(['900 Noto Serif KR', '900 Noto Sans KR']), color: '#FFFFFF' }, mark: { type: 'cross', fg: '#FFFFFF' }, box: { color: '#2A2E36', depth: 0.25 }, glow: 'face' });
  const text = brandReq ? (BRAND_LATIN[brandReq.t]?.[0] ?? brandReq.t) : shortName(d.cat, r);
  d.text = text;
  const pal = brandReq ? [brandReq.bg, brandReq.fg, '#FFFFFF'] : r.pick(vibe === 'pro' ? PRO : vibe === 'night' ? NIGHT : FLEX);
  d.bg = { type: weighted(r, [['solid', 55], ['blocks', 25], ['vgrad', 20]]), c1: pal[0], c2: brandReq ? shade(pal[0], 0.7) : r.chance(0.5) ? pal[2] : shade(pal[0], 0.7) };
  d.main = { text, font: isLatin(text) ? r.pick(FONTS.enBold) : r.pick(FONTS[weighted(r, [['headline', 50], ['gothic', 35], ['serif', 15]])]), color: pal[1], stroke: r.chance(0.25) ? shade(pal[0], 0.45) : null };
  const info = CAT[d.cat];
  if (!brandReq && info && info.i.length && r.chance(0.55)) {
    const g = r.pick(info.i);
    d.mark = r.chance(0.5) ? { type: 'badge', glyph: g, bg: '#FFFFFF', fg: pal[1] === '#FFFFFF' ? pal[0] : pal[1], ring: pal[1] === '#FFFFFF' ? pal[0] : pal[1] } : { type: 'tile', glyph: g, bg: pal[1], fg: pal[0] };
  }
  if (r.chance(0.25)) d.sub.push({ text: r.pick(['24시', '2F', '3F', 'B1']), color: pal[2] === pal[0] ? pal[1] : pal[2], font: '900 Noto Sans KR' });
  d.box = { color: r.chance(0.5) ? BOX_ALU : shade(pal[0], 0.5), depth: 0.32 };
  d.glow = 'face';
  return d;
}

function stackDesign(req, r, d) {
  d.style = 'stack';
  const ten = req.ten.length ? req.ten : ['karaoke', 'pc', 'hof'];
  // Top floor first (panels are drawn top-down).
  d.tenants = ten.map((c, k) => {
    const rr = rng(req.s + k * 7919);
    const info = CAT[c] || CAT.restaurant;
    const name = shortName(c, rr);
    const pal = rr.pick(info.v === 'pro' ? PRO : NIGHT.concat(FLEX));
    return {
      text: name, floor: `${k + 2}F`, bg: pal[0], fg: pal[1], acc: pal[2],
      font: isLatin(name) ? rr.pick(FONTS.enBold) : rr.pick(FONTS[weighted(rr, [['headline', 45], ['gothic', 45], ['serif', 10]])]),
      glyph: info.i.length && rr.chance(0.5) ? rr.pick(info.i) : null,
    };
  }).reverse();
  d.box = { color: r.pick(['#D9DCDF', BOX_ALU, '#2B2E33']), depth: 0.3 };
  d.glow = 'face';
  return d;
}

// ---------------------------------------------------------------- shop-front extras
// Window lettering (cut vinyl / LED open signs) per trade group.
const DECAL = {
  cafe: [['COFFEE & DESSERT', 'OPEN 10:00 – 22:00'], ['Take out', 'coffee · tea · cake'], ['HAND DRIP', 'specialty coffee'], ['신메뉴', '딸기 라떼 · 말차 라떼'], ['BRUNCH', 'everyday 11 – 15'], ['WIFI · 콘센트', '노트북 환영'], ['FRESH BAKED', 'every morning']],
  food: [['포장 · 배달', '전화 주문 환영'], ['점심특선', '11:30 – 14:00'], ['국내산', '돼지고기 · 쌀 · 김치'], ['단체석 완비', '최대 40명'], ['영업시간', '11:30 – 22:00'], ['신메뉴 출시', '맛있게 매운맛'], ['혼밥 환영', '1인 메뉴 있음']],
  bar: [['HAPPY HOUR', '18:00 – 20:00'], ['COCKTAIL', 'whisky · wine'], ['LIVE MUSIC', 'every friday'], ['생맥주', '시원하게 한잔'], ['OPEN', '18:00 – 03:00']],
  retail: [['SALE', 'UP TO 50%'], ['NEW ARRIVAL', 'F/W collection'], ['TAX FREE', '즉시 환급'], ['OPEN', '11:00 – 22:00'], ['1+1', '전 품목'], ['카드 결제', '현금영수증 발행']],
  service: [['예약제', '전화 · 온라인 예약'], ['OPEN', '10:00 – 20:00'], ['상담 환영', '편하게 들어오세요'], ['CUT · PERM', 'COLOR · CLINIC'], ['진료시간', '평일 09:00 – 19:00']],
};
const VINYL = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFD200', '#F2C9A0', '#E8272C'];

function decalDesign(req, r, d) {
  const g = DECAL[req.c] ? req.c : 'service';
  d.cat = g;
  d.style = 'decal';
  const led = (g === 'bar' || g === 'food' || g === 'cafe') && r.chance(0.22);
  if (led) {
    // LED "OPEN" sign hanging behind the glass.
    d.led = { text: r.pick(['OPEN', 'OPEN', 'OPEN 24H', 'OPEN']), color: r.pick(['#FF3B30', '#FF4FA3', '#3FE0FF', '#FFE14D']), ring: r.pick(['#3FE0FF', '#FF3B30', '#4CFF7A']) };
    d.text = d.led.text;
    d.glow = 'letters';
    return d;
  }
  const [a, b] = r.pick(DECAL[g]);
  const col = r.pick(VINYL);
  d.text = `${a} ${b}`;
  d.main = { text: a, font: isLatin(a) ? r.pick([...FONTS.enBold, ...FONTS.enSerif, ...FONTS.enScript]) : r.pick([...FONTS.gothic, ...FONTS.round]), color: col };
  d.sub.push({ text: b, color: col, font: isLatin(b) ? r.pick(FONTS.enMin) : '700 Noto Sans KR' });
  const info = CAT[{ cafe: 'cafe', food: 'restaurant', bar: 'bar', retail: 'clothes', service: 'hair' }[g]];
  if (r.chance(0.5)) d.mark = { type: 'picto', glyph: r.pick(info.i), fg: col };
  d.rule = r.chance(0.5);
  d.glow = 'none';
  return d;
}

// Standing light box / chalkboard on the pavement.
const STAND_MENU = {
  cafe: [['TODAY', [['아메리카노', '4,500'], ['카페라떼', '5,000'], ['바닐라라떼', '5,500'], ['아이스티', '4,800']]], ['DESSERT', [['치즈케이크', '6,500'], ['크로플', '5,800'], ['마카롱', '2,800']]]],
  food: [['오늘의 메뉴', [['김치찌개', '9,000'], ['제육볶음', '10,000'], ['된장찌개', '9,000'], ['공기밥', '1,000']]], ['점심특선', [['정식', '9,900'], ['비빔밥', '9,000'], ['냉면', '10,000']]], ['MENU', [['삼겹살', '16,000'], ['목살', '16,000'], ['항정살', '18,000']]]],
  bar: [['HAPPY HOUR', [['생맥주', '4,000'], ['하이볼', '7,000'], ['칵테일', '9,000']]], ['TONIGHT', [['위스키', '12,000~'], ['와인', '9,000~']]]],
  retail: [['SALE', [['티셔츠', '9,900'], ['후드', '29,000'], ['청바지', '39,000']]]],
  service: [['PRICE', [['커트', '15,000'], ['펌', '50,000~'], ['염색', '45,000~']]], ['진료안내', [['평일', '09:00-19:00'], ['토요일', '09:00-14:00']]]],
};

function standDesign(req, r, d) {
  const g = STAND_MENU[req.c] ? req.c : 'service';
  d.cat = g;
  d.style = 'stand';
  const [title, items] = r.pick(STAND_MENU[g]);
  const chalk = (g === 'cafe' || g === 'bar') && r.chance(0.6);
  d.text = title;
  d.chalk = chalk;
  if (chalk) {
    d.bg = { type: 'solid', c1: r.pick(['#1E2B24', '#1C1C1C', '#23302A']) };
    d.main = { text: title, font: r.pick([...FONTS.hand, 'Pacifico', 'Permanent Marker']), color: r.pick(['#FFFFFF', '#FFE9A8', '#F8C8D8']) };
    d.items = items.map(([n, p]) => ({ n, p, font: r.pick(FONTS.hand), color: r.pick(['#FFFFFF', '#FFFFFF', '#CFEFFF', '#FFE9A8']) }));
    d.box = { color: r.pick(['#6B4426', '#3A2A1A', '#1A1A1A']), depth: 0.05 };
    d.glow = 'none';
  } else {
    const pal = r.pick(g === 'service' ? PRO : FLEX);
    d.bg = { type: 'vgrad', c1: pal[0], c2: shade(pal[0], 0.8) };
    d.main = { text: title, font: r.pick(FONTS.headline), color: pal[1] };
    d.items = items.map(([n, p]) => ({ n, p, font: '700 Noto Sans KR', color: pal[1] }));
    const info = CAT[{ cafe: 'cafe', food: 'restaurant', bar: 'hof', retail: 'clothes', service: 'hair' }[g]];
    d.mark = { type: 'badge', glyph: r.pick(info.i), bg: pal[2] && pal[2] !== pal[0] ? pal[2] : '#FFFFFF', fg: pal[0], ring: pal[1] };
    d.acc = pal[2] && pal[2] !== pal[0] ? pal[2] : pal[1];
    d.box = { color: r.pick(['#DADDE0', '#2B2E33', BOX_ALU]), depth: 0.22 };
    d.glow = 'face';
  }
  return d;
}

// Fabric awning: one horizontal tile (repeated along the shop front) holding
// the sloped stripes above and the valance with its scalloped edge below.
const AWNING = {
  cafe: [['#1F5E3B', '#F4F1E8'], ['#1F2A44', '#F4F1E8'], ['#6B4426', '#EFE3CF'], ['#2B2B2B', '#F4F1E8'], ['#9C2B23', '#F4F1E8'], ['#B5652A', '#F4EBDD'], ['#3D6B6B', '#F4F1E8']],
  food: [['#B5121B', '#FFFFFF'], ['#C8102E', '#FFF6E0'], ['#1F5E3B', '#FFFFFF'], ['#E3A21A', '#FFFFFF'], ['#1F2A44', '#FFFFFF']],
  retail: [['#111111', '#111111'], ['#1F2A44', '#1F2A44'], ['#D8CBB4', '#D8CBB4'], ['#3A3F44', '#F4F1E8']],
};

const BRAND_AWNING = { GG24: '#6E523C', CUZ: '#38383C' };
function awningDesign(req, r, d) {
  if (req.c === 'brand') {
    const col = BRAND_AWNING[req.t] || '#3A3A3E';
    Object.assign(d, { style: 'awning', text: `${req.t} canopy`, stripes2: null, c1: col, edge: 'straight', trim: null, box: { color: shade(col, 0.75), depth: 0.02, awning: true }, glow: 'none' });
    return d;
  }
  const g = AWNING[req.c] ? req.c : 'cafe';
  d.style = 'awning';
  const [a, b] = r.pick(AWNING[g]);
  d.text = 'awning';
  d.stripes2 = a === b ? null : [a, b];
  d.c1 = a;
  d.edge = r.pick(['scallop', 'scallop', 'straight', 'zigzag']);
  d.trim = a === b ? r.pick(['#F4F1E8', '#C9A46A', null]) : null;
  d.box = { color: shade(a, 0.75), depth: 0.02, awning: true };
  d.glow = 'none';
  return d;
}

// ---------------------------------------------------------------- billboards
// Products drawn on the ads (simple vector shapes, no real packshots).
const AD_PRODUCT = {
  기가커피: 'cup', 스타덕스: 'cup', 심송: 'phone', CUZ: 'bag', '농담식품 매운라면': 'bowl', 참아슬: 'bottle', 다음처럼: 'bottle',
  올리브올드: 'tube', 꾸팡: 'box', 배달의겨레: 'scooter', 코코아T: 'car', 라떼: 'bag',
};
const AD_COPY = {
  심송: ['새로운 폰, 새로운 일상', 'SIMSONG'], 기가커피: ['커피는 크게, 가격은 착하게', 'GIGA COFFEE'], 스타덕스: ['겨울 시즌 음료 출시', 'STARDUCKS'],
  '농담식품 매운라면': ['맵다! 그런데 또 생각난다', '매운라면'], 참아슬: ['깨끗하게, 부드럽게', '참아슬'], 다음처럼: ['다음에도, 처음처럼', '다음처럼'],
  올리브올드: ['오늘의 나를 위한 뷰티', 'OLIVE OLD'], 꾸팡: ['내일 아침 문 앞에', '꾸팡'], 배달의겨레: ['배달은 역시 겨레', '배달의겨레'], 코코아T: ['어디든 부르면 와요', '코코아T'],
  CUZ: ['가까워서 좋은 편의점', 'CUZ'], 라떼: ['일상에 라떼를 더하다', '라떼'],
};

function boardDesign(req, r, d) {
  d.style = 'board';
  const lat = BRAND_LATIN[req.t];
  const copy = AD_COPY[req.t];
  const main = copy ? copy[0] : lat ? lat[0] : req.t;
  const brandName = copy ? copy[1] : lat ? lat[0] : req.t;
  d.text = `${req.t} 광고`;
  d.bg = { type: 'vgrad', c1: req.bg, c2: shade(req.bg, 0.6) };
  d.main = { text: main, font: isLatin(main) ? r.pick(['Archivo Black', 'Anton', '900 Montserrat']) : r.pick(['Black Han Sans', '900 Noto Sans KR', 'Do Hyeon']), color: req.fg };
  d.sub.push({ text: brandName, color: req.fg, font: isLatin(brandName) ? '800 Montserrat' : '900 Noto Sans KR' });
  d.product = AD_PRODUCT[req.t] || 'bag';
  d.box = { color: '#2A2C30', depth: 0.5, legs: true };
  d.glow = 'face';
  return d;
}

function bannerDesign(r, d) {
  d.style = 'banner';
  d.text = '임대';
  d.bg = { type: 'solid', c1: r.pick(['#FFFFFF', '#FFFFFF', '#FFF6C9', '#FFE600']) };
  d.main = { text: r.pick(['임 대', '임대문의', '사무실 임대', '상가 임대', '임 대']), font: r.pick(['Black Han Sans', '900 Noto Sans KR', 'Do Hyeon']), color: r.pick(['#D7191C', '#0B4EA2', '#D7191C']) };
  d.sub.push({ text: phone(r), color: '#0B4EA2', font: '900 Noto Sans KR' });
  d.layout = 'right';
  d.glow = 'none';
  return d;
}

export const DENSITY = { sheet: 44, fascia: 56, vert: 56, stack: 46, upper: 44, banner: 40, board: 30, exit: 72, decal: 50, stand: 60, awning: 40, disc: 80, band: 56, cross: 24 };
