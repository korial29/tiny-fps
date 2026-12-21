// The tactics demo's buildings on Seraphfall (src/shared/tactics/buildings/site/seraph.ts, the Seraphfall lot,
// 2026-12-20): A on Hell's crust under red's wing (high z), B on the back over the river of lava on
// the centre line z = 100, C on blue's crust; on the hand-made map (`rts-seraph-site`) and a
// generated nave (`rts-seraph-site-gen`, seed 4); the map x 0 to 80, z 0 to 200. The tactics camera
// stands 15 to 70 m over the fights' level (the perches, y 16), so 45 to 100 m over the crust
// (y -14). Never moved to flatter a result; add a camera under a new name instead. A ref from
// before the lot draws the bare map: the before.
const free = (eye, at, fov = 50) => ({ eye, at, fov });
/** An eye `h` metres over `at`, pitched `deg` down, from red's side (+z). */
const over = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] + h / Math.tan((deg * Math.PI) / 180)], at);
/** The same from blue's side (-z), as blue's tactics camera turned round sees its own half. */
const under = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] - h / Math.tan((deg * Math.PI) / 180)], at);
const CUT = 4.5;
/** The tactics view's nearest and middle zooms over `at` on the crust (30 m under the perches), cut open as it draws them. */
const zooms = (name, at) => ({
  [`${name}-near`]: { ...over(at, 45, 40), cut: CUT },
  [`${name}-mid`]: { ...over(at, 60, 50), cut: CUT },
});

const cams = {
  // The whole map from high over its +x flank, looking across it: both wings, Hell, the back.
  'seraph-overview': free([170, 110, 100], [40, -10, 100], 60),
  // From high behind red's perch, down the map's length.
  'seraph-along': free([40, 120, 260], [40, -10, 100], 60),
};

/** Fighters [x, y over its floor, z, team, yaw in degrees], two at each point. */
const [RED, BLUE] = [0, 1];
const squadAt = (pts, team) =>
  pts.flatMap(([x, y, z]) => [
    [x + 1.5, y + 1, z + 3.5, team, 180],
    [x - 1.5, y + 1, z + 4, team, 170],
  ]);

// The hand-made map's three where search.ts puts them (site.seraph.test.ts pins them).
const A = [11, -14, 133];
const B = [40, 22.1, 100];
const C = [11, -13.1, 67];
export const rtsSeraphSite = {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: {
    map: 'seraphfall',
    rts: true,
    owners: [0, -1, 1],
    squad: [...squadAt([A], RED), ...squadAt([C], BLUE)],
    // As dropship/land.ts sets them down (land.seraph.test.ts): red's on its zone on the perch,
    // blue's by C's deck.
    ships: [
      { at: [49.24, 16, 181.83], team: 0, yaw: -1.9635, t: 0 },
      { at: [14, -13.1, 74], team: 1, yaw: -Math.PI, t: 0 },
    ],
  },
  cams: {
    ...cams,
    'seraph-a': over(A, 60, 50),
    'seraph-b': over(B, 30, 50),
    'seraph-c': over(C, 60, 50),
    ...zooms('seraph-a', A),
    ...zooms('seraph-c', C),
    'seraph-lz': over([45, 16, 180], 30, 50),
    // C and blue's ship by its deck from blue's side, the wing over them see-through.
    'seraph-c-blue': under(C, 60, 50),
    'seraph-pad-drop': { ...under([14, -13.1, 72], 45, 40), cut: CUT },
    // Close by C's deck from blue's side: the ship and the squad by the pad.
    'seraph-c-close': under([13, -13.1, 71], 14, 40),
  },
  defaults: [
    'seraph-overview',
    'seraph-a',
    'seraph-b',
    'seraph-c-blue',
    'seraph-a-near',
    'seraph-lz',
    'seraph-pad-drop',
  ],
};

/** Seed 4's (a nave): A at (68, -14, 145.5) off the ribs drawn by the west edge, B on the nave's floor at (45, 12, 100), C A's mirror. */
const GA = [68, -14, 145.5];
const GB = [45, 12, 100];
const GC = [68, -13.1, 52.5];
export const rtsSeraphSiteGen = {
  kind: 'map',
  page: {
    map: 'seraphfall',
    seed: 4,
    rts: true,
    owners: [0, -1, 1],
    squad: [...squadAt([GA], RED), ...squadAt([GC], BLUE)],
  },
  cams: {
    ...cams,
    'seraph-a': over(GA, 60, 50),
    'seraph-b': over(GB, 30, 50),
    'seraph-c': over(GC, 60, 50),
    'seraph-c-blue': under(GC, 60, 50),
    ...zooms('seraph-a', GA),
  },
  defaults: ['seraph-overview', 'seraph-a', 'seraph-b', 'seraph-c-blue', 'seraph-a-near'],
};

/** Seed 1's (B bare, Site.bare): A at (17.5, -14, 154.5), B's bare point on the sternum at (40, 12, 100), C A's mirror. */
const PA = [17.5, -14, 154.5];
const PB = [40, 12, 100];
const PC = [17.5, -13.1, 45.5];
export const rtsSeraphSiteBare = {
  kind: 'map',
  page: {
    map: 'seraphfall',
    seed: 1,
    rts: true,
    owners: [0, -1, 1],
    squad: [...squadAt([PA], RED), ...squadAt([PC], BLUE)],
  },
  cams: {
    ...cams,
    'seraph-a': over(PA, 60, 50),
    'seraph-b': over(PB, 30, 50),
    'seraph-c-blue': under(PC, 60, 50),
  },
  defaults: ['seraph-overview', 'seraph-a', 'seraph-b', 'seraph-c-blue'],
};
