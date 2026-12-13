import { SOUND } from '../sounds';

/** How a sound that must be noticed is heard over the others (index.ts). */
export interface Presence {
  /** How many of it play at once. */
  voices: number;
  /** How loud it is heard by distance: [metres, dB under its level], in order; unheard past the last. */
  heard: readonly (readonly [number, number])[];
}

/** The sounds with a fade of their own, in place of the inverse law, and a cap on their number. */
export const PRESENCE: Record<number, Presence> = {
  // A crawler's leap cry (the user, 2026-12-13: "attack close by", recognisable and fairly loud):
  // strong within 8 m, where a leap (5 m) can reach him or his neighbour, then gone by 28 m, under
  // the inverse law's carry. Four at most, the nearest ones, when a swarm leaps together.
  [SOUND.CRAWLER_LEAP]: {
    voices: 4,
    heard: [
      [2, 0],
      [8, -5],
      [16, -14],
      [24, -26],
      [28, -40],
    ],
  },
};
