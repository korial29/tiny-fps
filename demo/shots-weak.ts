// The night fort's weak spots, or another map's (WorldDef.fort), on the shots page (Fly.weak), as a match hands them to the scenery
// (CtfScene.weak): all whole but `blows` taken by each, or broken from `after` seconds on; `pulse` holds
// the blink's clock (client/fort/weak/) at a share of its period, 0.5 its top.
import type { FortDef } from '../src/shared/infiltration/types';
import type { Fly } from './shots-types';

/** The blink's period (s), BLINK of client/fort/weak/data.ts: not imported, an older commit under --ref has none. */
const PERIOD = 2.5;
/** The frame's clock (ms): held at the share `pulse` of the blink's period when the camera asks for one. */
export const blinkAt = (weak: Fly['weak'], now: number): number =>
  weak?.pulse === undefined ? now : 1000 * PERIOD * (Math.floor(now / 1000 / PERIOD) + weak.pulse);

export const weakOf = (weak: Fly['weak'], fort: FortDef | undefined, elapsed: number) => {
  const spots = (fort?.weak ?? []).map((w, k) => ({
    weak: w,
    blows: weak?.blows?.[k] ?? 0,
    open: !!weak?.open && !(weak.after !== undefined && elapsed < weak.after),
  }));
  return { spots, told: [] };
};
