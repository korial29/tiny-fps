// Seraphfall's own numbers on the open maps (the user, 2026-12-22: large open spaces, no parkour,
// wide bridges, and still Seraphfall): the floor of the angel's fallen sanctuary, whole, over a lake
// of lava. Metres, linear RGB. No DOM, no Node API.
import type { Vec3 } from '../types';

/** The ground level (Highline's open maps', which their fixed cameras stand on), the lake of lava's surface under it, and how far under that the walls go. */
export const GROUND = 12;
export const LAVA = -2;
export const FOOTING = -5;
/** Feet under this have fallen in the lava (WorldDef.floor). */
export const KILL = LAVA - 1;
/** A bridge's deck, thick, nothing but the lava under it. */
export const DECK = 1.1;

/** How much of a palette's haze is kept: the view from 45 m up looks across the whole map. */
export const HAZE = 0.35;

/**
 * The floors' colours: the nave's worn flags, the processional ways' dark slate, the courts' pale
 * marble, the raised choirs' violet slate (told from the ground from above), the bridges' plates of
 * greened bronze, the basalt that broke through the flags.
 */
export const FLOORS: Record<'roof' | 'avenue' | 'plaza' | 'deck' | 'bridge' | 'garden', Vec3> = {
  roof: [0.43, 0.4, 0.35],
  avenue: [0.2, 0.185, 0.19],
  plaza: [0.68, 0.63, 0.53],
  deck: [0.33, 0.29, 0.37],
  bridge: [0.21, 0.31, 0.26],
  garden: [0.15, 0.13, 0.125],
};

/** The plan of its own (plans.ts): the great isle's half-width, the chasms' width beside it, the river's near bank and its width, the bridges' half-widths and widths. */
export const ISLES = {
  isle: [22, 25],
  chasm: [8, 9],
  bank: [32, 36],
  river: [10, 12],
  middle: [9, 11],
  side: [15, 17],
  /** Half the width of the two bridges between the isle and its sisters. */
  across: 8,
} as const;

/** How much of a palette's tints (gen/seraph/data.ts) the open floor takes: all of it hid the squads' colours. */
export const HUE = 0.45;

/** Metres between two ruins: a metre over the other maps', so that two jeeps pass abreast between any two (targets of drive.test.ts, 2026-12-22). */
export const GAP = 7;
