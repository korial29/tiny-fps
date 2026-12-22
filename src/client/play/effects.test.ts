import { describe, expect, it } from 'vitest';
import { BLOW } from '../../shared/constants/health';
import { DASH_COOLDOWN, DASH_TICKS } from '../../shared/constants/movement';
import { STILL } from '../../shared/physics';
import { CUT, EV, KEY, MODE, SIDE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { BLIND, createEffects, glareAt, stepLength, stepping } from './effects';
import type { Effects } from './effects';

const DT = 1 / 60;
const me = (over: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});
type Fx = ReturnType<typeof createEffects>;
/** Runs the frames of `seconds` on the same state (a sprint is one with a speed), then returns the effects. */
const run = (fx: Fx, state: PlayerState | undefined, seconds: number, keys = 0) => {
  for (let t = 0; t < seconds; t += DT) {
    fx.update(state, keys, DT);
  }
  return fx;
};
/** A player running along x at v m/s: where it is after `t` seconds. */
const at = (v: number, t: number, over: Partial<PlayerState> = {}) =>
  me({ x: v * t, vx: v, ...over });

describe('bob', () => {
  const walk = (over: Partial<PlayerState>) => {
    const fx = createEffects();
    let peak = 0;
    for (let i = 0; i < 120; i++) {
      fx.update(me({ x: i * 0.1, ...over }), KEY.FORWARD, DT);
      peak = Math.max(peak, Math.abs(fx.dy));
    }
    return peak;
  };

  it('moves the eye while walking on the ground', () => {
    expect(walk({})).toBeGreaterThan(0.01);
  });

  it('stays still when standing, and when walking in the air', () => {
    expect(run(createEffects(), me(), 1).dy).toBe(0);
    expect(walk({ mode: MODE.AIR, ground: false })).toBe(0);
  });

  it('follows the distance walked, not the time passed', () => {
    const fx = createEffects();
    fx.update(me({ x: 0 }), 0, DT);
    fx.update(me({ x: 0.3 }), 0, DT);
    expect(fx.dy).not.toBe(0);
    const still = createEffects();
    still.update(me({ x: 0 }), 0, DT);
    still.update(me({ x: 0 }), 0, DT);
    expect(still.dy).toBe(0);
  });

  it('ignores a respawn jump', () => {
    const fx = createEffects();
    fx.update(me({ x: 0 }), 0, DT);
    fx.update(me({ x: 30 }), 0, DT);
    expect(fx.dy).toBe(0);
    expect(fx.stride).toBe(0);
  });

  it('is lower at the footfall, and a step is longer at a sprint', () => {
    const fx = createEffects();
    // One stride: the footfall (a whole number of steps) is where the eye is lowest.
    const d = stepLength(6);
    let low = 0;
    let x = 0;
    while (fx.stride < 1) {
      x += 0.05;
      fx.update(me({ x, vx: 6 }), 0, DT);
      low = Math.min(low, fx.dy);
    }
    expect(x).toBeGreaterThanOrEqual(d);
    expect(x).toBeLessThan(d + 0.06);
    expect(fx.dy).toBeLessThan(0);
    expect(stepLength(9)).toBeGreaterThan(stepLength(6));
  });

  it('dips as a drawn foot lands when it has the legs’ phase: a whole step each half of it', () => {
    const fx = createEffects();
    const dy: number[] = [];
    for (let i = 0; i < 120; i++) {
      // The legs at 1.5 strides a second, a foot down at phases 0 and 0.5.
      const phase = (i * DT * 1.5) % 1;
      fx.update(me({ x: i * 0.1, vx: 6 }), 0, DT, undefined, phase);
      expect(fx.stride).toBeCloseTo(2 * phase);
      dy.push(fx.dy);
    }
    // In the last stride (frames 80 to 119), lowest at a foot down, highest between.
    const at = (ph: number) =>
      dy[80 + Math.round(((ph - ((80 * DT * 1.5) % 1) + 1) % 1) / (DT * 1.5))];
    expect(at(0.5)).toBeLessThan(at(0.25));
    expect(at(0.5)).toBeLessThan(at(0.75));
  });

  it('counts the steps along a wall too, and not on a slide or in the air', () => {
    expect([MODE.GROUND, MODE.CROUCH, MODE.WALLRUN].map(mode => stepping(me({ mode })))).toEqual([
      true,
      true,
      true,
    ]);
    expect(
      [MODE.AIR, MODE.SLIDE, MODE.HANG, MODE.CLIMB].map(mode => stepping(me({ mode }))),
    ).toEqual([false, false, false, false]);
    const fx = createEffects();
    fx.update(me({ mode: MODE.WALLRUN, wall: SIDE.EAST }), 0, DT);
    fx.update(me({ mode: MODE.WALLRUN, wall: SIDE.EAST, z: -0.5, vz: -8 }), 0, DT);
    expect(fx.stride).toBeCloseTo(0.5 / stepLength(8));
    // The steps on a wall bob the eye only as the wall-run's bob eases in.
    expect(Math.abs(fx.dy)).toBeLessThan(0.01);
  });

  it('dips the eye and pulses the roll at each step on a wall', () => {
    const fx = createEffects();
    const run1 = me({ mode: MODE.WALLRUN, wall: SIDE.EAST, vz: -9 });
    const [dy, roll]: number[][] = [[], []];
    for (let i = 0; i < 120; i++) {
      fx.update(run1, 0, DT, undefined, (i * DT * 2) % 1);
      [dy[i], roll[i]] = [fx.dy, fx.roll];
    }
    // Settled (the last second): a foot lands at phase 0 and 0.5, the eye lowest there.
    const at = (ph: number) => 60 + Math.round(((ph - ((60 * DT * 2) % 1) + 1) % 1) / (DT * 2));
    expect(dy[at(0)]).toBeLessThan(dy[at(0.25)] - 0.04);
    expect(dy[at(0.5)]).toBeLessThan(dy[at(0.75)] - 0.04);
    // The roll pulses either way of its lean, one step then the other.
    expect(Math.abs(roll[at(0.25)] - roll[at(0.75)])).toBeGreaterThan(0.015);
  });
});

