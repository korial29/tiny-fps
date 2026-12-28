import { describe, expect, it } from 'vitest';
import { FORT } from '../../../shared/fort/level';
import { ROLE } from '../../../shared/kit';
import { STRIDE } from '../../mesh';
import { SCENERY } from '../../perf/vertices.data';
import { palette } from '../../render/level';
import { drive } from '../../render/tasks';
import fort from '../fort';
import hyoko from './hyoko/index';
import krigare from './krigare/index';

// The factions' dresses (docs/INFILTRATION.md, A fort for each faction): no heavier than the first fort, sound
// geometry, and their own colours within what the palette holds.
describe.each([
  ['the Hyoko', ROLE.NINJA, hyoko],
  ['the Krigare', ROLE.HUNTER, krigare],
])("%s' fort", (_, role, dress) => {
  it('ends under the Terran one, every number sound', async () => {
    const { land } = await drive(fort(FORT, [[ROLE.MARINE], [role]], dress));
    expect(land.every(Number.isFinite)).toBe(true);
    expect(land.length / STRIDE).toBeLessThanOrEqual(SCENERY.fort.all);
  });
  it("keeps the palette's order, white first, in the shader's sixteen", () => {
    const { tints = [] } = dress.air!;
    const drawn = palette({ def: { ...FORT, tints } });
    expect(drawn.slice(1, 16)).toEqual(tints);
  });
});
