// The Dreadnought's yard (docs/DREADNOUGHT.md; the user, 2026-12-25), a chunk of its own that Highline's
// scenery loads on the map with WorldDef.yard: the hangar and its gantry, the covers, the fences and
// floodlights, the crane, the pad, the floor's paint and tracks. Everything is static, built once with the
// city: large faces on the city's whole program, small pieces on the simple one (render/detail/). Its
// places are shared/yard/data.ts's.
import { PAINTS } from '../../shared/yard/data';
import type { Vec3 } from '../mesh';
import { tiers } from '../render/detail/tiers';
import { covers } from './covers';
import { hangar } from './hangar';
import type { Shop } from './kit';
import { marks } from './marks';
import { around } from './sky';
import { walls } from './walls';

export { createBattle } from '../boss/dread/battle';

/** The yard's pieces in the palette `pal`: those on the city's whole program, those on the simple one. */
export const yard = (pal: Vec3[]): Pick<Shop, 'full' | 'flat'> => {
  const keys = pal.map(String);
  const s: Shop = {
    full: tiers(),
    flat: tiers(),
    slot: p => (p === 'plain' ? 0 : Math.max(0, keys.indexOf(String(PAINTS[p])))),
  };
  hangar(s);
  covers(s);
  walls(s);
  marks(s);
  around(s);
  return s;
};
