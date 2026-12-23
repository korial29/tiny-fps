import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { MODES } from '../../shared/mode';
import { FACTIONS } from '../conquest/data';
import { CREST_ROLES, NO_CRESTS, crestsOf } from './crests';

const { MARINE, NINJA, HUNTER } = ROLE;

describe('crestsOf', () => {
  it('outside the conquest, has Krigare for red and Terran for blue in capture the flag and on the landing only', () => {
    expect(crestsOf('ctf')).toEqual([[HUNTER], [MARINE]]);
    expect(crestsOf('ctf')).toBe(CREST_ROLES);
    expect(crestsOf('assault')).toBe(CREST_ROLES);
    for (const mode of MODES.filter(m => m != 'ctf' && m != 'assault')) {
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

  it("against mercenaries or rebels, has one faction that is not the player's", () => {
    // A neutral territory's mercenaries and an uprising's rebels alike: no Pending.enemy.
    expect(crestsOf('ctf', { player: MARINE })).toEqual([[MARINE], [NINJA]]);
    expect(crestsOf('deathmatch', { player: NINJA })).toEqual([[NINJA], [MARINE]]);
    expect(crestsOf('escort', { player: HUNTER })).toEqual([[HUNTER], [MARINE]]);
  });

  it('in survival, leaves the xenos none', () => {
    expect(crestsOf('survival', { player: HUNTER })).toEqual([[HUNTER], []]);
  });

  it('never gives a base two emblems, whatever the mode, the player and the rival', () => {
    for (const mode of MODES) {
      const all = [
        undefined,
        ...FACTIONS.flatMap(player =>
          [undefined, ...FACTIONS.filter(f => f != player)].map(rival => ({ player, rival })),
        ),
      ];
      for (const factions of all) {
        for (const base of crestsOf(mode, factions)) {
          expect(base.length, `${mode} ${JSON.stringify(factions)}`).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});
