// The own melee hit's hold (the user, 2026-12-22, after a Cyberpunk 2077 reference): the xeno in
// the pose-report yard swipes left then right (the `claw` move) at a foe 1.4 m ahead facing it,
// both swipes landing (`smites`: a hit, then a heavy one; the page runs no detection). The claws
// held at the impact, the foe held then thrown back, the view's kick. Motion: --frames 90
// --warmup 1. Never move a camera: add one.
export default {
  kind: 'scene',
  page: {
    role: 'xeno',
    body: 0,
    move: 'claw',
    zap: { foe: 1.4 },
    smites: [
      [0.6, 0],
      [0.834, 1],
    ],
  },
  cams: {
    // Its own eyes, the camera's feel on.
    clawfp: { fp: { pitch: -0.05, fov: 70, feel: true } },
    // The foe close, from ahead on his right: held, then the head and chest thrown back.
    clawfoe: { eye: [-1.9, 1.7, 40.4], at: [0, 1.35, 38.6], fov: 40 },
    // The foe from his left, close on his head and chest: held, then thrown back.
    clawside: { eye: [2.4, 1.55, 38.6], at: [0, 1.4, 38.6], fov: 32 },
  },
  defaults: ['clawfp', 'clawside'],
};
