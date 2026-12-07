// The ninja's hands on the kusarigama through everything he does with it, frame by frame, in his own
// view and as the others see him: wrists that bend as wrists do, and the shaft in the fist.
import { describe, expect, it } from 'vitest';
import {
  HOOK,
  HOOKED,
  HOOK_BACK,
  HOOK_FAST,
  HOOK_WIND,
  REAP,
} from '../../../shared/ninja/constants';
import { REAP_MARK } from '../../../shared/ninja/hook';
import { ROLE } from '../../../shared/kit';
import { STILL } from '../../../shared/physics';
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { createBody } from '../../body/create';
import { inv } from '../../body/constants';
import { FINGER_R, LENGTH, THICK, finger, phalanges } from '../../body/fingers';
import { twist } from '../../body/reach';
import type { Solved } from '../../body/types';
import { frame } from '../../gait/maths';
import { cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, mul, turn } from '../../rig';
import { animate } from '../../soldier/animate';
import { stance } from '../../soldier/stance';
import type { Runner } from '../../soldier/types';
import { shaftOf } from './arms';
import type { Chain } from './beat';
import { channel } from './wrist';
import { HOLD } from './data';

const DT = 1 / 60;
const DEG = Math.PI / 180;
const REST = {
  ...STILL,
  ...{ id: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, ground: true, railed: true, cap: 1 },
  ...{ ammo: -1, shots: 0, charge: 0 },
} as PlayerState;

interface Frame {
  p: PlayerState;
  chain?: Chain;
}
const out = (power: number, far: number): Chain => ({
  power,
  hand: [0, 1.4, 0],
  p: [0, 1.4, -far],
});
const frames = (n: number, at: (i: number) => Partial<PlayerState>, chain?: (i: number) => Chain) =>
  Array.from({ length: n }, (_, i): Frame => ({ p: { ...REST, ...at(i) }, chain: chain?.(i) }));
const wind = frames(HOOK_WIND, i => ({ charge: i + 1 }));
const shot = { shots: 1, cap: 0 };
const flies = frames(
  15,
  () => shot,
  i => out(HOOK, 1 + i / 2),
);
const home = frames(
  15,
  () => shot,
  i => out(HOOK_BACK, 8 - i / 2),
);
const bite = { biteX: 0, biteY: 4, biteZ: -6 };
const idle = (n: number) => frames(n, () => shot);

/** Each moment after a second at rest. */
const MOMENTS: Record<string, Frame[]> = {
  idle: frames(90, () => ({})),
  looking: frames(90, i => ({ pitch: 1.2 * Math.sin(i / 14) })),
  running: frames(90, () => ({ vz: -9 })),
  'throw and return': [...wind, ...flies, ...home, ...idle(40)],
  'pull and strike': [
    ...wind,
    ...flies,
    ...frames(
      60,
      () => shot,
      i => out(HOOKED, 8 - i / 9),
    ),
    ...frames(
      4,
      () => shot,
      () => out(HOOK_BACK, 1.3),
    ),
    ...idle(50),
  ],
  'to a wall and hanging': [
    ...wind,
    ...flies,
    ...frames(
      40,
      () => ({ ...shot, ...bite, mode: MODE.TOW, ground: false }),
      () => out(HOOK_FAST, 6),
    ),
    ...frames(
      40,
      () => ({ ...shot, ...bite, mode: MODE.DANGLE, ground: false }),
      () => out(HOOK_FAST, 1),
    ),
    ...idle(40),
  ],
  whirl: [
    ...frames(REAP.ticks * 2, i => ({ burst: REAP_MARK, charge: (i % REAP.ticks) + 1 })),
    ...frames(40, () => ({})),
  ],
  'put away and out again': [...frames(40, () => ({ fists: true })), ...frames(40, () => ({}))],
};

const own = (moment: Frame[]): Solved[] => {
  const body = createBody();
  body.wear(0, undefined, true);
  return [...MOMENTS.idle.slice(0, 60), ...moment]
    .map(({ p, chain }) => {
      body.chain(chain);
      body.update(p, DT);
      return body.pose([0, 1.62, 0], 0, p.pitch)!;
    })
    .slice(60);
};

