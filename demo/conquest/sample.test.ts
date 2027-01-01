import { describe, expect, it } from 'vitest';
import { rulesOf } from '../../src/client/conquest/state';
import { parse } from '../../src/client/conquest/store';
import { ROLE } from '../../src/shared/kit';
import { sample } from './sample';
import { viewOf } from './view';
import type { View } from './view';

describe('the dev samples', () => {
  it('give each screen the conquest it needs', () => {
    expect(sample('level').c).toBeUndefined();
    expect(sample('defence').c?.phase).toBe('fight');
    expect(sample('uprising').c?.pending).toMatchObject({ kind: 'uprising', mode: 'uprising' });
    expect(sample('raid').c?.pending?.kind).toBe('raid');
    expect(sample('frontier').c?.pending).toMatchObject({ kind: 'attack' });
    expect(sample('over').c?.phase).toBe('over');
    expect(sample('done').c?.phase).toBe('done');
    expect(sample('map').c?.phase).toBe('pick');
    expect(sample('briefing').target).toBeDefined();
  });

  it('give the Jarl’s briefing a faction that attacks Driftwood Cove, never the Krigare', () => {
    for (const [faction, role] of [
      [undefined, ROLE.MARINE],
      ['hyoko', ROLE.NINJA],
      ['krigare', ROLE.MARINE],
    ] as const) {
      const c = sample('jarl', faction).c!;
      expect([c.role, rulesOf(c)!.boss]).toEqual([role, 'jarl']);
      expect(parse(JSON.parse(JSON.stringify(c)))?.pending).toEqual(c.pending);
    }
  });

  it('give the Dreadnought’s fight a faction that attacks the Terran’s capital, never the Terran', () => {
    for (const [faction, role] of [
      [undefined, ROLE.NINJA],
      ['krigare', ROLE.HUNTER],
      ['terran', ROLE.NINJA],
    ] as const) {
      const c = sample('dreadnought', faction).c!;
      expect([c.role, rulesOf(c)!.map]).toEqual([role, 'highline']);
    }
  });

  it('play Kazehime’s fight in her nave as either rival of the Hyōkō', () => {
    for (const [faction, role] of [
      [undefined, ROLE.MARINE],
      ['krigare', ROLE.HUNTER],
      ['hyoko', ROLE.HUNTER],
    ] as const) {
      const c = sample('kazehime', faction).c!;
      expect([c.role, rulesOf(c)!.boss, rulesOf(c)!.map]).toEqual([role, 'kazehime', 'seraphfall']);
    }
  });

  it('give each faction a night infiltration of a rival’s lesser land', () => {
    for (const faction of ['terran', 'hyoko', 'krigare']) {
      const c = sample('infiltration', faction).c!;
      expect(rulesOf(c)).toMatchObject({ map: 'fort', infiltration: true });
      expect(c.pending!.enemy).not.toBe(c.role);
      expect(parse(JSON.parse(JSON.stringify(c)))?.pending).toEqual(c.pending);
      // A land of the moon is not taken.
      expect(sample('infiltration', faction, 'dust-basin').c!.pending).toEqual(c.pending);
    }
  });

  it('plays the night infiltration on the land asked for, whichever rival holds it', () => {
    const { owners } = sample('infiltration', 'terran').c!;
    const foes = new Set<number>();
    for (const id of Object.keys(owners)) {
      const { territory, enemy } = sample('infiltration', 'terran', id).c!.pending!;
      expect(enemy).toBe(owners[territory]);
      if (territory === id) {
        foes.add(enemy!);
      }
    }
    expect(foes).toEqual(new Set([ROLE.NINJA, ROLE.HUNTER]));
  });

  it('give the intro and the briefing the faction asked for', () => {
    expect(sample('intro', 'krigare').c?.role).toBe(ROLE.HUNTER);
    expect(sample('briefing', 'hyoko').c?.role).toBe(ROLE.NINJA);
    expect(sample('briefing').c?.role).toBe(ROLE.MARINE);
    expect(sample('defence', 'krigare').c).toMatchObject({ role: ROLE.HUNTER, phase: 'fight' });
  });

  it('give each faction a won conquest for its victory', () => {
    for (const [faction, role] of [
      ['terran', ROLE.MARINE],
      ['hyoko', ROLE.NINJA],
      ['krigare', ROLE.HUNTER],
    ] as const) {
      const c = sample('victory', faction).c;
      expect(c?.phase).toBe('done');
      expect(c?.role).toBe(role);
    }
  });

  it('show the palace’s screens: its briefing, its retry, the victory and the credits', () => {
    for (const want of ['palace', 'retry', 'victory', 'credits'] as View[]) {
      expect(viewOf(want, sample(want).c)).toBe(want);
    }
  });

  it('briefs an attack on the territory asked for, when the faction can reach it', () => {
    expect(sample('briefing', 'hyoko', 'cinder-roof').target).toBe('cinder-roof');
    expect(sample('briefing', 'hyoko', 'nowhere').target).toBe(sample('briefing', 'hyoko').target);
  });

  it('shows a counter-attack as the defence, not the first raid met, for each faction', () => {
    for (const faction of ['terran', 'hyoko', 'krigare']) {
      expect(sample('defence', faction).c?.pending?.kind).toBe('counter');
    }
  });
});
