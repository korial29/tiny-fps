// The marine model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'marine', body: 0 },
  cams: modelCams(),
  defaults: MODEL_DEFAULTS,
};
