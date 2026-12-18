// Tranquility's fixed cameras (the moon base: x 0..160, z 0..280, the crater floor at y 0; red's base
// at z 236 behind its dome, blue's the mirror across z = 140; y up, docs/MOON.md): never moved to
// flatter a result; add a camera under a new name instead. Eyes stand 1.7 m over the floor.
// Blue's cameras mirror red's across z = 140.
const mirror = ([x, y, z]) => [x, y, 280 - z];
const free = (eye, at, fov = 75) => ({ eye, at, fov });

const red = free([80, 1.7, 266], [80, 7, 236]);
const blue = free(mirror(red.eye), mirror(red.at));

export default {
  kind: 'map',
  page: { map: 'tranquility', park: true },
  cams: {
    // The demo's map card (720x405, --pixel): red's two ships on their pads, the dome to the right, the starry sky.
    card: free([8, 5, 200], [32, 2.5, 222], 70),
    // The whole crater from a high point over the west rim, looking along the field.
    wide: free([-30, 60, 140], [80, 4, 140], 80),
    // Red's spawns, looking at the dome and the tubes.
    camp_red: red,
    camp_blue: blue,
    // The open field between the bases (z 150..200, boulders, the ramps and a rover), on the middle line.
    field: free([80, 1.7, 175], [80, 3, 140]),
    // Level look from red's spawns: scripts/perf/ stands runners 3 m ahead of it.
    // The orbital station high over the rille and a landing pad's ship (station-once check).
    station_pad: free([27, 3, 180], [27, 45, 222], 125),
    close: free([80, 1.7, 266], [80, 1.7, 236]),
    // The user's lag spot (2026-12-18: "when you take altitude with the ship"): at a ship's stick,
    // hovering 120 m over red's base, the nose down over the whole crater toward blue's. scripts/perf/
    // boards the own player into red's first ship and holds it there (`ship`: the eye is the ship's
    // centre; the shots harness draws the bare eye).
    hot_ship: { ...free([80, 120, 262], [80, 10, 120]), ship: true },
  },
  defaults: ['wide', 'camp_red', 'camp_blue', 'field'],
  // scripts/perf/'s spots: red's camp (the base), the field (the busiest), the wide view (the
  // heaviest: the dome, the pads and the sky's Earth in frame), the runners up close, and the user's
  // own lag spot, high up in a ship (2026-12-18).
  perf: { base: 'camp_red', busy: 'field', heavy: 'wide', close: 'close', hot: 'hot_ship' },
};
