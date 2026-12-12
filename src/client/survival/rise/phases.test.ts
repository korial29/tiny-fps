import { describe, expect, it } from 'vitest';
import { RISE, RISE_PHASES } from '../../../shared/survival/crawler/data';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, rest, solve } from '../../rig';
import type { Pose } from '../../rig';
import { contacts } from '../../pose/report/contacts';
import { HUMAN } from '../../pose/report/data';
import { anatomy } from '../../pose/report/limits';
import { GETUP, LEAD, PRESSED } from './data';
import { riseFrom } from './phases';
import { talonsAt, twitching } from './rise';

const [STILL, SHAKE] = RISE_PHASES;
const TICKS = RISE * 60;
const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The zombie standing, its elbows a little bent. */
const up = rest([0, 0, 0], 0);
up.rot[J.FOREARM_L] = up.rot[J.FOREARM_R] = axis([1, 0, 0], 0.25);
/** A body lying by its feet, turned `yaw`, on its back, its face or its side. */
const body = (about: Vec3, angle: number, yaw: number): Pose => {
  const p = rest([0.3, 0, 0.2], yaw);
  p.rot[0] = axis(about, angle);
  p.hips = [0, -0.8, 0];
  return p;
};
const BODIES: [string, Pose][] = [
  ['back', body([1, 0, 0], Math.PI / 2, 0)],
  ['back, turned away', body([1, 0, 0], Math.PI / 2, 2)],
  ['face', body([1, 0, 0], -Math.PI / 2, 0)],
  ['side', body([0, 0, 1], Math.PI / 2, 1)],
];
/** The tick of the rise at the get-up's share `u`. */
const tick = (u: number) =>
  Math.round(60 * (STILL + SHAKE - LEAD + u * (TICKS / 60 - STILL - SHAKE + LEAD)));

describe.each(BODIES)('the zombie rising off its %s', (_, corpse) => {
  const at = (n: number) => solve(riseFrom(corpse, up, n / TICKS));

  it('lies still for the first second, then convulses', () => {
    expect(at(60 * STILL - 1).pos).toEqual(at(0).pos);
    const [lay, fit] = [at(0), [8, 20, 30, 44].map(n => at(60 * STILL + n))];
    expect(Math.max(...fit.map(s => dist(s.pos[J.HEAD], lay.pos[J.HEAD])))).toBeGreaterThan(0.05);
  });

  it('stays within a man’s range from its hands and knees up, over the floor, without a jump', () => {
    let was = at(0);
    for (let n = 1; n <= TICKS; n++) {
      const s = at(n);
      s.pos.forEach((p, j) => expect(dist(p, was.pos[j])).toBeLessThan(0.26));
      was = s;
      if (n >= tick(GETUP[0].u)) {
        const out = [...anatomy(s, HUMAN), ...contacts(s, { floor: () => 0 })].filter(
          // A step under a body turning round on it: a few degrees, a brush of the legs.
          o => !/ankle|thigh|shin/.test(o.joint) || o.over > 10,
        );
        expect(out.map(o => `${n} ${o.joint}.${o.dof} ${o.value.toFixed(2)}`)).toEqual([]);
      }
    }
  });

  it('pushes up on planted hands till its elbows lock, then gets up head last', () => {
    const [a, b] = [tick(GETUP[0].u) + 1, tick(PRESSED[0])];
    for (const hand of [J.HAND_L, J.HAND_R]) {
      const from = at(a).pos[hand];
      for (let n = a; n <= b; n++) {
        const p = at(n).pos[hand];
        expect(Math.hypot(p[0] - from[0], p[2] - from[2])).toBeLessThan(0.03);
        expect(p[1]).toBeLessThan(0.15);
      }
      const s = at(tick(GETUP[1].u));
      const arm = dist(s.pos[hand], s.pos[hand - 2]);
      expect(arm).toBeGreaterThan(0.95 * (0.29 + 0.26));
    }
    // Its hips nearly up, its head still hangs.
    const s = at(tick(0.74));
    expect(s.pos[J.PELVIS][1]).toBeGreaterThan(0.7);
    expect(s.pos[J.HEAD][1]).toBeLessThan(s.pos[J.PELVIS][1] + 0.35);
  });

  it('ends in the zombie’s own stance without a pop', () => {
    const [last, end] = [at(TICKS - 1), solve(up)];
    expect(at(TICKS).pos).toEqual(end.pos);
    last.pos.forEach((p, j) => expect(dist(p, end.pos[j])).toBeLessThan(0.03));
  });
});

describe('the rising zombie’s hands', () => {
  it('twitches one finger’s curl as it lies, and grows its talons over the fits', () => {
    const lying = Array.from({ length: 60 * STILL }, (_, n) => n / TICKS);
    expect(Math.max(...lying.map(k => twitching(0.4, 1, k)))).toBeGreaterThan(0.7);
    expect(lying.every(k => twitching(0.4, 0, k) === 0.4)).toBe(true);
    expect(lying.every(k => talonsAt(k) === 0)).toBe(true);
    expect(talonsAt((STILL + SHAKE / 2) / RISE)).toBe(0.5);
    expect(talonsAt((STILL + SHAKE) / RISE)).toBe(1);
    expect(talonsAt(undefined)).toBe(1);
  });
});
