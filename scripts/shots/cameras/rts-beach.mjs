// The tactics demo's buildings on a generated Landfall (src/shared/tactics/buildings/site/relief.ts, lot 5,
// 2026-12-20, `--seed <n>`): A on red's half (high z), B on the centre line (z 125), C on blue's,
// each on a concrete plinth on dry sand, stepped down to the sand on its low sides; the sea at
// x 0, the waterline at x 30, the first palms at x 90, z 0..250. Never moved to flatter a result;
// add a camera under a new name instead. A ref from before lot 5 draws the bare variant.
const free = (eye, at, fov = 50) => ({ eye, at, fov });
/** An eye `h` metres over `at`, pitched `deg` down, from the sea's side (-x). */
const over = (at, h, deg = 50) =>
  free([at[0] - h / Math.tan((deg * Math.PI) / 180), at[1] + h, at[2]], at);

export default {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: { map: 'landfall', seed: 1, rts: true, owners: [0, -1, 1] },
  cams: {
    // Straight down from 230 m over the field's middle: the sand between the camps, the lanes'
    // debris, the inlets and the forest's edge; the three buildings in one frame.
    'beach-top': free([70, 230, 126], [70, 0, 125], 70),
    // The whole beach from 150 m over the lagoon, looking inland across the centre line.
    'beach-overview': free([-50, 150, 125], [75, 0, 125], 70),
    // From high behind red's camp, down the beach's length: A near, B on the line, C far.
    'beach-along': free([70, 110, 280], [70, 0, 125], 60),
    // At the tactics view's middle zoom (about 40 to 60 m up): red's half, the line, blue's half.
    'beach-red': free([75, 60, 215], [75, 0, 160], 60),
    'beach-line': free([20, 55, 125], [75, 0, 125], 70),
    'beach-blue': free([75, 60, 35], [75, 0, 90], 60),
    // Seed 1's three where search.ts puts them (site.beach.times.test.ts pins them), at the
    // tactics view's middle zoom (28 m) and its nearest (15 m, pitched 40°), from the sea.
    'beach-a': over([69, 3.1, 181], 28),
    'beach-b': over([72, 2.9, 125], 28),
    'beach-c': over([70, 4, 68], 28),
    'beach-a-low': over([69, 3.1, 181], 15, 40),
    'beach-b-low': over([72, 2.9, 125], 15, 40),
    'beach-c-low': over([70, 4, 68], 15, 40),
    // Seed 1's A and C since the main session's fairness on nav times (2026-12-20) moved them.
    'beach-a2': over([69, 3.1, 173], 28),
    'beach-c2': over([72, 4, 73], 28),
    'beach-a2-low': over([69, 3.1, 173], 15, 40),
    'beach-c2-low': over([72, 4, 73], 15, 40),
  },
  defaults: ['beach-top', 'beach-overview', 'beach-red', 'beach-line', 'beach-blue'],
};
