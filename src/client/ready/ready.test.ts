// The classes' combat-ready idles (the user, 2026-12-21): their stance held by numbers, what they
// must not touch, and the way out of them into a run, a shot and back.
import { beforeAll, describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { KEY } from '../../shared/types';
import { MOVES } from '../pose/report/moves';
import { load, replay } from '../pose/report/run';
import type { Frame } from '../pose/report/run';
import { JOINT as J } from '../rig';
import type { Vec3 } from '../mesh';
import { createRunner } from '../soldier/runner';
import { HUNTER, MARINE, NINJA, PACE, XENO } from './data';
import { drift, dwell, paced, settling } from './life';
import { stanceOf } from './stance';

beforeAll(load);

const DEG = 180 / Math.PI;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;

/** How far the joint after `j` bends, degrees. */
const bend = (pos: Vec3[], j: number): number => {
  const way = (k: number) => pos[k + 1].map((v, i) => v - pos[k][i]);
  const [a, b] = [way(j), way(j + 1)];
  const cos = a.reduce((sum, v, i) => sum + v * b[i], 0) / Math.hypot(...a) / Math.hypot(...b);
  return DEG * Math.acos(Math.min(1, cos));
};

/** The stance's means over some seconds standing: metres and degrees, ahead being -z. */
const measured = (role: string, weapon = 'kit') => {
  const all: number[][] = [];
  replay({ role, move: 'idle', weapon, frames: 300 }, ({ i, p, s: { pos } }) => {
    if (i < 60) {
      return;
    }
    const [l, r, hip, neck] = [J.FOOT_L, J.FOOT_R, J.PELVIS, J.NECK].map(j => pos[j]);
    const hands = [J.HAND_L, J.HAND_R].map(j => pos[j]);
    all.push([
      Math.hypot(l[0] - r[0], l[2] - r[2]),
      Math.min(bend(pos, J.THIGH_L), bend(pos, J.THIGH_R)),
      DEG * Math.atan2(hip[2] - neck[2], neck[1] - hip[1]),
      pos[J.HEAD][1] - p.y,
      hands[1][0] - hands[0][0],
      Math.min(hip[2] - hands[0][2], hip[2] - hands[1][2]),
    ]);
  });
  const [spread, knee, trunk, head, apart, ahead] = all[0].map((_, k) => mean(all.map(v => v[k])));
  return { spread, knee, trunk, head, apart, ahead };
};

describe('the combat-ready idle of each class', () => {
  it('braces the marine behind his gun: 0.40 m between the feet, 38° of knee, 7° of trunk before', () => {
    const m = measured('marine', 'rifle');
    expect(m.spread).toBeGreaterThan(0.65);
    expect(m.knee).toBeGreaterThan(45);
    expect(m.trunk).toBeGreaterThan(15);
    // The hands on his gun, before his chest.
    expect(m.ahead).toBeGreaterThan(0.25);
  });

  it('sets the ninja low and long over his feet: 0.41 m, 26° and 4° before', () => {
    const m = measured('ninja');
    expect(m.spread).toBeGreaterThan(0.7);
    expect(m.knee).toBeGreaterThan(55);
    expect(m.trunk).toBeGreaterThan(10);
    expect(m.head).toBeLessThan(1.45);
    // Both hands on the one grip.
    expect(Math.abs(m.apart)).toBeLessThan(0.2);
  });

  // The user, 2026-12-22: astride 65° knees, 19° over two fists 0.45 m ahead, he looked to ride a motorbike.
  it('stands the Hunter tall, his hands low, by his hips, no two alike, with his claws or without', () => {
    for (const weapon of ['kit', 'none', 'rifle']) {
      const all: number[][] = [];
      replay({ role: 'hunter', move: 'idle', weapon, frames: 1200 }, ({ i, s: { pos } }) => {
        if (i < 60) {
          return;
        }
        const [hip, neck, l, r] = [J.PELVIS, J.NECK, J.HAND_L, J.HAND_R].map(j => pos[j]);
        all.push([
          bend(pos, J.THIGH_L),
          bend(pos, J.THIGH_R),
          DEG * Math.atan2(hip[2] - neck[2], neck[1] - hip[1]),
          l[1] - hip[1],
          r[1] - hip[1],
          hip[2] - l[2],
          hip[2] - r[2],
          bend(pos, J.ARM_R) - bend(pos, J.ARM_L),
          r[0] - l[0],
        ]);
      });
      const m = all[0].map((_, k) => mean(all.map(v => v[k])));
      const [kneeL, kneeR, trunk, upL, upR, aheadL, aheadR, elbows, apart] = m;
      // Nearly straight, never locked.
      for (const knee of [kneeL, kneeR]) {
        expect(knee).toBeGreaterThan(15);
        expect(knee).toBeLessThan(40);
      }
      expect(Math.abs(trunk)).toBeLessThan(8);
      // The wrists: the fists hang 8 cm under them.
      expect(Math.max(upL, upR)).toBeLessThan(0.06);
      expect(Math.max(...all.map(v => Math.max(v[5], v[6])))).toBeLessThan(0.22);
      expect(aheadL).toBeLessThan(0.15);
      // The right claw drawn back, higher and more bent than the left.
      expect(aheadR).toBeLessThan(-0.05);
      expect(upR - upL).toBeGreaterThan(0.03);
      expect(elbows).toBeGreaterThan(15);
      // Nearer his trunk (the user, 2026-12-25): over 0.5 m before.
      expect(apart).toBeGreaterThan(0.45);
      expect(apart).toBeLessThan(0.52);
    }
  });

  it('coils the xeno, its head low and its claws ahead: 0.34 m, 18° and 25° before, the head at 1.53 m', () => {
    const m = measured('xeno');
    expect(m.spread).toBeGreaterThan(0.6);
    expect(m.knee).toBeGreaterThan(70);
    expect(m.trunk).toBeGreaterThan(38);
    expect(m.head).toBeLessThan(1.25);
    expect(m.ahead).toBeGreaterThan(0.2);
  });
});

/** Standing 2 s, 1.5 s of run, standing again. */
const START = 120;
const STOP = 210;
MOVES['ready to run'] = {
  ...MOVES.idle,
  secs: 6,
  keys: k => (k > START && k < STOP ? KEY.FORWARD : 0),
};

describe('the way out of the ready stance', () => {
  for (const role of ['marine', 'ninja', 'hunter', 'xeno']) {
    it(`eases the ${role} into the run and back, no limb snapping`, () => {
      const ready: number[] = [];
      /** The hands about the body, frame by frame. */
      const at: number[][] = [];
      replay({ role, move: 'ready to run' }, ({ p, r, s }: Frame) => {
        ready.push(r.gait.ready);
        at.push(
          [J.HAND_L, J.HAND_R].flatMap(j => [
            s.pos[j][0] - p.x,
            s.pos[j][1] - p.y,
            s.pos[j][2] - p.z,
          ]),
        );
      });
      expect(ready[START - 5]).toBeGreaterThan(0.95);
      expect(ready[STOP - 5]).toBeLessThan(0.01);
      expect(ready.at(-1)).toBeGreaterThan(0.95);
      // The jolt of a hand, from one frame's step to the next (m): 0.17 to 0.28 for the Hunter before.
      for (let i = 32; i < at.length; i++) {
        for (const h of [0, 3]) {
          const jolt = [0, 1, 2].map(a => at[i][h + a] - 2 * at[i - 1][h + a] + at[i - 2][h + a]);
          expect(Math.hypot(...jolt), `hand ${h / 3}, frame ${i}`).toBeLessThan(0.17);
        }
      }
    });
  }

  it('gives the gun up to a shot at once, and stays off it while he aims', () => {
    MOVES['ready to fire'] = {
      ...MOVES.idle,
      secs: 3,
      host: (k, p) => {
        if (k == START) {
          p.shots++;
        }
      },
    };
    const guard: number[] = [];
    replay({ role: 'marine', move: 'ready to fire', weapon: 'rifle' }, ({ r }) =>
      guard.push(r.gait.taut * (r.guard ?? 1) * (1 - r.aim)),
    );
    expect(guard[START - 5]).toBeGreaterThan(0.95);
    // Down at once on the frame that sees the shot, and still off it a third of a second on.
    expect(Math.min(...guard.slice(START - 1, START + 3))).toBe(0);
    expect(guard[START + 20]).toBeLessThan(0.05);
  });
});

describe('who stands ready', () => {
  it('leaves one at ease, and the eye of the player himself, out of it', () => {
    const p = { id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vy: 0, vz: 0 };
    const calm = createRunner(p as never, undefined, 0, { role: ROLE.MARINE } as never, true);
    expect(calm.gait.ready).toBe(0);
    expect(stanceOf(1, { role: ROLE.XENO } as never)).toBeDefined();
  });
});

describe('the life of a pose held still', () => {
  it('is smooth, bounded and the same from the same clock', () => {
    for (let t = 0; t < 40; t += 1 / 60) {
      for (const f of [
        (at: number) => drift(at, 7, 2.3),
        (at: number) => dwell(at, 7, 2.9, 0.9),
        (at: number) => settling(at, 7),
      ]) {
        expect(f(t)).toBe(f(t));
        expect(Math.abs(f(t))).toBeLessThan(1.5);
        expect(Math.abs(f(t + 1 / 60) - f(t))).toBeLessThan(0.25);
      }
    }
  });
});

describe('the idles pace', () => {
  it('runs their clocks slower than the match', () => {
    expect(PACE).toBeLessThan(1);
    expect(paced(10)).toBe(10 * PACE);
  });

  it('slows the Hunter, ninja and xeno more than the marine, itself slower than none', () => {
    for (const st of [HUNTER, NINJA, XENO]) {
      expect(paced(10, st)).toBeLessThan(paced(10, MARINE));
    }
    expect(paced(10, MARINE)).toBeLessThan(paced(10));
  });

  it('looks the same at match time t / PACE as the unpaced clock at t', () => {
    for (const t of [0.3, 1.7, 4.2, 9.9]) {
      expect(dwell(paced(t / PACE), 7, 2.9, 0.9)).toBeCloseTo(dwell(t, 7, 2.9, 0.9), 9);
    }
  });
});
