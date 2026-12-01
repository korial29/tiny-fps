// The flak shotgun's triggers (the user, 2026-12-01), run by gun.ts's step() with it in hand, on the
// host and in the client's prediction alike. No DOM, no Node API.
import { FLAK_COOL, FLAK_PELLETS, FLAK_SHARDS } from './constants';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';

/** What the flak shotgun fired on a step: nothing, one barrel of shards, or both barrels' pellets. */
export const FIRED = { NONE: 0, SHARDS: 1, PELLETS: 2 } as const;
export type Fired = (typeof FIRED)[keyof typeof FIRED];

/** How many balls a shot of `fired` with `shells` shells puts in the air: the shots it counts. */
export const ballsOf = (fired: Fired, shells: number): number =>
  fired === FIRED.SHARDS ? FLAK_SHARDS : fired === FIRED.PELLETS ? shells * FLAK_PELLETS : 0;

/**
 * One step of the flak shotgun in hand, past the reload (gun.ts swaps its shells): with a shell in
 * a barrel, the hands free and no `cool` left, SPECIAL fires every loaded barrel at once (pellets),
 * else a held FIRE one barrel (shards), again each FLAK_COOL ticks while held. A shot spends its
 * shells from the barrels and the carried count, puts them in `power`, and counts each ball it
 * throws in `shots`: the balls are named by the last of them (flak/shells.ts).
 */
export const pull = (p: PlayerState, i: Input, busy: boolean): Fired => {
  const shells = p.shells ?? 0;
  if (busy || p.reload || p.cool || !shells) {
    return FIRED.NONE;
  }
  const fired =
    i.keys & KEY.SPECIAL ? FIRED.PELLETS : i.keys & KEY.FIRE ? FIRED.SHARDS : FIRED.NONE;
  if (fired === FIRED.NONE) {
    return fired;
  }
  const n = fired === FIRED.PELLETS ? shells : 1;
  p.shells = shells - n;
  p.flak = (p.flak ?? 0) - n;
  p.power = n;
  p.cool = FLAK_COOL;
  p.shots = (p.shots + ballsOf(fired, n)) & 255;
  return fired;
};
