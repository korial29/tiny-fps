// The Jarl's fight as his runner plays it (acts/): which scene he is in, its clock run on between two
// snapshots, the stance it takes him from, his walk, how he is armed, what he has thrown off. Moved
// on by soldier/animate.ts, posed by soldier/stance.ts, for him alone.
import { ACT, PHASE } from '../../../shared/boss/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { add } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { JOINT as J, axis, mul, turn } from '../../rig';
import type { Pose, solve } from '../../rig';
import { back as past, ease } from '../../shape/ease';
import { mixed } from '../../dictator/acts/body';
import { flightOn, noFlight } from '../flight';
import type { Flight } from '../flight';
import { JARL_BONES } from '../rest';
import { fist } from '../stand';
import { ARMS, HANDS, filming, holds, toldOf } from '../state';
import type { JarlLook } from '../state';
import { embody, ways } from './body';
import type { Stance, Ways } from './body';
import { BARED, COAST, COMMAND, HUNTING, INTO, RAGING, RISING, ROUND, SPRAWL } from './data';
import { commands, filmAt, roundAt } from './command';
import { LOOSE } from './fight';
import { walk, walkOn, walking } from './gait';
import type { Walk } from './gait';
import { into, starts, ticks } from '../../boss/clock';
import { gaze, gazeOn } from '../../boss/gaze';
import type { Gaze } from '../../boss/gaze';
import { DEAD, EXECUTION, ahead, living, stepped, unknelt } from './moment';
import { biteOn, facing, unbitten } from '../../boss/bite/bite';
import type { Bitten } from '../../boss/bite/bite';
import { bump } from '../../dictator/acts/life';
import type { Moment } from './moment';
import { sceneOf } from './scenes';
import { shed, shedOn } from './shed';
import type { Shed } from './shed';

/** The Jarl's fight, on his runner (Runner.giant). */
export interface Giant {
  m: Moment;
  /** The scene: ACT, EXECUTION or DEAD. */
  scene: number;
  /** His stance now, all but the way he is turned; the one the scene took him from, and the seconds that takes. */
  b: Stance;
  /** The stance before `b`, and the seconds between them. */
  was: Stance;
  gap: number;
  /** The last two of the act before, and the seconds between them: where it left him, and going which way. */
  from: Stance;
  before: Stance;
  apart: number;
  over: number;
  walk: Walk;
  /** How his arms were turned as he was last posed. */
  ways: Ways;
  look: JarlLook;
  /** How far he is turned to his killer (radians, to his left). */
  turned: number;
  /** The halves of his axe and his mask, broken off (shed.ts). */
  shed: Shed[];
  /** His axe out of his hand (flight.ts). */
  flight: Flight;
  /** Whom he follows while his guards fight. */
  gaze: Gaze;
}

const STANDS = [HUNTING, BARED, RAGING];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** What goes on from what was, at one stride: its first moments are the last one's. */
const ON: Record<number, number[]> = {
  [ACT.SWEEP]: [ACT.SWEEP_WIND],
  [ACT.LEAP]: [ACT.LEAP_WIND],
  [ACT.BARE]: [ACT.THROW_WIND],
  [ACT.HOLD]: [ACT.GRAB_WIND],
  [ACT.HOWL]: [ACT.HOWL_WIND],
  [ACT.REST]: [ACT.FLURRY, ACT.LEAP, ACT.HOLD],
};
/** Those of them whose stances are one way through both acts (hunt.ts, rage.ts). */
const ONE: number[] = [ACT.SWEEP, ACT.LEAP, ACT.BARE, ACT.REST];
/** Seconds to go over into the scene `to` from `was`. */
const overOf = (to: number, was: number): number => {
  if (to === ACT.FIGHT && was === ACT.BROKEN) {
    return 1;
  }
  if (ON[to]?.includes(was)) {
    return ONE.includes(to) && was !== ACT.HOLD ? 0 : 0.05;
  }
  if (to === ACT.ROAR && was === ACT.WATCH) {
    return 0.5;
  }
  // His own scenes start from how he stands, whatever he was at: a longer way from the end of a blow.
  return to === ACT.REST
    ? 0.55
    : to === ACT.FIGHT
      ? 0.5
      : to === EXECUTION || to === DEAD
        ? 0.12
        : INTO;
};

