// What each station box looks like inside, taken from photographs of the real halls (Wikimedia
// Commons, viewed as reference only: none of them is shipped or used as a texture). `src` names
// what the photographs show; anything not seen in a photograph is marked as composed there.
//
// The box itself is this game's own: every station is an island platform under a 22 m concourse,
// whatever the real plan. The finishes are what follows the photographs — what the columns are
// clad in and whether they are round, the ceiling, the floor, the screen-door fascia, the frame of
// the name boards.

/** Wall and column claddings. */
export type Finish =
  | 'enamel' // pale enamelled steel panels
  | 'enamelWhite' // white panels, no dado
  | 'enamelOrange' // orange panels (명동: the odd column among the white ones)
  | 'steel' // ribbed stainless steel sheet
  | 'tileBand' // white tiles, 20 cm, with two rows in shades of the line's colour (을지로입구)
  | 'stoneBeige' // beige speckled stone slabs (종각)
  | 'brickRed' // orange-red facing brick, running bond
  | 'brickDark' // dark red-brown brick
  | 'brickFret' // red brick laid in a diagonal fret with paler lines (서울역 Line 4 stairs)
  | 'tileRed' // small red-brown ceramic tiles, stacked
  | 'tileWhite' // white glazed tiles laid upright, dark joints
  | 'tileSmall' // small pale ceramic tiles
  | 'tileIvory' // ivory ceramic tiles, 10 cm, with the line's band (1980s)
  | 'tileWave' // white tiles with a stepped wave of pale blue ones (회현 concourse)
  | 'granite' // grey granite slabs
  | 'stone'; // pale polished stone slabs

export type CeilKind =
  | 'slat' // metal slats with continuous light lines
  | 'panel' // white square panels, recessed fluorescent troffers
  | 'orange' // glossy terracotta metal panels, recessed strips (서울역 Line 4)
  | 'cream' // cream metal cassettes, recessed troffers (서대문)
  | 'jade' // jade-green metal trays with continuous light lines (광화문 platform)
  | 'open' // bare dark slab with ducts, hanging fluorescent lines
  | 'vault'; // platform: a barrel vault of white and grey-blue trays between the columns, flat panels beside it (회현)

export type FloorKind =
  | 'granite' // polished pale grey granite, 60 cm
  | 'beige' // polished beige-grey terrazzo slabs
  | 'pink' // polished pink speckled terrazzo (Line 5)
  | 'tileBeige' // matt beige tiles, 30 cm
  | 'tile' // matt grey tiles, 30 cm
  | 'setts'; // fan-pattern stone setts

export interface ColumnLook {
  round: boolean;
  /** Diameter or width (m). */
  d: number;
  finish: Finish;
  /** A ring of seats round the foot (round columns). */
  seat?: boolean;
  /** A band of darker tiles near the top. */
  cap?: boolean;
  /** Every fourth column wears this instead. */
  accent?: Finish;
}

export interface Look {
  /** Concourse and passage walls. */
  wall: Finish;
  /** Stair walls (default: the concourse wall). */
  stair?: Finish;
  /** Platform columns. */
  col: ColumnLook;
  /** Concourse columns (default: the platform columns). */
  ccol?: ColumnLook;
  ceil: CeilKind;
  /** Platform ceiling (default: the concourse ceiling). */
  pceil?: CeilKind;
  floor: FloorKind;
  /** Platform floor (default: the concourse floor). */
  pfloor?: FloorKind;
  /** Black stone inlays in the floor: a fret round the columns and a guide line (서울역 Line 4). */
  fret?: boolean;
  /** Brick arches along the concourse walls (시청 Line 2). */
  arches?: boolean;
  /** Screen-door fascia: its colour, and whether the line's colour runs along it as a thin stripe. */
  fascia: string;
  stripe: boolean;
  /** Frame of the name boards (default: the line's colour). */
  frame?: string;
  /** What the photographs show. */
  src: string;
}

const WHITE = '#eef0ee';

/** The box of the years the line was built, where no photograph was found. */
const DEFAULT: Look = {
  wall: 'enamel', col: { round: false, d: 0.6, finish: 'enamel' }, ccol: { round: false, d: 0.7, finish: 'enamel' },
  ceil: 'slat', floor: 'granite', fascia: WHITE, stripe: true,
  src: '사진 없음: 구성',
};

