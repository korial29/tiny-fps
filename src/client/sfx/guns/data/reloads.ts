// The pistol's and the rifle's reloads, a precise mechanism (the user, 2026-12-30: chosen by
// ear, full and solid, over a hollow tube's), on the animation's times (gun/data/reload.ts): `out` starts at Steps.slide, `into` at `brought`, `home` at `home`.
import { mechanism } from '../contact';
import type { Contact } from '../contact';
import type { Noise, Recipe, Reload } from '../types';

/** When the magazine is out of the grip or the well, and when it stops short of its seat, seconds into their part. */
const PISTOL_OUT = 0.13;
const PISTOL_STOP = 0.086;
const RIFLE_OUT = 0.104;
const RIFLE_STOP = 0.08;

/** Steel along steel, over `secs` from `late`: broad and fine, its band never moving, or it whistles. */
const rub = (late: number, secs: number, hz: number, vol: number): Noise[] => [
  { late, hz, q: 0.4, rise: 0.6 * secs, hold: 0.25 * secs, tau: 0.006, vol, grit: 0.7 },
  { late, hz: hz / 5, q: 0.4, rise: 0.7 * secs, tau: 0.006, vol: 0.5 * vol, grit: 0.5 },
];

/** The heel of the hand on the magazine's foot: flesh, dull, no knock. */
const palm = (vol: number): Noise[] => [
  { hz: [900, 260], keep: 'low', q: 0.6, rise: 0.0015, tau: 0.0075, vol },
  { hz: 1300, q: 0.4, rise: 0.0008, tau: 0.0025, vol: 0.35 * vol },
];

/** The pistol's pieces: small, tight, hard. */
const PISTOL = {
  release: {
    seed: 11,
    vol: 0.5,
    hits: [
      [0, 0.7],
      [0.006, 1],
    ],
    snap: [3000, 0.0014, 0.9],
    metal: [700, 6500, 16, 5, 0.7],
    mass: [0.001, 420, 0.005, 0.5],
  },
  leave: {
    seed: 12,
    late: PISTOL_OUT,
    vol: 0.32,
    hits: [
      [0, 1],
      [0.009, 0.5],
    ],
    snap: [2200, 0.0018, 0.9],
    metal: [600, 5200, 16, 4.5, 0.7],
    mass: [0.0012, 380, 0.006, 0.6],
  },
  mouth: {
    seed: 13,
    vol: 0.42,
    hits: [
      [0, 1],
      [0.008, 0.55],
      [0.017, 0.35],
    ],
    snap: [2000, 0.0018, 0.9],
    metal: [560, 5000, 16, 4.5, 0.7],
    mass: [0.0013, 380, 0.007, 0.7],
  },
  stop: {
    seed: 14,
    late: PISTOL_STOP,
    vol: 0.42,
    hits: [
      [0, 1],
      [0.007, 0.5],
    ],
    snap: [1800, 0.002, 0.9],
    metal: [480, 4600, 16, 4.5, 0.7],
    mass: [0.0015, 340, 0.008, 0.8],
  },
  seat: {
    seed: 15,
    late: 0.005,
    vol: 0.85,
    hits: [
      [0, 1],
      [0.006, 0.8],
      [0.014, 0.4],
    ],
    snap: [1900, 0.002, 0.9],
    metal: [420, 5000, 20, 4.5, 0.8],
    mass: [0.002, 300, 0.009, 1],
  },
} as const satisfies Record<string, Contact>;

