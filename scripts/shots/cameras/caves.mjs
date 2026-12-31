// The caves' fixed cameras (docs/CAVES.md, shared/caves/): x east, z south, the pit at y 0 in the south-west, the
// daylight at y 35 over it. One a part at a standing eye, 1.6 m over the floor, on his way up; four along the
// TUNNELS, the sample of the rock (tun-*); the chasm of the `latched` scene; and one from above. Never moved to
// flatter a result; add a camera under a new name instead.
const free = (eye, at, fov = 75) => ({ eye, at, fov });
/** Under the gorge's bridge of rock, his look a little up: the clearing and its ship moved east by 48 m and south by 2 on 2026-12-29, and
 * their cameras with them. */
const LANDING = free([66.4, 36.6, 53.6], [95, 45, 51]);
/** Three foes and the marine beyond the chasm, to judge what stands out: x, y, z, team, yaw in degrees, role. */
const SQUAD = [
  [-16.4, 4.25, 23.4, 0, -90],
  [22.6, 1.75, 43, 1, 60, 3],
  [-22, 0, -17, 1, -90, 3],
  [16.6, 9, -44.6, 1, 90, 3],
  [-7, 17, 0, 1, -90, 3],
];

export default {
  kind: 'map',
  page: { map: 'caves', mode: 'survival', squad: SQUAD },
  defaults: [
    'pit',
    'tun-in',
    'tun-bend',
    'tun-pinch',
    'tun-out',
    'chasm',
    'river',
    'crystals',
    'nest',
    'ascent',
    'day',
  ],
  cams: {
    // What he sees as he wakes: the way out east, the dead marine in it.
    pit: free([-20.8, 1.6, 46.7], [-8.5, 0.8, 45]),
    // The TUNNELS: in from the pit, a bend, the narrowest place, the way out over the chasm.
    'tun-in': free([-5.6, 1.6, 45.6], [3.6, 1.6, 51.2]),
    'tun-bend': free([15.6, 2.85, 46.4], [24.4, 2.6, 42.4]),
    'tun-pinch': free([15.4, 4.6, 15.6], [14.2, 4.6, 8.4]),
    'tun-out': free([19.4, 4.1, 31], [9, 4.2, 27.4]),
    // From the lookout: the marine's ledge, whole.
    chasm: free([8.4, 4.6, 25], [-16.4, 4.6, 23.4], 62),
    // From the south bank: the stones, the far bank.
    river: free([-17, 6.6, -9.6], [-17.4, 5.4, -34]),
    // Past the second weapon: the pillar, the gallery on the right.
    crystals: free([4.6, 10.6, -46.2], [20, 12.4, -41], 85),
    // The wall of eggs across the nest's way out (the user, 2026-12-29): from the nest's entrance, before it at the top of
    // its beat, some hurt, one gone, and down.
    ...Object.fromEntries(
      [
        ['wall-far', 0.02, {}, [9.2, 18.6, 3.4], 80],
        ['wall', 0.02, {}],
        ['wall-rest', 0.95, {}],
        ['wall-hurt', 0.02, { blows: [6, 2, 5, 7, 3, 0], open: [3] }],
        ['wall-gone', 0.02, { open: true }],
      ].map(([name, pulse, weak, eye = [-11.4, 18.6, 3.2], fov = 75]) => [
        name,
        { ...free(eye, [-16.4, 18.1, 3.8], fov), weak: { ...weak, pulse } },
      ]),
    ),
    // The way on where no mark nor word says it (the user, 2026-12-29: "the level design must be enough"): each place as he
    // comes to it, his look the way he walks; the next step is to be the first thing seen.
    'way-shaft': free([-3, 21.9, 34.4], [8, 25, 38], 85),
    'way-ledge': free([12.6, 25.9, 38.8], [18, 28, 30], 85),
    'way-ledge2': free([17.9, 29.6, 26.8], [8, 31.6, 21.6], 85),
    'way-crystals': free([4.6, 10.6, -46.2], [20, 11.4, -48], 85),
    'way-crystals2': free([14, 10.6, -50], [24, 12, -47], 85),
    'way-river': free([-17, 6.6, -9.6], [-18, 6.4, -34], 85),
    'way-river2': free([-18, 7.1, -33], [-21, 6.8, -40], 85),
    'way-lookout': free([11.3, 4.6, 27.6], [10.6, 4.4, 18], 85),
    'way-bend': free([15.6, 2.85, 46.4], [24.4, 2.6, 42.4], 75),
    'way-third': free([-24.6, 5.85, 19.4], [-28, 6, 9.6], 75),
    'way-last': free([-9, 35.9, 27], [-10.5, 35.9, 38], 85),
    // The drowned tunnel (the user, 2026-12-29: "a very beautiful passage"): the pool from the lawn and from its shore, under its
    // water, down the tunnel, the chamber from both its ends, on, up the well, its surface, and back at it from the cavern.
    'dive-in': free([-15, 9.2, -56.6], [-5, 8.2, -56]),
    'dive-shore': free([-8.7, 10.3, -56], [-2.6, 4, -56.4], 85),
    'dive-down': free([-6, 6.6, -55.4], [-1.4, 2.6, -56.5], 85),
    // The pool's surface from its deep end, at a glance.
    'dive-under': free([-3, 4, -57.4], [-6.4, 8.4, -55.6], 95),
    'dive-tunnel': free([3, 2.2, -57.3], [10, 0.6, -56.6], 85),
    'dive-chamber': free([19.8, -1, -49], [28, -2.2, -43.6], 100),
    'dive-back': free([29, -0.4, -40], [22.6, -2.6, -47.6], 100),
    'dive-on': free([17.4, 1.4, -30.9], [10.4, 2.8, -35], 85),
    'dive-up': free([1.8, 4.4, -45.2], [0, 9, -46.8], 95),
    'dive-out': free([-0.8, 9.1, -46.6], [8, 10.6, -45.4], 85),
    'dive-from': free([9.4, 10.6, -45.2], [0, 8.2, -46.6], 85),
    nest: free([7, 18.6, 3.2], [-10, 18, 1], 85),
    // The great shaft from its floor, up its ledge to the sky.
    ascent: free([1.6, 21.6, 32.4], [14, 30, 28], 90),
    day: free([-6.4, 36.6, 46.6], [10, 36.6, 53]),
    // On the way between: the round of the chasm, the marine's ledge, to the stream, to the crystals, the ledge half way.
    round: free([10, 5.1, 5.6], [-1, 5.6, 4.4]),
    third: free([-24.6, 5.85, 19.4], [-28, 6, 9.6]),
    fourth: free([-25.4, 7.6, -46.6], [-23, 7.8, -55]),
    gallery: free([28, 13.9, -43], [14, 11, -40]),
    fifth: free([20.8, 16.1, -26.6], [18, 17, -18]),
    sixth: free([-26.6, 18.85, 11.4], [-26.6, 19.4, 22]),
    ledge: free([16.4, 26.6, 37], [2, 27, 24], 85),
    // The dead on the finds (caves/dead/): the first weapon, one past the first bend, the second weapon, the nest's camp.
    'find-first': free([-12.6, 1.6, 44], [-8.5, 0.3, 45.2]),
    'find-ammo': free([10.4, 2.6, 53], [12.4, 1.3, 50.6]),
    // Since 2026-12-29 the well is where this body lay: it lies by `find-well` now.
    'find-second': free([-1.4, 10.2, -49], [1.6, 9, -47.4]),
    'find-well': free([3.6, 10.4, -46.2], [6.4, 9.2, -44]),
    'find-under': free([4, 5.35, -1.4], [6.4, 4, -0.8]),
    'find-far': free([-16.6, 1.6, 41.6], [-8.5, 0.8, 45]),
    camp: free([-6, 18.6, 6], [-3.4, 17.3, 9.4]),
    // The crystals from the way in, wide, the ceiling with them; and from the gallery's end back over all of it.
    'crystals-in': free([5.4, 10.6, -44], [18, 14.6, -44], 100),
    'crystals-top': free([20.6, 16.1, -31], [13, 13.4, -47], 95),
    // The last way with the day in it, then the canyon: the shuttle's place, the sky over it, and back to the cave's mouth.
    // The lawns: into the first from the stream's side, back over it from the crystals', and the last.
    lawn: free([-25.4, 8.3, -48.2], [-15, 7.4, -57], 80),
    'lawn-back': free([-6.4, 9.6, -53], [-18, 7.2, -56.4], 80),
    'lawn-last': free([-11.4, 36.4, 38.4], [-6, 35.2, 48], 80),
    // The flowstone: the lawn's great terraces close by, candles in the first passage, the stream's stones.
    'flow-tiers': free([-16.6, 8.7, -54.4], [-17, 7.8, -60], 75),
    'flow-pit': free([-19, 1.6, 47], [-26, 1.4, 50], 80),
    'flow-stones': free([-17.4, 6.6, -9.6], [-17, 3.4, -18], 70),
    // The second weapon where it lies since 2026-12-28, in the pinch past the chasm.
    'find-rifle': free([14.8, 4.8, 17.6], [14.9, 3.9, 11], 70),
    // The same four steps off, as he comes on it by its lantern (2026-12-29).
    'find-prize': free([14.6, 4.8, 15], [14.9, 4, 11.4], 70),
    // The finds as the Hunter sees them: his wrist laser, his ammo packs' cartridges (2026-12-30).
    'find-prize-hunter': { ...free([14.6, 4.8, 15], [14.9, 4, 11.4], 70), racks: 'hunter' },
    'find-ammo-hunter': { ...free([10.4, 2.6, 53], [12.4, 1.3, 50.6]), racks: 'hunter' },
    // The fall from the stone before it; the nest's eggs and webs, and the lost squad's camp.
    fall: free([-20.4, 6.9, -21.6], [-26.6, 4.6, -25.2], 70),
    eggs: free([-2.4, 18.6, -1.4], [-8.6, 18.4, -7], 75),
    webs: free([1.4, 18.6, 7.4], [-6.4, 21, 1.6], 85),
    'camp-close': free([-3.6, 18.6, 7.2], [-6.4, 17, 10.4], 75),
    'day-near': free([-11.4, 36.1, 37], [-9, 36.6, 46], 80),
    'day-pad': free([2.6, 36.6, 55], [13, 37.4, 50.4], 85),
    'day-back': free([13, 36.6, 54], [-6, 38.4, 48], 90),
    'shaft-up': free([4.4, 21.6, 36.6], [10.4, 34, 30], 85),
    'pit-light': free([-24.6, 1.6, 51], [-16, 3.6, 42.6], 90),
    // The clearing (2026-12-29): the ship from where its call reaches him, for each faction; from the canyon; half way;
    // its ramp; the bay; from its far side back to the canyon's mouth; its sides; over it.
    'evac-terran': free([63, 36.6, 53.6], [92, 37, 50.4]),
    'evac-krigare': { ...free([63, 36.6, 53.6], [92, 37, 50.4]), racks: 'hunter' },
    'evac-hyoko': { ...free([63, 36.6, 53.6], [92, 37, 50.4]), racks: 'ninja' },
    'evac-canyon': free([54.6, 36.6, 55.4], [78, 37, 52]),
    'evac-half': free([76, 36.6, 54], [93, 37.4, 50]),
    'evac-ramp': free([86, 36.6, 50.6], [94, 37, 50]),
    'evac-bay': free([92.6, 37.64, 50], [68, 36.4, 53]),
    'evac-back': free([108, 36.6, 60], [68, 38, 50], 85),
    'evac-north': free([92, 36.6, 62], [86, 38.6, 35], 85),
    'evac-south': free([88, 36.6, 40], [94, 38.6, 69], 85),
    'evac-trunk': free([80.4, 36.6, 46.6], [77, 35.3, 42.4]),
    'evac-rocks': free([99.6, 36.6, 46], [105, 35.6, 39.6]),
    'evac-over': free([62, 62, 74], [92, 36, 50], 60),
    // The gorge (2026-12-29): out of the caves' mouth into it, its crest, its hollow from above the big trunk, the water, the
    // last bend, the clearing opening past the bridge of rock; back to the caves' mouth; what is over his head; from above.
    'gorge-in': free([19, 36.6, 51.6], [34, 36.8, 48], 80),
    'gorge-crest': free([35.6, 37.4, 38], [34.6, 37.2, 26], 80),
    'gorge-trunk': free([36.6, 37.6, 22.6], [45, 36.6, 14], 80),
    'gorge-wide': free([46, 36.4, 12.4], [60, 35, 16], 80),
    'gorge-water': free([59, 35.4, 16.2], [62.4, 34.6, 30], 80),
    'gorge-climb': free([61.6, 35.4, 30.6], [55, 36, 42], 80),
    'gorge-bend': free([55.2, 36.4, 42], [57.6, 36.6, 52], 80),
    'gorge-end': free([55.6, 36.6, 51], [68, 37, 54], 80),
    'gorge-open': free([64.6, 36.6, 53.6], [84, 37.4, 51], 85),
    'gorge-back': free([33, 36.6, 49.6], [19, 38, 51.6], 80),
    'gorge-up': free([50, 36.2, 12], [58, 44, 20], 85),
    'gorge-over': free([20, 92, 78], [58, 36, 30], 60),
    'stage-north': free([80, 36.6, 53], [80, 37, 36], 80),
    'stage-south': free([80, 36.6, 53], [82, 37, 70], 80),
    // The ship's landing from its call on (2026-12-29): as he sees it running from the canyon to it, for each faction; standing
    // where the call finds him; and from close by, on the clearing's side.
    'land-run': { ...LANDING, called: { run: [86.4, 36.6, 51] } },
    'land-run-krigare': { ...LANDING, called: { run: [86.4, 36.6, 51] }, racks: 'hunter' },
    'land-run-hyoko': { ...LANDING, called: { run: [86.4, 36.6, 51] }, racks: 'ninja' },
    'land-call': { ...LANDING, called: {} },
    'land-near': { ...free([81, 36.6, 60], [95, 40, 50], 80), called: {} },
    'land-near-krigare': { ...free([81, 36.6, 60], [95, 40, 50], 80), called: {}, racks: 'hunter' },
    'land-near-hyoko': { ...free([81, 36.6, 60], [95, 40, 50], 80), called: {}, racks: 'ninja' },
    // The special attacks of the guards' chief in the clearing (2026-12-30), as he sees them come: the slam's ring 5 m off him, a crescent
    // 4 m off, one from the side.
    'evac-ring': {
      ...free([84, 36.6, 53], [94, 35.4, 52]),
      special: { rings: [{ x: 95, y: 35, z: 52, t: 24 }] },
    },
    'evac-blade': {
      ...free([84, 36.6, 53], [94, 35.4, 52]),
      special: { blades: [{ x: 95, y: 35, z: 52, yaw: 1.66, t: 8, back: false }] },
    },
    'evac-blade-side': {
      ...free([88, 36.6, 58], [88, 35.4, 52]),
      special: { blades: [{ x: 95, y: 35, z: 52, yaw: 1.57, t: 12, back: false }] },
    },
    // The whole, cut open from over the south-east.
    over: free([46, 92, 78], [0, 6, 0], 55),
  },
};

