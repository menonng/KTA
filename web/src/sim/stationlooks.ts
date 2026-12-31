// What each station box looks like inside, taken from photographs of the real halls (Wikimedia
// Commons and the transfer survey, viewed as reference only: none of them is shipped or used as a
// texture). `src` names what the photographs show; anything not seen in a photograph is marked as
// composed there.
//
// The box itself is this game's own (kta_core::subway). The finishes are what follows the
// photographs: claddings by their piece size and colour, the ceiling and its lamps, the floor, the
// columns, the screen-door header and what is above it, the line belt with its name plates, the
// boards, benches and adverts. A station with no photograph takes the look of the years its line
// was built (`BASE`), which was itself drawn from the line's photographed stations.

import type { PieceSpec } from '../render/piecepaint';

/** Claddings drawn from Poly Haven photographs or with a pattern of their own (render/stationfinish.ts). */
export type SpecialFinish =
  | 'steel' // ribbed stainless steel sheet
  | 'tileBand' // white tiles, 20 cm, with two rows in shades of the line's colour (을지로입구)
  | 'brickRed' // orange-red facing brick, running bond
  | 'brickDark' // dark red-brown brick
  | 'brickFret' // red brick laid in a diagonal fret with paler lines (서울역 Line 4 stairs)
  | 'tileRosette' // white tiles with printed flowers in a falling stair (불광 Line 3)
  | 'tileChevron' // long tiles in rust and cream chevrons (구파발)
  | 'mosaicFrame' // red-brown mosaic with a stepped dark frame, in pale stone (이촌 Line 4)
  | 'tileTerrace' // cream brick tiles with drifts of teal and salmon (을지로3가 Line 2)
  | 'tileBlocks' // white tiles with short runs of blue (을지로3가 Line 3, its passage)
  | 'tileWave'; // white tiles with a stepped wave of pale blue ones (회현 concourse)

/** Claddings laid of equal pieces (render/stationtiles.ts). Colours are read off photographs by eye. */
export const WALLS = {
  // ---- glazed tiles
  /** 신촌, 문래: warm white 20 cm tiles, dark joints. */
  tile20: { w: 0.2, h: 0.2, tone: '#ddd6c9', joint: '#6d675f', jw: 6, vary: 0.045, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.008 },
  /** 삼각지 Line 4: the same with blue tiles scattered in it. */
  tile20blue: { w: 0.2, h: 0.2, tone: '#e4dccf', joint: '#6d675f', jw: 6, vary: 0.04, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.008, mix: [[0.06, '#7fb9c6']] },
  /** 망원, 공덕 Line 6: white tiles over the belt, cream under it. */
  tileCream: { w: 0.2, h: 0.1, tone: '#e6e6e2', joint: '#4b463c', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.009, rows: [[0, 19, '#dccb96']] },
  /** The same in 20 cm squares (공덕 Line 6 by its photographs). */
  tileCream20: { w: 0.24, h: 0.2, tone: '#e7e7e4', joint: '#4b463c', jw: 7, vary: 0.04, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.008, rows: [[0, 6, '#dfcf9c']] },
  /** 합정 Line 2, 영등포구청: cream tiles set upright. */
  tileUp: { w: 0.1, h: 0.2, tone: '#d9cfb4', joint: '#57503f', jw: 6, vary: 0.06, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.01 },
  /** Round columns of the 1990s: narrow white tiles upright, black joints (종로3가, 충정로, 서대문, 공덕 5). */
  tileColumn: { w: 0.09, h: 0.2, tone: '#eeece6', joint: '#2c2b29', jw: 7, vary: 0.03, grain: 'glaze', rough: 0.17, bevel: 4, tilt: 0.006 },
  /** 상수: pale blue-grey. */
  tilePink: { w: 0.095, h: 0.2, tone: '#c9a39c', joint: '#54403d', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.007 },
  tileGreen: { w: 0.095, h: 0.2, tone: '#7fa06a', joint: '#33402b', jw: 6, vary: 0.06, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.007 },
  tileLeaf: { w: 0.2, h: 0.2, tone: '#ccd3aa', joint: '#46492f', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.008 },
  tileNavy: { w: 0.05, h: 0.043, tone: '#243d7a', joint: '#8f949c', jw: 5, bond: 0.5, vary: 0.07, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.008 },
  tileMint: { w: 0.2, h: 0.2, tone: '#c3d0c8', joint: '#2f3634', jw: 7, vary: 0.04, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.008 },
  tileRust: { w: 0.095, h: 0.2, tone: '#96502f', joint: '#cbbfa6', jw: 5, vary: 0.12, grain: 'glaze', rough: 0.22, bevel: 4, tilt: 0.008 },
  tileYellow: { w: 0.095, h: 0.2, tone: '#d0ab4c', joint: '#5a4a22', jw: 6, vary: 0.06, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.007 },
  tileSky: { w: 0.095, h: 0.2, tone: '#a9c0c9', joint: '#46525a', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 4, tilt: 0.007 },
  /** 삼각지 Line 6: turquoise blue. */
  tileBlue: { w: 0.095, h: 0.2, tone: '#4f9fbd', joint: '#22455a', jw: 6, vary: 0.11, grain: 'glaze', rough: 0.17, bevel: 4, tilt: 0.008 },
  /** 당산 Line 2: long pale blue and teal tiles of several batches, stacked. */
  tileGlass: { w: 0.15, h: 0.06, tone: '#8db4c2', joint: '#4d5c61', jw: 6, vary: 0.08, grain: 'glaze', rough: 0.16, bevel: 4, tilt: 0.01, mix: [[0.2, '#6c9cc6'], [0.22, '#7fb1b4'], [0.14, '#a7c9cf']] },
  /** 충정로 Line 2, 아현: grey upright tiles of several batches. */
  tileGrey: { w: 0.095, h: 0.2, tone: '#978f86', joint: '#4b4745', jw: 6, vary: 0.13, rows: [[2, 4, '#5f5c5b'], [12, 13, '#5f5c5b']], grain: 'glaze', rough: 0.3, bevel: 4, tilt: 0.01 },
  /** 종로3가 Line 1, 을지로3가 Line 2: long straw-coloured tiles in running bond. */
  tileStraw: { w: 0.22, h: 0.065, tone: '#c9b586', joint: '#4a3d28', jw: 7, bond: 0.5, vary: 0.09, grain: 'glaze', rough: 0.3, bevel: 4, tilt: 0.012 },
  /** 종각: the same laid pale blue. */
  tileIce: { w: 0.21, h: 0.065, tone: '#c3ccd1', joint: '#3f474e', jw: 7, bond: 0.5, vary: 0.05, grain: 'glaze', rough: 0.24, bevel: 4, tilt: 0.01 },
  /** 을지로3가 Line 3 columns: a checker of white and brown stacks. */
  tileCheck: { w: 0.1, h: 0.2, tone: '#e9e2d2', joint: '#4b4238', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.22, bevel: 4, tilt: 0.008, check: [3, 3, '#9b5230'] },
  /** 서울역 Line 4: small red-brown tiles, stacked. */
  tileRed: { w: 0.2, h: 0.065, tone: '#8f3d29', joint: '#35180f', jw: 6, vary: 0.17, grain: 'glaze', rough: 0.32, bevel: 4, tilt: 0.012 },
  /** 서울역 Line 4 concourse: small pale tiles. */
  tileBrick: { w: 0.2, h: 0.1, tone: '#d6cfae', joint: '#3c3a30', jw: 8, bond: 0.5, vary: 0.05, grain: 'glaze', rough: 0.24, bevel: 5, tilt: 0.011 },
  tileSmall: { w: 0.2, h: 0.065, tone: '#e2ded3', joint: '#837d72', jw: 5, vary: 0.05, grain: 'glaze', rough: 0.24, bevel: 4, tilt: 0.01 },
  /** 녹사평, 이태원 and other late halls: small grey-green mosaic. */
  mosaic: { w: 0.05, h: 0.05, tone: '#b7bdb2', joint: '#74796f', jw: 4, vary: 0.16, grain: 'glaze', rough: 0.26, bevel: 3, tilt: 0.014 },
  /** 공덕's passage between Lines 5 and 6: butter-yellow squares, wide black joints. */
  tileButter: { w: 0.2, h: 0.2, tone: '#d9cba0', joint: '#2f2b22', jw: 8, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.008 },
  /** 종로3가's passage: small, nearly black-red bricks with dull joints. */
  brickDeep: { w: 0.2, h: 0.075, tone: '#4d2923', joint: '#2b211d', jw: 9, bond: 0.5, vary: 0.2, grain: 'matt', amount: 1.6, rough: 0.62, bevel: 4, tilt: 0.02, mix: [[0.2, '#3d211e'], [0.12, '#5d342a']] },
  /** 을지로3가's passage: blue and white by turns. */
  tileNavyCheck: { w: 0.15, h: 0.15, tone: '#e6e7e4', joint: '#3a4046', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.009, check: [1, 1, '#2f5c93'] },
  /** 연신내 Line 3 across the tracks: cream tiles upright, single brown ones strewn in. */
  tileFleck: { w: 0.1, h: 0.2, tone: '#dbd4c5', joint: '#6b6253', jw: 6, vary: 0.05, grain: 'glaze', rough: 0.22, bevel: 5, tilt: 0.009, mix: [[0.05, '#96593a'], [0.05, '#b98a68']] },
  /** 도림천: white squares with double rows of pale green. */
  tileMeadow: { w: 0.2, h: 0.2, tone: '#e2e2da', joint: '#3a3e38', jw: 7, vary: 0.04, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.008, rows: [[2, 3, '#b4cd9b'], [12, 13, '#b4cd9b']] },
  /** 충정로 Line 5's side walls: yellow-green squares, black joints. */
  tileLime: { w: 0.2, h: 0.2, tone: '#b3b878', joint: '#2e3020', jw: 7, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.008 },
  // ---- enamelled and painted metal
  /** 종로3가 Line 5 across the tracks: broad pear-green plates. */
  enamelPear: { w: 1.2, h: 1.1, tone: '#a9aa58', joint: '#33341d', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.22, bevel: 8, tilt: 0.003 },
  /** 공덕 Line 5 across the tracks: yellow planks. */
  plankYellow: { w: 2.4, h: 0.4, tone: '#c9b23c', joint: '#3d3512', jw: 10, vary: 0.03, grain: 'enamel', rough: 0.24, bevel: 14, tilt: 0.004 },
  /** 녹사평's platform: warm grey panels over a coral foot. */
  enamelCoral: { w: 1.2, h: 1.1, tone: '#c9c3ba', joint: '#3a3632', jw: 10, vary: 0.015, grain: 'enamel', rough: 0.2, bevel: 8, tilt: 0.003, rows: [[0, 0, '#c4625c']] },
  /** 삼각지's walkway passages: grey enamel plates set upright. */
  enamelGrey: { w: 0.8, h: 1.1, tone: '#b3b5b6', joint: '#3c3e40', jw: 8, vary: 0.02, grain: 'enamel', rough: 0.2, bevel: 9, tilt: 0.003 },
  /** 명동, 광화문: tall white enamel plates, black joints. */
  enamel: { w: 0.8, h: 1.0, tone: '#e9ebe8', joint: '#2f3233', jw: 9, vary: 0.012, grain: 'enamel', rough: 0.12, bevel: 9, tilt: 0.003 },
  /** 이대: tall enamel plates, some pink, lime and blue. */
  enamelMix: { w: 0.8, h: 2.3, tone: '#e6e7e4', joint: '#3a3d3d', jw: 9, vary: 0.012, grain: 'enamel', rough: 0.14, bevel: 9, tilt: 0.003, mix: [[0.14, '#a9ae52'], [0.13, '#d3a2b0'], [0.11, '#a5c0cd']] },
  /** 명동's odd orange column. */
  enamelOrange: { w: 0.2, h: 0.2, tone: '#c4562a', joint: '#5a2412', jw: 5, vary: 0.05, grain: 'glaze', rough: 0.2, bevel: 5, tilt: 0.006 },
  /** 합정 Line 6 walls: broad cream plates. */
  enamelCream: { w: 1.2, h: 1.1, tone: '#d9d2be', joint: '#3d3a33', jw: 9, vary: 0.015, grain: 'enamel', rough: 0.2, bevel: 8, tilt: 0.003, rows: [[0, 1, '#e9e8e1']] },
  /** 합정 Line 6 columns and the transfer square: glossy yellow-green enamel. */
  enamelLime: { w: 0.75, h: 1.05, tone: '#a3ab33', joint: '#24261a', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.09, bevel: 9, tilt: 0.003 },
  /** 공덕 Line 6 columns: mustard enamel. */
  enamelRed: { w: 0.75, h: 1.05, tone: '#a8323a', joint: '#241214', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.12, bevel: 9, tilt: 0.003 },
  enamelTeal: { w: 0.9, h: 1.1, tone: '#2b7a72', joint: '#10231f', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.2, bevel: 9, tilt: 0.004 },
  enamelMustard: { w: 0.75, h: 1.05, tone: '#c79a35', joint: '#2a2418', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.12, bevel: 9, tilt: 0.003 },
  /** 여의도 Line 5: white plates between red ribs. */
  enamelRib: { w: 1.2, h: 2.2, tone: '#e4e1da', joint: '#a83a2c', jw: 90, vary: 0.012, grain: 'enamel', rough: 0.16, bevel: 12, tilt: 0.003, upright: true },
  /** 충정로 and 공덕 Line 5: broad yellow-green planks laid level. */
  plankLime: { w: 2.4, h: 0.4, tone: '#a7a253', joint: '#3b3a20', jw: 10, vary: 0.03, grain: 'enamel', rough: 0.24, bevel: 14, tilt: 0.004 },
  /** 서대문, 애오개: grey planks. */
  plankGrey: { w: 2.4, h: 0.3, tone: '#a5a4a0', joint: '#44433f', jw: 10, vary: 0.03, grain: 'enamel', rough: 0.3, bevel: 14, tilt: 0.004 },
  /** Boxes on the platforms and over the screen doors: pale painted steel. */
  panelWhite: { w: 1.25, h: 1.6, tone: '#dfe1e0', joint: '#7b7f80', jw: 8, vary: 0.01, grain: 'enamel', rough: 0.3, bevel: 8, tilt: 0.002 },
  /** Over the doors of 서울역 1, 시청 1, 홍대입구 2, 명동, 회현: wine red. */
  panelWine: { w: 1.25, h: 1.6, tone: '#5f2a31', joint: '#2c1417', jw: 8, vary: 0.02, grain: 'enamel', rough: 0.3, bevel: 8, tilt: 0.002 },
  /** Over the doors of Lines 6 and 9 and the railways: brushed metal. */
  panelMetal: { w: 1.25, h: 0.55, tone: '#a9adae', joint: '#4f5354', jw: 8, vary: 0.02, grain: 'brush', rough: 0.34, metal: 0.55, bevel: 8, tilt: 0.002 },
  // ---- stone and mineral
  /** Polished pale granite plates, 60 x 90 (서울역 1). */
  stonePale: { w: 0.9, h: 0.6, tone: '#cfc7b8', joint: '#8b8476', jw: 5, vary: 0.05, grain: 'granite', amount: 0.35, rough: 0.22, bevel: 1.5, tilt: 0.002 },
  /** 종각 concourse: speckled beige slabs. */
  stoneBeige: { w: 0.6, h: 0.6, tone: '#bfb298', joint: '#6e6552', jw: 5, vary: 0.05, grain: 'granite', rough: 0.24, bevel: 1.5, tilt: 0.002 },
  /** 시청 Line 1 passages: grey granite, 1.2 m courses in running bond. */
  granite: { w: 1.2, h: 0.6, tone: '#b4b3b1', joint: '#6b6b6b', jw: 5, bond: 0.5, vary: 0.05, grain: 'granite', amount: 0.7, rough: 0.3, bevel: 1.5, tilt: 0.002 },
  /** 홍대입구, 공덕 of the airport railway: charcoal stoneware, 120 x 60. */
  slate: { w: 1.2, h: 0.6, tone: '#55565a', joint: '#2b2c2f', jw: 6, vary: 0.09, grain: 'slate', amount: 0.55, rough: 0.48, bevel: 1.5, tilt: 0.003 },
  /** Charcoal with paler grey upright stripes (공덕's railway passage). */
  slateStripe: { w: 0.3, h: 3.0, tone: '#56585b', joint: '#36383a', jw: 5, vary: 0.05, grain: 'matt', rough: 0.5, bevel: 2, tilt: 0.003, mix: [[0.34, '#8d9091']] },
  /** Long passages of the railway stations (홍대입구; the paler one 디지털미디어시티): fibre-cement plates. */
  fibre: { w: 1.2, h: 0.8, tone: '#77797c', joint: '#3b3c3f', jw: 7, vary: 0.04, grain: 'matt', amount: 0.8, rough: 0.56, bevel: 2, tilt: 0.002 },
  fibrePale: { w: 1.5, h: 0.62, tone: '#a9a7a3', joint: '#55534f', jw: 7, vary: 0.04, grain: 'matt', amount: 0.8, rough: 0.5, bevel: 2, tilt: 0.002 },
  /** Line 9: large pale stoneware, tight dark joints. */
  gres: { w: 1.2, h: 0.75, tone: '#cfcdc8', joint: '#5c5b59', jw: 7, vary: 0.02, grain: 'matt', amount: 0.4, rough: 0.34, bevel: 2, tilt: 0.003 },
  /** Its columns: white coated sheet, curved. */
  coated: { w: 0.8, h: 1.45, tone: '#dcdedd', joint: '#77797a', jw: 6, vary: 0.012, grain: 'enamel', rough: 0.26, metal: 0.1, bevel: 6, tilt: 0.002 },
  /** Railway halls' columns: mid-grey coated sheet. */
  coatedGrey: { w: 0.9, h: 1.45, tone: '#a7abac', joint: '#5c6062', jw: 6, vary: 0.015, grain: 'enamel', rough: 0.3, metal: 0.3, bevel: 6, tilt: 0.002 },
} satisfies Record<string, PieceSpec>;
export type Finish = keyof typeof WALLS | SpecialFinish;

