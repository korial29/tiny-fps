// The landing's first barges wait for the player's first input (room/assault.ts waits(); the user, 2026-12-31).
import { describe, expect, it, vi } from 'vitest';
import { STEPS } from '../../hud/loading';
import type { Match } from '../state';
import { simulate } from './simulate';

const setup = (assault: object | undefined, step: number, played: boolean, t = 0) => {
  const send = vi.fn();
  const s = {
    ...{ step, played, acc: 0, last: 0, ready: true, open: true, displayed: undefined },
    world: { def: { assault } },
    predictor: {
      ...{ me: () => undefined, piloting: () => undefined, follow: () => {} },
      landing: () => t,
      step: () => ({ seq: 0, keys: 0, yaw: 0, pitch: 0 }),
    },
    ctl: { take: () => 0, track: () => {}, yaw: 0, pitch: 0 },
    ws: { send },
    parts: { combat: { step: () => {} } },
  } as unknown as Match;
  simulate(s, 40);
  return send.mock.calls.length > 0;
};

describe('the first input', () => {
  it('waits on the landing for the loading bar, then for the game entered', () => {
    expect(setup({}, STEPS.length - 1, false)).toBe(false);
    expect(setup({}, STEPS.length - 1, true)).toBe(false);
    expect(setup({}, STEPS.length, false)).toBe(false);
    expect(setup({}, STEPS.length, true)).toBe(true);
  });

  it('waits no more once the barges are on their way, nor on another map', () => {
    expect(setup({}, STEPS.length, false, 5)).toBe(true);
    expect(setup(undefined, 0, false)).toBe(true);
  });
});
