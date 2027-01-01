import { describe, expect, it } from 'vitest';
import { MAPS, mapOf } from '../../shared/maps';
import { ROLE } from '../../shared/kit';
import { MODES as MODE_KEYS, SOME_MODES } from '../../shared/mode';
import {
  CLASSES,
  MAP_KEYS,
  MAP_LIST,
  MODES,
  classOn,
  modeOn,
  modesOn,
  classesFor,
  roleKey,
  roleNumber,
} from '.';

describe('catalogue', () => {
  it('lists the maps of MAPS, with their names and helmets', () => {
    expect([...MAP_KEYS].sort()).toEqual([...Object.keys(MAPS), ...Object.keys(SOME_MODES)].sort());
    for (const m of MAP_LIST) {
      expect(m.name).toBe(mapOf(m.key).name);
      expect(m.helmets).toBe(!!mapOf(m.key).helmets);
    }
  });

  it('lists the modes of MODES but king of the hill, assassination, escort, the Dictator, the landing and tactics, not offered in the game', () => {
    const hidden = ['zone', 'assassination', 'escort', 'boss', 'assault', 'tactics'];
    expect(MODES.map(m => m.key)).toEqual(MODE_KEYS.filter(k => !hidden.includes(k)));
  });

  it('offers the landing on Landfall alone, and plays it there by default', () => {
    expect(modesOn('landfall').map(m => m.key)).toEqual(['assault', ...MODES.map(m => m.key)]);
    for (const map of ['highline', 'tranquility', 'seraphfall', undefined]) {
      expect(modesOn(map)).toBe(MODES);
      expect(modeOn(undefined, map)).toBe('ctf');
      expect(modeOn('assault', map)).toBe('ctf');
    }
    expect(modeOn(undefined, 'landfall')).toBe('assault');
    expect(modeOn('ctf', 'landfall')).toBe('ctf');
    expect(modeOn('survival', 'landfall')).toBe('survival');
    expect(modeOn('assault', 'landfall')).toBe('assault');
  });

  it('offers the insurgent city in deathmatch, survival and capture the flag alone', () => {
    expect(
      modesOn('revolt')
        .map(m => m.key)
        .sort(),
    ).toEqual(['ctf', 'deathmatch', 'survival']);
    for (const m of MODE_KEYS) {
      expect(modeOn(m, 'revolt')).toBe(m == 'survival' || m == 'ctf' ? m : 'deathmatch');
    }
  });

  it('maps class names to ROLE numbers and back', () => {
    expect(CLASSES.map(c => roleNumber(c.key))).toEqual([
      ROLE.MARINE,
      ROLE.NINJA,
      ROLE.ASTRONAUT,
      ROLE.XENO,
      ROLE.HUNTER,
    ]);
    expect(CLASSES.map(c => roleKey(roleNumber(c.key)))).toEqual(CLASSES.map(c => c.key));
    expect(roleNumber('toString')).toBeUndefined();
    expect(roleNumber(undefined)).toBeUndefined();
  });

  it('offers the classes of each map and mode', () => {
    expect(classesFor('highline')).toEqual(['marine', 'ninja', 'xeno', 'hunter']);
    expect(classesFor('tranquility')).toEqual(['astronaut', 'xeno', 'hunter']);
    expect(classesFor('nowhere')).toEqual(classesFor('highline'));
    expect(classesFor('landfall', 'survival')).toEqual(['marine', 'ninja', 'hunter']);
    expect(classesFor('tranquility', 'survival')).toEqual(['astronaut', 'hunter']);
  });

  it('falls back to the default class when the map or mode does not offer it', () => {
    expect(classOn('ninja', 'highline')).toBe('ninja');
    expect(classOn('ninja', 'tranquility')).toBe('astronaut');
    expect(classOn('astronaut', 'highline')).toBe('marine');
    expect(classOn('xeno', 'highline', 'ctf')).toBe('xeno');
    expect(classOn('xeno', 'highline', 'survival')).toBe('marine');
    expect(classOn('bogus', 'highline')).toBe('marine');
    expect(classOn(undefined, 'tranquility')).toBe('astronaut');
  });
});