describe('roll', () => {
  it('leans right when strafing right, left for left, and settles back', () => {
    const fx = createEffects();
    run(fx, me(), 1, KEY.RIGHT);
    expect(fx.roll).toBeGreaterThan(0.02);
    run(fx, me(), 1, KEY.LEFT);
    expect(fx.roll).toBeLessThan(-0.02);
    run(fx, me(), 2);
    expect(Math.abs(fx.roll)).toBeLessThan(1e-3);
  });

  it('does not lean when both or none are held', () => {
    const fx = createEffects();
    run(fx, me(), 1, KEY.LEFT | KEY.RIGHT);
    expect(fx.roll).toBeCloseTo(0);
  });

  it('leans away from the wall of a wall-run, whichever way the player looks', () => {
    const run8 = (wall: number, yaw: number) =>
      run(createEffects(), me({ mode: MODE.WALLRUN, wall, yaw, vx: 8 }), 1).roll;
    // At yaw 0 the right hand is east; at a quarter turn left (yaw π/2) it is north.
    expect(run8(SIDE.EAST, 0)).toBeLessThan(-0.1);
    expect(run8(SIDE.WEST, 0)).toBeGreaterThan(0.1);
    expect(run8(SIDE.NORTH, Math.PI / 2)).toBeLessThan(-0.1);
    expect(run8(SIDE.SOUTH, Math.PI / 2)).toBeGreaterThan(0.1);
  });

  it('overshoots the wall-run lean a little on the entry, then settles', () => {
    const fx = createEffects();
    let most = 0;
    for (let t = 0; t < 1; t += DT) {
      fx.update(me({ mode: MODE.WALLRUN, wall: SIDE.WEST, vz: -8 }), 0, DT);
      most = Math.max(most, fx.roll);
    }
    expect(most).toBeGreaterThan(fx.roll * 1.08);
    expect(most).toBeLessThan(fx.roll * 1.4);
  });

  it('tilts on a slide, and comes back', () => {
    const fx = run(createEffects(), me({ mode: MODE.SLIDE, vx: 8 }), 1);
    expect(fx.roll).toBeGreaterThan(0.03);
    expect(Math.abs(run(fx, me(), 2).roll)).toBeLessThan(1e-3);
  });
});

describe('field of view', () => {
  it('stays put at a run, and widens with speed up to the sprint', () => {
    expect(run(createEffects(), at(6, 0), 1).fov).toBeCloseTo(0);
    const mid = run(createEffects(), at(7.5, 0), 1).fov;
    const top = run(createEffects(), at(9, 0), 1).fov;
    expect(mid).toBeGreaterThan(1);
    expect(top).toBeGreaterThan(mid);
    expect(top).toBeLessThan(6);
  });

  it('punches on a dash, sharply, then eases back to the speed of the moment', () => {
    const fx = run(createEffects(), at(9, 0), 1);
    const sprint = fx.fov;
    const burst = at(16, 0, { dash: DASH_COOLDOWN });
    run(fx, burst, 3 * DT);
    const early = fx.fov;
    expect(early).toBeGreaterThan(sprint + 3);
    run(fx, burst, (DASH_TICKS - 3) * DT);
    const peak = fx.fov;
    expect(peak).toBeGreaterThan(sprint + 6);
    // The burst is over, the speed is the exit speed's: the punch falls over about half a second.
    const after = at(10, 0, { dash: DASH_COOLDOWN - DASH_TICKS });
    run(fx, after, 0.1);
    expect(fx.fov).toBeLessThan(peak);
    run(fx, after, 1);
    expect(fx.fov).toBeCloseTo(sprint, 0);
  });
});

