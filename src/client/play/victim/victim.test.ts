import { describe, expect, it } from 'vitest';
import { LOCK_TICKS } from '../../../shared/constants/blade';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { killerOf, victimShot } from './victim';

const at = (id: number, over: Partial<PlayerState> = {}): PlayerState =>
  ({
    ...STILL,
    id,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: 0,
    ground: true,
    ...over,
  }) as PlayerState;
/** Player 1 is a xenomorph (or a crawler: of its side), the others are not. */
const beast = (id: number) => id === 1;

// The user, 2026-12-12: friends online were glory killed and never saw it; then, not in their own
// eyes. Each glory kill one suffers goes to the kill camera, from outside, for its whole length.
describe('the victim of a glory kill', () => {
  it('knows his killer in a feast, a latch and an execution, not in a saber lock nor as the killer', () => {
    const prey = at(2, { lock: GLORY_TICKS, foe: 1 });
    const xeno = at(1, { lock: GLORY_TICKS, foe: 2, z: -1 });
    expect(killerOf(prey, [xeno], beast)).toBe(xeno);
    expect(killerOf(xeno, [prey], beast)).toBeUndefined();
    // An execution, by a man on a man, or by a man on a xenomorph.
    const cut = at(3, { lock: EXEC.TICKS, foe: 2, exec: EXEC.KILLER });
    const cutDown = at(2, { lock: EXEC.TICKS, foe: 3, exec: EXEC.VICTIM });
    expect(killerOf(cutDown, [cut], beast)).toBe(cut);
    expect(killerOf(cut, [cutDown], beast)).toBeUndefined();
    const xenoCut = at(1, { lock: EXEC.TICKS, foe: 3, exec: EXEC.VICTIM });
    expect(killerOf(xenoCut, [{ ...cut, foe: 1 }], beast)).toEqual({ ...cut, foe: 1 });
    // A saber lock, two men: no glory kill.
    const a = at(2, { lock: LOCK_TICKS, foe: 3 });
    expect(killerOf(a, [at(3, { lock: LOCK_TICKS, foe: 2 })], beast)).toBeUndefined();
    // Down, or the other no longer locked with him: over.
    expect(killerOf({ ...prey, down: 50 }, [xeno], beast)).toBeUndefined();
    expect(killerOf(prey, [{ ...xeno, lock: 0 }], beast)).toBeUndefined();
  });

  it("shoots the two from the killer's side while it lasts, and gives the eyes back after", () => {
    const me = at(2, { lock: GLORY_TICKS, foe: 1, x: 4, z: 2 });
    const xeno = at(1, { lock: GLORY_TICKS, foe: 2, x: 4, z: 1, yaw: Math.PI });
    expect(victimShot(me, killerOf(me, [xeno], beast))).toEqual({
      pair: [
        [4, 0, 1],
        [4, 0, 2],
      ],
      yaw: Math.PI,
    });
    const down = { ...me, lock: 0, down: 80 };
    expect(victimShot(down, killerOf(down, [xeno], beast))).toBeUndefined();
  });
});
