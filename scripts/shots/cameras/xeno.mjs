// The xeno model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'xeno', body: 0 },
  cams: modelCams(),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('xeno'),
};
