import { describe, expect, it } from 'vitest';
import { CLING_WALK, XENO_PACE } from '../constants/health';
import { RUN_SPEED } from '../constants/core';
import { SPRINT_SPEED, WALL_KICK_SPEED } from '../constants/movement';
import { KEY, MODE } from '../types';
import { MARINE, XENO, EAST, WEST, at, go } from '../../../test/xeno';

/** Its walk on a wall. */
const WALK = XENO.run * CLING_WALK;
/** Running: forward with the sprint, which a wall is taken hold of with. */
const RUN = KEY.FORWARD | KEY.SPRINT;

describe('its speed and its jumps', () => {
  it('runs a little faster than a man, gets there as fast, and jumps twice as high', () => {
    const top = (kit: typeof XENO, keys: number) => {
      const p = at(-20, 0, { z: 50, yaw: 0 });
      let t = 0;
      for (let k = 0; k < 400; k++) {
        go(p, keys, 0, 0, kit);
        t = -p.vz < (keys & KEY.SPRINT ? kit.sprint : kit.run) - 0.01 ? k : t;
      }
      return [-p.vz, t];
    };
    const [[xr, xt], [mr, mt]] = [top(XENO, KEY.FORWARD), top(MARINE, KEY.FORWARD)];
    expect(xr).toBeCloseTo(XENO_PACE * mr, 4);
    expect(xt).toBe(mt);
    const [[xs, xst], [ms, mst]] = [top(XENO, RUN), top(MARINE, RUN)];
    expect(xs).toBeCloseTo(XENO_PACE * ms, 4);
    // A little only (the user, 2026-11-16): twice a man's speed left no one a chance.
    expect(XENO_PACE).toBeLessThan(1.5);
    expect(xst).toBe(mst);
    const peak = (kit: typeof XENO) => {
      const p = at(-20, 0, { z: 50 });
      go(p, KEY.JUMP, 0, 0, kit);
      let y = 0;
      for (let k = 0; k < 120; k++) {
        go(p, 0, 0, 0, kit);
        y = Math.max(y, p.y);
      }
      return y;
    };
    expect(peak(XENO) / peak(MARINE)).toBeCloseTo(2, 1);
  });
});

