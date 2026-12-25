// Kazehime's arena (altar/): closed, one flat floor, room for her shrines, their priests and her eye.
import { describe, expect, it } from 'vitest';
import { KAZE_LAIRS, SHRINE, SHRINE_BOX } from '../boss/kaze/data';
import { postAt, shrineAt } from '../boss/kaze/places';
import { mapOf } from '../maps';
import { canStand, floorAt } from '../physics/collision';
import type { PlayerState } from '../types';
import { build, ray } from '../world';
import { ALTAR_AT, COVERS, DECK, FLOOR, WALL } from './data';
import { ALTAR } from './level';

const w = build(ALTAR);
const lair = KAZE_LAIRS.seraphfall;
const stands = (x: number, z: number) =>
  floorAt(w, x, z, DECK + 0.5) === DECK && canStand({ x, y: DECK, z } as PlayerState, w);

describe('the altar of the wind', () => {
  it('is what a fight against Kazehime on Seraphfall is played in, 40 to 45 m across', () => {
    expect(mapOf('seraphfall', 'boss', undefined, 'kazehime')).toBe(ALTAR);
    expect(mapOf('seraphfall')).not.toBe(ALTAR);
    expect(FLOOR[2] - FLOOR[0]).toBeGreaterThanOrEqual(40);
    expect(FLOOR[2] - FLOOR[0]).toBeLessThanOrEqual(45);
  });

  it('is closed all round, its walls out of reach', () => {
    for (let a = 0; a < 360; a += 3) {
      const [dx, dz] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
      for (const y of [6, WALL.top - 0.5]) {
        expect(ray(w, [0, y, 0], [dx, 0, dz], 60)).toBeLessThan(40);
      }
    }
  });

  it('has room to stand at every spawn, rack, pack, shrine and post, and under the altar', () => {
    const [red] = ALTAR.teams;
    const spots = [
      ...red.spawns.map(([x, , z]) => [x, z]),
      ...[red.rack, red.blade, red.rifle, red.rail, red.flak, red.rocket].map(r => [r![0], r![2]]),
      ...[...(ALTAR.packs ?? []), ...(ALTAR.ammo ?? [])].map(([x, , z]) => [x, z]),
      ...Array.from({ length: SHRINE.n }, (_, k) => [
        [...shrineAt(lair, k)],
        [postAt(lair, k)[0], postAt(lair, k)[2]],
      ]).flat(),
      [...ALTAR_AT],
    ];
    spots.forEach(([x, z]) => expect([x, z, stands(x, z)]).toEqual([x, z, true]));
    expect(SHRINE.post).toBeGreaterThan(SHRINE_BOX[0] + 0.4);
  });

  it('has covers taller than a man', () => {
    COVERS.forEach(([, , , , h]) => expect(h).toBeGreaterThan(2.2));
  });
});
