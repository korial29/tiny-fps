// Tranquility's own numbers on the open maps (the user, 2026-12-22: large open spaces, no parkour,
// flat ground that reads from above, and still Tranquility): a mining site levelled on a rise of the
// great crater's floor, craters and rilles let into it, half gravity. Metres, linear RGB. No DOM, no
// Node API.
import { PALETTES } from '../../moon/data';
import type { Vec3 } from '../types';

/** The ground level (the other open maps', which their fixed cameras stand on), and the plain round the site, the hand-made map's own height. */
export const GROUND = 12;
export const PLAIN = 0;
/** How deep the site's solid goes. */
export const FOOTING = -4;
/** Feet under this have fallen in a crater, a rille, or off the rise (WorldDef.floor): in the crater's shade, over its drawn bottom. */
export const KILL = GROUND - 6;
/** A bridge's deck, thick. */
export const DECK = 0.9;

/** The floors' colours: the raw regolith's is the palette's; the plates of the squares, of the raised pads and of the bridges. */
export const FLOORS: Record<'plaza' | 'deck' | 'bridge', Vec3> = {
  plaza: [0.62, 0.63, 0.66],
  deck: [0.42, 0.5, 0.6],
  bridge: [0.5, 0.5, 0.53],
};

/** The conquest's palettes an open map takes (gen/moon/data.ts), the hand-made map's twice; no dust, whose haze hides the map from above. */
export const LOOKS = ['grey', 'ochre', 'basalt', 'grey', 'earthlight', 'dawn'].flatMap(n =>
  PALETTES.filter(p => p.name === n),
);
/** The least height of the sun's way (its unit's y): under it the rims' and the modules' shadows cover the squares seen from above. */
export const SUN_LOW = 0.5;

/**
 * How much farther than every setting's a ramp climbs, let into the raised level: 1 in 6, not 1 in 5.
 * Under half gravity a jeep at its driver's full speed left the ground at the head of the steeper one.
 */
export const LET_IN = 3;

/** A crater's outline: the rows of cells it steps by, how round it is (2 an ellipse, more squarer), its narrowest row's half-width. */
export const ROUND = { row: 2, power: 2.4, least: 2 };
/** A rille's banks: the stretches they step in and out by, and by how much at most; none within `calm` of a bridge. */
export const BANK = { run: 9, most: 2, calm: 3 };

/** A crater's central peak: the least width of a crater with one, of a great one, and half its side in each. */
export const PEAK = { from: 18, great: 28, half: [3, 4] };

/** The plan of its own (plans.ts): the great crater's middle and half-sides, the second's and the least one's. */
export const MARE = {
  great: { x: [28, 31], z: [36, 40], r: [17, 19] },
  second: { x: [36, 40], z: [50, 55], r: [9, 11] },
  least: { x: [24, 28], z: [14, 17], r: [5, 7] },
} as const;

/** Metres between two clumps: a metre over the other maps', so that two jeeps pass abreast between any two (as Seraphfall's). */
export const GAP = 7;
