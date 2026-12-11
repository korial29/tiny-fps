// The hunter model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'hunter', body: 0, set: { wield: 1 } },
  cams: modelCams({ eye: 1.2, at: 1.2, zoom: 0.8 }),
  scenes: modelScenes(),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('hunter'),
};
