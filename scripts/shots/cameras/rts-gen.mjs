// The tactics demo's buildings on a generated Highline (src/shared/tactics/buildings/site/, lot 3,
// 2026-12-20, `--seed <n>`): A on red's half (high z), B on the centre line (z 75 to 105), C on
// blue's, where each variant has room for them; the map 70 to 90 m wide, 150 to 210 m long. Never
// moved to flatter a result; add a camera under a new name instead. A ref from before lot 3 draws
// Highline's buildings where they stand on Highline, over the variant's roofs: the before.
const free = (eye, at, fov = 50) => ({ eye, at, fov });

export default {
  kind: 'map',
  // A held by red, B by nobody, C by blue: the three colours of the lights.
  page: { map: 'highline', seed: 1, rts: true, owners: [0, -1, 1] },
  cams: {
    // The whole map from 130 m over the west edge, looking east across its middle: the three
    // buildings and both bases in one frame.
    'gen-overview': free([-30, 130, 95], [42, 15, 95], 70),
    // From high behind red's base, down the length of the map: A near, B on the line, C far.
    'gen-along': free([42, 75, 215], [42, 15, 95], 60),
    // At the tactics view's middle zoom (about 40 m up): red's half from behind its base, the
    // line from over its west end, blue's half from behind its base.
    'gen-red': free([42, 55, 180], [36, 17, 128], 60),
    'gen-line': free([-5, 45, 95], [35, 17, 95], 60),
    'gen-blue': free([42, 55, 12], [36, 17, 64], 60),
  },
  defaults: ['gen-overview', 'gen-along'],
};
