import { expect, it } from 'vitest';
import { fingerprint } from '../../../test/fingerprint';
import { FORT } from '../../shared/fort/level';
import { ROLE } from '../../shared/kit';
import { drive } from '../render/tasks';
import fort from './fort';

// The factions' dresses (dress/, the user, 2026-12-28) change nothing of the first fort. A change of the
// Terran fort itself moves it on purpose: put the new print here.
// The print is taken on a grid of 1/97, about a centimetre: the sines of the CI's Linux and of macOS
// differ in their last bits, which now and then changes the Float32 a value rounds to.
it('keeps the Terran fort to the vertex', async () => {
  const { land } = await drive(fort(FORT, [[ROLE.NINJA], [ROLE.MARINE]]));
  const grid = Array.from(land, v => Math.round(v * 97));
  expect(fingerprint(grid)).toBe('5883870 9989102f7fda44c7');
});