const armsOf = (phase: number, act: number, axe: boolean): number =>
  phase === PHASE.RAGE && act !== ACT.RISE
    ? ARMS.CLAWS
    : axe || act === ACT.BARE
      ? ARMS.BARE
      : ARMS.AXE;

/** How each hand is, right then left (HANDS): on the haft only when it is. */
const handsOf = (scene: number, arms: number, b: Stance): readonly [number, number] => {
  if (arms === ARMS.CLAWS) {
    return [HANDS.CLAW, HANDS.CLAW];
  }
  const on = b.grip[0] > 0.6 || scene === ACT.HOLD;
  return [arms === ARMS.AXE ? HANDS.HAFT : HANDS.OPEN, on ? HANDS.HAFT : HANDS.OPEN];
};

/** His look in the rise: his axe till it breaks, its halves in his fists, then his hands empty, his claws; his mask till it is torn off. */
const rising = (g: Giant): JarlLook => {
  const u = riseAt(g.m);
  const R = RISING;
  const arms = u < R.snapped ? ARMS.AXE : u < R.wide - 0.03 ? ARMS.BARE : ARMS.CLAWS;
  const shut = u < R.torn + 0.05 || (u > R.clutched && u < R.ripped - 0.03);
  const hands: readonly [number, number] =
    arms === ARMS.CLAWS
      ? [HANDS.CLAW, HANDS.CLAW]
      : [shut ? HANDS.HAFT : HANDS.OPEN, u < R.torn + 0.05 ? HANDS.HAFT : HANDS.OPEN];
  return { arms, mask: u < R.clutched + 0.03, hands };
};
/** The rise's clock as RISING has it, out of an execution too (beaten.ts rise()). */
export const riseAt = (m: Moment): number => {
  const own = into(m, 2);
  const { floored, wide } = RISING;
  return m.felled && own < wide ? Math.max(0, (own - floored) / (wide - floored)) * wide : own;
};

const LEVEL = gaze().at;
const fresh = (): Giant => ({
  m: {
    ...{
      t: 9,
      left: Infinity,
      early: 0,
      began: 0,
      T: 0,
      after: ACT.FIGHT,
      phase: PHASE.HUNT,
      arms: ARMS.AXE,
    },
    ...{
      stand: HUNTING,
      back: false,
      felled: false,
      bitten: false,
      down: 9,
      axe: Infinity,
      e: 0,
      fist: false,
    },
    ...{ order: -1, watch: 0, look: LEVEL, bite: unbitten() },
  },
  ...{
    scene: ACT.FIGHT,
    b: HUNTING,
    was: HUNTING,
    gap: 0,
    from: HUNTING,
    before: HUNTING,
    apart: 0,
    over: 0,
    walk: walk(),
    ways: ways(),
  },
  ...{
    look: { arms: ARMS.AXE, mask: true },
    turned: 0,
    shed: [],
    flight: noFlight(),
    gaze: gaze(),
  },
});

/** Between two stances as the first gives way: its feet lifted on their way, one after the other. */
const giving = (a: Stance, b: Stance, u: number, over: number): Stance => {
  const k = past(u, over > 0.3 ? 3 : 0);
  const o = mixed(a, b, k, {
    // What the axe leans on is told from the floor: it goes with the hands.
    head: past(u - 0.06, 5),
    neck: past(u - 0.03, 4),
    axe: ease(u * 1.15),
    grip: ease(u * 1.3),
  });
  (['legR', 'legL'] as const).forEach((leg, i) => {
    if (a[leg][7] > 0.5 && b[leg][7] < 0.5) {
      // Up off his knees: one leg, then the other.
      o[leg] = unknelt(a[leg], b[leg], i ? Math.min(1, u / 0.6) : Math.max(0, (u - 0.36) / 0.64));
      return;
    }
    const w = ease(i ? (u - 0.2) / 0.8 : u / 0.8);
    o[leg] = a[leg].map((v, n) => v + (b[leg][n] - v) * w);
    o[leg][1] += stepped(a[leg], b[leg], w);
  });
  return o;
};

