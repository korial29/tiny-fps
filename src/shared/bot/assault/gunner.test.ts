// How a bot lays a mounted gun (gunner.ts): it leads who runs, finds its range by its bolts, stays on
// its man, and loses one crouched behind a cover.
import { describe, expect, it } from 'vitest';
import { GUN_RANGE } from '../../assault/data';
import type { Seat } from '../../assault/types';
import { GUN_BOLT_SPEED } from '../../constants/guns';
import { TICK_HZ } from '../../constants/core';
import { spawn } from '../../physics';
import { MODE } from '../../types';
import { build } from '../../world';
import type { WorldDef } from '../../world';
import { ROOFTOPS } from '../../map';
import { turn } from '../geometry';
import { personaOf } from '../persona';
import type { Seen } from '../types';
import { GUN_CARRY, GUN_COLD, GUN_HOME, GUN_SHAKE } from './data';
import { Lay } from './gunner';
import { aimAt, chestOf } from '.';

/** A bare plain, a wall 1 m high across x = 2. */
const def: WorldDef = {
  ...ROOFTOPS,
  brushes: [
    { ...ROOFTOPS.brushes[0], min: [-200, -1, -200], max: [200, 0, 200] },
    { ...ROOFTOPS.brushes[0], min: [2, 0, -20], max: [2.5, 1, 20] },
  ],
};
const plain = build(def);
/** At (100, 1.4, 0), facing the sea (-x). */
const SEAT: Seat = [100, 1.4, 0, Math.PI / 2];
const foe = (id: number, x: number, z: number, more: object = {}): Seen => ({
  id,
  team: 0,
  state: { ...spawn(0, plain, id, 0), x, y: 0, z, mode: MODE.GROUND, ...more },
});
const persona = personaOf(3, 5);
/** A draw with no error. */
const steady = () => 0.5;

describe('Lay', () => {
  it('aims where a runner across the arc will be when the bolt gets there', () => {
    const lay = new Lay();
    let want: [number, number] = [0, 0];
    let z = -10;
    for (let k = 0; k < 90; k++, z += 7 / TICK_HZ) {
      const f = lay.pick(plain, SEAT, 1, [foe(1, 10, z)], k)!;
      want = lay.want(SEAT, f, persona, k, steady);
    }
    z -= 7 / TICK_HZ;
    const off = (ahead: number) => Math.abs(turn(want[0], aimAt(SEAT, [10, 1.1, z + ahead])[0]));
    const flight = 90 / GUN_BOLT_SPEED;
    // Within a body of him: it missed by over 5 m before (2026-12-22).
    expect(off(7 * flight) * 90).toBeLessThan(1);
    // The runner covers 1.6 m in that flight: it aims ahead of him, not at him.
    expect(off(0) * 90).toBeGreaterThan(1.2);
  });

  it('starts wide on a man just come out and narrows as it fires', () => {
    // Draws all on one side: the error at its widest.
    const error = (k: number) => {
      const lay = new Lay();
      lay.pick(plain, SEAT, 1, [foe(1, 10, 0)], 0);
      return Math.abs(lay.want(SEAT, foe(1, 10, 0), persona, k, () => 1)[0] - Math.PI / 2);
    };
    const least = persona.shake * GUN_SHAKE;
    expect(error(0)).toBeCloseTo(least * (1 + GUN_COLD), 5);
    expect(error(GUN_HOME * TICK_HZ)).toBeCloseTo(least, 5);
  });

  it('keeps the range it found from one man to the next, and loses it with no one in sight', () => {
    const [a, b] = [foe(1, 10, 0), foe(2, 60, 0)];
    const at = GUN_HOME * TICK_HZ;
    const error = (gap: boolean) => {
      const lay = new Lay();
      lay.pick(plain, SEAT, 1, [a], 0);
      if (gap) {
        lay.pick(plain, SEAT, 1, [], at - 1);
      }
      lay.pick(plain, SEAT, 1, [b], at);
      return Math.abs(lay.want(SEAT, b, persona, at, () => 1)[0] - Math.PI / 2);
    };
    expect(GUN_CARRY).toBeGreaterThan(0.5);
    expect(error(true)).toBeGreaterThan(10 * error(false));
  });

  it('stays on its man for one a little nearer, and leaves him for one much nearer', () => {
    const lay = new Lay();
    const on = foe(1, 10, 0);
    lay.pick(plain, SEAT, 1, [on], 0);
    expect(lay.pick(plain, SEAT, 1, [on, foe(2, 20, 5)], 1)?.id).toBe(1);
    expect(lay.pick(plain, SEAT, 1, [on, foe(2, 60, 5)], 2)?.id).toBe(2);
    expect(GUN_RANGE).toBeGreaterThan(90);
  });

  it('loses a man crouched behind a low wall, whom it sees standing there', () => {
    const up = foe(1, 1, 0);
    const low = foe(1, 1, 0, { mode: MODE.CROUCH });
    expect(new Lay().pick(plain, SEAT, 1, [up], 0)?.id).toBe(1);
    expect(chestOf(low.state)).toBeLessThan(0.9);
    expect(new Lay().pick(plain, SEAT, 1, [low], 0)).toBeUndefined();
  });
});
