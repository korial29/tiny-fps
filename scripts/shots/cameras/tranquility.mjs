// Tranquility's fixed cameras (the moon base: x 0..160, z 0..280, the crater floor at y 0; red's base
// at z 236 behind its dome, blue's the mirror across z = 140; y up, docs/MOON.md): never moved to
// flatter a result; add a camera under a new name instead. Eyes stand 1.7 m over the floor.
// Blue's cameras mirror red's across z = 140.
import { marks } from './marks.mjs';

const mirror = ([x, y, z]) => [x, y, 280 - z];
const free = (eye, at, fov = 75) => ({ eye, at, fov });

const red = free([80, 1.7, 266], [80, 7, 236]);
const blue = free(mirror(red.eye), mirror(red.at));

// Who holds each base (client/emblem/, 2026-12-23): red's west statue on its plinth (its foot 1.4 m up at
// 71.5, 227), from its front, close and from the hall's door, and from its back at the dais; its west
// banner (74.5, 214) close, and both from 20 m down the field. Other emblems: --sweep
// 'CREST_ROLES=[[4],[0]];[[0],[1]];[[1],[4]]' (ROLE indexes, red's then blue's).
const crests = {
  statue: free([73.2, 2.2, 223.2], [71.5, 2.45, 227], 50),
  statue_side: free([68.1, 1.9, 225], [71.5, 2.45, 227], 50),
  statue_hall: free([80, 1.7, 217.5], [74, 2.6, 227], 60),
  statue_back: free([76, 1.7, 236], [71.5, 2.6, 227], 60),
  banner: free([75.6, 1.7, 209], [74.5, 2.9, 214], 50),
  banner_far: free([80, 5, 194], [80, 3, 214], 45),
};
const crestsBlue = Object.fromEntries(
  Object.entries(crests).map(([k, { eye, at, fov }]) => [
    `${k}_blue`,
    free(mirror(eye), mirror(at), fov),
  ]),
);

