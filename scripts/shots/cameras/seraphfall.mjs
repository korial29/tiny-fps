// Seraphfall's fixed cameras (the parkour level: the seraph's spine lies along x on the line z = 100,
// red's perch at the wing tip z 188 at y 16 with its spawns x 27..53, blue's the mirror across
// z = 100; y up, docs/SERAPH.md): never moved to flatter a result; add a camera under a new name
// instead. Eyes stand 1.7 m over the floor. Blue's cameras mirror red's across z = 100.
import { marks } from './marks.mjs';

const mirror = ([x, y, z]) => [x, y, 200 - z];
const free = (eye, at, fov = 75) => ({ eye, at, fov });

const red = free([40, 17.7, 188], [40, 14, 150]);
const blue = free(mirror(red.eye), mirror(red.at));

// Who holds each camp (client/seraph/crest/, 2026-12-23): the banner on the ruins' back wall (red's
// at x 50.4, z 191.8, y 16.8 to 20.6) and the statue on its shrine behind the arch (x 41.7, z 201.3, y 21.4 to 31.9).
const crests = {
  // On the perch's front edge where the Ribs' lane and the Halo's come in, looking level over the camp.
  crest_ribs: free([40, 17.7, 177], [43, 19.5, 192]),
  crest_halo: free([55, 17.7, 177], [48, 19.5, 192]),
  crest_banner: free([49.5, 17.7, 186], [50.6, 18.8, 192], 60),
  crest_statue: free([42, 20.3, 192.9], [41.7, 23.5, 202.4], 80),
  // On the perch, the flag (x 40, z 184) and its ring before the arch and the statue.
  crest_flag: free([36, 17.7, 178], [42, 19, 190], 70),
  // From the lanes over the void, halfway along the wing: what a runner sees of the camp ahead.
  crest_lane: free([48, 23, 150], [43, 20, 192], 60),
  // The camp and the shrine from high beside the wing's tip.
  crest_side: free([86, 34, 176], [42, 18, 196], 65),
  // Under the camp, on Hell's crust: the shrine's foot over the feathers.
  crest_under: free([72, -12.3, 190], [44, 14, 200], 75),
};
const crestsBlue = Object.fromEntries(
  Object.entries(crests).map(([k, { eye, at, fov }]) => [
    `${k}_blue`,
    free(mirror(eye), mirror(at), fov),
  ]),
);

