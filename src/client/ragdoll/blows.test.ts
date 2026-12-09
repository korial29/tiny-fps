import { describe, expect, it, vi } from 'vitest';
import { FRAG } from '../../shared/protocol/text';
import { JOINT as J, rest, solve } from '../rig';
import type { Vec3 } from '../mesh';
import { FALL } from '../../shared/types';
import { felled } from '../../shared/gun/maths';
import { BLOW, blowOf, strike, take, tell, wayOf } from './blows';
import { THROWN } from './data';
import { ragdoll } from './create';

describe('blows', () => {
  it('throws the head along the hit', () => {
    const s = solve(rest([0, 1, 0], 0, 0));
    const r = ragdoll(
      s,
      s.pos.map(() => [0, 0, 0] as Vec3),
      [0, 0, 0],
    );
    const v0 = r.v[J.HEAD][0];
    strike(r, [1, 0, 0], BLOW.LASER);
    expect(r.v[J.HEAD][0]).toBeGreaterThan(v0 + 4);
  });

  it('picks the throw by weapon', () => {
    expect(blowOf(FRAG.GUN, true)).toBe(BLOW.LASER);
    expect(blowOf(FRAG.FLAK, false)).toBe(BLOW.FLAK);
  });

  const still = () => {
    const s = solve(rest([0, 1, 0], 0, 0));
    return ragdoll(
      s,
      s.pos.map(() => [0, 0, 0] as Vec3),
      [0, 0, 0],
    );
  };

  it('throws the body away from the shooter, harder for a heavier gun', () => {
    // The shooter at the origin, the victim 5 m off along +x and -z: the hit goes that way.
    const way = wayOf(felled(FALL.SHOT, 3, -4));
    expect(way[0]).toBeCloseTo(0.6, 1);
    expect(way[2]).toBeCloseTo(-0.8, 1);
    const along = (how: number, rifle: boolean) => {
      const r = still();
      strike(r, way, blowOf(how, rifle)!);
      return r.v[J.CHEST][0] * way[0] + r.v[J.CHEST][2] * way[2];
    };
    const [pistol, laser, flak, rocket] = [
      along(FRAG.GUN, false),
      along(FRAG.GUN, true),
      along(FRAG.FLAK, false),
      along(FRAG.ROCKET, false),
    ];
    expect(pistol).toBeGreaterThan(0);
    expect(laser).toBeGreaterThan(pistol);
    expect(flak).toBeGreaterThan(laser);
    expect(rocket).toBeGreaterThan(flak);
  });

  it('keeps every joint under THROWN, whatever the body moved at', () => {
    const r = still();
    r.v.forEach(v => (v[0] = 11));
    strike(r, [1, 0, 0], BLOW.ROCKET, 2);
    for (const v of r.v) {
      expect(Math.hypot(...v)).toBeLessThanOrEqual(THROWN + 1e-9);
    }
  });

  it('forgets a frag after the wait', () => {
    const now = vi.spyOn(performance, 'now');
    now.mockReturnValue(1000);
    tell(7, FRAG.FLAK, false);
    now.mockReturnValue(5000);
    expect(take(7)).toBeUndefined();
    now.mockReturnValue(1000);
    tell(8, FRAG.FLAK, false);
    expect(take(8)).toBe(BLOW.FLAK);
    now.mockRestore();
  });
});
