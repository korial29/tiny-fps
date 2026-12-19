import { describe, expect, it } from 'vitest';
import { Room } from '../../src/shared/room';
import { spawn } from '../../src/shared/physics';
import type { PlayerState } from '../../src/shared/types';
import { LEASH, SLOT_R, SQUAD_ROLES } from './data';
import { centreOf, ordersOf, slot, squadsOf } from './squads';
import type { Member } from './squads';

const world = new Room({ map: 'highline' }).world;
const DAIS: [number, number, number] = [44, 17.2, 120];
const players: Member[] = Array.from({ length: 24 }, (_, id) => ({
  id,
  team: id % 2,
  state: spawn(id, world, id >> 1, id % 2),
}));
const alive = (id: number): PlayerState | undefined => players[id]?.state;

describe('squads', () => {
  it('splits each side into 3 squads of 4, one class each, the hero first in squad 1', () => {
    const squads = squadsOf(players, 7);
    expect(squads.map(s => [s.team, s.n, s.ids.length])).toEqual([
      [0, 0, 4],
      [0, 1, 4],
      [0, 2, 4],
      [1, 0, 4],
      [1, 1, 4],
      [1, 2, 4],
    ]);
    expect(squads[3].ids[0]).toBe(7);
    expect(squads.map(s => s.role)).toEqual([...SQUAD_ROLES, ...SQUAD_ROLES]);
    expect(new Set(squads.flatMap(s => s.ids)).size).toBe(24);
  });

  it('holds each fighter where he stood until told otherwise', () => {
    const [sq] = squadsOf(players, undefined);
    const o = ordersOf(world, sq, alive);
    for (const id of sq.ids) {
      expect(o.get(id)!.to).toEqual([alive(id)!.x, alive(id)!.y, alive(id)!.z]);
    }
  });

  it('spreads a move round its spot on the floor, with the stance and the target', () => {
    const [sq] = squadsOf(players, undefined);
    sq.command = { kind: 'move', at: DAIS };
    const places = [...ordersOf(world, sq, alive).values()].map(o => o.to);
    expect(places[0]).toEqual(DAIS);
    for (const p of places) {
      expect(Math.hypot(p[0] - DAIS[0], p[2] - DAIS[2])).toBeLessThanOrEqual(SLOT_R + 0.01);
      expect(Math.abs(p[1] - DAIS[1])).toBeLessThan(0.2);
    }
    expect(new Set(places.map(p => p.join())).size).toBe(4);
    sq.aggressive = false;
    sq.command = { kind: 'attack', at: DAIS, foe: 9 };
    expect([...ordersOf(world, sq, alive).values()][0]).toMatchObject({ foe: 9, leash: LEASH });
  });

  it('keeps a place off a roof’s edge on the spot itself', () => {
    // Red's tower roof ends at x 12: a ring round its edge would step off it.
    const edge: [number, number, number] = [12.5, 26, 226];
    const ring = [1, 2, 3].map(k => slot(world, edge, k, 4));
    for (const p of ring) {
      expect(p[0]).toBeGreaterThanOrEqual(12);
      expect(Math.abs(p[1] - 26)).toBeLessThan(0.2);
    }
  });

  it('follows the hero round him, the hero himself left out, and gives none for the dead', () => {
    const [sq] = squadsOf(players, 0);
    sq.command = { kind: 'follow', lead: 0 };
    const o = ordersOf(world, sq, id => (id === sq.ids[3] ? undefined : alive(id)), 0);
    expect([...o.keys()]).toEqual(sq.ids.slice(1, 3));
    expect(centreOf(sq, () => undefined)).toBeUndefined();
  });
});
