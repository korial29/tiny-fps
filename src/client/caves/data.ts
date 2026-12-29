// The numbers of the caves' look (client/caves/), drawn only: what stands is in shared/caves/map.data.ts.
// Glowing mushrooms and moss mark his way on, pools of light with dark between them; crystals are the big rooms';
// the daylight is over the pit, down the great shaft and at the end (the user, 2026-12-28: light tells the way). Where
// two ways or a dark one lay before him, the way on is the warm light, or the green one, and the clearest in view: way() (the
// user, 2026-12-29: no mark, no word, no arrow, "the level design must be enough to find the way out").
import type { TINTS } from '../../shared/caves/map.data';
import type { Vec3 } from '../mesh';
import { LANTERN } from './set/data';
import { wallGlows } from './flow/stretch';

export type Tint = keyof typeof TINTS;
/** `day`: daylight from round a corner, nothing stands there. */
export type GlowKind = 'day' | 'cap' | 'moss' | 'crystal' | 'egg' | 'pool' | 'lantern';

/** The glows' colours, linear RGB. */
export const HUE = {
  teal: [0.16, 0.85, 0.8],
  green: [0.4, 0.95, 0.24],
  amber: [1, 0.5, 0.13],
  blue: [0.2, 0.42, 1],
  violet: [0.62, 0.25, 1],
  pink: [1, 0.26, 0.6],
  red: [1, 0.16, 0.12],
  ice: [0.5, 0.85, 1],
  day: [1, 0.92, 0.75],
} satisfies Record<string, Vec3>;
export type Hue = keyof typeof HUE;

/**
 * A pool of light: about where, at what kind of thing, its colour, metres it carries and how strong. It sits at
 * the foot of the nearest wall.
 */
export interface Glow {
  at: Vec3;
  kind: GlowKind;
  hue: Hue;
  range: number;
  power: number;
  /** Of a strong `cap`: a few mushrooms, not a grove. */
  few?: true;
}
const glow =
  (kind: GlowKind) =>
  (hue: Hue, x: number, y: number, z: number, range = 7, power = 1): Glow => ({
    at: [x, y, z],
    kind,
    hue,
    range,
    power,
  });
const [cap, moss, crystal] = [glow('cap'), glow('moss'), glow('crystal')];
/** The way on: a grove of caps, stronger than anything round it. */
const way = (hue: 'amber' | 'green', x: number, y: number, z: number, range = 9, power = 2.2) =>
  cap(hue, x, y, z, range, power);
const few = (g: Glow): Glow => ({ ...g, few: true });