/** Floors laid of equal slabs. `sheen`: how much of the ceiling's light they mirror. */
export const FLOORS = {
  /** Polished pale grey granite, 60 cm. */
  granite: { w: 0.6, h: 0.6, tone: '#b9b6b0', joint: '#5f5d59', jw: 3, vary: 0.04, grain: 'granite', rough: 0.13, bevel: 1, tilt: 0.002, sheen: 1 },
  /** 이대, 회현, 상수: darker speckled granite. */
  graniteGrey: { w: 0.6, h: 0.6, tone: '#9c9b98', joint: '#4c4b49', jw: 3, vary: 0.05, grain: 'granite', rough: 0.15, bevel: 1, tilt: 0.002, sheen: 1 },
  /** 용산's front steps: dark grey sawn granite. */
  stepsDark: { w: 0.9, h: 0.42, tone: '#5d605f', joint: '#34363a', jw: 4, bond: 0.5, vary: 0.06, grain: 'granite', rough: 0.55, bevel: 1.5, tilt: 0.003, sheen: 0 },
  /** 노량진, a platform in the open: flamed grey-brown granite. */
  flamed: { w: 0.6, h: 0.6, tone: '#746c60', joint: '#433e37', jw: 4, vary: 0.05, grain: 'granite', rough: 0.62, bevel: 1.5, tilt: 0.003, sheen: 0 },
  /** 홍대입구, 합정: beige terrazzo tiles, 40 cm. */
  terrazzo: { w: 0.4, h: 0.4, tone: '#beb29b', joint: '#71674f', jw: 4, vary: 0.07, grain: 'terrazzo', rough: 0.17, bevel: 1.5, tilt: 0.003, sheen: 0.8 },
  /** 명동, 서울역 1: larger beige-grey slabs. */
  beige: { w: 0.8, h: 0.8, tone: '#bdb3a0', joint: '#6b614e', jw: 3, vary: 0.04, grain: 'terrazzo', rough: 0.15, bevel: 1, tilt: 0.002, sheen: 1 },
  /** Line 5: pink speckled granite. */
  pink: { w: 0.6, h: 0.6, tone: '#c9b2a8', joint: '#76625a', jw: 3, vary: 0.05, grain: 'granite', rough: 0.14, bevel: 1, tilt: 0.002, sheen: 1 },
  /** 홍대입구's passage: charcoal stoneware, 60 x 30. */
  slateTile: { w: 0.6, h: 0.3, tone: '#55575a', joint: '#2e2f31', jw: 5, bond: 0.5, vary: 0.08, grain: 'slate', amount: 0.55, rough: 0.34, bevel: 1.5, tilt: 0.004, sheen: 0.5 },
  /** 삼각지: rose, grey and straw granite mixed. */
  graniteMix: { w: 0.5, h: 0.5, tone: '#b8b0a8', joint: '#5f5953', jw: 3, vary: 0.05, grain: 'granite', rough: 0.15, bevel: 1, tilt: 0.002, sheen: 0.9, mix: [[0.24, '#a89a90'], [0.18, '#c3b39d']] },
  /** 을지로3가: grey and beige planks mixed. */
  plankMix: { w: 1.2, h: 0.3, tone: '#aaa8a2', joint: '#56544f', jw: 3, bond: 0.5, vary: 0.06, grain: 'granite', rough: 0.18, bevel: 1, tilt: 0.002, sheen: 0.8, mix: [[0.3, '#c0b8a6'], [0.2, '#8b8984']] },
  /** 을지로입구: matt beige tiles, 20 x 30. */
  tileBeige: { w: 0.3, h: 0.2, tone: '#b3a68f', joint: '#5a513f', jw: 7, vary: 0.09, grain: 'matt', rough: 0.45, bevel: 3, tilt: 0.006, sheen: 0.4 },
  /** 시청 Line 2 platform: matt grey tiles. */
  tile: { w: 0.3, h: 0.3, tone: '#a5a4a0', joint: '#5d5c59', jw: 6, vary: 0.07, grain: 'matt', rough: 0.42, bevel: 3, tilt: 0.005, sheen: 0.4 },
  /** 당산 Line 2's platforms: pale grey tiles, single dark ones by turns. */
  tileDot: { w: 0.2, h: 0.2, tone: '#b3b1ac', joint: '#6f6e6a', jw: 5, vary: 0.06, grain: 'matt', rough: 0.36, bevel: 3, tilt: 0.004, sheen: 0.5, paint: (i, j) => (j % 2 === 0 && (i + j) % 4 === 0 ? '#5f5f60' : null) },
  /** 충정로, 아현 Line 2: small pale tiles, 15 cm. */
  tileSmall: { w: 0.15, h: 0.15, tone: '#b9b3a8', joint: '#6b655a', jw: 6, vary: 0.07, grain: 'matt', rough: 0.4, bevel: 3, tilt: 0.006, sheen: 0.45 },
  /** Railway halls: dark stoneware planks. */
  slate: { w: 0.9, h: 0.3, tone: '#5f5f5f', joint: '#343434', jw: 4, bond: 0.33, vary: 0.13, grain: 'slate', amount: 0.6, rough: 0.4, bevel: 1.5, tilt: 0.004, sheen: 0.42 },
} satisfies Record<string, PieceSpec & { sheen: number }>;
/** 'setts': fan-pattern stone setts (시청 Line 2 concourse; a Poly Haven photograph). */
export type FloorKind = keyof typeof FLOORS | 'setts';

