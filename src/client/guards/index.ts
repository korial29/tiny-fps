// The Dictator's guards (issue #1225), in a chunk of their own that the maps they are met on load (kit.ts guarded()): their outfit
// and moves, their halberds' light and sounds, their plates' wear and their wool; and their chief's own, his head, his special attacks and their sounds, in both the maps he
// is met in (led.ts; the user, 2026-12-31).
import type { SceneryShader } from '../render/scenery/types';
import type { Audio } from '../sfx/audio';
import { createHalberds } from '../sfx/halberd';
import type { Halberds } from '../sfx/halberd';
import { chiefAhead, createChief } from '../sfx/halberd/chief';
import { part as chief } from './chief';
import { guard } from './draw';
import { energy } from './energy';
import { createLasers } from './laser/pass';
import { led } from './led';
import { SCARS_GLSL } from './scars';
import { tellDuel } from './specials/clock';
import { specialLights } from './specials/lights';
import { createSpecials } from './specials/pass';
import { WOOL_GLSL } from './wool';

/** Gives them their chief (led.ts). */
export const lead = (): void => led(chief);

/** Their halberds heard and their chief's special attacks, where no caves have a den of their own (play/den.ts). */
const hear = (audio: Audio): Halberds => {
  const halberds = createHalberds(audio, Math.random, createChief(audio));
  return { ...halberds, ahead: () => [...halberds.ahead(), ...chiefAhead(audio)] };
};

/** Their plates' wear and their wool, for a map whose scenery brings no GLSL of its own (Decor.shader). */
const shader: SceneryShader = { glsl: { height: SCARS_GLSL, surface: WOOL_GLSL } };

/** What the rest of the page has of them, reached through `guardsKit` (kit.ts). */
export const part = {
  ...{ hear, guard, shader, tellDuel, specialLights },
  /** Over the finished scene: what their chief's special attacks leave, the blades of their halberds. */
  lasers: energy(createSpecials, createLasers),
};
export type GuardsPart = typeof part;
