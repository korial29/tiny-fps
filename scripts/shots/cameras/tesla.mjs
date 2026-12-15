// The Tesla gun's bolt on a foe (the user, 2026-12-12: the gun must feel powerful while its bolt is
// out): a marine in the pose-report yard, his Tesla gun in hand, a foe 9 m ahead of him, the bolt
// out one second after the reset (`then`), held harder over LINK_RAMP ticks. Never move a camera:
// add one. Stills settle 2.5 s (the full hold); GIFs: --frames 120 --warmup 50.
const ZAP = [1, { zapping: true }];
// The shooter at (0, 0, 40) facing north (-z), the foe at (0, 0, 31) facing him.
// A `scene` target: a model in a set piece, filmed like one (stills and motion), with no named crops.
export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, move: 'idle', zap: { foe: 9 }, set: { railed: true, ammo: 30 } },
  cams: {
    // His own eyes, level, the camera's feel on: the gun fighting, the roll, the crosshair's place.
    zapfp: { fp: { pitch: -0.05, fov: 70, feel: true }, then: ZAP, settle: 150 },
    // His own eyes turned alone down onto the gun (the body posed on the look): the arcs over its
    // coils and onto the glove.
    zapgun: { fp: { pitch: -0.05, fov: 40, aim: [-14, -16] }, then: ZAP, settle: 150 },
    // Over his right shoulder, behind him: his arms and the gun, the bolt to the foe.
    zapback: {
      orbit: { away: 3.2, fov: 50, deg: -160, eye: 1.9, at: 1.2 },
      then: ZAP,
      settle: 150,
    },
    // From his left, wide: the whole bolt, the branches, the strikes on the floor.
    zapside: { eye: [-7.5, 1.7, 35.5], at: [0, 1.1, 35.5], fov: 70, then: ZAP, settle: 150 },
    // The foe close, from ahead on his right: the splash, the halo, his shock.
    zapfoe: { eye: [-2.4, 1.6, 33.2], at: [0, 1.1, 31], fov: 45, then: ZAP, settle: 150 },
    // From his left, far (25 m): the bolt a few pixels thick, its core under one in the pixel mode.
    zapfar: { eye: [-25, 1.7, 35.5], at: [0, 1.1, 35.5], fov: 70, then: ZAP, settle: 150 },
  },
  defaults: ['zapfp', 'zapback', 'zapside', 'zapfoe'],
};
