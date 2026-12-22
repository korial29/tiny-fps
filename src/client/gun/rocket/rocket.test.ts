import { describe, expect, it } from 'vitest';
import { ROCKET_LOAD, ROCKET_MAX, ROCKET_TUBES, VOLLEY } from '../../../shared/rocket/constants';
import { STILL } from '../../../shared/physics';
import { build } from '../../../shared/world';
import { MAPS } from '../../../shared/maps';
import { createBody } from '../../body/create';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import { LONG_HOLD, kindOf } from '../kinds';
import { axes, fore, grip } from '../reload';
import { verts } from '../testing';
import { DRUM, ROCKET_FORE, ROCKET_MUZZLE, REACH } from './constants';
import { REST, cycleAt, cycleOf, rocketAt } from './cycle';
import type { Cycle } from './cycle';
import { drum } from './drum';
import { drumFull, launcher, launcherWhole } from './launcher';
import { cutOf, rocket } from './rocket';
import { lights } from './screen';

const LODS = [0, 1, 2];
const dist = (a: Vec3, b: Vec3) => Math.hypot(...a.map((v, i) => v - b[i]));

describe('the rocket launcher’s model', () => {
  // The sight (not in the own view, the close level) and the front grip's bar added about 120
  // far, 570 near, 380 close (2026-12-22).
  it('keeps to its vertex budget at each level: about 650 far, 2 950 near, 7 700 close', () => {
    const n = LODS.map(l => launcherWhole(l).length / STRIDE);
    expect(n[0]).toBeLessThan(670);
    expect(n[1]).toBeLessThan(3000);
    expect(n[2]).toBeLessThan(7900);
  });

  it('has whole triangles, no NaN and unit normals', () => {
    for (const m of [
      ...LODS.flatMap(l => [launcher(l), drum(l), drumFull(l)]),
      ...[1, 2].flatMap(l => [rocket(l), rocket(l, 6)]),
      lights(ROCKET_TUBES),
    ]) {
      expect(m.length % (STRIDE * 3)).toBe(0);
      expect(m.every(Number.isFinite)).toBe(true);
      for (const v of verts(m)) {
        expect(Math.hypot(...v.n)).toBeCloseTo(1, 3);
      }
    }
  });

  it('has its muzzle at the front of the drum', () => {
    for (const l of LODS) {
      const front = Math.min(...verts(launcherWhole(l)).map(v => v.p[2]));
      expect(front).toBeCloseTo(ROCKET_MUZZLE[2], 3);
    }
  });

  it('lights one light a rocket loaded, six at most, the same lights at any count', () => {
    expect(lights(9)).toBe(lights(ROCKET_TUBES));
    expect(lights(-1)).toBe(lights(0));
    expect(lights(0).length).toBe(lights(ROCKET_TUBES).length);
    // A lit light is bright, an empty one faint.
    const bright = (n: number) => verts(lights(n)).filter(v => v.c[1] > 0.5).length;
    expect([0, 1, 3, 6].map(bright)).toEqual([0, 1, 3, 6].map(n => (bright(6) / 6) * n));
  });

  it('never shows the tail of a rocket in its barrel behind the collar', () => {
    for (let f: number = REACH.inside; f <= REACH.loaded; f += 0.002) {
      const tail = Math.max(...verts(rocket(2, cutOf(f))).map(v => v.p[2]));
      expect(f - tail).toBeGreaterThan(0.042);
      expect(f - tail).toBeLessThan(f < REACH.seated ? 0.08 : 0.09);
    }
  });
});

/** Where every rocket of the drum stands, by the barrels' places (nearest first), for comparing two drums. */
const places = (c: Cycle) =>
  c.reach
    .map((f, i) => (f === undefined ? undefined : rocketAt(i, c.turn, f)))
    .filter(p => p !== undefined);
/** The most a rocket of `a` is from the nearest of `b`. */
const apart = (a: Cycle, b: Cycle) =>
  Math.max(0, ...places(a).map(p => Math.min(...places(b).map(q => dist(p, q)))));

