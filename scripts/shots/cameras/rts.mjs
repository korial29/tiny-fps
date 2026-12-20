// The tactics demo's control points on Highline (demo/rts/buildings/, lot 2, 2026-12-20): A the
// radio relay on red's Midtown roof (51, 21.2, 174), B the generator under the plaza's solar roof
// (48, 17.3, 120), C the landing pad on blue's roof (51, 22.1, 66), seen as the tactics camera sees
// them (data.ts: 50° of field, pitched 40° to 60° down, 15 to 70 m over the fights), from red's
// side (yaw 0 faces -z). Never moved to flatter a result; add a camera under a new name instead.
// A ref without the buildings draws the bare roofs: the before.
const free = (eye, at, fov = 50) => ({ eye, at, fov });
/** An eye `h` metres over `at`, pitched `deg` down, from red's side (+z). */
const over = (at, h, deg = 50) =>
  free([at[0], at[1] + h, at[2] + h / Math.tan((deg * Math.PI) / 180)], at);

export default {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: { map: 'highline', rts: true, owners: [0, -1, 1] },
  cams: {
    'rts-a': over([51, 21.2, 174], 28),
    'rts-b': over([48, 17.3, 120], 28),
    'rts-c': over([51, 22.1, 66], 28),
    // The tactics view's nearest zoom (15 m, pitched 40°): the pieces' detail.
    'rts-a-low': over([51, 21.2, 174], 15, 40),
    'rts-b-low': over([49, 17.3, 120], 15, 40),
    'rts-c-low': over([51, 22.1, 66], 15, 40),
    // The three from 70 m up, as the tactics view's farthest zoom (pitched 60°), turned to look
    // east along x so the 108 m from A to C fit across the frame.
    'rts-overview': free([48 - 70 / Math.tan(Math.PI / 3), 19 + 70, 120], [48, 19, 120]),
  },
  defaults: ['rts-a', 'rts-b', 'rts-c', 'rts-overview'],
};
