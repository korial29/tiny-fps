// Who plays the caves' scenes (docs/CAVES.md "Scenes"), by the scene's kind.
import type { SceneDef } from '../../../shared/caves/types';
import type { World } from '../../../shared/world';
import { createBlast } from './blast';
import { createCeiling } from './ceiling';
import { createEscape } from './escape';
import { createLatched } from './latched';
import { createLeave } from './leave';
import type { Act } from './types';

const CAST: { readonly [K in SceneDef['kind']]: (world: World) => Act } = {
  latched: createLatched,
  ceiling: createCeiling,
  threat: createBlast,
  escape: createEscape,
  leave: createLeave,
};

export const castOf = (scene: SceneDef, world: World): Act => CAST[scene.kind](world);
