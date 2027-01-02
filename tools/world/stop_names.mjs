// Bus stops named after places whose names the game made up (docs/brand-bible.md 3.15): writes
// web/public/data/seoul.stops.json, [x, z, name] for every stop that must not show the map's own
// name (client: sim/stopnames.ts). A stop takes the name the place has in the game: the apartment
// complex, hospital, school, church or campus next to it. Districts, roads, stations, public
// offices and historic places keep theirs.
//
//   node tools/world/stop_names.mjs            write the table (LIST=1: old name -> new)
//   CHECK=1 node tools/world/stop_names.mjs    exit 1 if a real name would still be shown
import fs from 'node:fs';
import path from 'node:path';
import { REAL } from '../signgen/design.mjs';
import { game, data, names as mod } from './node_world.mjs';

const OUT = path.join(data, 'seoul.stops.json');
const read = (f) => JSON.parse(fs.readFileSync(path.join(data, f), 'utf8'));
const hash = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);

/** What no stop may show, beside the signs' list. (이대·홍대·숙대 stay: the invented names have them.) */
const REAL_STOP = new RegExp(`${REAL.source}|연대앞|연대동문|명지|삼성|현대|신세계|농협|은평성모|홀트|래미안|푸르지오|아이파크|편한세상|힐스테이트|위브|센트레빌|센트럴아|자이(?!언)|호반|리슈빌|코오롱|우성|대림(e|코|아파트|모|에코)|벽산|경남아|KBS|MBC|SBS|YTN|CGV|GS|SK|LG|KT|CJ|63빌|코스트코|홈플|타임스퀘어|메리어트|하얏트|힐튼|YMCA|일보|한겨레|경제신문|종근당|제일기획|금강제화|63`, 'i');
/** (a street and a palace that share a word with a university) */
const plain = (n) => n.replace(/연세로|경희궁(?!자이)|삼성(?=중앙역|역|\d|동|서초역삼세무서|고등학교|중학교|초등학교| )/g, ''); // (삼성 is a neighbourhood too)

// ---------------------------------------------------------------- the game's own names
globalThis.fetch = async (u) => ({ ok: true, json: async () => read(path.basename(String(u))) });
await mod.loadDongs('seoul');
const dong = (x, z) => mod.dongAt(x, z).replace(/제?[\d·]*가?동$/, '');
const places = [];
{
  const f = Object.assign(Object.create(mod.Facilities.prototype), { used: new Set(), given: new Map() });
  const raw = read('seoul.places.json').places;
  // (in the order Facilities.load names them)
  for (const i of game.ground_order(Float32Array.from(raw.flatMap((p) => [p.x, p.z])))) {
    const p = raw[i];
    if ((p.k === 'school' && (!p.n || /학원/.test(p.n)) && !p.poly.length) || p.k === 'university') continue;
    const name = f.nameOf(p);
    places.push({ k: p.k === 'school' ? name.match(/(초등|중|고등|국제)학교$/)[1] : p.k, name, x: p.x, z: p.z, r: p.k === 'hospital' ? 150 : 0 });
  }
}
{
  const s = read('seoul.uses.json').sites, u = mod.uses;
  for (let k = 0; k + 8 < s.length; k += 9) {
    const [code, v, x, z] = s.slice(k, k + 4);
    const of = { 1: ['church', u.CHURCHES], 2: ['church', u.CHURCHES], 3: ['cathedral', u.CATHOLIC], 4: ['hospital', u.HOSPITALS], 10: ['hotel', u.HOTELS] }[code];
    if (of) places.push({ k: of[0], name: (code === 10 ? '호텔 ' : '') + of[1][v % of[1].length], x, z });
  }
}
const sites = mod.parseFlat(read('seoul.complexes.json').flat);
mod.nameSites(sites);
for (const s of sites) places.push({ k: 'apt', name: s.full, x: s.cx, z: s.cz, r: s.r });
const homes = new Set(sites.map((s) => s.full));

