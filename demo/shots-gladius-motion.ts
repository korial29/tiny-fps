// The marine fighting with his sabre and his shield of light (src/client/gladius/motion/), on the shots page: a played move of
// pose-report's (gladius.ts there) told to both views' bouts as a match would tell them. None on a tree from before it.
import type * as Bare from '../src/client/gladius/motion/bare';
import type * as Posed from '../src/client/gladius/motion/pose';
import type * as State from '../src/client/gladius/motion/state';
import type { Move } from '../src/client/pose/report/moves';
import { TICK_HZ } from '../src/shared/constants/core';
import type { PlayerState } from '../src/shared/types';
import type { Pose } from '../src/client/rig';
import { had } from './had';
import type { Vec3 } from './shots-types';

const { bare } = had(
  import.meta.glob<typeof Bare>('../src/client/gladius/motion/bare.ts', { eager: true }),
);
const { borne, borneOwn } = had(
  import.meta.glob<typeof Posed>('../src/client/gladius/motion/pose.ts', { eager: true }),
);
const { createBout, boutOn, shielded, rollOf } = had(
  import.meta.glob<typeof State>('../src/client/gladius/motion/state.ts', { eager: true }),
);

let bouts: [State.Bout, State.Bout] | undefined;
let clock = 0;
let me: PlayerState | undefined;
/** The gait's pose as last drawn, and where he stood. */
let under: { from: Pose; at: Vec3 } | undefined;

/** Put back at the start of the move `m`. */
export const fightReset = (m: Move | undefined, p: PlayerState) => {
  const on = m && 'sabre' in m && createBout;
  bouts = on ? [createBout!(p.id, false, !m.draws), createBout!(p.id, true, !m.draws)] : undefined;
  [clock, under, me] = [0, undefined, undefined];
};
export const fighting = () => !!bouts;

/** A frame on; gives him as his gait and his own body are to have him. */
export const fightOn = (m: Move | undefined, p: PlayerState, dt: number): PlayerState => {
  if (!bouts) {
    return p;
  }
  const was = clock;
  clock += dt * TICK_HZ;
  for (const [at, how] of m?.sabre ?? []) {
    if (was <= at && at < clock) {
      bouts.forEach(b => shielded!(b, how));
    }
  }
  bouts.forEach(b => boutOn!(b, p, dt));
  me = p;
  return bare!(p);
};
export const fightRoll = () => (bouts ? rollOf!(bouts[1]) : 0);

/** As the others see him: his pose over the gait's, and as what he holds is laid on. */
export const fightSeen = () => {
  if (!bouts || !me) {
    return undefined;
  }
  const [b] = bouts;
  const { yaw, pitch, x, y, z } = me;
  const at: Vec3 = [x, y, z];
  const last = under;
  // What is drawn with him comes before he is posed: laid over the last gait's pose, brought to where he is now.
  const now =
    last &&
    borne!(
      { ...last.from, at: last.from.at.map((v, i) => v + at[i] - last.at[i]) as Vec3 },
      b,
      yaw,
      pitch,
    );
  return {
    b,
    now,
    pose: (from: Pose) => {
      under = { from: { ...from, rot: from.rot.slice() }, at };
      return borne!(from, b, yaw, pitch);
    },
  };
};
/** In his own eyes. */
export const fightOwn = (eye: Vec3, yaw: number, pitch: number) =>
  bouts && {
    b: bouts[1],
    pose: (from: Pose) => borneOwn!(from, bouts![1], eye, yaw, pitch),
  };
