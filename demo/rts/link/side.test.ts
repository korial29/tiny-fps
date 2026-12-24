// A remote commander's side (side.ts): our squads from the frames, kept in place for the controls'
// selection, the hero first in his; his death view, his heir, and the takeover's time.
import { describe, expect, it } from 'vitest';
import type { TacticsFrame } from '../../../src/shared/protocol/tactics';
import { DEATH_VIEW } from '../../../src/shared/tactics/data';
import { SHOP } from '../../../src/shared/tactics/force';
import { tacticsDef } from '../../../src/shared/tactics/match';
import type { PlayerState } from '../../../src/shared/types';
import { build } from '../../../src/shared/world';
import { remoteSide } from './side';

const frame = (ids: number[][], keys: [number, number][] = []): TacticsFrame => ({
  points: [],
  squads: ids.map((f, k) => ({
    n: keys[k]?.[0] ?? k,
    wave: keys[k]?.[1] ?? 0,
    order: 'hold',
    aggressive: true,
    formation: 0,
    high: false,
    type: 0,
    ids: f,
  })),
  drops: [],
  bank: 0,
  seen: [],
  seenTypes: [],
  held: [0, 0],
  bought: [0, 0],
  up: [0, 0],
  of: [0, 0],
});
const at = (id: number, down = 0) => ({ id, x: id, y: 0, z: 0, down }) as PlayerState;

describe('a remote commander’s side', () => {
  const world = build(tacticsDef('highline').def);
  let t = 0;
  const r = remoteSide({
    map: 'highline',
    world,
    shop: SHOP,
    team: () => 0,
    hero: () => 5,
    // The crews' ids come after the squads': 32 ours, 40 theirs.
    teamOf: id => (id < 16 || id === 32 ? 0 : 1),
    now: () => t,
  });

  it('keeps each squad in place, the hero first in his', () => {
    r.frame(frame([[1, 2, 5]]));
    const sq = r.side.squads()[0];
    expect(sq.ids).toEqual([5, 1, 2]);
    r.frame(frame([[1, 5, 7]]));
    expect(r.side.squads()[0]).toBe(sq);
    expect(sq.ids).toEqual([5, 1, 7]);
    expect(r.side.points()).toHaveLength(3);
  });

  it('hands on whose plane has come', () => {
    expect(r.side.chances()).toEqual([]);
    r.frame({ ...frame([[1, 5, 7]]), chances: [{ team: 1 }] });
    expect(r.side.chances()).toEqual([{ team: 1 }]);
    r.frame(frame([[1, 5, 7]]));
    expect(r.side.chances()).toEqual([]);
  });

  it('hands on the vehicles, their crews never benched nor taken for fighters', () => {
    expect(r.side.vehicles()).toEqual([]);
    const jeep = { team: 0, slot: 0, kind: 0, state: 'up', driver: 32 } as const;
    r.frame({ ...frame([[1, 5, 7]]), vehicles: [jeep as never] });
    expect(r.side.vehicles()).toEqual([jeep]);
    r.look([at(1), at(20), at(32), at(40)], at(5));
    // Our own driver (32) is drawn; an enemy's crew (40) is aimed at as his vehicle.
    expect(r.side.benched(32)).toBe(false);
    expect(r.side.squads().at(-1)!.ids).toEqual([20]);
  });

  it('tells the hero’s death view, then his heir’s takeover', () => {
    r.look([at(1), at(7), at(20)], at(5));
    expect(r.side.heroStatus()).toBe('up');
    r.look([at(1), at(7)], at(5, 1));
    expect(r.side.heroStatus()).toBe('dying');
    t += DEATH_VIEW;
    expect(r.side.heroStatus()).toBe('down');
    expect(r.heroDowns()).toBe(1);
    // The host gave him his heir's body: up again, the takeover just now.
    r.look([at(1), at(7, 1)], at(5));
    expect(r.side.heroStatus()).toBe('up');
    expect(r.side.sinceTakeover()).toBe(0);
  });

  it('keeps a squad’s number once another is lost, and takes a new one’s for another squad', () => {
    r.frame(frame([[1, 5], [2], [3]]));
    const [first, second, third] = r.side.squads();
    r.look([at(1), at(2), at(3)], at(5));
    r.look([at(1), at(2, 1), at(3)], at(5));
    r.frame(
      frame(
        [[1, 5], [3]],
        [
          [0, 0],
          [2, 0],
        ],
      ),
    );
    expect(r.side.squads().slice(0, 2)).toEqual([first, third]);
    expect(third.n).toBe(2);
    // The lost one's fallen still lie there; its body in a new squad's dropship is not drawn.
    expect(r.side.benched(2)).toBe(false);
    r.frame(
      frame(
        [[1, 5], [2, 4], [3]],
        [
          [0, 0],
          [1, 1],
          [2, 0],
        ],
      ),
    );
    const fresh = r.side.squads()[1];
    expect(fresh).toMatchObject({ n: 1, wave: 1 });
    expect(fresh).not.toBe(second);
    expect(r.side.benched(2)).toBe(true);
    r.look([at(1), at(2), at(3)], at(5));
    expect(r.side.benched(2)).toBe(false);
  });

  it('tells the types of ours and of the enemies in sight alone', () => {
    r.frame({ ...frame([[1, 5]]), seen: [20, 21], seenTypes: [2, -1] });
    r.look([at(1), at(20), at(21), at(22)], at(5));
    expect([...r.side.types()].sort(([a], [b]) => a - b)).toEqual([
      [1, 0],
      [5, 0],
      [20, 2],
    ]);
  });
});
