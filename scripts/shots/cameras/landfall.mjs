// Landfall's fixed cameras (the beach: the sea at x 0, the shore line at x 30 where the bed meets
// the water level y 0, the bed falling 0.1 m a metre out to sea; the wreck along z 125, y up):
// never moved to flatter a result; add a camera under a new name instead. Eyes stand 1.6 m over
// the feet, as a runner's: on the wet sand or wading knee-deep.
import { FAUNA } from './fauna.mjs';
import { marks } from './marks.mjs';

const free = (eye, at, fov = 75) => ({ eye, at, fov });

// Who holds each camp (client/landfall/crest.ts, 2026-12-23): the banner on the west tent's mast (red's
// cloth round x 53.1, y 7, z 218.7), from 9 and 20 m on the attackers' way in; the statue on its rock
// past the headland's wall (52, 6, 266), close and from the flag (60, 1.3, 211); and the whole camp
// from the air. Blue's mirror red's across z = 125. Other emblems:
// --sweep 'CREST_ROLES=[[4],[0]];[[0],[1]];[[1],[4]]' (ROLE indexes, red's then blue's).
const crests = {
  crest_banner: free([57, 2.9, 211], [53.1, 6.6, 218.7], 60),
  crest_banner_far: free([58, 2.9, 199.5], [54.5, 5.5, 218.7], 60),
  crest_statue: free([56, 7, 243], [52, 9, 266], 55),
  crest_statue_flag: free([60, 2.95, 211], [54, 6, 266], 75),
  crest_base: free([80, 17, 182], [57, 3, 228], 70),
};
const mirror = ([x, y, z]) => [x, y, 250 - z];
const crestsBlue = Object.fromEntries(
  Object.entries(crests).map(([k, { eye, at, fov }]) => [
    `${k}_blue`,
    free(mirror(eye), mirror(at), fov),
  ]),
);

