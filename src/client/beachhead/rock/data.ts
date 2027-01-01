// The landing's cliff rock in numbers (the user, 2027-01-01: "avoid angular, square or untextured
// rocks and blocks"): a bedded, jointed sea cliff. Metres.

/**
 * The beds of the rock, one over the other through the cliffs and their climbs alike: each `least`
 * to `least + more` m thick from `from` m up, dipping `dip` m a metre along the beach, wandering
 * `wave` m over `size` m; a bed breaks into blocks `block` m long (a range), some proud and some
 * worn back, over `soft` m; its `seam` (a share of its thickness) is worn in by `worn` of the relief at most: open
 * here and closed there, one bed in `tight` hardly at all.
 */
export const BEDS = {
  from: 1,
  least: 0.55,
  more: 2.3,
  dip: 0.075,
  wave: 0.42,
  size: 2.6,
  block: [1.1, 3.6],
  soft: 0.22,
  seam: 0.16,
  worn: 0.5,
  tight: 0.45,
};

/** The cracks down the walls: one tried every `each` m along them, `empty` left out, `half` m wide either side, `deep` of the relief. */
export const CRACKS = { each: 3.1, empty: 0.3, half: 0.13, deep: 0.6 };

/** A broken edge: how far it is worn back from the face at most, and down, and the metres between two bites. */
export const EDGE = { back: 0.34, down: 0.15, bite: 0.55 };

/**
 * The climbs' columns: metres their sides stand out of their box and in from it at most, the cut of
 * their corners (a range), the points round one side between two corners, how far down their edge is broken, how deep a cleft
 * runs down them, and how far each side steps in at most, at a height of its own;
 * `rough` how lumpy, `broken` how much lower one corner is.
 */
export const COLUMN = {
  out: 0.1,
  in: 0.16,
  cut: [0.16, 0.5],
  side: 4,
  chip: 0.2,
  cleft: 0.22,
  step: 0.19,
  rough: 0.14,
  broken: 0.15,
};

/**
 * Its light: `face` a wall's (the shader darkens what is steep), `top` what is walked on, paler, and `worn` a climb's
 * column's, `stone` a boulder's; a seam's share, a bed's tones apart, and metres a repeat of its texture.
 */
export const LIGHT = {
  face: 1.34,
  top: 0.66,
  worn: 1.3,
  stone: 1.1,
  seam: 0.42,
  tones: 0.3,
  tile: 3.1,
};

/** The stones broken off the climbs, at their columns' feet: tried every `each` m round them, `empty` left out, `r` m across. */
export const CHIPS = { each: 0.55, empty: 0.45, r: [0.1, 0.27] };
