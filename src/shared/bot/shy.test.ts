// Saber locks on flag duty (#715): the carrier's escort and the bots that chase or return a flag
// keep out of a lock with an armed foe whose cut would cross theirs; the others still lock blades.
import { describe, expect, it } from 'vitest';
import { Bot } from './index';
import { SHY } from './constants';
import { CUTS } from '../constants/blade';
import { KITS, ROLE } from '../kit';
import { spawn } from '../physics';
import { CUT, FLAG, KEY, TEX } from '../types';
import type { FlagState, PlayerState } from '../types';
import { build } from '../world';

const world = build({
  brushes: [{ min: [-50, -5, -50], max: [50, 0, 50], top: TEX.TILE, side: TEX.BRICK }],
  teams: [
    { base: [0, 0, 40], spawns: [[0, 0, 10, 0]] },
    { base: [0, 0, -40], spawns: [[0, 0, -10, Math.PI]] },
  ],
  floor: -20,
  sun: { dir: [0, 1, 0], color: [1, 1, 1] },
  sky: [
    [0, 0, 1],
    [1, 1, 1],
  ],
});
const home: FlagState = { state: FLAG.HOME, by: 0, x: 0, y: 0, z: 0, left: 0 };
const thrust = CUTS[CUT.THRUST];

/**
 * The ticks, over `n`, on which a ninja bot cuts at a ninja 1.4 m ahead who faces it with his katana
 * in hand, held as `foe` says: an escort of a teammate who has the enemy flag 20 m behind when
 * `escorts`, an attacker else. (The carrier himself runs home without a fight.)
 */
const cuts = (escorts: boolean, foe: Partial<PlayerState>, n = 120): number[] => {
  const kit = KITS[ROLE.NINJA];
  const bot = new Bot(0);
  const me = { id: 0, team: 0, state: { ...spawn(0, world, 0, 0, kit), ammo: 20, mag: 6 } };
  const him = { id: 1, team: 1, state: { ...me.state, z: me.state.z - 1.4, yaw: Math.PI } };
  const mate = { id: 2, team: 0, state: { ...me.state, z: me.state.z + 20 } };
  const theirs: FlagState = escorts ? { ...home, state: FLAG.CARRIED, by: 2 } : home;
  const out: number[] = [];
  for (let k = 0; k < n; k++) {
    Object.assign(him.state, { wield: true, ...foe });
    const i = bot.think({
      me,
      others: escorts ? [him, mate] : [him],
      flags: [home, theirs],
      world,
      kit,
    });
    if (i.keys & (KEY.FIRE | KEY.SPECIAL)) {
      out.push(k);
    }
  }
  return out;
};

describe('Bot: saber locks on flag duty', () => {
  it('lets a crossing cut go by as an escort, and cuts into it as an attacker', () => {
    // His thrust just started: its strike would meet any cut the bot starts now.
    const coming = { swing: thrust.ticks - 2, cut: CUT.THRUST };
    expect(cuts(true, coming)).toEqual([]);
    expect(cuts(false, coming).length).toBeGreaterThan(0);
  });

  it('strikes into the recovery of his cut', () => {
    expect(cuts(true, { swing: thrust.ticks - thrust.strike - 3, cut: CUT.THRUST }).length).toBe(
      cuts(false, { swing: thrust.ticks - thrust.strike - 3, cut: CUT.THRUST }).length,
    );
  });

  it('holds before a foe who does not cut for SHY ticks at most, then cuts all the same', () => {
    const shy = cuts(true, { swing: 0 });
    const bold = cuts(false, { swing: 0 });
    expect(bold[0]).toBeLessThan(SHY);
    expect(shy[0]).toBeGreaterThanOrEqual(SHY);
    expect(shy[0]).toBeLessThan(SHY + 10);
  });
});
