// The survival crawler's cry as it leaps at a face, in numbers (render.ts). The user, 2026-12-13:
// a very recognisable and fairly loud sound, so that a player knows what is attacking him. It
// is synthesised and our own; he picked it by ear over two others, in fb1bec26.

/** A value along a part's life: [share of it from 0 to 1, value], eased geometrically between two. */
export type Curve = readonly (readonly [number, number])[];

/** One layer of a cry. */
export interface Part {
  /** The seconds it starts at and lasts, and those of its attack and of its quadratic release. */
  at: number;
  len: number;
  up: number;
  off: number;
  vol: number;
  /** A saw or a sine at `hz`, or white noise (no `hz`). */
  wave: 'saw' | 'sine' | 'noise';
  hz?: Curve;
  /** How far each period strays off the pitch and the loudness of the last: a torn throat. */
  torn?: number;
  /** A resonant band-pass: its centre in Hz and its sharpness. */
  band?: { hz: Curve; q: number };
  /**
   * Plates scraped over each other: `hz` strokes a second, each dying by exp(-`dry`) before the
   * next, the part never under `floor` of its level between two.
   */
  teeth?: { hz: Curve; dry: number; floor: number };
}

/** A cry: its parts, how hard their sum is driven into the soft clip, the peak of the samples. */
export interface LeapCry {
  drive: number;
  vol: number;
  parts: readonly Part[];
}

// 0.61 s: dry plates stridulating, 40 strokes a second run up to 300, until the strokes fuse
// into a scream cut off short.
export const CRAWLER_CRY: LeapCry = {
  drive: 2.8,
  vol: 0.95,
  parts: [
    {
      at: 0,
      len: 0.025,
      up: 0.001,
      off: 0.023,
      vol: 1.6,
      wave: 'noise',
      band: { hz: [[0, 3000]], q: 1.2 },
    },
    {
      at: 0,
      len: 0.42,
      up: 0.001,
      off: 0.1,
      vol: 3,
      wave: 'noise',
      band: {
        hz: [
          [0, 1900],
          [1, 4300],
        ],
        q: 7,
      },
      teeth: {
        hz: [
          [0, 38],
          [0.4, 75],
          [1, 300],
        ],
        dry: 7,
        floor: 0,
      },
    },
    {
      at: 0,
      len: 0.42,
      up: 0.001,
      off: 0.1,
      vol: 0.7,
      wave: 'sine',
      hz: [
        [0, 1250],
        [1, 2700],
      ],
      teeth: {
        hz: [
          [0, 38],
          [0.4, 75],
          [1, 300],
        ],
        dry: 9,
        floor: 0,
      },
    },
    {
      at: 0.24,
      len: 0.37,
      up: 0.12,
      off: 0.07,
      vol: 0.8,
      wave: 'saw',
      torn: 0.16,
      hz: [
        [0, 1300],
        [0.6, 2700],
        [1, 3500],
      ],
    },
    {
      at: 0.24,
      len: 0.37,
      up: 0.14,
      off: 0.08,
      vol: 1,
      wave: 'noise',
      band: {
        hz: [
          [0, 3200],
          [1, 6200],
        ],
        q: 2,
      },
    },
  ],
};

/**
 * The speed (so the pitch) each crawler cries at: from the first to the second by who it is, and
 * off it by the third either way from leap to leap, so that a swarm is no loop.
 */
export const CRY_PITCH = [0.88, 1.14, 0.03];
