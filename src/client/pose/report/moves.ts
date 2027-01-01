// The moves pose-report plays: where each starts in the yard (yard.ts), how fast, and the keys
// held each tick. The physics then does the move as in a match; the report reads its frames.
import { LEADER_MOVES } from './leader';
import { RUN_SPEED, TICK_HZ } from '../../../shared/constants/core';
import { SPRINT_SPEED } from '../../../shared/constants/movement';
import { HEAT_MAX } from '../../../shared/constants/guns';
import {
  CROSSBOW_COOL,
  CROSSBOW_MAG,
  CROSSBOW_MAX,
  CROSSBOW_RELOAD,
} from '../../../shared/crossbow/constants';
import { BLOW, EXEC, GLORY_TICKS, PUNCHES } from '../../../shared/constants/health';
import { step as arm } from '../../../shared/gun';
import { KITS, ROLE } from '../../../shared/kit';
import { move, stumble } from '../../../shared/physics';
import { enter } from '../../../shared/physics/state';
import { KEY, MODE } from '../../../shared/types';
import type { Choice, Burst, Draft, PlayerState } from '../../../shared/types';
import { GUN_UP } from '../../../shared/assault/data';
import type { BargeLane, Seat } from '../../../shared/assault/types';
import { CHARGE_PACE, FLOAT, WARN } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { BURST as THROW, burst, lifeOf } from '../../../shared/boss/orbs';
import { volley } from '../../dictator/state';
import { clamp, ease } from '../../gait/maths';
import { DRAFT } from '../../../shared/boss/kaze/data';
import { yard } from './yard';
import { DOWNED } from './downed';
import type { Downed } from './downed';
import { JARL_MOVES } from './jarl';
import type { JarlPlay } from './jarl';
import { DREAD_MOVES } from './dread';
import type { DreadPlay } from './dread';
import { KAZE_MOVES } from './kaze';
import type { KazePlay } from './kaze';
import { HANG_MOVES } from './hang';
import { CAST_MOVES, ROOF_MOVES } from './cast';
import { GUARD_FALLS, GUARD_MOVES } from './guard';
import { GLADIUS_MOVES } from './gladius';
import type { Runner } from '../../soldier/types';
import type { Fend } from '../../katana/ward/state';
import { GUARD_FULL, OPEN_KNOCK, OPEN_TICKS } from '../../../shared/constants/blade';

const { FORWARD, BACK, RIGHT, JUMP, SPRINT, CROUCH } = KEY;

/** The ninja's crossbow in hand (shared/crossbow/constants.ts). */
const BOLTS = { rocketed: true, flak: CROSSBOW_MAX, wield: false };

/** Yaws: 0 faces -z (north), EAST faces +x. */
const NORTH = 0;
const EAST = (3 * Math.PI) / 2;

export interface Move {
  /** Others about him at a tick (jarl.ts fray()): what a boss who looks on follows. */
  fray?: (k: number) => PlayerState[];
  /** Seconds it is watched for at most (the frames asked for may cut it). */
  secs: number;
  /** Where it starts: x, y, z, the yaw, and the speed it already runs at along it. */
  at: [number, number, number];
  yaw: number;
  speed: number;
  /** The keys held at the physics tick `k` (from 0). */
  keys: (k: number) => number;
  /** What the host does to him after the physics tick `k`, beside his keys (a bump). */
  host?: (k: number, p: PlayerState) => void;
  /**
   * A landing barge's lane that carries him from the first tick, on its first slot (shared/assault
   * carry()), in place of the physics: the yard is given that lane (run.ts).
   */
  lane?: BargeLane;
  /**
   * The landing's laser gun he mans, in place of the physics (shared/assault/gun.ts man()): its
   * seat, and where he aims at `t` seconds, radians off the seat's yaw and of pitch.
   */
  gunner?: { seat: Seat; aim: (t: number) => [yaw: number, pitch: number] };
  /** The Dictator's fight's phase he plays it in (shared/boss/data.ts PHASE): the throne's seats him. */
  boss?: number;
  /** His act (ACT) and the ticks left in it at the physics tick `k`, as his snapshots tell them: his plain fight when absent. */
  acts?: (k: number) => [act: number, left: number];
  /** The bursts of his shell at the tick `k`, as the snapshots tell them. */
  bursts?: (k: number) => Burst[];
  /** He is executed (execution.ts): by the katana, or by the fists, or bitten by a xeno, and the tick the lock starts at. */
  killer?: { blade: boolean; from: number; bites?: boolean };
  /** The cuts his katana's guard meets: [tick, how]. */
  fends?: [number, Fend][];
  /** The marine's sabre and shield of light in his hands (gladius/motion/): the cuts his shield meets, [tick, how]. */
  sabre?: [number, Fend][];
  /** He comes without them in hand, and draws. */
  draws?: boolean;
  /** The ticks his own cut is blocked at (katana/stop.ts). */
  blocks?: number[];
  /** One of the two of a fists' glory kill (glory.ts), on a marine or by one. */
  glory?: 'killer' | 'foe';
  /** And which of its moves (glory/moves.ts): `kick` unless told. */
  act?: string;
  /** Done with a Hunter's blades or with the katana, whoever of the two is watched. */
  blades?: boolean;
  katana?: boolean;
  /** The foe is this boss, broken, who lives through it (downed.ts). */
  on?: Downed;
  /** What a scene lays over his pose at the tick `k` (Runner.pin; caves/cast/). */
  pin?: (k: number) => Runner['pin'];
  /** Another beside him that has hold of him, by the tick: a crawler on his head (cast.ts). */
  mate?: { id: number; look: Choice; at(tick: number, p: PlayerState): PlayerState[] };
  /** One act seen once, which goes and comes back once or twice: `periodic` is only from the third time round (machine.ts JUDGED). */
  once?: boolean;
  /**
   * Its joints are judged from this second on: what it comes from is another move's. The brood's crawl up a wall
   * (fours.ts, not to be moved, 2026-12-28) is past a wrist's and an ankle's range on its own; pose-report still plays it.
   */
  from?: number;
  /** Kazehime's updrafts at the tick `k` (gait/borne.ts). */
  drafts?: (k: number) => Draft[];
  /** The Jarl's fight (jarl.ts): what a snapshot says of him at each tick. */
  jarl?: JarlPlay;
  /** The Dreadnought's fight (dread.ts). */
  dread?: DreadPlay;
  /** Kazehime's fight (kaze.ts). */
  kaze?: KazePlay;
}