describe('speed lines', () => {
  it('are off below the sprint speed and on above it', () => {
    expect(run(createEffects(), at(3, 0), 1).lines).toBe(0);
    expect(run(createEffects(), at(6, 0), 1).lines).toBe(0);
    expect(run(createEffects(), at(6.5, 0), 1).lines).toBeCloseTo(0);
    expect(run(createEffects(), at(9, 0), 1).lines).toBeGreaterThan(0.2);
  });

  it('are stronger on a dash, and fade after it', () => {
    const fx = run(createEffects(), at(9, 0), 1);
    const sprint = fx.lines;
    expect(sprint).toBeLessThan(0.5);
    run(fx, at(16, 0, { dash: DASH_COOLDOWN }), 8 * DT);
    expect(fx.lines).toBeGreaterThan(0.7);
    expect(fx.lines).toBeLessThanOrEqual(1);
    run(fx, at(0, 0), 2);
    expect(fx.lines).toBeLessThan(0.01);
  });
});

describe('eye', () => {
  /** The lowest and the highest the eye is drawn at over the seconds after a hit. */
  const after = (hit: { ev: number; fall: number }, seconds = 1.5) => {
    const fx = createEffects();
    fx.update(me(), 0, DT);
    fx.update(me(), 0, DT, hit);
    let [lo, hi] = [fx.dy, fx.dy];
    for (let t = 0; t < seconds; t += DT) {
      fx.update(me(), 0, DT);
      [lo, hi] = [Math.min(lo, fx.dy), Math.max(hi, fx.dy)];
    }
    return { fx, lo, hi };
  };

  it('dips on a landing by how hard it was, and recovers with a little overshoot', () => {
    const soft = after({ ev: EV.LAND, fall: 6 });
    const hard = after({ ev: EV.LAND, fall: 16 });
    expect(soft.lo).toBeLessThan(-0.03);
    expect(hard.lo).toBeLessThan(-0.1);
    expect(hard.lo / soft.lo).toBeGreaterThan(2);
    expect(hard.lo).toBeGreaterThan(-0.4);
    expect(hard.hi).toBeGreaterThan(0.005);
    expect(hard.hi).toBeLessThan(0.1);
    expect(Math.abs(hard.fx.dy)).toBeLessThan(1e-3);
  });

  it('caps the dip of a very long fall', () => {
    expect(after({ ev: EV.LAND, fall: 60 }).lo).toBeCloseTo(after({ ev: EV.LAND, fall: 20 }).lo);
  });

  it('lifts a little on a jump', () => {
    for (const ev of [EV.JUMP, EV.DOUBLE]) {
      const { hi, lo, fx } = after({ ev, fall: 0 });
      expect(hi).toBeGreaterThan(0.02);
      expect(hi).toBeLessThan(0.1);
      expect(lo).toBeGreaterThan(-0.03);
      expect(Math.abs(fx.dy)).toBeLessThan(1e-3);
    }
  });

  it('looks up a touch with the push, turns and rolls to alternate sides, and settles', () => {
    const fx = run(createEffects(), me(), 0.2);
    const look = () => {
      fx.update(me({ mode: MODE.AIR, vy: 7 }), 0, DT, { ev: EV.JUMP, fall: 0 });
      let [up, yaw, roll] = [0, 0, 0];
      for (let t = 0; t < 0.15; t += DT) {
        fx.update(me({ mode: MODE.AIR, vy: 7 - 20 * t }), 0, DT);
        [up, yaw, roll] = [Math.max(up, fx.pitch), yaw + fx.yaw, roll + fx.roll];
      }
      return { up, yaw, roll };
    };
    const [a, b] = [look(), look()];
    expect(a.up).toBeGreaterThan(0.02);
    expect(a.up).toBeLessThan(0.05);
    expect(Math.sign(a.yaw)).toBe(-Math.sign(b.yaw));
    expect(Math.sign(a.roll)).toBe(-Math.sign(b.roll));
    run(fx, me(), 1);
    expect(Math.abs(fx.pitch) + Math.abs(fx.yaw) + Math.abs(fx.roll)).toBeLessThan(1e-3);
  });

  it('kicks off a wall on the right: the roll goes past level, the look turns left, both settle', () => {
    // SIDE 1: the wall toward +x, on the right of a runner facing -z.
    const run1 = me({ mode: MODE.WALLRUN, wall: 1, vz: -8 });
    const fx = run(createEffects(), run1, 0.5);
    expect(fx.roll).toBeLessThan(-0.1);
    fx.update(me({ mode: MODE.AIR, wall: 1, vy: 7, vx: -6 }), 0, DT, {
      ev: EV.JUMP | EV.WALLRUN_END,
      fall: 0,
    });
    let [most, yaw] = [-Infinity, 0];
    for (let t = 0; t < 0.4; t += DT) {
      fx.update(me({ mode: MODE.AIR, wall: 1, vy: 7 - 20 * t, vx: -6 }), 0, DT);
      [most, yaw] = [Math.max(most, fx.roll), Math.max(yaw, fx.yaw)];
    }
    // The lean out rights itself past level, toward the wall it left.
    expect(most).toBeGreaterThan(0.005);
    expect(most).toBeLessThan(0.08);
    expect(yaw).toBeGreaterThan(0.03);
    run(fx, me(), 1);
    expect(Math.abs(fx.pitch) + Math.abs(fx.yaw) + Math.abs(fx.roll)).toBeLessThan(1e-3);
  });

  it('eases down to the eye height of a slide or a crouch, and back up', () => {
    const fx = run(createEffects(), me(), 0.2);
    expect(fx.dy).toBe(0);
    fx.update(me({ mode: MODE.SLIDE }), 0, DT);
    // The physics eye dropped 0.9 m at once: the drawn one has not followed yet.
    expect(fx.dy).toBeGreaterThan(0.6);
    run(fx, me({ mode: MODE.SLIDE }), 1);
    expect(Math.abs(fx.dy)).toBeLessThan(0.01);
    // Standing up: the drawn eye starts low and rises.
    fx.update(me(), 0, DT);
    expect(fx.dy).toBeLessThan(-0.6);
    expect(fx.dy).toBeGreaterThan(-1);
    run(fx, me(), 1);
    expect(Math.abs(fx.dy)).toBeLessThan(0.01);
  });

  it('climbs a row of low steps as a slope: the drawn eye never jumps by a step (the wing on Landfall)', () => {
    // Running at 7 m/s up rows 0.47 m deep and 0.15 m high, as on the middle piece of the wing.
    // The same run on the flat takes the bob out of what is measured.
    const [fx, flat] = [createEffects(), createEffects()];
    let [drawn, worst] = [0, 0];
    for (let k = 0; k < 120; k++) {
      const x = (7 * k) / 60;
      const y = 0.15 * Math.floor(x / 0.47);
      fx.update(at(7, k / 60, { y }), KEY.FORWARD, DT);
      flat.update(at(7, k / 60), KEY.FORWARD, DT);
      const eye = y + fx.dy - flat.dy;
      if (k > 1) {
        worst = Math.max(worst, Math.abs(eye - drawn));
      }
      drawn = eye;
    }
    // A sixtieth of a second of the slope's 2.2 m/s rise, and a little more: not the 0.15 m step.
    expect(worst).toBeLessThan(0.06);
    // It keeps up with the feet, a short way behind.
    expect(fx.dy).toBeLessThan(0);
    expect(fx.dy).toBeGreaterThan(-0.3);
  });

  it('takes 0.46 m stairs without a jolt: the drawn eye’s speed changes by under 2 m/s a frame', () => {
    // The old plain decay set off at about 5 m/s on each step.
    for (const every of [9, 10, 0]) {
      const [fx, flat] = [createEffects(), createEffects()];
      let [drawn, speed, worst] = [0, 0, 0];
      for (let k = 0; k < 150; k++) {
        const y = every ? 0.46 * Math.floor(k / every) : k >= 60 ? 0.46 : 0;
        fx.update(at(7, k / 60, { y }), KEY.FORWARD, DT);
        flat.update(at(7, k / 60), KEY.FORWARD, DT);
        const eye = y + fx.dy - flat.dy;
        const v = (eye - drawn) / DT;
        if (k > 1) {
          worst = Math.max(worst, Math.abs(v - speed));
        }
        [drawn, speed] = [eye, v];
      }
      expect(worst).toBeLessThan(2);
    }
  });

  it('follows a step down as smoothly, and leaves the slopes, a fall and a respawn alone', () => {
    const fx = run(createEffects(), me({ y: 1 }), 0.2);
    fx.update(me({ y: 0.85 }), 0, DT);
    expect(fx.dy).toBeGreaterThan(0.1);
    run(fx, me({ y: 0.85 }), 1);
    expect(Math.abs(fx.dy)).toBeLessThan(1e-3);
    // A slope of the relief: 2 cm a frame.
    fx.update(me({ y: 0.87 }), 0, DT);
    expect(Math.abs(fx.dy)).toBeLessThan(1e-5);
    // A respawn, metres away.
    fx.update(me({ y: 6 }), 0, DT);
    expect(fx.dy).toBe(0);
    // A step taken in the air is a landing, not a stair.
    fx.update(me({ y: 6.15, mode: MODE.AIR, ground: false }), 0, DT);
    expect(fx.dy).toBe(0);
  });

  it('starts at the eye height of the first state, without a swoop', () => {
    const fx = createEffects();
    fx.update(me({ mode: MODE.CROUCH }), 0, DT);
    expect(fx.dy).toBe(0);
  });
});

