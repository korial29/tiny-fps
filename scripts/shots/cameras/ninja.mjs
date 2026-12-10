// The ninja model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'ninja', body: 0 },
  cams: {
    ...modelCams(),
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
  },
  defaults: MODEL_DEFAULTS,
};
