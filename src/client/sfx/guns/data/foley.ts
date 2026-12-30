// The metal and polymer pieces the guns' recipes strike, by their modes (Struck).
import type { Struck } from '../types';

type Modes = Struck['modes'];

/** The magazine's catch: a small hard piece of steel. */
export const CATCH: Modes = [
  [2380, 0.004, 0.7],
  [3910, 0.003, 1],
  [6270, 0.002, 0.7],
];
/** A pistol's magazine against its grip: thin steel in polymer, damped by the hand. */
export const LIGHT: Modes = [
  [640, 0.007, 0.7],
  [1310, 0.006, 1],
  [2240, 0.005, 0.7],
  [3730, 0.004, 0.5],
  [5480, 0.003, 0.3],
];
/** A rifle's against its well: a larger box, lower and slower to die. */
export const HEAVY: Modes = [
  [270, 0.012, 0.9],
  [590, 0.011, 1],
  [1060, 0.009, 0.9],
  [1870, 0.007, 0.6],
  [3150, 0.005, 0.45],
  [4720, 0.004, 0.25],
];
/** The slide of a pistol at its stop, and shut. */
export const SLIDE: Modes = [
  [1430, 0.006, 0.8],
  [2670, 0.006, 1],
  [4180, 0.004, 0.8],
  [6890, 0.003, 0.5],
];
/** The rifle's bolt carrier in its tube: heavier. */
export const BOLT: Modes = [
  [820, 0.006, 0.9],
  [1690, 0.005, 1],
  [2950, 0.004, 0.8],
  [5210, 0.003, 0.5],
];
/** A solenoid thrown over in its housing: the energy guns' action. */
export const RELAY: Modes = [
  [410, 0.008, 1],
  [930, 0.006, 0.8],
  [2110, 0.004, 0.6],
  [3860, 0.003, 0.3],
];
/** The current through the coils as it lets go: a buzz of 110 Hz's odd harmonics, each a little off. */
export const BUZZ: Modes = [
  [110, 0.03, 1],
  [331, 0.024, 0.6],
  [553, 0.02, 0.45],
  [778, 0.016, 0.3],
];
/** `modes` ringing `k` times as long. */
export const longer = (modes: Modes, k: number): Modes =>
  modes.map(([hz, tau, vol]) => [hz, k * tau, vol] as const);
