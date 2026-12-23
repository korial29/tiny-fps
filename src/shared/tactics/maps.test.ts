import { describe, expect, it } from 'vitest';
import { queryRules } from '../../server/query';
import { openOf } from '../gen/open';
import { MAPS } from '../maps';
import { TACTICS_MAPS, tacticsMap, tacticsOn } from './maps';

describe('the maps of tactics in Battle and Multiplayer (the user, 2026-12-23)', () => {
  it('are the four maps, each with its open one', () => {
    expect([...TACTICS_MAPS]).toEqual(Object.keys(MAPS));
    for (const key of TACTICS_MAPS) {
      expect(tacticsOn(key)).toBe(true);
      expect(tacticsMap(key)).toBe(key);
      expect(openOf(key, 1)?.open).toBeDefined();
    }
    expect(tacticsMap()).toBe('highline');
    expect(tacticsMap('nowhere')).toBe('highline');
    expect(tacticsMap('palace')).toBe('highline');
  });

  it('are what a server room plays, Seraphfall too', () => {
    const asked = (map: string) =>
      queryRules({}, new URLSearchParams({ mode: 'tactics', map })).tactics?.map;
    expect(asked('seraphfall')).toBe('seraphfall');
    expect(asked('palace')).toBe('highline');
  });
});
