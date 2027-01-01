// The Dreadnought's acts as the report and the shots play them (docs/DREADNOUGHT.md): one after another,
// each its ticks, what a snapshot says of it in each, and how it walks and turns meanwhile.
import { ACT, PHASE } from '../../../shared/boss/data';
import {
  BEAM,
  GUN,
  MISSILES,
  RAM,
  SLAM,
  STOMP,
  VENT,
  VENT_CORE,
  WAKE,
  WALK,
  WALK_CORE,
} from '../../../shared/boss/dread/data';
import { ORDER } from '../../../shared/boss/wave';
import { BROKEN, KNEEL, RISE } from '../../../shared/boss/acts';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import type { BossState, DreadState, PlayerState } from '../../../shared/types';
import { again, at, beat } from './beats';
import type { Beat } from './beats';
import { fray } from './jarl';
import type { Move } from './moves';

/** What a move of its has beside Move: the snapshot's word at the tick `k`, it at `p`; the tick it is put down for good. */
export interface DreadPlay {
  word: (k: number, p: PlayerState) => Pick<BossState, 'phase' | 'act' | 't' | 'dread'>;
  dies?: number;
  beats: Beat[];
}

const { FORTRESS, CORE } = PHASE;
/** Attacks that heat it. */
const HEATS: number[] = [ACT.SPRAY, ACT.MISSILES, ACT.STOMP, ACT.RAM, ACT.SLAM, ACT.BEAM];
/** Hit now and then, from all round: ticks, PLATE, where from off its look. */
const HITS = [
  [47, 0, 0.3],
  [95, 1, 1.4],
  [170, 2, 2.9],
  [233, 0, -0.5],
  [290, 2, -2.8],
  [391, 1, -1.5],
];

const playing = (
  phase: number,
  beats: Beat[],
  more: Partial<DreadPlay & { hit: boolean }> = {},
): Move => {
  const long = beats.reduce((n, b) => n + b.ticks, 0);
  const state = (k: number, p: PlayerState, b: Beat, n: number): DreadState => {
    const way = b.turn ? Math.sign(b.turn) : 1;
    const start = p.yaw + (b.back ? Math.PI / 2 : Math.PI);
    const beam = b.act === ACT.BEAM ? n / b.ticks : 0;
    const laser = b.act === ACT.BEAM || b.act === ACT.BEAM_WIND;
    const i = beats.indexOf(b);
    const since = beats.slice(0, i);
    const vent = since.map(x => x.act).lastIndexOf(ACT.VENT);
    const heat = since.slice(vent + 1).filter(x => HEATS.includes(x.act)).length;
    const hits = more.hit ? HITS.filter(([t]) => t <= k) : [];
    const last = hits[hits.length - 1];
    return {
      heat: Math.min(3, heat),
      line: laser ? start + way * 2 * Math.PI * beam : p.yaw,
      arc: laser
        ? way * 2 * Math.PI * (1 - beam)
        : b.act === ACT.SPRAY
          ? ((b.turn ?? 0) * (b.ticks - n)) / TICK_HZ
          : 0,
      ...{ twin: laser && !!b.back, rings: [] },
      ...(last ? { hit: { n: hits.length, by: 2, plate: last[1], yaw: p.yaw + last[2] } } : {}),
    };
  };
  return {
    ...{ secs: long / TICK_HZ, at: [0, 0, 40], yaw: 0, speed: 0, keys: () => 0 },
    host: (k, p) => {
      const [b] = at(beats, k);
      const laser = b.act === ACT.BEAM || b.act === ACT.BEAM_WIND;
      p.yaw = Math.fround(p.yaw + (laser ? 0 : (b.turn ?? 0)) / TICK_HZ);
      const far = (b.pace ?? 0) / TICK_HZ;
      [p.x, p.z] = [p.x - Math.sin(p.yaw) * far, p.z - Math.cos(p.yaw) * far].map(Math.fround);
      [p.vx, p.vy, p.vz] = [0, 0, 0];
      p.y = 0;
      p.ground = true;
    },
    dread: {
      ...more,
      beats,
      word: (k, p) => {
        const [b, n] = at(beats, k);
        return {
          phase: b.phase ?? phase,
          act: b.act,
          t: b.untold || b.act === ACT.FIGHT ? 0 : 4 * Math.ceil((b.ticks - n) / 4),
          dread: state(k, p, b, n),
        };
      },
    },
  };
};

/** Killed by the katana as it lies stunned, `before` then `stunned` ticks after. */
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
const FIGHT = (ticks: number) => beat(ACT.FIGHT, ticks);

