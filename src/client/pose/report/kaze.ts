// Kazehime's acts as the report and the shots play them (docs/KAZEHIME.md): one after another, each its ticks, what
// a snapshot says of it in each, and where she floats meanwhile, by the rules' own hand (room/boss/kaze/flight.ts).
import { ACT, PHASE } from '../../../shared/boss/data';
import { ORDER } from '../../../shared/boss/wave';
import { BROKEN, FALL_ACCEL, RISE } from '../../../shared/boss/acts';
import {
  CRESCENTS,
  DIVE,
  FALLEN,
  FEATHERS,
  FLY,
  FLY_ACCEL,
  GALE,
  GUST,
  HANDS,
  HEIGHT,
  KNEEL_KAZE,
  ROAM,
  ROAM_R,
  SPENT,
  SUMMON,
  WHEEL,
} from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC, GLORY_TICKS } from '../../../shared/constants/health';
import type { Vec3 } from '../../../shared/nav';
import { STILL } from '../../../shared/physics';
import { drift, mix, smooth } from '../../../shared/room/boss/hover';
import { diveTicks, divesAt } from '../../../shared/room/boss/kaze/flight';
import type { BossState, Gale, KazeState, Lane, PlayerState } from '../../../shared/types';
import { at, beat } from './beats';
import type { Beat } from './beats';
import { fray } from './jarl';
import type { Move } from './moves';

/** What a move of hers has beside Move: the snapshot's word at the tick `k`, her at `p`; the tick she is put down for good. */
export interface KazePlay {
  word: (k: number, p: PlayerState) => Pick<BossState, 'phase' | 'act' | 't' | 'hp' | 'kaze'>;
  dies?: number;
}

/** An act of hers: `kinds` the blades it throws, `gap` ticks apart; `gust` where it blows, radians to her left; `fly` where she goes meanwhile, [ahead, aside]. */
interface Act extends Beat {
  kinds?: readonly number[];
  gap?: number;
  gust?: number;
  fly?: readonly [number, number];
}
const act = (a: number, ticks: number, more: Partial<Act> = {}): Act => ({
  ...beat(a, ticks),
  ...more,
});
const FIGHT = (ticks: number, more?: Partial<Act>) => act(ACT.FIGHT, ticks, more);

/** How long each kind of blade is on the wire: told, then run. */
const LASTS: Record<number, number> = {
  [GALE.FLAT]: CRESCENTS.wind + (CRESCENTS.range / CRESCENTS.v) * TICK_HZ * 0.4,
  [GALE.EDGE]: CRESCENTS.wind + (CRESCENTS.range / CRESCENTS.v) * TICK_HZ * 0.4,
  [GALE.FAN]: FEATHERS.wind + (FEATHERS.range / FEATHERS.v) * TICK_HZ * 0.5,
  [GALE.WHEEL]: WHEEL.wind + (WHEEL.range / WHEEL.v) * TICK_HZ,
};
const LANE = 14;
/** Acts that put her on the floor. */
const DOWN: ReadonlySet<number> = new Set([ACT.FALLEN, ACT.KNEEL, ACT.BROKEN]);

