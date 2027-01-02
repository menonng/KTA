// Who has what on the department store's two lower floors: made-up names (docs/districts/yeouido.md 12), in the order of storebase.ts.
import type { Kind } from './storenames';
/** How a place to eat looks: its front, its floor, what it cooks. */
export type Dish = 'soup' | 'rice' | 'noodle' | 'fry' | 'sushi' | 'grill' | 'burger' | 'bun' | 'bread' | 'coffee' | 'tea' | 'sweet' | 'gift';
export type Eat = [string, Dish];
const eat = (d: Dish, s: string): Eat[] => s.split(',').map((n) => [n.trim(), d]);
export const FOODS: Eat[] = [
  // the street towards the flats
  ...eat('noodle', '호우골 딤섬'), ...eat('rice', '왕사부 반점'), ...eat('soup', '맑은곰탕집'), ...eat('noodle', 'PHO 부엌'), ...eat('fry', '솔꽃 텐동'), ...eat('sushi', '성게마을'), ...eat('burger', 'FOUR GUYZ'), ...eat('grill', 'LA BRASIA'), ...eat('grill', 'SUTE BBQ'), ...eat('soup', '삼혈 해물탕'), ...eat('sushi', '봉네 초밥'), ...eat('bun', '대만골목'), ...eat('rice', '강네 솥밥'), ...eat('noodle', '국시꼬리'), ...eat('grill', '불판의 밤'),
  // the two rows back to back: towards the aisle, towards the street
  ...eat('coffee', 'NAKTA COFFEE'), ...eat('tea', 'SUPER MALCHA'), ...eat('bread', 'TEDDY BUTTER'), ...eat('sweet', '하트 티라미'), ...eat('bread', 'LONDON BAGLE'), ...eat('sweet', 'CAFE RAYER'), ...eat('coffee', 'TAYLOR BEANS'), ...eat('tea', '오설향'), ...eat('sweet', '찹쌀공방'), ...eat('bread', '소금빵집'), ...eat('sweet', 'SOFT SERVE 22'), ...eat('coffee', 'DRIP DONGNE'),
  ...eat('bun', '서울만두방'), ...eat('fry', '바삭튀김'), ...eat('burger', 'EGG SLOT'), ...eat('rice', '돌솥상회'), ...eat('fry', '닭한입'), ...eat('noodle', '마라정거장'), ...eat('sushi', '유부주머니'), ...eat('soup', '들깨방앗간'), ...eat('burger', 'PASTRAMI ST'), ...eat('noodle', '평양식 냉면'), ...eat('rice', '카레공장'), ...eat('bun', '꽈배기네'),
  // the towers' end: presents, rice cakes, tea
  ...eat('gift', '명인의 장독'), ...eat('gift', '쌀과 떡'), ...eat('tea', '잎과 물'), ...eat('gift', '홍삼정원'), ...eat('sweet', '한과담'), ...eat('gift', '참기름집'),
  // beside the cores
  ...eat('sweet', '금옥정'), ...eat('fry', 'LE PREAK'), ...eat('bun', '탐강'), ...eat('bread', '태극제과점'), ...eat('coffee', 'MILBON'), ...eat('grill', '꼬치명가'), ...eat('bread', 'ARTISTE PAIN'), ...eat('sushi', '김밥의 정석'), ...eat('sweet', '캔디정거장'), ...eat('tea', '콤부차바'),
];
export const DELIS: Eat[] = [...eat('bread', 'PARIS CRUST'), ...eat('sweet', '금옥정 양갱'), ...eat('fry', '고로케 1번지'), ...eat('rice', '반찬마당'), ...eat('bun', '찐빵연구소'), ...eat('sweet', 'MACARON BOX'), ...eat('sushi', '도시락 정원'), ...eat('bread', 'BAGUETTE 7'), ...eat('sweet', 'GELATO SEO')];
/** What is written in lights over the trucks and on their sides. */
export const TRUCKS8: [string, string][] = [['Oh my yummy', 'Gourmand'], ["Let's Delish", '한솔냉국수'], ['Enjoy your bite', 'GOOD MOOD'], ['So Delicious', '돌장각'], ['Hungry Alley', 'ROLL ON'], ['Night Snack', '전주선빔'], ['Yum Yum', '리앙롤'], ['One More Dish', '샤부미담']];
export const YOUNGS: [string, Kind][] = [
  ['MATTIN', 'wear'], ['EMISS', 'bag'], ['THATNEVER', 'men'], ['INSILENT', 'men'], ['COOR DAY', 'men'], ['ROCKPISH', 'shoes'],
  ['STEEL BOOKS', 'books'], ['POINT OF YOU', 'books'], ['UNIFORM B', 'men'], ['DEPOUN', 'wear'], ['STAND OYL', 'bag'],
  ['NIKKE RUSH', 'sport'], ['ADIDAD COURT', 'sport'], ['ARKAT', 'wear'], ['ARKAT HOME', 'kitchen'], ['CASE TEEFY', 'tech'], ['CROCO', 'shoes'], ['MARITHE S', 'wear'], ['O.I.SEA', 'men'], ['30CM GALLERY', 'wear'], ['GLOW YEON', 'wear'], ['VANS DAY', 'shoes'], ['FILM ROLL', 'art'], ['SOUND DONGNE', 'audio'], ['HALF MOON', 'wear'],
  ['COVERNOT', 'men'], ['LEE DENIM', 'wear'], ['LMOOD', 'men'], ['GARDEN OF MIND', 'wear'], ['CAP LAB', 'bag'],
  ['DRINK SHOP', 'cafe'], ['FOLT BURGER', 'burger'],
  ['SOCK SHOP', 'wear'], ['RING BAR', 'jewel'], ['GLASSES LAB', 'watch'], ['SCENT ROOM', 'lamp'], ['BEANIE', 'wear'], ['CHARM BAR', 'jewel'],
];
