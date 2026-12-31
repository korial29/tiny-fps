// CAVES_ROCKFALL in numbers (the user, 2026-12-31: "a sound of rock, a dull and heavy impact, no resonance, and the noise of
// dust falling back"): a muffled thump sets it off, heavy blocks land on each other and grind, then dust and gravel fall
// back. Noise alone: no tone, no ring, no echo. Played at the place it falls: `audio.play(SOUND.CAVES_ROCKFALL, at)` on the
// blast's own frame; what is drawn falls by ROCKS, BURIED and BIG, seconds after it.

/** Seconds from the blast to the first rocks on the ground; to the pile that shuts the way. */
export const ROCKS = 0.32;
export const BURIED = 1.5;

/** A rock that lands: seconds after the blast, the Hz its thud is dulled over (the lower the bigger), its strength. */
export type Rock = readonly [late: number, hz: number, vol: number];
/** The slabs that shut the way: each is also seen to land (caves/rockfall/data.ts SLABS). */
export const BIG: readonly Rock[] = [
  [ROCKS, 170, 0.8],
  [0.52, 210, 0.45],
  [0.71, 150, 0.85],
  [0.88, 230, 0.4],
  [1.12, 130, 0.95],
  [1.29, 220, 0.5],
  [BURIED, 110, 1],
];

/** What a rockfall is made of, besides its slabs. */
export interface Rockfall {
  big: readonly Rock[];
  /** The thump that sets it off. */
  blast: Rock;
  /** Smaller blocks among them: how many, from when to when, between which Hz, the strongest of them. */
  small: { many: number; from: number; to: number; low: number; high: number; vol: number };
  /** The dry crack of stone as each lands: its Hz, its share, seconds it dies in. */
  crack: { hz: number; share: number; dies: number };
  /** Rock on rock between them: its strength, its Hz, grains a second. */
  grind: { vol: number; hz: number; grains: number };
  /** The dust: its air's strength and the Hz it is dulled over; its gravel's strength, grains a second at first, pebbles. */
  dust: { air: number; hz: number; gravel: number; grains: number; pebbles: number };
}
export const FALL: Rockfall = {
  big: BIG,
  blast: [0, 120, 0.6],
  small: { many: 9, from: 0.4, to: 1.9, low: 260, high: 520, vol: 0.3 },
  crack: { hz: 1100, share: 0.3, dies: 0.007 },
  grind: { vol: 0.24, hz: 360, grains: 520 },
  dust: { air: 0.13, hz: 1500, gravel: 0.32, grains: 420, pebbles: 9 },
};

/**
 * How a block lands: the seconds its thud dies in (e-fold; the biggest longest), its push as it stops, seconds, and how much of
 * it, how many of its edges touch down and over how long.
 */
export const BLOCK = { dies: 0.036, push: 0.0032, shove: 0.8, edges: 4, over: 0.04 };
/** The dust falls back from the pile on: seconds it thins out over. The whole, its last seconds fading out, its peak, its weight (glue.ts). */
export const THINS = 2.1;
export const LASTS = { secs: 3.8, fades: 0.5, peak: 0.7, glue: 0.35 };
