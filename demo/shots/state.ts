import type { PlayerState } from '../../src/shared/types';
import { loadClasses } from '../../src/client/classes/kit';
import { loadWeapons } from '../../src/client/weapons/kit';
import type { arms } from '../../src/client/weapons/kit';
import { createSway } from '../../src/client/play/sway/sway';
import { createEffects } from '../../src/client/play/effects';
import { createTracer } from '../../src/client/beams';
import type { Vec3 } from '../shots-types';
import type { fought } from '../shots-boss';
import { loadBrood } from '../shots-survival';
import { loadGlory } from '../shots-glory';
import { cfg, role0 } from './config';

await Promise.all([loadClasses(), loadWeapons(), loadBrood?.(), loadGlory?.()]);

/** The page's mutable state, shared by the pieces that reset, advance and draw the scene. */
export const st = {
  /** The fake clock, ms: stepped by hand, read through performance.now() and Date.now(). */
  now: 50_000,
  /** The seconds a frame steps (`shots.fps`). */
  dt: 1 / 60,
  /** The runner's class and body (Fly.as changes them), absent for an empty map. */
  role: role0 as number | undefined,
  body: cfg.body ?? 0,
  /** The rank the runner wears the armour of (Fly.rank): absent, the map's armour. */
  rank: undefined as number | undefined,
  /** The haircut he picked (Fly.hair). */
  hair: undefined as number | undefined,
  /** The skin tone he picked (Fly.tone). */
  tone: undefined as number | undefined,
  /** Whether the Hunter shows his bare head (Fly.bare). */
  bare: undefined as boolean | undefined,
  me: undefined as PlayerState | undefined,
  /** The runner as his gait and his own body have him: st.me, but for a sabre's (shots-gladius-motion.ts). */
  drawn: undefined as PlayerState | undefined,
  /** The physics' ticks a played move has run, and the frames drawn of it. */
  tick: 0,
  frames: 0,
  /** The look turned by the mouse script (TURNS) so far, the seconds since the reset. */
  turnedYaw: 0,
  turnedPitch: 0,
  since: 0,
  /** Seconds since the reset, for a camera's `then`. */
  elapsed: 0,
  /** When the crowd's wave started (Fly.crowd), s on the fake clock. */
  ola: undefined as number | undefined,
  sway: createSway(),
  /** The camera's feel (play/effects.ts) for an fp camera with `feel`, and the stumble it last saw. */
  feel: createEffects(),
  stunned: 0,
  /** The own katana's ticks left as last seen (`fp.cuts`). */
  swung: 0,
  /** His own body, for a first-person camera, made at the first. */
  own: undefined as ReturnType<typeof arms.createBody> | undefined,
  /** The `zap` scene's foe, the tracer that draws the bolt, and the seconds the bolt has been out. */
  foe: undefined as PlayerState | undefined,
  /** The Dictator's acts and his killer in a played move (shots-boss.ts). */
  fight: undefined as ReturnType<typeof fought> | undefined,
  tracer: createTracer(),
  zapped: 0,
  /** The last reset's fields and speed: a camera that dresses another character (Fly.as) resets again. */
  last: [{}, 0] as [Record<string, number | boolean>, number],
  /** The camera's eye this frame, for the dropships' level of detail. */
  shotEye: [0, 0, 0] as Vec3,
  /**
   * The clock when the dropships' `t` holds: each still (a render of more than one step) and each
   * reset starts it again, so a still's ship does not depend on the cameras rendered before it.
   */
  shipFrom: 50_000,
  /** The class whose faction's dropships this camera sees (Fly.fleet). */
  shipRole: undefined as number | undefined,
};
performance.now = () => st.now;
Date.now = () => st.now;
/** The runner's id. */
export const id = 2;
/** The `zap` scene's foe; past the survival pages' two, id + 1 and id + 2 (LEECH, RISER). */
export const foeId = id + 3;
/** The zombie rising from his body's id (cfg.rise). */
export const RISER = id + 2;
/** The latched crawler's id (cfg.latch). */
export const LEECH = id + 1;
/**
 * The fixed mouse script of a turning first-person camera: [from, to, yaw rad/s, pitch rad/s], in
 * seconds from the reset, once the weapon is drawn. Still between the flicks, so the swing back past
 * the look shows.
 */
export const TURNS = [
  [1.3, 1.65, 2.5, 0],
  [2.1, 2.45, -2.5, 0],
  [2.9, 3.15, 0, 1.2],
  [3.6, 3.85, 0, -1.2],
];
/** One frame of the mouse script (TURNS): the look turned by it so far, in turnedYaw and turnedPitch. */
export const turning = () => {
  st.since += st.dt;
  for (const [a, b, yr, pr] of TURNS) {
    const on = Math.max(0, Math.min(st.since, b) - Math.max(st.since - st.dt, a));
    st.turnedYaw += yr * on;
    st.turnedPitch += pr * on;
  }
};
