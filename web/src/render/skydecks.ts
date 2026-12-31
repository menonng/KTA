// The walks that stand off the ground on decks of their own (kta_core::skywalk), handed from
// render/overpass.ts, which draws their undersides and piers, to render/placeseoullo.ts, which draws
// what is on them.

export interface SkyDeck {
  /** Half width (m), and the line: height over the street at each point. */
  half: number;
  x: number[];
  y: number[];
  z: number[];
}
export interface SkyEdge {
  /** 1 or -1: which side of its deck. */
  side: number;
  /** x, y, z of the wall line. */
  pts: number[];
}
export const SKY: { decks: SkyDeck[]; edges: SkyEdge[] } = { decks: [], edges: [] };

let done: () => void = () => {};
/** Resolved when the decks are known. */
export const skyReady = new Promise<void>((r) => (done = r));
export function setSky(decks: SkyDeck[], edges: SkyEdge[]) {
  SKY.decks = decks;
  SKY.edges = edges;
  done();
}
