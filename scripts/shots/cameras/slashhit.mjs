// The own katana hit's hold (the user, 2026-12-22): the ninja's cut on the spot (FIRE at 0.05 s),
// landing at its strike's tick (`smites`; the page runs no detection): the hands and the blade held
// at the impact, then the cut's rest, and the view's kick. Motion: --frames 50 --warmup 1. Never
// move a camera: add one.
export default {
  kind: 'scene',
  page: {
    role: 'ninja',
    body: 0,
    keys: [['FIRE', 0.05, 0.15]],
    smites: [[0.17, 0]],
  },
  cams: {
    // His own eyes, the camera's feel on.
    slashfp: { fp: { pitch: -0.05, fov: 70, feel: true } },
  },
  defaults: ['slashfp'],
};