describe('hang and climb', () => {
  /** Hanging from the top 2.4 m up of a wall to the north: the sim's eye under the top. */
  const hung = (over: Partial<PlayerState> = {}) =>
    me({ mode: MODE.HANG, ground: false, y: 0.4, z: 5.43, wall: SIDE.NORTH, edge: 2.4, ...over });

  it('looks up as the arms go up on a grab, then down with the weight, and back', () => {
    const fx = createEffects();
    fx.update(me(), 0, DT);
    let [high, low] = [0, 0];
    for (let t = 0; t < 1.5; t += DT) {
      fx.update(hung(), 0, DT);
      [high, low] = [Math.max(high, fx.pitch), Math.min(low, fx.pitch)];
    }
    expect(high).toBeGreaterThan(0.05);
    expect(low).toBeLessThan(-0.05);
    expect(low).toBeGreaterThan(-0.2);
    expect(Math.abs(fx.pitch)).toBeLessThan(1e-3);
  });

  it('draws the eye just over the top while hanging (the top a thin strip)', () => {
    const fx = createEffects();
    fx.update(me(), 0, DT);
    run(fx, hung(), 1);
    const eye = 0.4 + 1.6 + fx.dy;
    expect(eye).toBeGreaterThan(2.4);
    expect(eye).toBeLessThan(2.6);
  });

  it('looks down at the hands while climbing over the top, and levels after', () => {
    const fx = createEffects();
    fx.update(me(), 0, DT);
    run(fx, hung(), 0.5);
    let low = 0;
    for (let y = 0.4; y < 2.4; y += 8 * DT) {
      fx.update(hung({ mode: MODE.CLIMB, y }), 0, DT);
      low = Math.min(low, fx.pitch);
    }
    expect(low).toBeLessThan(-0.1);
    expect(low).toBeGreaterThan(-0.4);
    run(fx, me({ y: 2.4, z: 4.9, edge: 0 }), 1);
    expect(Math.abs(fx.pitch)).toBeLessThan(1e-3);
    expect(Math.abs(fx.dy)).toBeLessThan(1e-3);
  });
});

