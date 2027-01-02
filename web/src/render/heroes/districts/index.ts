// What builds a district's buildings, and what paints its signs: fetched when one comes near.
import type { Kit } from '../kit';
import type { SignPage } from '../mats';

/** districts/<id>/build.ts */
export interface Builders {
  BUILD: Record<string, (k: Kit) => void>;
  names?: Record<string, { t: string; f: string }>;
  glyphs?: unknown;
}
/** districts/<id>/signs.ts */
export interface Painter {
  drawSigns(p: SignPage): void;
  /** Width and height of its page (px). */
  PAGE?: [number, number];
  /** The common pictures (../common.ts) are on it already. */
  whole?: boolean;
}
export const BUILDERS: Record<string, () => Promise<Builders>> = {
  hongdae: () => import('../hongdae'),
  yeonnam: () => import('./yeonnam/build'),
  hapjeong: () => import('./hapjeong/build'),
  sinchon: () => import('./sinchon/build'),
  gongdeok: () => import('./gongdeok/build'),
  gwanghwamun: () => import('./gwanghwamun/build'),
  jongno: () => import('./jongno/build'),
  euljiro: () => import('./euljiro/build'),
  seoulstn: () => import('./seoulstn/build'),
  sogong: () => import('./sogong/build'),
  yongsan: () => import('./yongsan/build'),
  itaewon: () => import('./itaewon/build'),
  sookdae: () => import('./sookdae/build'),
  yeouido: () => import('./yeouido/build'),
  ydp: () => import('./ydp/build'),
  guro: () => import('./guro/build'),
  eunpyeong: () => import('./eunpyeong/build'),
  sangam: () => import('./sangam/build'),
  boramae: () => import('./boramae/build'),
  jamsil: () => import('./jamsil/build'),
  samsung: () => import('./samsung/build'),
  gangnam: () => import('./gangnam/build'),
};
export const PAINTERS: Record<string, () => Promise<Painter>> = {
  hongdae: () => import('../signs'),
  yeonnam: () => import('./yeonnam/signs'),
  hapjeong: () => import('./hapjeong/signs'),
  sinchon: () => import('./sinchon/signs'),
  gongdeok: () => import('./gongdeok/signs'),
  gwanghwamun: () => import('./gwanghwamun/signs'),
  jongno: () => import('./jongno/signs'),
  euljiro: () => import('./euljiro/signs'),
  seoulstn: () => import('./seoulstn/signs'),
  sogong: () => import('./sogong/signs'),
  yongsan: () => import('./yongsan/signs'),
  itaewon: () => import('./itaewon/signs'),
  sookdae: () => import('./sookdae/signs'),
  yeouido: () => import('./yeouido/signs'),
  ydp: () => import('./ydp/signs'),
  guro: () => import('./guro/signs'),
  eunpyeong: () => import('./eunpyeong/signs'),
  sangam: () => import('./sangam/signs'),
  boramae: () => import('./boramae/signs'),
  jamsil: () => import('./jamsil/signs'),
  samsung: () => import('./samsung/signs'),
  gangnam: () => import('./gangnam/signs'),
};
