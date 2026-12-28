// The night fort's fixed cameras (docs/INFILTRATION.md, shared/fort/): x east, z south, the compound 70 m
// by 70 round the origin, the player's start to the south-west outside; y up. Never moved to flatter a
// result; add a camera under a new name instead. Eyes stand 1.6 m over the floor, 0.9 m crouched.
const free = (eye, at, fov = 75) => ({ eye, at, fov });

/**
 * A view of a way in, three times (demo/shots-weak.ts): `name`, its weak spot shut between two pulses; `nameLit`,
 * at the blink's top; `nameOpen`, broken.
 */
const way = (name, eye, at, fov) => ({
  [name]: { ...free(eye, at, fov), weak: { pulse: 0 } },
  [`${name}Lit`]: { ...free(eye, at, fov), weak: { pulse: 0.5 } },
  [`${name}Open`]: { ...free(eye, at, fov), weak: { open: true } },
});

export default {
  kind: 'map',
  page: {
    map: 'fort',
    mode: 'assassination',
    // Guards on their rounds and the officer's men: x, y, z, team, yaw in degrees.
    squad: [
      [5, 0, 37.4, 1, 208],
      [-6.4, 0, 24, 1, 180],
      [-2.6, 0, 16, 1, 90],
      [2.6, 0, -19.4, 1, 180],
      [18.4, 0, -2, 1, 90],
      [15, 5, 32, 1, 45],
      [-32, 5, -32, 1, 225],
      [12.6, 3.6, -28.6, 1, 180],
      [10.6, 3.6, -29.5, 1, 160],
      [-20.6, 0, 6, 1, 180],
      [28, 0, 1.6, 1, 270],
      [11.5, 0, -11.4, 1, 160],
    ],
  },
  defaults: ['start', 'yard', 'roofs', 'hq', 'shelter'],
  cams: {
    // From straight above, for the plan.
    plan: { eye: [0, 118, 8.01], at: [0, 0, 8], fov: 55 },
    over: free([-46, 34, 58], [0, 0, -4], 62),
    // What the player first sees; then on his way to each entry.
    start: free([-43, 1.6, 44.5], [-30, 3, 22]),
    startOut: free([-36, 1.6, 38.5], [-4, 3, 34]),
    gate: free([-10, 1.6, 40.5], [3, 2, 33]),
    breach: free([42.5, 1.6, 8], [32, 1.8, 0]),
    ditch: free([-48.5, 1.6, -26], [-36, 0, -28]),
    tunnel: free([-37, -1, -27.2], [-18, -1, -27.2]),
    pit: free([-16.5, 0.5, -27.2], [-2, 1.4, -23]),
    roofs: free([-46.5, 1.6, 15], [-34, 3.4, 9]),
    roofTop: free([-31, 5.6, 11], [-20, 3.4, -10]),
    // The yard, from the ground: a guard stands 25 m off in the first.
    yard: free([-8, 1.6, 31], [2, 1.4, 4]),
    yardWest: free([-19, 0.9, 22], [-18, 1.4, -6]),
    yardEast: free([31, 1.6, 12], [16, 2, -12]),
    emblem: free([-2, 1.6, 2.4], [-4, 2.4, -6]),
    // The officer's building, its hall and his office; the shelter; the radio room; the barracks; the mess.
    hq: free([10, 1.6, -2.5], [20, 3.2, -15]),
    hall: free([12, 1.6, -21], [24, 1.2, -15]),
    office: free([18.8, 5.2, -23], [11, 4.4, -29]),
    shelter: free([-9.5, 1.6, -17.5], [-3.5, 1.5, -28]),
    shelterIn: free([-4.1, 1.6, -26.4], [-4, 1, -33]),
    radio: free([-24.2, 1.6, -13], [-32, 1.2, -17]),
    barracks: free([-24.5, 1.6, 18.5], [-31, 1.2, 4]),
    mess: free([-5, 1.6, 5], [-13, 1.1, 12]),
    // A guard 25 m off across the yard, clear of the lamps: he must part from the ground and the walls.
    far25: free([11.5, 1.6, 14], [11.5, 1.4, -11.4], 60),
    // Behind the gate with the guard house and the south tower, the motor pool, the alley under the roofs.
    gateIn: free([-7, 1.6, 29], [9, 2.4, 31]),
    motor: free([18, 1.6, 17], [29, 1.6, 25]),
    alley: free([-19, 1.6, -2.4], [-32, 2, -2.4]),
    // Sewer's yard and its tanks, the north tower over it.
    north: free([-13.6, 0.9, -28], [-30, 2.6, -28]),
    // From the south tower's floor, a guard's view.
    tower: free([15, 6.6, 31.2], [-4, 0, -4]),
    // The watchtowers: the gate's from the yard, a whole one over the breach, the corner's, and what the sentry
    // over the breach sees from his platform.
    towerYard: free([7, 1.6, 19.5], [15, 4.6, 31.5]),
    towerBreach: free([19, 1.6, 12.8], [31.5, 4.2, 13.4]),
    towerCorner: free([-15.4, 1.6, -26], [-31, 4.4, -31.5]),
    towerTop: free([32.7, 6.6, 15.3], [22, 1, 0]),
    // The curtain wall and its drums from outside; the lorries and the dome over the officer's building.
    wallOut: free([-46, 1.6, 31], [-30, 3.4, 36]),
    dome: free([-3, 5.6, -13], [19, 7.6, -22]),
    // The searchlights, `t` seconds along their ways (demo/shots-lamps.ts): the gate's from behind the
    // sandbags; from inside its pool, at it; its pool cut by the blast wall, the corner's by the bridge; all three
    // from over the wall; the breach's lamp lit, then shot out; the gate's whole way from beside the crates.
    lampYard: { ...free([-0.6, 1.5, 14.6], [3, 2, 26]), lamps: { t: 3.6 } },
    lampSweep: { ...free([3.4, 1.4, 5.6], [1.6, 2.2, 22]), lamps: { t: 0 } },
    lampIn: { ...free([-3.8, 1.6, 21.9], [15, 4.6, 30.2]), lamps: { t: 3.6 } },
    lampCut: { ...free([-12.5, 1.7, 27.5], [-3, 0.8, 24]), lamps: { t: 1.7 } },
    lampCutN: { ...free([-15.5, 1.7, -16.5], [-10, 0.2, -21.8]), lamps: { t: 3.5 } },
    lampOver: { ...free([-14, 26, 44], [0, 0, 2], 70), lamps: { t: 5 } },
    lampOut: { ...free([19, 1.6, 12.8], [31.5, 4.2, 13.4]), lamps: { t: 3, out: [1] } },
    lampLit: { ...free([19, 1.6, 12.8], [31.5, 4.2, 13.4]), lamps: { t: 3 } },
    // The yard's lorry, its cab to the north: three-quarter front, side, rear, a door, and from 12 m.
    lorryFront: free([-6.8, 1.6, 14.8], [-10.6, 1.2, 20.8]),
    lorrySide: free([-4.6, 1.6, 21.6], [-10.7, 1.2, 21.6]),
    lorryRear: free([-7.6, 1.7, 29], [-10.7, 1.2, 23.4]),
    lorryDoor: free([-7.2, 1.5, 19.4], [-9.4, 1.2, 20]),
    lorryFar: free([0.4, 1.6, 15.8], [-10.7, 1.1, 21.6]),
    // The ways in (the user, 2026-12-28: harder, more discreet, closed by what one breaks). The cracked wall: from
    // the strip 21 m off, from between the rocks, from the yard. The window: the climb from the strip, from under it,
    // from the cornice, from the loft; the loft from the roofs. The grate: crouched in the tunnel, and from the pit.
    ...way('wallFar', [42.6, 1.6, 19.5], [35, 1.4, 0]),
    ...way('wallNear', [39.6, 1.6, 0.7], [35, 1.15, 0.2]),
    ...way('wallYard', [26.4, 1.6, 4.4], [34, 1.2, 0]),
    ...way('climb', [-46, 1.6, 19], [-35, 4, 12.4]),
    ...way('climbUnder', [-41, 1.6, 14.6], [-35, 5.2, 11]),
    ...way('cornice', [-35.45, 6.6, 13.2], [-35.05, 6, 10], 80),
    ...way('loft', [-31, 5.6, 8.9], [-34.8, 5.6, 10.6]),
    ...way('loftRoof', [-23.6, 5.6, 14], [-32.4, 5.4, 10]),
    ...way('grate', [-26, -1, -27.3], [-20.5, -1.2, -27.2]),
    ...way('gratePit', [-14.8, -0.7, -27], [-20.5, -1.2, -27.2]),
    // Struck: the wall after two blows, the grate after one; the debris a fifth of a second after the break.
    wallStruck: { ...free([38, 1.6, 0.9], [35, 1.1, 0.2]), weak: { blows: [2, 0, 1], pulse: 0 } },
    grateStruck: {
      ...free([-23, -1, -27.3], [-20.5, -1.2, -27.2]),
      weak: { blows: [2, 0, 1], pulse: 0 },
    },
    // The strip each is come to by: from the start's side to the east wall, along the west one.
    stripEast: free([44, 1.6, 27], [36, 1.4, 0]),
    stripWest: free([-41.5, 1.6, 31], [-36, 3, 6]),
  },
};
