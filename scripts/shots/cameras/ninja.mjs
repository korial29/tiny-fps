// The ninja model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'ninja', body: 0 },
  cams: {
    ...modelCams(),
    // The pixel mode's level-of-detail switches (reach, 2026-12-16): the runner at 2, 3, 5, 8 and 12 m, a fixed 60 degree view.
    lod2: { orbit: { away: 2, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod3: { orbit: { away: 3, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod5: { orbit: { away: 5, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod8: { orbit: { away: 8, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod12: { orbit: { away: 12, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    // His bombs (--set rifled:1), past their draw from the sash (settle). The bomb in his right
    // hand, close, from ahead and a little to his right, low, level with it at his hip.
    bombhand: {
      orbit: { away: 0.6, fov: 30, deg: -15, eye: 0.78, at: 0.82, aside: 0.26 },
      settle: 90,
    },
    // The same in his own eyes: the eye turned down and right onto the hand, his body on a level look.
    bombfp: { fp: { pitch: 0, fov: 30, aim: [-14, -19] } },
    // A bomb in flight against the sky, 0.6 m before the lens, high over him on his left.
    bombfly: {
      orbit: { away: 1, fov: 20, deg: 90, eye: 2.6, at: 2.6 },
      fly: [-0.4, 2.6, 0],
      settle: 90,
    },
    // The bombs taken in hand: the shuriken in it (--set sided:1,sideMag:3,rifle:4,clip:1), slot 5
    // chosen 0.25 s on (motion with --warmup 1), in his own eyes and from ahead at 7 m.
    drawfp: { fp: { pitch: 0, fov: 70 }, then: [0.25, { sided: false, rifled: true }] },
    drawnear: {
      orbit: { away: 7, fov: 15.5, deg: 0 },
      then: [0.25, { sided: false, rifled: true }],
    },
    // The same close on his right arm and hip, from ahead on his right.
    drawhip: {
      orbit: { away: 2.2, fov: 30, deg: -40, eye: 1.3, at: 1.05, aside: 0.15 },
      then: [0.25, { sided: false, rifled: true }],
    },
  },
  scenes: {
    ...modelScenes({ fp: 'ammo:12,mag:1' }),
    // The yumi at full draw (the gun's charge at CHARGE_TICKS): the draw hand at the cheek from
    // ahead and from behind on his right, and the string and arrow.
    bowdraw: { cams: 'drawr,drawback', set: 'ammo:12,mag:1,charge:60' },
    // A bomb thrown: RIFLE held takes it from the sash (the bombs in the rifle's fields), FIRE at 1 s throws
    // it; 90 frames from the draw, from his left at 7 m and close.
    throw: {
      cams: 'side,close',
      set: 'rifled:1,rifle:4,clip:1',
      keys: 'RIFLE:0-3,FIRE:1-1.1',
      frames: '90',
      warmup: '1',
    },
  },
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('human'),
};
