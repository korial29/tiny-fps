// The marine model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'marine', body: 0 },
  cams: modelCams(),
  scenes: modelScenes(),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('human'),
};
