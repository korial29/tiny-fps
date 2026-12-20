// The hunter model's fixed cameras (see model.mjs): never moved to flatter a result.
import { MODEL_DEFAULTS, modelCams, modelCrops, modelScenes } from './model.mjs';

export default {
  kind: 'model',
  page: { role: 'hunter', body: 0, set: { wield: 1 } },
  cams: {
    ...modelCams({ eye: 1.2, at: 1.2, zoom: 0.8 }, { eye: 1.85, at: 1.72, fov: 26 }),
    // His own eyes, a little lower than fpdown: where the forearm on the harpoon turned over at
    // each stride (issue #797).
    fplow: { fp: { pitch: -0.7, fov: 70 } },
    // Square on, waist to over his head: the posed Krigare advisor (scene wartable, 2026-12-16).
    wartable: { orbit: { away: 4, fov: 17, deg: 0, eye: 1.75, at: 1.75 } },
    // Head to boots and the raised fist over him, seated (pin seated): the Krigare chief on the
    // throne of the conquest's victory (scripts/art/conquest/victory_krigare.py, 2026-12-20).
    throne: { orbit: { away: 8, fov: 22, deg: 0, eye: 1.4, at: 1.25 } },
  },
  // No overhead scene: his camera is framed on a standing hunter (eye 1.2 m), so a ledge hang's raised
  // arms leave the frame (rendered 2026-12-11: elbows bent beside the head).
  scenes: {
    ...modelScenes({ fp: '', climbs: false }),
    // The conquest's Krigare advisor (scripts/art/conquest/adv_krigare.py): pinned square to the
    // camera, a forearm laid on a table and the claw raised beside his head (demo/shots-pins.ts).
    wartable: { cams: 'wartable', pin: 'wartable' },
  },
  defaults: MODEL_DEFAULTS,
  crops: modelCrops('hunter'),
};