export const GLOWS: Glow[] = [
  // The pit: moss where the beam falls, the first caps by the way out.
  moss('green', -14.6, 0, 41, 8),
  moss('green', -23, 0, 51, 7),
  cap('blue', -10.8, 0, 43.4, 7, 1.2),
  cap('amber', -28.6, 0.5, 52, 5, 0.8),
  // The first passage: a pool past each bend.
  moss('green', -1.6, 0.25, 45.6, 6.5, 0.6),
  cap('red', 1, 0.5, 51.4, 7.5, 1.2),
  cap('amber', 12, 1, 54.4, 6, 0.9),
  cap('red', 16, 1.25, 45, 6.5),
  cap('amber', 27, 1.75, 50, 5, 0.8),
  way('amber', 26.6, 1.5, 39.4),
  crystal('amber', 21.6, 2, 32.4, 8, 1.7),
  cap('red', 14.4, 2.75, 28.4, 6, 1),
  moss('green', 9.6, 3, 29.6, 7),
  few(way('green', 11.4, 3, 21, 8)),
  // The chasm: its bottom faint, his comrade's ledge lit whole.
  crystal('violet', 2, -5, 19, 9, 1),
  crystal('blue', -10, -5, 29, 8, 0.8),
  cap('violet', -7, -4.5, 33.4, 6),
  // Faint by his side, so that he and what takes him stand out of a calm wall (2026-12-29).
  cap('amber', -21.6, 4, 25.6, 10, 1.1),
  cap('amber', -18.6, 4, 26.4, 7, 0.45),
  cap('amber', -15.8, 4, 20.6, 9, 1),
  cap('amber', -15.8, 4, 25.8, 7, 0.4),
  // Its walls, from below and by the lookout: he sees how wide and how deep it is.
  crystal('blue', -13.6, -5, 21, 13, 1.7),
  crystal('violet', -4, -5, 16.6, 13, 1.6),
  crystal('blue', -5, -5, 31.6, 13, 1.6),
  cap('teal', -19, 4, 18.4, 7),
  // Round it.
  // The lantern by the second weapon (set/lantern.ts), and the caps before it faint: its warm light alone shows the
  // rifle in the pinch, black on green until 2026-12-29 (the user: more in view).
  cap('green', 16.8, 3.25, 13, 5, 0.4),
  { at: [...LANTERN.at], kind: 'lantern', hue: 'amber', range: 8, power: 1.5 },
  cap('teal', 6, 3.75, -2, 5, 0.8),
  crystal('green', 9.4, 3.5, 8.6, 6.5, 0.9),
  cap('teal', 1.4, 4, 1.8, 7, 1.1),
  moss('green', -8.6, 4, 10.4, 6.5),
  cap('green', -17.4, 4, 11, 7, 1.1),
  // To the stream.
  cap('pink', -26.4, 4.25, 21, 6.5, 0.8),
  crystal('violet', -30.4, 4.5, 10, 6.5, 0.5),
  few(way('amber', -28.8, 4.5, 8.4, 10, 3.4)),
  moss('green', -17.6, 5, -3, 7, 1.1),
  cap('violet', -23, 5, -9, 11.2, 1.4),
  crystal('teal', -26.4, 0, -17, 14, 1.4),
  crystal('green', -8, 0, -28, 14, 1.54),
  moss('green', -25.6, 0, -31, 12.6, 1.4),
  cap('blue', -11.6, 5.5, -38, 9, 1),
  way('amber', -20.6, 5.5, -34.8, 17, 2.8),
  // Off his way, up from the bed for who fell: faint, it drew him from the bank.
  cap('teal', -3, 3.25, -14, 5, 0.4),
  // To the crystals.
  few(cap('amber', -23.6, 5.75, -43, 7.5, 1.5)),
  crystal('blue', -28, 6, -47, 6.5, 0.9),
  cap('violet', -23, 6.5, -54.4, 6.5, 1.1),
  moss('green', -17, 7, -58.4, 7),
  cap('blue', -12, 7.25, -49, 5, 0.8),
  // Down in the pool and in the well: their water shines from below (the great ones: dive/data.ts).
  crystal('teal', -5.5, 1, -59, 9, 1.4),
  crystal('ice', -1.6, 3, -49, 9, 1.2),
  // Their cavern, every colour: crystals/data.ts.
  // Up to the nest.
  cap('ice', 23.4, 15, -24, 7),
  crystal('pink', 8, 16, -14.6, 7),
  cap('ice', 17.4, 16.5, -5.4, 6.5, 1.1),
  cap('pink', 10, 17, 5, 6, 1),
  // The nest: sick green and embers.
  moss('green', 6, 17, 8.6, 12.6, 1.54),
  crystal('red', 3, 17, -8, 12.6, 1.4),
  moss('green', -6, 17, -9.6, 11.2, 1.4),
  crystal('amber', -14, 17, 9, 12.6, 1.26),
  cap('red', -15.4, 17, 0, 6, 1.2),
  moss('green', -4, 17, 13, 11.2, 1.4),
  // Its eggs, by the pillar and by their holes (set/nest.ts).
  { at: [-5, 17, -0.2], kind: 'egg', hue: 'amber', range: 8, power: 1.1 },
  { at: [-8.4, 17, -6.6], kind: 'egg', hue: 'amber', range: 9, power: 1.2 },
  { at: [5.4, 17, 7], kind: 'egg', hue: 'amber', range: 7, power: 0.8 },
  // Round the west.
  cap('green', -22, 17, 7.4, 7),
  crystal('amber', -30.6, 17.75, 18, 7),
  cap('green', -23, 18.25, 25, 6.5, 1.1),
  cap('amber', -28.6, 19, 36, 5, 0.8),
  moss('green', -20.6, 18.75, 33.6, 7),
  cap('green', -11, 19.75, 36, 7, 1.1),
  // The great shaft: caps up its ledge, one to the next.
  way('amber', 3, 21.3, 39, 11.2),
  way('amber', 12, 24, 42, 11.2),
  way('amber', 20, 26, 35, 11.2),
  way('amber', 19.6, 28.5, 23, 11.2),
  few(way('amber', 8, 30.5, 18.6, 11.2)),
  few(way('amber', -1.6, 32.75, 22, 11.2)),
  crystal('blue', 14, 20, 35, 14, 1.4),
  crystal('violet', 6, 20, 24, 12.6, 1.26),
  // The last bends.
  crystal('blue', -13.6, 34.25, 29, 7),
  glow('day')('day', -9.6, 34.75, 41, 10, 2.4),
  // In the walls' niches, the pools and the lawns' groves: flow/stretch.ts.
  ...wallGlows(),
  // Past the wall of eggs (eggs/): what shows between them, then the way on (the user, 2026-12-29: no mark, no word).
  cap('green', -19.4, 17, 2.9, 7, 1.15),
  // The gallery's ramp out of the crystals' floor, behind its blocks: its foot, then its head.
  few(way('amber', 21, 9, -51, 16, 3.6)),
  few(way('amber', 26.6, 12, -43, 12)),
];

