// The Dictator's palace's fixed cameras (the boss mode's arena, shared/palace/: the hall along z,
// red's terrace at the south door z 27..35 at y 1.2, the great stair at the north end z -30..-22 against
// the throne's tower, the bunker's place until 2026-12-25 (`bunker` and `roof` keep their views), the throne on it at (0, 10, -32); y up). Never moved to flatter a result; add
// a camera under a new name instead. Eyes stand 1.7 m over the floor.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
/** Three ninjas cutting 3 to 4 m before the eye (scripts/perf/: a fight). */
const SABERS = [
  { role: 1, d: 3, side: 0, swing: 0, attack: 'saber' },
  { role: 1, d: 4, side: -1.8, swing: 0, attack: 'saber' },
  { role: 1, d: 4, side: 1.8, swing: 0, attack: 'saber' },
];

export default {
  kind: 'map',
  page: { map: 'palace', mode: 'boss' },
  defaults: ['overview', 'spawn', 'bunker'],
  cams: {
    // scripts/perf/'s spots (below). The duel floor before the bunker, three ninjas cutting 3 to 4 m ahead.
    perf_floor: {
      ...free([0, 1.7, 8], [0, 1.5, -12]),
      runners: SABERS,
    },
    // On the floor by the east bounding wall, the stands and their crowd over it filling the view.
    perf_stands: free([18, 1.7, 2], [30, 10, -4]),
    // From red's spawn on the terrace toward the throne, three ninjas cutting before it.
    perf_hot: {
      ...free([2, 2.9, 29.5], [0, 10.5, -32]),
      runners: SABERS,
    },
    // --hot's tour (the user, 2026-12-18: change scene often, keep it moving): each scene goes to
    // `move` and back (demo/perf-tour.ts). Red's spawn, the fight, the look sweeping to the stands.
    tour_spawn: {
      ...free([2, 2.9, 29.5], [0, 10.5, -32]),
      move: { eye: [2, 2.9, 29.5], at: [26, 9, -10] },
      runners: SABERS,
    },
    // The whole hall and both crowds from high over red's gate, the eye sliding 30 m across.
    tour_over: {
      ...free([-15, 34, 52], [0, 2, -18], 70),
      move: { eye: [15, 34, 52], at: [0, 2, -18] },
    },
    // The fight on the duel floor, the eye walking 6 m across it.
    tour_floor: {
      ...free([-3, 1.7, 8], [0, 1.5, -12]),
      move: { eye: [3, 1.7, 8], at: [0, 1.5, -12] },
      runners: SABERS,
    },
    // Under the east stands, the look sweeping along their crowd.
    tour_stands: {
      ...free([18, 1.7, 2], [30, 10, -20]),
      move: { eye: [18, 1.7, 2], at: [30, 10, 20] },
    },

    // The whole hall from high over red's gate, looking north to the bunker and the throne.
    overview: free([0, 34, 52], [0, 2, -18], 70),
    // The conquest's victory scenes (scripts/art/conquest/victory*.py, 2026-12-20): the throne on
    // its tower, the sun screen behind, from over the bunker's roof at a standing eye on the tower,
    // straight on and from its west side.
    victory: free([0, 12.2, -21], [0, 13.2, -34], 62),
    victoryq: free([-6, 12.4, -22], [1, 13, -34], 62),
    victorylow: free([0, 7, -10], [0, 11.5, -32], 50),
    victorywide: free([0, 12, -17], [0, 12.6, -34], 70),
    victoryclose: free([0, 11.9, -25], [0, 12.1, -34], 60),
    victorythrone: free([0, 11.6, -26], [0, 12, -34], 40),
    victorycheer: { ...free([0, 12, -17], [0, 12.6, -34], 70), crowd: [[0.01, 1]] },
    victorythroneq: free([2.5, 11.6, -27], [-0.3, 11.3, -33], 55),
    // From red's spawn on the terrace (2, 1.2, 29.5), looking at the throne over the floor.
    spawn: free([2, 2.9, 29.5], [0, 10.5, -32], 75),
    // On the floor before the bunker, at the barricade's east end, looking at its slit and roof.
    bunker: free([6, 1.7, -12.5], [0, 2, -27], 80),
    // On the east rostrum's top (y 2.6), looking across the bunker's roof and its hatch to the
    // tower's banners: the parkour line from the gallery to the roof.
    roof: free([14, 4.3, -25], [0, 2.5, -27], 75),
    // The great stair: from the floor 5 m before it, east of the carpet, up to the throne; from its
    // landing's west end across the steps and an obelisk to the hall; and its east flank close.
    stair: free([3.2, 1.7, -17], [-0.6, 3.6, -30], 80),
    stairtop: free([-3.5, 5.3, -29], [4, 1.6, -19], 80),
    stairside: free([11.5, 1.7, -20.5], [6.4, 1.9, -25], 75),
    // At the tower's back edge (y 10, z -44), looking north down into the volcano's caldera and
    // its lava lake, the far ranges beyond.
    caldera: free([0, 11.7, -43.5], [0, -45, -130], 80),
    // From the west gallery's edge over the floor, across the hall to the east stands along their
    // length: the crowd calm 4 s, excited (1) 3 s, then its wave round the stands (palace/crowd.ts).
    // Close on the east stands' front rows from over the gallery, 5 m off: the figures' arms.
    crowd: free([22, 10, 22], [29, 9.5, 18], 60),
    stands: {
      ...free([12, 9.5, 33], [30, 9.5, 2], 65),
      crowd: [
        [0.01, 0.15],
        [4, 1],
        [7, 0.15, true],
      ],
    },
  },
  // scripts/perf/'s spots, in a boss match only (--game boss): the bunker (the base), the duel
  // floor's fight (busy), the whole hall from high (heavy), the stands up close (close), and red's
  // spawn toward the throne with a fight (hot).
  perf: {
    base: 'bunker',
    busy: 'perf_floor',
    heavy: 'overview',
    close: 'perf_stands',
    hot: 'perf_hot',
  },
  // npm run perf -- --hot: the tour, a scene each.
  tour: { hot: 'tour_spawn', over: 'tour_over', floor: 'tour_floor', stands: 'tour_stands' },
};
