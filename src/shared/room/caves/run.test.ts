// The level can be finished: a machine in the player's seat (test/caves-run.ts) goes from the first second to the boarding.
// How it goes over many runs and for each class: npm run caves-report (docs/CAVES.md "Played by a machine").
import { expect, it } from 'vitest';
import { playCaves } from '../../../../test/caves-run';
import { PART } from '../../caves/types';
import { ROLE } from '../../kit';

it('is played through by a middling marine, start to boarding', () => {
  const run = playCaves(ROLE.MARINE, 15, { most: 15 });
  expect(run.won).toBe(true);
  // Every part was his to cross, and none held him by dying over and over.
  expect(run.parts.filter(minutes => minutes > 0)).toHaveLength(PART.ASCENT + 1);
  expect(run.deaths.length).toBeLessThanOrEqual(8);
  // About 15 s alone, more than twice that on a loaded CI runner.
}, 90_000);
