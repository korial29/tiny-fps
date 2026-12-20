// Highline's fixed cameras (the map is 94 x 240 m, red's base at z 224 and blue's at z 16, y up):
// never moved to flatter a result; add a camera under a new name instead. Eyes stand 1.7 m over a roof (red base 26 m, Midtown 19 m).
// Blue's cameras mirror red's across z = 120.
const mirror = ([x, y, z]) => [x, y, 240 - z];
const free = (eye, at, fov = 75) => ({ eye, at, fov });

const red = free([18, 27.7, 217], [34, 27, 236]);
const blue = free(mirror(red.eye), mirror(red.at));
const spine = free([10, 27.7, 205], [10, 27, 135]);
const midtown = free([55, 20.7, 206], [48, 19.5, 150]);

export default {
  kind: 'map',
  page: { map: 'highline' },
  cams: {
    // The demo's map card (720x405, --pixel): red's flag pad from behind and above, the city haze beyond.
    card: free([32, 30, 236], [32, 25.5, 205], 70),
    // The whole map from a high point over the west edge, looking along the plaza.
    wide: free([-45, 90, 120], [47, 12, 120], 80),
    camp_red: red,
    camp_blue: blue,
    // Along the high route (the Spine), the middle route (Midtown) and the plaza where they meet.
    spine,
    midtown,
    plaza: free([20, 17, 160], [45, 15, 120], 75),
    // Red's camp level, looking along the roof: scripts/perf/ stands runners 3 m ahead of it.
    close: free([18, 27.7, 217], [34, 27.7, 236]),
    // The Spine's view turned by the first person's mouse script (demo/shots/state.ts TURNS): the pixel
    // mode's map pixels as a player turns (scripts/shots/pops.mjs, 2026-12-16).
    spineturn: { ...free([10, 27.7, 205], [10, 27, 135], 70), turn: true },
    // The pixel mode's level-of-detail reach (2026-12-16): the Spine's east wall, riveted, 12, 25 and 45 m ahead of the eye.
    lod12: free([10, 27.7, 205], [16, 28.5, 193], 50),
    lod25: free([10, 27.7, 205], [16, 28.5, 180], 50),
    lod45: free([10, 27.7, 205], [16, 28.5, 160], 50),
    // Drawn strokes in the surfaces (2026-12-19): Midtown's concrete east wall from the Lowline's
    // roof (14.5 m), 4 to 8 m off, its storey band and seams.
    wallclose: free([81, 16.2, 199], [76, 16.4, 193], 70),
    // Red's spawn roof from above its back edge, down onto the steel crate at x 42-45, z 222-225
    // and Midtown's take-off at z 212 (2026-12-20: the bots' start of that route ran into it).
    spawncrate: free([44, 38, 238], [44, 26, 219], 70),
  },
  defaults: ['wide', 'camp_red', 'camp_blue', 'spine'],
  // scripts/perf/'s spots (the user's rule for them, 2026-12-11: fixed, never moved to flatter a
  // result): the base, the busiest middle (where the routes meet and the bots fight), the heaviest view
  // (the whole map in frame), and the runners up close.
  perf: { base: 'camp_red', busy: 'plaza', heavy: 'wide', close: 'close' },
};
