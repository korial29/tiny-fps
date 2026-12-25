// The Dictator's palace's scenery (shared/palace/), loaded with its own chunk when a boss match
// starts there: its brushes bevelled, the hall's columns, throne, banners and gates, the stands and
// their crowd, and the volcano round it. Nothing else imports these meshes.
import { TINT } from '../../shared/palace/layout';
import type { WorldDef } from '../../shared/world';
import { build } from '../../shared/world';
import { createShell } from '../boss/shell/shell';
import { warmShell } from '../boss/shell/stone';
import { createStorm } from '../boss/storm/storm';
import { bevel } from '../highline/bevel';
import { palette } from '../render/level';
import type { Decor } from '../render/scene';
import { CROWD_GLSL } from './crowd';
import { dress } from './dress';
import { hall } from './hall';
import { lightOf } from '../shape/textured';
import { land } from './land';
import { rounds } from './rounds';
import { stair } from './stair';
import { stands } from './stands';
import { throne } from './throne';

/** The scenery, a part at a time, a yield between two (tasks.ts drive()). */
export default function* (def: WorldDef): Generator<undefined, Decor, undefined> {
  const world = build(def);
  const pal = palette(world);
  const [steel, red, stone, iron, ...old] = [
    TINT.steel,
    TINT.red,
    TINT.floor,
    TINT.dark,
    TINT.old,
    TINT.worn,
    TINT.damp,
  ].map(t => lightOf(pal, t));
  // The brushes, their open edges chamfered as Highline's are (highline/bevel.ts).
  const v = bevel(world, pal);
  yield;
  hall(v, red);
  throne(v, red);
  rounds(v, stone, steel, red, iron);
  dress(v, red);
  stair(v, red, old);
  yield;
  stands(v, steel, red);
  yield;
  land(v, steel);
  yield;
  // The Dictator's shell for his last phase: its stones, their splinters and the loose rocks.
  yield* warmShell(old);
  return { land: v, sky: [], crowd: CROWD_GLSL, storm: createStorm, shell: createShell };
}