/**
 * Ceilings: the trays, and the lamps set in them. Lamp rows run every 2.4 m along the hall (the
 * floors mirror them there): `lamp` = [width, length of a fitting, metres from one to the next,
 * brightness], all m; a length of the full pitch is one continuous line.
 */
export interface CeilSpec extends PieceSpec { lamp?: [number, number, number, number]; frame?: string; sheen: number; pool: number; /** Mirrors the tubes along its foot (u: metres from them). */ gloss?: number }
export const CEILS = {
  /** Metal slats, continuous lines (the box of no photograph). */
  slat: { w: 2.4, h: 0.15, tone: '#b9bbbc', joint: '#6e7071', jw: 14, vary: 0.02, grain: 'enamel', rough: 0.45, metal: 0.2, bevel: 10, tilt: 0.004, lamp: [0.18, 2.4, 2.4, 2.3], frame: '#8a8d8f', sheen: 1, pool: 0.75 },
  /** 신촌, 시청: white trays, 60 cm, single fittings. */
  panel: { w: 0.6, h: 0.6, tone: '#d6d7d4', joint: '#7a7c7d', jw: 9, vary: 0.02, grain: 'matt', amount: 0.5, rough: 0.7, bevel: 4, tilt: 0.004, lamp: [0.26, 1.2, 2.4, 2.8], frame: '#8f9396', sheen: 0.5, pool: 1 },
  /** 이대, 을지로3가: white metal, 60 x 120, long fittings. */
  panelLong: { w: 0.6, h: 1.2, tone: '#d3d5d5', joint: '#717476', jw: 8, vary: 0.015, grain: 'enamel', rough: 0.35, metal: 0.2, bevel: 6, tilt: 0.004, lamp: [0.2, 1.8, 2.4, 2.8], frame: '#a4a7a8', sheen: 0.75, pool: 0.9 },
  /** 합정, 상수, 충정로: beige metal trays. */
  beige: { w: 0.6, h: 1.2, tone: '#c9bfa6', joint: '#6b614c', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.34, metal: 0.25, bevel: 7, tilt: 0.005, lamp: [0.22, 1.2, 2.4, 2.7], frame: '#8a8474', sheen: 0.55, pool: 1 },
  /** 서대문, 여의도: cream cassettes. */
  cream: { w: 0.6, h: 0.6, tone: '#d3c19d', joint: '#77643f', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.35, metal: 0.25, bevel: 7, tilt: 0.005, lamp: [0.24, 1.2, 2.4, 2.8], frame: '#9b8c6c', sheen: 0.5, pool: 1 },
  /** 공덕, 충정로 Line 5: yellow-green trays. */
  lime: { w: 1.2, h: 0.6, tone: '#a8a468', joint: '#4d4b2a', jw: 10, vary: 0.03, grain: 'enamel', rough: 0.4, metal: 0.15, bevel: 8, tilt: 0.005, lamp: [0.24, 1.2, 2.4, 2.8], frame: '#8f8c66', sheen: 0.5, pool: 1 },
  /** 서울역 Line 4: glossy terracotta trays. */
  orange: { w: 1.2, h: 0.6, tone: '#b4552a', joint: '#451c0b', jw: 9, vary: 0.05, grain: 'enamel', rough: 0.22, metal: 0.35, bevel: 9, tilt: 0.005, lamp: [0.16, 2.0, 2.4, 2.4], frame: '#cfc8ba', sheen: 0.8, pool: 0.9 },
  /** 광화문 platform: jade trays, continuous lines. */
  jade: { w: 2.4, h: 0.6, tone: '#4b8674', joint: '#152d27', jw: 9, vary: 0.05, grain: 'enamel', rough: 0.24, metal: 0.35, bevel: 9, tilt: 0.005, lamp: [0.16, 2.4, 2.4, 2.4], frame: '#cdd5d0', sheen: 0.8, pool: 0.9 },
  /** Railway halls: pale grey perforated trays, short fittings two by two. */
  grey: { w: 0.6, h: 1.2, tone: '#a9abab', joint: '#5a5c5d', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.45, metal: 0.3, bevel: 6, tilt: 0.004, lamp: [0.18, 0.95, 1.6, 2.8], frame: '#6f7273', sheen: 0.55, pool: 1 },
  /** Line 9: white trays, long fittings. */
  white: { w: 1.2, h: 1.2, tone: '#dcdddb', joint: '#8c8e8e', jw: 7, vary: 0.01, grain: 'enamel', rough: 0.42, metal: 0.05, bevel: 5, tilt: 0.003, lamp: [0.16, 1.5, 2.4, 2.9], frame: '#c3c5c5', sheen: 0.65, pool: 0.9 },
  /** Passages: grey or white trays with the tubes set across the way (홍대입구; 삼각지, 시청). */
  crossGrey: { w: 0.6, h: 1.2, tone: '#8d8f8e', joint: '#4c4e4f', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.45, metal: 0.2, bevel: 6, tilt: 0.004, lamp: [1.5, 0.14, 2.4, 3.0], frame: '#7b7e7f', sheen: 0.4, pool: 1 },
  crossWhite: { w: 0.6, h: 0.6, tone: '#d2d3d0', joint: '#76787a', jw: 9, vary: 0.02, grain: 'matt', amount: 0.5, rough: 0.65, bevel: 4, tilt: 0.004, lamp: [1.3, 0.14, 2.4, 3.0], frame: '#9a9d9e', sheen: 0.4, pool: 1 },
  /** 디지털미디어시티, 서울역 passages: short square fittings. */
  squares: { w: 0.6, h: 1.2, tone: '#c9cac8', joint: '#6e7071', jw: 8, vary: 0.02, grain: 'enamel', rough: 0.42, metal: 0.15, bevel: 6, tilt: 0.004, lamp: [0.6, 0.34, 2.4, 3.0], frame: '#a9abab', sheen: 0.5, pool: 1 },
  /** 종로3가's passage: brushed gilt sheet bent over the way in one piece, thin ribs across it. */
  gilt: { w: 2.4, h: 0.3, tone: '#7d5e2c', joint: '#241b0c', jw: 9, vary: 0.05, grain: 'brush', amount: 1.6, rough: 0.24, metal: 0.45, bevel: 7, tilt: 0.01, sheen: 0.35, pool: 0.9, gloss: 1 },
  /** 종로3가 Line 5: a pitched roof of cream boards between the column rows, a fitting up each slope. */
  gable: { w: 0.6, h: 2.4, tone: '#cfc6b4', joint: '#6e6656', jw: 8, vary: 0.015, grain: 'enamel', rough: 0.4, metal: 0.1, bevel: 6, tilt: 0.003, lamp: [1.35, 0.15, 2.4, 3.0], frame: '#b9b3a4', sheen: 0.45, pool: 0.95 },
  /** 신길's long escalators and passage: a white plastered vault. */
  plasterVault: { w: 2.4, h: 1.8, tone: '#dedfd6', joint: '#a3a49a', jw: 6, vary: 0.02, grain: 'matt', amount: 0.6, rough: 0.6, bevel: 3, tilt: 0.003, sheen: 0.4, pool: 0.9 },
  /** 서울역, 종로3가 Line 1: bare dark slab with ducts, hung tubes. */
  open: { w: 2.4, h: 0.9, tone: '#34373a', joint: '#24272a', jw: 5, vary: 0.05, grain: 'matt', amount: 2.4, rough: 0.9, bevel: 3, tilt: 0.004, sheen: 0.4, pool: 1.3 },
  /** 회현 platform: a barrel vault of white and grey-blue trays between the columns, flat trays beside it. */
  vault: { w: 1.2, h: 1.2, tone: '#c8cacb', joint: '#4e555e', jw: 9, vary: 0.02, grain: 'enamel', rough: 0.32, metal: 0.3, bevel: 8, tilt: 0.004, rows: [[1, 1, '#929dac']], sheen: 0.35, pool: 0.95 },
  /** 합정 Line 6: the bored tunnel's own vault, broad cream plates. */
  bore: { w: 1.2, h: 1.6, tone: '#cfc6ae', joint: '#3d3a33', jw: 10, vary: 0.02, grain: 'enamel', rough: 0.28, metal: 0.15, bevel: 8, tilt: 0.004, sheen: 0.4, pool: 0.95 },
  /** 녹사평: a wide barrel of cream boards over the upper hall, short fittings across it, and a glass dome. */
  barrel: { w: 1.2, h: 1.2, tone: '#cbc4b4', joint: '#6d6557', jw: 7, vary: 0.02, grain: 'enamel', rough: 0.36, metal: 0.1, bevel: 6, tilt: 0.003, lamp: [0.14, 1.1, 2.4, 2.8], frame: '#b7b1a3', sheen: 0.5, pool: 0.9 },
} satisfies Record<string, CeilSpec>;
export type CeilKind = keyof typeof CEILS;
/** Ceilings that arch over the middle of an island platform. */
export const VAULTED = (k: CeilKind) => k === 'vault' || k === 'bore' || k === 'gable';

export interface ColumnLook {
  round: boolean;
  /** Diameter or width (m). */
  d: number;
  finish: Finish;
  /** A ring of seats round the foot (round columns). */
  seat?: boolean;
  /** A band of darker tiles near the top. */
  cap?: boolean;
  /** The line's colour (and the other lines' of a transfer station) as rings above head height. */
  bands?: boolean | number[];
  /** Every fourth column wears this instead. */
  accent?: Finish;
}

export interface Look {
  /** Concourse and passage walls. */
  wall: Finish;
  /** Platform walls, and the wall across the track seen through the doors (default: `wall`). */
  pwall?: Finish;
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
  /** Dark stone borders along the platform edges and round the columns (공덕, 상수). */
  border?: boolean;
  /** Brick arches along the concourse walls (시청 Line 2). */
  arches?: boolean;
  /** Screen-door header: its colour, and whether the line's colour runs along it as a thin stripe. */
  fascia: string;
  stripe: boolean;
  /** What clads the wall over the header, and whether a light trough runs along it. */
  upper: Finish;
  glow: boolean;
  /** Tilted advert boxes over the header (Lines 2-4 and 9 in the centre). */
  upads?: boolean;
  /**
   * The belt in the line's colour round the platform walls with the name plate on it: the rounded
   * plate of Lines 1-4, or the striped wing of Lines 5-8. The railways have the plate and its
   * two captions alone (a capsule), no belt along the wall.
   */
  belt?: 'plate' | 'wing' | 'capsule';
  /** Name plates on the columns: white framed in the line's colour, printed on it, or slate. */
  board: 'white' | 'line' | 'slate';
  /** Benches of steel slats, of timber, or timber laid on closed steel boxes (Line 9). */
  bench: 'steel' | 'wood' | 'box';
  /** Frame of the white name plates (default: the line's colour). */
  frame?: string;
  /** Canopy over the street exits: glass barrel roof (default), green sheet barrel, or a dark steel frame with a flat roof falling with the stair. */
  exit?: 'barrel' | 'green' | 'slope';
  /** What the photographs show. */
  src: string;
}