describe('no player yet', () => {
  it('draws nothing moved, and settles what was', () => {
    const fx = run(createEffects(), at(9, 0), 1);
    run(fx, undefined, 2);
    expect(fx.fov).toBeCloseTo(0, 1);
    expect(fx.lines).toBeCloseTo(0, 1);
    expect(fx.dy).toBeCloseTo(0);
    // The eye height is not eased up from nothing when the player shows up.
    fx.update(me(), 0, DT);
    expect(fx.dy).toBeCloseTo(0);
  });
});

describe('tackle', () => {
  /** The peak of each camera value over `seconds` after `act`, on a player standing still. */
  const peaks = (act: (fx: Fx) => void, state = me(), seconds = 1) => {
    const fx = createEffects();
    run(fx, state, 0.3);
    act(fx);
    const out = { dy: 0, pitch: 0, roll: 0, fov: 0, hurt: 0 };
    for (let t = 0; t < seconds; t += DT) {
      fx.update(state, 0, DT);
      for (const k of Object.keys(out) as (keyof typeof out)[]) {
        out[k] = Math.max(out[k], Math.abs(fx[k]));
      }
    }
    return { fx, ...out };
  };

  it('jolts the eye, the look and the roll hard, and reddens the view fully', () => {
    const hit = peaks(fx => fx.jolt());
    const nothing = peaks(() => {});
    expect(nothing).toMatchObject({ dy: 0, pitch: 0, roll: 0, fov: 0, hurt: 0 });
    // A landing from 10 m/s dips the eye by about 10 cm; this one by 25 cm or more.
    expect(hit.dy).toBeGreaterThan(0.25);
    expect(hit.pitch).toBeGreaterThan(0.1);
    expect(hit.roll).toBeGreaterThan(0.15);
    expect(hit.hurt).toBeGreaterThan(0.95);
    expect(hit.hurt).toBeLessThanOrEqual(1);
  });

  it('quakes with a grenade’s burst as hard as a jolt when it is on him, less further off, with no vignette', () => {
    const [jolt, near, far, none] = [
      peaks(fx => fx.jolt()),
      peaks(fx => fx.quake(1)),
      peaks(fx => fx.quake(0.3)),
      peaks(fx => fx.quake(0)),
    ];
    expect([near.dy, near.pitch]).toEqual([jolt.dy, jolt.pitch]);
    expect(near.hurt).toBe(0);
    expect(far.dy).toBeGreaterThan(0.02);
    expect(far.dy).toBeLessThan(near.dy / 2);
    expect(none).toMatchObject({ dy: 0, pitch: 0, roll: 0 });
  });

  it('fades the vignette in under a second, and the jolt settles', () => {
    const { fx } = peaks(f => f.jolt(), me(), 1.5);
    expect(fx.hurt).toBeLessThan(0.02);
    expect(Math.abs(fx.dy)).toBeLessThan(0.01);
    expect(Math.abs(fx.roll)).toBeLessThan(0.01);
    // Half a second on, it is still there but going.
    const half = createEffects();
    run(half, me(), 0.2);
    half.jolt();
    run(half, me(), 0.5);
    expect(half.hurt).toBeGreaterThan(0.1);
    expect(half.hurt).toBeLessThan(0.5);
  });

  it('punches the tackler a little: a small kick of the look and the field of view, no vignette', () => {
    const punch = peaks(fx => fx.punch());
    const jolt = peaks(fx => fx.jolt());
    expect(punch.hurt).toBe(0);
    expect(punch.fov).toBeGreaterThan(1);
    expect(punch.pitch).toBeGreaterThan(0.02);
    expect(punch.dy).toBeGreaterThan(0.02);
    expect(punch.pitch).toBeLessThan(jolt.pitch / 2);
    expect(punch.dy).toBeLessThan(jolt.dy / 2);
    expect(peaks(() => {}).fov).toBe(0);
  });

  it('tilts the view while the stumble lasts, and levels it when it is over', () => {
    const reeling = peaks(() => {}, me({ stun: 40 }));
    expect(reeling.roll).toBeGreaterThan(0.05);
    expect(reeling.pitch).toBeGreaterThan(0.02);
    const after = createEffects();
    run(after, me({ stun: 40 }), 0.5);
    run(after, me(), 1);
    expect(Math.abs(after.roll)).toBeLessThan(0.01);
    expect(Math.abs(after.pitch)).toBeLessThan(0.01);
  });
});

