// The night fort's searchlights, or another map's (WorldDef.fort), on the shots page (Fly.lamps), as the game draws them: the host's own
// lamps (shared/infiltration/lamps.ts) run `t` seconds along their ways, `out` those shot out.
import { TICK_HZ } from '../src/shared/constants/core';
import { Lamp } from '../src/shared/infiltration/lamps';
import { poolsAt } from '../src/shared/infiltration/pools';
import type { Pool } from '../src/shared/infiltration/pools';
import type { FortDef, SneakState } from '../src/shared/infiltration/types';
import type { Fly } from './shots-types';

export const poolsOf = (
  lamps: Fly['lamps'],
  fort: FortDef | undefined,
  elapsed: number,
): Pool[] | undefined => {
  if (!lamps || !fort) {
    return undefined;
  }
  const at = (lamps.t + elapsed) * TICK_HZ;
  const all = (fort.searchlights ?? []).map((s, k) => new Lamp(s, k));
  const wire = () => ({ lamps: all.map(l => l.wire()) }) as SneakState;
  const n = Math.floor(at + 1e-6);
  for (let i = 0; i < n; i++) {
    all.forEach(l => l.tick(true, undefined, fort.start));
  }
  const a = wire();
  all.forEach(l => l.tick(true, undefined, fort.start));
  return poolsAt(fort, a, wire(), at - n).map((p, k) => ({
    ...p,
    lit: !lamps.out?.includes(k),
  }));
};
