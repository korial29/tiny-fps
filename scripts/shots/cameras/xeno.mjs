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
    // Its own eyes at rest, level: the guard's claws in the view's lower corners, breathing (2 s).
    fpidle: { cams: 'fplevel', frames: '120', warmup: '30', speed: '0', set: 'ground:true' },
    // The same for 5 s, one of its claws' larger gestures whole in it (one every 4 to 8 s; past some
    // 440 frames the harness's Chrome fails: `--frames 300 --fps 30 --warmup 15` for 10 s).
    fpguard: { cams: 'fplevel', frames: '300', warmup: '30', speed: '0', set: 'ground:true' },
    // Its own eyes through the claw move on the yard's floor (pose-report's `claw`): the guard,
    // the left swipe and the right back to back from 0.5 s, and the return to the guard (1.5 s).
    swipeguard: { move: 'claw', cams: 'fplevel', frames: '90', warmup: '1' },
    // Its own eyes running (7 m/s), level: the guard's claws bobbing with the gait (1 s).
    fprun: { cams: 'fplevel', frames: '60', warmup: '30', speed: '7' },
  },
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('xeno'),
};