describe('a throw of the whole body', () => {
  it('leans and dips the eye a little, never the aim', () => {
    const fx = createEffects();
    run(fx, undefined, 0.1);
    let [roll, dip] = [0, 0];
    for (let i = 0; i < 60; i++) {
      if (i < 20) {
        fx.heave(1);
      } else if (i == 20) {
        fx.heave(1, true);
      }
      fx.update(undefined, 0, 1 / 60);
      [roll, dip] = [Math.max(roll, Math.abs(fx.roll)), Math.min(dip, fx.dy)];
      expect(fx.pitch).toBeCloseTo(0, 9);
    }
    expect(roll).toBeGreaterThan(0.015);
    expect(roll).toBeLessThan(0.05);
    expect(dip).toBeLessThan(-0.015);
    expect(dip).toBeGreaterThan(-0.06);
  });
});

describe('shape', () => {
  it('holds the numbers the camera draws and the stride, and update', () => {
    expect(Object.keys(createEffects()).sort()).toEqual([
      'blind',
      'blow',
      'cut',
      'dy',
      'fire',
      'fov',
      'glare',
      'hand',
      'heave',
      'held',
      'hurt',
      'jolt',
      'kick',
      'lie',
      'lines',
      'outside',
      'pitch',
      'punch',
      'quake',
      'roll',
      'smite',
      'stride',
      'update',
      'wound',
      'yaw',
    ]);
  });
});

describe('the gun', () => {
  const run = (fx: Effects, p: PlayerState, n: number) => {
    for (let i = 0; i < n; i++) {
      fx.update(p, 0, 1 / 60);
    }
  };

  it('kicks the gun with a shot and lets it settle in a fraction of a second', () => {
    const fx = createEffects();
    run(fx, me(), 5);
    fx.fire();
    expect(fx.kick).toBe(1);
    run(fx, me(), 12);
    expect(fx.kick).toBeLessThan(0.2);
  });

  it('kicks a charged shot much harder: 3 times the gun kick and 3.4 times the look at the full charge', () => {
    const peak = (power: number) => {
      const fx = createEffects();
      run(fx, me(), 5);
      fx.fire(power);
      const kick = fx.kick;
      let pitch = 0;
      for (let i = 0; i < 20; i++) {
        run(fx, me(), 1);
        pitch = Math.max(pitch, Math.abs(fx.pitch));
      }
      return { kick, pitch };
    };
    const [plain, full] = [peak(1), peak(5)];
    expect([plain.kick, full.kick]).toEqual([1, 3]);
    expect(full.pitch / plain.pitch).toBeCloseTo(3.4, 1);
  });

  it('shakes the look and the roll a little with each shot, not by more than a degree or two', () => {
    const fx = createEffects();
    run(fx, me(), 5);
    let [pitch, roll] = [0, 0];
    for (let i = 0; i < 30; i++) {
      if (i % 7 == 0) {
        fx.fire();
      }
      run(fx, me(), 1);
      [pitch, roll] = [Math.max(pitch, Math.abs(fx.pitch)), Math.max(roll, Math.abs(fx.roll))];
    }
    expect(pitch).toBeGreaterThan(0.002);
    expect(pitch).toBeLessThan(0.06);
    expect(roll).toBeLessThan(0.06);
  });

  it('shows the red vignette when wounded', () => {
    const fx = createEffects();
    fx.wound();
    expect(fx.hurt).toBe(1);
  });

  it('takes the view down to the floor and over on its side while down, and back up after', () => {
    const fx = createEffects();
    run(fx, me(), 5);
    expect(fx.lie).toBe(0);
    run(fx, me({ down: 60 }), 90);
    expect(fx.lie).toBeGreaterThan(0.95);
    expect(fx.dy).toBeLessThan(-1.2);
    expect(fx.roll).toBeGreaterThan(0.8);
    run(fx, me(), 120);
    expect(fx.lie).toBeLessThan(0.01);
    expect(Math.abs(fx.dy)).toBeLessThan(0.05);
  });

  it('is back up at once at the respawn of one who watched his own death from outside', () => {
    const fx = createEffects();
    run(fx, me({ down: 60 }), 90);
    fx.outside = true;
    run(fx, me(), 1);
    expect(fx.lie).toBe(0);
  });
});

