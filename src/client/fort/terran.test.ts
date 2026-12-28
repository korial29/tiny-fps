import { expect, it } from 'vitest';
import { fingerprint } from '../../../test/fingerprint';
import { FORT } from '../../shared/fort/level';
import { ROLE } from '../../shared/kit';
import { drive } from '../render/tasks';
import fort from './fort';

// The factions' dresses (dress/, the user, 2026-12-28) change nothing of the first fort. A change of the
// Terran fort itself moves it on purpose: put the new print here.
it('keeps the Terran fort to the vertex', async () => {
  const { land } = await drive(fort(FORT, [[ROLE.NINJA], [ROLE.MARINE]]));
  expect(fingerprint(land)).toBe('5883870 70d1c58f51aaed81');
});
