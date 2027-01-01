// The night fort's weak spots, the wall of eggs of the caves or an uprising's relays then its gate, on the shots page (Fly.weak), as a match hands them to the scenery
// (CtfScene.weak): all whole but `blows` taken by each, or broken from `after` seconds on; `pulse` holds
// the blink's clock (client/fort/weak/) at a share of its period, 0.5 its top.
import { FORT } from '../src/shared/fort/level';
import type { WorldDef } from '../src/shared/world';
import type { Fly } from './shots-types';

/** The blink's period (s), BLINK of client/fort/weak/data.ts: not imported, an older commit under --ref has none. */
const PERIOD = 2.5;
/** The heart of the caves' eggs, BEAT of client/caves/eggs/data.ts, likewise. */
const HEART = 1.5;
/** The frame's clock (ms): held at the share `pulse` of the blink's period when the camera asks for one. */
export const blinkAt = (weak: Fly['weak'], now: number, caves = false): number => {
  const period = 1000 * (caves ? HEART : PERIOD);
  return weak?.pulse === undefined ? now : period * (Math.floor(now / period) + weak.pulse);
};

export const weakOf = (weak: Fly['weak'], elapsed: number, def: WorldDef = FORT) => {
  const revolt = def.revolt && [...def.revolt.relays.map(r => r.box), def.revolt.gate];
  const spots = (revolt ?? def.caves?.wall?.eggs ?? FORT.fort?.weak ?? []).map((w, k) => ({
    weak: w,
    blows: weak?.blows?.[k] ?? 0,
    open:
      (weak?.open === true || (weak?.open || []).includes(k)) &&
      !(weak?.after !== undefined && elapsed < weak.after),
  }));
  return { spots, told: [] };
};
