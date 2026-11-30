// Landfall, the beach level (docs/BEACH.md): a capture the flag on a Caribbean beach cut in two by
// a crashed ship. Red's half (z 125 to 250) is written and flipped across z = 125; the wreck lies
// along x on that line, which is its own plane of symmetry, and is written once.
// The sand and the seabed are relief (relief.ts); everything else is grey boxes for now.
// No DOM, no Node API.
// The pieces live in beach/: this entry re-exports what the map has always exported.
export { ZED } from './beach/constants';
export * from './beach/frame';
export { blockOf, ROCKS, TRUNKS } from './beach/rocks';
export { at, CELL, FLATS, FURROW, NODE, walked } from './beach/ground';
export type { Piece } from './beach/boxes';
export { edge, RISE, thick } from './beach/wing';
export { RAMP, RAMP_BENDS, RAMP_TOP, RAMP_Z, rampTop } from './beach/ramp';
export { AWNING, FIRES, FLAME, PROPS } from './beach/camp';
export { isletOf, ISLETS, SPIRES } from './beach/islets';
export { BEACH, CABIN, LAYOUT } from './beach/level';
export { BUNKER, CEIL, FOOT, MOUTH, POST, STEP, plan, turn, veer } from './beach/bunker';
export { WALKED, walkedIn } from './beach/forest';
