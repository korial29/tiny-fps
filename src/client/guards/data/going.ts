// The teleport of the guards' chief as he gets away (docs/CAVES.md "He gets away"; the user, 2026-12-31: clean, science fiction, the smooth
// implosion of its sound): how it is drawn (guards/going/). Metres; seconds counted from the moment he is gone.
export const GOING = {
  /** The field gathers from then on: CHARGE to VANISH (escape.data.ts), the second its sound takes too. */
  gathers: 1,
  /** He falls in on himself over so long before he is gone, toward a point so high over his feet: he is on his knee. */
  folds: 0.13,
  heart: 0.84,
  /** Over the ground: what lies on it. */
  lift: 0.03,
  /** Drawn no longer than this after he is gone: the scene has 1.45 s left. */
  over: 1.3,
  /** Where what is drawn in comes from, how far round him, and how near him it goes out. */
  from: 1.5,
  to: 0.24,
  /** How many times over a line is drawn in by then: so many a second at first, and how much more at the end. */
  pace: [1.1, 2.4],
  /** What is white hot of it: a cold white with red in it, or it were orange over the grass. */
  white: [4, 2.2, 2.5],
  /** The threads that run in to him through the grass: how many round him, half as wide as this. */
  threads: { n: 20, half: 0.008 },
  /** The arcs: how long a stretch of its way each shows, half as wide as this, how far round him it winds (radians). */
  arcs: { long: 0.5, half: 0.016, winds: 2.6 },
  /** The ring round him on the grass: its radius as the field gathers, and once it has. */
  ring: [1.55, 0.62],
  /**
   * The light at his heart, all of the teleport turns on it (the user, 2026-12-31: "it needs a light effect"), metres: its white core as the
   * field gathers, first and last; at the burst; how wide its halo and its shafts are, then and at the burst. The burst shuts to a point in `lasts` seconds.
   */
  core: { from: 0.03, to: 0.07, burst: 0.46, wide: 1.7, bursts: 2.9, lasts: 0.16 },
  /** The daylight he drinks meanwhile, how much of it at the most; the burst gives it back. The place is in full sun: no light read there without. */
  drinks: 0.48,
  /** How much his light beats: as often as half of what is drawn in, never over three times a second. */
  beats: 0.14,
  /** The ring that goes out over the grass: how far, how fast it slows down, how fast it dies. */
  wave: { r: 2.3, slows: 6, dies: 4.5 },
  /** What it leaves in the grass: a scorched ring, its radius and half its width, how dark, from when till when it goes. */
  scorch: { r: 0.62, half: 0.11, dark: 0.5, goes: [0.45, 1.25] },
  /** The sparks it leaves: how many. */
  sparks: 26,
  /**
   * What it throws on him, the grass and the rocks: red, on his front as the field gathers (so far before him, so high), then from the point he
   * fell into; how far it reaches and how strong it is, gathered and at the burst; how fast the burst dies, the glow it leaves, and how fast that does.
   */
  light: {
    ...{ ahead: 0.95, up: 0.75, reach: [6, 16] },
    ...{ rgb: [1, 0.1, 0.12], white: [1, 0.36, 0.48] },
    ...{ full: 5, burst: 24, dies: 16, left: 2.2, fades: 3.2 },
  },
} as const;
