// Where each district's hand-built buildings stand: read at the start of the game (../places.ts), so
// nothing heavy is imported here. A district's folder is its own: places.ts, build.ts, signs.ts, names.json.
import type { HeroPlace } from '../places';
import * as yeonnam from './yeonnam/places';
import * as hapjeong from './hapjeong/places';
import * as sinchon from './sinchon/places';
import * as gongdeok from './gongdeok/places';
import * as gwanghwamun from './gwanghwamun/places';
import * as jongno from './jongno/places';
import * as euljiro from './euljiro/places';
import * as seoulstn from './seoulstn/places';
import * as sogong from './sogong/places';
import * as yongsan from './yongsan/places';
import * as itaewon from './itaewon/places';
import * as sookdae from './sookdae/places';
import * as yeouido from './yeouido/places';
import * as ydp from './ydp/places';
import * as guro from './guro/places';
import * as eunpyeong from './eunpyeong/places';
import * as sangam from './sangam/places';
import * as boramae from './boramae/places';
import * as jamsil from './jamsil/places';
import * as samsung from './samsung/places';
import * as gangnam from './gangnam/places';

export const PLACES: { id: string; heroes: HeroPlace[]; outside: number[] }[] = [
  { id: 'yeonnam', heroes: yeonnam.HEROES, outside: yeonnam.OUTSIDE }, // 연남·연희·홍대 나머지
  { id: 'hapjeong', heroes: hapjeong.HEROES, outside: hapjeong.OUTSIDE }, // 합정·상수·망원
  { id: 'sinchon', heroes: sinchon.HEROES, outside: sinchon.OUTSIDE }, // 신촌·이대·충정로·독립문
  { id: 'gongdeok', heroes: gongdeok.HEROES, outside: gongdeok.OUTSIDE }, // 공덕·마포·애오개
  { id: 'gwanghwamun', heroes: gwanghwamun.HEROES, outside: gwanghwamun.OUTSIDE }, // 광화문·세종대로·서촌·북촌
  { id: 'jongno', heroes: jongno.HEROES, outside: jongno.OUTSIDE }, // 종로·인사동·익선동
  { id: 'euljiro', heroes: euljiro.HEROES, outside: euljiro.OUTSIDE }, // 을지로·명동·시청
  { id: 'seoulstn', heroes: seoulstn.HEROES, outside: seoulstn.OUTSIDE }, // 서울역·숭례문·남대문시장·회현
  { id: 'sogong', heroes: sogong.HEROES, outside: sogong.OUTSIDE }, // 환구단·소공동
  { id: 'yongsan', heroes: yongsan.HEROES, outside: yongsan.OUTSIDE }, // 용산·삼각지·남영
  { id: 'itaewon', heroes: itaewon.HEROES, outside: itaewon.OUTSIDE }, // 이태원·한남·녹사평
  { id: 'sookdae', heroes: sookdae.HEROES, outside: sookdae.OUTSIDE }, // 청파동·숙대 앞
  { id: 'yeouido', heroes: yeouido.HEROES, outside: yeouido.OUTSIDE }, // 여의도
  { id: 'ydp', heroes: ydp.HEROES, outside: ydp.OUTSIDE }, // 영등포·문래·당산·신도림·대림
  { id: 'guro', heroes: guro.HEROES, outside: guro.OUTSIDE }, // 구로디지털단지·문래·양평
  { id: 'eunpyeong', heroes: eunpyeong.HEROES, outside: eunpyeong.OUTSIDE }, // 은평(불광·연신내·응암)
  { id: 'sangam', heroes: sangam.HEROES, outside: sangam.OUTSIDE }, // 상암 DMC
  { id: 'boramae', heroes: boramae.HEROES, outside: boramae.OUTSIDE }, // 보라매·대방동
  { id: 'jamsil', heroes: jamsil.HEROES, outside: jamsil.OUTSIDE }, // 잠실
  { id: 'samsung', heroes: samsung.HEROES, outside: samsung.OUTSIDE }, // 삼성역·테헤란로·봉은사
  { id: 'gangnam', heroes: gangnam.HEROES, outside: gangnam.OUTSIDE }, // 강남역·강남대로·신논현·역삼
];