const WHITE = '#e8eae8', DARK = '#565b5e';
const none = '사진 없음: 같은 노선의 사진 본 역들을 따라 구성';
const round = (d: number, finish: Finish, o: Partial<ColumnLook> = {}): ColumnLook => ({ round: true, d, finish, ...o });
const square = (d: number, finish: Finish, o: Partial<ColumnLook> = {}): ColumnLook => ({ round: false, d, finish, ...o });

/** The box of the years each line was built. */
const BASE: Record<number, Look> = {
  // 1974: tile in running bond, services bare over the platform
  1: { wall: 'stoneBeige', pwall: 'tileStraw', col: square(0.8, 'stoneBeige'), ceil: 'panel', pceil: 'open', floor: 'granite', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'plate', board: 'white', bench: 'steel', frame: '#1f3f7a', src: none },
  // 1983-84: 20 cm tile, white trays, steel columns
  2: { wall: 'tile20', col: round(0.9, 'steel'), ccol: round(0.8, 'steel'), ceil: 'panel', floor: 'granite', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'plate', board: 'white', bench: 'wood', src: none },
  3: { wall: 'tile20', pwall: 'tileStraw', col: round(0.8, 'tileColumn', { bands: true }), ceil: 'panelLong', floor: 'plankMix', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'plate', board: 'white', bench: 'wood', src: none },
  4: { wall: 'tile20', pwall: 'tile20blue', col: round(0.9, 'enamel'), ceil: 'panel', floor: 'graniteMix', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'plate', board: 'white', bench: 'wood', src: none },
  // 1995-2001: the second-phase lines
  5: { wall: 'tileUp', pwall: 'plankGrey', col: round(1.1, 'tileColumn'), ceil: 'cream', floor: 'pink', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'wing', board: 'line', bench: 'wood', exit: 'slope', src: none },
  6: { wall: 'tileUp', pwall: 'tileCream', col: round(1.0, 'tileColumn'), ceil: 'beige', floor: 'graniteGrey', fascia: DARK, stripe: false, upper: 'panelMetal', glow: true, belt: 'wing', board: 'line', bench: 'wood', exit: 'slope', src: none },
  7: { wall: 'tile20', pwall: 'tileCream20', col: round(1.0, 'tileColumn', { bands: true }), ceil: 'beige', floor: 'granite', border: true, fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, belt: 'wing', board: 'line', bench: 'wood', src: none },
  // 2009
  9: { wall: 'gres', col: round(1.1, 'coated'), ceil: 'white', floor: 'granite', fascia: DARK, stripe: false, upper: 'panelMetal', glow: true, board: 'white', bench: 'steel', src: none },
  0: { wall: 'gres', col: round(0.8, 'coated'), ceil: 'white', floor: 'granite', fascia: WHITE, stripe: true, upper: 'panelWhite', glow: true, board: 'white', bench: 'steel', src: none },
  30: { wall: 'slate', col: round(1.0, 'coatedGrey'), ceil: 'grey', floor: 'slate', fascia: '#7f8587', stripe: false, upper: 'panelMetal', glow: true, belt: 'capsule', board: 'slate', bench: 'wood', src: none },
  31: { wall: 'slate', col: round(1.1, 'coatedGrey'), ceil: 'grey', floor: 'slate', fascia: '#7f8587', stripe: false, upper: 'panelMetal', glow: true, belt: 'capsule', board: 'slate', bench: 'wood', src: none },
};