/** Where the last act left him, `t` seconds on: the way he was going dies away, it does not stop dead. */
const coasting = (g: Giant, t: number): Stance =>
  g.apart > 0
    ? mixed(g.before, g.from, 1 + (COAST * (1 - Math.exp(-t / COAST))) / g.apart)
    : g.from;

/** What a scene is posed with beside his own state: the execution's ticks, by the fists, his killer's feet. */
export interface With extends Bitten {
  doom?: number;
  fist?: boolean;
  killer?: Vec3;
  /** Everyone drawn, himself among them: the fight he watches. */
  crowd?: readonly PlayerState[];
}

/** His fight `dt` seconds on, as `p` and the last word on it say. `s`: his bones as last drawn. */
export const giantOn = (
  was: Giant | undefined,
  p: PlayerState,
  dt: number,
  w: With,
  s?: ReturnType<typeof solve>,
): Giant => {
  const g = was ?? fresh();
  const told = toldOf() ?? { act: ACT.FIGHT, left: 0, phase: PHASE.HUNT };
  const { m } = g;
  const doomed = p.exec === EXEC.VICTIM && !!p.lock;
  // An execution under way is played to its end whatever the act says by then (dictator/acts/deed.ts).
  const taken = doomed && [ACT.BROKEN, EXECUTION].some(a => a === told.act || a === g.scene);
  // So is a xeno's bite, on his knees (boss/bite/).
  const bites = biteOn(m.bite, p, w, dt) && g.scene === ACT.BROKEN;
  const scene = p.down ? DEAD : taken ? EXECUTION : bites ? ACT.BROKEN : told.act;
  const film = filmAt(m);
  const began = scene !== g.scene || !was;
  const ends = told.left > 0 ? told.left / TICK_HZ : Infinity;
  m.T += dt;
  m.e = w.doom ?? EXEC.TICKS - (p.lock ?? EXEC.TICKS);
  m.fist = !!w.fist;
  // As he was armed, thrown down or dead: the snapshot says the rage from the rise on.
  if (scene !== DEAD) {
    m.phase = told.phase;
    m.arms = armsOf(told.phase, told.act, !!told.axe);
  }
  m.stand = STANDS[m.arms];
  const { axe } = told;
  m.axe = axe?.back ? Math.hypot(axe.x - p.x, axe.y - p.y - 1.4, axe.z - p.z) : Infinity;
  if (!began) {
    ticks(m, ends, dt);
  } else {
    // The same blow told again (a sweep back, a pounce after a pounce) starts anew, as any other act.
    m.after = g.scene;
    m.felled =
      scene === ACT.RISE && (g.scene === EXECUTION || (m.bitten && g.scene === ACT.BROKEN));
    starts(m, ends, dt);
    m.down = p.ground ? 1e-3 : 0;
    [g.from, g.before, g.apart] = [g.b, g.was, g.gap];
    g.over = was ? overOf(scene, m.after) : 0;
    g.scene = scene;
    if (scene === ACT.RISE) {
      g.shed = [];
    }
  }
  if (commands(m, scene, began, dt, film)) {
    // The picture is cut: he is there at once, his arms with him.
    [g.over, g.apart, g.ways] = [0, 0, ways()];
  } else if (began && scene === ACT.WATCH && m.order < Infinity) {
    // One gesture through both acts.
    g.over = 0;
  }
  if (scene === ACT.WATCH) {
    gazeOn(g.gaze, m.T, p, dt, w.crowd);
    m.look = g.gaze.at;
  }
  filming(
    scene === ACT.INTRO
      ? { at: [p.x, p.y, p.z], yaw: p.yaw, sent: m.order - COMMAND.sent }
      : undefined,
  );
  m.back = !!told.back;
  if (p.ground || p.down) {
    m.down += dt;
  }
  const loose = LOOSE.includes(scene);
  const own = scene === DEAD ? sceneOf(scene)(m) : living(sceneOf(scene)(m), m.T);
  walkOn(g.walk, p, dt, loose, own);
  const paced = loose ? walking(own, g.walk, p, m.T) : own;
  const to =
    scene === ACT.FIGHT && m.arms === ARMS.AXE ? ahead(paced, ROUND.walks, g.walk.on) : paced;
  // This frame is already one of the new act's: he stops at no change of act.
  const since = m.t + dt;
  const u = g.over ? since / g.over : 1;
  let b = u < 1 ? giving(coasting(g, since), to, u, g.over) : to;
  if (u < 1 && scene === ACT.FIGHT && m.after === ACT.BROKEN && m.arms === ARMS.AXE) {
    b = ahead(b, ROUND.stun, bump(u, 0.15, 0.9));
  }
  [g.was, g.gap, g.b] = [g.b, dt, b];
  g.look =
    scene === ACT.RISE
      ? rising(g)
      : { arms: m.arms, mask: m.arms !== ARMS.CLAWS, hands: handsOf(scene, m.arms, g.b) };
  // Turned to his killer as he is taken; ahead again as he gets up.
  m.bitten = !!p.lock && !doomed;
  const aim =
    (scene === EXECUTION || bites) && w.killer
      ? wrap(Math.atan2(p.x - w.killer[0], p.z - w.killer[2]) - p.yaw) *
        (bites ? facing(m.bite.e) : ease(m.e / 12))
      : scene === DEAD
        ? g.turned
        : scene === ACT.BROKEN
          ? g.turned * Math.exp(-6 * dt)
          : g.turned * (1 - ease(m.t / 0.9));
  g.turned =
    scene === ACT.INTRO
      ? roundAt(filmAt(m))
      : m.felled || scene === EXECUTION || scene === DEAD || scene === ACT.BROKEN
        ? aim
        : 0;
  shedOn(g.shed, dt);
  flightOn(g.flight, told, p, dt);
  if (scene === ACT.RISE && s) {
    shed(g.shed, riseAt(m), s, p.y);
  }
  return g;
};

