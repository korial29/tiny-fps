import { describe, expect, it } from 'vitest';
import type { Runner } from '../soldier/types';
import { createSession } from './state';
import { createTrial } from './trial';

describe('frames drawn to be timed', () => {
  it('leave the session as it was: its runners, its clock, its visions', () => {
    const S = createSession();
    const book = new Map([[3, {} as Runner]]);
    Object.assign(S, { runners: book, clock: 12, seeing: true, hunterMode: 2, keen: true });
    const was = { ...S };
    createTrial(S)(() => {
      expect([S.runners.size, S.seeing, S.hunterMode, S.keen, S.trying]).toEqual([
        0,
        false,
        0,
        false,
        true,
      ]);
      S.runners.set(250, {} as Runner);
      S.clock = 99;
    });
    expect({ ...S }).toEqual(was);
    expect(S.runners).toBe(book);
    expect(book.size).toBe(1);
  });

  it('do so even when a frame throws', () => {
    const S = createSession();
    expect(() =>
      createTrial(S)(() => {
        throw new Error('lost');
      }),
    ).toThrow('lost');
    expect(S.trying).toBe(false);
  });
});