/** Looks by `역명|노선`. */
const LOOKS: Record<string, Partial<Look>> = {
  '서울역|4': {
    wall: 'tileSmall', stair: 'brickFret',
    col: { round: true, d: 1.3, finish: 'tileRed', seat: true, cap: true },
    ccol: { round: true, d: 1.0, finish: 'tileRed', cap: true },
    ceil: 'orange', floor: 'granite', fret: true, fascia: WHITE, stripe: true, frame: '#2f8fd0',
    src: '4호선 승강장: 붉은 타일 원기둥과 둘레 의자, 주황 금속 천장, 회색 화강석 바닥의 검은 번개무늬 상감, 번개무늬 벽돌 계단 벽, 대합실 흰 잔타일 벽(모자이크 벽화는 싣지 않음)',
  },
  '서울역|1': {
    wall: 'stone', col: { round: true, d: 0.9, finish: 'tileWhite' },
    ceil: 'panel', pceil: 'open', floor: 'beige', fascia: '#5a2230', stripe: false, frame: '#1f3f7a',
    src: '1호선 승강장: 흰 세로 타일 원기둥, 설비가 드러난 어두운 천장과 매단 형광등 줄, 베이지 테라초 바닥, 자주색 스크린도어 머리띠, 베이지 석재 벽',
  },
  '시청|2': {
    wall: 'brickDark', col: { round: false, d: 0.9, finish: 'brickRed' }, ccol: { round: false, d: 1.0, finish: 'brickDark' },
    ceil: 'panel', floor: 'setts', pfloor: 'tile', arches: true, fascia: WHITE, stripe: true,
    src: '2호선: 승강장 붉은 벽돌 기둥과 회색 잔타일 바닥, 대합실 짙은 벽돌 벽과 아치 벽감, 부채꼴 사고석 바닥, 흰 격자 천장',
  },
  // 지상역(kta-core surface_station.rs): 맞이방 양옆의 전철 타는곳
  '용산|1': {
    wall: 'granite', col: { round: false, d: 0.8, finish: 'enamel' }, ccol: { round: false, d: 0.9, finish: 'granite' },
    ceil: 'panel', floor: 'granite', fascia: '#c9cdcd', stripe: true, frame: '#1f3f7a',
    src: '전철 맞이방: 회색 화강석 큰 판 벽과 검은 걸레받이, 흰 판 천장에 매입등, 윤나는 회색 화강석 바닥, 파란 안내판. 승강장: 흰 네모 기둥, 회색 화강석 바닥, 회색 스크린도어(Flickr·위키미디어 2013~2026)',
  },
  '용산|30': {
    wall: 'granite', col: { round: false, d: 0.8, finish: 'enamel' }, ccol: { round: false, d: 0.9, finish: 'granite' },
    ceil: 'panel', floor: 'granite', fascia: '#c9cdcd', stripe: true, frame: '#1f3f7a',
    src: '용산|1과 같은 맞이방과 승강장(Flickr·위키미디어 2013~2026)',
  },
  '시청|1': {
    wall: 'granite', col: { round: true, d: 0.9, finish: 'tileWhite' },
    ceil: 'panel', floor: 'granite', fascia: '#5a2230', stripe: false, frame: '#1f3f7a',
    src: '1호선: 흰 세로 타일 원기둥, 흰 격자 천장과 매입 형광등, 회색 화강석 바닥과 벽, 자주색 스크린도어 머리띠',
  },
  '회현|4': {
    wall: 'tileWave', col: { round: true, d: 1.1, finish: 'enamelWhite' }, ccol: { round: true, d: 0.9, finish: 'enamelWhite' },
    ceil: 'panel', pceil: 'vault', floor: 'granite', fascia: '#b9898f', stripe: true, frame: '#2f8fd0',
    src: '4호선: 흰 법랑 원기둥, 승강장 가운데 흰색·회청색 띠의 둥근 천장, 회색 화강석 바닥, 분홍빛 스크린도어 머리띠, 대합실 흰 타일 벽의 하늘색 계단무늬',
  },
  '명동|4': {
    wall: 'enamelWhite', col: { round: true, d: 1.3, finish: 'enamelWhite', seat: true, accent: 'enamelOrange' }, ccol: { round: true, d: 0.9, finish: 'enamelWhite' },
    ceil: 'panel', floor: 'beige', fascia: '#97716c', stripe: true, frame: '#2f8fd0',
    src: '4호선: 굵은 흰 법랑 원기둥(사이사이 주황 기둥)과 둘레의 파란 의자, 흰 격자 천장, 베이지 테라초 바닥, 갈색빛 스크린도어 머리띠',
  },
  '을지로입구|2': {
    wall: 'tileBand', col: { round: false, d: 0.7, finish: 'tileBand' }, ccol: { round: true, d: 0.9, finish: 'steel' },
    ceil: 'panel', floor: 'tileBeige', fascia: WHITE, stripe: true,
    src: '2호선: 흰 정사각 타일 벽과 초록 타일 띠, 무광 베이지 타일 바닥, 흰 격자 천장, 대합실 스테인리스 원기둥 (승강장 기둥은 사진에 없어 벽 마감으로 구성)',
  },
  '광화문|5': {
    wall: 'enamelWhite', col: { round: true, d: 1.4, finish: 'enamelWhite' }, ccol: { round: true, d: 1.0, finish: 'enamelWhite' },
    ceil: 'panel', pceil: 'jade', floor: 'pink', fascia: WHITE, stripe: true,
    src: '5호선: 굵은 흰 법랑 원기둥, 승강장 옥색 금속 천장과 이어진 형광등 줄, 분홍빛 테라초 바닥, 흰 머리띠의 보라 줄',
  },
  '종각|1': {
    wall: 'stoneBeige', col: { round: false, d: 0.8, finish: 'stoneBeige' },
    ceil: 'panel', pceil: 'open', floor: 'granite', fascia: WHITE, stripe: true, frame: '#1f3f7a',
    src: '1호선: 베이지 점박이 석재 벽과 사각 기둥, 설비가 드러난 승강장 천장과 매단 형광등, 회색 화강석 바닥, 남색 테 역명판',
  },
  '서대문|5': {
    wall: 'tileSmall', col: { round: true, d: 1.2, finish: 'tileWhite' },
    ceil: 'cream', floor: 'pink', fascia: WHITE, stripe: true,
    src: '5호선: 검은 줄눈의 흰 세로 타일 원기둥, 크림색 금속 천장, 분홍 테라초 바닥, 흰 머리띠의 보라 줄 (벽은 사진에 뚜렷하지 않아 흰 타일로 구성)',
  },
};

export function lookOf(station: string, line: number): Look {
  const l = LOOKS[`${station}|${line}`];
  // a box seen in photographs: its concourse columns follow its platform's unless they are given
  return l ? { ...DEFAULT, ccol: undefined, ...l } : DEFAULT;
}

/** Whether the look of a station box follows photographs (documentation, debug overlay). */
export const lookKnown = (station: string, line: number) => `${station}|${line}` in LOOKS;
