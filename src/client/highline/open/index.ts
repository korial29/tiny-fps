// The dressing of an open tactics map (WorldDef.open, the user, 2026-12-22), drawn only over its
// brushes: its ramps, edges, greenery, props and paint, from its plan. Town (../town.ts) draws it as
// Highline's own detail.
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Tiers } from '../../render/detail/tiers';
import { tiers } from '../../render/detail/tiers';
import { plant } from '../plant';
import { edging } from './edges';
import { floors } from './floors';
import { greens } from './green';
import { marks } from './marks';
import { props } from './props';
import { ramps } from './ramps';

/** The dressing of `world`, drawn as `drawn` (city()) in the palette `pal`: its floors, then what is on the full program and on the simple one. */
export const openDress = (
  world: World,
  drawn: World,
  pal: Vec3[],
): { ground: number[]; full: Tiers; flat: Tiers } => {
  const open = world.def.open!;
  const { floor } = world.def;
  const ground: number[] = [];
  const [full, flat] = [tiers(), tiers()];
  const code = (tint?: Vec3) => 2 * Math.max(0, pal.map(String).indexOf(`${tint}`));
  const map = drawn.def.brushes.slice(0, world.def.brushes.length);
  const [trim, paint] = [code(open.tints.trim), code(open.tints.paint)];
  floors(open, ground, code, code(open.tints.wall));
  ramps(open, ground, code(open.tints.deck), trim);
  edging(open, full, flat, trim);
  marks(open, full.bare);
  for (const c of open.clumps) {
    greens(full.base, c, open.ground + c.h);
    props(c, open.ground + c.h, full, flat, paint);
  }
  // The building's own boxes stay out: only the clumps' casings are plant here.
  plant(map, map, floor, flat);
  return { ground, full, flat };
};
