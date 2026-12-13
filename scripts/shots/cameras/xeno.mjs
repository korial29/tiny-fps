// The xeno model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'xeno', body: 0 },
  cams: modelCams({}, { eye: 1.6, at: 1.5, fov: 28 }),
  scenes: modelScenes({ fp: false, climbs: false }),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('xeno'),
};
