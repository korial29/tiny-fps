// The xeno model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'xeno', body: 0 },
  cams: modelCams({}, { eye: 1.6, at: 1.5, fov: 28 }),
  scenes: {
    ...modelScenes({ fp: false, climbs: false }),
    // A swipe of its left claws (BLOW.CLAW_L, xeno/swipe/), from the reset: half a second at 60 fps,
    // its settle into the prowl included, from ahead on its left and from ahead (zombie.mjs's swipe).
    swipe: { cams: 'threeq,front', frames: '30', warmup: '1', speed: '0', keys: 'FIRE:0.05-0.15' },
    // The same swipe in its own eyes, level: the claws across the view (scenes take no `fps`).
    swipefp: { cams: 'fplevel', frames: '30', warmup: '1', speed: '0', keys: 'FIRE:0.05-0.15' },
  },
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('xeno'),
};