/** Lights lit at once, the nearest to the eye: the rest of MAX_LIGHTS is the shots'; metres over which the last fades. */
export const LIT = 12;
export const FADE = 5;
/** The height of a glow's light over its floor and how far off the wall. */
export const LAMP = { up: 0.9, off: 0.7 } as const;
/** How strong a glow lights: baked in the rock's own light, and as a light of the frame (render/lights.ts). */
export const BAKED = 1.5;
export const LIVE = 2.1;
/** His eyes used to the dark: a faint light that goes with him, so that a foe at arm's reach always shows. */
export const EYES = { color: [0.34, 0.36, 0.4], range: 9 } as const;
/** The rock's own light where no glow reaches, and under the open sky. */
export const DARK = 1.45;
export const DAY = 1.15;

/**
 * The skin of rock: smoothing passes; metres it may leave the brushes smoothed, then broken in facets, and up into
 * a ceiling; metres of a facet and of a chip of it, and how much each leans in the light; a crack's dark; and the
 * passes that even the baked light.
 */
export const SKIN = {
  passes: 3,
  near: 0.1,
  chip: 0.05,
  roof: 0.35,
  facet: 1.5,
  flake: 0.55,
  // Half a metre between two points shows a strong lean as triangles: the shader's relief does the rest.
  lean: 0.3,
  leanSmall: 0.1,
  dark: 0.12,
  even: 4,
} as const;
/** The small pieces (dress/): metres a side of their tiles, metres up of one floor of them, and from the eye within which they are drawn; the large ones always are. */
export const NEAR = { tile: 9, floor: 8.5, reach: 26, end: 26 } as const;
/** Metres a side of the squares it is cut in, so that only those in view are drawn. */
export const TILE = 14;
/** Metres a run of them spans at most (render/cells.ts): one square, so that none beside his view is drawn with one in it. */
export const RUN = 17;

/** Metres kept clear of anything over ankle height round a find or a lair: nothing hides one. */
export const CLEAR = 1.3;
/** A hanging stone's tip is at least this high over the floor: over a head. */
export const HEAD = 2.5;
