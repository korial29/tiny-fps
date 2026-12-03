import { describe, expect, it, vi } from 'vitest';
import { FRAG } from '../../shared/protocol/text';
import { JOINT as J, rest, solve } from '../rig';
import type { Vec3 } from '../mesh';
import { BLOW, blowOf, strike, take, tell } from './blows';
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
