import type { DETAIL } from '../constants';

/** The helmet's meshes at one level of detail, one interleaved vertex array per part. */
export interface Kit {
  shell: number[];
  visor: number[];
  rim: number[];
  guard: number[];
  vents: number[];
  plates: number[];
  strips: number[];
  intakes: number[];
  cheeks: number[];
  scratches: number[];
  collar: number[];
}

/** One level's counts of rows and points (see DETAIL). */
export type Detail = (typeof DETAIL)[number];
