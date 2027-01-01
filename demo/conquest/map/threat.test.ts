import { describe, expect, it } from 'vitest';
import { FACTION_COLOURS, NEIGHBOURS } from '../../../src/client/conquest/data';
import { attack, begin, targets } from '../../../src/client/conquest/state';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { H, W } from './data';
import { CAUSE_COLOURS } from './icons';
import { areas, indexOf } from './territories';
import { forecastOf, threatOf } from './threat';

const a = areas();
const c = begin(ROLE.MARINE, 3, 29);
const on = (pending: Pending, owners = c.owners): Conquest => ({
  ...c,
  owners,
  phase: 'fight',
  offered: [],
  pending,
});

describe('the threat of a defence waiting', () => {
  it('shows none for an attack, a pick or no match', () => {
    expect(threatOf(a, c)).toBeUndefined();
    expect(threatOf(a, attack(c, targets(c)[0]))).toBeUndefined();
  });

  it('comes from the rival’s nearest territory next to the threatened one, in its colour', () => {
    // The Krigare hold Driftwood Cove, Salt Flats and Wreck Point: Antenna Row touches Salt Flats.
    const t = threatOf(
      a,
      on({ territory: 'antenna-row', kind: 'counter', mode: 'ctf', enemy: ROLE.HUNTER }),
    )!;
    expect(t.index).toBe(indexOf('antenna-row'));
    expect(t.to).toEqual(a.anchors[indexOf('antenna-row')]);
    const mine = (NEIGHBOURS['antenna-row'] ?? []).filter(n => c.owners[n] == ROLE.HUNTER);
    expect(mine).toContain('salt-flats');
    expect(mine.map(n => a.anchors[indexOf(n)])).toContainEqual(t.from);
    expect(t.colour).toBe(FACTION_COLOURS[ROLE.HUNTER].main);
  });

  it('comes from the wild, inside the map, for a raid or an uprising', () => {
    for (const kind of ['raid', 'uprising'] as const) {
      const t = threatOf(
        a,
        on({ territory: 'gutter-mile', kind, mode: kind == 'raid' ? 'survival' : 'ctf' }),
      )!;
      expect(t.colour).toBe(CAUSE_COLOURS[kind]);
      expect(t.from.x).toBeGreaterThanOrEqual(0);
      expect(t.from.x).toBeLessThan(W);
      expect(t.from.y).toBeGreaterThanOrEqual(0);
      expect(t.from.y).toBeLessThan(H);
      expect(Math.hypot(t.from.x - t.to.x, t.from.y - t.to.y)).toBeGreaterThan(20);
    }
  });
});

describe('the forecast of the coming enemy phase', () => {
  const f = (p: Pending | undefined): Conquest => ({ ...c, forecast: p });

  it('shows none without a forecast, or once a match is being played', () => {
    expect(forecastOf(a, f(undefined))).toBeUndefined();
    expect(
      forecastOf(a, {
        ...f({ territory: 'antenna-row', kind: 'raid', mode: 'survival' }),
        phase: 'fight',
      }),
    ).toBeUndefined();
  });

  it('has the arrow of the threat it announces, and a warning text', () => {
    const p: Pending = {
      territory: 'antenna-row',
      kind: 'counter',
      mode: 'ctf',
      enemy: ROLE.HUNTER,
    };
    const w = forecastOf(a, f(p))!;
    const t = threatOf(a, on(p))!;
    expect({ ...w, text: undefined }).toEqual({ ...t, text: undefined });
    expect(w.text).toBe('Expected: Krigare counter-attack on Antenna Row');
    expect(
      forecastOf(a, f({ territory: 'gutter-mile', kind: 'raid', mode: 'survival' }))!.text,
    ).toMatch(/^Expected: xeno raid on /);
    expect(
      forecastOf(a, f({ territory: 'gutter-mile', kind: 'uprising', mode: 'uprising' }))!.text,
    ).toBe('Expected: uprising in Gutter Mile, insurgent city or escort');
  });
});
