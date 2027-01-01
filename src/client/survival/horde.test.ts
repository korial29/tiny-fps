// The crawlers' draw over the crowd's runners (horde.ts), where the first Hunter drawn is the Jarl: his bones are his own
// (jarl/draw.ts), and no Hunter's head is known yet (the shots page froze on it, 2027-01-01).
import { expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MAPS } from '../../shared/maps';
import type { PlayerState } from '../../shared/types';
import { build } from '../../shared/world';
import type { Solved } from '../body/types';
import type { Runner } from '../soldier/types';
import { createHorde } from './horde';

it('passes over a Hunter whose head no Hunter’s draw has placed', () => {
  const horde = createHorde(build(MAPS.landfall));
  const pieces: never[] = [];
  const solved = { pos: [], rot: [] } as unknown as Solved;
  const runner = { look: { role: ROLE.HUNTER } } as Runner;
  const wears = () => horde.wears({ id: 1 } as PlayerState, solved, runner, pieces);
  expect(wears).not.toThrow();
  expect(pieces).toEqual([]);
});
