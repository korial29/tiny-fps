// Landfall's own numbers on the open maps (the user, 2026-12-22: large open spaces, no parkour, flat
// ground that reads from above, and still Landfall): a clearing of dry sand between the sea and the
// jungle, the squares and the platforms of a Maya town laid on it, cenotes and rivers let into it.
// The water is scenery behind a wall, never waded. Metres, linear RGB. No DOM, no Node API.
import { PALETTES } from '../../beach/data';
import type { Vec3 } from '../types';

/** The ground level (the other open maps', which their fixed cameras stand on), and the water's: the sea's, the rivers' and the cenotes'. */
export const GROUND = 12;
export const WATER = GROUND - 1.7;
/** How deep the site's solid goes. */
export const FOOTING = 4;
/** Feet under this have gone under (WorldDef.floor); the walls let nobody that far. */
export const KILL = WATER - 1.4;
/** A bridge's deck, thick. */
export const DECK = 0.7;

/** The floors' colours: the sand's is the palette's; the squares' and the platforms' limestone, the bridges' planks. */
export const FLOORS: Record<'plaza' | 'deck' | 'bridge', Vec3> = {
  plaza: [0.72, 0.68, 0.58],
  deck: [0.76, 0.7, 0.58],
  bridge: [0.6, 0.45, 0.3],
};

/** The conquest's palettes an open map takes (gen/beach/data.ts), the hand-made map's twice; not the squall, whose rain light flattens the map from above. */
export const LOOKS = ['caribbean', 'atoll', 'coral', 'caribbean', 'sunset', 'dawn'].flatMap(n =>
  PALETTES.filter(p => p.name === n),
);
/** The palest a clearing's sand is, the mean of its colour: over it the sand glared white from the commander's height, and hid the slabs, the pads and the fighters (the user, 2026-12-23). */
export const PALEST = 0.46;
/** The most blue in it, a share of its red: the atoll's, darker, read as concrete. */
export const WARM = 0.78;
/** The least height of the sun's way (its unit's y): under it the palms' shadows cover the squares seen from above. */
export const SUN_LOW = 0.55;
/** The most haze a metre: over it the far end is lost from the commander's height. */
export const HAZE = 0.0011;
/** The jungle's grass on the sand, by the palette's sand: green under a pale one, duller under a dark one. */
export const TURF: Vec3 = [0.13, 0.21, 0.05];

/** A cenote's outline (../shores.ts), a bay's let in from the map's side, a river's banks and the stretch of them left straight by a bridge. */
export const ROUND = { row: 2, power: 2.2, least: 2 };
export const BANK = { run: 8, most: 2, calm: 3 };

/** An islet of rock and palms in a cenote's middle or a bay's: the least width of a water with one, of a large one, and half its side in each. */
export const ISLET = { from: 18, great: 28, half: [3, 4] };

/** The plan of its own (plans.ts): the bay's depth, start and length; the two cenotes' middles and half-sides. */
export const BAYS = {
  reach: [30, 35],
  from: [17, 20],
  long: [40, 46],
  near: { x: [27, 31], z: [42, 47], r: [8, 10] },
  far: { x: [0, 4], z: [31, 34], r: [5, 6] },
} as const;

/** Metres between two clumps: two jeeps pass abreast between any two (as Seraphfall's). */
export const GAP = 7;
/**
 * The palm groves at the clearing's edge (the coordinator's brief, 2026-12-23: trees at the edges,
 * never over the open ground, where their crowns hide the fighters from above): pairs a map, tries,
 * and how far in from the map's edge one stands at most.
 */
export const GROVES = { pairs: [2, 4], tries: 300, in: 12 } as const;
