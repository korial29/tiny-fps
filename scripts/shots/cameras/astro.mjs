// The astronaut model's fixed cameras (see model.mjs), on Tranquility (the only map that puts the
// spacesuit on): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'astro', body: 0 },
  // The tiles' cameras from low, the black sky alone behind him.
  cams: modelCams({}, { eye: 0.95 }),
  scenes: modelScenes(),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('human'),
};
