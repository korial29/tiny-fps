// A rebellion played as the insurgent city (docs/UPRISING.md; the user, 2027-01-01): its rules from
// rulesOf(), what it does to the conquest, its saves, and its match in the room.
import { describe, expect, it } from 'vitest';
import { revolt } from '../../../test/revolt';
import { seeded, withTaken } from '../../../test/conquest';
import { ROLE } from '../../shared/kit';
import { REBELS, REVOLT_MAP } from '../../shared/uprising/data';
import { NEUTRAL, TERRITORIES } from './data';
import { begin, factionOf, lastLog, record, rulesOf } from './state';
import { parse } from './store';
import type { Conquest, Mission } from './types';
import { uprisingRules } from './uprising';

const reload = (c: Conquest) => parse(JSON.parse(JSON.stringify(c)));

/** A rebellion waiting on `land`, the player's since last turn, played as `mode`. */
const risen = (mode: Mission = 'uprising', land = 'salt-flats'): Conquest => {
  const c = seeded('uprising', seed => withTaken(seed, [land]));
  return { ...c, pending: { ...c.pending!, mode } };
};

describe('the insurgent city in the conquest', () => {
  it('plays the dev URL’s rules, whatever the land, Tranquility’s too', () => {
    for (const { id } of TERRITORIES) {
      const c: Conquest = {
        ...begin(ROLE.NINJA, 2, 9),
        phase: 'fight',
        offered: [],
        pending: { territory: id, kind: 'uprising', mode: 'uprising' },
      };
      expect(rulesOf(c)).toEqual(uprisingRules(c));
    }
    const rules = rulesOf(risen())!;
    expect(rules).toMatchObject({ map: REVOLT_MAP, mode: 'assassination', uprising: true });
    for (const key of ['infiltration', 'seed', 'champion', 'nemesis', 'scoreLimit']) {
      expect(rules).not.toHaveProperty(key);
    }
  });

  it('opens as one human against the garrison', () => {
    const { blue } = revolt({ ...rulesOf(risen())!, map: undefined });
    expect(blue).toHaveLength(REBELS);
  });

  it('won or lost, does to the conquest what the deathmatch did', () => {
    const [city, old] = [risen(), risen('deathmatch')];
    const { territory } = city.pending!;
    for (const win of [true, false]) {
      const [a, b] = [record(city, win), record(old, win)];
      expect(a.lastMode).toBe('uprising');
      // The land, the turn, the streak, the log and the stars; what is drawn next hangs on lastMode.
      for (const key of ['owners', 'taken', 'turn', 'phase', 'streak', 'broke', 'log'] as const) {
        expect(a[key], key).toEqual(b[key]);
      }
      expect(factionOf(a, territory)).toBe(win ? ROLE.MARINE : NEUTRAL);
    }
    expect(lastLog(record(city, false)).at(-1)).toMatchObject({
      territory,
      to: NEUTRAL,
      cause: 'uprising',
    });
  });

  it('comes back from a save as the same match', () => {
    const c = risen();
    const back = reload(c)!;
    expect(back.pending).toEqual(c.pending);
    expect(rulesOf(back)).toEqual(rulesOf(c));
    expect(reload(record(c, true))!.lastMode).toBe('uprising');
  });

  it('takes the place of a deathmatch in an old save, waiting or announced', () => {
    const old = risen('deathmatch');
    const back = reload(old)!;
    expect(back.pending).toEqual({ ...old.pending, mode: 'uprising' });
    expect(rulesOf(back)).toEqual(uprisingRules(old));
    // A neutral land's attack keeps its deathmatch, and the announced rising is the city.
    const pick = { ...withTaken(3, ['salt-flats']), forecast: old.pending };
    expect(reload(pick)!.forecast).toEqual(back.pending);
  });
});
