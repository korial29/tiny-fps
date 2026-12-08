// Test helper: flies the legs of src/shared/routes/ with a small pilot on test/pilot.ts.
import { dashKeys } from '../src/client/play/input';
import { aim, air, airborne, hanging, hold } from '../src/shared/routes/legs';
import type { Leg } from '../src/shared/routes/legs';
import type { PlayerState } from '../src/shared/types';
import { rollSoon } from '../src/shared/physics/probe';
import { HARD_TICKS, ROLL_LOCK, ROLL_TICKS } from '../src/shared/constants/movement';
import { EV, KEY, MODE } from '../src/shared/types';
import { toward } from './pilot';
import type { Sim } from './pilot';

export * from '../src/shared/routes/legs';
export * from '../src/shared/routes/highline';
export * from '../src/shared/routes/lagoon';
export * from '../src/shared/routes/seraph';

const { FORWARD, JUMP, SPRINT, CROUCH } = KEY;

export interface Flight {
  ok: boolean;
  /** The leg that did not end on its roof: its index, and where the player stood. */
  failed?: { n: number; leg: Leg; at: [number, number, number] };
  /** Seconds flown. */
  seconds: number;
}

/** Flies one leg. */
const fly1 = (s: Sim, l: Leg, soon = false): void => {
  if (l.k === 'go') {
    if (l.dash) {
      s.step(dashKeys(FORWARD | (l.sprint ? SPRINT : 0), FORWARD), toward(s.p.x, s.p.z, ...l.to));
    }
    // Off an edge onto a floor far below, it rolls, as the bots do.
    const [x, z, r] = [l.to[0], l.to[1], l.sprint ? 0.4 : 0.15];
    const roll = (p: PlayerState) =>
      rollSoon(p, s.w, s.kit.jump, soon ? ROLL_LOCK : ROLL_TICKS) ? CROUCH : 0;
    s.until(
      p => Math.hypot(x - p.x, z - p.z) < r,
      p => FORWARD | (l.sprint ? SPRINT : 0) | roll(p),
      p => toward(p.x, p.z, x, z),
      600,
    );
    s.until(p => p.ground, roll, s.p.yaw, 240);
    // A hard landing's stagger (MODE.HARD) is waited out: the next leg starts on its feet.
    s.until(p => p.mode !== MODE.HARD, 0, s.p.yaw, HARD_TICKS + 1);
    return;
  }
  if (l.k === 'slide') {
    s.goTo(l.from[0], l.from[1], { sprint: true, r: 0.4 });
    const [x0, z0] = [s.p.x, s.p.z];
    s.until(
      p => Math.hypot(l.to[0] - p.x, l.to[1] - p.z) < 0.4,
      p => {
        const d = Math.hypot(p.x - x0, p.z - z0);
        return FORWARD | SPRINT | (d >= l.c[0] && d <= l.c[1] ? CROUCH : 0);
      },
      p => toward(p.x, p.z, l.to[0], l.to[1]),
      300,
    );
    s.settle();
    return;
  }
  if (l.k === 'hang') {
    const f = hold();
    let yaw = s.p.yaw;
    s.until(
      p => f.off && p.ground,
      p => {
        const m = hanging(l, f, p);
        yaw = m.yaw;
        return m.keys;
      },
      () => yaw,
      600,
    );
    return;
  }
  if (l.k === 'climb') {
    // To the wall's foot, then into the wall facing the top, up it and over (the xenomorph's).
    s.goTo(l.at[0], l.at[1], { sprint: true, r: 0.4 });
    s.until(
      p => p.ground && p.y > l.y - 0.3,
      FORWARD | SPRINT,
      p => toward(p.x, p.z, l.to[0], l.to[1]),
      60 * 20,
    );
    s.settle();
    return;
  }
  const keys = FORWARD | (l.sprint ? SPRINT : 0);
  s.goTo(l.at[0], l.at[1], { sprint: l.sprint, r: 0.2 });
  // A big drop's hard landing allows no jump, nor a roll's first ticks: waited out at the take-off.
  s.until(
    p => p.mode !== MODE.HARD && (p.mode !== MODE.ROLL || p.t >= ROLL_LOCK),
    keys,
    s.p.yaw,
    60,
  );
  const f = air();
  s.until(
    p => f.k >= 0 && p.ground,
    p => {
      if (f.k < 0) {
        f.k = 0;
        return keys | JUMP;
      }
      const m = airborne(l, f, p);
      // A big drop is rolled out of, as the bots do.
      const roll = rollSoon(p, s.w, s.kit.jump, soon ? ROLL_LOCK : ROLL_TICKS) ? CROUCH : 0;
      return (m.dash ? dashKeys(keys, FORWARD) : keys) | (m.jump ? JUMP : 0) | roll;
    },
    p => toward(p.x, p.z, ...aim(l, f)),
    300,
  );
};

/**
 * Flies the legs from where the player stands, and stops at the first that does not end standing on
 * its roof (or that fell to the kill floor). `onLeg` hears each leg's length in steps.
 */
export const fly = (
  s: Sim,
  legs: Leg[],
  onLeg?: (n: number, leg: Leg, steps: number) => void,
): Flight => {
  const start = s.inputs.length;
  const seconds = () => (s.inputs.length - start) / 60;
  for (const [n, l] of legs.entries()) {
    s.ev &= ~EV.RESPAWN;
    const before = s.inputs.length;
    // A roll onto a roof the way jumps off soon after may end in that jump (ROLL_LOCK).
    fly1(
      s,
      l,
      [1, 2].some(k => legs[n + k]?.k === 'leap'),
    );
    onLeg?.(n, l, s.inputs.length - before);
    // A roof's trims stand 12 cm proud: within 20 cm of the roof is on it.
    if (s.ev & EV.RESPAWN || !s.p.ground || Math.abs(s.p.y - l.y) > 0.2) {
      return { ok: false, failed: { n, leg: l, at: [s.p.x, s.p.y, s.p.z] }, seconds: seconds() };
    }
  }
  return { ok: true, seconds: seconds() };
};