describe('the katana', () => {
  /** The extremes of pitch, roll and fov over half a second after a cut struck, on a player standing still. */
  const strike = (c: number) => {
    const fx = createEffects();
    run(fx, me(), 0.3);
    fx.cut(c);
    const out = { pitch: [0, 0], roll: [0, 0], fov: 0, hurt: 0 };
    for (let t = 0; t < 0.5; t += DT) {
      fx.update(me(), 0, DT);
      out.pitch = [Math.min(out.pitch[0], fx.pitch), Math.max(out.pitch[1], fx.pitch)];
      out.roll = [Math.min(out.roll[0], fx.roll), Math.max(out.roll[1], fx.roll)];
      out.fov = Math.max(out.fov, fx.fov);
      out.hurt = Math.max(out.hurt, fx.hurt);
    }
    return out;
  };

  it('dips the look for a slash, punches the field of view for a thrust, and leaves the rest alone', () => {
    expect(strike(CUT.SLASH).pitch[0]).toBeLessThan(-0.02);
    expect(strike(CUT.SLASH).fov).toBeLessThan(0.1);
    expect(strike(CUT.THRUST).fov).toBeGreaterThan(1);
    expect(strike(CUT.THRUST).pitch[0]).toBeGreaterThan(-0.01);
    expect(strike(CUT.THRUST).roll).toEqual([0, 0]);
  });

  it('rolls toward the side a cut across ends on: right for the one from the left', () => {
    const left = strike(CUT.LEFT);
    const right = strike(CUT.RIGHT);
    expect(left.roll[1]).toBeGreaterThan(0.02);
    expect(left.roll[0]).toBeGreaterThan(-0.02);
    expect(right.roll[0]).toBeLessThan(-0.02);
    expect(right.roll[1]).toBeLessThan(0.02);
  });

  it('stays a small camera punch: no vignette, well under a jolt, and settles', () => {
    for (const c of [CUT.THRUST, CUT.LEFT, CUT.RIGHT, CUT.SLASH]) {
      const s = strike(c);
      expect(s.hurt).toBe(0);
      expect(s.pitch[0]).toBeGreaterThan(-0.08);
      expect(s.roll[1]).toBeLessThan(0.08);
    }
    const fx = createEffects();
    fx.cut(CUT.SLASH);
    run(fx, me(), 1.5);
    expect(Math.abs(fx.pitch)).toBeLessThan(0.005);
    expect(fx.fov).toBeCloseTo(0, 1);
  });
});

describe('the fists', () => {
  /** The extremes of pitch, roll and fov over half a second after a blow, on a player standing still. */
  const blow = (b: number, taken?: boolean) => {
    const fx = createEffects();
    run(fx, me(), 0.3);
    fx.blow(b, taken);
    const out = { pitch: [0, 0], roll: [0, 0], fov: 0 };
    for (let t = 0; t < 0.5; t += DT) {
      fx.update(me(), 0, DT);
      out.pitch = [Math.min(out.pitch[0], fx.pitch), Math.max(out.pitch[1], fx.pitch)];
      out.roll = [Math.min(out.roll[0], fx.roll), Math.max(out.roll[1], fx.roll)];
      out.fov = Math.max(out.fov, fx.fov);
    }
    return out;
  };

  it('rolls the view toward the fist that strikes, a hook most, a lunge punching the field of view', () => {
    const [jab, cross, hook, lunge] = [BLOW.JAB, BLOW.CROSS, BLOW.HOOK, BLOW.LUNGE].map(b =>
      blow(b),
    );
    expect(Math.sign(jab.roll[0] + jab.roll[1])).toBe(-Math.sign(cross.roll[0] + cross.roll[1]));
    expect(Math.max(-hook.roll[0], hook.roll[1])).toBeGreaterThan(
      2 * Math.max(-jab.roll[0], jab.roll[1]),
    );
    expect(lunge.fov).toBeGreaterThan(1);
    expect(jab.fov).toBeLessThan(0.1);
    // Small: a jab is felt, not a jolt.
    expect(Math.max(-jab.roll[0], jab.roll[1])).toBeLessThan(0.05);
  });

  it('knocks the look up when the own player takes a blow, harder than he gives one', () => {
    const [given, taken] = [blow(BLOW.CROSS), blow(BLOW.CROSS, true)];
    expect(taken.pitch[1]).toBeGreaterThan(0.02);
    expect(taken.pitch[1]).toBeGreaterThan(given.pitch[1] * 3);
  });

  it('reddens the view round its edge for a blow taken, every one, and not for one given', () => {
    for (const b of [BLOW.JAB, BLOW.CROSS, BLOW.HOOK, BLOW.LUNGE]) {
      const [given, taken] = [createEffects(), createEffects()];
      given.blow(b);
      taken.blow(b, true);
      expect(given.hurt).toBe(0);
      expect(taken.hurt).toBe(1);
    }
  });
});

describe('the rail gun’s bolt', () => {
  /** The most roll and field of view over half a second of the bolt, and the most pitch and yaw. */
  const jolt = (over: Partial<PlayerState>, held = 0) => {
    const fx = createEffects();
    fx.held = held;
    let [most, fov, look] = [0, 0, 0];
    for (let t = 0; t < 0.5; t += DT) {
      fx.update(me(over), 0, DT);
      most = Math.max(most, Math.abs(fx.roll));
      fov = Math.max(fov, fx.fov);
      look = Math.max(look, Math.abs(fx.pitch), Math.abs(fx.yaw));
    }
    return { most, fov, look };
  };

  it('jolts the roll and the field of view while it goes out, harder as the gun heats and as it holds, and not when it does not', () => {
    expect(jolt({}).most).toBe(0);
    expect(jolt({ zapping: true }).most).toBeGreaterThan(0.004);
    expect(jolt({ zapping: true }).fov).toBeGreaterThan(0.3);
    expect(jolt({ zapping: true, heat: 110 }).most).toBeGreaterThan(
      jolt({ zapping: true }).most * 1.5,
    );
    expect(jolt({ zapping: true }, 1).most).toBeGreaterThan(jolt({ zapping: true }).most * 1.5);
  });

  it('never turns the look: the crosshair stays on the aim (the user, 2026-12-12)', () => {
    expect(jolt({ zapping: true, heat: 110 }, 1).look).toBe(0);
  });
});

