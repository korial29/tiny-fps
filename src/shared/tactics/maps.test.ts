import { describe, expect, it } from 'vitest';
import { queryRules } from '../../server/query';
import { openOf } from '../gen/open';
import { MAPS } from '../maps';
import { SOLO_MAPS, TACTICS_MAPS, tacticsMap, tacticsOn } from './maps';

describe('the maps of tactics in Battle and Multiplayer (the user, 2026-12-22)', () => {
  it('are known maps, Seraphfall not among them', () => {
    for (const key of TACTICS_MAPS) {
      expect(Object.keys(MAPS)).toContain(key);
      expect(tacticsMap(key)).toBe(key);
    }
    expect(tacticsOn('seraphfall')).toBe(false);
    expect(tacticsMap('seraphfall')).toBe('highline');
    expect(tacticsMap()).toBe('highline');
  });

  it('have Seraphfall in the solo Battle, on its open map (the user, 2026-12-22)', () => {
    for (const key of SOLO_MAPS) {
      expect(tacticsOn(key)).toBe(false);
      expect(tacticsMap(key, true)).toBe(key);
      expect(openOf(key, 1)?.open).toBeDefined();
    }
    expect(tacticsMap('nowhere', true)).toBe('highline');
  });

  it('are what a server room plays: Seraphfall asked for tactics is Highline, for the rest itself', () => {
    const asked = (mode: string) =>
      queryRules({}, new URLSearchParams({ mode, map: 'seraphfall' }));
    expect(asked('tactics').tactics?.map).toBe('highline');
    expect(asked('tactics').map).toBe('highline');
    expect(asked('ctf').map).toBe('seraphfall');
  });
});