/** Looks by `역명|노선`: what differs from the line's own years. */
const LOOKS: Record<string, Partial<Look>> = {
  // ---------------------------------------------------------------- Line 1
  '서울역|1': { wall: 'stonePale', pwall: 'stonePale', col: round(0.9, 'tileColumn'), floor: 'beige', fascia: WHITE, stripe: true, upper: 'panelWine', src: '흰 세로 타일 원기둥, 설비가 드러난 어두운 천장과 매단 형광등, 베이지 테라초 바닥, 스크린도어 위 자주색 판, 베이지 석재 벽' },
  '시청|1': { wall: 'granite', pwall: 'tileStraw', col: round(0.9, 'tileColumn'), pceil: 'panel', floor: 'granite', upper: 'panelWine', src: '사진 11장: 검은 줄눈 흰 세로 타일 원기둥(스테인리스 굽), 흰 격자 천장과 매입등, 회색 화강석 바닥, 통로의 큰 화강석 막힌줄눈 벽, 흰 머리띠 위 자주색 판, 옛 승강장 벽의 밀짚색 긴 타일과 남색 띠' },
  '종각|1': { pwall: 'tileIce', col: square(0.8, 'stoneBeige'), src: '사진 8장: 옅은 하늘색 긴 타일 막힌줄눈 벽과 남색 띠·둥근 역명판, 베이지 석재 사각 기둥, 어두운 천장과 매단 형광등 줄, 연회색 바닥' },
  '종로3가|1': { pwall: 'tileStraw', col: square(0.9, 'enamel'), floor: 'beige', upper: 'panelWine', src: '사진 13장: 흰 법랑 판 사각 기둥, 밀짚색 긴 타일 막힌줄눈 벽, 남색 띠와 둥근 역명판(130), 배관이 드러난 천장과 매단 형광등, 베이지 바닥, 머리띠 위 자주색 판' },
  // Stations at street level (render/surfaceplan.ts): the halls inside the gates
  '용산|1': { wall: 'granite', col: square(0.8, 'enamel'), ccol: square(0.9, 'granite'), ceil: 'panel', floor: 'granite', fascia: '#c9cdcd', stripe: true, frame: '#1f3f7a', src: '전철 맞이방: 회색 화강석 큰 판 벽과 검은 걸레받이, 흰 판 천장에 매입등, 윤나는 회색 화강석 바닥, 파란 안내판. 승강장: 흰 네모 기둥, 회색 화강석 바닥, 회색 스크린도어(Flickr·위키미디어 2013~2026)' },
  '용산|30': { wall: 'granite', col: square(0.8, 'enamel'), ccol: square(0.9, 'granite'), ceil: 'panel', floor: 'granite', fascia: '#c9cdcd', stripe: true, frame: '#1f3f7a', src: '용산|1과 같은 맞이방과 승강장(Flickr·위키미디어 2013~2026)' },
  // ---------------------------------------------------------------- Line 2
  '홍대입구|2': { wall: 'gres', pwall: 'tile20', col: round(1.1, 'enamel'), ceil: 'beige', floor: 'terrazzo', upper: 'panelWine', upads: true, bench: 'steel', src: '사진 14장과 환승 조사: 베이지 테라초 40 cm 타일, 크림빛 금속 천장, 검은 굽의 굵은 흰 법랑 원기둥, 흰 머리띠와 그 위 자주색 판, 기울인 광고 상자' },
  '합정|2': { wall: 'tileUp', col: square(0.7, 'enamel'), ccol: round(1.0, 'enamelLime'), ceil: 'beige', floor: 'terrazzo', src: '사진 14장: 크림색 세로 타일과 검은 줄눈, 초록 띠 위 주황 띠, 둥근 역명판, 모서리 둥근 흰 법랑 사각 기둥, 베이지 금속 천장, 점박이 테라초 바닥, 대합실 연두 법랑 원기둥' },
  '신촌|2': { wall: 'tile20', col: round(1.0, 'steel'), ceil: 'panel', floor: 'granite', upper: 'panelWhite', src: '사진 9장: 검은 줄눈 흰 정사각 타일(20 cm), 초록 띠와 둥근 역명판(240), 세로 골 스테인리스 원기둥, 흰 천장과 이어진 형광등, 연회색 바닥, 나무 의자' },
  '이대|2': { wall: 'enamelMix', col: round(0.9, 'enamel'), ceil: 'panelLong', floor: 'graniteGrey', upads: true, src: '사진 10장: 천장으로 휘어 오르는 흰 법랑 판(사이사이 분홍·연두·하늘색), 초록 띠와 둥근 역명판, 광택 있는 회색 화강석 바닥, 나무 의자, 머리띠 위 기울인 광고 상자' },
  '아현|2': { wall: 'tileBrick', col: square(0.8, 'tileBrick'), ceil: 'slat', pceil: 'open', floor: 'tileSmall', src: '사진 12장: 연노랑 벽돌꼴 타일(20x10 cm) 막힌줄눈 벽과 기둥, 짙은 줄눈, 초록 띠와 둥근 역명판(242), 어두운 천장과 매단 형광등 줄, 잔 타일 바닥' },
  '충정로|2': { wall: 'tileGrey', col: round(1.1, 'tileGrey', { bands: true }), ceil: 'slat', floor: 'tileSmall', src: '사진 16장: 회색 세로 타일 벽과 원기둥, 짙은 회색 단 두 줄(보라 환승 띠), 금속 살 천장, 잔 타일 바닥, 초록 띠, 등받이 나무 의자' },
  '시청|2': { wall: 'brickDark', pwall: 'brickRed', col: square(0.9, 'brickRed'), ccol: square(1.0, 'brickDark'), ceil: 'panel', floor: 'setts', pfloor: 'tile', arches: true, src: '사진 17장: 승강장 붉은 벽돌 기둥과 벽, 회색 잔타일 바닥, 대합실 짙은 벽돌 벽과 아치 벽감, 부채꼴 사고석 바닥, 흰 격자 천장, 초록 테 역명판' },
  '을지로입구|2': { wall: 'tileBand', col: square(0.7, 'tileBand'), ccol: round(0.9, 'steel'), ceil: 'panel', floor: 'tileBeige', src: '사진 13장: 흰 정사각 타일 벽과 초록 색조 타일 띠·사선 무늬, 초록 띠와 둥근 역명판(202), 베이지 타일 바닥, 흰 격자 천장, 대합실 스테인리스 원기둥, 나무 의자' },
  '을지로3가|2': { wall: 'tileStraw', pwall: 'tileTerrace', col: square(0.8, 'tileCheck'), ceil: 'panelLong', floor: 'granite', upads: true, src: '사진 9장: 밀짚색 긴 타일 벽에 청록·연어색 타일이 비탈지게 섞인 무늬, 초록 띠 위 주황 띠, 둥근 역명판(203), 연회색 바닥, 흰 머리띠와 이어진 형광등' },
  '문래|2': { wall: 'enamel', pwall: 'enamelCream', col: round(1.0, 'enamel'), ceil: 'panelLong', floor: 'granite', upads: true, src: '사진 15장: 큰 흰 법랑 판 벽(회색 걸레받이), 초록 띠와 둥근 역명판(235), 이어진 형광등 줄, 광택 있는 밝은 화강석 바닥, 흰 머리띠의 초록 줄' },
  '영등포구청|2': { wall: 'tileLeaf', pwall: 'tileNavy', col: square(0.8, 'tileNavy'), ccol: round(1.0, 'tileColumn'), ceil: 'panel', floor: 'plankMix', src: '사진 15장: 짙은 남색 육각 잔타일 벽(사이사이 흰 기둥 폭), 초록 띠 위 보라 띠와 둥근 역명판(236), 회색·베이지 사선 무늬 바닥, 흰 천장, 통로 연두빛 정사각 타일, 흰 타일 원기둥' },
  '신도림|2': { wall: 'tileSmall', pwall: 'tileSmall', col: round(1.1, 'tileColumn'), ceil: 'panel', floor: 'plankMix', board: 'line', src: '사진 15장(2호선): 흰 벽돌꼴 타일 벽의 짙은 줄눈, 초록 띠 위 파랑 띠와 둥근 역명판(234), 굵은 흰 세로 타일 원기둥, 회색 사선 무늬 바닥, 흰 천장의 매입등, 초록 기둥 역명판' },
  // ---------------------------------------------------------------- Line 3
  '종로3가|3': { wall: 'brickDark', pwall: 'brickRed', col: square(0.9, 'enamel'), ceil: 'panelLong', floor: 'graniteGrey', src: '사진 10장: 흰 법랑 판을 두른 사각 기둥, 흰 천장의 두 줄 형광등과 주황 줄, 회색 바닥의 짙은 띠, 흰 머리띠의 주황 줄, 선로 건너 붉은 벽돌 벽의 주황 테 역명판. 환승 조사: 대합실 쪽은 더 짙은 벽돌' },
  '을지로3가|3': { wall: 'tileBlocks', pwall: 'tileBlocks', col: round(0.9, 'tileCheck'), ceil: 'panelLong', floor: 'plankMix', src: '사진 9장: 파란 타일이 짧게 이어지는 흰 타일 벽, 흰색과 밤색 타일을 바둑처럼 쌓은 원기둥, 흰 금속 천장과 이어진 형광등, 회색·베이지 돌을 섞은 바닥, 흰 머리띠의 주황 줄' },
  '불광|3': { wall: 'tile20', pwall: 'tileRosette', col: round(0.9, 'enamelMustard'), ceil: 'panelLong', floor: 'plankMix', src: '사진 15장: 흰 정사각 타일 벽에 계단처럼 내려가는 꽃무늬 타일(주황·밀짚색), 주황 띠와 둥근 역명판(322), 회색 돌을 섞은 바닥, 흰 머리띠의 주황 줄' },
  '연신내|3': { wall: 'tileUp', pwall: 'tileFleck', col: round(1.3, 'enamel', { bands: true, seat: true }), ceil: 'panelLong', floor: 'granite', src: '사진 22장: 선로 건너 크림색 타일 벽에 흩어진 갈색 타일, 굵은 흰 법랑 원기둥(둥근 의자)의 주황 환승 띠, 흰 천장과 이어진 형광등, 밝은 바닥, 주황 테 흰 역명판(321)' },
  '녹번|3': { wall: 'tileUp', pwall: 'tileStraw', col: round(1.0, 'tileUp'), ceil: 'panelLong', floor: 'plankMix', src: '사진 9장: 크림색 세로 타일 굵은 원기둥(짙은 줄눈), 밀짚색과 갈색 긴 타일 벽, 주황 띠와 둥근 역명판(323), 회색 돌을 섞은 바닥' },
  '구파발|3': { wall: 'tileUp', pwall: 'tileChevron', col: round(0.9, 'tileRust'), ceil: 'slat', floor: 'granite', src: '사진 15장: 적갈색 세로 타일 원기둥, 어두운 금속 살 천장, 크림색·적갈색 긴 타일의 갈매기 무늬 벽, 밝은 바닥, 주황 테 역명판(320)' },
  // ---------------------------------------------------------------- Line 4
  '서울역|4': { wall: 'tileSmall', pwall: 'tileRed', stair: 'brickFret', col: round(1.3, 'tileRed', { seat: true, cap: true }), ccol: round(1.0, 'tileRed', { cap: true }), ceil: 'orange', floor: 'granite', fret: true, src: '붉은 타일 원기둥과 둘레 의자, 주황 금속 천장, 회색 화강석 바닥의 검은 번개무늬 상감, 번개무늬 벽돌 계단 벽, 대합실 흰 잔타일 벽(모자이크 벽화는 싣지 않음)' },
  '회현|4': { wall: 'tileWave', pwall: 'tile20blue', col: round(1.1, 'enamel'), ccol: round(0.9, 'enamel'), ceil: 'panelLong', pceil: 'vault', floor: 'graniteGrey', upper: 'panelWine', src: '사진 13장: 흰 법랑 원기둥(스테인리스 굽), 승강장 가운데 흰색·회청색 띠의 둥근 천장, 회색 화강석 바닥, 흰 머리띠의 하늘색 줄과 그 위 자주색 판, 대합실 흰 타일 벽의 하늘색 계단무늬' },
  '명동|4': { wall: 'enamel', col: round(1.3, 'enamel', { seat: true, accent: 'enamelOrange' }), ccol: round(0.9, 'enamel'), ceil: 'panelLong', floor: 'beige', upper: 'panelWine', upads: true, src: '사진 12장: 굵은 흰 법랑 원기둥(사이사이 주황 타일 기둥)과 둘레의 파란 의자, 흰 천장, 베이지 테라초 바닥, 흰 머리띠의 하늘색 줄과 그 위 자주색 판, 기울인 광고 상자' },
  '삼각지|4': { wall: 'brickRed', pwall: 'brickRed', col: square(0.7, 'tileSky'), ceil: 'cream', floor: 'graniteMix', src: '사진 8장: 적갈색 벽돌 벽, 하늘색 띠 위 주황 띠와 둥근 역명판(428), 하늘색 사각 기둥, 베이지 천장, 분홍·회색 화강석을 섞은 바닥' },
  '숙대입구|4': { exit: 'green', wall: 'tile20', pwall: 'tileUp', col: square(0.8, 'tile20'), ceil: 'panelLong', floor: 'graniteGrey', src: '사진 7장: 베이지 세로 타일과 짙은 줄눈, 하늘색 띠와 둥근 역명판(427), 흰 금속 천장과 매입 형광등, 회색 바닥, 흰 머리띠의 파란 줄' },
  '신용산|4': { wall: 'tile20', pwall: 'tile20', col: square(0.8, 'tile20'), ceil: 'slat', pceil: 'open', floor: 'graniteGrey', src: '사진 11장: 베이지 정사각 타일과 짙은 줄눈, 하늘색 띠와 둥근 역명판(429), 어두운 금속 살 천장과 매단 형광등, 회색 바둑 바닥, 흰 머리띠의 파란 줄' },
  '이촌|4': { wall: 'tileSmall', pwall: 'mosaicFrame', col: square(0.7, 'enamel'), ceil: 'slat', floor: 'granite', src: '사진 15장: 적갈색 잔타일에 검은 굽은 테를 두른 벽, 하늘색 띠와 둥근 역명판(430), 금속 살 천장과 매단 등, 밝은 바닥' },
  // ---------------------------------------------------------------- Line 5
  '광화문|5': { wall: 'stoneBeige', pwall: 'enamelTeal', col: round(1.4, 'enamel'), ccol: round(1.0, 'enamel'), ceil: 'panel', pceil: 'jade', floor: 'pink', src: '사진 12장: 굵은 흰 법랑 원기둥, 승강장 옥색 금속 천장과 이어진 형광등 줄, 분홍빛 화강석 바닥, 흰 머리띠의 보라 줄, 보라 역명판, 선로 건너 청록 휜 금속 판 벽, 대합실 베이지 석재' },
  '종로3가|5': { wall: 'tileColumn', pwall: 'enamelPear', col: round(1.1, 'tileColumn', { bands: [1, 3] }), ceil: 'cream', pceil: 'gable', floor: 'pink', src: '사진 9장과 환승 조사: 선로 건너 연두 판 벽, 맞배지붕처럼 솟은 크림색 판 천장과 비탈마다 놓인 형광등, 흰 작은 타일 원기둥 위 남색·주황 환승 띠, 분홍빛 화강석 바닥, 흰 머리띠의 보라 줄, 가운데 긴 나무 의자' },
  '서대문|5': { col: round(1.2, 'tileColumn'), pwall: 'plankGrey', src: '사진 4장: 검은 줄눈의 흰 세로 타일 원기둥, 크림색 금속 천장, 분홍 화강석 바닥, 선로 건너 회색 가로 판 벽과 보라 띠, 나무 의자' },
  '충정로|5': { wall: 'tileLime', pwall: 'plankLime', col: round(1.1, 'tileColumn', { bands: true }), ceil: 'lime', floor: 'pink', src: '사진 11장: 계단 둘레 연두 정사각 타일 벽, 흰 세로 타일 원기둥의 초록 환승 띠, 연두빛 천장 판과 선로 건너 연두 가로 판 벽, 보라 띠와 빗금 날개 역명판(531), 분홍 화강석 바닥' },
  '공덕|5': { wall: 'tileCream20', pwall: 'plankYellow', col: round(1.1, 'tileColumn', { bands: true }), ccol: round(1.0, 'tileYellow'), ceil: 'lime', floor: 'graniteGrey', border: true, src: '사진 11장: 대합실 노란 세로 타일 원기둥, 흰 세로 타일 원기둥의 주황 환승 띠, 연두빛 천장, 선로 건너 노란 가로 판 벽, 회색 바닥의 짙은 테두리 돌, 보라 역명판, 나무 의자' },
  '영등포시장|5': { wall: 'gres', pwall: 'stoneBeige', col: round(1.1, 'coatedGrey'), ceil: 'beige', floor: 'plankMix', belt: undefined, board: 'line', src: '사진 14장: 베이지 큰 판 벽과 짙은 세로 판, 아래는 회색 화강석과 스테인리스 손잡이(손잡이는 싣지 않음), 띠 대신 불 켜진 보라 역명판(524), 베이지 천장과 두 줄 형광등' },
  '양평|5': { wall: 'tileMint', pwall: 'tileMint', col: round(1.0, 'tileColumn'), ceil: 'panelLong', floor: 'graniteGrey', src: '사진 7장: 옅은 청회색 정사각 타일 벽과 짙은 줄눈, 보라 띠와 빗금 날개 역명판(522), 흰 세로 타일 원기둥, 회색 바닥, 나무 의자' },
  '여의나루|5': { wall: 'tileMint', pwall: 'tileMint', col: round(1.3, 'tileColumn'), ceil: 'cream', floor: 'granite', border: true, src: '사진 15장: 옅은 청록 정사각 타일 벽과 검은 줄눈, 굵은 흰 세로 타일 원기둥, 살굿빛 천장, 밝은 화강석 바닥의 검은 띠, 보라 역명판(527)' },
  '신길|5': { wall: 'tileUp', pwall: 'tileColumn', col: round(1.2, 'tileColumn'), ceil: 'cream', floor: 'tileBeige', src: '사진 6장(5호선): 흰 세로 타일 원기둥, 흰 타일 벽의 보라 띠와 날개 역명판(525), 베이지 천장과 매입등, 베이지 바닥, 나무 의자' },
  '영등포구청|5': { wall: 'tileLeaf', pwall: 'tileLeaf', col: round(1.2, 'tileColumn'), ceil: 'lime', floor: 'graniteGrey', src: '사진 15장: 연두빛 정사각 타일 벽, 연두 금속 천장, 흰 세로 타일 원기둥, 보라 띠 위 초록 띠와 빗금 날개 역명판(523), 회색 타일 바닥, 나무 의자' },
  '마포|5': { wall: 'tileCream20', pwall: 'tileCream20', col: round(1.2, 'tileColumn'), ceil: 'lime', floor: 'graniteGrey', board: 'white', src: '사진 10장: 연노랑 정사각 타일 벽, 연두 금속 천장, 흰 세로 타일 원기둥(스테인리스 굽), 회색 화강석 바닥의 흰 띠, 흰 머리띠의 보라 줄, 보라 테 흰 역명판(528), 나무 의자' },
  '애오개|5': { wall: 'tile20', pwall: 'enamelCream', col: round(1.0, 'enamelCream'), ceil: 'cream', floor: 'granite', src: '사진 12장: 천장으로 휘어 오르는 크림색 큰 판 벽, 보라 띠와 빗금 날개 역명판(530), 크림색 천장과 이어진 형광등, 밝은 화강석 바닥, 갈색 나무 의자, 계단 쪽 흰 정사각 타일' },
  '여의도|5': { wall: 'tileColumn', pwall: 'enamelRib', col: round(1.2, 'enamel'), ccol: round(1.0, 'tileColumn'), ceil: 'cream', floor: 'granite', border: true, src: '사진 10장: 흰 세로 타일 기둥과 벽, 흰 판 사이 붉은 세로 골의 승강장 벽, 보라 띠와 날개 역명판(526), 살굿빛 금속 천장, 회색 화강석 바닥과 짙은 띠' },
  // ---------------------------------------------------------------- Line 6
  '합정|6': { wall: 'enamel', pwall: 'enamelCream', col: round(1.0, 'enamelLime'), ceil: 'beige', pceil: 'bore', floor: 'graniteGrey', src: '사진 16장: 큰 크림색 판의 둥근 천장, 아래는 흰 판 벽, 주황 띠와 초록 띠, 주황 날개 역명판(622), 반짝이는 연두 법랑 원기둥, 짙은 머리띠와 금속판, 나무 의자' },
  '상수|6': { wall: 'gres', pwall: 'plankGrey', col: round(1.0, 'tileSky'), ceil: 'beige', floor: 'graniteGrey', border: true, src: '사진 7장: 옅은 청회색 세로 타일 원기둥(스테인리스 굽)과 검은 바닥 테두리, 베이지 격자 천장, 점박이 회색 바닥, 회색 판 벽의 갈색 띠, 주황 역명판(623), 짙은 머리띠' },
  '망원|6': { wall: 'tileCream', pwall: 'tileCream', floor: 'granite', src: '사진 4장: 띠 위는 흰 타일, 아래는 크림 타일(가로 20 cm)과 검은 줄눈, 주황 띠와 빗금 날개 역명판(621), 살굿빛 천장, 베이지 회색 바닥, 갈색 나무 의자' },
  '광흥창|6': { wall: 'enamelCream', pwall: 'enamelCream', col: round(1.0, 'enamelMustard'), ceil: 'beige', pceil: 'bore', floor: 'beige', border: true, src: '사진 9장: 둥근 터널을 두른 흰 큰 판, 주황 띠와 빗금 날개 역명판(624), 점박이 베이지 바닥과 기둥 둘레 검은 돌, 짙은 머리띠, 나무 의자' },
  '대흥|6': { wall: 'tileColumn', pwall: 'enamelCream', col: round(1.2, 'tileColumn'), ceil: 'beige', floor: 'granite', border: true, src: '사진 9장: 흰 세로 타일 굵은 원기둥과 둘레 검은 돌, 베이지 금속 천장, 밝은 화강석 바닥의 짙은 띠, 주황 역명판(625), 짙은 머리띠와 금속판, 나무 의자' },
  '공덕|6': { wall: 'tileCream20', pwall: 'tileCream20', col: round(1.0, 'enamelMustard'), ceil: 'beige', floor: 'granite', border: true, src: '사진 4장과 환승 조사: 위는 흰 타일, 아래는 크림 타일 벽, 보라 띠 아래 주황 띠와 빗금 날개 역명판(626), 짙은 머리띠, 겨자색 법랑 원기둥, 벽을 따라 나무 의자' },
  '새절|6': { wall: 'tile20', pwall: 'tile20', col: round(1.1, 'tileYellow'), ceil: 'beige', floor: 'beige', src: '사진 15장: 노란 세로 타일 굵은 원기둥, 흰 정사각 타일 벽의 주황 띠와 날개 역명판(616), 베이지 천장, 밝은 점박이 바닥, 짙은 머리띠와 금속판' },
  '응암|6': { wall: 'tile20', pwall: 'tile20', col: round(1.3, 'tileColumn'), ceil: 'beige', floor: 'beige', src: '사진 14장: 흰 세로 타일 아주 굵은 원기둥, 흰 정사각 타일 벽의 주황 띠와 날개 역명판(610), 주황 역명판, 밝은 점박이 바닥, 짙은 머리띠' },
  '역촌|6': { wall: 'enamelCream', pwall: 'enamelCream', ceil: 'panel', floor: 'granite', border: true, src: '사진 15장: 천장으로 휘어 오르는 회백색 큰 판 벽, 주황 띠와 날개 역명판(611), 흰 천장의 짧은 등, 밝은 바닥의 짙은 띠, 짙은 머리띠, 나무 의자' },
  '구산|6': { wall: 'tile20', pwall: 'enamelCream', ccol: round(1.0, 'tilePink'), ceil: 'panel', floor: 'granite', border: true, src: '사진 15장: 휘는 회백색 큰 판 벽의 주황 띠와 날개 역명판(615), 대합실 흰 정사각 타일 벽과 분홍 타일 기둥, 밝은 바닥의 짙은 띠와 바둑 무늬' },
  '불광|6': { wall: 'tile20', pwall: 'tile20', col: round(1.0, 'enamelMustard'), ceil: 'beige', floor: 'beige', src: '사진 9장: 흰 정사각 타일 벽과 검은 줄눈, 주황 두 줄 띠와 빗금 날개 역명판(612), 노란 원기둥, 베이지 천장, 점박이 바닥, 짙은 머리띠' },
  '연신내|6': { wall: 'enamelCream', pwall: 'enamelCream', ceil: 'panel', floor: 'granite', src: '사진 5장: 천장으로 휘는 회백색 큰 판 벽, 주황 두 줄 띠와 날개 역명판(614), 매입등 줄, 밝은 바닥, 짙은 머리띠, 나무 의자' },
  '효창공원앞|6': { wall: 'tileUp', pwall: 'tileCream', col: round(1.1, 'tileGreen'), ceil: 'beige', floor: 'granite', src: '사진 15장: 연두 세로 타일 원기둥, 베이지 금속 천장과 어긋난 짧은 등, 밝은 화강석 바닥, 주황 역명판(627), 짙은 머리띠와 금속판, 나무 의자' },
  '월드컵경기장|6': { wall: 'enamel', pwall: 'enamelCream', col: round(1.2, 'enamelRed'), ccol: round(1.2, 'enamel'), ceil: 'panel', floor: 'granite', src: '사진 15장: 굵은 붉은 법랑 원기둥, 흰 천장의 짧은 등, 광택 있는 밝은 화강석 바닥, 크림색 큰 판 벽의 주황 띠와 날개 역명판(619), 짙은 머리띠(원형 광장은 짓지 못함)' },
  '디지털미디어시티|6': { wall: 'enamel', pwall: 'enamel', ceil: 'panelLong', floor: 'graniteGrey', src: '사진 9장: 흰 큰 판 벽의 주황 띠와 그 위 청록·파랑 환승 띠, 날개 역명판(618), 흰 판 천장에 두 개씩 놓인 형광등, 거울처럼 비치는 회색 화강석 바닥, 짙은 머리띠와 금속판, 나무 의자' },
  '삼각지|6': { wall: 'tileCream20', pwall: 'tileCream20', col: round(1.0, 'tileBlue', { bands: true }), ceil: 'cream', floor: 'granite', border: true, src: '사진 7장: 청록 세로 타일 원기둥의 환승 띠, 베이지 천장, 회색 화강석 바닥의 짙은 띠, 흰 타일 벽의 주황 띠와 날개 역명판, 주황 역명판(628), 짙은 머리띠' },
  '녹사평|6': { wall: 'enamelCream', pwall: 'enamelCoral', col: round(0.9, 'tilePink'), ceil: 'barrel', pceil: 'cream', floor: 'graniteGrey', src: '사진 15장: 분홍 세로 타일 원기둥, 흰 천장의 짧은 매입등, 아래가 산호색인 회색 판 벽의 주황 띠와 날개 역명판(629), 광택 있는 회색 바닥, 위층 대합실의 넓은 둥근 천장과 짧은 등, 유리 돔(깊은 원형 홀과 엇갈린 에스컬레이터는 코어 배치에 없어 돔만 지음)' },
  '이태원|6': { wall: 'tileColumn', pwall: 'enamelCream', col: round(1.2, 'tileColumn'), ceil: 'beige', floor: 'granite', border: true, src: '사진 12장: 흰 세로 타일 굵은 원기둥(스테인리스 굽), 베이지 천장, 밝은 화강석 바닥의 짙은 띠, 크림색 판 벽의 주황 띠와 날개 역명판(630), 주황 역명판, 나무 의자' },
  '한강진|6': { wall: 'tile20', pwall: 'enamelCream', col: round(1.1, 'enamelMustard'), ceil: 'beige', floor: 'graniteGrey', src: '사진 13장: 노란 법랑 원기둥, 크림색 휘는 판 벽과 주황 띠·날개 역명판(631), 흰 정사각 타일 통로, 반짝이는 회색 바닥, 매입 형광등 줄, 나무 의자' },
  '버티고개|6': { wall: 'enamelCream', pwall: 'enamelCream', col: round(1.0, 'enamelCream'), ceil: 'beige', pceil: 'bore', floor: 'granite', src: '사진 15장: 둥근 터널을 두른 크림색 큰 판, 주황 띠와 날개 역명판(632), 짙은 머리띠와 금속판, 밝은 바닥' },
  // ---------------------------------------------------------------- Line 7
  '대림|7': { wall: 'stonePale', pwall: 'enamelCream', src: '사진 7장(7호선): 살굿빛 큰 판 벽(아래는 회색 무늬 대리석, 싣지 않음), 초록 띠 아래 올리브색 띠와 날개 역명판(744), 베이지 바닥' },
  '보라매|7': { wall: 'tileColumn', pwall: 'tile20', col: round(1.1, 'tileColumn'), ceil: 'beige', floor: 'beige', border: true, src: '사진 9장: 흰 세로 타일 원기둥(갈색 줄눈), 베이지 천장의 매입등, 점박이 바닥의 회색 띠, 흰 바탕 올리브 테 역명판(742), 나무 의자' },
  '신풍|7': { wall: 'tile20', pwall: 'tile20', col: square(0.8, 'tileColumn'), ceil: 'beige', floor: 'granite', src: '사진 4장: 흰 정사각 타일 벽, 올리브 띠와 날개 역명판(743), 베이지 천장, 광택 있는 밝은 바닥, 나무 의자' },
  // ---------------------------------------------------------------- Line 9 and the railways
  '여의도|9': { col: round(1.1, 'coated'), upads: true, src: '사진 8장: 큰 흰 판 벽(검은 줄눈)에 바로 적은 역명(915), 흰 판을 두른 굵은 원기둥, 흰 천장, 머리띠 위 여러 줄의 긴 조명, 짙은 머리띠, 연회색 화강석 바닥' },
  '당산|9': { floor: 'granite', fascia: '#4b4a50', bench: 'box', src: '사진 1장과 환승 조사: 옅은 회색 판 벽, 광택 있는 흰 바닥, 홈 있는 흰 천장, 짙은 유리 문' },
  '선유도|9': { wall: 'gres', src: '사진 7장: 옅은 회색 큰 판 벽(짙은 줄눈)에 바로 적은 역명(912), 흰 판 굵은 원기둥, 흰 천장, 짙은 머리띠, 광택 있는 바닥, 진입구의 판 두른 문' },
  '국회의사당|9': { wall: 'gres', col: round(1.1, 'coated'), src: '사진 9장: 큰 흰 판(짙은 줄눈)에 바로 적은 역명(914), 흰 판 원기둥, 흰 천장과 긴 등, 짙은 머리띠, 광택 있는 밝은 화강석 바닥' },
  '샛강|9': { wall: 'gres', col: round(1.1, 'coated'), src: '사진 7장: 옅은 회색 큰 판 벽에 적은 역명, 흰 천장과 긴 등, 짙은 머리띠 위 여러 줄 조명, 광택 있는 바닥' },
  '샛강|0': { src: '사진 8장: 큰 흰 판 벽과 벽에 바로 적은 역명, 흰 판 천장의 긴 등, 회색 화강석 바닥, 흰 문틀의 낮은 문' },
  '보라매|0': { src: '사진 4장: 큰 흰 판 벽에 바로 적은 역명, 흰 천장의 긴 등, 밝은 바닥, 흰 문틀' },
  '홍대입구|31': { src: '사진 14장과 환승 조사: 짙은 회색 큰 석재 판(120x60), 짙은 회색 널돌 바닥, 옅은 회색 금속 천장과 어긋난 짧은 등, 문 위 이어진 조명, 청록 캡슐 역명판(K314)과 회녹색 세로 역명판, 나무 의자' },
  '공덕|31': { wall: 'slateStripe', pwall: 'slate', src: '사진 10장: 세로 잔골을 낸 짙은 회색과 회색 세로 줄무늬 통로 벽, 짙은 돌 바닥, 옅은 회색 굵은 원기둥, 흰 천장의 짧은 등, 문 위 이어진 조명' },
  '공덕|30': { wall: 'slateStripe', pwall: 'slateStripe', src: '사진 12장: 짙은 회색과 옅은 회색 세로 줄무늬 벽, 청록 캡슐 역명판(K312), 짙은 돌 바닥, 옅은 회색 굵은 원기둥, 어두운 머리띠의 청록 줄, 나무 의자' },
  '서강대|30': { wall: 'granite', pwall: 'granite', src: '사진 10장: 점박이 회색 화강석 판 벽(60x90 cm), 짙은 회색 널돌 바닥, 흰 천장의 짧은 등, 청록 캡슐 역명판(K313), 짙은 문틀' },
  '가좌|30': { wall: 'granite', pwall: 'granite', src: '사진 3장(지하): 회색 화강석 판 벽, 짙은 회색 널돌 바닥, 청록 캡슐 역명판(K315)' },
  '효창공원앞|30': { wall: 'slateStripe', pwall: 'granite', col: round(1.0, 'coatedGrey'), src: '사진 15장: 짙고 옅은 회색 화강석 세로 줄 벽, 짙은 회색 널돌 바닥, 흰 격자 천장의 짧은 등, 짙은 머리띠의 청록 줄, 청록 캡슐 역명판(K311)' },
  '디지털미디어시티|31': { wall: 'granite', pwall: 'slate', src: '사진 17장: 짙은 회색 널돌 바닥, 옅은 회색 굵은 원기둥, 회색 석재 벽, 흰 천장의 정사각 등, 문 위 이어진 조명, 짙은 회색 역명판(A04)' },
  '서울역|31': { floor: 'slate', src: '사진 1장: 짙은 회색 바닥, 회색 판 천장과 이어진 조명, 흰 원기둥' },
  // ---------------------------------------------------------------- the halls nobody had looked at yet
  '도림천|2': { wall: 'tileMeadow', pwall: 'tileMeadow', col: round(1.0, 'tileColumn'), ceil: 'slat', pceil: 'slat', floor: 'graniteGrey', src: '사진 5장: 흰 정사각 타일 벽의 연두 타일 두 줄(위아래), 초록 띠와 둥근 역명판(234-1), 흰 타일 원기둥, 금속 살 천장, 윤나는 회색 바닥' },
  '증산|6': { wall: 'tile20', pwall: 'tile20', col: square(0.8, 'tileGreen'), ceil: 'beige', floor: 'beige', src: '사진 5장: 흰 정사각 타일 벽과 짙은 줄눈, 주황 띠와 날개 역명판(617), 선로 사이 초록 잔타일 사각 기둥, 베이지 천장, 밝은 바닥, 짙은 머리띠, 나무 의자' },
  '신목동|9': { wall: 'gres', src: '사진 2장: 옅은 회색 큰 판 벽에 바로 적은 역명(911), 흰 천장의 짧은 등, 윤나는 밝은 바닥, 짙은 머리띠' },
  '서울지방병무청|0': { src: '사진 없음: 신림선의 보라매·샛강을 따름' },
  // over or on the street: their roofs are in CANOPIES below
  '당산|2': { wall: 'tileGlass', pwall: 'tileGlass', col: square(0.4, 'panelWhite'), floor: 'tileDot', src: '사진 5장: 하늘색·청록 긴 타일 허리벽과 그 위 이어진 창, 초록 철골 기둥, 가운데 채광창이 난 골판 지붕, 회색 타일 바닥의 짙은 마름모 점, 흰 머리띠의 초록 줄, 나무 의자' },
  '구로디지털단지|2': { wall: 'tileMint', pwall: 'tileSky', col: square(0.4, 'panelWhite'), ccol: square(0.8, 'tileUp'), floor: 'granite', src: '사진 9장: 하늘색 타일 허리벽과 이어진 창, 초록 철골 기둥, 어두운 골판 지붕의 채광창, 밝은 바닥, 대합실 금속 살 천장과 크림색 타일 기둥' },
  '대림|2': { wall: 'tileUp', pwall: 'tileUp', col: square(0.4, 'panelWhite'), floor: 'granite', src: '사진 1장: 가운데 채광창이 난 철골 지붕, 밝은 바닥' },
  '영등포|1': { wall: 'tileUp', pwall: 'brickRed', col: round(0.6, 'coatedGrey'), ccol: round(1.1, 'tileYellow'), ceil: 'panel', floor: 'graniteGrey', src: '사진 7장: 청록 원기둥의 빨강·주황 띠, 초록 철골과 황갈색 골판 지붕, 뒤쪽 붉은 벽돌 벽, 회색 바닥. 대합실은 노란 타일 원기둥과 마름모 무늬 벽, 흰 천장' },
  '대방|1': { wall: 'gres', pwall: 'gres', col: square(0.5, 'coatedGrey'), ccol: round(1.1, 'tileColumn'), ceil: 'panel', floor: 'granite', src: '사진 8장: 청록 철골 기둥과 파란 골판 지붕, 어두운 회색 벽돌꼴 바닥, 은색 스크린도어. 대합실은 하늘색 띠를 두른 흰 타일 원기둥' },
  '노량진|1': { wall: 'gres', pwall: 'gres', col: round(0.6, 'coated'), ceil: 'white', floor: 'graniteGrey', pfloor: 'flamed', fascia: '#c2c6c8', src: '사진 1장(승강장, 사용자 제공): 회백색 문틀과 허리 높이 가로대, 뒤로 누운 깊은 머리띠의 파란 줄, 흰 굵은 원기둥과 벌어진 철골, 갈색 골판 지붕, 거친 회갈색 화강석 바닥, 문 앞만 점자블록' },
  '신길|1': { wall: 'tile20', pwall: 'gres', col: square(0.5, 'coatedGrey'), ccol: round(1.1, 'tileUp'), ceil: 'panel', floor: 'granite', src: '사진 7장: 청록 네모 기둥(노랑·검정 띠), 회녹색 철골과 파란 지붕판, 밝은 회색 타일 바닥' },
  '신도림|1': { wall: 'gres', pwall: 'gres', col: round(0.5, 'coatedGrey'), ceil: 'white', floor: 'graniteGrey', src: '사진 9장: 하늘색 원기둥, 청록 입체 트러스와 골판 지붕, 파란 역명판(140), 회색 타일 바닥, 스테인리스 난간' },
  '서빙고|30': { wall: 'gres', pwall: 'gres', col: round(0.6, 'coatedGrey'), ceil: 'white', floor: 'tile', src: '사진 9장: 은색 원기둥의 파란 띠, 양쪽으로 벌어진 초록 철골과 회색 골판 지붕, 회색 타일 바닥, 은색 스크린도어의 초록 줄, 대합실 흰 벽과 나무색 아래 벽, 윤나는 바닥' },
  '이촌|30': { wall: 'tileSmall', pwall: 'gres', col: round(0.6, 'coatedGrey'), ceil: 'slat', floor: 'tile', src: '사진 6장: 은색 원기둥의 파란 띠, 짙은 초록 골판 지붕, 회색 타일 바닥, 스테인리스 난간, 은색 스크린도어의 초록 줄' },
  '신촌|30': { wall: 'gres', pwall: 'gres', col: square(0.9, 'panelWhite'), ceil: 'white', pceil: 'open', floor: 'graniteGrey', src: '사진 7장(승강장·대합실): 건물 밑 승강장의 흰 네모 기둥과 매단 형광등, 회색 바닥, 은색 스크린도어의 청록 줄, 바깥쪽은 초록 철골의 물결 지붕, 대합실 베이지 바닥' },
  '디지털미디어시티|30': { wall: 'granite', pwall: 'gres', col: round(0.8, 'coated'), ceil: 'white', floor: 'graniteGrey', src: '사진 5장: 흰 굵은 원기둥, 갈색 회색 철골 지붕, 회색 바닥, 은색 스크린도어의 청록 줄, 회색 방음벽, 나무 의자' },
  '한남|30': { wall: 'gres', pwall: 'gres', col: square(0.5, 'coatedGrey'), ceil: 'white', floor: 'granite', src: '사진 1장(승강장): 연한 초록 철골의 외쪽 지붕, 주황·빨강 띠를 두른 네모 기둥과 흰 윗부분, 뒤쪽 창 띠 벽. 대합실은 같은 노선의 지상역을 따름' },
  '수색|30': { wall: 'stoneBeige', pwall: 'gres', col: round(0.6, 'coated'), ceil: 'white', floor: 'granite', src: '사진 2장(바깥): 옅은 베이지 석재 판과 초록 유리의 역사, 파란 물결 지붕. 대합실 안은 같은 노선의 지상역을 따름' },
  '서울|30': { wall: 'gres', pwall: 'gres', ceil: 'white', floor: 'granite', src: '사진 없음(승강장): 같은 노선의 지상역을 따름' },
};

