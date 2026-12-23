import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MODES } from '../../shared/mode';
import { CREST_ROLES, NO_CRESTS, crestsOf } from './crests';

const { MARINE, NINJA, HUNTER } = ROLE;

describe('crestsOf', () => {
  it('outside the conquest, has Krigare for red and Terran for blue in capture the flag only', () => {
    expect(crestsOf('ctf')).toEqual([[HUNTER], [MARINE]]);
    expect(crestsOf('ctf')).toBe(CREST_ROLES);
    for (const mode of MODES.filter(m => m != 'ctf')) {
      expect(crestsOf(mode), mode).toEqual(NO_CRESTS);
    }
    // Its room plays capture the flag, but the mode told is tactics (TinyFpsOptions.goal).
    expect(crestsOf('tactics')).toEqual([[], []]);
  });

  it("in the conquest, has the player's faction at red and the rival's at blue, whatever the mode", () => {
    for (const mode of MODES.filter(m => m != 'survival')) {
      expect(crestsOf(mode, { player: NINJA, rival: MARINE }), mode).toEqual([[NINJA], [MARINE]]);
    }
  });

  it("against mercenaries or rebels, has the two factions that are not the player's", () => {
    // A neutral territory's mercenaries and an uprising's rebels alike: no Pending.enemy.
    expect(crestsOf('ctf', { player: MARINE })).toEqual([[MARINE], [NINJA, HUNTER]]);
    expect(crestsOf('deathmatch', { player: NINJA })).toEqual([[NINJA], [MARINE, HUNTER]]);
    expect(crestsOf('escort', { player: HUNTER })).toEqual([[HUNTER], [MARINE, NINJA]]);
  });

  it('in survival, leaves the xenos none', () => {
    expect(crestsOf('survival', { player: HUNTER })).toEqual([[HUNTER], []]);
  });
});
