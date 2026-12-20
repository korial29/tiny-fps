import type { Vec3 } from '../mesh';
import type { Cut } from './cut/spots';

/**
 * A page's overhead camera (demo/rts/, a proof of concept, 2026-12-19), set each frame by
 * play/frame/camera.ts while it is on and cleared when it is off: the sun's shadow window centred on
 * the ground it looks at, `area` metres a side, and the fog's density times `fog`. Absent (the game's
 * own camera): the window ahead of the eye (sunAt()), SUN_AREA a side, and the map's fog, as ever.
 * `cut`: the spots the scenery is cut open round (render/cut/, 2026-12-20), there while the page
 * asks for the cut-away, even with none filled (its programs are linked from the first frame it is
 * there); absent, never cut, and the cut's programs are not used.
 */
export const overhead: { at?: Vec3; area?: number; fog?: number; cut?: Cut } = {};