export default {
  kind: 'map',
  page: { map: 'seraphfall' },
  cams: {
    // The marks of shots (marks.mjs): on a wall, an explosion's, and from down the field.
    ...marks({
      wall: { eye: [32, 17.7, 188.5], at: [32, 17.4, 192] },
      blast: { eye: [40, 18.4, 188], at: [40, 16, 182] },
      far: { eye: [45, 18.4, 178], at: [32, 17.4, 192] },
      ground: { eye: [40, 17.7, 188], at: [40, 16, 186] },
    }),
    ...crests,
    ...crestsBlue,
    // The demo's map card (720x405, --pixel): the whole seraph from afar over hell's glow.
    card: free([-110, 80, -40], [40, 0, 100], 60),
    // On red's shoulder (y 12) at the rib arcade's start, looking along the first rib (x 35.5 to
    // 37.5, its blade past z 118) to the second rib and the sternum beyond the void.
    arcade: free([39, 13.7, 127], [38, 13, 108]),
    // On red's sternum's edge (y 12, z 103) at the arcade's far end, looking back across the void
    // past the second rib (x 42.5 to 44.5, z 104 to 110.5) to the first rib's blade toward it.
    sternum: free([40.5, 13.7, 102], [37, 15, 117]),
    // The whole body from a high point at the wing tip side, looking along the spine.
    wide: free([-40, 60, 100], [60, 8, 100], 80),
    // Red's perch, looking toward the body down the routes.
    camp_red: red,
    camp_blue: blue,
    // Over the ribs and the heart, the middle of the map where the routes meet.
    heart: free([60, 14, 150], [60, 10, 100]),
    // At red's spawn right of the flag (44, 16, 187.5), turned round to the choir's ruins behind
    // the camp: the rose in the back wall over the flag, the lancets either side (seraph/ruins.ts).
    ruins_red: free([44, 17.7, 187.5], [39, 23.5, 193], 90),
    // On red's perch's front edge, where the routes come in, looking back over the camp at the
    // whole U of the ruins: the back wall and both side walls.
    ruins_red_front: free([42, 17.7, 176.5], [42, 21.5, 193]),
    // Its mirror on blue's perch: the same ruins rimed with frost.
    ruins_blue_front: free(mirror([42, 17.7, 176.5]), mirror([42, 21.5, 193])),
    // On red's perch by the gun's rack, turned to the west side wall: its lancets, piers and the
    // flying buttresses' stubs over the void.
    ruins_red_side: free([36, 17.7, 182], [21, 21.5, 186.5]),
    // Close, standing on red's perch before the back wall's east lancet: the blocks' relief, the
    // empty window and its broken ring.
    ruins_red_window: free([51, 17.7, 186.5], [53, 19.4, 193]),
    // Close before the arch behind red's flag: its piers and the haunches breaking off.
    ruins_red_arch: free([41.7, 17.7, 184], [41.7, 20.6, 193]),
    // Close on red's perch before the inner face of its west side wall (x 21, z 183 to 192), lit:
    // its laid blocks and its broken top; for the drawn strokes (seraph/drawn.ts, 2026-12-19).
    ruins_red_wall: free([25.5, 17.7, 181], [21.5, 17.9, 183.5]),
    // Over the river of lava (y -15.5, z 85 to 115) from its bank on red's side, looking across
    // and along it: its crust, its glow.
    lava: free([60, -11, 80], [68, -15.5, 100]),
    // Level look from red's perch: scripts/perf/ stands runners 3 m ahead of it.
    close: free([40, 17.7, 188], [40, 17.7, 150]),
    // The user's lag spot (2026-12-18: "at the foot of the stairs near the lava, looking far, with a
    // character attacking with a saber in front of me: a big lag"): on Hell's crust (y -14) at the
    // foot of red's stair up (CRAGS, x 16.5 to 26, z 133 to 137), looking far across the river of lava
    // (z 85 to 115) to blue's side, the seraph overhead. scripts/perf/ stands a foe ninja 2.5 m ahead,
    // facing the camera and cutting with his katana on and on (`attack`; role 1 the ninja), and two
    // more cutting a step behind him either side (the user, 2026-12-18: many characters attacking).
    hot_stairs: {
      ...free([15, -12.4, 135], [45, -11, 75]),
      runners: [
        { role: 1, d: 2.5, side: 0, swing: 0, attack: 'saber' },
        { role: 1, d: 3.5, side: -1.8, swing: 0, attack: 'saber' },
        { role: 1, d: 3.5, side: 1.8, swing: 0, attack: 'saber' },
      ],
    },
    // --hot's tour (the user, 2026-12-18: change scene often, keep it moving): each scene goes to
    // `move` and back (demo/perf-tour.ts). The stair's fight, the look sweeping along the lava.
    tour_stairs: {
      ...free([15, -12.4, 135], [45, -11, 75]),
      move: { eye: [15, -12.4, 135], at: [60, -11, 95] },
      runners: [
        { role: 1, d: 2.5, side: 0, swing: 0, attack: 'saber' },
        { role: 1, d: 3.5, side: -1.8, swing: 0, attack: 'saber' },
        { role: 1, d: 3.5, side: 1.8, swing: 0, attack: 'saber' },
      ],
    },
    // The whole body from high (wide), the eye sliding 40 m along.
    tour_wide: {
      ...free([-40, 60, 80], [60, 8, 100], 80),
      move: { eye: [-40, 60, 120], at: [60, 8, 100] },
    },
    // In the heart's basin (its floor y 6, x 48.5 to 60, z 94 to 106): four ninjas cutting 3 to 5 m
    // ahead, the eye walking 4 m across the basin.
    tour_heart: {
      ...free([49.5, 7.6, 98], [60, 8, 100]),
      move: { eye: [49.5, 7.6, 102], at: [60, 8, 100] },
      runners: [
        { role: 1, d: 3, side: 0, swing: 0, attack: 'saber' },
        { role: 1, d: 4, side: -2, swing: 0, attack: 'saber' },
        { role: 1, d: 4, side: 2, swing: 0, attack: 'saber' },
        { role: 1, d: 5.5, side: 0, swing: 0, attack: 'saber' },
      ],
    },
    // Over the lava from red's bank, the look sweeping along the river.
    tour_lava: {
      ...free([60, -11, 80], [50, -15.5, 100]),
      move: { eye: [60, -11, 80], at: [80, -15.5, 100] },
    },
  },
  defaults: ['arcade', 'sternum'],
  // scripts/perf/'s spots: red's perch (the base), the heart (the busiest), the wide view (the
  // heaviest: the whole body and the hell under it), the runners up close, and the user's own lag
  // spot, a saber fight at the stair's foot by the lava (2026-12-18).
  perf: { base: 'camp_red', busy: 'heart', heavy: 'wide', close: 'close', hot: 'hot_stairs' },
  // npm run perf -- --hot: the tour, a scene each (the user, 2026-12-18).
  tour: { hot: 'tour_stairs', wide: 'tour_wide', heart: 'tour_heart', lava: 'tour_lava' },
};
