// The Dreadnought's body (survival/crawler/body.ts, physics/crowd.ts), its armour by the side a hit comes
// from (armour.ts) and the ring its fist sends (ring.ts).
import { describe, expect, it } from 'vitest';
import { player } from '../../../../test/snapshot';
import { PLAYER_H, PLAYER_R } from '../../constants/core';
import { headOn } from '../../headshot/line';
import { mapOf } from '../../maps';
import { crowd } from '../../physics/crowd';
import { blast } from '../../plasma';
import { aimedAt, girthOf, tallOf } from '../../survival/crawler/body';
import type { PlayerState } from '../../types';
import { build } from '../../world';
import { ACT, PHASE } from '../data';
import { plateOf, through } from './armour';
import { DREAD_BOX, PLATE, SLAM } from './data';
import { RING_LIFE, ringMeets, ringR } from './ring';

const man = player(0) as PlayerState;
const hull = { ...player(1), x: 24, y: 15, z: 118, dread: true } as PlayerState;

describe('the Dreadnought’s body', () => {
  it('is 1.1 m round and 4 m tall for the hits and for who walks into it, with no head', () => {
    expect([girthOf(hull), tallOf(hull)]).toEqual([...DREAD_BOX]);
    expect([girthOf(man), tallOf(man)]).toEqual([PLAYER_R, PLAYER_H]);
    expect(aimedAt(hull, 1.8)).toBeCloseTo(4, 6);
    const [met] = crowd([man, hull], { ...man, id: 9 }).slice(1);
    expect([met.r, met.h, met.soft]).toEqual([...DREAD_BOX, true]);
    // Nobody pushes it.
    expect(crowd([man, hull], hull)).toEqual([]);
    expect(headOn(hull, [24, 18.8, 128], [0, 0, -1], 1.2)).toBe(false);
  });

  it('takes a blast at its hull as a man takes one at his skin', () => {
    const w = build(mapOf('highline', 'boss', undefined, 'dreadnought'));
    const at = (p: PlayerState, d: number) => blast(w, [p.x, p.y + 1, p.z + d], p);
    expect(at(hull, DREAD_BOX[0] + 0.1)).toBe(at({ ...hull, dread: false }, PLAYER_R + 0.1));
  });
});

describe('the Dreadnought’s armour', () => {
  const at = (phase: number, act: number, degrees: number) =>
    plateOf({ phase, act }, 1, 1 + (degrees * Math.PI) / 180);

  it('lets a quarter through in front, a half on the sides, all of it 50 degrees either side of its back', () => {
    const plates = [0, 59, -59, 61, -100, 129, 131, -131, 180].map(d =>
      at(PHASE.FORTRESS, ACT.FIGHT, d),
    );
    const { FRONT, SIDE, BARE } = PLATE;
    expect(plates).toEqual([FRONT, FRONT, FRONT, SIDE, SIDE, SIDE, BARE, BARE, BARE]);
    expect([FRONT, SIDE, BARE].map(through)).toEqual([0.25, 0.5, 1]);
  });

  it('is gone in front in CORE, and all round while it vents, kneels or lies stunned', () => {
    expect([0, 90, 180].map(d => at(PHASE.CORE, ACT.FIGHT, d))).toEqual([
      ...[PLATE.BARE, PLATE.SIDE, PLATE.BARE],
    ]);
    for (const act of [ACT.VENT, ACT.KNEEL, ACT.BROKEN]) {
      expect([0, 90, 180].map(d => at(PHASE.FORTRESS, act, d))).toEqual(Array(3).fill(PLATE.BARE));
    }
  });
});

describe('the ring', () => {
  it('runs out from its hull to its range at its pace', () => {
    expect(ringR(0)).toBe(DREAD_BOX[0]);
    expect(ringR(60) - ringR(0)).toBeCloseTo(SLAM.pace, 6);
    expect(ringR(RING_LIFE)).toBeCloseTo(SLAM.range, 0);
  });

  it('meets who stands on the floor as it passes, not who is over it', () => {
    const o = { x: 0, y: 15, z: 0 };
    const x = ringR(40);
    expect(ringMeets(o, 40, { x, y: 15, z: 0 })).toBe(true);
    expect(ringMeets(o, 40, { x, y: 15 + SLAM.h, z: 0 })).toBe(false);
    expect(ringMeets(o, 40, { x: x + SLAM.half + 0.05, y: 15, z: 0 })).toBe(false);
  });
});
