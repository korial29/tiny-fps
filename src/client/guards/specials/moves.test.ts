// The chief's body in his special attacks, as drawn: where his blade is as each blow falls, his hands on the shaft, what a man's
// joints can do, a warning that is no other's, and his way back out of breath.
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import { CRESCENT, SLAM, WHIRL } from '../../../shared/caves/chief/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { loadCavesKit } from '../../caves/kit';
import { add, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { HUMAN } from '../../pose/report/data';
import { FROM } from '../../pose/report/guard';
import { anatomy } from '../../pose/report/limits';
import { load, replay } from '../../pose/report/run';
import { JOINT as J, turn } from '../../rig';
import { HALBERD } from '../data/halberd';
import { setChief, setGuards } from '../state';
import { tellDuel } from './clock';

/** The middle of the blade, up the shaft. */
const BLADE = (HALBERD.edge[0][1] + HALBERD.edge[HALBERD.edge.length - 1][1]) / 2;
interface Seen {
  /** Seconds since it started. */
  t: number;
  pos: Vec3[];
  /** The blade's middle off his feet: to his right, up, ahead. */
  blade: Vec3;
  /** The way of the shaft, the same. */
  way: Vec3;
  /** How far each wrist is off the shaft, right then left. */
  off: number[];
  bad: string[];
}
const own = (yaw: number, v: Vec3): Vec3 => {
  const [x, y, z] = turn([0, -Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], v);
  return [x, y, -z];
};
const seen = (move: string): Seen[] => {
  const all: Seen[] = [];
  replay({ role: 'guard', move }, ({ i, r, s, p }) => {
    const { at, q } = r.bearing!;
    const up = turn(q, [0, 1, 0]);
    const feet: Vec3 = [p.x, p.y, p.z];
    all.push({
      t: (i - FROM) / TICK_HZ,
      pos: s.pos.map(v => own(p.yaw, sub(v, feet))),
      blade: own(p.yaw, sub(add(at, turn(q, [0, BLADE, 0])), feet)),
      way: own(p.yaw, up),
      off: [J.HAND_R, J.HAND_L].map(j => {
        const v = sub(s.pos[j], at);
        return Math.sqrt(Math.max(0, dot(v, v) - dot(v, up) ** 2));
      }),
      bad: anatomy(s, HUMAN).map(v => `${v.joint} ${v.dof}`),
    });
  });
  return all;
};
const at = (all: Seen[], ticks: number): Seen => all[FROM + ticks];

beforeAll(async () => {
  await load();
  await loadCavesKit();
  setGuards([1]);
}, 60000);
afterAll(() => {
  tellDuel(undefined, 0);
  setChief(1, false);
  setGuards();
});

describe("the chief's specials as drawn", () => {
  it('put the blade in the ground ahead of him as each blow of the slam falls', () => {
    const all = seen('chiefslams');
    for (const blow of [SLAM.strike, SLAM.strike + SLAM.gap]) {
      const { blade, pos } = at(all, blow);
      expect(blade[1]).toBeLessThan(0.3);
      expect(blade[2]).toBeGreaterThan(1);
      expect(Math.abs(blade[0])).toBeLessThan(0.35);
      // His knees take it.
      expect(pos[J.PELVIS][1]).toBeLessThan(0.75);
    }
    // Over his head and behind it at the top of his leap.
    const top = at(all, 70);
    expect(top.way[1]).toBeGreaterThan(0.5);
    expect(top.way[2]).toBeLessThan(-0.3);
  });

  it('sweep it low before him where each crescent leaves, from one side, then from the other', () => {
    const all = seen('chiefcrescents');
    for (const [blow, side] of [
      [CRESCENT.warn, 1],
      [CRESCENT.warn + CRESCENT.gap, -1],
    ]) {
      const { blade } = at(all, blow);
      expect(Math.abs(blade[1] - CRESCENT.h)).toBeLessThan(0.3);
      expect(blade[2]).toBeGreaterThan(1.4);
      expect(Math.abs(blade[0])).toBeLessThan(0.7);
      expect(at(all, blow - 5).blade[0] * side).toBeGreaterThan(0.5);
      expect(at(all, blow + 5).blade[0] * side).toBeLessThan(-0.5);
    }
  });

  it('keep it level and under the disc all through the whirl, then leave him bent, a fist on his thigh', () => {
    const all = seen('chiefwhirl');
    for (let k = WHIRL.warn; k <= WHIRL.warn + WHIRL.ticks; k++) {
      const { blade, way } = at(all, k);
      expect(blade[1]).toBeGreaterThan(0.55);
      expect(blade[1]).toBeLessThan(0.95);
      expect(Math.abs(way[1])).toBeLessThan(0.2);
    }
    const stands = at(all, -5).pos[J.HEAD][1];
    const over = WHIRL.warn + WHIRL.ticks;
    for (let k = over + 34; k < over + WHIRL.after - 28; k++) {
      const { pos, way } = at(all, k);
      expect(pos[J.HEAD][1]).toBeLessThan(stands - 0.15);
      expect(way[1]).toBeGreaterThan(0.95);
      const thigh = pos[J.SHIN_L].map((v, c) => 0.8 * v + 0.2 * pos[J.THIGH_L][c]) as Vec3;
      expect(Math.hypot(...sub(pos[J.HAND_L], thigh))).toBeLessThan(0.22);
    }
  });

  it('are told apart, and from his thrust and his swing, in their first fifth of a second', () => {
    const ways = ['chiefslam', 'chiefcrescent', 'chiefwhirl', 'polethrust', 'poleswing'].map(
      move => at(seen(move), 13).way,
    );
    for (const [i, a] of ways.entries()) {
      for (const [j, b] of ways.entries()) {
        if (i < 3 && j > i) {
          const apart = [i, j].every(k => k === 1 || k === 2);
          // The crescent's and the whirl's both go to his right: one on behind him, one level and low.
          expect(Math.acos(dot(a, b)), `${i} ${j}`).toBeGreaterThan(apart ? 0.05 : 0.45);
        }
      }
    }
    const [cut, spin] = ['chiefcrescent', 'chiefwhirl'].map(move => at(seen(move), 21));
    expect(cut.way[1]).toBeGreaterThan(0.2);
    expect(spin.blade[1]).toBeLessThan(0.95);
  });

  it.each([
    'chiefslam',
    'chiefslams',
    'chiefcrescent',
    'chiefcrescents',
    'chiefwhirl',
    'chiefstopped',
  ])('hold the shaft as a man can: %s', move => {
    const all = seen(move);
    const bad = new Map<string, number>();
    for (const f of all) {
      f.bad.forEach(b => bad.set(b, (bad.get(b) ?? 0) + 1));
      expect(f.off[0], `right, ${f.t}`).toBeLessThan(0.1);
      // His left leaves it for his thigh once he is winded.
      const winded = move === 'chiefwhirl' && f.t > (WHIRL.warn + WHIRL.ticks) / TICK_HZ + 0.25;
      if (!winded) {
        expect(f.off[1], `left, ${f.t}`).toBeLessThan(0.1);
      }
    }
    // Knocked out of one, a wrist may go a little past for a frame or two.
    expect([...bad].filter(([, n]) => n > (move === 'chiefstopped' ? 3 : 0))).toEqual([]);
  });
});