describe('the rocket launcher’s drum', () => {
  it('turns a sixth while the trough’s rocket slides in, with no jump as the load ends', () => {
    for (let n = 1; n < ROCKET_TUBES - 1; n++) {
      const [end, next] = [cycleAt(ROCKET_MAX, n, 0.999), cycleAt(ROCKET_MAX, n + 1, 0)];
      expect(end.turn).toBeCloseTo(1, 2);
      expect(apart(end, next), `${n}`).toBeLessThan(0.002);
      expect(apart(next, end), `${n}`).toBeLessThan(0.002);
      expect(end.trough[0]).toBeCloseTo(next.trough[0], 2);
    }
  });

  it('moves by small steps through a load', () => {
    for (let t = 0; t < ROCKET_LOAD - 1; t++) {
      const [a, b] = [t, t + 1].map(k => cycleAt(ROCKET_MAX, 2, k / ROCKET_LOAD));
      expect(apart(a, b)).toBeLessThan(0.025);
    }
  });

  it('empties the barrels a volley launched, and is full again by the next press', () => {
    for (const n of [1, 3, ROCKET_TUBES]) {
      const left = ROCKET_MAX - n;
      const after = cycleAt(left, 0, 0, n);
      expect(places(after).length).toBe(n == ROCKET_TUBES ? 1 : ROCKET_TUBES - n);
      const end = cycleAt(left, 0, 0.999, n);
      expect(apart(end, REST)).toBeLessThan(0.002);
      expect(apart(REST, end)).toBeLessThan(0.002);
    }
  });

  it('holds only the last few rockets when few are left', () => {
    expect(places(cycleAt(3, 0, -1)).length).toBe(3);
    expect(cycleAt(3, 0, -1).trough.length).toBe(0);
    expect(places(cycleAt(0, 0, -1)).length).toBe(0);
  });

  it('follows a player: the sixth rocket flies with `tubes` at five, and a drum let go half turned carries on', () => {
    const p = { id: 9001, rockets: 24, tubes: 5, loading: 1, volley: VOLLEY.ROCKETS };
    cycleOf(p);
    // All six gone, but the one that comes up the trough.
    expect(places(cycleOf({ ...p, rockets: 18, tubes: 0, loading: ROCKET_LOAD })).length).toBe(1);
    const q = { id: 9002, rockets: 24, tubes: 1, loading: 24 };
    const before = cycleOf(q).turn;
    expect(before).toBeGreaterThan(0.3);
    expect(cycleOf({ ...q, rockets: 23, tubes: 0, loading: ROCKET_LOAD }).turn).toBeCloseTo(before);
    // Put away while it loads: nothing flew.
    cycleOf({ ...q, id: 9003 });
    expect(places(cycleOf({ ...q, id: 9003, tubes: 0 })).length).toBe(ROCKET_TUBES);
  });

  it('feeds the barrel over the trough', () => {
    const [x, y] = rocketAt(0, 0, 0);
    expect(Math.atan2(y - rocketAt(0, 3, 0)[1], x - rocketAt(0, 3, 0)[0])).toBeCloseTo(
      DRUM.feed - 2 * Math.PI,
      5,
    );
  });
});

describe('the rocket launcher in the own hands', () => {
  it('has both hands on its grips, looking ahead, up and down', () => {
    const world = build(MAPS.highline);
    const me = { ...STILL, id: 1, x: 0, y: 0, z: 0, yaw: 0, ground: true, ammo: -1 };
    const held = { ...me, rocketed: true, rockets: ROCKET_MAX };
    expect(kindOf(held)).toBe(5);
    for (const pitch of [-0.5, 0, 0.6]) {
      const body = createBody(world);
      for (let i = 0; i < 120; i++) {
        body.update({ ...held, pitch } as never, 1 / 60, 0);
      }
      const eye: Vec3 = [0, 1.6, 0];
      const s = body.pose(eye, 0, pitch)!;
      const ax = axes(s.rot[J.HAND_R], 5);
      const [at] = fore(grip(s.pos[J.HAND_R], s.rot[J.HAND_R], 5), ax, 5);
      const q = s.rot[J.HAND_L];
      const [fing, back] = [turn(q, [0, -1, 0]), turn(q, [1, 0, 0])];
      const left = s.pos[J.HAND_L].map(
        (v, i) => v + fing[i] * LONG_HOLD[0] + back[i] * LONG_HOLD[1],
      ) as Vec3;
      expect(dist(left, at), `${pitch}`).toBeLessThan(0.02);
    }
    expect(ROCKET_FORE[2]).toBeLessThan(0);
  });
});
