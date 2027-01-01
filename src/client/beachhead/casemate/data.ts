// The landing's casemates in numbers (the user, 2027-01-01: "improve the rendering of the bunkers"):
// weathered concrete cast in timber formwork, a stepped embrasure, steel round its openings. Metres;
// colours are linear RGB.

/** The concrete's light outside, in the dark inside and on what looks up, trowelled, its damp foot, metres a repeat of its texture, and the share of its panels stained with rust. */
export const CAST = { out: 0.84, in: 1.5, top: 0.44, foot: 0.62, panel: 2.56, stained: 0.45 };
/** Its broken edges: how deep a chip is, and metres between two. */
export const CHIP = { deep: 0.06, each: 0.5 };
/**
 * The embrasure's steps over the slit and at its cheeks, from the brow down and in: how far each stands out
 * of the front, the height it starts at over the slit's top, and how far from the slit's end.
 */
export const STEPS = [
  { out: 0.3, up: 0.45, side: 0.42 },
  { out: 0.15, up: 0.2, side: 0.2 },
];
/** The footing before the slit: its middle in from the front's outer face, its half width, its top over the floor. */
export const FOOTING = { in: 0.25, half: 0.55, top: 0.04 };
/** The steel angle round the slit and the door: how wide and how proud of the concrete, metres between its bolts and their size. */
export const ANGLE = { wide: 0.11, proud: 0.03, bolt: 0.55, head: 0.022 };
/** Points round a section of the concrete and of a steel bar. */
export const ROUND = { cast: 12, bar: 8 };
export const PAINTED = [0.15, 0.17, 0.14];
export const RUSTED = [0.27, 0.13, 0.06];
/** Inside: the beams under the ceiling (their x from the bunker's middle, half width, depth), the cable's height, the lamp over the door and its glow. */
export const INSIDE = {
  beams: [-1.6, 0.6, 2.8],
  beam: [0.07, 0.11],
  cable: 2.06,
  lamp: [1.25, 0.72, 0.32],
};
/** The sand blown over the roof: its lumps, metres across and high, and how far it runs out over the berm. */
export const COVER = { lump: 1.6, high: 0.16, out: 0.7 };
/** The marram at the walls' foot and on the roof: tufts tried a bunker. */
export const TUFTS = 46;