/** Acts one after another: each [ACT, the ticks it lasts, whether its end is told], then his plain fight. */
const acting =
  (...acts: [number, number, boolean?][]) =>
  (k: number): [number, number] => {
    let at = 0;
    for (const [act, ticks, untold] of acts) {
      if (k < at + ticks) {
        // In steps of 4 ticks, up, as the wire has it (shared/protocol/boss.ts).
        return [act, act === ACT.FIGHT || untold ? 0 : 4 * Math.ceil((at + ticks - k) / 4)];
      }
      at += ticks;
    }
    return [ACT.FIGHT, 0];
  };

/**
 * The storm's flight in place of the host's (room/boss/flight.ts): his height by `keys` of [tick,
 * metres], eased between two, the floor at 0; and a volley told WARN before each of `falls` (ticks).
 */
const flown =
  (keys: [number, number][], falls: number[] = []) =>
  (k: number, p: PlayerState): void => {
    const i = Math.max(
      1,
      keys.findIndex(([at]) => at > k),
    );
    const [[a, from], [b, to]] =
      k >= keys[keys.length - 1][0] ? keys.slice(-2) : keys.slice(i - 1, i + 1);
    // Down at a fall's own speed, else eased.
    const u = Math.min(1, (k - a) / (b - a));
    const y = from + (to - from) * (b - a < FALL_MAX && to === 0 ? u * u : ease(u));
    [p.vx, p.vy, p.vz] = [0, 0, 0];
    [p.y, p.ground] = [Math.fround(y), y < 0.001];
    enter(p, p.ground ? MODE.GROUND : MODE.AIR);
    volley(falls.includes(k + WARN), falls.includes(k));
  };
/** A way down shorter than that many ticks is a fall. */
const FALL_MAX = 40;

/** His charge in place of the host's: along `p`'s look at CHARGE_PACE from tick `a` to `b`, run up to over a few ticks. */
const charged = (...runs: [number, number][]) => {
  let at: number | undefined;
  return (k: number, p: PlayerState): void => {
    at = k && at !== undefined ? at : p.x;
    const on = runs.some(([a, b]) => k >= a && k < b);
    const since = Math.min(...runs.filter(([a]) => k >= a).map(([a]) => k - a), 8);
    const v = on ? CHARGE_PACE * Math.min(1, (since + 1) / 8) : 0;
    at += v / TICK_HZ;
    [p.x, p.vx, p.vz] = [Math.fround(at), v, 0];
  };
};

/** Bursts of his shell told at their ticks: [tick, kind (THROW), yaw, seed]. */
const thrown =
  (...list: [at: number, kind: number, yaw: number, seed: number][]) =>
  (k: number): Burst[] =>
    list
      .filter(([at, kind]) => k >= at && k - at < lifeOf(kind))
      .map(([at, kind, yaw, seed]) => ({ ...burst(kind, yaw, 0, seed), t: k - at }));

