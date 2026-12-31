// The chief beaten (docs/CAVES.md "He gets away"), as drawn: he goes on from whatever the last blow found him in, stays where he came
// down, his hands closed on the shaft, and his lips are on his words.
import { beforeAll, describe, expect, it } from 'vitest';
import { SLAM, SPECIAL, WHIRL } from '../../../shared/caves/chief/data';
import { SCENE_TICKS } from '../../../shared/caves/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { ATTACK } from '../../../shared/halberd';
import { CH } from '../../face/features';
import { add, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { FROM, GUARD_MOVES, beats, special, striking } from '../../pose/report/guard';
import { MOVES } from '../../pose/report/moves';
import { load, replay } from '../../pose/report/run';
import { JOINT as J, turn } from '../../rig';
import { loadCavesKit } from '../kit';
import { beaten } from './beaten';
import { WORDS } from './defies.data';
import { CHARGE, SAYS, VANISH } from './escape.data';
import { defying } from './speech';

beforeAll(async () => {
  await load();
  await loadCavesKit();
}, 60000);

const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));

describe('the chief beaten', () => {
  const { warn } = WHIRL;
  it.each([
    ['a thrust', striking(ATTACK.THRUST), 20],
    ['a swing as it strikes', striking(ATTACK.SWING), 38],
    ['the slam, in the air', special(SPECIAL.SLAM), SLAM.warn + 18],
    ['the slam, on the ground', special(SPECIAL.SLAM), SLAM.warn + 46],
    ['the crescent', special(SPECIAL.CRESCENT), 40],
    ['the whirl', special(SPECIAL.WHIRL), warn + 41],
    ['the whirl, further round', special(SPECIAL.WHIRL), warn + 97],
  ])('goes on from where %s had him', (_, before, into) => {
    let last: Vec3[] | undefined;
    let most = 0;
    const from = FROM + into;
    MOVES.taken = {
      ...GUARD_MOVES.chiefbeaten,
      ...{ secs: from / TICK_HZ + 1.2, host: beats(before, from) },
    };
    replay({ role: 'guard', move: 'taken' }, ({ i, r, s, p }) => {
      const now = [...s.pos, r.bearing!.at].map(v => sub(v, [p.x, p.y, p.z]));
      if (last && i >= from) {
        most = Math.max(most, ...now.map((v, j) => far(v, last![j])));
      }
      last = now;
    });
    delete MOVES.taken;
    expect(most).toBeLessThan(0.3);
  });

  it('stays on his knee, his foot and his halberd where they came down, both hands on it', () => {
    let first: Vec3[] | undefined;
    replay({ role: 'guard', move: 'chiefbeaten' }, ({ i, r, s }) => {
      if (i < FROM + 0.8 * TICK_HZ) {
        return;
      }
      const { at, q } = r.bearing!;
      const now = [J.SHIN_L, J.FOOT_L, J.FOOT_R].map(j => s.pos[j]).concat([at]);
      first ??= now.map(v => [...v] as Vec3);
      now.forEach((v, j) => expect(far(v, first![j]), `${j} at ${i}`).toBeLessThan(0.004));
      expect(at[1]).toBeCloseTo(0, 1);
      expect(s.pos[J.SHIN_L][1]).toBeLessThan(0.13);
      const up = turn(q, [0, 1, 0]);
      for (const hand of [J.HAND_L, J.HAND_R]) {
        const off = sub(s.pos[hand], at);
        const along = off.reduce((n, c, k) => n + c * up[k], 0);
        const by = far(off, [up[0] * along, up[1] * along, up[2] * along]);
        expect(by, `hand ${hand} at ${i}`).toBeLessThan(0.1);
      }
      expect(far(s.pos[J.HAND_L], s.pos[J.HAND_R])).toBeGreaterThan(0.12);
    });
  });

  it('has his eyes on the player as he speaks and until he is gone, his blade lit again by then', () => {
    const eyes: Vec3 = add([0, 1.6, 0], [0, 0, 3]);
    expect(beaten(0.5, eyes).watch).toBeUndefined();
    for (let t = SAYS; t < VANISH; t += 0.1) {
      expect(beaten(t, eyes).watch).toEqual(eyes);
    }
    expect(beaten(0, eyes).power).toBeGreaterThan(0.9);
    expect(beaten(CHARGE - 0.3, eyes).power).toBeLessThan(0.2);
    expect(beaten(VANISH, eyes).power).toBeGreaterThan(0.95);
  });
});

describe('his last line', () => {
  const at = (s: number, ch: number) => defying(SAYS + s)!.w.find(([c]) => c === ch)![1];
  const open = (s: number) => Math.max(0, at(s, CH.JAW));

  it('is over in time for a look, and the place is seen empty', () => {
    const over = SAYS + WORDS.at(-1)![3];
    expect(VANISH - over).toBeGreaterThanOrEqual(0.35);
    expect(CHARGE).toBeLessThan(VANISH);
    expect(SCENE_TICKS.escape / TICK_HZ - VANISH).toBeGreaterThanOrEqual(1.4);
    expect(SCENE_TICKS.escape / TICK_HZ).toBeLessThanOrEqual(7.6);
  });

  it('is on his lips: open on each vowel, shut on the "m", round on "soon"', () => {
    for (const [word, , vowel] of WORDS) {
      expect(open(vowel), word).toBeGreaterThan(0.1);
    }
    expect(open(0.47)).toBeGreaterThan(0.5);
    expect(open(2.575)).toBeLessThan(0.05);
    expect(at(2.575, CH.PRESS)).toBeGreaterThan(0.6);
    expect(at(3.48, CH.PUCKER)).toBeGreaterThan(0.9);
    expect(open(3.9)).toBeLessThan(0.05);
    // His scorn, on the last word.
    expect(at(3.9, CH.SNEER)).toBeGreaterThan(0.6);
  });
});
