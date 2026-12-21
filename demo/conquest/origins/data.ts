// The factions' home worlds and the pick's animation (the user, 2026-12-21), after the house
// selection of Dune 2000: the picked emblem slides aside and grows while the others spin away,
// the view climbs through the stars, the home world comes down and two lines tie it to the
// emblem. The emblems and the worlds are our own. Names and words are proposals.
import { ROLE } from '../../../src/shared/kit';

/** A world's look: its ramps go from the lowest ground to the highest, as [height, colour]. */
export interface WorldLook {
  seed: number;
  /** The noise's cells round the globe: more is busier. */
  scale: number;
  /** Heights under this are sea (smooth, with the sun's glint). */
  sea: number;
  ramp: readonly (readonly [number, string])[];
  /** The caps' colour and the latitude (0 to 1) they begin at. */
  cap: string;
  capAt: number;
  /** The clouds' colour and how much of the sky they leave clear (0 to 1). */
  cloud: string;
  clear: number;
  /** The air's glow round the globe. */
  air: string;
  /** The night side's cities or fires, if any. */
  lights?: string;
  /** A belt of debris round it, if any. */
  belt?: string;
  /** Its moons: distance and size in globe radii, the angle they start at. */
  moons: readonly { far: number; size: number; at: number }[];
}

export interface World {
  name: string;
  /** Under the name: what kind of world it is. */
  kind: string;
  lines: readonly string[];
  look: WorldLook;
}

export const WORLDS: Readonly<Record<number, World>> = {
  [ROLE.MARINE]: {
    name: 'Terra Nova',
    kind: 'Ocean world · shipyards and city-states',
    lines: [
      'Terra Nova, the second home of mankind. Its cities never go dark, and its orbital yards built the largest fleet in the sector.',
      'Every Terran serves before they vote. The best of them were aboard when the distress call came.',
    ],
    look: {
      seed: 11,
      scale: 2.1,
      sea: 0.52,
      ramp: [
        [0, '#0a1f5c'],
        [0.4, '#12409a'],
        [0.51, '#2f7fd0'],
        [0.52, '#c9b780'],
        [0.55, '#5f9150'],
        [0.64, '#3c6a3c'],
        [0.72, '#7d6a4c'],
        [0.82, '#e8ecf2'],
      ],
      cap: '#eef4ff',
      capAt: 0.84,
      cloud: '#ffffff',
      clear: 0.54,
      air: '#4a86ff',
      lights: '#ffd27a',
      moons: [{ far: 1.55, size: 0.11, at: 3.9 }],
    },
  },
  [ROLE.NINJA]: {
    name: 'Shirayuki',
    kind: 'Ice world · temples under the glaciers',
    lines: [
      'Shirayuki, where the sea has been frozen for ten thousand years. The Hyōkō carve their temples in the ice and train by the light of the aurora.',
      'Nothing there makes a sound, and neither do they.',
    ],
    look: {
      seed: 29,
      scale: 2.7,
      sea: 0.4,
      ramp: [
        [0, '#0b4a6e'],
        [0.38, '#1c86ad'],
        [0.41, '#58c4dc'],
        [0.5, '#93e2ee'],
        [0.6, '#c9f4f8'],
        [0.75, '#ffffff'],
      ],
      cap: '#ffffff',
      capAt: 0.72,
      cloud: '#e6fbff',
      clear: 0.66,
      air: '#35d6f5',
      moons: [
        { far: 1.45, size: 0.09, at: 3.4 },
        { far: 1.75, size: 0.05, at: 2.9 },
      ],
    },
  },
  [ROLE.HUNTER]: {
    name: 'Jaktmark',
    kind: 'Jungle world · red forests and volcanoes',
    lines: [
      'Jaktmark, the hunting ground. Its forests are red, its beasts are taller than houses, and a moon broken long ago still rains on it.',
      'A Krigare earns a name there by bringing back a skull. Those without a name do not come back.',
    ],
    look: {
      seed: 47,
      scale: 2.5,
      sea: 0.38,
      ramp: [
        [0, '#1d0713'],
        [0.36, '#3c0f26'],
        [0.39, '#7a1f33'],
        [0.5, '#a8283c'],
        [0.58, '#7c1a35'],
        [0.68, '#4a1626'],
        [0.76, '#b9653f'],
        [0.86, '#f0b070'],
      ],
      cap: '#d99a86',
      capAt: 0.93,
      cloud: '#ffc2a8',
      clear: 0.62,
      air: '#ff3a63',
      lights: '#ff7a2a',
      belt: '#d8a08c',
      moons: [],
    },
  },
};

/** The animation's steps, in seconds from the pick (read off the reference). */
export const STEPS = {
  /** The picked emblem slides to its place and grows; the others spin away. */
  slide: [0, 2.1],
  away: [0.1, 1.9],
  /** The view climbs and the world comes down. */
  climb: [1.7, 5.4],
  /** The two lines open from the emblem to the globe's edges. */
  tie: [5, 6],
  /** The world's name. */
  name: [5.7, 6.3],
} as const;
export const END = 6.3;
/** Going back to the choice plays the same steps the other way, this many times faster. */
export const REWIND = 3.5;

/** The places, in shares of the frame's width (x) and height (y); sizes in shares of its height. */
export const PLACE = {
  /** The emblems of the choice: their row and size. */
  row: { y: 0.34, size: 0.52 },
  /** The picked emblem at the end. */
  emblem: { x: 0.81, y: 0.64, size: 0.64 },
  globe: { x: 0.27, y: 0.52, r: 0.34 },
  /** The small ring the two lines meet at. */
  knot: { x: 0.605, y: 0.64, r: 0.025 },
} as const;

/** The canvas's height in its own pixels: the story pictures' grain. */
export const ROWS = 320;
/** How far the view climbs, in frame heights. */
export const CLIMB = 1.3;
/** Seconds a world takes to turn once, and the redraws of the globe a second. */
export const TURN = 70;
export const GLOBE_FPS = 15;
