// The prediction against the room with the ninja's throws (the user, 2026-12-03): a click winds a
// throw up and the projectile leaves at its end (shared/ninja/throw.ts). The wind-up runs in
// `charge` and `burst`, so the host and the predicting client must agree on them tick by tick,
// through a release, a wind-up dropped by a swap and a held stream of shuriken. The harness is
// test/arms.ts, on ROOFTOPS.
import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import {
  ARROWS,
  BOMBS,
  BOMB_HAND,
  BOMB_RELOAD,
  SHURIKEN_HAND,
  SHURIKEN_MAX,
  SMOKES,
} from '../../shared/ninja/constants';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { LAGS, race } from '../../../test/arms';

const { FIRE, SPECIAL, RAIL, RIFLE, FISTS } = KEY;

/** All four of his weapons, as the racks give them. */
const ARMED: Partial<PlayerState> = {
  ammo: ARROWS,
  mag: 1,
  rail: 0,
  cap: 1,
  rifle: BOMBS,
  clip: BOMB_HAND,
  nades: SMOKES,
  side: SHURIKEN_MAX,
  sideMag: SHURIKEN_HAND,
  wield: false,
};

/** `n` steps of `keys`, the look turning a little each step so the release's aim is its own. */
const put = (n: number, keys: (k: number) => number) =>
  Array.from({ length: n }, (_, k) => ({ keys: keys(k), yaw: 0.3 + k * 0.01, pitch: 0.1 }));

describe('prediction against the room with the ninja’s throws', () => {
  it('agrees with the host exactly through wind-ups, releases, a swap that drops one and a held stream, under every lag', () => {
    // Standing at the spawn, nobody about.
    const steps = [
      // A bomb: one click, then the wind-up and its release with FIRE let go, and the next in hand.
      ...put(3, () => RIFLE),
      ...put(1, () => RIFLE | FIRE),
      ...put(30 + BOMB_RELOAD, () => RIFLE),
      // One more, FIRE held: it charges (the user, 2026-12-10) and leaves once FIRE is let go.
      ...put(2 * 60, () => RIFLE | FIRE),
      ...put(BOMB_RELOAD, () => RIFLE),
      // A bomb dropped by a swap to the kusarigama four ticks into its wind-up.
      ...put(4, () => RIFLE | FIRE),
      ...put(5, () => RAIL),
      // The kusarigama: two sweeps and part of a third, which the hook cuts short; FIRE held on until
      // the sickle whirls again and SPECIAL until the hook flies again; a sweep dropped by a swap.
      ...put(110, () => RAIL | FIRE),
      ...put(1, () => RAIL | SPECIAL),
      ...put(100, () => RAIL | FIRE),
      ...put(50, () => RAIL | SPECIAL),
      ...put(80, () => RAIL),
      ...put(1, () => RAIL | FIRE),
      ...put(4, () => RAIL),
      ...put(3, () => RIFLE),
      // A smoke bomb, and one dropped by a swap to the shuriken.
      ...put(1, () => RIFLE | SPECIAL),
      ...put(80, () => RIFLE),
      ...put(1, () => RIFLE | SPECIAL),
      ...put(4, () => RIFLE),
      // A held stream of shuriken, a fan on G, then one dropped by the swap to the bombs.
      ...put(40, () => FISTS | FIRE),
      ...put(10, () => FISTS),
      ...put(1, () => FISTS | SPECIAL),
      ...put(30, () => FISTS),
      ...put(3, () => FISTS | FIRE),
      ...put(20, () => RIFLE),
    ];
    for (const [name, lag] of LAGS) {
      const r = race(lag, steps, 0, [], [], true, { role: ROLE.NINJA, arm: ARMED, def: ROOFTOPS });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
      // The chain twice, a stream of six (40 ticks held: the first wind-up starts on
      // tick 0 and takes SHURIKEN_WIND, the next ones on ticks 10, 16, … 34 take SHURIKEN_STREAM;
      // the last is released after FIRE is let go) and a fan of three; two bombs and one smoke bomb. The
      // dropped ones throw nothing.
      expect([r.shots, r.lobs], `${name} lag`).toEqual([2 + 6 + 3, 2 + 1]);
    }
  }, 60_000);
});
