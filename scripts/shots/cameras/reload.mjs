// The pistol reloaded (the user, 2026-12-12: after a reference video): a marine on Highline's north roof, the
// real weapon step run on a key script that presses R a second after the reset, so the swap lasts
// what the tree under test gives it. Motion from its start: --frames 100 --warmup 57. Never move a
// camera: add one.
const PRESS_R = [['RELOAD', 1, 1.1]];
const ROOF = { x: 16, y: 26, z: 236, ground: true };
export default {
  kind: 'scene',
  page: { role: 'marine', body: 0, keys: PRESS_R, set: { ...ROOF, ammo: 30, mag: 1 } },
  cams: {
    // His own eyes, the camera's feel on, as a match has them.
    reloadfp: { fp: { pitch: -0.05, fov: 70, feel: true }, settle: 100 },
    // The same eyes looking down: the pouch, the arm, what the hand does under the view.
    reloaddown: { fp: { pitch: -0.7, fov: 70, feel: true }, settle: 100 },
    // The same eyes looking up.
    reloadup: { fp: { pitch: 0.6, fov: 70, feel: true }, settle: 100 },
    // Another player's view, from ahead on his left: the battery, the pouch, the hand.
    reloadside: {
      orbit: { away: 2.2, fov: 45, deg: 35, eye: 1.5, at: 1.2 },
      settle: 100,
    },
  },
  defaults: ['reloadfp', 'reloadside'],
};