export const DREAD_MOVES: Record<string, Move> = {
  dreadidle: playing(FORTRESS, [FIGHT(960)]),
  dreadidlecore: playing(CORE, [FIGHT(960)]),
  dreadorder: {
    ...playing(FORTRESS, [
      beat(ACT.ORDER, ORDER),
      beat(ACT.WATCH, 240, { untold: true }),
      beat(ACT.WAKE, WAKE),
      FIGHT(60),
    ]),
    fray,
  },
  dreadwatch: { ...playing(FORTRESS, [beat(ACT.WATCH, 2400, { untold: true })]), fray },
  // Off, on, turning, stopping, and round on the spot.
  ...Object.fromEntries(
    (
      [
        ['dreadwalk', FORTRESS, WALK],
        ['dreadwalkcore', CORE, WALK_CORE],
      ] as const
    ).map(([name, phase, pace]) => [
      name,
      playing(phase, [
        FIGHT(40),
        beat(ACT.FIGHT, 220, { pace }),
        beat(ACT.FIGHT, 90, { pace, turn: 0.8 }),
        FIGHT(80),
        beat(ACT.FIGHT, 110, { turn: 1.2 }),
        FIGHT(70),
      ]),
    ]),
  ),
  dreadhit: playing(FORTRESS, [FIGHT(450)], { hit: true }),
  dreadhitcore: playing(CORE, [FIGHT(450)], { hit: true }),
  dreadlook: playing(FORTRESS, again([beat(ACT.REST, 320)], 40, 130, 60)),
  dreadwake: playing(FORTRESS, [...again([beat(ACT.WAKE, WAKE)], 0, 97, 70)].slice(1)),
  dreadgun: playing(
    FORTRESS,
    again([beat(ACT.SPIN, GUN.wind), beat(ACT.SPRAY, GUN.ticks, { turn: 0.35 })], 40, 151, 110),
  ),
  dreadmissiles: playing(FORTRESS, again([beat(ACT.MISSILES, MISSILES.ticks)], 40, 113, 90)),
  dreadstomp: playing(
    FORTRESS,
    again([beat(ACT.STOMP_WIND, STOMP.wind), beat(ACT.STOMP, STOMP.ticks)], 30, 97, 80),
  ),
  dreadvent: playing(FORTRESS, again([beat(ACT.VENT, VENT)], 30, 127, 90)),
  dreadventcore: playing(CORE, again([beat(ACT.VENT, VENT_CORE)], 30, 127, 90)),
  dreadram: playing(CORE, [
    FIGHT(40),
    beat(ACT.RAM_WIND, RAM.wind),
    beat(ACT.RAM, 70, { pace: RAM.pace }),
    FIGHT(120),
  ]),
  // Into a wall.
  dreadwall: playing(CORE, [
    FIGHT(20),
    beat(ACT.RAM_WIND, RAM.wind),
    beat(ACT.RAM, 60, { pace: RAM.pace }),
    beat(ACT.KNEEL, KNEEL),
    FIGHT(80),
  ]),
  dreadslam: playing(CORE, [
    FIGHT(40),
    beat(ACT.SLAM_WIND, SLAM.wind),
    beat(ACT.SLAM, SLAM.ticks),
    FIGHT(90),
    beat(ACT.SLAM_WIND, SLAM.wind),
    beat(ACT.SLAM, SLAM.ticks + SLAM.gap),
    FIGHT(90),
  ]),
  dreadbeam: playing(CORE, [
    FIGHT(40),
    beat(ACT.BEAM_WIND, BEAM.wind),
    beat(ACT.BEAM, BEAM.ticks),
    beat(ACT.VENT, VENT_CORE),
    FIGHT(60),
  ]),
  dreadbeams: playing(CORE, [
    FIGHT(40),
    beat(ACT.BEAM_WIND, BEAM.wind, { back: true, turn: -1 }),
    beat(ACT.BEAM, BEAM.slow, { back: true, turn: -1 }),
    beat(ACT.VENT, VENT_CORE),
    FIGHT(60),
  ]),
  dreadkneel: playing(FORTRESS, again([beat(ACT.KNEEL, KNEEL)], 24, 82, 70)),
  dreadbroken: playing(FORTRESS, [
    FIGHT(24),
    beat(ACT.BROKEN, BROKEN),
    FIGHT(97),
    beat(ACT.BROKEN, 170),
    FIGHT(60),
  ]),
  dreadrise: playing(FORTRESS, [
    FIGHT(20),
    beat(ACT.BROKEN, 90, { untold: true }),
    beat(ACT.RISE, RISE, { phase: CORE }),
    beat(ACT.FIGHT, 150, { phase: CORE }),
  ]),
  // Executed before CORE, then up in it; and in CORE, dead.
  dreadexec: killed(
    FORTRESS,
    [FIGHT(40)],
    [beat(ACT.RISE, RISE, { phase: CORE }), beat(ACT.FIGHT, 90, { phase: CORE })],
  ),
  // By a xeno's teeth.
  dreadbite: killed(
    FORTRESS,
    [FIGHT(40)],
    [beat(ACT.RISE, RISE, { phase: CORE }), beat(ACT.FIGHT, 90, { phase: CORE })],
    false,
    true,
  ),
  dreaddeath: killed(CORE, [FIGHT(40)], [beat(ACT.BROKEN, 200, { untold: true })], true),
};
