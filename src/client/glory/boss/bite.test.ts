// Each boss bitten by a xeno: he struggles under it, tear by tear, and nothing of him jumps (boss/bite/).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GLORY_TICKS } from '../../../shared/constants/health';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import type { PlayerState } from '../../../shared/types';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { DOWNED, downed, noneDowned } from '../../pose/report/downed';
import type { Downed } from '../../pose/report/downed';
import { load } from '../../pose/report/run';
import { JOINT as J } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { PULLS } from '../../xeno/feast/data/wrestle';
import { marksOf } from './marks';

const player = (id: number, yaw: number) =>
  ({
    ...STILL,
    id,
    yaw,
    foe: 3 - id,
    ground: true,
    x: 0,
    y: 0,
    z: 0,
    vy: 0,
    pitch: 0,
    hp: 50,
  }) as PlayerState;
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const LEGS = [J.SHIN_L, J.SHIN_R, J.FOOT_L, J.FOOT_R];

interface Frame {
  e: number;
  head: Vec3;
  chest: Vec3;
  legs: Vec3[];
}
/** `kind` in the teeth of a xeno, or held the same with nobody seen at him; let go of at `until`. */
const bitten = (kind: Downed, seen = true, until: number = GLORY_TICKS): Frame[] => {
  const [me, foe] = [player(1, 0), player(2, Math.PI)];
  const act = downed(kind, foe, GLORY_TICKS);
  const looks = new Map([
    [1, { role: ROLE.XENO }],
    [2, { role: ROLE.MARINE }],
  ]);
  const book = new Map<number, Runner>();
  const out: Frame[] = [];
  for (let e = -60; e < GLORY_TICKS + 60; e++) {
    // His act is told ahead of the players, who are drawn late.
    act(e < 0 ? e : e + 6);
    me.z = 1 + (kind === 'dread' ? 1.1 : 0);
    me.lock = foe.lock = e >= 0 && e < until ? GLORY_TICKS - e : 0;
    animate(book, seen ? [foe, me] : [foe], 1 / 60, undefined, undefined, [], undefined, looks);
    const r = book.get(2)!;
    r.s = stance(r).s;
    const { pos } = marksOf(r)!;
    const legs = r.machine || r.goddess ? [] : LEGS.map(j => r.s!.pos[j]);
    out.push({ e, head: pos[J.HEAD], chest: pos[J.CHEST], legs });
  }
  return out;
};
const steps = (shots: Frame[], k: 'head' | 'chest') =>
  shots.slice(1).map((s, i) => ({ e: s.e, by: far(s[k], shots[i][k]) }));

beforeAll(load);
afterAll(noneDowned);

describe.each(DOWNED)('the %s bitten by a xeno', kind => {
  it('struggles at each tear, and is as before once he is up again', () => {
    const [his, still] = [bitten(kind), bitten(kind, false)];
    const off = (k: 'head' | 'chest', e: number) => far(his[e + 60][k], still[e + 60][k]);
    // Nothing before it lands on him.
    expect(off('head', 10)).toBeLessThan(0.005);
    for (const k of ['head', 'chest'] as const) {
      const least = k === 'head' ? 0.07 : 0.035;
      for (const at of PULLS) {
        const moved = Array.from({ length: 13 }, (_, i) => his[60 + at - 4 + i][k]);
        const wide = Math.max(...moved.flatMap(a => moved.map(b => far(a, b))));
        expect(wide, `${k} about ${at}`).toBeGreaterThan(least);
      }
    }
  });

  it('never jumps, nor as he is let go, nor slides on his knees', () => {
    // To his feet again after the whole of it; let go of at 70, until he rises.
    for (const [until, last] of [
      [GLORY_TICKS, GLORY_TICKS + 12],
      [70, GLORY_TICKS - 8],
    ]) {
      const shots = bitten(kind, true, until);
      for (const k of ['head', 'chest'] as const) {
        for (const { e, by } of steps(shots, k).filter(s => s.e > 0 && s.e < last)) {
          expect(by, `${k} at ${e}`).toBeLessThan(k === 'head' ? 0.13 : 0.08);
        }
      }
    }
    const shots = bitten(kind).filter(s => s.e > 40 && s.e < GLORY_TICKS);
    for (const { e, legs } of shots) {
      legs.forEach((at, i) =>
        expect(far(at, shots[0].legs[i]), `leg ${i} at ${e}`).toBeLessThan(0.06),
      );
    }
  });
});
