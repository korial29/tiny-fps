// Red's ways out of the Dictator's told blows (docs/BOSS.md): off a bolt's mark, out of the line of a
// heavy blow or a charge, between his balls of energy (where orbsOf() puts them, as the room does). Pure; bot/boss/goal.ts turns them into keys.
import { BOLT_R, WARN } from '../../boss/acts';
import { BURST, orbsOf, touches } from '../../boss/orbs';
import type { Orb } from '../../boss/orbs';
import type { Lair } from '../../boss/data';
import { RUN_SPEED, TICK_HZ } from '../../constants/core';
import { forward, norm } from '../../physics/maths';
import { heightOf } from '../../physics/state';
import type { Burst, PlayerState, Strike } from '../../types';
import { flat } from '../geometry';
import {
  BOLT_CLEAR,
  DODGE_LANE,
  DODGE_NEAR,
  DODGE_WAY,
  ORB_AHEAD,
  ORB_JUMP,
  ORB_STEP,
} from './data';

/**
 * The way red `p` leaves the bolts about to fall, as a yaw: of the eight round it the one that ends
 * the farthest from them, DODGE_WAY on, where `open` lets it; undefined when it stands clear.
 * Those told less than `react` ticks ago it has not seen yet. A mark takes within `r`, told `warn` ahead (a bolt's).
 */
export const boltDodge = (
  p: PlayerState,
  strikes: readonly Strike[],
  react: number,
  open: (yaw: number) => boolean,
  r: number = BOLT_R,
  warn: number = WARN,
): number | undefined => {
  const seen = strikes.filter(s => s.t <= warn - react);
  const gap = (x: number, z: number) =>
    Math.min(...seen.map(s => flat(x, z, s.x, s.z))) - r - BOLT_CLEAR;
  if (!seen.length || gap(p.x, p.z) >= 0) {
    return undefined;
  }
  let best: number | undefined;
  let most = gap(p.x, p.z);
  for (let k = 0; k < 8; k++) {
    const yaw = (k * Math.PI) / 4;
    const [fx, fz] = forward(yaw);
    const g = Math.min(0.5, gap(p.x + fx * DODGE_WAY, p.z + fz * DODGE_WAY));
    if (g > most && open(yaw)) {
      [best, most] = [yaw, g];
    }
  }
  return best;
};

/**
 * The way red `p` steps out of the line of a blow told from `him` along `aim`, square to it on the side
 * it stands: a charge's (`charge`), or a heavy blow's near him. Undefined when it is out of it.
 */
export const lineDodge = (
  p: PlayerState,
  him: Pick<PlayerState, 'x' | 'z'>,
  aim: number,
  charge: boolean,
): number | undefined => {
  const [fx, fz] = forward(aim);
  const [dx, dz] = [p.x - him.x, p.z - him.z];
  const ahead = dx * fx + dz * fz;
  // Left of his look is positive: (fz, -fx) is his left.
  const side = dx * fz - dz * fx;
  const near = charge
    ? ahead > -1 && Math.abs(side) < DODGE_LANE
    : ahead > -1 && Math.hypot(dx, dz) < DODGE_NEAR && Math.abs(side) < DODGE_LANE + 0.7;
  return near ? norm(aim + (side >= 0 ? Math.PI / 2 : -Math.PI / 2)) : undefined;
};

/** Metres off a body past which no ball meets it within ORB_AHEAD. */
const CLEAR = ((RUN_SPEED + 9) * ORB_AHEAD) / TICK_HZ;

/**
 * The way red `p` runs between the balls of `bursts` over the next ORB_AHEAD ticks, as a yaw: of the
 * eight round it the first `open` one that meets none, else the one that meets one the latest;
 * undefined when it is as well where it stands. The waves are jumped (orbJump()).
 */
export const orbDodge = (
  p: PlayerState,
  bursts: readonly Burst[],
  arena: Lair['arena'],
  open: (yaw: number) => boolean,
): number | undefined => {
  const tall = heightOf(p);
  const balls = bursts.filter(b => b.kind !== BURST.WAVE);
  /** The balls near it at each step ahead. */
  const near: Orb[][] = [];
  for (let t = ORB_STEP; t <= ORB_AHEAD && balls.length; t += ORB_STEP) {
    near.push(
      balls.flatMap(b =>
        orbsOf(b, b.t + t, arena).filter(
          o => o.s >= 1 && Math.abs(o.x - p.x) < CLEAR && Math.abs(o.z - p.z) < CLEAR,
        ),
      ),
    );
  }
  /** The step at which a run at (vx, vz) meets a ball, past the last when it meets none. */
  const safe = (vx: number, vz: number): number => {
    const k = near.findIndex((orbs, i) => {
      const s = ((i + 1) * ORB_STEP) / TICK_HZ;
      return orbs.some(o => touches(o.x, o.y, o.z, p.x + vx * s, p.y, p.z + vz * s, tall));
    });
    return k < 0 ? near.length : k;
  };
  let [best, most]: [number | undefined, number] = [undefined, safe(0, 0)];
  for (let k = 0; k < 8 && most < near.length; k++) {
    const yaw = (k * Math.PI) / 4;
    const [fx, fz] = forward(yaw);
    const n = safe(fx * RUN_SPEED, fz * RUN_SPEED);
    if (n > most && open(yaw)) {
      [best, most] = [yaw, n];
    }
  }
  return best;
};

/** Whether red `p` jumps now: a wave of `bursts` comes to its feet ORB_JUMP ticks on. */
export const orbJump = (p: PlayerState, bursts: readonly Burst[], arena: Lair['arena']): boolean =>
  bursts.some(
    b =>
      b.kind === BURST.WAVE &&
      orbsOf(b, b.t + ORB_JUMP, arena).some(
        o => o.s >= 1 && touches(o.x, o.y, o.z, p.x, p.y, p.z, 1),
      ),
  );