/** The pose of `g` for his feet at `at`, facing `yaw`. */
export const giantPose = (g: Giant, at: Vec3, yaw: number, rest: Pose): Pose => {
  const q = embody({ ...rest, at, yaw: yaw + g.turned, rest: JARL_BONES }, g.b, g.ways, g.m.T);
  if (g.scene === DEAD) {
    // He lies on his right side: the leg on top falls across the other, to the floor ahead of it.
    const u = ease((g.m.t - SPRAWL.from) / SPRAWL.takes);
    const over = mul(axis([1, 0, 0], SPRAWL.ahead * u), axis([0, 0, 1], SPRAWL.across * u));
    q.rot[J.THIGH_L] = mul(over, q.rot[J.THIGH_L]);
  }
  return q;
};

/** Drawn as `s`, facing `yaw`: his left fist, for the red it holds (held.ts). */
export const giantHolds = (g: Giant, s: ReturnType<typeof solve>, yaw: number): void => {
  if (g.scene === ACT.HOLD || g.scene === ACT.GRAB_WIND) {
    const wrist = s.pos[J.HAND_L];
    const grip = add(wrist, turn(s.rot[J.HAND_L], fist(1)));
    holds({ grip, wrist, elbow: s.pos[J.FOREARM_L], yaw, t: g.scene === ACT.HOLD ? g.m.t : 0 });
  } else {
    holds(undefined);
  }
};
