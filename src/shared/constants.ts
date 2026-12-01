// The game's numbers, by responsibility in constants/ (and the flak shotgun's in flak/): this
// entry re-exports them all, so `./constants` imports stay valid.
// World units are metres. y is up; yaw 0 looks toward -z (see forward in physics.ts).
export * from './constants/core';
export * from './constants/movement';
export * from './constants/health';
export * from './constants/guns';
export * from './constants/blade';
// The flak shotgun's (the user, 2026-12-01), in their own file.
export * from './flak/constants';