export default {
  kind: 'map',
  page: { map: 'landfall' },
  cams: {
    ...FAUNA,
    // The marks of shots (marks.mjs): on a wall, an explosion's, and from down the field.
    ...marks({
      wall: { eye: [66.2, 2.4, 181], at: [67.6, 2.2, 178] },
      blast: { eye: [60, 3.4, 200], at: [62, 1.2, 194] },
      far: { eye: [60, 3.4, 193], at: [67.6, 2.2, 178] },
      ground: { eye: [60, 3.0, 200], at: [62, 1.2, 198.5] },
    }),
    ...crests,
    ...crestsBlue,
    // The demo's map card (720x405, --pixel): red's camp between its awnings, the wreck behind, the lagoon left, palms right.
    card: free([60, 6, 236], [58, 1.5, 205], 70),
    // Wading at 0.4 m deep, looking down into the water a few metres ahead: the seabed close.
    wade: free([26, 1.2, 60], [21, -0.7, 56]),
    // On the wet sand at the shore line, looking down along the waterline and the first shallows.
    shore: free([31, 1.7, 72], [25, -0.5, 64]),
    // Ankle-deep at the shore line, across the shallows out to where the bed is lost in the blue.
    shallows: free([28, 1.5, 40], [10, -1.3, 62]),
    // Swimming 0.5 m over the water by the columns up to the spires, looking down at a column's
    // foot (STEPS' [-24.5, 135.5]) where it meets the bed under the water.
    rockbase: free([-19.5, 0.5, 141], [-24.5, -2.5, 135.5]),
    // Swimming (eye 0.25 m over the water) 3 m off a wide low islet (ISLETS' seed 224 at
    // [-16.2, 187.7]), looking at where its wall goes under the water and down its foot.
    swim: free([-11, 0.25, 186], [-15, -1.6, 187.5]),
    // On the wet sand at the shore line, looking level along it: scripts/perf/ stands runners 3 m ahead.
    close: free([31, 1.7, 72], [24, 1.7, 72]),
    // The bunker's hatch, its ground at y 6: where red's path, then blue's, comes into the glade (z 125
    // the centre line), looking at the glade's middle; and from over the beach's side of the glade, both paths' mouths in frame.
    hatchred: free([147.5, 7.6, 141], [152, 6.3, 125]),
    hatchblue: free([147.5, 7.6, 109], [152, 6.3, 125]),
    hatchtop: free([139, 17, 125], [154, 6, 125], 90),
    // Between the two paths, at the glade's middle line, looking at the volcano.
    hatchvolcano: free([145, 7.6, 125], [160, 6.2, 125]),
    // Inside: from the stair's top step down it, and the computer room from its door to the console.
    bunkerstair: free([152.3, 7.4, 125], [160, 2.2, 125]),
    bunkerroom: free([181, 2.4, 126.5], [190, 1, 124.5]),
    // On the sand of the headland's foot, at the seam between two rocks (red's [87, 250] and [89, 262],
    // filled where the map report found a crack, 2026-12-17), looking into the groove.
    headseam: free([81, 3.4, 257], [87.9, 2.8, 254.1]),
    // Drawn strokes on the debris (2026-12-19): on the sand 4 m off the first container's sunlit
    // corner (CONTAINER, brushed steel), its long side and its end with the lock bars, the landing
    // gear beyond it.
    debrisclose: free([64.5, 2.9, 182], [69, 2, 177.5], 70),
    // The user's lag spot (2026-12-18: "the forest is the heaviest place"): on red's path into the
    // forest (FOREST.path's first leg, x 88 to 122, z 185 to 190, the floor 2.8 m here), 12 m in from
    // the strand, looking along it inland: the palms' crowns stacked row behind row, the undergrowth
    // close on both sides.
    hot_forest: free([100, 4.42, 187.5], [122, 6, 187.5]),
    // --hot's tour (the user, 2026-12-18: change scene often, keep it moving): each scene goes to
    // `move` and back (demo/perf-tour.ts). Walking 8 m in along the forest path.
    tour_forest: {
      ...free([96, 4.44, 187.5], [122, 6, 187.5]),
      move: { eye: [104, 4.55, 187.5], at: [126, 6, 185] },
    },
    // High over the beach, sliding 60 m along it, the look over the wreck and the forest.
    tour_over: {
      ...free([10, 45, 90], [110, 0, 125]),
      move: { eye: [10, 45, 150], at: [110, 0, 140] },
    },
    // The shore's runners (close) attacking at the eye with their class's weapon, the look panning.
    tour_shore: {
      ...free([31, 1.7, 72], [24, 1.7, 68]),
      move: { eye: [31, 1.7, 72], at: [24, 1.7, 76] },
      runners: [
        { d: 3, side: 0, swing: 0, attack: 'fire' },
        { d: 4, side: -2, swing: 0, attack: 'fire' },
        { d: 4, side: 2, swing: 0, attack: 'fire' },
        { d: 5.5, side: 0, swing: 0, attack: 'fire' },
      ],
    },
    // The spires' foot from the water (rockbase), the look sweeping up the columns.
    tour_rocks: {
      ...free([-19.5, 0.5, 141], [-24.5, -2.5, 135.5]),
      move: { eye: [-19.5, 0.5, 141], at: [-26, 8, 140] },
    },
  },
  defaults: ['wade', 'shore', 'shallows'],
  // scripts/perf/'s spots: the shore (the base), the shallows (the busiest: sea, bed and the bots
  // crossing it), the rock base (the heaviest: the spires and the water in frame), the runners up close,
  // and the user's own lag spot, in the forest (2026-12-18).
  perf: { base: 'shore', busy: 'shallows', heavy: 'rockbase', close: 'close', hot: 'hot_forest' },
  // npm run perf -- --hot: the tour, a scene each (the user, 2026-12-18).
  tour: { hot: 'tour_forest', over: 'tour_over', shore: 'tour_shore', rocks: 'tour_rocks' },
};