/**
 * Whether a foe stands out of the dark (2026-12-28): a xenomorph on the dark round of the chasm at 8 m, one at 15 m
 * past it, one in the stream. A target of its own, so that they are in no other picture.
 */
export const foes = {
  kind: 'map',
  page: {
    map: 'caves',
    mode: 'survival',
    // The xenomorphs' look needs a runner on the page: he stands high over the map.
    role: 'marine',
    squad: [
      [4.6, 4, 3, 1, -90, 3],
      [-3.8, 4, 7.1, 1, -90, 3],
      [-12.4, 0, -25.6, 1, 180, 3],
    ],
  },
  defaults: ['near', 'far', 'bed'],
  cams: {
    near: free([11.8, 5.1, 5.6], [3.4, 5.1, 4]),
    far: free([11.2, 5.1, 6.7], [-3.8, 5, 7.1], 60),
    bed: free([-13.6, 5.6, -11], [-12.4, 1, -25.6], 60),
  },
};

/**
 * The plain of the Dictator's guards (2026-12-30), a target of its own for its bodies: marines stand in the six places of GUARDS
 * (src/shared/caves/places.ts). `first`, his first sight of all six from the gorge; `entry`, where their scene stops him;
 * `east` and `west`, the supplies as seen from over the chief's head; `over`, the whole from above. `called`: the ship is not down yet.
 */
