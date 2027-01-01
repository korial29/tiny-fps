// The Jarl's acts as the report and the shots play them (docs/JARL.md): one after another, each its
// ticks, what a snapshot says of him in each, and where the host takes his body (his walk, his leaps).
// The one he holds, or whom he throws, beside him.
import { ACT, PHASE } from '../../../shared/boss/data';
import { GRAB, HOWL, JARL_PACE, LEAP, POUNCE, SWEEP, THROW } from '../../../shared/boss/jarl/data';
import { INTRO, ORDER } from '../../../shared/boss/wave';
import { REST_PACE } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import { KITS } from '../../../shared/kit';
import { STILL, spawn } from '../../../shared/physics';
import type { BossState, JarlState, PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { again, at, beat, lasts } from './beats';
import type { Beat } from './beats';
import { KILLER } from './execution';
import type { Move } from './moves';

/** The word of a snapshot at a tick, for tellJarl(). */
export type Word = Pick<BossState, 'phase' | 'act' | 't' | 'jarl'>;
/** What a move of his has beside Move: the snapshot's word at the tick `k`, him at `p`; the role he holds; the tick he is put down for good. */
export interface JarlPlay {
  word: (k: number, p: PlayerState) => Word;
  held?: number;
  dies?: number;
  beats: Beat[];
}

const NORTH = 0;
/** How far his axe goes before it turns, metres. */
const OUT = 14;
const playing = (phase: number, beats: Beat[], more: Partial<JarlPlay> = {}): Move => {
  const long = beats.reduce((n, b) => n + lasts(b), 0);
  const axeAt = (n: number, p: PlayerState, gone?: boolean): JarlState['axe'] => {
    // Out so many metres and back to him, as the host flies it; far off for good (`gone`).
    const far = (n * THROW.pace) / TICK_HZ;
    const off = far < OUT || gone ? Math.min(far, OUT) : Math.max(0, 2 * OUT - far);
    const [x, z] = [p.x - Math.sin(p.yaw) * off, p.z - Math.cos(p.yaw) * off];
    return { x, y: p.y + THROW.hand, z, yaw: p.yaw, back: far >= OUT && !gone };
  };
  return {
    ...{ secs: long / TICK_HZ, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: () => 0 },
    host: (k, p) => {
      const [b, n] = at(beats, k);
      p.yaw = Math.fround(p.yaw + (b.turn ?? 0) / TICK_HZ);
      const leap = b.act === ACT.LEAP;
      const far = leap ? (b.far ?? 8) / b.ticks : (b.pace ?? 0) / TICK_HZ;
      [p.x, p.z] = [p.x - Math.sin(p.yaw) * far, p.z - Math.cos(p.yaw) * far].map(Math.fround);
      const u = (n + 1) / b.ticks;
      const up = (b.phase ?? phase) === PHASE.RAGE ? POUNCE.up : LEAP.up;
      p.y = leap ? Math.fround(up * 4 * u * (1 - u)) : 0;
      [p.vx, p.vy, p.vz] = [0, 0, 0];
      p.ground = !leap || u >= 1;
    },
    jarl: {
      ...more,
      beats,
      word: (k, p) => {
        const [b, n] = at(beats, k);
        return {
          phase: b.phase ?? phase,
          act: b.act,
          t: b.untold || b.act === ACT.FIGHT ? 0 : 4 * Math.ceil((b.ticks - n) / 4),
          jarl: {
            axe: b.act === ACT.BARE ? axeAt(n, p, b.untold) : undefined,
            held: b.act === ACT.HOLD ? { id: KILLER, ...dangling(p) } : undefined,
            back: !!b.back,
            fed: 0,
          },
        };
      },
    },
  };
};

/** Where the one he holds has his feet (room/boss/jarl/grab.ts seize()). */
const dangling = (p: PlayerState) => ({
  x: p.x - Math.sin(p.yaw) * GRAB.at,
  y: p.y + GRAB.up,
  z: p.z - Math.cos(p.yaw) * GRAB.at,
});

/** The one he grabs, of the class `role`, in the play `j` of `p`: `step(k)` after each tick. */
export const victim = (p: PlayerState, j: JarlPlay, w: World) => {
  const me: PlayerState = {
    ...STILL,
    ...spawn(KILLER, w, 0, 0, KITS[j.held!]),
    ...{ yaw: Math.PI, pitch: 0, ground: true, vx: 0, vy: 0, vz: 0 },
  };
  /** Seconds since he was let go of. */
  let off = 0;
  const step = (k: number) => {
    const [b, n] = at(j.beats, k);
    if (b.act === ACT.HOLD) {
      Object.assign(me, dangling(p), { ground: false });
      off = 1 / TICK_HZ;
      return;
    }
    if (!off) {
      Object.assign(me, { x: p.x + 0.1, y: 0, z: p.z - 1.7, ground: true });
      return;
    }
    // Thrown: off his hand in an arc, then on the floor.
    const from = dangling(p);
    const y = GRAB.up + 1.2 * off - 9 * off * off;
    const far = Math.min(off, 0.45) * GRAB.push;
    Object.assign(me, { x: from.x, z: from.z - far, y: Math.max(0, y), ground: y <= 0 });
    off += 1 / TICK_HZ;
    if (b.act === ACT.REST && n === 0) {
      me.stun = GRAB.stun;
    } else if (me.stun > 0) {
      me.stun--;
    }
  };
  return { me, step };
};

const { HUNT, RAGE } = PHASE;
const sweeping = [
  beat(ACT.FIGHT, 40),
  beat(ACT.SWEEP_WIND, SWEEP.wind),
  beat(ACT.SWEEP, SWEEP.ticks),
  beat(ACT.SWEEP_WIND, SWEEP.wind, { back: true }),
  beat(ACT.SWEEP, SWEEP.ticks, { back: true }),
  beat(ACT.REST, 72),
  beat(ACT.FIGHT, 60),
];
const grabbing = [
  ...again(
    [beat(ACT.GRAB_WIND, GRAB.wind), beat(ACT.HOLD, GRAB.ticks), beat(ACT.REST, 72)],
    30,
    57,
  ),
  beat(ACT.GRAB_WIND, GRAB.wind),
  beat(ACT.REST, 72),
  beat(ACT.FIGHT, 71),
  beat(ACT.GRAB_WIND, GRAB.wind),
  beat(ACT.REST, 72),
];
/** Killed by the katana on his knees, brought there by `before`, `stunned` ticks after. */
const killed = (
  phase: number,
  before: Beat[],
  after: Beat[],
  dies = false,
  bites = false,
): Move => {
  const lock = bites ? GLORY_TICKS : EXEC.TICKS;
  const stunned = 109;
  const from = before.reduce((n, b) => n + b.ticks, stunned);
  const broken = beat(ACT.BROKEN, stunned + lock, { untold: true });
  return {
    ...playing(phase, [...before, broken, ...after], {
      dies: dies ? from + lock : undefined,
    }),
    killer: { blade: !bites, from, bites },
  };
};

/** Two fighters going about the yard ahead of him, never the same way twice: what a boss watches (boss/gaze.ts). */
export const fray = (k: number): PlayerState[] =>
  [0, 1].map(i => {
    const t = k / TICK_HZ;
    const [x, z] = [
      (7 - 2 * i) * Math.sin(0.37 * t + 2.1 * i) + 3 * Math.sin(0.91 * t + i),
      40 - 13 + 4 * i + 4 * Math.sin(0.53 * t + i),
    ];
    return { ...STILL, id: KILLER + 1 + i, hp: 9, x, y: 0, z, ground: true } as PlayerState;
  });
const filmed = beat(ACT.INTRO, INTRO);
const watching = (secs: number) => beat(ACT.WATCH, secs * TICK_HZ, { untold: true });

export const JARL_MOVES: Record<string, Move> = {
  // His cinematic to its end and on; cut short before his order, and in the middle of it; his order alone.
  jarlintro: { ...playing(HUNT, [filmed, watching(3)]), fray, once: true },
  jarlintroskip: { ...playing(HUNT, [{ ...filmed, cut: 260 }, watching(5)]), fray, once: true },
  jarlintrolate: { ...playing(HUNT, [{ ...filmed, cut: 462 }, watching(4)]), fray, once: true },
  jarlorder: {
    ...playing(HUNT, again([beat(ACT.ORDER, ORDER), beat(ACT.WATCH, 130)], 0, 67, 31, 90).slice(1)),
    fray,
  },
  // As long as his guards last, then his fight.
  jarlwatch: {
    ...playing(HUNT, [watching(46), beat(ACT.ROAR, 120), beat(ACT.FIGHT, 60)]),
    fray,
  },
  jarlidle: playing(HUNT, [beat(ACT.FIGHT, 960)]),
  jarlidlebare: playing(HUNT, [beat(ACT.BARE, 960, { untold: true })]),
  jarlidlerage: playing(RAGE, [beat(ACT.FIGHT, 960)]),
  // Off, on, turning, and stopping.
  jarlwalk: playing(HUNT, [
    beat(ACT.FIGHT, 30),
    beat(ACT.FIGHT, 150, { pace: JARL_PACE }),
    beat(ACT.FIGHT, 90, { pace: JARL_PACE, turn: 0.9 }),
    beat(ACT.FIGHT, 70),
    beat(ACT.FIGHT, 60, { turn: 1.3 }),
    beat(ACT.FIGHT, 50),
  ]),
  jarlwalkbare: playing(HUNT, [
    beat(ACT.BARE, 30, { untold: true }),
    beat(ACT.BARE, 200, { pace: JARL_PACE, untold: true }),
    beat(ACT.BARE, 90, { pace: 3, untold: true }),
    beat(ACT.BARE, 90, { pace: JARL_PACE, turn: -0.8, untold: true }),
  ]),
  jarlwalkrage: playing(RAGE, [
    beat(ACT.FIGHT, 20),
    beat(ACT.FIGHT, 190, { pace: JARL_PACE }),
    beat(ACT.FIGHT, 80, { pace: 3.2 }),
    beat(ACT.FIGHT, 90, { pace: JARL_PACE, turn: 0.8 }),
    beat(ACT.FIGHT, 50),
  ]),
  jarlroar: playing(HUNT, again([beat(ACT.ROAR, 120)], 40, 83, 60)),
  jarlrest: playing(HUNT, again([beat(ACT.REST, 150, { pace: REST_PACE })], 30, 61, 24, 40)),
  jarlrestrage: playing(RAGE, again([beat(ACT.REST, 180, { pace: REST_PACE })], 30, 61, 24, 40)),
  jarlkneel: playing(HUNT, again([beat(ACT.KNEEL, 150)], 24, 42, 97, 30)),
  jarlkneelrage: playing(RAGE, again([beat(ACT.KNEEL, 150)], 24, 42, 97, 30)),
  jarlbroken: playing(HUNT, [
    beat(ACT.FIGHT, 24),
    beat(ACT.BROKEN, 420),
    beat(ACT.FIGHT, 40),
    beat(ACT.BROKEN, 150),
  ]),
  jarlbrokenrage: playing(RAGE, [
    beat(ACT.FIGHT, 24),
    beat(ACT.BROKEN, 420),
    beat(ACT.FIGHT, 40),
    beat(ACT.BROKEN, 150),
  ]),
  jarlrise: playing(HUNT, [
    beat(ACT.FIGHT, 20),
    beat(ACT.BROKEN, 90, { untold: true }),
    beat(ACT.RISE, 120, { phase: RAGE }),
    beat(ACT.FIGHT, 110, { phase: RAGE }),
  ]),
  jarlsweep: playing(HUNT, sweeping),
  jarlthrow: playing(HUNT, [
    beat(ACT.FIGHT, 30),
    beat(ACT.THROW_WIND, THROW.wind),
    beat(ACT.BARE, 105, { pace: 3 }),
    beat(ACT.REST, 72, { pace: REST_PACE }),
    beat(ACT.FIGHT, 40),
  ]),
  jarlleap: playing(
    HUNT,
    again(
      [beat(ACT.LEAP_WIND, LEAP.wind), beat(ACT.LEAP, LEAP.air, { far: 7 }), beat(ACT.REST, 120)],
      30,
      76,
      30,
    ),
  ),
  jarlgrab: playing(HUNT, grabbing, { held: 0 }),
  jarlgrabninja: playing(HUNT, grabbing, { held: 1 }),
  jarlgrabxeno: playing(HUNT, grabbing, { held: 3 }),
  jarlgrabhunter: playing(HUNT, grabbing, { held: 4 }),
  jarlflurry: playing(RAGE, [
    beat(ACT.FIGHT, 30),
    beat(ACT.FLURRY, 144, { pace: 2.6 }),
    beat(ACT.REST, 150, { pace: REST_PACE }),
    beat(ACT.FIGHT, 30),
  ]),
  jarlpounce: playing(RAGE, [
    beat(ACT.FIGHT, 30),
    beat(ACT.LEAP_WIND, POUNCE.wind),
    beat(ACT.LEAP, POUNCE.air, { far: 8 }),
    beat(ACT.LEAP_WIND, POUNCE.wind),
    beat(ACT.LEAP, POUNCE.air, { far: 7 }),
    beat(ACT.REST, 110),
    beat(ACT.FIGHT, 30),
  ]),
  jarlhowl: playing(
    RAGE,
    again([beat(ACT.HOWL_WIND, HOWL.wind), beat(ACT.HOWL, HOWL.ticks)], 30, 41, 88, 60),
  ),
  // Executed before his last bar, then up in his rage; and on it, dead.
  jarlexec: killed(
    HUNT,
    [beat(ACT.KNEEL, 150), beat(ACT.FIGHT, 61)],
    [beat(ACT.RISE, 120, { phase: RAGE }), beat(ACT.FIGHT, 60, { phase: RAGE })],
  ),
  // By a xeno's teeth.
  jarlbite: killed(
    HUNT,
    [beat(ACT.KNEEL, 150), beat(ACT.FIGHT, 61)],
    [beat(ACT.RISE, 120, { phase: RAGE }), beat(ACT.FIGHT, 60, { phase: RAGE })],
    false,
    true,
  ),
  jarldeath: killed(
    RAGE,
    [...again([beat(ACT.KNEEL, 150)], 20, 61, 83)],
    [beat(ACT.BROKEN, 100, { untold: true })],
    true,
  ),
};
