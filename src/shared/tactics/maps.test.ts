import { describe, expect, it } from 'vitest';
import { queryRules } from '../../server/query';
import { MAPS } from '../maps';
import { TACTICS_MAPS, tacticsMap, tacticsOn } from './maps';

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

  it('are what a server room plays: Seraphfall asked for tactics is Highline, for the rest itself', () => {
    const asked = (mode: string) =>
      queryRules({}, new URLSearchParams({ mode, map: 'seraphfall' }));
    expect(asked('tactics').tactics?.map).toBe('highline');
    expect(asked('tactics').map).toBe('highline');
    expect(asked('ctf').map).toBe('seraphfall');
  });
});
