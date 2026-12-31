// The Dictator's guards (issue #1225), in a chunk of their own that the maps they are met on load (kit.ts guarded()): their outfit
// and moves, their halberds' light and sounds, their plates' wear and their wool. Their chief comes with the caves (led.ts).
import type { SceneryShader } from '../render/scenery/types';
import { createHalberds } from '../sfx/halberd';
import { guard } from './draw';
import { createLasers } from './laser/pass';
import { SCARS_GLSL } from './scars';
import { WOOL_GLSL } from './wool';

/** Their plates' wear and their wool, for a map whose scenery brings no GLSL of its own (Decor.shader). */
const shader: SceneryShader = { glsl: { height: SCARS_GLSL, surface: WOOL_GLSL } };

/** What the rest of the page has of them, reached through `guardsKit` (kit.ts). */
export const part = { createHalberds, guard, lasers: createLasers, shader };
export type GuardsPart = typeof part;
