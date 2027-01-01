// The insurgent city's maps in their chunk (registry.ts, load.ts): never another map in their place, and a card
// that tells what the map does.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { join, roster } from '../../../test/room';
import { MODES } from '../mode';
import { cardOf } from './card';
import { revoltIn } from './revolt-maps';

describe('the insurgent city before its chunk is in', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('makes no room, rather than one of Highline, and makes it once loaded', async () => {
    const { Room } = await import('../room');
    const play = () => new Room({ map: 'revolt', mode: 'deathmatch', bots: 0 });
    expect(play).toThrow(/loadRevolt/);
    await (await import('./load')).loadRevolt();
    const { revoltMaps } = await import('./registry');
    expect(play().world.def).toBe(revoltMaps()!('deathmatch'));
  });

  it('is no next map of a room that has not its maps', async () => {
    const { Room } = await import('../room');
    const room = new Room({ mode: 'deathmatch', bots: 0 });
    const ann = join(room, 'Ann');
    const pick = () => room.receive(ann, JSON.stringify({ t: 'map', map: 'revolt' }));
    pick();
    expect(roster(ann).next).toBeUndefined();
    await (await import('./load')).loadRevolt();
    pick();
    expect(roster(ann).next).toBe('revolt');
  });

  it('keeps its key, and is known for missing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { mapKey, mapOf } = await import('../maps');
    expect(mapKey('revolt')).toBe('revolt');
    mapOf('revolt', 'ctf');
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('the insurgent city’s card', () => {
  it('tells and shows what the map of each mode does', () => {
    for (const mode of [undefined, ...MODES]) {
      const [card, map] = [cardOf('revolt', mode)!, revoltIn(mode)];
      for (const key of ['name', 'tag', 'lore', 'armor', 'helmets', 'sun', 'sky', 'fog'] as const) {
        expect(card[key], `${mode} ${key}`).toEqual(map[key]);
      }
      expect([card.gravity, card.floor]).toEqual([map.gravity, map.floor]);
      // The character screen's slab (hud/cast/warm.ts studioOf()).
      expect(card.brushes[0]).toEqual(map.brushes[0]);
    }
    expect(cardOf('highline')).toBeUndefined();
    expect(cardOf(undefined)).toBeUndefined();
  });
});
