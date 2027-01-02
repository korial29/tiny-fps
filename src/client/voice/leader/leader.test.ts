// The landing's leader (the user, 2026-12-31): one a class, his words short enough for the run in, his phrases in order, and as
// loud wherever one stands on the deck.
import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { leads } from '../../play/leader';
import { MIX, createChief, leaderOf } from './chief';
import type { Chief } from './chief';
import { WORDS } from './words';

const fake = () => ({ load: vi.fn(() => Promise.resolve()), line: vi.fn(() => () => {}) });

describe('the leader on the first barge', () => {
  it('is each class’s own, and nobody’s for a xeno', () => {
    expect([ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA, ROLE.XENO].map(leaderOf)).toEqual([
      'terran',
      'krigare',
      'hyoko',
      undefined,
    ]);
  });

  it('is done in 9 s, one phrase after the other', () => {
    for (const { secs, phrases } of Object.values(WORDS)) {
      expect(secs).toBeLessThanOrEqual(9);
      let last = 0;
      for (const [from, to] of phrases) {
        expect(from).toBeGreaterThanOrEqual(last);
        expect(to).toBeGreaterThan(from);
        last = to;
      }
      expect(last).toBeLessThanOrEqual(secs);
    }
  });

  it('is as loud in the last row as at his feet', () => {
    const audio = fake();
    const chief = createChief(audio, 'terran');
    chief.say([0, 2, 0], [0, 2, 1]);
    chief.say([0, 2, 0], [0, 2, 4]);
    const [near, far] = audio.line.mock.calls.map(c => (c as unknown[])[3] as number);
    expect(near).toBe(MIX.terran.level);
    // The panner takes 6 dB off at twice its near distance.
    expect(far - near).toBeCloseTo(6, 1);
  });

  it('has the marine in the war, and the two others over it (the user, 2027-01-01: he was too loud)', () => {
    const told = (['terran', 'krigare', 'hyoko'] as const).map(faction => {
      const audio = fake();
      const chief = createChief(audio, faction);
      chief.say([0, 2, 0], [0, 2, 1]);
      return [(audio.line.mock.calls[0] as unknown[])[3], chief.under];
    });
    expect(told).toEqual([
      [14, -6],
      [18, -8],
      [18, -8],
    ]);
  });

  it('is fetched once a class, and changes with it', async () => {
    const audio = fake();
    const st: { leader?: Chief } = {};
    await leads(st, audio, ROLE.MARINE);
    await leads(st, audio, ROLE.MARINE);
    expect(audio.load).toHaveBeenCalledTimes(1);
    await leads(st, audio, ROLE.HUNTER);
    expect(st.leader?.faction).toBe('krigare');
    await leads(st, audio, ROLE.XENO);
    expect(st.leader).toBeUndefined();
    expect(audio.load).toHaveBeenCalledTimes(2);
  });
});
