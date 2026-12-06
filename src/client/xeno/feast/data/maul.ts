// The xenomorph's mauling of its prey as numbers (maul.ts plays it): ticks of the lock and radians.
import type { Spine } from '../back';
import { IN, KILL } from './wrestle';

/** The tick it lands on, off him; the ones it is done eating and its crouch is over on. */
export const [LAND, FED, END] = [KILL + 30, KILL + 132, KILL + 204];

/**
 * Its back: coiled at the end of its dash, thrown out at him, closed on him; drawn up and back like a
 * spring, then the bite, from the pelvis to the teeth; pushed off him, gathered, folded as it lands.
 */
export const BACK: Spine = [
  [8, 0, 0],
  [16, 0.5, 0],
  [25, -0.45, 0],
  [36, 0.45, 0],
  [47, 0.05, 0],
  [90, -0.15, 0.06],
  [102, -0.65, 0.12],
  [IN, 0.55, 0, true],
  [KILL, 0.35, 0.25],
  [KILL + 7, -0.35, 0],
  [KILL + 20, 0.35, 0],
  [LAND, 0.2, 0],
  [LAND + 8, 0.5, 0],
  // Then still over him (the user, 2026-12-03: its tearing at him read as spasms).
  [LAND + 44, 0.2, 0],
  [FED, 0.1, 0],
  [END, 0, 0],
];
