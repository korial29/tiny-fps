// The ninja's charged throw (the user, 2026-12-10, issue #693): a tap throws a bomb at NADE_SPEED,
// held it charges to BOMB_FLING over BOMB_CHARGE ticks, and the smoke bomb charges the same way
// (shared/ninja/throw.ts). The hold, the let-go and the whip run in `charge`, `burst` and `cool`, so
// the host and the predicting client must agree on them tick by tick; the bomb's speed comes from
// the charge. The harness is test/arms.ts, on ROOFTOPS.
import { describe, expect, it } from 'vitest';
import { NADE_SPEED } from '../../shared/constants/guns';
import { STRIKE, step } from '../../shared/gun';
import { ROLE, kitOf } from '../../shared/kit';
import { ROOFTOPS } from '../../shared/map';
import {
  BOMBS,
  BOMB_CHARGE,
  BOMB_FLING,
  BOMB_HAND,
  BOMB_RELOAD,
  BOMB_WIND,
  SMOKES,
} from '../../shared/ninja/constants';
import { cockOf } from '../../shared/ninja/throw';
import { spawn } from '../../shared/physics';
import { lob, toss } from '../../shared/plasma';
import { KEY } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import { LAGS, race } from '../../../test/arms';

const { FIRE, SPECIAL, RIFLE } = KEY;

/** His bombs and smoke bombs, as the rack gives them. */
const ARMED: Partial<PlayerState> = { rifle: BOMBS, clip: BOMB_HAND, nades: SMOKES, wield: false };

/** `n` steps of `keys`, the look a little up so the bombs fly an arc. */
const put = (n: number, keys: number) =>
  Array.from({ length: n }, () => ({ keys, yaw: 0.3, pitch: 0.25 }));

/** Ticks held from the click: a tap, half the charge, all of it. */
const HALF = Math.round((cockOf(0) + BOMB_CHARGE) / 2);
const STEPS = [
  ...put(3, RIFLE),
  // A tap.
  ...put(1, RIFLE | FIRE),
  ...put(30 + BOMB_RELOAD, RIFLE),
  // Half a charge.
  ...put(HALF, RIFLE | FIRE),
  ...put(30 + BOMB_RELOAD, RIFLE),
  // A full charge, held past it.
  ...put(BOMB_CHARGE + 20, RIFLE | FIRE),
  ...put(30 + BOMB_RELOAD, RIFLE),
  // A smoke bomb held to the full.
  ...put(BOMB_CHARGE + 20, RIFLE | SPECIAL),
  ...put(60, RIFLE),
];

describe('the ninja’s charged throw of his bombs', () => {
  it('agrees with the host exactly through a tap, half and full charges and a smoke bomb, under every lag', () => {
    for (const [name, lag] of LAGS) {
      const r = race(lag, STEPS, 0, [], [], true, { role: ROLE.NINJA, arm: ARMED, def: ROOFTOPS });
      expect([r.worst, r.end, r.final, r.differing], `${name} lag`).toEqual([0, 0, 0, []]);
      expect(r.lastDiffering, `${name} lag`).toEqual([]);
      expect(r.lobs, `${name} lag`).toBe(4);
    }
  }, 60_000);

  it('throws a tap at NADE_SPEED and a full charge at BOMB_FLING, which flies further', () => {
    const w = build(ROOFTOPS);
    const kit = kitOf(ROLE.NINJA, ROOFTOPS);
    const p: PlayerState = { ...spawn(0, w, 0, 0), hp: kit.hp, ...ARMED };
    const thrown: { v: number; far: number; at: number }[] = [];
    STEPS.forEach((i, k) => {
      if (step(p, { ...i, seq: k }, w, 0, true, [], kit) !== STRIKE.NADE) {
        return;
      }
      const b = lob(p);
      const v = b.v!;
      for (let t = 0; t < 600 && !b.burst; t++) {
        toss(w, b, []);
      }
      thrown.push({ v, far: Math.hypot(b.x - p.x, b.z - p.z), at: k });
    });
    const [tap, half, full, smoke] = thrown;
    expect(thrown.length).toBe(4);
    expect([tap.v, full.v, smoke.v]).toEqual([NADE_SPEED, BOMB_FLING, BOMB_FLING]);
    expect(half.v).toBeGreaterThan(NADE_SPEED);
    expect(half.v).toBeLessThan(BOMB_FLING);
    expect(full.far).toBeGreaterThan(tap.far);
    // The tap leaves at the end of the wind-up, as before the charge.
    expect(tap.at).toBe(3 + BOMB_WIND);
  });
});
