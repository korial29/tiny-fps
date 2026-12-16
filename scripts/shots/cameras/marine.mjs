// The marine model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'marine', body: 0 },
  cams: {
    ...modelCams(),
    // The pixel mode's level-of-detail switches (reach, 2026-12-16): the runner at 2, 3, 5, 8 and 12 m, a fixed 60 degree view.
    lod2: { orbit: { away: 2, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod3: { orbit: { away: 3, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod5: { orbit: { away: 5, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod8: { orbit: { away: 8, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
    lod12: { orbit: { away: 12, fov: 60, deg: 0, eye: 1.5, at: 1.0 } },
  },
  scenes: modelScenes(),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('human'),
};
