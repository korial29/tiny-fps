// How the special attacks of the guards' chief are drawn (pass.ts; the user, 2026-12-30: "good for the chief and his attacks"),
// in the see-through blood red of his blade (guards/data/laser.ts). Linear colours, metres, seconds unless told; where they hurt is
// the rule's own (shared/caves/chief/data.ts), read from there.
export const SPECIALS = {
  deep: [0.75, 0.004, 0.012],
  red: [1.8, 0.03, 0.04],
  hot: [4.2, 1.9, 1.5],
  /** Sent back by a katana: gold, or he would step aside from what is now his. */
  gold: { deep: [1, 0.42, 0.02], red: [2.3, 1.25, 0.12], hot: [4.2, 3.9, 2.6] },
  /** Of the classic render, as LASER.classic. */
  classic: 0.55,
  /** Over the ground. */
  lift: 0.025,
  /** Ticks its last light goes in. */
  gone: 10,
  /** The ring: pieces round it and across; where its crest is, a share of its thickness from behind; how much its crest is worn down here and there; its light on the ground, metres behind and ahead. */
  ring: { sides: 128, rows: 10, crest: 0.7, worn: 0.14, back: 1.5, ahead: 0.9 },
  /** The crescent: pieces along and round it, how far its horns are behind its middle, how deep it is there; how long its trail is. */
  blade: { n: 48, rows: 8, back: 0.85, deep: 0.42, trail: 3.2 },
  /** The crack a slam leaves: how far it runs, its arms. */
  crack: { r: 2.7, arms: 9 },
  /** The whirl: the ticks its light goes out in as he stops, how high its rim is at the blade; over his feet no lower nor higher than this, wherever his blade is; how far up and down it leans, its low side going round. */
  whirl: { gone: 9, tall: 0.3, from: 0.6, to: 0.95, tilt: 0.2 },
  /** What flies: how many sparks, how many stones. */
  bits: { sparks: 72, stones: 18 },
  /** A crescent that bursts: seconds. */
  burst: 0.55,
  /** The blade of his halberd: how charged in the whirl, 1 as before a slam; ticks its charge goes in once it is let go; its light while he is out of breath, least and most, and the ticks it takes to be back. */
  charge: { whirl: 0.55, gone: 16, dim: [0.06, 0.42], back: 14 },
} as const;