/** An execution's ticks: he is broken, the lock starts, and he rises from it (docs/BOSS.md). */
const [BROKEN_FOR, RISE_FOR] = [100, 120];
const executed = (blade: boolean): Move => ({
  ...{ secs: 6, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
  acts: acting([ACT.BROKEN, BROKEN_FOR + EXEC.TICKS, true], [ACT.RISE, RISE_FOR]),
  killer: { blade, from: BROKEN_FOR },
});
/** The same by a xeno's teeth. */
const bitten = (): Move => ({
  ...executed(false),
  acts: acting([ACT.BROKEN, BROKEN_FOR + GLORY_TICKS, true], [ACT.RISE, RISE_FOR]),
  killer: { blade: false, from: BROKEN_FOR, bites: true },
  once: true,
});

/** One of Kazehime's updrafts on him, as the host blows it (shared/boss/kaze/wind.ts). */
const lofted = (k: number, p: PlayerState): void => {
  if (k < 24 || (k > 474 && p.ground)) {
    return;
  }
  if (k <= 474) {
    [p.mode, p.ground] = [MODE.AIR, false];
    // He keeps himself in it.
    [p.vx, p.vz] = [p.vx * 0.85, p.vz * 0.85];
    p.vy = Math.min(DRAFT.lift, (DRAFT.top - p.y) * 6);
  } else {
    p.vy = Math.max(p.vy, -DRAFT.fall);
  }
};

/**
 * The host's bump (room/harm.ts bump()) at tick `at`: the stumble thrown along (dx, dz), his hands
 * stopped. The charger is left out: only the one bumped is watched.
 */
const bumped =
  (at: number, dx: number, dz: number) =>
  (k: number, p: PlayerState): void => {
    if (k == at) {
      stumble(p, dx, dz);
      p.zap = false;
      p.bump = true;
    }
  };

const hold = (keys: number) => (): number => keys;

/** On his feet in the open, hands off the keys. */
const STANDS = { at: [0, 0, 40] as [number, number, number], yaw: NORTH, speed: 0, keys: hold(0) };

/** Seconds the gunner's burst starts and ends at. */
export const BURST = [1, 5];
/**
 * A gunner's aim: held low ahead, then swept to one end of the arc, over to the other and fully down, and back
 * up, by a hand that never goes twice at one speed. Keys of [seconds, yaw, pitch], degrees, eased between.
 */
const SWEEP = [
  [0, 0, -12],
  [1.3, 1, -13],
  [1.7, 9, -22],
  [2, 7, -11],
  [2.6, 41, -29],
  [2.9, 37, -12],
  [3.5, -12, -30],
  [3.8, -8, -17],
  [4.2, 14, -9],
  [5.1, -43, -43],
  [5.5, -36, -45],
  [5.8, -40, -36],
  [6.5, -4, 4],
  [6.8, -9, 1],
  [7.5, 6, 16],
];
export const sweep = (t: number): [yaw: number, pitch: number] => {
  const i = Math.max(1, SWEEP.findIndex(k => k[0] > t) + 1 || SWEEP.length) - 1;
  const [a, b] = [SWEEP[Math.max(0, i - 1)], SWEEP[i]];
  const k = ease(clamp((t - a[0]) / (b[0] - a[0] || 1)));
  return [1, 2].map(j => ((a[j] + (b[j] - a[j]) * k) * Math.PI) / 180) as [number, number];
};

/** Ticks between his shots, irregular as a man's trigger finger (from tick 1, round again). */
const TRIGGER = [14, 19, 11, 17, 23, 13, 16];
/** Whether the host has him fire at physics tick `k` (TRIGGER's gaps). */
const fires = (k: number): boolean => {
  let at = 1;
  for (let i = 0; at <= k; i++) {
    if (at == k) {
      return true;
    }
    at += TRIGGER[i % TRIGGER.length];
  }
  return false;
};
/** The host's shot: one more fired, as the gun's step counts them (r.since starts again). */
const shooting = (k: number, p: PlayerState): void => {
  if (fires(k)) {
    p.shots++;
  }
};

/**
 * The xeno's whole step by the real rules (shared/gun.ts, which moves it too) in place of the physics
 * alone: `keys` held, and FIRE through each of `spans` (ticks). Played on a copy of its own from the
 * first tick, which the player drawn follows.
 */
const pressing = (keys: number, ...spans: [number, number][]) => {
  let own: PlayerState | undefined;
  return (k: number, p: PlayerState): void => {
    if (!k || !own) {
      own = { ...p };
      return;
    }
    const fire = spans.some(([a, b]) => k >= a && k < b) ? KEY.FIRE : 0;
    arm(own, { seq: 0, keys: keys | fire, yaw: p.yaw, pitch: 0 }, yard, 0, true, [], XENO_KIT);
    Object.assign(p, own);
  };
};
const XENO_KIT = KITS[ROLE.XENO];

/**
 * The katana's cuts by the real rules (shared/gun.ts) in place of the physics alone, on the spot, at
 * the pace of `role`'s hands (Kit.haste): FIRE with `keys` (which pick the first cut) through each of
 * `presses` [from, to, keys] (ticks). A press through a cut chains the next (shared/blade.ts chained()).
 */
const cutting = (role: number, ...presses: [number, number, number][]) => {
  let own: PlayerState | undefined;
  return (k: number, p: PlayerState): void => {
    if (!k || !own) {
      own = { ...p };
      return;
    }
    const press = presses.find(([a, b]) => k >= a && k < b);
    const keys = press ? KEY.FIRE | press[2] : 0;
    arm(own, { seq: 0, keys, yaw: p.yaw, pitch: 0 }, yard, 0, true, [], KITS[role]);
    Object.assign(p, own);
  };
};

/** The katana's guard held through each of `spans` (ticks) by the real rules, and FIRE through each of `cuts`; it walks with `keys`. */
const warding = (keys: number, spans: [number, number][], cuts: [number, number][] = []) => {
  let own: PlayerState | undefined;
  return (k: number, p: PlayerState): void => {
    if (!k || !own) {
      // Asked for from the start, it is up already.
      p.guard = spans[0][0] <= 0 ? GUARD_FULL : 0;
      own = { ...p };
      return;
    }
    const on = (s: [number, number][], key: number) =>
      s.some(([a, b]) => k >= a && k < b) ? key : 0;
    const held = keys | on(spans, KEY.GUARD) | on(cuts, KEY.FIRE | KEY.BLADE);
    move(own, { seq: 0, keys: held, yaw: p.yaw, pitch: 0 }, yard, 0, []);
    arm(own, { seq: 0, keys: held, yaw: p.yaw, pitch: 0 }, yard, 0, true, []);
    Object.assign(p, own);
  };
};
/** His cut parried at tick `at`, as the host opens him (room/melee.ts fend()). */
const parried = (press: [number, number, number], at: number) => {
  const cut = cutting(ROLE.MARINE, press);
  return (k: number, p: PlayerState): void => {
    if (k < at) {
      cut(k, p);
    } else if (k === at) {
      [p.swing, p.charge, p.chain] = [0, 0, false];
      stumble(p, Math.sin(p.yaw), Math.cos(p.yaw), OPEN_TICKS, OPEN_KNOCK);
      p.zap = true;
    }
  };
};

/** Every move, by the name the command line takes. */
export const MOVES: Record<string, Move> = {
  // The fists' glory kill (glory/): the one who kills, the one who dies.
  glorykill: { ...STANDS, secs: 2.75, glory: 'killer', once: true },
  gloryfoe: { ...STANDS, secs: 2.75, glory: 'foe', once: true },
  twistkill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'twist', once: true },
  twistfoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'twist', once: true },
  templekill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'temple', blades: true, once: true },
  templefoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'temple', blades: true, once: true },
  skewerkill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'skewer', katana: true, once: true },
  skewerfoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'skewer', katana: true, once: true },
  // And his head cut off in the hand that holds it, by the katana or the Hunter's blades (glory/trophy/).
  trophykill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'trophy', katana: true, once: true },
  trophyfoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'trophy', katana: true, once: true },
  trophybladeskill: {
    ...{ ...STANDS, secs: 2.75, glory: 'killer', act: 'trophy' },
    ...{ blades: true, once: true },
  },
  // A boss's execution by its killer's arm (glory/boss/): smitejarl, felljarl, rakejarl...
  ...Object.fromEntries(
    DOWNED.flatMap(on =>
      (
        [
          ['smite', {}],
          ['fell', { katana: true }],
          ['rake', { blades: true }],
        ] as const
      ).map(([act, arm]): [string, Move] => [
        `${act}${on}`,
        { ...STANDS, secs: 2.9, glory: 'killer', act, on, ...arm, once: true },
      ]),
    ),
  ),
  stompkill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'stomp', once: true },
  stompfoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'stomp', once: true },
  crushkill: { ...STANDS, secs: 2.75, glory: 'killer', act: 'crush', once: true },
  crushfoe: { ...STANDS, secs: 2.75, glory: 'foe', act: 'crush', once: true },
  // At a bunker's laser gun: braced, a burst swept over the arc, then let go (gait/gun.ts).
  gunner: {
    secs: 7.5,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: k => (k / TICK_HZ >= BURST[0] && k / TICK_HZ < BURST[1] ? KEY.FIRE : 0),
    gunner: { seat: [0, GUN_UP, 39.3, NORTH], aim: sweep },
  },
  // The Dictator on his throne (dictator/laugh.ts): one loop of his laugh.
  throne: { secs: 9.2, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), boss: 1 },
  // The Dictator beaten down (dictator/acts/, docs/BOSS.md): on one knee and up again; broken on
  // both, stunned; up in fury from there; executed and thrown down, then up in fury.
  bosskneel: {
    // Three times over, at uneven intervals: once alone, any going down and up again is one slow
    // swing, which motion-report takes for a sine whatever the joints do. The first is 0.4 to 2.9 s.
    ...{ secs: 9.6, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    acts: acting(
      [ACT.FIGHT, 24],
      [ACT.KNEEL, 150],
      [ACT.FIGHT, 42],
      [ACT.KNEEL, 150],
      [ACT.FIGHT, 25],
      [ACT.KNEEL, 150],
    ),
  },
  bossbroken: {
    ...{ secs: 12.8, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    acts: acting(
      [ACT.FIGHT, 24],
      [ACT.BROKEN, 420],
      [ACT.RISE, 120],
      [ACT.FIGHT, 30],
      [ACT.BROKEN, 180],
    ),
  },
  bossrise: {
    // Twice, for the same reason.
    ...{ secs: 7.6, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    acts: acting(
      [ACT.BROKEN, 84, true],
      [ACT.RISE, 120],
      [ACT.FIGHT, 36],
      [ACT.BROKEN, 72, true],
      [ACT.RISE, 120],
    ),
  },
  // In the storm: up off the floor, hanging, calling the lightning, spent, and round again; and
  // beaten out of the air, onto his knee from 5 m, then from low over the floor, then broken.
  bossstorm: {
    ...{ secs: 12.2, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), boss: PHASE.STORM },
    acts: acting(
      [ACT.HOVER, 120],
      [ACT.CAST, 192],
      [ACT.SINK, 240],
      [ACT.HOVER, 120],
      [ACT.CAST, 80],
    ),
    host: flown(
      [
        [0, 0],
        [95, 2],
        [312, 2],
        [400, 0.6],
        [552, 0.6],
        [640, 2],
        [760, 2],
      ],
      [178, 212, 247, 310, 738],
    ),
  },
  bossdrop: {
    ...{ secs: 11, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), boss: PHASE.STORM },
    acts: acting(
      [ACT.HOVER, 40],
      [ACT.KNEEL, 150],
      [ACT.HOVER, 110],
      [ACT.SINK, 60],
      [ACT.KNEEL, 150],
      [ACT.HOVER, 60],
      [ACT.BROKEN, 90],
    ),
    host: flown([
      [0, 2.2],
      [40, 2.2],
      [68, 0],
      [190, 0],
      [270, 2.2],
      [350, 0.6],
      [360, 0.6],
      [375, 0],
      [510, 0],
      [570, 2],
      [597, 0],
      [660, 0],
    ]),
  },
  // His last phase (docs/BOSS.md "SHELL"): into his shell from his knees, every throw, the light
  // gathered with a shove in it, a second attack, then blown out of it, broken.
  bossshell: {
    ...{ secs: 26, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), boss: PHASE.SHELL },
    acts: acting(
      [ACT.BROKEN, 60, true],
      [ACT.RISE, 120],
      [ACT.ORBS, 640],
      [ACT.GATHER, 300],
      [ACT.ORBS, 200],
      [ACT.BROKEN, 240],
    ),
    host: flown([
      [0, 0],
      [96, 0],
      [150, FLOAT],
      [1320, FLOAT],
      [1332, 0],
      [1560, 0],
    ]),
    bursts: thrown(
      [180, THROW.RING, 0.4, 0],
      [231, THROW.RING, 0.8, 2],
      [282, THROW.RING, 0.4, 4],
      [333, THROW.SPIRAL, 0, 1],
      [583, THROW.FAN, 0.9, 0],
      [613, THROW.FAN, 1.1, 2],
      [643, THROW.FAN, -0.6, 1],
      [673, THROW.FAN, 0.2, 3],
      [723, THROW.WAVE, 0, 0],
      [795, THROW.WAVE, 0, 1],
      [980, THROW.PUSH, 0, 0],
      [1120, THROW.SPIRAL, 0, 0],
      [1150, THROW.PUSH, 0, 0],
    ),
  },
  // Out of the execution that ends the storm: thrown down, lifted off the floor into it.
  bossshellfelled: {
    ...{ ...executed(true), secs: 9, boss: PHASE.SHELL },
    acts: acting(
      [ACT.BROKEN, BROKEN_FOR + EXEC.TICKS, true],
      [ACT.RISE, RISE_FOR],
      [ACT.ORBS, 260],
    ),
    bursts: thrown([BROKEN_FOR + EXEC.TICKS + RISE_FOR, THROW.WAVE, 0, 0]),
    host: flown([
      [0, 0],
      [BROKEN_FOR + EXEC.TICKS + 36, 0],
      [BROKEN_FOR + EXEC.TICKS + 90, FLOAT],
      [400, FLOAT],
    ]),
  },
  // His heavy blow told, struck and paid for, twice; his charge told, run and paid for, twice.
  bossheavy: {
    ...{ secs: 7.4, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    acts: acting(
      [ACT.FIGHT, 30],
      [ACT.WINDUP, 42],
      [ACT.HEAVY, 20],
      [ACT.REST, 120],
      [ACT.FIGHT, 47],
      [ACT.WINDUP, 42],
      [ACT.HEAVY, 20],
      [ACT.REST, 72],
    ),
  },
  bosscharge: {
    ...{ secs: 7.6, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(0) },
    acts: acting(
      [ACT.FIGHT, 30],
      [ACT.AIM, 48],
      [ACT.CHARGE, 52],
      [ACT.REST, 72],
      [ACT.FIGHT, 53],
      [ACT.AIM, 48],
      [ACT.CHARGE, 40],
      [ACT.REST, 72],
    ),
    host: charged([78, 130], [303, 343]),
  },
  bosskatana: executed(true),
  bossfists: executed(false),
  bossbite: bitten(),
  idle: { secs: 4, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
  walk: { secs: 1, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(FORWARD) },
  run: { secs: 2, at: [-20, 0, 40], yaw: EAST, speed: RUN_SPEED, keys: hold(FORWARD) },
  sprint: {
    secs: 2,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: hold(FORWARD | SPRINT),
  },
  back: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(BACK) },
  strafe: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(RIGHT) },
  crouch: { secs: 1.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(CROUCH) },
  crawl: { secs: 1.5, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(CROUCH | FORWARD) },
  slide: {
    secs: 1.5,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: k => (k < 10 ? FORWARD | SPRINT : CROUCH | FORWARD),
  },
  jump: {
    secs: 1.5,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: k => (k == 5 ? FORWARD | JUMP : FORWARD),
  },
  // Sprinting at the hurdle from 4 m: the vault (MODE.VAULT) and on beyond it.
  vault: {
    secs: 1.5,
    at: [6, 0, 0],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: hold(FORWARD | SPRINT),
  },
  // Off the 5 m roof at a run, crouch held: the roll out of the big drop (MODE.ROLL).
  roll: {
    secs: 2.5,
    at: [157, 5, 0],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: hold(FORWARD | CROUCH),
  },
  // One of Kazehime's updrafts, risen under him: carried up 5 m, held there, let down slowly (gait/borne.ts).
  updraft: {
    secs: 10.5,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: lofted,
    drafts: k => (k < 24 || k > 594 ? [] : [{ x: 0, z: 40, t: DRAFT.wind }]),
  },
  // Stood facing north, bumped by an enemy's dash from his left (thrown east, to his right), then
  // from behind (thrown north, ahead of him), 1.5 s in (a weapon drawn in his own view by then):
  // the stagger on his feet (gait/stagger.ts).
  bump: { secs: 2.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), host: bumped(90, 1, 0) },
  bumpback: {
    secs: 2.5,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: bumped(90, 0, -1),
  },
  // Standing, the Tesla gun's bolt out from the first tick, the gun heating to its limit: the
  // brace and the gun fighting the arms (soldier/carry.ts, the user 2026-12-12).
  zap: {
    secs: 3,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: (k, p) => {
      p.zapping = true;
      p.heat = Math.min(k, HEAT_MAX);
    },
  },
  // Standing, then running east, firing his pistol at irregular gaps (TRIGGER): the two-handed
  // hold (soldier/brace.ts, the user 2026-12-21), with --weapon pistol.
  shoot: { secs: 3, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0), host: shooting },
  runshoot: {
    secs: 2.5,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: hold(FORWARD),
    host: shooting,
  },
  // Riding a landing barge in to the beach, its whole run (6 s at 13 m/s, as Landfall's lanes): braced on
  // the deck, his feet still on it, never a stride (gait/deck.ts, the user, 2026-12-21).
  barge: {
    secs: 6,
    at: [-62.5, 0, 40.8],
    yaw: EAST,
    speed: 0,
    keys: hold(0),
    lane: { from: [-60, 0, 40], to: [18, 0, 40] },
  },
  // The same drop with no crouch: the hard landing (MODE.HARD).
  land: { secs: 2.5, at: [157, 5, 0], yaw: EAST, speed: RUN_SPEED, keys: hold(FORWARD) },
  // Sprinting north along the wall, 0.45 m off it, and a jump: the wall-run (MODE.WALLRUN).
  wallrun: {
    secs: 1.5,
    at: [99.55, 0, 80],
    yaw: NORTH,
    speed: SPRINT_SPEED,
    keys: k => (k == 3 ? FORWARD | JUMP : FORWARD),
  },
  // A jump at the 2 m ledge from 1.5 m: the hang, then the climb (MODE.HANG, MODE.CLIMB).
  climb: {
    secs: 2.5,
    at: [48.5, 0, 20],
    yaw: EAST,
    speed: 0,
    keys: k => (k == 0 ? FORWARD | JUMP : FORWARD),
  },
  // Standing, the xeno's two claw swipes from 0.5 s, the left then the right (BLOW.CLAW_L,
  // CLAW_R; xeno/swipe/), back to back as FIRE held makes them, and the settle into its prowl. The
  // physics alone does not swing them (the host's weapon step does): the host starts each here.
  claw: {
    secs: 1.5,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: (k, p) => {
      const at = [30, 30 + PUNCHES[BLOW.CLAW_L].ticks].indexOf(k);
      if (at >= 0) {
        [p.cut, p.swing] = [BLOW.CLAW_L + at, PUNCHES[BLOW.CLAW_L + at].ticks];
      } else if (p.swing) {
        p.swing--;
      }
    },
  },
  // The xeno's charged swipes (the user, 2026-12-22; xeno/swipe/charge/), standing: the left claws
  // past a full charge, let go, then the right; a tap, then half a charge right and left; and the
  // full ones on the run and out of a sprint, which rears it up off its forepaws.
  clawcharge: {
    secs: 4.3,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: pressing(0, [20, 94], [142, 212]),
  },
  clawhalf: {
    secs: 3.2,
    at: [0, 0, 40],
    yaw: NORTH,
    speed: 0,
    keys: hold(0),
    host: pressing(0, [15, 21], [48, 82], [115, 149]),
  },
  clawrun: {
    secs: 3.6,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: RUN_SPEED,
    keys: hold(FORWARD),
    host: pressing(FORWARD, [20, 90], [118, 184]),
  },
  clawsprint: {
    secs: 2.4,
    at: [-20, 0, 40],
    yaw: EAST,
    speed: SPRINT_SPEED,
    keys: hold(FORWARD | SPRINT),
    host: pressing(FORWARD | SPRINT, [20, 90]),
  },
  // The katana (the user, 2026-12-26), standing: the four plain cuts one by one, at uneven
  // intervals; then a chain, left, right, down and left again, at a marine's pace and at the ninja's
  // (twice as fast), the last cut's return to the guard watched. A marine: --weapon katana.
  cuts: {
    ...{ secs: 4, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: cutting(
      ROLE.MARINE,
      [20, 22, FORWARD],
      [61, 63, KEY.LEFT],
      [113, 115, RIGHT],
      [159, 161, 0],
    ),
  },
  // The guard held up (the user, 2026-12-26; katana/ward/): standing, walking slowly in it, two cuts
  // blocked, two parried, a cut from it; and his own cut parried.
  guard: {
    ...{ secs: 9, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: warding(0, [[0, 540]]),
  },
  guardwalk: {
    ...{ secs: 3, at: [-20, 0, 40], yaw: EAST, speed: 0, keys: hold(0) },
    host: warding(FORWARD, [[10, 170]]),
  },
  guardside: {
    ...{ secs: 3, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: warding(RIGHT, [[10, 170]]),
  },
  guardblock: {
    ...{ secs: 3, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: warding(0, [[20, 160]]),
    fends: [
      [60, 'block'],
      [107, 'block'],
    ],
  },
  guardparry: {
    ...{ secs: 3, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: warding(0, [
      [20, 50],
      [90, 150],
    ]),
    fends: [
      [28, 'parry'],
      [96, 'parry'],
    ],
  },
  guardcut: {
    ...{ secs: 2.5, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: warding(0, [[20, 60]], [[60, 62]]),
  },
  // A cut from the right blocked, and the one chained out of it blocked too.
  cutblocked: {
    ...{ secs: 2.6, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: cutting(ROLE.MARINE, [20, 22, KEY.LEFT], [34, 36, 0]),
    blocks: [31, 60],
  },
  cutparried: {
    ...{ secs: 2, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: parried([20, 22, KEY.LEFT], 33),
  },
  cutchain: {
    ...{ secs: 3.2, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: cutting(ROLE.MARINE, [20, 22, KEY.LEFT], [34, 36, 0], [71, 73, 0], [98, 100, 0]),
  },
  cutchainfast: {
    ...{ secs: 2.2, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: cutting(ROLE.NINJA, [20, 22, KEY.LEFT], [28, 30, 0], [46, 47, 0], [59, 61, 0]),
  },
  ...JARL_MOVES,
  ...DREAD_MOVES,
  ...KAZE_MOVES,
  // The ninja's crossbow (the user, 2026-12-31): its magazine swapped once, a breath before and after;
  // and its trigger held as the game runs it (shared/crossbow/trigger.ts): a magazine
  // emptied and swapped (30 bolts, 7.5 s), then most of the next.
  boltswap: {
    ...{ secs: 2, at: [0, 0, 40], yaw: NORTH, speed: 0, once: true, keys: hold(0) },
    host: (k, p) => {
      const left = k < 12 || k >= 12 + CROSSBOW_RELOAD ? 0 : CROSSBOW_RELOAD - (k - 12);
      Object.assign(p, BOLTS, { reload: left, rockets: k < 12 ? 1 : left ? 0 : CROSSBOW_MAG });
    },
  },
  boltburst: {
    ...{ secs: 12, at: [0, 0, 40], yaw: NORTH, speed: 0, keys: hold(0) },
    host: (k, p) => {
      const firing = CROSSBOW_MAG * CROSSBOW_COOL;
      const [round, t] = [
        Math.floor(k / (firing + CROSSBOW_RELOAD)),
        k % (firing + CROSSBOW_RELOAD),
      ];
      const bolt = Math.min(Math.floor(t / CROSSBOW_COOL) + 1, CROSSBOW_MAG);
      Object.assign(p, BOLTS, {
        shots: round * CROSSBOW_MAG + bolt,
        cool: t < firing ? CROSSBOW_COOL - (t % CROSSBOW_COOL) : 0,
        rockets: CROSSBOW_MAG - bolt,
        reload: t < firing ? 0 : CROSSBOW_RELOAD - (t - firing),
      });
    },
  },
  ...HANG_MOVES,
  ...ROOF_MOVES,
  ...CAST_MOVES,
  ...LEADER_MOVES,
  ...GUARD_MOVES,
  ...GLADIUS_MOVES,
  ...GUARD_FALLS,
};

/** Moves only some roles have: the claws are the xeno's alone. */
export const ONLY: Record<string, string[]> = {
  // A xeno mans no gun (the user, 2026-12-22).
  gunner: ['marine', 'ninja', 'astronaut', 'hunter'],
  // Played by hand only (--move): the crossbow's hold at rest already turns the trunk and the left
  // forearm past their limits, and known.ts takes no new entry. crossbow/swap/swap.test.ts holds them.
  boltswap: [],
  boltburst: [],
  // Any other role there is no boss (run.ts), but a man as the feast has him.
  bossbite: ['dictator'],
  clawcharge: ['xeno'],
  clawhalf: ['xeno'],
  clawrun: ['xeno'],
  clawsprint: ['xeno'],
  claw: ['xeno'],
  // Played by hand only (--move), by no class in the matrix: the locked wrists put every cut's
  // forearms past the pronation limit, before 2026-12-26 too, and known.ts takes no new entry.
  cuts: [],
  // The guard's, held by katana/ward/ward.test.ts instead.
  guard: [],
  guardwalk: [],
  guardside: [],
  guardblock: [],
  guardparry: [],
  guardcut: [],
  cutblocked: [],
  cutparried: [],
  cutchain: [],
  cutchainfast: [],
  ...Object.fromEntries(
    DOWNED.flatMap(on => [
      [`smite${on}`, ['marine', 'ninja', 'astronaut', 'hunter']],
      [`fell${on}`, ['marine', 'ninja']],
      [`rake${on}`, ['hunter']],
    ]),
  ),
  glorykill: ['marine', 'ninja', 'astronaut', 'hunter'],
  templekill: ['hunter'],
  twistkill: ['marine', 'ninja', 'astronaut', 'hunter'],
  skewerkill: ['marine', 'ninja'],
  trophykill: ['marine', 'ninja'],
  trophybladeskill: ['hunter'],
  stompkill: ['marine', 'ninja', 'astronaut', 'hunter'],
  crushkill: ['marine', 'ninja', 'astronaut', 'hunter'],
  throne: ['dictator'],
  bosskneel: ['dictator'],
  bossbroken: ['dictator'],
  bossrise: ['dictator'],
  bossstorm: ['dictator'],
  bossdrop: ['dictator'],
  bossshell: ['dictator'],
  bossshellfelled: ['dictator'],
  bossheavy: ['dictator'],
  bosscharge: ['dictator'],
  bosskatana: ['dictator'],
  bossfists: ['dictator'],
  ...Object.fromEntries(Object.keys(JARL_MOVES).map(m => [m, ['jarl']])),
  ...Object.fromEntries(Object.keys(DREAD_MOVES).map(m => [m, ['dread']])),
  ...Object.fromEntries(
    [HANG_MOVES, ROOF_MOVES].flatMap(g => Object.keys(g).map(m => [m, ['xeno']])),
  ),
  ...Object.fromEntries(Object.keys(CAST_MOVES).map(m => [m, ['marine']])),
  ...Object.fromEntries(Object.keys(GUARD_FALLS).map(m => [m, []])),
  ...Object.fromEntries(Object.keys(GUARD_MOVES).map(m => [m, ['guard']])),
  // The sabre's are held by gladius/motion/motion.test.ts instead.
  ...Object.fromEntries(Object.keys(GLADIUS_MOVES).map(m => [m, []])),
  ...Object.fromEntries(Object.keys(KAZE_MOVES).map(m => [m, ['kaze']])),
};
