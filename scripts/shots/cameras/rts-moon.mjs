// The tactics demo's buildings on Tranquility (demo/rts/buildings/site/relief.ts, lot 4,
// 2026-12-20): A on red's half (high z), B on a deck across the rille (z 131 to 149), C on blue's,
// each on its slab, on the hand-made crater (`rts-moon`) and a generated one (`rts-moon-gen`,
// `--seed <n>`); the arena x 0 to 160, z 0 to 280. Never moved to flatter a result; add a camera
// under a new name instead. A ref from before lot 4 draws the bare crater (and Highline's
// buildings where they stand on Highline, high over it): the before.
const free = (eye, at, fov = 50) => ({ eye, at, fov });
/** An eye `h` metres over `at`, pitched `deg` down, from red's side (+z). */
const over = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] + h / Math.tan((deg * Math.PI) / 180)], at);

const cams = {
  // The whole arena from 170 m over its west edge, looking east across the rille: the three
  // buildings and both domes in one frame.
  'moon-overview': free([-70, 170, 140], [80, 0, 140], 70),
  // From high behind red's dome, down the crater's length: A near, B on the rille, C far.
  'moon-along': free([80, 110, 300], [80, 0, 140], 60),
  // At the tactics view's middle zoom (about 40 to 60 m up): red's half, the rille, blue's half.
  'moon-red': free([80, 60, 235], [80, 0, 175], 60),
  'moon-line': free([80, 70, 185], [80, 0, 140], 75),
  'moon-blue': free([80, 60, 45], [80, 0, 105], 60),
};

export const rtsMoon = {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: { map: 'tranquility', rts: true, owners: [0, -1, 1] },
  cams: {
    ...cams,
    // The hand-made crater's three where search.ts puts them (site.moon.test.ts pins them), at
    // the tactics view's middle zoom (28 m) and its nearest (15 m, pitched 40°).
    'moon-a': over([57, 0.2, 184], 28),
    'moon-b': over([14, 0, 140], 28),
    'moon-c': over([51, 0.3, 97], 28),
    'moon-a-low': over([57, 0.2, 184], 15, 40),
    'moon-b-low': over([14, 0, 140], 15, 40),
    'moon-c-low': over([51, 0.3, 97], 15, 40),
  },
  defaults: ['moon-overview', 'moon-a', 'moon-b', 'moon-c'],
};

export const rtsMoonGen = {
  kind: 'map',
  page: { map: 'tranquility', seed: 1, rts: true, owners: [0, -1, 1] },
  cams,
  defaults: ['moon-overview', 'moon-along', 'moon-red', 'moon-line', 'moon-blue'],
};