interface How {
  phase?: number;
  /** Her shrines stand from the start; else she is past them, low. */
  sealed?: boolean;
  /** Hit at these ticks. */
  hits?: readonly number[];
  dies?: number;
}
const playing = (beats: Act[], { phase = PHASE.SUMMONING, sealed, hits = [], dies }: How): Move => {
  const long = beats.reduce((n, b) => n + b.ticks, 0);
  // Her fight in the closure: played tick after tick from 0 (moves.ts host).
  let q = { ...STILL } as PlayerState;
  let home: Vec3 = [0, 0, 0];
  let yaw = 0;
  let from: Vec3 = home;
  let lane: Lane | undefined;
  let gales: Gale[] = [];
  let gust = 0;
  let up = !!sealed;
  let was: Act | undefined;

  const host = (k: number, p: PlayerState) => {
    const [b, n] = at(beats, k) as [Act, number];
    const eye = (b.phase ?? phase) === PHASE.EYE;
    if (k === 0) {
      [home, yaw, gales, lane, up, was] = [
        [p.x, p.y, p.z],
        p.yaw,
        [],
        undefined,
        !!sealed,
        undefined,
      ];
      q = { ...p, vx: 0, vy: 0, vz: 0, yaw, ground: false };
      q.y = home[1] + (up ? HEIGHT.altar : eye ? HEIGHT.eye : HEIGHT.low);
      if (DOWN.has(b.act) && b.untold) {
        [q.y, q.ground] = [home[1], true];
      }
    }
    if (n === 0 && b !== was) {
      if (b.act === ACT.FALLEN) {
        up = false;
      } else if (was?.act === ACT.FALLEN && b.act === ACT.FIGHT) {
        // The next shrines are raised.
        up = !!sealed;
      }
      if (b.act === ACT.DIVE_WIND) {
        const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
        from = [q.x, q.y, q.z];
        lane = { x: q.x + s * DIVE.back * 0.6, z: q.z + c * DIVE.back * 0.6, yaw, run: LANE };
      } else if (b.act !== ACT.DIVE) {
        lane = undefined;
      }
      gust = b.gust === undefined ? gust : yaw + b.gust;
      was = b;
    }
    // Her foe goes about: she turns after him.
    const foe = yaw + 0.3 * Math.sin(k / 97) + 0.16 * Math.sin(k / 41 + 1);
    const T = 1 / TICK_HZ;
    if (DOWN.has(b.act)) {
      q.vy -= FALL_ACCEL * T;
      [q.vx, q.vz] = [q.vx * 0.9, q.vz * 0.9];
      [q.x, q.y, q.z] = [q.x + q.vx * T, q.y + q.vy * T, q.z + q.vz * T];
      if (q.y <= home[1]) {
        [q.y, q.vx, q.vy, q.vz, q.ground] = [home[1], 0, 0, 0, true];
      }
    } else if (lane) {
      q.ground = false;
      const go =
        b.act === ACT.DIVE_WIND
          ? mix(from, divesAt(lane, home[1], 0), smooth((n + 1) / b.ticks))
          : divesAt(lane, home[1], Math.min(lane.run, ((n + 1) * DIVE.v) / TICK_HZ));
      [q.vx, q.vy, q.vz] = [(go[0] - q.x) / T, (go[1] - q.y) / T, (go[2] - q.z) / T];
      [q.x, q.y, q.z, q.yaw] = [...go, lane.yaw];
    } else {
      q.ground = false;
      const a = (2 * Math.PI * k) / ROAM;
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
      const [ahead, aside] = b.fly ?? [0, 0];
      const spot: Vec3 =
        b.act === ACT.SPENT
          ? [q.x, home[1] + HEIGHT.low, q.z]
          : eye || up
            ? [
                home[0] - s * ahead + c * aside,
                home[1] + (eye ? HEIGHT.eye : HEIGHT.altar),
                home[2] - c * ahead - s * aside,
              ]
            : [
                home[0] + ROAM_R * (Math.cos(a) - 1),
                home[1] + HEIGHT.low,
                home[2] + ROAM_R * Math.sin(a),
              ];
      if (b.act !== ACT.SUMMON && b.act !== ACT.RISE) {
        drift(q, spot, FLY, FLY_ACCEL);
      } else {
        // Up from the floor in the change (room/boss/kaze/).
        drift(q, spot, b.act === ACT.RISE ? 3 : 0, FLY_ACCEL);
      }
      q.yaw += Math.max(-0.08, Math.min(0.08, foe - q.yaw));
    }
    gales = gales
      .map(g => ({ ...g, t: g.t + 1 }))
      .filter(g => g.t < LASTS[g.kind] && b.act !== ACT.RISE);
    const i = b.kinds && n / (b.gap ?? 1);
    if (b.kinds && i !== undefined && Number.isInteger(i) && i < b.kinds.length) {
      gales.push({ kind: b.kinds[i], t: 0, yaw: q.yaw, x: q.x, y: home[1] + HANDS, z: q.z });
    }
    const { x, y, z, vx, vy, vz, ground } = q;
    Object.assign(p, { x, y, z, vx, vy, vz, yaw: q.yaw, ground });
  };
  const word = (k: number): ReturnType<KazePlay['word']> => {
    const [b, n] = at(beats, k) as [Act, number];
    const is = b.phase ?? phase;
    const left = b.ticks - n;
    const blows = b.act === ACT.GUST;
    const kaze: KazeState = {
      ...{ round: up ? 1 : 3, gales, drafts: [], lane },
      shrines: up ? [1, 2, 3].map(j => ({ id: 60 + j, priest: 50 + j, hp: 24 })) : [],
      gust: blows ? { yaw: gust, t: left } : undefined,
      eye: is === PHASE.EYE ? { x: home[0], z: home[2], r: 9 } : undefined,
    };
    const t = b.untold || b.act === ACT.FIGHT ? 0 : 4 * Math.ceil(left / 4);
    return { phase: is, act: b.act, t, hp: 300 - 6 * hits.filter(h => h <= k).length, kaze };
  };
  return {
    ...{ secs: long / TICK_HZ, at: [0, 0, 40], yaw: 0, speed: 0, keys: () => 0 },
    host,
    kaze: { word, dies },
  };
};

/** Killed by the katana as she sits dazed, `before` then `after`. */
const killed = (phase: number, before: Act[], after: Act[], dies = false, bites = false): Move => {
  const lock = bites ? GLORY_TICKS : EXEC.TICKS;
  const stunned = 100;
  const from = before.reduce((n, b) => n + b.ticks, stunned);
  const broken = act(ACT.BROKEN, stunned + lock, { untold: !before.length });
  return {
    ...playing([...before, broken, ...after], {
      phase,
      dies: dies ? from + lock : undefined,
    }),
    killer: { blade: !bites, from, bites },
  };
};
const { FLAT, EDGE, FAN, WHEEL: RINGS } = GALE;
const crescents = (...kinds: number[]) =>
  act(ACT.CRESCENTS, CRESCENTS.n * CRESCENTS.gap, { kinds, gap: CRESCENTS.gap });
