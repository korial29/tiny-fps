// The numbers of the sun's beams through the bases' portholes (sunbeams.ts).
export const SUNBEAM = {
  /** The least the way out of a pane faces the sun (the cosine): any less is a sliver along the wall. */
  facing: 0.15,
  /** How far the sun is looked for past a pane, metres: over the crater's wall. */
  far: 400,
  /** The shortest beam worth drawing, metres. */
  least: 1,
  /** How far a dome's own ghosts reach, as a share of its drum's radius: boxes round a circle stick out of it. */
  dome: 1.2,
  /** Where on a pane the sun is looked for, in its radius, across and up: half of them at least, or it is in the shade. */
  rim: [
    [0, 0],
    [0.8, 0],
    [-0.8, 0],
    [0, 0.8],
    [0, -0.8],
  ],
} as const;