describe('the xenomorph on a wall', () => {
  it('clings to a wall it walks into, climbs it and pulls itself up onto its top', () => {
    const p = at(0, 0);
    const modes = new Set<number>();
    for (let k = 0; k < 200 && !(p.mode === MODE.GROUND && p.y > 4); k++) {
      go(p, RUN);
      modes.add(p.mode);
    }
    expect([...modes]).toEqual(expect.arrayContaining([MODE.CLING, MODE.CLIMB]));
    expect(p.mode).toBe(MODE.GROUND);
    expect(p.y).toBe(5);
    expect(p.x).toBeGreaterThan(1);
    // The marine walks into the same wall and stays at its foot.
    const m = at(0, 0);
    for (let k = 0; k < 200; k++) {
      go(m, RUN, EAST, 0, MARINE);
      expect(m.mode).not.toBe(MODE.CLING);
    }
    expect(m.y).toBe(0);
  });

  it('takes hold of a wall only running into it: forward without the sprint walks into it', () => {
    const p = at(0, 0);
    for (let k = 0; k < 100; k++) {
      go(p, KEY.FORWARD);
      expect(p.mode).not.toBe(MODE.CLING);
    }
    expect(p.y).toBe(0);
    go(p, RUN);
    expect(p.mode).toBe(MODE.CLING);
    const q = at(0.2, 2, { mode: MODE.AIR, ground: false });
    go(q, KEY.FORWARD);
    expect(q.mode).not.toBe(MODE.CLING);
    go(q, RUN);
    expect(q.mode).toBe(MODE.CLING);
    // On the wall, the sprint can go: it climbs on.
    const y = q.y;
    go(q, KEY.FORWARD);
    expect([q.mode, q.y > y]).toEqual([MODE.CLING, true]);
  });

  it('takes hold of a wall it faces in the air, not one beside it', () => {
    const p = at(0.2, 2, { mode: MODE.AIR, ground: false });
    go(p, RUN);
    expect(p.mode).toBe(MODE.CLING);
    // Along the wall, looking along it: no hold.
    const q = at(0.2, 2, { mode: MODE.AIR, ground: false, yaw: 0 });
    go(q, RUN, 0);
    expect(q.mode).not.toBe(MODE.CLING);
  });

  it('goes down and along it, stays put with no key, lets go on crouch and kicks off on a jump', () => {
    const p = at(0.2, 3, { mode: MODE.AIR, ground: false });
    go(p, RUN);
    expect(p.mode).toBe(MODE.CLING);
    const y = p.y;
    go(p, 0);
    expect(p.y).toBe(y);
    go(p, KEY.BACK);
    expect(p.y).toBeCloseTo(y - WALK / 60, 4);
    // Facing +x, the right is +z; looking away from the wall, the right is -z.
    const z = p.z;
    go(p, KEY.RIGHT);
    expect(p.z).toBeGreaterThan(z);
    go(p, KEY.RIGHT, WEST);
    expect(p.z).toBeCloseTo(z, 5);
    expect(p.mode).toBe(MODE.CLING);
    // A jump looking away and up, out of the wall as the turned view sees it: off it, and down.
    go(p, KEY.JUMP, WEST, 1.2);
    expect(p.mode).toBe(MODE.AIR);
    expect(p.vx).toBeLessThan(-5);
    expect(p.vy).toBeLessThan(0);
    // It does not take hold of the wall it kicked off before it lands.
    for (let k = 0; k < 5; k++) {
      go(p, RUN, EAST);
      expect(p.mode).not.toBe(MODE.CLING);
    }
    const q = at(0.2, 3, { mode: MODE.AIR, ground: false });
    go(q, RUN);
    go(q, KEY.CROUCH);
    expect(q.mode).toBe(MODE.AIR);
  });

  it('takes its wall for a floor: W goes where the look heads on it, A and D across (the user, 2026-11-16)', () => {
    // On the wall east of it, +z is along it to the right; yaw π looks toward +z.
    const on = () => {
      const p = at(0.2, 3, { mode: MODE.AIR, ground: false });
      go(p, RUN);
      expect(p.mode).toBe(MODE.CLING);
      return p;
    };
    const SOUTH = Math.PI;
    let p = on();
    let [y, z] = [p.y, p.z];
    go(p, KEY.FORWARD, SOUTH);
    expect(p.z - z).toBeCloseTo(WALK / 60, 4);
    expect(p.y).toBeCloseTo(y, 5);
    // Looking that way, the right is down the wall and the left up it.
    [y, z] = [p.y, p.z];
    go(p, KEY.RIGHT, SOUTH);
    expect(p.y - y).toBeCloseTo(-WALK / 60, 4);
    expect(p.z).toBeCloseTo(z, 5);
    go(p, KEY.LEFT, SOUTH);
    expect(p.y).toBeCloseTo(y, 4);
    // Half way between the wall and along it: up and along at once, no faster than straight up.
    p = on();
    [y, z] = [p.y, p.z];
    go(p, KEY.FORWARD, (EAST + 2 * Math.PI + SOUTH) / 2 - Math.PI);
    const [dy, dz] = [p.y - y, p.z - z];
    expect(dy).toBeGreaterThan(0.03);
    expect(dz).toBeGreaterThan(0.03);
    expect(Math.sqrt(dy * dy + dz * dz)).toBeCloseTo(WALK / 60, 4);
    // Two keys at once go no faster than one.
    p = on();
    [y, z] = [p.y, p.z];
    go(p, KEY.FORWARD | KEY.RIGHT);
    expect(Math.sqrt((p.y - y) ** 2 + (p.z - z) ** 2)).toBeCloseTo(WALK / 60, 4);
  });

  it('walks on a wall, and with the sprint key runs as on a floor (the user, 2026-11-16)', () => {
    // Up the tower from a stand on it: a walk, slower than a man runs.
    const p = at(-49.8, 2, { mode: MODE.AIR, ground: false, yaw: WEST });
    go(p, RUN, WEST);
    expect(p.mode).toBe(MODE.CLING);
    let y = p.y;
    go(p, KEY.FORWARD, WEST);
    expect((p.y - y) * 60).toBeCloseTo(WALK, 3);
    expect(WALK).toBeLessThan(RUN_SPEED);
    // The sprint key: its run at once, then its sprint got to as on a floor, faster than a man's.
    y = p.y;
    go(p, RUN, WEST);
    expect((p.y - y) * 60).toBeCloseTo(XENO.run, 3);
    expect(XENO.sprint).toBeGreaterThan(SPRINT_SPEED);
    const g = at(-20, 0, { z: 50, yaw: 0 });
    let [t, tg] = [0, 0];
    for (let k = 0; k < 90; k++) {
      y = p.y;
      go(p, RUN, WEST);
      go(g, RUN, 0);
      t = (p.y - y) * 60 < XENO.sprint - 0.01 ? k : t;
      tg = -g.vz < XENO.sprint - 0.01 ? k : tg;
    }
    expect(p.mode).toBe(MODE.CLING);
    expect((p.y - y) * 60).toBeCloseTo(XENO.sprint, 3);
    expect(Math.abs(t - tg)).toBeLessThanOrEqual(8);
    // The sprint let go, it falls back to its walk.
    for (let k = 0; k < 45; k++) {
      y = p.y;
      go(p, KEY.FORWARD, WEST);
    }
    expect(p.mode).toBe(MODE.CLING);
    expect((p.y - y) * 60).toBeCloseTo(WALK, 3);
  });

  it('runs on up a wall at the speed it ran into it', () => {
    const p = at(-30, 0, { yaw: EAST });
    let v = 0;
    for (let k = 0; k < 300 && p.mode !== MODE.CLING; k++) {
      v = Math.sqrt(p.vx * p.vx + p.vz * p.vz);
      go(p, RUN);
    }
    expect(p.mode).toBe(MODE.CLING);
    expect(v).toBeGreaterThan(XENO.run + 1);
    const y = p.y;
    go(p, RUN);
    expect((p.y - y) * 60).toBeGreaterThan(v - 0.1);
  });

  it('leaps where the view turned over onto the wall looks (the user, 2026-11-16, after Aliens versus Predator)', () => {
    const jump = (yaw: number, pitch: number) => {
      const p = at(0.2, 3, { mode: MODE.AIR, ground: false });
      go(p, RUN);
      expect(p.mode).toBe(MODE.CLING);
      go(p, KEY.JUMP, yaw, pitch);
      expect(p.mode).toBe(MODE.AIR);
      return [p.vx, p.vy, p.vz];
    };
    // Looking at the wall, the view looks up it: up, pushed off it.
    let [vx, vy, vz] = jump(EAST, 0);
    expect(vy).toBeGreaterThan(8);
    expect(vx).toBeLessThanOrEqual(-WALL_KICK_SPEED / 2 + 1e-4);
    expect(Math.abs(vz)).toBeLessThan(1e-4);
    // Looking along it (toward +z), along it.
    [vx, vy, vz] = jump(Math.PI, 0);
    expect(vz).toBeGreaterThan(8);
    expect(Math.abs(vy)).toBeLessThan(1);
    // Looking away from it, down it.
    [vx, vy, vz] = jump(WEST, 0);
    expect(vy).toBeLessThan(-8);
    expect(vx).toBeLessThan(0);
  });

  it('walks down off the wall onto the floor', () => {
    const p = at(0.2, 0.5, { mode: MODE.AIR, ground: false });
    go(p, RUN);
    expect(p.mode).toBe(MODE.CLING);
    for (let k = 0; k < 20 && p.mode === MODE.CLING; k++) {
      go(p, KEY.BACK);
    }
    expect(p.mode).toBe(MODE.GROUND);
    expect(p.y).toBe(0);
  });

  it('climbs a tower as high as it goes, with no time limit', () => {
    const p = at(-49.5, 0, { yaw: WEST });
    for (let k = 0; k < 500 && p.y < 29; k++) {
      go(p, RUN, WEST);
    }
    expect(p.y).toBeGreaterThan(29);
  });
});
