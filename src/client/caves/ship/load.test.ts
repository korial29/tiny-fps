import { describe, expect, it, vi } from 'vitest';
import { ROLE } from '../../../shared/kit';
import { whole } from '../../shape/slices';
import { buildShip, loadShip } from './index';
import type { EvacShip } from './index';

/** A stand-in for each faction's chunk, its ship told apart by itself. */
const chunks = () => {
  const ships = new Map([ROLE.MARINE, ROLE.HUNTER, ROLE.NINJA].map(role => [role, {} as EvacShip]));
  const asked = Object.fromEntries(
    [...ships].map(([role, ship]) => [
      role,
      vi.fn(() =>
        Promise.resolve(function* () {
          return ship;
        }),
      ),
    ]),
  );
  return { ships, asked };
};

describe('the ship a player leaves in', () => {
  it('is his faction’s, and its chunk alone is asked for, once', async () => {
    const { ships, asked } = chunks();
    expect(() => whole(buildShip(ROLE.HUNTER))).toThrow('not loaded');
    await loadShip(ROLE.HUNTER, asked);
    await loadShip(ROLE.HUNTER, asked);
    expect(whole(buildShip(ROLE.HUNTER))).toBe(ships.get(ROLE.HUNTER));
    expect(asked[ROLE.HUNTER]).toHaveBeenCalledTimes(1);
    expect(asked[ROLE.MARINE]).not.toHaveBeenCalled();
    expect(asked[ROLE.NINJA]).not.toHaveBeenCalled();
  });

  it('is the Terrans’ for a role that has none of its own', async () => {
    const { ships, asked } = chunks();
    await loadShip(ROLE.MARINE + 100, asked);
    expect(whole(buildShip(ROLE.MARINE + 100))).toBe(ships.get(ROLE.MARINE));
    expect(asked[ROLE.MARINE]).toHaveBeenCalledTimes(1);
    expect(asked[ROLE.HUNTER]).not.toHaveBeenCalled();
    expect(asked[ROLE.NINJA]).not.toHaveBeenCalled();
  });
});