const seen = (moment: Frame[]): Solved[] => {
  const book = new Map<number, Runner>();
  const looks = new Map([[1, { role: ROLE.NINJA, body: 0 }]]) as never;
  return [...MOMENTS.idle.slice(0, 60), ...moment]
    .map(({ p, chain }) => {
      const tracer = { shock: () => {}, spit: () => {}, chain: () => chain } as never;
      animate(book, [p], DT, undefined, tracer, undefined, undefined, looks);
      return stance(book.get(1)!).s;
    })
    .slice(60);
};

/** Of an arm: the forearm's roll from thumb up, and the hand's bend up or down and sideways, degrees. */
const wristOf = (s: Solved, arm: number) => {
  const [a, e, w] = [s.pos[arm], s.pos[arm + 1], s.pos[arm + 2]];
  const [u, v] = [unit(sub(e, a)), unit(sub(w, e))];
  const hand = s.rot[arm + 2];
  const [x, y, z] = turn(inv(hand), v);
  const elbow = frame(unit(cross(u, v)), v);
  return {
    roll: Math.abs(twist(mul(inv(elbow), hand), [0, 1, 0])) / DEG,
    bend: Math.abs(Math.atan2(x, -y)) / DEG,
    side: Math.abs(Math.asin(z)) / DEG,
  };
};

describe('the hands on the kusarigama', () => {
  for (const [name, play] of Object.entries({ own, seen })) {
    it.each(Object.keys(MOMENTS))(`bend and turn as a man's do, ${name}: %s`, moment => {
      const worst = { roll: 0, bend: 0, side: 0, jump: 0 };
      let was: Solved | undefined;
      for (const s of play(MOMENTS[moment])) {
        for (const arm of [J.ARM_L, J.ARM_R]) {
          const w = wristOf(s, arm);
          for (const k of ['roll', 'bend', 'side'] as const) {
            worst[k] = Math.max(worst[k], w[k]);
          }
          if (was) {
            const d = mul(inv(was.rot[arm + 2]), s.rot[arm + 2]);
            worst.jump = Math.max(worst.jump, (2 * Math.acos(Math.min(1, Math.abs(d[3])))) / DEG);
          }
        }
        was = s;
      }
      expect(worst.roll).toBeLessThan(80);
      expect(worst.bend).toBeLessThan(70);
      expect(worst.side).toBeLessThan(30);
      // A 60th of a second: the arm whipped up beside his head takes five.
      expect(worst.jump).toBeLessThan(35);
    });
  }

  it('have the shaft in the hollow of the fist, every finger round it and none through it', () => {
    const [hand, q] = [[0, 0, 0] as Vec3, [0, 0, 0, 1] as [number, number, number, number]];
    const [at] = channel(hand, q, false);
    const [, , way] = shaftOf(q);
    // In the hand's own space (glove.ts): x toward the thumb, y its back, z the fingers.
    const local = ([x, y, z]: Vec3): Vec3 => [-z, x, -y];
    const [o, d] = [local(at), local(way)];
    for (let i = 0; i < 4; i++) {
      const x = 0.034 - 0.0225 * i;
      const k = (x - o[0]) / d[0];
      const [y, z] = [o[1] + d[1] * k, o[2] + d[2] * k];
      const rings = finger(
        [x, -0.004, 0.092],
        ...phalanges(HOLD.curl, i),
        0.04 * LENGTH[i],
        FINGER_R * THICK[i],
        [0, 0, 1],
      ).slice(1);
      const gap = rings.map(([c, , h]) => Math.hypot(c[1] - y, c[2] - z) - Math.hypot(...h));
      // Half as thick as the shaft's cord (model.ts) but for what the flesh gives.
      expect(Math.min(...gap)).toBeGreaterThan(0.01);
      expect(Math.min(...gap)).toBeLessThan(0.022);
      // Round it: the finger goes past it on the far side from the palm, then back toward the wrist.
      const tip = rings.at(-1)![0];
      expect(tip[2]).toBeLessThan(z + 0.002);
      expect(tip[1]).toBeLessThan(y);
      expect(dot(unit(d), [1, 0, 0])).toBeGreaterThan(0.95);
    }
  });
});
