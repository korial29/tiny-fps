import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from './maps';
import { RACKS, missingRacks } from './mapcheck/racks';
import { SOME_MODES } from './mode';
import { MOON, MOON_SURVIVAL } from './moon';
import { Room } from './room';
import { inside } from './station';
import { lairsOf } from './survival/lairs';

describe('MAPS', () => {
  it('gives every team of every map the six racks: gun, katana, rail, rifle, flak shotgun and rocket launcher', () => {
    expect(RACKS).toEqual(['rack', 'blade', 'rail', 'rifle', 'flak', 'rocket']);
    for (const [key, def] of Object.entries(MAPS)) {
      expect(missingRacks(def), key).toEqual([]);
    }
  });
});

// Tranquility in survival has no spaceships and no orbital station (the user, 2026-12-11).
describe('a map in a game mode', () => {
  it('is the map itself but for Tranquility in survival, the same object at every call', () => {
    for (const key of Object.keys(MAPS)) {
      expect(mapOf(key, 'ctf')).toBe(MAPS[key]);
      expect(mapOf(key, 'deathmatch')).toBe(MAPS[key]);
      expect(mapOf(key, 'survival')).toBe(key === 'tranquility' ? MOON_SURVIVAL : MAPS[key]);
    }
    expect(mapOf('nowhere', 'survival')).toBe(mapOf('highline'));
    expect(mapOf('constructor', 'survival')).toBe(mapOf('highline'));
  });

  it('is the insurgent city without its uprising in deathmatch, survival and capture the flag, six racks a team', () => {
    for (const mode of SOME_MODES.revolt) {
      const def = mapOf('revolt', mode);
      expect(def.revolt).toBeUndefined();
      expect(missingRacks(def)).toEqual([]);
    }
  });

  it('leaves out of Tranquility in survival the station, its brushes, its door and the ships', () => {
    expect(MOON_SURVIVAL.station).toBeUndefined();
    expect(MOON_SURVIVAL.ships).toBeUndefined();
    expect(MOON_SURVIVAL.doors).toHaveLength(MOON.doors!.length - 1);
    const hall = MOON.station!.hall;
    const within = (b: { min: number[]; max: number[] }) =>
      b.min.every((c, i) => c >= hall[0][i] - 50) && b.max.every((c, i) => c <= hall[1][i] + 50);
    expect(MOON.brushes.some(within)).toBe(true);
    expect(MOON_SURVIVAL.brushes.some(within)).toBe(false);
    // All else as it is: the rovers, the pads, the racks.
    expect(MOON_SURVIVAL.rovers).toBe(MOON.rovers);
    expect(MOON_SURVIVAL.teams).toBe(MOON.teams);
  });

  it('builds a survival room on Tranquility with no station nor ship, a capture the flag one with both', () => {
    const survival = new Room({ map: 'tranquility', mode: 'survival' });
    expect(survival.world.def).toBe(mapOf('tranquility', 'survival'));
    expect(survival.world.def.station).toBeUndefined();
    expect(survival.rovers.some(r => r.ship)).toBe(false);
    expect(survival.rovers.length).toBe(MOON.rovers!.length);
    const ctf = new Room({ map: 'tranquility' });
    expect(ctf.world.def).toBe(MOON);
    expect(ctf.world.def.station).toBeDefined();
    expect(ctf.rovers.some(r => r.ship)).toBe(true);
    // No xeno comes in where the station was.
    for (const [x, y, z] of lairsOf(survival.world)) {
      expect(inside(MOON.station!, x, y, z)).toBe(false);
    }
  });
});