/** Paint of a platform roof in the open air, by its photographs (colours read by eye). */
export interface CanopyLook {
  /** Posts: round or square, side in m, paint; rings of other colours, [height, width, colour]. */
  post: { round: boolean; d: number; color: string; rings?: [number, number, string][]; /** Bare to the floor, no dark foot. */ bare?: boolean };
  /** Beams and trusses, the underside of the roof sheet, the edge board. */
  steel: string;
  roof: string;
  edge: string;
  /** A strip of skylight along the middle. */
  skylight?: boolean;
  /** A truss of tubes (true) or plain beams spreading from the posts. */
  truss?: boolean;
  /** Posts end under the roof in a collar with arms to the beams (render/postroof.ts). */
  arms?: boolean;
  /** The railway's doors with a rail across and a deep header (render/opendoors.ts). */
  doors?: boolean;
}
const CANOPIES: Record<string, CanopyLook> = {
  '신도림|1': { post: { round: true, d: 0.45, color: '#5fa9b5', rings: [[2.1, 0.25, '#b5473a'], [2.35, 0.12, '#d2a640']] }, steel: '#3f8f98', roof: '#6f9196', edge: '#2f62a0', truss: true },
  '영등포|1': { post: { round: true, d: 0.5, color: '#4f9484', rings: [[1.9, 0.25, '#b34a36'], [2.15, 0.2, '#cf8a3a']] }, steel: '#4a7f66', roof: '#a58d5f', edge: '#6b6a5c', skylight: true, truss: true },
  // (a photograph of the platform for 용산)
  '노량진|1': { post: { round: true, d: 0.62, color: '#c9ccca', bare: true }, steel: '#85888a', roof: '#a49a86', edge: '#777b7d', arms: true, doors: true },
  // (Commons, 2 photographs)
  '남영|1': { post: { round: true, d: 0.6, color: '#b9bdbf', rings: [[1.6, 0.35, '#2f5f9e']] }, steel: '#2c7452', roof: '#474d4a', edge: '#2c7452', doors: true },
  '신길|1': { post: { round: false, d: 0.4, color: '#3f9c98', rings: [[1.2, 0.5, '#d3b03a']] }, steel: '#7c8b80', roof: '#2f5f8f', edge: '#7c8b80', doors: true },
  '대방|1': { post: { round: false, d: 0.4, color: '#4d9295' }, steel: '#8b8f8c', roof: '#2d6187', edge: '#3a83b0', doors: true },
  '서빙고|30': { post: { round: true, d: 0.6, color: '#b9bdbf', rings: [[1.7, 0.45, '#2f6aa8']] }, steel: '#2f7a55', roof: '#8d9390', edge: '#2f7a55' },
  '이촌|30': { post: { round: true, d: 0.6, color: '#b9bdbf', rings: [[1.7, 0.4, '#2f6aa8']] }, steel: '#2c5a45', roof: '#2a4c3d', edge: '#7d8684' },
  '신촌|30': { post: { round: true, d: 0.35, color: '#3d8c5c' }, steel: '#3d8c5c', roof: '#5d7f70', edge: '#39424a' },
  '디지털미디어시티|30': { post: { round: true, d: 0.8, color: '#dcdcd6' }, steel: '#8b8478', roof: '#a39d92', edge: '#77736b' },
  // (Commons, 3 to 5 photographs each; Hannam by one)
  '가좌|30': { post: { round: true, d: 0.4, color: '#9a9e9f' }, steel: '#4b5052', roof: '#8a8f90', edge: '#5b6061', truss: true },
  '한남|30': { post: { round: false, d: 0.4, color: '#d9dbd6', rings: [[1.3, 0.2, '#c8752f'], [1.5, 0.2, '#a83a31']] }, steel: '#86b194', roof: '#a7b0a8', edge: '#86b194' },
  '수색|30': { post: { round: true, d: 0.35, color: '#dfe2e0' }, steel: '#dfe2e0', roof: '#2f78b8', edge: '#2a66a0' },
  '당산|2': { post: { round: false, d: 0.35, color: '#5b8f78' }, steel: '#3e4644', roof: '#5a5f5c', edge: '#5b8f78', skylight: true },
  '구로디지털단지|2': { post: { round: false, d: 0.35, color: '#2f7f63' }, steel: '#333b3b', roof: '#4a504f', edge: '#2f7f63', skylight: true },
  '대림|2': { post: { round: false, d: 0.35, color: '#7d8a86' }, steel: '#4d5654', roof: '#6b716e', edge: '#7d8a86', skylight: true },
};
/** The roof over a station's open-air platform (undefined: none was seen in a photograph). */
export const canopyOf = (station: string, line: number): CanopyLook | undefined => CANOPIES[`${station}|${line}`];