export default {
  kind: 'map',
  page: { map: 'tranquility', park: true },
  cams: {
    // The marks of shots (marks.mjs): on a wall, an explosion's, and from down the field.
    ...marks({
      wall: { eye: [93, 5.2, 226.5], at: [96, 5.2, 223.5] },
      blast: { eye: [84, 2.6, 262], at: [76, 0.4, 253.5] },
      far: { eye: [84, 5.2, 232], at: [96, 5.2, 223.5] },
      ground: { eye: [70, 1.7, 262], at: [68, 0, 260] },
    }),
    ...crests,
    ...crestsBlue,
    // Blue's east banner, in full sun: how the emblem's colours stand in daylight.
    banner_sun: free([84.4, 1.7, 71], [85.5, 2.9, 66], 50),
    // The demo's map card (720x405, --pixel): red's two ships on their pads, the dome to the right, the starry sky.
    card: free([8, 5, 200], [32, 2.5, 222], 70),
    // The whole crater from a high point over the west rim, looking along the field.
    wide: free([-30, 60, 140], [80, 4, 140], 80),
    // Red's spawns, looking at the dome and the tubes.
    camp_red: red,
    camp_blue: blue,
    // The craters (2027-01-02): the Bowl (-100, 140, 46 m) from its rim and from its floor, a 14 m one
    // (80, 324) from a runner's height outside its rim and from above, the field's small ones from
    // 9 m up, and a big one (-4, 364, 36 m) from a ship's height.
    crater_bowl: free([-52, 3.5, 160], [-100, -10, 138]),
    crater_floor: free([-92, -11.5, 128], [-128, -2, 100]),
    crater_mid: free([80, 1.2, 301], [80, -6, 324]),
    crater_mid_top: free([62, 14, 302], [80, -7, 324], 65),
    crater_small: free([60, 9, 196], [84, 0, 172], 65),
    // The relief's edge fading into the globe's plain, from 120 m up (the ground's craters run on over it).
    crater_edge: free([-150, 120, 140], [-420, 0, 140], 80),
    crater_ship: free([40, 45, 300], [-4, -4, 364]),
    // The arena's ground craters from a player's eye (2027-01-02): one of the 72 modelled before then
    // (116.5, 64.4, 2.4 m) from 2.5 m off its rim; one of the larger ones since (101.5, 22.9, 4.1 m) from 2.5
    // and from 7 m; a shader's (110.1, 20, 2.2 m) from 3 m; all of them from above.
    eye_old: free([116.5, 1.7, 59.5], [116.5, 0, 63.6]),
    eye_pock: free([101.5, 1.7, 16.3], [101.5, 0, 21]),
    eye_pock_far: free([101.5, 1.7, 11.8], [101.5, 0, 21]),
    eye_shade: free([110.1, 1.7, 14.6], [110.1, 0, 18.8]),
    eye_above: free([101, 26, 24], [101, 0, 24.5]),
    // A slow walk over bare ground, for the texture's swim and shimmer (--frames).
    walk: {
      ...free([112, 1.7, 76], [112, 0, 68]),
      move: { eye: [112, 1.7, 72], at: [112, 0, 64] },
    },
    // The climb into orbit (2027-01-02): looking down aslant on red's base from each height, then the same
    // look from 250 to 650 m at a constant speed (--frames).
    ...Object.fromEntries(
      [290, 320, 360, 420, 500, 600, 750, 900].map(y => [
        `climb_${y}`,
        free([80, y, 420], [80, 0, 200]),
      ]),
    ),
    // From 900 m, clear of the station, straight down: the base's speck in the middle.
    climb_speck: free([300, 900, 142], [300, 0, 140], 40),
    climb: {
      ...free([80, 250, 420], [80, 0, 200]),
      move: { eye: [80, 650, 420], at: [80, 400, 200] },
    },
    // And back down.
    descent: {
      ...free([80, 650, 420], [80, 400, 200]),
      move: { eye: [80, 250, 420], at: [80, 0, 200] },
    },
    // Red's landing pads (x 40 and 13.5, z 220) straight and aslant from 30, 100, 180 and 280 m up, blue's
    // from 180 m, in the crossfade to orbit, and from a player's eye beside one (2027-01-02: "the textures
    // of the landing pads flicker"). pads_rise, pads_slide and pads_walk are played (--frames).
    ...Object.fromEntries(
      [30, 100, 180, 280].map(y => [
        `pads_${y}`,
        free([27, y, 220 + 0.35 * y], [27, 0, 220], Math.max(14, 75 - y / 4.6)),
      ]),
    ),
    pads_blue: free([27, 180, -3], [27, 0, 60], 36),
    pads_fade: free([27, 330, 335], [27, 0, 220], 14),
    pads_eye: free([27, 1.95, 236], [37, 0.25, 222], 75),
    pads_rise: {
      ...free([27, 30, 231], [27, 0, 220], 40),
      move: { eye: [27, 300, 325], at: [27, 0, 220] },
    },
    pads_slide: {
      ...free([27, 180, 283], [27, 0, 220], 20),
      move: { eye: [27, 183, 283], at: [27, 3, 220] },
    },
    pads_walk: {
      ...free([27, 1.95, 236], [37, 0.25, 222], 75),
      move: { eye: [30, 1.95, 236], at: [40, 0.25, 222] },
    },
    // The open field between the bases (z 150..200, boulders, the ramps and a rover), on the middle line.
    field: free([80, 1.7, 175], [80, 3, 140]),
    // Level look from red's spawns: scripts/perf/ stands runners 3 m ahead of it.
    // The orbital station high over the rille and a landing pad's ship (station-once check).
    station_pad: free([27, 3, 180], [27, 45, 222], 125),
    close: free([80, 1.7, 266], [80, 1.7, 236]),
    // Drawn strokes in the base's surfaces (2026-12-19): the first tube's outer wall (HULL panels)
    // 5 to 7 m off, and the first module's corner beyond it, from the camp's side.
    hullclose: free([107, 1.7, 233.5], [111, 1.9, 227.2], 70),
    // The user's lag spot (2026-12-18: "when you take altitude with the ship"): at a ship's stick,
    // hovering 120 m over red's base, the nose down over the whole crater toward blue's. scripts/perf/
    // boards the own player into red's first ship and holds it there (`ship`: the eye is the ship's
    // centre; the shots harness draws the bare eye).
    hot_ship: { ...free([80, 120, 262], [80, 10, 120]), ship: true },
    // --hot's tour (the user, 2026-12-18: change scene often, keep it moving, high views and the crowded
    // middle; Fine read ~24 ms at camp_red, wide and close): each scene goes to `move` and back
    // (demo/perf-tour.ts), the same path every run.
    // The ship taking altitude: from 60 m over red's base up to 160 m, the nose down over the crater.
    tour_climb: {
      ...free([80, 60, 262], [80, 10, 150]),
      move: { eye: [80, 160, 245], at: [80, 0, 120] },
      ship: true,
    },
    // Red's camp walked through: 30 m down its west side past the dome (centre x 80, z 236), the look
    // on the field and blue's base beyond (camp_red itself faces the dome's wall: no still wall here).
    tour_camp: {
      ...free([50, 1.7, 252], [85, 3, 150]),
      move: { eye: [50, 1.7, 222], at: [85, 3, 130] },
    },
    // The whole crater (wide), the high point sliding 40 m along the west rim, the look along the field.
    tour_wide: {
      ...free([-30, 60, 120], [80, 4, 130]),
      move: { eye: [-30, 60, 160], at: [80, 4, 150] },
    },
    // The middle of the field (z 150 to 160, the floor flat at 0, clear of the rift): five runners
    // 3 to 7 m ahead firing at the eye with their class's weapon, the eye walking 6 m across.
    tour_fight: {
      ...free([77, 1.7, 161], [80, 2, 140]),
      move: { eye: [83, 1.7, 161], at: [80, 2, 140] },
      runners: [
        { d: 3, side: 0, swing: 0, attack: 'fire' },
        { d: 4.5, side: -2.5, swing: 0, attack: 'fire' },
        { d: 4.5, side: 2.5, swing: 0, attack: 'fire' },
        { d: 7, side: -1.5, swing: 0, attack: 'fire' },
        { d: 7, side: 1.5, swing: 0, attack: 'fire' },
      ],
    },
    // The runners up close at red's camp (close: five 3 m ahead, running 0.5 m either way, written
    // out so the scene replays alone with --cams), the look panning 30 degrees across them.
    tour_close: {
      ...free([80, 1.7, 266], [72, 1.7, 236]),
      move: { eye: [80, 1.7, 266], at: [88, 1.7, 236] },
      runners: [-2.2, -1.1, 0, 1.1, 2.2].map(side => ({ d: 3, side, swing: 0.5 })),
    },
    // The same five runners up close with open map behind them (tour_close has the hangar's wall
    // there, 2026-12-18): in the middle of the field (z 150 to 162, the floor flat at 0), the look
    // west over the crater toward its rim, panning 12 m across.
    tour_open: {
      ...free([80, 1.7, 156], [50, 2, 150]),
      move: { eye: [80, 1.7, 156], at: [50, 2, 162] },
      runners: [-2.2, -1.1, 0, 1.1, 2.2].map(side => ({ d: 3, side, swing: 0.5 })),
    },
  },
  defaults: ['wide', 'camp_red', 'camp_blue', 'field'],
  // scripts/perf/'s spots: red's camp (the base), the field (the busiest), the wide view (the
  // heaviest: the dome, the pads and the sky's Earth in frame), the runners up close, and the user's
  // own lag spot, high up in a ship (2026-12-18).
  perf: { base: 'camp_red', busy: 'field', heavy: 'wide', close: 'close', hot: 'hot_ship' },
  // npm run perf -- --hot: the tour, a scene each (the user, 2026-12-18).
  tour: {
    hot: 'tour_climb',
    camp: 'tour_camp',
    wide: 'tour_wide',
    fight: 'tour_fight',
    close: 'tour_open',
  },
};
