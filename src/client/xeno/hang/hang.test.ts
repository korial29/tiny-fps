// The brood under a ceiling in motion (hang.ts), on the pose report's own moves (pose/report/hang.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import { MODE, SIDE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { load, replay } from '../../pose/report/run';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { diveOf, setDive } from './dive';

interface Seen {
  p: PlayerState;
  pos: Vec3[];
  /** Up of the chest's front: 1 on its back, -1 on its belly. */
  front: number;
  dive: number;
  /** Where its paws are told to be (PAWS). */
  paws: Vec3[];
}
const play = (move: string): Seen[] => {
  const all: Seen[] = [];
  replay({ role: 'xeno', move }, ({ p, s, r }) => {
    all.push({
      p: { ...p },
      pos: s.pos.map(v => [...v] as Vec3),
      front: turn(s.rot[J.CHEST], [0, 0, -1])[1],
      dive: diveOf(p.id),
      paws: r.fours?.hang?.on ? r.fours.hang.body.paws.map(v => [...v] as Vec3) : [],
    });
  });
  return all;
};
const PAWS = [J.TOE_L, J.TOE_R, J.HAND_L, J.HAND_R];
const gap = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hangs = ({ p }: Seen) => p.mode === MODE.CLING && p.wall === SIDE.CEILING;
/** The rock over it, 0.6 m over its feet's place. */
const under = (s: Seen, j: number) => s.p.y + 0.6 - s.pos[j][1];

beforeAll(load);

describe('under a ceiling, in motion', () => {
  it('crawls paw after paw, each still on the rock as it holds: no hand slides after the body', () => {
    const run = play('hangcrawl').slice(30);
    PAWS.forEach((j, i) => {
      const slid: number[] = [];
      for (let k = 1; k < run.length; k++) {
        const [a, b] = [run[k - 1], run[k]];
        if (gap(a.paws[i], b.paws[i]) < 5e-4) {
          slid.push(gap(a.pos[j], b.pos[j]));
        }
      }
      // It holds a good part of the stride, and goes 6 cm a frame meanwhile.
      expect(slid.length / run.length).toBeGreaterThan(0.2);
      expect(slid.reduce((sum, v) => sum + v, 0) / slid.length).toBeLessThan(0.018);
    });
  });

  it('is never quite still as it waits', () => {
    const run = play('hangwait').slice(60);
    for (const j of [J.CHEST, J.HEAD, J.PELVIS]) {
      const ys = run.map(s => s.pos[j][1]);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.01);
    }
  });

  it('lets its hind legs go before it drops, its hands still on the rock', () => {
    const run = play('hangdrop');
    const last = run.length - 1 - [...run].reverse().findIndex(hangs);
    expect(run[last].dive).toBeGreaterThan(0);
    const legs = [J.TOE_L, J.TOE_R].map(j => under(run[last], j));
    expect(Math.min(...legs)).toBeGreaterThan(0.5);
    for (const j of [J.HAND_L, J.HAND_R]) {
      expect(under(run[last], j)).toBeLessThan(0.2);
    }
  });

  it('turns over in the air and lands on its feet', () => {
    const run = play('hangdrop');
    const land = run.findIndex(s => s.p.ground);
    expect(land).toBeGreaterThan(0);
    expect(run[land].front).toBeLessThan(0.3);
    const { pos, p } = run[land];
    expect(Math.min(pos[J.TOE_L][1], pos[J.TOE_R][1]) - p.y).toBeLessThan(0.3);
    expect(pos[J.HEAD][1]).toBeGreaterThan(pos[J.PELVIS][1]);
  });

  it('falls limp, killed up there: low on the floor at the end', () => {
    const end = play('hangkill').at(-1)!;
    expect(end.pos[J.PELVIS][1]).toBeLessThan(0.6);
    expect(end.pos[J.HEAD][1]).toBeLessThan(0.6);
  });

  it('warns for the one that dives alone', () => {
    setDive(7, 12);
    expect([diveOf(7), diveOf(8)]).toEqual([12, 0]);
    setDive(-1, 0);
    expect(diveOf(7)).toBe(0);
  });
});
