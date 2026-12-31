import { describe, expect, it } from 'vitest';
import { GUARD } from '../../gun/data/rifle';
import { CABLES, EARS, FORE, MAG_HOLD, MAG_ROCK } from './data';
import {
  CROSSBOW_FLANK,
  CROSSBOW_FORE,
  CROSSBOW_HINGE,
  CROSSBOW_OPEN,
  FLANK_FINGERS,
  FLANK_THUMB,
} from './hold';

describe('the left hand’s places on the crossbow', () => {
  it('has the palm under the fore stock, between the magazine’s well and the cables', () => {
    const [, y, z] = CROSSBOW_FORE;
    // Its block is the rifle's handguard's: its foot is the stock's.
    expect(y - GUARD[1]).toBeCloseTo(FORE[0][1], 3);
    expect(-z).toBeGreaterThan(Math.max(...EARS.map(e => e[1][2])) + 0.03);
    expect(-z).toBeLessThan(CABLES[0] - 0.03);
  });

  it('has the magazine’s flank and its hinge where the model has them', () => {
    expect([CROSSBOW_FLANK, FLANK_FINGERS, FLANK_THUMB]).toEqual([
      MAG_HOLD.at,
      MAG_HOLD.fingers,
      MAG_HOLD.up,
    ]);
    expect([CROSSBOW_HINGE, CROSSBOW_OPEN]).toEqual([MAG_ROCK.hinge, MAG_ROCK.open]);
  });
});
