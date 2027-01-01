// The Dictator's act as his runner plays it (acts/): which scene he is in, its clock run on between
// two snapshots, and the pose it took him from. Moved on by soldier/animate.ts, for him alone.
import { ACT, PHASE } from '../../../shared/boss/data';
import { EXEC } from '../../../shared/constants/health';
import { TICK_HZ } from '../../../shared/constants/core';
import type { PlayerState } from '../../../shared/types';
import { biteOn, unbitten } from '../../boss/bite/bite';
import type { Bite, Bitten } from '../../boss/bite/bite';
import { inv } from '../../body/constants';
import { PARENT, RESTS, axis, mul, turn } from '../../rig';
import type { Pose, Quat, solve } from '../../rig';
import { actOf, throwsOf, volleysOf } from '../state';
import type { Throw } from '../state';
import { BLEND, BROKEN, IN, OUT } from './data';
import { EXECUTION } from './moment';
import { SCENES } from './scenes';

/** The scene he is in, or is just out of. */
export interface Deed {
  /** ACT, or EXECUTION; an act with no scene is his plain stance, which the last one's pose fades to. */
  scene: number;
  /** Whether it has a scene: the whole body is then its own. */
  on: boolean;
  /** Seconds in it, and until its end as told (Infinity: nobody said). */
  t: number;
  left: number;
  /** The pose it took him from, and the seconds that takes. */
  from?: Pose;
  over: number;
  /** Out of an execution: thrown down first, still turned to his killer by `yaw`. */
  felled: boolean;
  /** The execution was by the fists. */
  fist: boolean;
  yaw: number;
  /** A xeno's teeth in him, on his knees (boss/bite/). */
  bite: Bite;
  /** Falling out of the air since it started, and the seconds that took or takes. */
  falls: boolean;
  fell: number;
  /** The act before it. */
  after: number;
  /** The volleys counted, and when the last few were told and fell (`t`). */
  seen: readonly number[];
  told: number[];
  bolts: number[];
  /** It is in his last phase; and the last bursts he threw from his shell, each with the `t` it was told at. */
  shelled: boolean;
  throws: (Throw & { at: number })[];
}

/** How many of the last volleys he still moves with. */
const FELT = 4;

/** The volleys told and fallen since `d` last looked, noted at its `t`. */
const feel = (d: Deed): void => {
  const now = volleysOf();
  [d.told, d.bolts].forEach((at, i) => {
    if (now[i] !== d.seen[i]) {
      at.push(d.t);
      at.splice(0, at.length - FELT);
    }
  });
  if (now.some((n, i) => n !== d.seen[i])) {
    d.seen = [...now];
  }
};

/** The bursts told since `d` last looked: told a moment before it, or by the act before, too. */
const throwing = (d: Deed): void => {
  for (const b of throwsOf()) {
    if (!d.throws.some(o => o.id === b.id)) {
      d.throws.push({ ...b, at: d.t - b.t / TICK_HZ });
      d.throws.splice(0, d.throws.length - FELT);
    }
  }
};

/** The pose drawn as `s` for a runner whose feet are at `p`: its turns joint by joint. */
const drawn = (s: ReturnType<typeof solve>, p: PlayerState, rest = RESTS[0]): Pose => {
  const back = inv(axis([0, 1, 0], p.yaw));
  const o = turn(back, [s.pos[0][0] - p.x, s.pos[0][1] - p.y, s.pos[0][2] - p.z]);
  return {
    at: [p.x, p.y, p.z],
    yaw: p.yaw,
    hips: [o[0] - rest[0][0], o[1] - rest[0][1], o[2] - rest[0][2]],
    rot: s.rot.map((q, j) => mul(PARENT[j] < 0 ? back : inv(s.rot[PARENT[j]]), q)) as Quat[],
  };
};

/** The scenes that hold him on his knees: what follows one does not throw him to them again. */
const DOWN: number[] = [ACT.KNEEL, ACT.BROKEN, EXECUTION];

/** Whether he is on his knees in `d`: he dies from there. */
export const kneels = (d: Deed | undefined): boolean => !!d && DOWN.includes(d.scene);

/** His deed `dt` seconds on, as `p` and his act say, his last skeleton drawn `s`: none in his plain stance. */
export const deedOn = (
  d: Deed | undefined,
  p: PlayerState,
  dt: number,
  s?: ReturnType<typeof solve>,
  by: Bitten = {},
): Deed | undefined => {
  if (p.down) {
    return undefined;
  }
  const { act, left, phase } = actOf();
  // Others are drawn a little in the past (their snapshots eased), his act is told at once: an
  // execution under way is played to its end whatever the act says by then.
  const doomed = p.exec === EXEC.VICTIM && !!p.lock;
  const taken = doomed && (act === ACT.BROKEN || d?.scene === EXECUTION || d?.scene === ACT.BROKEN);
  // So is a xeno's bite.
  const bites = !!d && biteOn(d.bite, p, by, dt) && d.scene === ACT.BROKEN;
  const scene = taken ? EXECUTION : bites ? ACT.BROKEN : act;
  const ends = left > 0 ? left / TICK_HZ : Infinity;
  if (d?.scene === scene) {
    d.t += dt;
    d.falls &&= !p.ground;
    d.fell = d.falls ? d.t : d.fell;
    if (scene === ACT.CAST) {
      feel(d);
    }
    if (d.shelled) {
      throwing(d);
    }
    // Run on with the time, never far from the last told, which comes in steps.
    const on = d.left - dt;
    d.left =
      ends === Infinity
        ? Number.isFinite(on)
          ? Math.max(0, on)
          : on
        : Math.abs(on - ends) > 0.25
          ? ends
          : Math.min(Math.max(on, ends - 0.13), ends + 0.02);
    return SCENES[scene] || d.t < d.over ? d : undefined;
  }
  if (!SCENES[scene] && !(d && SCENES[d.scene])) {
    return undefined;
  }
  const falls = !p.ground && (scene === ACT.KNEEL || scene === ACT.BROKEN);
  const felled = scene === ACT.RISE && d?.scene === EXECUTION;
  const next: Deed = {
    scene,
    on: !!SCENES[scene],
    t: scene === ACT.BROKEN && kneels(d) && !falls ? BROKEN.fall[1] + 0.1 : 0,
    left: ends,
    from: s && drawn(s, p),
    over: felled ? 0.07 : falls ? 0.2 : SCENES[scene] ? (BLEND[scene] ?? IN) : OUT,
    felled,
    fist: felled && d!.fist,
    yaw: felled ? d!.yaw : 0,
    bite: d?.bite ?? unbitten(),
    falls,
    fell: 0,
    after: d?.scene ?? ACT.FIGHT,
    seen: [...volleysOf()],
    told: [],
    bolts: [],
    shelled: phase === PHASE.SHELL,
    throws: [],
  };
  if (next.shelled) {
    throwing(next);
  }
  return next;
};
