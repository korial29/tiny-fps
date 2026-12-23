// The count shown to a player down in capture the flag and deathmatch (back.ts): his whole wait
// from his fall (respawn/), on the snapshots' clock, across the u16 tick's wrap.
import { expect, it } from 'vitest';
import { TICK_HZ } from '../../shared/constants/core';
import { KITS } from '../../shared/kit';
import { PERK_EARLY } from '../../shared/perks/data';
import { lyingTicks } from '../../shared/respawn';
import type { Snapshot } from '../../shared/types';
import { createBack } from './back';

const at = (tick: number) => ({ tick: tick & 0xffff, players: [] }) as unknown as Snapshot;

it('counts 10 s down to 0, 9 with seraphfall’s bonus, and afresh at the next fall', () => {
  const back = createBack(undefined);
  const wait = lyingTicks(KITS[0]);
  const left = (tick: number, down = true, w: number | undefined = wait) =>
    back.left(at(tick), 0, down, () => 0, w);
  const t = 0xffff - 100;
  expect(left(t - 1, false)).toBeUndefined();
  expect([left(t), left(t + 5 * TICK_HZ), left(t + 11 * TICK_HZ)]).toEqual([10, 5, 0]);
  expect(left(t + 12 * TICK_HZ, false)).toBeUndefined();
  expect(left(900)).toBe(10);
  expect(lyingTicks({ early: PERK_EARLY })).toBe(9 * TICK_HZ);
  expect(createBack(undefined).left(at(5), 0, true, () => 0)).toBeUndefined();
});