/** A box's look; `line`: 1-9, 0 (신림선), 30 (경의중앙선), 31 (공항철도). */
export function lookOf(station: string, line: number): Look {
  const base = BASE[line] ?? BASE[2], l = LOOKS[`${station}|${line}`];
  // its concourse columns follow its platform's unless they are given
  return l ? { ...base, ...(l.col ? { ccol: undefined } : {}), ...l } : base;
}

/** Whether the look of a station box follows photographs (documentation, debug overlay). */
export const lookKnown = (station: string, line: number) => {
  const l = LOOKS[`${station}|${line}`];
  return !!l && l.src !== none;
};

// ------------------------------------------------------------------ transfer passages
/** What a transfer passage looks like (the spaces tagged as a transfer's: Game.under_space_tags). */
export interface PassLook {
  wall: Finish;
  /** The wall on the left of who walks to the later of the two lines (default: `wall`). */
  wallL?: Finish;
  floor: FloorKind;
  ceil: CeilKind;
  /** The ceiling arches over the way, tubes along its springing. */
  vault?: boolean;
  /** A band on each wall in the colour of the line ahead for who keeps right, with its words. */
  belt?: boolean;
  /** Stainless handrail along the walls. */
  rail?: boolean;
  /** Guidance blocks down the middle: yellow, or pale granite. */
  guide?: 'yellow' | 'stone';
  /** Lit adverts: metres from one to the next along a wall (0 = none). */
  ads: number;
  /** Black stone line in the floor, off the middle, with bars across. */
  inlay?: boolean;
  /** A run of pale granite slabs down the middle of the setts. */
  runner?: boolean;
  /** Brick arches along the walls. */
  arches?: boolean;
  /** Escalators and walkways with sides of polished steel (the older ones) instead of glass. */
  steel?: boolean;
  /** Shallow piers of the wall's brick every so many metres, a lit ledge over them. */
  piers?: number;
  /** One long printed mural on the wall behind the walkway, and along the walkway's side. */
  mural?: boolean;
  /** Printed strips on the floor in the colours of the lines ahead. */
  prints?: boolean;
  src: string;
}
/** `역명|선-선` (smaller code first). The photographs are the transfer survey's: few for each passage, two at most. */
const PASSAGES: Record<string, PassLook> = {
  '홍대입구|2-31': { wall: 'fibre', floor: 'slateTile', ceil: 'crossGrey', guide: 'yellow', ads: 0, mural: true, prints: true, src: '사진 5장: 무빙워크 뒤 긴 벽 광고, 스테인리스 설비함과 소화전함, 회색 큰 판 벽, 짙은 회색 석재 바닥, 가로로 놓인 형광등, 가운데 노란 선형블록, 무빙워크의 초록빛 유리와 흰 기둥' },
  '디지털미디어시티|6-31': { wall: 'fibrePale', floor: 'slate', ceil: 'squares', guide: 'yellow', ads: 24, src: '사진 2장: 밝은 회색 판 벽, 짙은 회색 바닥, 짧은 네모 등, 노란 선형블록, 초록빛 유리의 무빙워크' },
  '공덕|5-6': { wall: 'tileButter', floor: 'granite', ceil: 'panel', belt: true, inlay: true, ads: 0, src: '사진 1장: 크림색 타일과 굵은 검은 줄눈, 주황 띠, 회색 화강석에 검은 줄' },
  '공덕|6-31': { wall: 'slateStripe', floor: 'granite', ceil: 'grey', guide: 'yellow', ads: 20, src: '사진 1장: 짙은 회색과 옅은 회색 세로 줄무늬 벽, 분홍빛 도는 회색 화강석' },
  '충정로|2-5': { wall: 'gres', floor: 'plankMix', ceil: 'panel', belt: true, rail: true, guide: 'stone', ads: 0, src: '사진 1장: 옅은 회색 판 벽, 한쪽 보라·한쪽 초록 띠와 갈아타는 곳 글자, 스테인리스 손잡이, 밝은 돌 선형블록' },
  '삼각지|4-6': { wall: 'enamelGrey', floor: 'granite', ceil: 'crossWhite', belt: true, guide: 'yellow', steel: true, ads: 0, src: '사진 2장: 회색 법랑 판, 왼쪽 하늘색·오른쪽 주황 띠, 가로 형광등, 노란 선형블록, 스테인리스 옆판의 무빙워크' },
  '종로3가|1-3': { wall: 'brickDeep', floor: 'tileSmall', ceil: 'gilt', vault: true, belt: true, piers: 2.4, ads: 0, src: '사진 3장: 거의 검붉은 작은 벽돌과 얕은 기둥, 이음매만 가는 금빛 금속 천장(양 어깨가 둥긂)과 선반 위 형광등, 주황·남색 띠, 밝은 작은 타일 바닥' },
  '종로3가|3-5': { wall: 'brickDeep', floor: 'tileSmall', ceil: 'gilt', vault: true, belt: true, piers: 2.4, ads: 0, src: '1·3호선 통로 사진을 따름' },
  '시청|1-2': { wall: 'brickRed', floor: 'setts', ceil: 'crossWhite', guide: 'yellow', runner: true, arches: true, ads: 0, src: '사진 1장: 적벽돌 벽과 얕은 아치, 부채꼴 돌 포장과 가운데 화강석 줄, 노란 선형블록, 가로 형광등' },
  '을지로3가|2-3': { wall: 'tileBlocks', wallL: 'tileNavyCheck', floor: 'granite', ceil: 'crossWhite', belt: true, guide: 'yellow', ads: 0, src: '사진 1장: 파란 타일이 섞인 흰 타일, 한쪽 주황·한쪽 초록 띠, 회색 바닥의 노란 선형블록, 왼쪽은 파랑·하양 바둑판 타일' },
  '서울역|1-4': { wall: 'fibrePale', floor: 'granite', ceil: 'squares', guide: 'yellow', prints: true, ads: 0, src: '사진 3장(공항철도·새 환승 통로 쪽을 따름): 옅은 회색 판 벽, 윤나는 회색 화강석, 네모 등, 노란 선형블록, 모퉁이의 노선 색 큰 판과 바닥 띠' },
  '서울역|1-31': { wall: 'fibrePale', floor: 'granite', ceil: 'squares', guide: 'yellow', prints: true, ads: 20, src: '사진 3장: 옅은 회색 판 벽, 윤나는 회색 화강석, 네모 등, 노란 선형블록, 모퉁이의 노선 색 큰 판과 바닥 띠' },
  '서울역|4-31': { wall: 'fibrePale', floor: 'granite', ceil: 'squares', guide: 'yellow', prints: true, ads: 20, src: '1호선 쪽과 같은 통로' },
  '신길|1-5': { wall: 'panelWhite', floor: 'granite', ceil: 'plasterVault', vault: true, guide: 'yellow', steel: true, ads: 9, src: '사진 1장(에스컬레이터 굴): 흰 둥근 천장과 두 줄 형광등, 양쪽 벽의 광고' },
};
/** Passage of a transfer between two lines; with no photograph, the finishes of the older line's hall. */
export function passLook(station: string, a: number, b: number): PassLook {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const known = PASSAGES[`${station}|${lo}-${hi}`];
  if (known) return known;
  if (hi >= 9 || lo === 0) return { wall: 'gres', floor: 'granite', ceil: 'squares', guide: 'yellow', ads: 16, src: none };
  const q = lookOf(station, hi);
  return { wall: q.wall, floor: q.floor, ceil: q.ceil, belt: true, rail: true, guide: 'yellow', ads: 12, src: none };
}
