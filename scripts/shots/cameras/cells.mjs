// The Dictator's jails' fixed cameras (docs/ESCAPE.md, shared/cells/): x east, z south, the yard at y 0, the
// cell block 4.2 m under it to the south, the ramparts to the north. One a step at a standing eye, 1.6 m over the
// floor (0.9 m crouched), and one from above. Never moved to flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
/** The Dictator's guards at their rounds' points and their lamps: x, y, z, team, yaw in degrees. */
const GUARDS = [
  [-11, -4, 28.6, 1, -45],
  [4, -4, 23.5, 1, 90],
  [21, -4, 28.6, 1, 180],
  [16, 0, -6, 1, 90],
  [-4, 0, 3.8, 1, 90],
  [-17.8, 0, -1, 1, 0],
  [14, 5, -14, 1, 180],
  [-8, 5, -14, 1, 180],
];

export default {
  kind: 'map',
  page: { map: 'cells', mode: 'assassination', squad: GUARDS },
  defaults: ['cell', 'sewer', 'post', 'yard', 'armoury', 'flight', 'over'],
  cams: {
    // What he sees as each step starts: the grate, his cell behind him.
    cell: { ...free([-28.4, -0.8, 39.6], [-24.2, -1.9, 38]), weak: { pulse: 0.5 } },
    // From the drain's mouth: the first guard's back, the door he watches.
    sewer: free([-15.3, -1.5, 34.2], [-10.4, -3.2, 27]),
    // From the guardroom's door: the first weapon's lit opening, the guard at his table.
    post: free([18.7, -2.6, 23], [24, -3.1, 25.4], 85),
    // From the door of the stair's house: the lamps' pools, the low way, the armoury's red front.
    yard: { ...free([27.4, 1.6, 7.6], [2, 1.6, -2]), lamps: { t: 3 } },
    // From the armoury's door: the second weapon's opening.
    armoury: free([-20.4, 1.6, -5.6], [-26, 1.2, -6.6]),
    // Out of the armoury: the ramparts, the piers, the shuttle's light across the court.
    flight: free([-27.6, 1.6, -19.4], [6, 1.4, -37]),
    // The whole from high over the palace, looking north.
    over: { ...free([-2, 74, 34], [0, -4, -9], 62), lamps: { t: 3 } },
    // The plan from straight above.
    plan: { eye: [0, 112, -4.49], at: [0, 0, -4.5], fov: 55 },
    // Between the steps: the drain, the corridor from its door and from an open cell, the stair, the high way.
    drain: { ...free([-23, -1.5, 38.2], [-15, -1.5, 38.2]) },
    corridor: free([-5, -2.6, 23.6], [16, -3, 23.4]),
    nook: free([-2.4, -3.3, 28.4], [-0.6, -2.9, 22]),
    stair: free([26, -2.6, 24], [27.9, -1.2, 16]),
    climb: free([24, 1.6, 6], [18, 3, 12]),
    roofs: { ...free([19, 5, 9.4], [-12, 3, 6]), lamps: { t: 3 } },
    door: free([-13.4, 1.6, 3.4], [-19.5, 1.6, -6.2]),
    // The flight: the piers from the rampart, the breach, the terrace, the court's stair.
    piers: free([-24.6, 1.6, -33], [10, 0.4, -34]),
    breach: free([-18, 1.6, -47.4], [6, 1.6, -48]),
    terrace: free([9.4, 2.8, -36], [24, 2.6, -46]),
    court: free([-12, -2.4, -22], [6, -1, -19]),
  },
};
