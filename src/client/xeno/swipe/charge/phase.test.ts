import { beforeAll, expect, it, vi } from 'vitest';
import { keyOf, MATRIX, worsts } from '../../../pose/report/matrix';
import { load, play } from '../../../pose/report/run';
import type * as Life from '../../../ready/life';

// The ready idle's clock moved on by `v`: the strike comes in at another moment of its sways and looks.
const phase = vi.hoisted(() => ({ v: 0 }));
vi.mock('../../../ready/life', async original => {
  const life = await original<typeof Life>();
  const paced: typeof life.paced = (t, st) => life.paced(t, st) + phase.v;
  return { ...life, paced };
});

beforeAll(load);

// The worst of 60 phases (2026-12-23): the left knee 4.7 cm in under the turned hips at 0, 17.42 and
// 32.83; the left forearm wrung at 3.35 and 14.74; the left elbow bent backwards at 15.41.
it.each([0, 3.35, 14.74, 15.41, 17.42, 32.83])(
  'keeps every joint in range through a charge over the ready idle at %f s',
  v => {
    phase.v = v;
    expect(worsts(play(MATRIX.find(c => keyOf(c) === 'xeno clawcharge kit')!))).toEqual({});
  },
);