export const plain = {
  kind: 'map',
  page: {
    map: 'caves',
    mode: 'survival',
    squad: [
      [89, 35, 52, 1, 94, 0],
      [85.4, 35, 49, 1, 105, 0],
      [85.7, 35, 55.4, 1, 84, 0],
      [89.5, 35, 47.2, 1, 103, 0],
      [89.8, 35, 56.7, 1, 81, 0],
      [92.7, 35, 52.7, 1, 92, 0],
    ],
  },
  defaults: ['first', 'entry', 'east', 'west', 'over'],
  cams: {
    first: { ...free([56, 36.6, 52], [89, 36, 52], 60), called: {} },
    entry: { ...free([69.6, 36.6, 53], [89, 36, 52]), called: {} },
    east: { ...free([89, 37.8, 52], [103, 35, 52], 95), called: {} },
    west: { ...free([89, 37.8, 52], [77, 35, 52.5], 95), called: {} },
    over: { ...free([89, 66, 53], [88.9, 35, 52], 70), called: {} },
    // The third weapon by the dead guard (2026-12-31): from two steps, from the plain's middle, from its far edge, as he comes in.
    prize: { ...free([77, 36.6, 53], [73.6, 35.7, 50.5], 70) },
    'prize-mid': { ...free([88, 36.6, 54], [74, 36, 50.6], 75) },
    'prize-ninja': { ...free([77, 36.6, 53], [73.6, 35.7, 50.5], 70), racks: 'ninja' },
    'prize-mid-ninja': { ...free([88, 36.6, 54], [74, 36, 50.6], 75), racks: 'ninja' },
    'prize-hunter': { ...free([77, 36.6, 53], [73.6, 35.7, 50.5], 70), racks: 'hunter' },
    'prize-mid-hunter': { ...free([88, 36.6, 54], [74, 36, 50.6], 75), racks: 'hunter' },
    'prize-far': free([104, 36.6, 56], [74, 36, 50.6], 75),
    'prize-in': free([67.5, 36.6, 53.8], [76, 35.8, 51], 75),
  },
};