/** The rifle's: a larger magazine full of steel, a deeper well. */
const RIFLE = {
  release: {
    seed: 21,
    vol: 0.55,
    hits: [
      [0, 0.8],
      [0.008, 1],
    ],
    snap: [2200, 0.0018, 0.9],
    metal: [480, 5200, 18, 4.5, 0.7],
    mass: [0.0016, 320, 0.008, 0.8],
  },
  leave: {
    seed: 22,
    late: RIFLE_OUT,
    vol: 0.5,
    hits: [
      [0, 1],
      [0.011, 0.6],
      [0.021, 0.3],
    ],
    snap: [1500, 0.0024, 0.9],
    metal: [360, 4000, 18, 4, 0.7],
    mass: [0.002, 260, 0.01, 1],
  },
  mouth: {
    seed: 23,
    vol: 0.6,
    hits: [
      [0, 1],
      [0.01, 0.6],
      [0.02, 0.4],
    ],
    snap: [1400, 0.0024, 0.9],
    metal: [340, 3800, 18, 4, 0.7],
    mass: [0.0022, 250, 0.011, 1],
  },
  stop: {
    seed: 24,
    late: RIFLE_STOP,
    vol: 0.6,
    hits: [
      [0, 1],
      [0.009, 0.6],
    ],
    snap: [1300, 0.0026, 0.9],
    metal: [320, 3600, 18, 4, 0.7],
    mass: [0.0024, 230, 0.012, 1.1],
  },
  seat: {
    seed: 25,
    late: 0.006,
    vol: 0.95,
    hits: [
      [0, 1],
      [0.008, 0.85],
      [0.018, 0.45],
    ],
    snap: [1400, 0.0028, 0.9],
    metal: [280, 4200, 22, 4, 0.8],
    mass: [0.0026, 210, 0.01, 1.3],
  },
} as const satisfies Record<string, Contact>;

/** A latch of the precise mechanism: two small hard clicks, high, with no mass of their own. */
const latch = (seed: number, late: number, vol: number, hz: number): Contact => ({
  seed,
  late,
  vol,
  hits: [
    [0, 0.8],
    [0.0045, 1],
  ],
  snap: [hz, 0.0009, 1.2],
  metal: [0.35 * hz, 2.2 * hz, 14, 6, 0.9],
});

/** `c` at `k` of its strength. */
const at = (c: Contact, k: number): Contact => ({ ...c, vol: k * c.vol });

/**
 * The pistol's and the rifle's: a solid body under crisp latches and a lock that snaps shut. Each part's
 * last number brings its peak to a half at most: summed clean, its hits staggered so that no two tops meet.
 */
export const RELOAD: { pistol: Reload; rifle: Reload } = {
  pistol: {
    out: mechanism(
      0.24,
      [latch(31, 0, 0.5, 4600), at(PISTOL.release, 0.6), at(PISTOL.leave, 0.8)],
      rub(0.015, PISTOL_OUT - 0.015, 4200, 0.07),
      1.1,
    ),
    into: mechanism(
      0.2,
      [at(PISTOL.mouth, 0.8), at(PISTOL.stop, 0.8), latch(32, PISTOL_STOP + 0.004, 0.25, 4200)],
      rub(0.012, PISTOL_STOP - 0.012, 4200, 0.08),
      1.3,
    ),
    home: mechanism(0.18, [at(PISTOL.seat, 0.75), latch(33, 0.017, 0.6, 4400)], palm(0.65), 0.7),
  },
  rifle: {
    out: mechanism(
      0.25,
      [latch(41, 0, 0.5, 3600), at(RIFLE.release, 0.6), at(RIFLE.leave, 0.8)],
      rub(0.015, RIFLE_OUT - 0.015, 3300, 0.09),
      0.8,
    ),
    into: mechanism(
      0.22,
      [at(RIFLE.mouth, 0.8), at(RIFLE.stop, 0.8), latch(42, RIFLE_STOP + 0.005, 0.28, 3300)],
      rub(0.014, RIFLE_STOP - 0.014, 3300, 0.1),
      0.6,
    ),
    home: mechanism(0.21, [at(RIFLE.seat, 0.75), latch(43, 0.022, 0.6, 3500)], palm(0.8), 0.52),
  },
};

/**
 * The gun ready again, in place of the BOOT whine of an energy gun: the same latch let go once, small
 * and dry (the user, 2026-12-30).
 */
export const READY: { pistol: Recipe; rifle: Recipe } = {
  pistol: mechanism(
    0.09,
    [latch(51, 0, 0.5, 3900), at({ ...PISTOL.release, seed: 52 }, 0.4)],
    [],
    0.7,
  ),
  rifle: mechanism(
    0.1,
    [latch(61, 0, 0.5, 3000), at({ ...RIFLE.release, seed: 62 }, 0.4)],
    [],
    0.85,
  ),
};
