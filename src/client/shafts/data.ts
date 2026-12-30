// The sun's light seen in the air (Details' Ultra, 2026-12-30):
// how much of it each map's air shows, and how finely it is marched. The sun's colour and direction are the map's own
// (WorldDef.sun, a generated variant's palette with it).
import type { World } from '../../shared/world';

type Scenery = NonNullable<World['def']['scenery']>;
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
  /** The only place whose air shows them, its lower and higher corners; everywhere without one. */
  box?: readonly [Vec3, Vec3];
}

/** By WorldDef.scenery (none: the city). A map left out has no beam: the fort's sun is a moon's. */
export const AIRS: Partial<Record<Scenery, Air>> = {
  // Strong: the nave, the ribs, the lancets, whose sun is dim (1.25).
  seraph: { power: 0.09, most: 0.3, ring: 4, reach: 44 },
  palace: { power: 0.07, most: 0.3, ring: 6, reach: 44 },
  beach: { power: 0.035, most: 0.2, ring: 4, reach: 40 },
  city: { power: 0.03, most: 0.18, ring: 5, reach: 44 },
  // The canyon, the gorge and the clearing. Under them the map's own shader draws its two shafts (caves/day/rays.ts),
  // where its shadow map cannot be trusted: the rock is one sheet, hollow behind.
  caves: {
    ...{ power: 0.07, most: 0.28, ring: 4, reach: 40 },
    box: [
      [-9, 33.4, 38],
      [115, 90, 77],
    ],
  },
  // No air on the regolith: index.ts keeps it to the station's command room, and a moon without one has none.
  moon: { power: 0.014, most: 0.15, ring: 5, reach: 40 },
};

/**
 * How much the shade next to light takes back from a ray, as a share of what the light next to shade gives it: a ray that goes
 * through as much of one as of the other adds little, so far scenery gets no veil, and a ray along a beam keeps all of it.
 */
export const CLEAR = 1;

/** How much brighter a beam is looking at the sun than across it, and how narrowly (the cosine's exponent). */
export const FORWARD = { more: 0.8, exp: 6 } as const;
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