// ---------------------------------------------------------------- the map's stops
const at = game.stops();
const stops = Array.from({ length: at.length / 4 }, (_, i) => ({ x: at[i * 4], z: at[i * 4 + 1], name: game.stop_name(i) }));
/** The map's spelling put right first: a dot inside a name, a missing one between two, a slip. */
const FIX = [[/e[.-]편한/g, 'e편한'], [/\d\.(\d)(?=단지|차)/g, '$1'], [/롯데몰\(.*\)/, '롯데몰'], [/^명지대사거리(?=[^.])/, '명지대사거리.'], [/세트럴/g, '센트럴'], [/쌍떼빌/g, '상떼빌'], [/^용마루고개\(.*\)/, '용마루고개'], [/순천향대학병원/, '순천향병원'], [/시립(서북|은평)병원(세현교회)?/, '$1병원']];
const fixed = (n) => FIX.reduce((a, [r, to]) => a.replace(r, to), n);
const parts = (n) => fixed(n).split(/([.,;/])/);
// where a part of a name is: the middle of the stops within 500 m that have it
const heads = new Map();
const TAIL = /\s*(정문|후문|북문|동문|입구|앞|건너편?|방면|지점|상가|단지내|\d+동|\(중\)|주차장|아파트|교차로|사거리|삼거리)+$/;
const base = (t) => t.trim().replace(TAIL, '').replace(/^(DMC|신길|당산|\S+?\d?동 ?)(?=[가-힣A-Z]{2})(?!.*(역|교회|성당|상가)$)/, '');
for (const s of stops) for (const t of parts(s.name)) (heads.get(base(t)) ?? heads.set(base(t), []).get(base(t))).push(s);
const middle = (t, s) => {
  const l = heads.get(base(t)).filter((q) => Math.hypot(q.x - s.x, q.z - s.z) < 500);
  return [l.reduce((a, q) => a + q.x, 0) / l.length, l.reduce((a, q) => a + q.z, 0) / l.length];
};

const chosen = new Map(); // kind:base:place -> name
const taken = new Set(); // names given to one place already
function nearest(k, t, s, reach, make) {
  const [x, z] = middle(t, s);
  const key = `${k}:${base(t)}:${Math.round(x)}:${Math.round(z)}`;
  if (chosen.has(key)) return chosen.get(key);
  const l = places.filter((p) => p.k === k && !taken.has(p)).map((p) => [Math.hypot(p.x - x, p.z - z) - Math.min(p.r ?? 0, 150), p]).filter(([d]) => d < reach).sort((a, b) => a[0] - b[0]);
  // (a complex with a number is the one with that number, if it is there)
  const no = k === 'apt' && t.match(/(\d)단지/)?.[1];
  const p = (no && l.find(([, q]) => q.name.endsWith(` ${no}단지`)) || l[0])?.[1];
  if (p) taken.add(p);
  const name = p ? p.name : make(x, z);
  chosen.set(key, name);
  return name;
}
const pick = (l, t) => l[hash(base(t)) % l.length];
const newHome = (t) => (x, z) => {
  const d = dong(x, z), from = hash(base(t)) % 8, era = /자이|래미안|푸르지오|아이파크|편한|힐스|위브|센트|롯데|SK|클래/.test(t) ? 16 : /타운|\d차|e|삼성|현대/.test(t) ? 8 : 0;
  for (let k = 0; ; k++) {
    const n = `${d} ${mod.BRANDS[(era + ((from + k) % 8) + (k >> 3) * 8) % 24]}${k < 24 ? '' : ` ${(k / 24 | 0) + 1}차`}`;
    if (!homes.has(n)) return homes.add(n), n;
  }
};
const TOWERS = ['솔가람빌딩', '다솜누리타워', '한울마루빌딩', '새벽들빌딩', '너나들빌딩', '늘해랑타워', '미리내빌딩', '가온길빌딩', '도담빌딩', '하랑타워', '라온채빌딩', '여울목빌딩'];
const VILLAS = ['해솔빌라', '다솜하우스', '꿈터빌', '초록지붕빌라', '아름채빌라', '소나무하우스', '동그라미빌라', '은빛마루빌'];

