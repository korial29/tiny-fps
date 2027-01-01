// The fists' glory kill as a report plays it (moves.ts `glory`; src/client/glory/played.ts): the
// runner watched is one of the two, a red marine the other; the lock run down by the clock as a room
// runs it, the foe down at its end.
import { DOWN_TICKS } from '../../../shared/constants/guns';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC, GLORY_DASH } from '../../../shared/constants/health';
import { KITS, ROLE } from '../../../shared/kit';
import { STILL, spawn } from '../../../shared/physics';
import { LIMB } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { add } from '../../mesh';
import { JOINT as J, turn } from '../../rig';
import type { Solved } from './angles';
import { between } from './contacts';
import { downed, girthOf } from './downed';
import type { Downed } from './downed';
import { KILLER as OTHER } from './execution';

/** The lock's first tick, and how far off its killer starts, metres. */
export const GLORY = { FROM: 15, OFF: 2.1 } as const;

/** The other one of the kill `p` is in, its killer or its foe; `step(k)` after the physics tick `k`. */
export const gloried = (
  p: PlayerState,
  killer: boolean,
  w: World,
  blades = false,
  katana = false,
  on?: Downed,
) => {
  const [s, c, yaw] = [Math.sin(p.yaw), Math.cos(p.yaw), p.yaw];
  const me: PlayerState = {
    ...STILL,
    ...spawn(OTHER, w, 1, 0, KITS[ROLE.MARINE]),
    ...{ x: p.x - s * GLORY.OFF, y: p.y, z: p.z - c * GLORY.OFF, yaw: yaw + Math.PI, pitch: 0 },
    ...{ ground: true, vx: 0, vy: 0, vz: 0 },
  };
  const [by, foe] = killer ? [p, me] : [me, p];
  // Nothing in hand: his fists. Or his blades (a Hunter's), or the katana.
  const wield = blades || katana;
  const near = (wield && (katana || on) ? EXEC.REACH : EXEC.FIST) + (on ? girthOf(on) : 0);
  // A boss lives through it.
  const act = on && downed(on, foe);
  const start = GLORY.OFF + (on ? girthOf(on) : 0);
  Object.assign(by, { wield, blade: wield });
  const [x, z] = [foe.x, foe.z];
  // From him to his foe.
  const [dx, dz] = killer ? [-s, -c] : [s, c];
  const step = (k: number) => {
    const e = k - GLORY.FROM;
    act?.(e);
    const u = Math.min(Math.max(e / GLORY_DASH, 0), 1);
    const off = start + (near - start) * u;
    const v = u > 0 && u < 1 ? ((start - near) * TICK_HZ) / GLORY_DASH : 0;
    const on = e >= 0 && e < EXEC.TICKS;
    const lock = on ? EXEC.TICKS - e : 0;
    Object.assign(by, { x: x - dx * off, z: z - dz * off, vx: dx * v, vz: dz * v });
    Object.assign(by, { lock, foe: foe.id, exec: on ? EXEC.KILLER : 0 });
    Object.assign(foe, { x, z, vx: 0, vz: 0, lock, foe: by.id, exec: on ? EXEC.VICTIM : 0 });
    if (e >= EXEC.TICKS && !act) {
      Object.assign(foe, {
        hp: 0,
        down: DOWN_TICKS - (e - EXEC.TICKS),
        lost: wield ? LIMB.HEAD : LIMB.BURST,
      });
    }
  };
  return { me, step };
};

/** A body's bones as [name, joint, joint, radius], metres of bare flesh: the least that must not go through another's. */
const BONES: readonly (readonly [string, number, number, number])[] = [
  ['belly', J.PELVIS, J.SPINE, 0.12],
  ['chest', J.SPINE, J.NECK, 0.12],
  ['arm L', J.ARM_L, J.FOREARM_L, 0.04],
  ['arm R', J.ARM_R, J.FOREARM_R, 0.04],
  ['forearm L', J.FOREARM_L, J.HAND_L, 0.035],
  ['forearm R', J.FOREARM_R, J.HAND_R, 0.035],
  ['thigh L', J.THIGH_L, J.SHIN_L, 0.07],
  ['thigh R', J.THIGH_R, J.SHIN_R, 0.07],
  ['shin L', J.SHIN_L, J.FOOT_L, 0.05],
  ['shin R', J.SHIN_R, J.FOOT_R, 0.05],
];
/** The part of `a` most sunk into each part of `b`, metres, when over `least`: "his part in the other's". */
export const crossed = (a: Solved, b: Solved, least = 0.02): [string, number][] =>
  BONES.flatMap(([n, a0, a1, ra]) =>
    [...BONES.map(([m, b0, b1, rb]) => [m, b.pos[b0], b.pos[b1], rb] as const), skull(b)].flatMap(
      ([m, b0, b1, rb]): [string, number][] => {
        const d = ra + rb - between(a.pos[a0], a.pos[a1], b0, b1);
        return d > least ? [[`${n} in ${m}`, d]] : [];
      },
    ),
  );
const skull = (s: Solved) => {
  const c = add(s.pos[J.HEAD], turn(s.rot[J.HEAD], [0, 0.11, -0.02]));
  return ['head', c, c, 0.1] as const;
};