describe('the orbital strike’s light', () => {
  const [up, hold, out] = BLIND;

  it('grows ever faster to white while the lasers burn, stays, then clears', () => {
    expect(glareAt(0)).toBe(0);
    // Slow at first, then faster: a quarter at half way.
    expect(glareAt(up / 2)).toBeCloseTo(0.25, 9);
    expect(glareAt(up * 0.9) - glareAt(up * 0.8)).toBeGreaterThan(
      glareAt(up * 0.2) - glareAt(up * 0.1),
    );
    expect(glareAt(up)).toBe(1);
    expect(glareAt(up + hold)).toBe(1);
    expect(glareAt(up + hold + out / 2)).toBeCloseTo(0.5, 9);
    expect(glareAt(up + hold + out)).toBe(0);
    expect(glareAt(Infinity)).toBe(0);
  });

  it('starts when the lasers come down on the own player, and only then', () => {
    const fx = createEffects();
    run(fx, me(), 1);
    expect(fx.glare).toBe(0);
    fx.jolt();
    run(fx, me(), 0.5);
    expect(fx.glare).toBe(0);
    fx.blind();
    const seen: number[] = [];
    for (let t = 0; t < up + hold + out + 0.2; t += DT) {
      fx.update(me({ down: 60 }), 0, DT);
      seen.push(fx.glare);
    }
    const top = seen.indexOf(Math.max(...seen));
    expect(seen[top]).toBe(1);
    // Up without a dip, then down without a rise.
    expect(seen.slice(0, top + 1).every((g, i, l) => !i || g >= l[i - 1])).toBe(true);
    expect(seen.slice(top).every((g, i, l) => !i || g <= l[i - 1])).toBe(true);
    expect(seen.at(-1)).toBe(0);
  });
});

describe('the zoom of a heavy shot', () => {
  const zoom = (power: number, heavy = false) => {
    const fx = createEffects();
    fx.fire(power, heavy);
    fx.update(me(), 0, DT);
    return fx;
  };
  it('is nothing for a light shot and grows with the power of a heavy one', () => {
    const light = zoom(1).fov;
    const rocket = zoom(3).fov;
    const flak = zoom(6, true).fov;
    expect(light).toBeCloseTo(0);
    expect(rocket).toBeGreaterThan(1);
    expect(rocket).toBeLessThan(2.5);
    expect(flak).toBeGreaterThan(rocket);
    expect(flak).toBeLessThanOrEqual(3);
    expect(zoom(1, true).fov).toBeGreaterThan(1);
  });
  it('returns to rest', () => {
    expect(run(zoom(6, true), me(), 1).fov).toBeCloseTo(0, 2);
  });
});

describe('a claw swipe', () => {
  const after = (b: number) => {
    const fx = createEffects();
    fx.blow(b);
    let [roll, dy, pitch] = [0, 0, 0];
    for (let i = 0; i < 12; i++) {
      fx.update(me(), 0, DT);
      roll = Math.abs(fx.roll) > Math.abs(roll) ? fx.roll : roll;
      dy = Math.min(dy, fx.dy);
      pitch = Math.max(pitch, Math.abs(fx.pitch));
    }
    return { roll, dy, pitch };
  };

  it('dips the eye and rolls the view after the slash, away from the striking side, the look left alone', () => {
    const right = after(BLOW.CLAW_R);
    const left = after(BLOW.CLAW_L);
    expect(right.roll).toBeLessThan(-0.005);
    expect(left.roll).toBeCloseTo(-right.roll, 6);
    expect(right.dy).toBeLessThan(-0.005);
    expect(right.pitch).toBe(0);
  });

  it('tilts the drawn view toward the striking side as it charges, 2 degrees at most, never the look', () => {
    for (const [cut, side] of [
      [BLOW.CLAW_R, 1],
      [BLOW.CLAW_L, -1],
    ]) {
      const fx = createEffects();
      let was = 0;
      for (let i = 0; i <= 100; i++) {
        fx.update(me({ fists: true, cut, swing: 11, charge: Math.min(i, 60) } as object), 0, DT);
        expect(Math.abs(fx.roll - was)).toBeLessThan(0.002);
        expect([fx.pitch, fx.yaw]).toEqual([0, 0]);
        was = fx.roll;
      }
      expect(side * fx.roll).toBeGreaterThan(0.02);
      expect(side * fx.roll).toBeLessThan(0.035);
      expect(run(fx, me(), 1).roll).toBeCloseTo(0, 3);
    }
  });
});
