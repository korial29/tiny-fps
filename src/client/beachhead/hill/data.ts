// The hill's ground outside the trenches (the user, 2027-01-02: "also review the textures outside, on the ground: hill,
// grass and mud"): its tuned numbers. Metres; colours are linear RGB.
import { TEX } from '../../../shared/types';

/**
 * Where the dune's sand is dug and trampled earth (ground.ts): all of it within `reach` m of a trench, give or take
 * `ragged` over `size` m, gone over `soft` m; further off in patches `patch` m across where the noise passes `cut`. From
 * x `from` on, over `over` m: the cliffs' lip and the beach under them keep their sand.
 */
export const EARTHEN = {
  reach: 4.6,
  ragged: 3.2,
  size: 4,
  soft: 1.8,
  patch: 7,
  cut: 0.56,
  from: 103,
  /** The bare sand's own grit starts at this x, in the cliffs' rock: over the bunkers' lips too. */
  grit: 99,
  over: 5,
  /** Metres past the sides of the hill, under the headlands, where its ground ends. */
  beside: 7,
  /** Soaked where it lies flat (a normal's y over `flat`) and the noise `pool` m across is under `low`: shallow puddles there (trench/glsl.ts). */
  pool: 2.6,
  low: 0.42,
  flat: 0.985,
  wet: [0.1, 0.073, 0.05],
};
/**
 * What the earth wears: a layer of its own, the mud's rougher sister (trench/soil-texture.ts), its tile `tile` m wide and
 * dragged by `long` down the slope. Whole earth is `share` of the mud's band: past that it turns into the trenches' trodden
 * mud, up a ramp. Its
 * relief is `high` times the mud's, `wet` the rain on it. `under`: the sand that shows through its edge; the hill's bare sand
 * takes the same layer's `grit`, and `sand`, the litter's tint (landfall/water.ts GRAIN).
 */
export const ROUGH = {
  layer: TEX.FABRIC,
  tile: 1.9,
  long: 0.85,
  share: 0.8,
  high: 1.2,
  wet: [0.54, 0.52, 0.5],
  under: [0.57, 0.53, 0.44],
  grit: 0.45,
  sand: [0.72, 0.66, 0.56],
};
/**
 * The grass (turf-texture.ts, trench/glsl.ts), a layer nothing else on this map draws: its tile `tile` m wide, its blades
 * `high` m of relief; `dry` its tint where it has dried, `lush` where it has not; the bare soil at its edge.
 */
export const TURF_TEX = {
  layer: TEX.GLASS,
  tile: 1.45,
  high: 0.028,
  dry: [0.95, 0.82, 0.62],
  lush: [0.62, 0.72, 0.58],
  soil: [0.2, 0.14, 0.088],
};
/**
 * The tufts standing out of it (tufts.ts): one tried every `each` m over x0, z0, x1, z1, a share of them kept inside the
 * grass, at its edge, on the trenches' banks; `high` m, no more (the brief of 2027-01-02: nothing over 15 cm in a sight line).
 */
export const TUFT = {
  over: [106, 2, 176, 118],
  each: 0.8,
  inside: 0.22,
  edge: 0.6,
  bank: 0.05,
  blades: 6,
  high: [0.08, 0.145],
  root: 0.07,
  wide: 0.015,
  dry: 0.3,
  rgb: [0.3, 0.4, 0.15],
  straw: [0.62, 0.55, 0.32],
};