/** Kept as they are although a rule below would match. */
const KEEP = /역(\d|$|[A-Z]|\(|앞|서부|공항|버스)|환승센터|^(구|시)청|구청$|박물관|기념관|미술관$(?<!리움미술관)|활동터|사무소|주민센터|보건|세무서(?!음식)|국세|경찰|소방|119|우체국|법원|지방청|교육청|복지관$|^명동성당|광장$(?<!스타광장)|공원|시장(?!기업)|전자상가|기계상가|동대문|남대문|서대문/;
/** Names one by one: [what the map has, what the game has]. */
const WORDS = [
  // the campuses (3.10): 이대·홍대·숙대 are the short names, as at the stations
  [/^연세대학교앞|^연세대앞|^연대앞/, '무악대앞'], [/^연대동문/, '무악대동문'], [/^동문$/, '무악대동문'], [/^성암관\(청송대삼거리\)|^청송대삼거리\(성암관\)|^청송대삼거리/, '무악대솔숲삼거리'],
  [/^백양로삼거리\(경영관\)/, '무악대은행나무길삼거리'], [/^새천년관( \(총창공관\))?/, '무악대기숙사'], [/^백양누리 교통광장/, '무악대교통광장'],
  [/^이대후문/, '무악대이화캠후문'], [/^서강대학교/, '무악대서강캠'], [/^서강대후문/, '무악대서강캠후문'], [/^숙명여대/, '숙정여대'], [/^홍익대학교|^홍대정문/, '홍예대정문'], [/^홍대후문/, '홍예대후문'],
  [/^명지전문대/, '근화전문대'], [/^명지대사거리(?=연가)/, '근화대사거리.'], [/^명지대(?!사거리국민)/, '근화대'], [/^서울기독대학교/, '경성성서대학교'], [/^한국폴리텍1대학/, '보광기술대학'], [/^청암대/, '청암동언덕'], [/^서울대동창회관/, '마포동문회관'], [/^서울애니메이션센터숭의여대/, '서울애니메이션센터'],
  [/^정화예술대/, '회현예술대'], [/^감리교신학대/, '냉천신학대'], [/^경기대/, '무악대조양캠'],
  // groups (1): 롯데 = 라떼 ...
  [/^더그랜드롯데서울호텔/, '라떼호텔'], [/^롯데마트맥스/, '라떼마트 '], [/^롯데(백화점|영플라자|홈쇼핑)/, '라떼$1'], [/^롯데몰.*/, '라떼몰'], [/^롯데(웰푸드|삼강)/, '라떼식품'],
  [/^신세계백화점.*/, '신세기백화점'], [/^현대백화점/, '흔대백화점'], [/^더현대서울/, '더흔대 서울'], [/^지축역현대프리미어캠퍼스/, '지축역 산업단지'], [/^삼성본관/, '심송본관'], [/^삼성프라자/, '심송프라자'], [/^삼성테마트/, '테마상가'], [/^리움미술관/, '한남언덕미술관'], [/^제일기획/, '광고회사'],
  [/^LG트윈타워/, 'LZ트윈타워'], [/^LG유플러스/, 'LZ U-사옥'], [/^KT&G.*/, '당산사옥'], [/^KT(대방|용산)지사/, 'QT$1지사'], [/^영등포전화국/, 'QT영등포지사'], [/^용산CJ나인파크/, 'CZ나인파크'], [/^SK서린빌딩/, 'SQ서린빌딩'], [/^SK엔카/, '중고차매매장'], [/^서소문KAL빌딩/, '대한하늘항공빌딩'], [/^GS홈쇼핑/, 'GG홈쇼핑'], [/^GS(25|편의점)/, 'GG24'], [/^세븐일레븐/, '식스텐'], [/^CGV신촌아트레온|^신촌아트레온|^아트레온/, '신촌 CZV'], [/^기아자동차/, '키야모터스 '],
  [/^신촌농협|^서서울농협홍대역점|^서서울농협본점|^영등포농협(당산역지점|도림로지점)?|^농협중앙회|^농협은행|^농협$/, '농업은행'],
  [/^대신시장기업은행/, '대신시장'], [/^(명동|명지대사거리)?(KB)?(국민|신한|하나|기업|중소기업|산업)은행(본점)?.*/, (_, a, _b, _c, d) => `${a === '명지대사거리' ? '근화대사거리 ' : a ?? ''}은행${d ?? ''}`], [/^우리은행\S*/, '너희은행'], [/새마을금고.*|마을금고$/, '마을금고'],
  [/^63빌딩/, '64빌딩'], [/^파크원타워/, '여의도쌍둥이타워'], [/^교보생명|^영등포교보생명/, '생명보험빌딩'], [/^유진투자증권/, '증권빌딩'], [/^경방타임스퀘어|^타임스퀘어/, '영등포쇼핑몰'], [/^메세나폴리스/, '합정쇼핑몰'], [/^NC백화점|^이랜드/, '아울렛'], [/^사러가쇼핑/, '연희쇼핑'], [/^이마트은평점/, '응암 대형마트'], [/^홈플러스/, '대형마트'], [/^코스트코/, '창고형마트'], [/^하나로마트/, '농산물마트'], [/^전자랜드/, '전자상가'],
  [/^금강제화|^종로1가금강제화/, '구두거리'], [/^종근당/, '제약회사'], [/^삼진제약/, '제약회사'], [/^대상자동차|^대림모터스/, '자동차정비소'], [/^일진빌라/, '은빛마루빌'],
  [/^KBS별관/, '방송국별관'], [/^KBS/, '여의도방송국'], [/^(MBC|SBS|YTN)/, '상암방송국'], [/^극동방송/, '라디오방송국'], [/^마포FM/, '동네라디오'], [/^(조선일보|한국일보|서울신문사|한겨레신문사|한국경제신문사)/, '신문사'], [/^종각역?YMCA/, '종각'], [/^홀트아동복지회/, '아동복지회'],
  [/^구힐튼호텔|^남산밀레니엄힐튼호텔/, '남산언덕'], [/^서울드래곤시티(용산)?/, '용산호텔단지'], [/^아현동가구단지/, '$&'], [/^서울스퀘어/, '서울역앞빌딩'], [/^블루스퀘어/, '한남공연장'], [/^산울림소극장/, '서교소극장'], [/^디지털동행플라자/, '$&'],
  [/^삼천리골입구/, '$&'], [/^(양화진성|제각말5단지|지축LH.*|은평뉴타운.*|은평마을|가좌행복주택|구산동청년주택|이태원주공아파트)$/, '$&'], [/^웨딩타운|^서교동예식장타운/, '예식장거리'], [/^스타광장/, '$&'], [/^용산꿈나무종합타운/, '$&'],
  // 강남·잠실 (docs/notes/southeast.md)
  [/^CJE&M/, 'CZ방송'], [/교보타워/, '생명보험타워'], [/^롯데칠성/, '라떼칠성'], [/^삼성딜라이트/, '심송홍보관'], [/^삼성레포츠/, '심송레포츠'], [/^삼성&베스트웨스턴강남/, '강남호텔'], [/^GS타워/, 'GG타워'], [/^강남역우리은행/, '강남역은행'],
  [/^삼성전자/, '심송전자'], [/^강남역서초현대타워/, '강남역서초타워'], [/^농협(대치지점|앞)/, '농업은행$1'], [/^강남농협/, '강남농업은행'], [/^KT강남지사/, 'QT강남지사'], [/^대치SK$/, '대치동'], [/^신세계$/, '신세기백화점'],
  [/^(잠실)?롯데월드(몰)?/, '$1라떼월드$2'], [/^샤롯데/, '라떼극장'], [/^호텔롯데타워/, '라떼호텔타워'], [/^갤러리아백화점/, '갤러리백화점'], [/^포스코/, '철강'], [/^메리츠타워/, '보험타워'],
];
const LEVEL = [[/국제학교|외국인학교/, '국제'], [/초등학교|초교|부속초|^연가초/, '초등'], [/고등학교|고교|여고|부고|디자인고|숭실고|하나고|과학기술고|빅데이터고|용산고$|자동차고/, '고등'], [/중학교|부중$|[^무]중고|여중|연희중$|대성중$|초중/, '중']];
const APT = /아파트|APT|래미안|자이|푸르지오|아이파크|편한세상|힐스테이트|캐슬|위브|홈타운|센트레빌|브라운스톤|뷰$|월드컵$|하이페리온|메가트리움|파인시티|파크뷰|에코포레|에버빌|아너스빌|피오레|쌍용|DMC(리슈빌|호반|아트포레|한양)|한이?맨션|한강맨션|에덴맨션|타운$|타운(후|정|북)문|엘라$|북한산(한양|푸르)|강변삼성|미래사랑|진로A|두산|삼성타운|현대2|편한세상2|아르체|에듀플라츠|라이프씨티|하이스|메피디움|신촌자이|클래시안|반도|삼호/;
const SHOPS = [[/의원|안과$|정형외과|메디컬/, '의원'], [/약국|악국/, '약국'], [/슈퍼/, '슈퍼'], [/마트$/, '마트'], [/탕$|사우나/, '목욕탕'], [/교회|비전센터/, null], [/(식당|부페|수산)$/, '식당'], [/문구|문방구/, '문방구'], [/부동산/, '부동산'], [/주유소/, '주유소'], [/볼링/, '볼링장'], [/유치원/, '유치원'], [/동물병원/, '동물병원'], [/플러스$|룩스$|고추말$/, '상가']];

function rename(t, s) {
  if (!t || /^[.,;/]$/.test(t)) return t;
  const [x, z] = middle(t, s);
  const tail = t.match(/(정문|후문|북문|입구|앞|상가|사거리|삼거리|교차로)?(앞)?(\(중\))?$/)[0] ?? '';
  const end = (n) => (n.endsWith(tail) ? n : n + tail);
  for (const [r, to] of WORDS) if (r.test(t)) return t.replace(r, to);
  const lv = /역\d|거리|교회/.test(t) ? null : LEVEL.find(([r]) => r.test(t));
  if (lv) return end(nearest(lv[1], t, s, 420, (a, b) => `${dong(a, b)}${lv[1]}학교`));
  if (KEEP.test(t) && !/교회|병원/.test(t)) return t;
  if (/병원/.test(t)) return end(nearest('hospital', t, s, 450, (a, b) => `${dong(a, b)} ${pick(mod.uses.HOSPITALS, t)}`));
  if (/교회|비전센터/.test(t)) return end(nearest('church', t, s, 260, () => pick(mod.uses.CHURCHES, t)));
  if (/성당$/.test(t)) return nearest('cathedral', t, s, 300, () => pick(mod.uses.CATHOLIC, t));
  if (/호텔|메리어트|페어몬트|프레이저|스위트|몬드리안/.test(t)) return end(nearest('hotel', t, s, 200, () => `호텔 ${pick(mod.uses.HOTELS, t)}`));
  if (/빌라$|빌라앞$|빌$|빌라$|아트빌|에코빌|블래스빌|베르?뉴비안|금강골드|오피스텔|하이츠/.test(t) && !/센트레빌|리슈빌|에버빌|아너스빌|쌍떼빌/.test(t)) return end(`${dong(x, z)} ${pick(VILLAS, t)}`);
  for (const [r, to] of SHOPS) if (r.test(t)) return end(`${dong(x, z)} ${to}`);
  if (APT.test(t) || (/\d동앞$/.test(t) && !/역/.test(t))) return end(nearest('apt', t, s, 260, newHome(t)));
  if (/상가$/.test(t)) return `${dong(x, z)} 상가`;
  if (/빌딩$|하이테크/.test(t) && !/^광화문/.test(t)) return pick(TOWERS, t);
  return t;
}

const table = [], seen = new Map();
let left = 0;
for (const s of stops) {
  const p = parts(s.name).map((t) => rename(t.trim(), s));
  // the same place twice in a name: once
  const out = [];
  for (let k = 0; k < p.length; k += 2) if (p[k] && !out.includes(p[k]) && !(k && out.some((o) => o.startsWith(p[k])))) out.push(p[k]);
  const n = out.join('.');
  if (n !== p.join('') || n !== s.name) {
    if (n === s.name.replace(/\s*[,;/]\s*/g, '.')) { /* only the comma differs: as the map has it */ } else {
      table.push([Math.round(s.x * 10) / 10, Math.round(s.z * 10) / 10, n]);
      seen.set(`${s.name}\t${n}`, (seen.get(`${s.name}\t${n}`) ?? 0) + 1);
      if (REAL_STOP.test(plain(n))) left++, console.log(`real name left: ${s.name} -> ${n}`);
      continue;
    }
  }
  if (REAL_STOP.test(plain(s.name))) left++, console.log(`real name left: ${s.name}`);
}
table.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
const text = `{"_doc":"tools/world/stop_names.mjs: the bus stops named after places the game made up","names":[\n${table.map((r) => JSON.stringify(r)).join(',\n')}\n]}\n`;
if (process.env.LIST) for (const k of [...seen.keys()].sort()) console.log(k);
const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
if (process.env.CHECK) {
  if (now !== text) console.log('seoul.stops.json is not what the tool makes now: run it again');
  console.log(`${stops.length} stops, ${table.length} renamed, ${left} with a real name`);
  process.exit(left || now !== text ? 1 : 0);
}
fs.writeFileSync(OUT, text);
console.log(`${stops.length} stops, ${table.length} renamed, ${left} with a real name, ${Math.round(text.length / 1024)} KB`);
process.exit(0);
