// Who plays the caves' scenes (docs/CAVES.md "Scenes"), by the scene's kind.
import type { SceneDef } from '../../../shared/caves/types';
import type { World } from '../../../shared/world';
import { createCeiling } from './ceiling';
import { createLatched } from './latched';
import { createLeave } from './leave';
import { createThreat } from './threat';
import type { Act } from './types';

const CAST: { readonly [K in SceneDef['kind']]: (world: World) => Act } = {
  latched: createLatched,
  ceiling: createCeiling,
  threat: createThreat,
  leave: createLeave,
};

export const castOf = (scene: SceneDef, world: World): Act => CAST[scene.kind](world);
