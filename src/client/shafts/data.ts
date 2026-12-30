// The sun's light seen in the air (Details' Ultra, 2026-12-30):
// how much of it each map's air shows, and how finely it is marched. The sun's colour and direction are the map's own
// (WorldDef.sun, a generated variant's palette with it).
import { rooms } from '../../shared/station';
import type { World } from '../../shared/world';

type Vec3 = readonly [number, number, number];

/** The air of a map. Metres. */
export interface Air {
  /** The share of the sun's colour a metre of lit air sends to the eye. */
  power: number;
  /** The most of it a pixel takes, however long the beam: a foe behind it stays readable. */
  most: number;
  /**
   * How far round a lit point shade is looked for: only light next to a shadow shows, so an open field gets no veil
   * and the picture is not greyed. About half the width of the widest opening.
   */
  ring: number;
  /** How far from the eye beams are seen, fading out over the last FADE of it: inside the shadow map's window. */
  reach: number;
  /**
   * Only light with shade on two opposite sides within the ring shows, not all light next to shade: for a map whose shadows are far
   * wider than the ring. The light along their edges, seen from the side over tens of metres, piles up into a smear and a halo.
   */
  between?: boolean;
  /** The only place whose air shows them, its lower and higher corners; everywhere without one. */
  box?: readonly [Vec3, Vec3];
}

const BEACH: Air = { power: 0.035, most: 0.2, ring: 4, reach: 40 };
/** The hand-made Seraphfall, under the angel's wings and ribs. */
const ANGEL: Air = { power: 0.085, most: 0.15, ring: 3, reach: 44, between: true };
/** The generated ones, slabs in the open: no wide shadow. */
const NAVE: Air = { power: 0.045, most: 0.15, ring: 4, reach: 44 };

/** An empty box: a moon without its station has the beams of its bases alone. */
const NOWHERE: readonly [Vec3, Vec3] = [
  [0, 0, 0],
  [0, 0, 0],
];
/** In the command room of Tranquility's station (the user, 2026-12-30: good there); no air out on the regolith. */
const STATION: Air = { power: 0.014, most: 0.15, ring: 5, reach: 40 };

/**
 * Outdoors in the caves (the user, 2026-12-30): the gorge and the clearing, east of every cave (caves/day/data.ts OUT). In the caves only the
 * wells show (Decor.wells). A narrow ring and a strong light: the open sun of the canyon makes no beam, the gaps between the rock,
 * the arch and the leaves do; a wide ring only brightened the picture.
 */
const GORGE: Air = {
  ...{ power: 0.5, most: 0.26, ring: 2.4, reach: 40, between: true },
  box: [
    [26, 33.4, 30],
    [115, 90, 77],
  ],
};
/**
 * The beam in a well: how much more a metre of it counts than one of the map's air, how far out of its middle it is whole (a share of
 * its radius), how much its strands differ.
 */
export const WELL = { gain: 0.085, core: 0.3, strands: 0.35 } as const;

/**
 * A beam through a window of the moon's bases (the user, 2026-12-30: only those the sun falls on): how many are drawn at once, the
 * nearest to the eye; how far off they are seen and over how many metres one fades as another takes its place, a metre behind him counting for `behind` more; the points along each;
 * how much more a metre of it counts than one of the map's air, how far out of its middle it is whole, and how many metres of it the
 * light where it lands is worth.
 */
export const BEAM = {
  ...{ most: 12, reach: 34, fade: 3, behind: 1.5 },
  ...{ steps: 8, gain: 14, core: 0.35, pool: 0.8 },
} as const;

/** The air of a map; none where its sun shows in none: the city, the fort's moonlight, a moon without a station. */
export const airOf = ({ scenery, remains, station }: World['def']): Air | undefined => {
  switch (scenery) {
    case 'beach':
      return BEACH;
    case 'seraph':
      return remains ? NAVE : ANGEL;
    case 'caves':
      return GORGE;
    case 'moon':
      return { ...STATION, box: station ? rooms(station)[1] : NOWHERE };
    default:
      return undefined;
  }
};

/**
 * How much the shade next to light takes back from a ray, as a share of what the light next to shade gives it: a ray that goes
 * through as much of one as of the other adds little, so far scenery gets no veil, and a ray along a beam keeps all of it.
 */
export const CLEAR = 1;

/** How much brighter a beam is looking at the sun than across it, and how narrowly (the cosine's exponent). */
export const FORWARD = { more: 0.8, exp: 6 } as const;
/** How far from the eye a beam between two shades or in a well starts, then is whole: standing in one, he sees no veil. */
export const EYE = [1, 4] as const;
/** The last share of the reach over which beams fade. */
export const FADE = 0.4;

/** Pixels of the picture at High's fineness to one of the march, across. */
export const COARSE = 2;
/**
 * Points along each ray. Each pixel of a square of 4 x 4 starts at another sixteenth of a step and the blur averages just such a
 * square, so a beam has 16 times as many, the same in every square: no step, no grain, nothing that crawls.
 */
export const STEPS = 28;
/** How unlike the distances of two pixels may be for one to blur into the other: a share of the distance, and metres. */
export const APART = [0.06, 0.25] as const;
