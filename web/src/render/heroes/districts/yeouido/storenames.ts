// Who has which shop in the department store: made-up names (docs/districts/yeouido.md 10), what they sell, and the bay each is in.
// What kind of trade stands where follows the store's published list of floors; the order of the single shops is ours.
export type Kind = 'bag' | 'jewel' | 'watch' | 'lux' | 'wear' | 'men' | 'shoes' | 'cosme' | 'sport' | 'golf' | 'camp' | 'sofa' | 'bed' | 'kitchen' | 'lamp' | 'kids' | 'toy' | 'tech' | 'audio' | 'burger' | 'cafe' | 'rice' | 'grill' | 'noodle' | 'sushi' | 'art' | 'hall' | 'books' | 'desk';
export type Shop = [string, Kind];
const list = (kind: Kind, s: string): Shop[] => s.split(',').map((n) => [n.trim(), kind]);
/** Floor by floor: the avenue's side from the towers to the hotel (13), the other side (13), the hotel's end (5), both middles (2, from 2F on). */
export const SHOPS: Shop[][] = [
  [...list('bag', 'MAISON BYEOL, CASA MARU'), ...list('lux', 'SEORIN'), ...list('jewel', 'GEUMSOL, ONDARI'), ...list('watch', 'TAEYEOP'), ...list('lux', 'HARUE'), ...list('bag', 'NOCTUEL'), ...list('lux', 'GAON ROSSO'), ...list('bag', 'ORIOLE 1891'), ...list('jewel', 'MIREU'), ...list('bag', 'VELOUR 9'), ...list('lux', 'SOLENN'),
    ...list('watch', 'DAON & FILS, SIGE, NURIEL'), ...list('jewel', 'BOREUM'), ...list('jewel', 'IEUNG'), ...list('bag', 'HWIN'), ...list('lux', 'ARUM'), ...list('watch', 'TEO 12'), ...list('bag', 'DANBI ROMA'), ...list('bag', 'SAEBOM'), ...list('lux', 'NUBE NOIRE'), ...list('lux', 'VALE SEO'), ...list('cafe', 'KONG CAPSULE'),
    ...list('lux', 'MONT GYEOUL'), ...list('jewel', 'BYEOLBIT'), ...list('bag', 'SAN LUMEN'), ...list('bag', 'DOLDAM'), ...list('lux', 'BALLAE')],
  [...list('wear', 'ATELIER HAN, MUMYEONG, GREY HOUR, TEOLSIL, LINNEN'), ...list('shoes', 'GUDUBANG'), ...list('wear', 'OSOL'), ...list('wear', 'BARAM COAT, ROOM 12, PLEAT LAB'), ...list('shoes', 'HEEL & SOL'), ...list('wear', 'SODAM, DAMHO'),
    ...list('watch', 'CHOSI, NUNGEUM, HAEGIL'), ...list('wear', 'MAISON NARU, KENJA, LE BOM'), ...list('bag', 'LONG DEUL'), ...list('wear', 'JIL SAEM, MARNE, ACNEUL, AMI DONGNE, GOLGIL, PLIS BADA'),
    ...list('cafe', 'CAFE SUPSOK'), ...list('bag', 'GABANG'), ...list('wear', 'HAERU, NOEUL'), ...list('shoes', 'MANOLLO'), ...list('wear', 'NAVY FOLK, TIME & TEUL')],
  [...list('men', 'GOLMOK SUIT, MONDAY SUIT, SALT DENIM, NUBIM, STILL MEN, WOODUK, SOLID HAN'), ...list('wear', 'CLUB MODEUN'), ...list('men', 'STONE SEOM'), ...list('shoes', 'GOOSE BAL'), ...list('men', 'ELEVEN JANG, SONGDO, JOONGI'),
    ...list('wear', 'OUR GEUL, HELLO MOJA, APECE, LANG BANG, ANDER BELL, MAJE SEOUL'), ...list('men', 'FEAR OF BI, CP GONGBANG'), ...list('wear', 'DAL BAM, SE JEOL'), ...list('men', 'TORY BEOT'), ...list('wear', 'SAN DEUL, HAN GYEOL'),
    ...list('cafe', 'GONGGAN TEA'), ...list('shoes', 'BALGIL'), ...list('men', 'NEKTIE'), ...list('wear', 'SARANG'), ...list('bag', 'NAMU TRUNK'), ...list('men', 'SUIT HOUSE'), ...list('wear', 'WEEKEND BOM')],
  [...list('sofa', '나무와 못, 느린의자'), ...list('bed', '포근침구, 구름이불'), ...list('kitchen', '그릇마을, 무쇠솥'), ...list('lamp', '등불상회'), ...list('golf', 'PAR GREEN, BIRDIE SAE'), ...list('camp', '산부엉이, 텐트살롱'), ...list('sport', 'RUN DAY, PADAK'),
    ...list('kitchen', '유리와 흙, 도마'), ...list('bed', '잠의 온도'), ...list('sofa', '거실연구소, LEATHER ON'), ...list('lamp', '향과 초'), ...list('kitchen', '찻잔의 시간'), ...list('sport', 'SWIM CO, YOGA SOM'), ...list('golf', 'GREEN 18'), ...list('camp', 'NORTH GOGAE'), ...list('sport', 'TENNIS HAN'), ...list('golf', 'FAIRWAY MAEUL'),
    ...list('cafe', '마루 찻집'), ...list('sofa', '북유럽 목공소'), ...list('kitchen', '부엌의 달인'), ...list('bed', '목화솜'), ...list('sport', 'KEEP RUN'), ...list('sofa', '큰나무 가구'), ...list('sport', 'BALANCE ON')],
  [...list('kids', '꼬마별, 아기토끼, 작은단추'), ...list('toy', '블록나라'), ...list('kids', '새싹 운동화, 우주유모차'), ...list('toy', '솜인형가게'), ...list('kids', '첫걸음, 도토리옷장'), ...list('toy', '만화성'), ...list('cafe', '꿀벌 아이스크림'), ...list('burger', 'BURGER NINE'), ...list('kids', '놀이마당'),
    ...list('tech', '은하전자, 달빛전자'), ...list('tech', '과수원 기기'), ...list('audio', '소리상자, 울림'), ...list('tech', '찰칵 사진기'), ...list('tech', '바람 청소기'), ...list('books', '5층 책방'), ...list('audio', '헤드폰 연구소'), ...list('cafe', '파랑새 커피'), ...list('desk', '유모차 대여소'), ...list('art', '작은 화랑'), ...list('burger', '번과 패티'),
    ...list('cafe', ''), ...list('cafe', ''), ...list('cafe', ''), ...list('cafe', ''), ...list('cafe', ''), ...list('toy', '꿈의 성 완구'), ...list('tech', '미래가전관')],
  [...list('art', '전시장 하나'), ...list('hall', '매표소'), ...list('art', '전시장 둘'), ...list('desk', '문화강좌 접수'), ...list('hall', '흔대 문화홀'), ...list('books', '강의실'), ...list('cafe', '노을 커피'), ...list('rice', '솥밭'), ...list('noodle', '면사랑채'), ...list('grill', '한우방'), ...list('sushi', '초밥 물결'), ...list('noodle', '딤섬방'),
    ...list('grill', '화덕 30'), ...list('noodle', '평양면가'), ...list('rice', '도원정'), ...list('grill', '숯과 불'), ...list('sushi', '튀김 긴자락'), ...list('rice', '비빔 한그릇'), ...list('cafe', '백미 소프트'), ...list('burger', '파스타 정원'), ...list('noodle', '쌀국수 하루'), ...list('grill', '철판 이야기'), ...list('desk', '고객 라운지'), ...list('desk', 'TAX REFUND')],
];
/** The makers of cosmetics on the first floor. */
export const COSMETICS = ['분내', '이슬빛', 'HWADAM', 'ROSEE', '살구결', 'NUIT 7', 'MOSSE', '달무리'];
