import { describe, expect, it } from 'vitest';
import { begin } from '../../../src/client/conquest/state';
import { CAPITAL } from '../../../src/client/conquest/data';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { isMoment, momentOf } from './moment';

const at = (p: Partial<Pending>, over: Partial<Conquest> = {}) =>
  ({
    ...begin(ROLE.MARINE, 2, 5),
    phase: 'fight',
    pending: { territory: 'salt-flats', kind: 'attack', mode: 'ctf', ...p },
    ...over,
  }) as Conquest;

describe('the advisor’s big moments', () => {
  it('is the first attack, the own capital defended, and a streak of 3 or 5', () => {
    expect(isMoment(at({}, { turn: 0 }))).toBe(true);
    expect(isMoment(at({ kind: 'counter', territory: CAPITAL[ROLE.MARINE] }, { turn: 4 }))).toBe(
      true,
    );
    expect(isMoment(at({}, { turn: 4, streak: 3 }))).toBe(true);
    expect(isMoment(at({}, { turn: 4, streak: 5 }))).toBe(true);
  });

  it('is not a later ordinary attack, a streak of 2 or 4, or a defence elsewhere', () => {
    expect(isMoment(at({}, { turn: 4, streak: 1 }))).toBe(false);
    expect(isMoment(at({}, { turn: 4, streak: 2 }))).toBe(false);
    expect(isMoment(at({}, { turn: 4, streak: 4 }))).toBe(false);
    expect(isMoment(at({ kind: 'counter' }, { turn: 0 }))).toBe(false);
  });

  it('names one moment a turn and kind, whatever the target', () => {
    const a = at({ territory: 'salt-flats' }, { turn: 2 });
    const b = at({ territory: 'dunes' }, { turn: 2 });
    expect(momentOf(a)).toBe(momentOf(b));
    expect(momentOf(at({}, { turn: 3 }))).not.toBe(momentOf(a));
    expect(momentOf(at({ kind: 'counter' }, { turn: 2 }))).not.toBe(momentOf(a));
  });
});
