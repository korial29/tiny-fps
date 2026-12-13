// The survival crawler's cry as it leaps at a face, in numbers (render.ts). The user, 2026-12-13:
// a very recognisable and fairly loud sound, so that a player knows what is attacking him. Three
// variants, all synthesised and our own; the user picks one by ear (CRAWLER_CRY).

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

export const CRIES = {
  // A, 0.62 s: a torn shriek thrown up from 1 to 3 kHz in a third of a second, a second throat a
  // tritone over it, then the plates rattling as it dies, slower and slower.
  A: {
    drive: 2.6,
    vol: 0.95,
    parts: [
      {
        at: 0,
        len: 0.03,
        up: 0.001,
        off: 0.028,
        vol: 0.9,
        wave: 'noise',
        band: { hz: [[0, 3800]], q: 1.2 },
      },
      {
        at: 0,
        len: 0.4,
        up: 0.006,
        off: 0.12,
        vol: 0.75,
        wave: 'saw',
        torn: 0.09,
        hz: [
          [0, 950],
          [0.25, 1500],
          [0.75, 2900],
          [1, 2300],
        ],
        teeth: {
          hz: [
            [0, 95],
            [1, 140],
          ],
          dry: 1.1,
          floor: 0.35,
        },
      },
      {
        at: 0.02,
        len: 0.36,
        up: 0.02,
        off: 0.14,
        vol: 0.4,
        wave: 'saw',
        torn: 0.12,
        hz: [
          [0, 1340],
          [0.25, 2120],
          [0.75, 4100],
          [1, 3250],
        ],
      },
      {
        at: 0.02,
        len: 0.4,
        up: 0.03,
        off: 0.2,
        vol: 0.8,
        wave: 'noise',
        band: {
          hz: [
            [0, 2600],
            [0.75, 5600],
            [1, 4200],
          ],
          q: 2.5,
        },
      },
      {
        at: 0.27,
        len: 0.35,
        up: 0.01,
        off: 0.28,
        vol: 2.2,
        wave: 'noise',
        band: {
          hz: [
            [0, 2700],
            [1, 1700],
          ],
          q: 5,
        },
        teeth: {
          hz: [
            [0, 46],
            [1, 21],
          ],
          dry: 6,
          floor: 0,
        },
      },
      {
        at: 0.28,
        len: 0.34,
        up: 0.01,
        off: 0.28,
        vol: 1.3,
        wave: 'noise',
        band: {
          hz: [
            [0, 4900],
            [1, 3600],
          ],
          q: 6,
        },
        teeth: {
          hz: [
            [0, 46],
            [1, 21],
          ],
          dry: 8,
          floor: 0,
        },
      },
    ],
  },
  // B, 0.56 s: two wet chirps 0.11 s apart, the second higher, a gulp under each, then the throat
  // tears open into a spitting hiss.
  B: {
    drive: 4,
    vol: 0.95,
    parts: [
      {
        at: 0,
        len: 0.085,
        up: 0.003,
        off: 0.04,
        vol: 1,
        wave: 'saw',
        torn: 0.03,
        hz: [
          [0, 520],
          [0.45, 1500],
          [1, 820],
        ],
        band: {
          hz: [
            [0, 900],
            [0.45, 2900],
            [1, 1200],
          ],
          q: 2,
        },
      },
      {
        at: 0,
        len: 0.07,
        up: 0.002,
        off: 0.05,
        vol: 0.38,
        wave: 'sine',
        hz: [
          [0, 260],
          [1, 1050],
        ],
      },
      {
        at: 0.11,
        len: 0.1,
        up: 0.003,
        off: 0.03,
        vol: 1.15,
        wave: 'saw',
        torn: 0.05,
        hz: [
          [0, 700],
          [0.5, 2100],
          [1, 1700],
        ],
        band: {
          hz: [
            [0, 1300],
            [0.5, 3800],
            [1, 3000],
          ],
          q: 2,
        },
      },
      {
        at: 0.11,
        len: 0.08,
        up: 0.002,
        off: 0.05,
        vol: 0.38,
        wave: 'sine',
        hz: [
          [0, 340],
          [1, 1500],
        ],
      },
      {
        at: 0.19,
        len: 0.2,
        up: 0.006,
        off: 0.14,
        vol: 0.5,
        wave: 'saw',
        torn: 0.35,
        hz: [
          [0, 1700],
          [0.3, 2300],
          [1, 900],
        ],
      },
      {
        at: 0.19,
        len: 0.37,
        up: 0.008,
        off: 0.28,
        vol: 1.5,
        wave: 'noise',
        band: {
          hz: [
            [0, 2400],
            [0.25, 5200],
            [1, 6800],
          ],
          q: 1.3,
        },
        teeth: {
          hz: [
            [0, 130],
            [0.5, 70],
            [1, 45],
          ],
          dry: 2,
          floor: 0.4,
        },
      },
    ],
  },
  // C, 0.61 s: dry plates stridulating, 40 strokes a second run up to 300, until the strokes fuse
  // into a scream cut off short.
  C: {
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
  },
} as const satisfies Record<string, LeapCry>;

/** The variant the game plays: A, B or C (A until the user has picked by ear, 2026-12-13). */
export const CRAWLER_CRY: keyof typeof CRIES = 'A';

/**
 * The speed (so the pitch) each crawler cries at: from the first to the second by who it is, and
 * off it by the third either way from leap to leap, so that a swarm is no loop.
 */
export const CRY_PITCH = [0.88, 1.14, 0.03];
