import type { Thing } from './alleydress';
// Pieces of street furniture that stand at a known place, for everyone who builds a place from its
// photographs: add a row, nothing else. [piece, x, z, yaw]: map metres; yaw turns the piece's own +z
// (its back: what is read or used faces -z) to (sin yaw, cos yaw). Drawn, made solid and thinned out
// with distance by render/streetset.ts; a row that would block a lane, an exit or a wall is dropped
// and counted in `__kta.streetSet.stats().refused`.
//
// MAIL post box · GRIT grit box · BINS twin litter bin · SEAT bench with a back · BENCH flat bench ·
// TUB round planter · HEDGE planter with a clipped hedge, 2.4 m · TAXI taxi stand sign · NOTICE
// notice board · BOARD street map · FINGER finger post · HOARD hoarding sheet, 2.4 m · BARRIER yellow
// barrier · NOPARK no-parking stand · DRUM ash drum · BOLLARD · RACK bicycle hoop · PEBBLE stone seat
export type StreetPiece =
  | 'BOLLARD' | 'RACK' | 'HEDGE' | 'DRUM' | 'BOARD' | 'FINGER' | 'PINE' | 'PEBBLE' | 'BENCH' | 'STAGE'
  | 'MAIL' | 'GRIT' | 'BINS' | 'SEAT' | 'TUB' | 'TAXI' | 'NOTICE' | 'HOARD' | 'BARRIER' | 'NOPARK';

export const PLACED: [StreetPiece, number, number, number][] = [
  // the square of 걷고싶은거리, between the lane and the northern walk
  ['STAGE', -72.3, 136.2, 0.4],
  ['PINE', -80.4, 141.2, 0],
  ['PINE', -63.6, 131.6, 0],
  ['PEBBLE', -78.9, 142.7, 0.9],
  ['PEBBLE', -77.9, 144.2, 0.5],
  ['PEBBLE', -64.9, 131.2, 0.1],
  ['PINE', -120.5, 166.6, 0],
  ['PEBBLE', -122.9, 168.0, 0.7],
  ['PEBBLE', -124.6, 169.4, 0.55],
];

// The same for the photographed-street models of render/alleydress.ts (MODELS: cone, crate, bin, baga
// and bagb refuse bags, boxes cartons, can jerrycan, keg, chair, bucket, dracena, shrub, flowers,
// lpg, truck hand cart, ladder, kick scooter, bike, acwall outdoor unit): [model, x, z, yaw, scale?,
// height off the ground?, colour index?]. A stack of crates is one row a crate, 0.302 m apart.
export const THINGS: Thing[] = [];
