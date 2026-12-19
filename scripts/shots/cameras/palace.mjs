// The Dictator's palace's fixed cameras (the boss mode's arena, shared/palace/: the hall along z,
// red's terrace at the south door z 27..35 at y 1.2, the bunker at the north end z -30..-22 against
// the throne's tower, the throne on it at (0, 10, -32); y up). Never moved to flatter a result; add
// a camera under a new name instead. Eyes stand 1.7 m over the floor.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

export default {
  kind: 'map',
  page: { map: 'palace', mode: 'boss' },
  defaults: ['overview', 'spawn', 'bunker'],
  cams: {
    // The whole hall from high over red's gate, looking north to the bunker and the throne.
    overview: free([0, 34, 52], [0, 2, -18], 70),
    // From red's spawn on the terrace (2, 1.2, 29.5), looking at the throne over the floor.
    spawn: free([2, 2.9, 29.5], [0, 10.5, -32], 75),
    // On the floor before the bunker, at the barricade's east end, looking at its slit and roof.
    bunker: free([6, 1.7, -12.5], [0, 2, -27], 80),
    // On the east rostrum's top (y 2.6), looking across the bunker's roof and its hatch to the
    // tower's banners: the parkour line from the gallery to the roof.
    roof: free([14, 4.3, -25], [0, 2.5, -27], 75),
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
};
