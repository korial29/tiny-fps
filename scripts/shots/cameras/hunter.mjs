// The hunter model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'hunter', body: 0, set: { wield: 1 } },
  cams: modelCams({ eye: 1.2, at: 1.2, zoom: 0.8 }, { eye: 1.85, at: 1.72, fov: 26 }),
  // No overhead scene: his camera is framed on a standing hunter (eye 1.2 m), so a ledge hang's raised
  // arms leave the frame (rendered 2026-12-11: elbows bent beside the head).
  scenes: modelScenes({ fp: '', climbs: false }),
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('hunter'),
};
