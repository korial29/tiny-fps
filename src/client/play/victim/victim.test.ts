import { describe, expect, it } from 'vitest';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { LOCK_TICKS } from '../../../shared/constants/blade';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { VICTIM_BLEND, createVictimCam, killerOf, lookAt } from './victim';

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

// The user, 2026-12-12: friends online were glory killed and never saw it. Each glory kill one
// suffers, of every kind, turns his own eyes to his killer.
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

  it('turns his eyes to a killer behind him over the blend, holds, and gives them back after', () => {
    const cam = createVictimCam();
    const me = at(2, { lock: GLORY_TICKS, foe: 1 });
    // Behind him (+z with his look at -z), taller than his knees: his eyes go round to it.
    const xeno = at(1, { lock: GLORY_TICKS, foe: 2, z: 1 });
    const [yaw] = lookAt(me, xeno);
    expect(Math.abs(Math.abs(yaw) - Math.PI)).toBeLessThan(1e-6);
    const dt = 1 / 60;
    let v = cam.frame(me, xeno, 0, 0, dt);
    expect(v.k).toBeGreaterThan(0);
    expect(v.k).toBeLessThan(1);
    for (let t = 0; t < VICTIM_BLEND; t += dt) {
      v = cam.frame(me, xeno, 0, 0, dt);
    }
    expect(v.k).toBe(1);
    expect(Math.abs(Math.cos(v.yaw) + 1)).toBeLessThan(1e-6);
    for (let t = 0; t < VICTIM_BLEND + dt; t += dt) {
      v = cam.frame({ ...me, lock: 0, down: 80 }, undefined, 0.3, -0.1, dt);
    }
    expect(v).toEqual({ yaw: 0.3, pitch: -0.1, k: 0 });
  });

  it('looks level at a crawler on his face, at its eyes at a man', () => {
    const me = at(2);
    expect(lookAt(me, at(1, { z: -0.45 }))[1]).toBe(0);
    expect(lookAt(me, at(3, { z: -2, y: 1 }))[1]).toBeGreaterThan(0.3);
  });
});
