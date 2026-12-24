import { FULL_FORCE, FULL_FORCES } from '../../../test/tactics';
import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { spawn } from '../physics';
import type { PlayerState } from '../types';
import { FORMATION_GAP, SQUAD_TYPES } from './data';
import { centreOf, ordersOf, slot, squadsOf, staged } from './squads';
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
  it('splits each side into Assault 4, Scouts 3, Heavy 4, one class each, the hero first in squad 1', () => {
    const squads = squadsOf(players, 7, FULL_FORCES.forces);
    expect(squads.map(s => [s.team, s.n, s.ids.length])).toEqual([
      [0, 0, 4],
      [0, 1, 3],
      [0, 2, 4],
      [1, 0, 4],
      [1, 1, 3],
      [1, 2, 4],
    ]);
    expect(squads[3].ids[0]).toBe(7);
    expect(squads.map(s => s.role)).toEqual(
      [...FULL_FORCE, ...FULL_FORCE].map(t => SQUAD_TYPES[t].role),
    );
    expect(new Set(squads.flatMap(s => s.ids)).size).toBe(22);
  });

  it('makes 1 to 4 squads a side from each side’s force, the surplus in none', () => {
    const squads = squadsOf(players, 7, [[1, 1, 1, 1], [2]]);
    expect(squads.map(s => [s.team, s.n, s.type, s.ids.length])).toEqual([
      [0, 0, 1, 3],
      [0, 1, 1, 3],
      [0, 2, 1, 3],
      [0, 3, 1, 3],
      [1, 0, 2, 4],
    ]);
    expect(squads[4].ids[0]).toBe(7);
  });

  it('holds each fighter where he stood until told otherwise', () => {
    const [sq] = squadsOf(players, undefined, FULL_FORCES.forces);
    const o = ordersOf(world, sq, alive);
    for (const id of sq.ids) {
      expect(o.get(id)!.to).toEqual([alive(id)!.x, alive(id)!.y, alive(id)!.z]);
    }
  });

  it('lays a move in the squad’s formation on the floor, with the stance and the target', () => {
    const [sq] = squadsOf(players, undefined, FULL_FORCES.forces);
    sq.command = { kind: 'move', at: DAIS };
    const places = [...ordersOf(world, sq, alive).values()].map(o => o.to);
    expect(places[0]).toEqual(DAIS);
    for (const p of places) {
      // A wedge of 4: its point on the spot, the last a row further, FORMATION_GAP a row.
      expect(Math.hypot(p[0] - DAIS[0], p[2] - DAIS[2])).toBeLessThanOrEqual(
        Math.SQRT2 * 2 * FORMATION_GAP + 0.01,
      );
      expect(Math.abs(p[1] - DAIS[1])).toBeLessThan(0.2);
    }
    expect(new Set(places.map(p => p.join())).size).toBe(4);
    sq.aggressive = false;
    sq.command = { kind: 'attack', at: DAIS, foe: 9 };
    expect([...ordersOf(world, sq, alive).values()][0]).toMatchObject({ foe: 9 });
    expect([...ordersOf(world, sq, alive).values()][0]).not.toHaveProperty('chase');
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
    const [sq] = squadsOf(players, 0, FULL_FORCES.forces);
    sq.command = { kind: 'follow', lead: 0 };
    const o = ordersOf(world, sq, id => (id === sq.ids[3] ? undefined : alive(id)), 0);
    expect([...o.keys()]).toEqual(sq.ids.slice(1, 3));
    expect(centreOf(sq, () => undefined)).toBeUndefined();
  });
});

describe('regroup', () => {
  const B: [number, number, number] = [44, 17.2, 120];
  const at = (x: number, z: number) => ({ ...spawn(0, world, 0), x, y: 17.2, z });

  it('stops a squad STAGE short of a point it does not hold until it stands together, then lets it go in', () => {
    const [sq] = squadsOf(players, undefined, FULL_FORCES.forces);
    sq.command = { kind: 'move', at: [45, 17.2, 121] };
    const points = [{ at: B, owner: 1 }];
    const grouped = new WeakSet<object>();
    const spots = new Map([
      [sq.ids[0], at(44, 140)],
      [sq.ids[1], at(44, 160)],
      [sq.ids[2], at(45, 141)],
      [sq.ids[3], at(43, 139)],
    ]);
    // A click near the point, not on its centre, counts as the point.
    const c = staged(sq, id => spots.get(id), points, grouped);
    expect(c).toEqual({ kind: 'move', at: [44, 17.2, 140] });
    spots.set(sq.ids[1], at(44, 144));
    expect(staged(sq, id => spots.get(id), points, grouped)).toBe(sq.command);
    // Gone in, it does not stop again though it strings out.
    spots.set(sq.ids[1], at(44, 170));
    expect(staged(sq, id => spots.get(id), points, grouped)).toBe(sq.command);
  });

  it('never stops for a point of its own, nor far from it', () => {
    const [sq] = squadsOf(players, undefined, FULL_FORCES.forces);
    sq.command = { kind: 'move', at: B };
    const far = (id: number) => (id === sq.ids[0] ? at(44, 140) : at(44, 200));
    expect(staged(sq, far, [{ at: B, owner: 0 }], new WeakSet())).toBe(sq.command);
    expect(
      staged(sq, id => at(44, id === sq.ids[0] ? 180 : 230), [{ at: B, owner: 1 }], new WeakSet()),
    ).toBe(sq.command);
  });
});

describe('a hold in cover or stopped', () => {
  it('never chases, aggressive as the squad may be', () => {
    const [sq] = squadsOf(players, undefined, FULL_FORCES.forces);
    const spots = new Map(
      sq.ids.map(id => [
        id,
        [alive(id)!.x, alive(id)!.y, alive(id)!.z] as [number, number, number],
      ]),
    );
    for (const why of ['cover', 'stop'] as const) {
      sq.command = { kind: 'hold', spots, why, low: new Set([sq.ids[0]]) };
      const o = ordersOf(world, sq, alive);
      expect(o.get(sq.ids[1])).not.toHaveProperty('chase');
      expect(o.get(sq.ids[0])!.crouch).toBe(true);
    }
    sq.command = { kind: 'hold', spots, why: 'hold' };
    expect(ordersOf(world, sq, alive).get(sq.ids[1])).toMatchObject({ chase: true });
  });
});