const feathers = () =>
  act(ACT.FEATHERS, FEATHERS.gap + FEATHERS.wind, { kinds: [FAN, FAN], gap: FEATHERS.gap });
const wheel = (two: boolean) =>
  act(ACT.WHEEL, two ? WHEEL.gap + WHEEL.wind : WHEEL.wind, {
    ...{ kinds: two ? [RINGS, RINGS] : [RINGS], gap: WHEEL.gap },
  });
const gust = (way: number) => act(ACT.GUST, GUST.wind + GUST.ticks, { gust: way });
const dive = () => [
  act(ACT.DIVE_WIND, DIVE.wind),
  act(ACT.DIVE, diveTicks({ x: 0, z: 0, yaw: 0, run: LANE })),
];
const { EYE } = PHASE;

export const KAZE_MOVES: Record<string, Move> = {
  kazeidle: playing([FIGHT(960)], { sealed: true }),
  kazeorder: {
    ...playing(
      [
        act(ACT.ORDER, ORDER),
        act(ACT.WATCH, 240, { untold: true }),
        act(ACT.SUMMON, SUMMON),
        FIGHT(60),
      ],
      {},
    ),
    fray,
  },
  kazewatch: { ...playing([act(ACT.WATCH, 2400, { untold: true })], {}), fray },
  kazelow: playing([FIGHT(960)], {}),
  kazeeye: playing([FIGHT(960)], { phase: EYE }),
  kazefly: playing(
    [
      FIGHT(50),
      FIGHT(120, { fly: [6, 0] }),
      FIGHT(130, { fly: [1, 7] }),
      FIGHT(140, { fly: [0, -2] }),
    ],
    { phase: EYE },
  ),
  kazehit: playing([FIGHT(640)], { hits: [40, 101, 112, 230, 317, 326, 455, 530] }),
  kazehiteye: playing([FIGHT(420)], { phase: EYE, hits: [40, 101, 112, 230, 317, 326] }),
  kazesummon: playing([act(ACT.SUMMON, SUMMON), FIGHT(330)], { sealed: true }),
  kazecrescents: playing(
    [FIGHT(30), crescents(FLAT, EDGE, FLAT), FIGHT(144), crescents(EDGE, FLAT, EDGE), FIGHT(120)],
    { sealed: true },
  ),
  // One kind alone, two volleys with the rules' pause between.
  kazeflat: playing(
    [FIGHT(30), crescents(FLAT, FLAT, FLAT), FIGHT(144), crescents(FLAT, FLAT, FLAT), FIGHT(120)],
    { sealed: true },
  ),
  kazeedge: playing(
    [FIGHT(30), crescents(EDGE, EDGE, EDGE), FIGHT(144), crescents(EDGE, EDGE, EDGE), FIGHT(120)],
    { sealed: true },
  ),
  kazecrescentslow: playing(
    [FIGHT(30), crescents(EDGE, FLAT, EDGE), FIGHT(144), crescents(FLAT, EDGE, FLAT), FIGHT(120)],
    {},
  ),
  // One way, the other, then at them.
  kazegust: playing(
    [FIGHT(30), gust(1.2), FIGHT(144), gust(-1.3), FIGHT(130), gust(0.1), FIGHT(90)],
    {
      sealed: true,
    },
  ),
  kazefallen: playing([FIGHT(30), act(ACT.FALLEN, FALLEN), FIGHT(270)], { sealed: true }),
  kazefeathers: playing([FIGHT(30), feathers(), FIGHT(120), feathers(), FIGHT(110)], {
    phase: EYE,
  }),
  kazewheel: playing([FIGHT(30), wheel(false), FIGHT(150), wheel(true), FIGHT(140)], {
    phase: EYE,
  }),
  // Met nobody: spent.
  kazedive: playing([FIGHT(30), ...dive(), act(ACT.SPENT, SPENT), FIGHT(150)], { phase: EYE }),
  kazekneel: playing(
    [FIGHT(30), act(ACT.KNEEL, KNEEL_KAZE), FIGHT(170), act(ACT.KNEEL, KNEEL_KAZE), FIGHT(90)],
    {},
  ),
  kazebroken: playing([FIGHT(24), act(ACT.BROKEN, BROKEN), FIGHT(120)], { phase: EYE }),
  kazerise: playing(
    [
      act(ACT.BROKEN, 90, { untold: true }),
      act(ACT.RISE, RISE, { phase: EYE }),
      FIGHT(240, { phase: EYE }),
    ],
    {},
  ),
  // Executed before the EYE, then up in it; and in the EYE, dead.
  kazeexec: killed(
    PHASE.SUMMONING,
    [FIGHT(30)],
    [act(ACT.RISE, RISE, { phase: EYE }), FIGHT(150, { phase: EYE })],
  ),
  // By a xeno's teeth.
  kazebite: killed(
    PHASE.SUMMONING,
    [FIGHT(30)],
    [act(ACT.RISE, RISE, { phase: EYE }), FIGHT(150, { phase: EYE })],
    false,
    true,
  ),
  kazedeath: killed(EYE, [FIGHT(30)], [act(ACT.BROKEN, 260, { untold: true })], true),
};
