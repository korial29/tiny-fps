import { describe, expect, it } from 'vitest';
import { CAPITAL, NEUTRAL } from '../../../src/client/conquest/data';
import { begin } from '../../../src/client/conquest/state';
import type { Conquest, Pending } from '../../../src/client/conquest/types';
import { ROLE } from '../../../src/shared/kit';
import { cutsOff, dangerOf, reportOf, targetsOf, wordsOf } from './orders';

const c = begin(ROLE.MARINE, 3, 29);
const counter: Pending = {
  territory: 'antenna-row',
  kind: 'counter',
  mode: 'zone',
  enemy: ROLE.HUNTER,
};

describe('the orders on the conquest map', () => {
  it('tell a quiet turn from an announced attack and from one that waits', () => {
    expect(dangerOf({ ...c, forecast: undefined })).toBeUndefined();
    expect(dangerOf({ ...c, forecast: counter })).toMatchObject({
      now: false,
      title: 'Krigare counter-attack',
      place: 'Antenna Row',
      match: 'After your attack: zone',
      cost: 'Krigare take it',
    });
    expect(dangerOf({ ...c, phase: 'fight', pending: counter })).toMatchObject({
      now: true,
      match: 'Now: zone',
    });
    const raid: Pending = { territory: CAPITAL[ROLE.MARINE], kind: 'raid', mode: 'survival' };
    expect(dangerOf({ ...c, forecast: raid })!.cost).toMatch(/conquest is lost/);
    expect(dangerOf({ ...c, forecast: { ...raid, territory: 'gutter-mile' } })!.cost).toBe(
      'It turns neutral',
    );
  });

  it('name the insurgent city an uprising is fought in, or the escort once it is drawn', () => {
    const rising: Pending = { territory: 'gutter-mile', kind: 'uprising', mode: 'uprising' };
    const waits = (p: Pending) => dangerOf({ ...c, phase: 'fight', pending: p })!.match;
    expect(dangerOf({ ...c, forecast: rising })!.match).toBe(
      'After your attack: insurgent city or escort',
    );
    expect(waits(rising)).toBe('Now: insurgent city');
    expect(waits({ ...rising, mode: 'escort' })).toBe('Now: escort');
  });

  it('say which target cuts a counter-attack off: its only way in, or its capital', () => {
    const at = (owners: Record<string, number>): Conquest => ({
      ...c,
      owners: { ...c.owners, ...owners },
      offered: ['salt-flats'],
      forecast: counter,
    });
    // Salt Flats is the only Krigare land next to Antenna Row.
    expect(cutsOff(at({}), 'salt-flats')).toBe(true);
    expect(dangerOf(at({}))!.stop).toBe('take Salt Flats');
    expect(targetsOf(at({}), 3)[0]).toMatchObject({ id: 'salt-flats', cuts: true });
    expect(cutsOff(at({}), 'wreck-point')).toBe(false);
    // Driftwood Cove is their capital: they surrender everything.
    expect(cutsOff(at({}), CAPITAL[ROLE.HUNTER])).toBe(true);
    // A second way in, held by them, keeps the attack alive.
    expect(cutsOff(at({ 'gutter-mile': ROLE.HUNTER }), 'salt-flats')).toBe(false);
  });

  it('tell what changed hands in the player’s words', () => {
    const say = (from: number, to: number, cause: 'attack' | 'expand' | 'defence' | 'raid') =>
      wordsOf({ territory: 'salt-flats', from, to, cause }, ROLE.MARINE);
    expect(say(ROLE.HUNTER, ROLE.MARINE, 'attack')).toBe('You took Salt Flats from Krigare');
    expect(say(NEUTRAL, ROLE.NINJA, 'expand')).toBe('Hyōkō took Salt Flats');
    expect(say(ROLE.MARINE, ROLE.HUNTER, 'defence')).toBe('Krigare took Salt Flats from you');
    expect(say(ROLE.MARINE, NEUTRAL, 'raid')).toBe('Xenos drove you out of Salt Flats');
    expect(reportOf(c)).toEqual([]);
  });
});
