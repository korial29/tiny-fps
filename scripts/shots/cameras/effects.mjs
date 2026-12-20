// The effects in the pixel-art mode and the classic one (render/pixel/, docs/GRAPHICS.md): the
// Tesla gun's scene (tesla.mjs: the shooter at (0, 0, 40) facing north, the foe at (0, 0, 31)), a
// ninja's smoke bomb bursting by the foe and a rocket's explosion off to his right, each camera
// its own reset. Never move a camera: add one. Stills settle as named.
const SMOKE = [[0.2, 'smoke', [-1.5, 0.3, 30]]];
const BOOM = [[1.6, 'boom', [3, 0.4, 31]]];
export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, move: 'idle', zap: { foe: 9 }, set: { ammo: 30 } },
  cams: {
    // From his left, wide: the cloud swollen and hanging by the foe (1.5 s after the burst).
    smoke: { eye: [-7.5, 1.7, 35.5], at: [-0.5, 1.1, 31], fov: 70, fx: SMOKE, settle: 100 },
    // The same view a tenth of a second after a rocket's explosion: the fireball and its smoke.
    boom: { eye: [-7.5, 1.7, 35.5], at: [0.5, 1.1, 31], fov: 70, fx: BOOM, settle: 102 },
    // The same view half a second after the explosion: its smoke puffs rising.
    puffs: { eye: [-7.5, 1.7, 35.5], at: [0.5, 1.1, 31], fov: 70, fx: BOOM, settle: 130 },
    // Over his right shoulder at the foe, in the xenomorph's vision and in the Hunter's two modes.
    // His own eyes, level, the rocket launcher up on his shoulder, loaded.
    launcherfp: {
      fp: { pitch: 0, fov: 70, sway: false },
      then: [0.05, { rocketed: true, rockets: 24, tubes: 6 }],
      settle: 90,
    },
    xeno: { orbit: { away: 3.2, fov: 50, deg: -160, eye: 1.9, at: 1.2 }, see: 'xeno', settle: 30 },
    thermal: { orbit: { away: 3.2, fov: 50, deg: -160, eye: 1.9, at: 1.2 }, see: 1, settle: 30 },
    amber: { orbit: { away: 3.2, fov: 50, deg: -160, eye: 1.9, at: 1.2 }, see: 2, settle: 30 },
  },
  defaults: ['smoke', 'boom', 'xeno', 'thermal'],
};
