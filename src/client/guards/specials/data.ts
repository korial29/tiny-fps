// How the special attacks of the guards' chief are drawn (draw.ts): plain for now, in the red of his blade (guards/data/laser.ts).
// Linear colours, metres. Where they hurt is the rule's own (shared/caves/chief/data.ts).
export const SPECIALS = {
  dark: [0.12, 0.004, 0.006],
  edge: [1.8, 0.04, 0.045],
  hot: [4.2, 1.1, 0.8],
  /** Over the ground. */
  lift: 0.03,
  /** Ticks its last light goes in. */
  gone: 12,
  ring: { sides: 72, jag: 0.35 },
  /** The crescent: how far its horns are behind its middle, how deep it is there, its pieces; its height, a share of the rule's. */
  blade: { back: 0.75, deep: 0.42, n: 16, at: 0.62 },
} as const;
