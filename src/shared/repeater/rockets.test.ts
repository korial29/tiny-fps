// The wrist laser's rockets by rank (the user, 2026-12-30): locked under LASER_ROCKETS_RANK in a ranked
// room and in the caves, as before where no rank counts.
import { describe, expect, it } from 'vitest';
import { yard } from '../../../test/yard';
import { playerKit } from '../caves/kit';
import { STRIKE, step } from '../gun';
import { KITS, ROLE, kitOf } from '../kit';
import type { Kit } from '../kit';
import { spawn } from '../physics';
import { arm, grant, refill } from '../rank';
import { LASER_ROCKETS_RANK, RANK_MAX } from '../rank/data';
import { KEY } from '../types';
import type { PlayerState } from '../types';
import { REPEATER_ROCKETS, REPEATER_ROUNDS } from './constants';

const LASER = KEY.RAIL | KEY.RIFLE;
const ranked = (rank: number) => kitOf(ROLE.HUNTER, {}, rank);
const strikes = (p: PlayerState, kit: Kit, keys: number, n: number) =>
  Array.from({ length: n }, (_, seq) =>
    step(p, { seq, keys: LASER | keys, yaw: 0, pitch: 0 }, yard, 0, true, [], kit),
  ).filter(s => s !== STRIKE.NONE);

describe('the wrist laser’s rockets', () => {
  it('come at rank 7: none before at a spawn, in a pack or kept from elsewhere', () => {
    for (let rank = 2; rank <= RANK_MAX; rank++) {
      const kit = ranked(rank);
      const full = rank >= LASER_ROCKETS_RANK ? REPEATER_ROCKETS : 0;
      const p = spawn(0, yard, 0, 0, kit);
      expect([rank, p.flak, p.shells]).toEqual([rank, REPEATER_ROUNDS, full]);
      expect(refill(p, kit, false)).toBe(false);
      Object.assign(p, { flak: 5, shells: 0 });
      expect(refill(p, kit)).toBe(true);
      expect([rank, p.flak, p.shells]).toEqual([rank, REPEATER_ROUNDS, full]);
      p.shells = REPEATER_ROCKETS;
      strikes(p, kit, 0, 1);
      expect([rank, p.shells]).toEqual([rank, full]);
    }
  });

  it('leave G without effect before, the laser as it is', () => {
    const [low, high] = [ranked(LASER_ROCKETS_RANK - 1), ranked(LASER_ROCKETS_RANK)];
    const [p, q] = [low, high].map(k => spawn(0, yard, 0, 0, k));
    expect(strikes(p, low, KEY.SPECIAL, 90)).toEqual([]);
    expect(p).toMatchObject({ flaked: true, flak: REPEATER_ROUNDS, cool: 0, shots: 0 });
    expect(strikes(q, high, KEY.SPECIAL, 90)).toEqual([STRIKE.ROCKETS, STRIKE.ROCKETS]);
    // FIRE with G held fires the same salvos as FIRE alone.
    const [a, b] = [0, 1].map(() => spawn(0, yard, 0, 0, low));
    const pulses = strikes(a, low, KEY.FIRE | KEY.SPECIAL, 60);
    expect(pulses.length).toBeGreaterThan(8);
    expect(pulses).toEqual(strikes(b, low, KEY.FIRE, 60));
  });

  it('stay locked in the caves whatever his profile, and are as before without a rank and in a squad', () => {
    const exile = playerKit(ROLE.HUNTER, { caves: {} } as never, RANK_MAX);
    const p = spawn(0, yard, 0, 0, KITS[ROLE.HUNTER]);
    arm(p, exile, ['laser']);
    expect([p.flak, p.shells]).toEqual([REPEATER_ROUNDS, 0]);
    arm(p, KITS[ROLE.HUNTER], ['laser']);
    expect(p.shells).toBe(REPEATER_ROCKETS);
    // A tactics squad's fighter: the class's own kit, at his squad's rank (tactics/muster.ts).
    const q = spawn(0, yard, 0, 0, KITS[ROLE.HUNTER]);
    grant(q, { ...KITS[ROLE.HUNTER], rank: 6 }, undefined, true);
    expect([q.flak, q.shells]).toEqual([REPEATER_ROUNDS, REPEATER_ROCKETS]);
  });
});
