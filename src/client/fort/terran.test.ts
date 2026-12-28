import { expect, it } from 'vitest';
import { FORT } from '../../shared/fort/level';
import { ROLE } from '../../shared/kit';
import { STRIDE } from '../mesh';
import { drive } from '../render/tasks';
import fort from './fort';

// The factions' dresses (dress/, the user, 2026-12-28) change nothing of the first fort. A change of the
// Terran fort itself moves it on purpose: put the new figures here.
// The figures are the vertex count and each float's sum over the vertices, not a print of the bytes: the
// CI's Linux and macOS differ in a few values (5 in one sum of 6.8 million), so a sum may be 20 off.
it('keeps the Terran fort to the vertex', async () => {
  const { land } = await drive(fort(FORT, [[ROLE.NINJA], [ROLE.MARINE]]));
  const sums: number[] = new Array(STRIDE).fill(0);
  for (let i = 0; i < land.length; i++) {
    sums[i % STRIDE] += land[i];
  }
  expect(land.length / STRIDE).toBe(588387);
  const kept = [122667, 1720881, 2368724, 815, 63606, 2170, 6809893, 1247697, 6016989, 7680302];
  const off = sums.map((sum, i) => Math.abs(sum - kept[i]));
  expect(Math.max(...off)).toBeLessThan(20);
});
