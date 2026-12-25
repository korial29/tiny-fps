import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ACT, PHASE } from '../../../shared/boss/data';
import { DEN } from '../../../shared/den/level';
import { build } from '../../../shared/world';
import { setBoss } from '../../survival/look';
import { Verts } from '../../verts';
import { createRaid } from './raid';
import type { Told } from './track';

const HIM = 7;
const told = (tick: number, act: number): Told =>
  ({
    tick,
    boss: { act, phase: PHASE.RAGE, t: 40, hp: 300, strikes: [], bursts: [], jarl: { fed: 0 } },
    players: [{ id: HIM, x: 0, y: 1, z: 0, yaw: 0, hp: 1, down: false }],
  }) as unknown as Told;

/** The floats drawn as `act` begins, he being who the roster says. */
const drawn = (act: number): number => {
  const raid = createRaid(build(DEN));
  const out = new Verts();
  raid(out, [0, 2, 8], 1, told(1, ACT.FIGHT));
  out.length = 0;
  raid(out, [0, 2, 8], 1.03, told(2, act));
  out.length = 0;
  raid(out, [0, 2, 8], 1.3, told(3, act));
  return out.length;
};

describe('createRaid', () => {
  beforeEach(() => setBoss(HIM, 'jarl'));
  afterEach(() => setBoss(undefined, 'dictator'));

  it('finds him by the roster’s Jarl, not by the Dictator’s id', () => {
    expect(drawn(ACT.HOWL)).toBeGreaterThan(0);
    expect(drawn(ACT.THROW_WIND)).toBeGreaterThan(0);
  });
  it('draws nothing while he fights with nothing told', () => {
    expect(drawn(ACT.FIGHT)).toBe(0);
  });
});
