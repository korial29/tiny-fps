import { describe, expect, it } from 'vitest';
import type { PlayerState } from '../../shared/types';
import { HUMAN } from '../pose/report/data';
import { measure } from '../pose/report/angles';
import { rest, solve } from '../rig';
import { VIEW } from './data/view';
import { archer } from './pose';
import { bowView } from './view';

const [lo, hi] = HUMAN.forearm.pronate;

/** The draw (right) forearm's turn on the solved pose, degrees, as pose-report reads it. */
const turnOf = (q: ReturnType<typeof rest>) =>
  measure(solve(q)).find(r => r.joint == 'forearm.R' && r.dof == 'pronate')!.deg;

describe('the yumi draw hand forearm', () => {
  it('stays within the human turn in the own view at rest', () => {
    const q = rest();
    const me = { charge: 0, mag: 1 } as PlayerState;
    bowView(q, me, [0, 1.6, 0], x => x, [0, 0, VIEW.zero], 1, 10, [0, 0]);
    const deg = turnOf(q);
    expect(deg).toBeGreaterThanOrEqual(lo);
    expect(deg).toBeLessThanOrEqual(hi);
  });

  it.each([
    ['level', 0],
    ['30 degrees down', (-30 * Math.PI) / 180],
    ['30 degrees up', (30 * Math.PI) / 180],
  ])('stays within the human turn at full draw aimed %s in third person', (_, pitch) => {
    const from = rest();
    const { pose } = archer(from, solve(from), 0, pitch, 1, 1, true);
    const deg = turnOf(pose);
    expect(deg).toBeGreaterThanOrEqual(lo);
    expect(deg).toBeLessThanOrEqual(hi);
  });
});
