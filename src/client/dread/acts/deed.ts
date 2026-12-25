// The Dreadnought's fight as its runner plays it (acts/): which scene it is in, its clock run on between two
// snapshots, its servos after what the scene wants of them, its feet, what knocks it, its plates torn off.
// Moved on by soldier/animate.ts, drawn by draw.ts, for it alone.
import { ACT, PHASE } from '../../../shared/boss/data';
import { BEAM } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { starts, ticks } from '../../boss/clock';
import { drift } from '../../dictator/acts/life';
import { sway } from '../../gait/spring';
import type { Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { solveDread } from '../pose';
import type { DreadPose } from '../pose';
import { toldOf } from '../state';
import type { DreadLook, Told } from '../state';
import { BLOWS } from './beaten';
import { GAIT, LIMPS, RECOVERS, SALVO, SHOT, SPIN, STANDS } from './data';
import { walk, walkOn, wrap } from './gait';
import type { Walk } from './gait';
import { DEAD, EXECUTION } from './moment';
import type { Moment } from './moment';
import { posed } from './posed';
import { sceneOf } from './scenes';
import { caught, chase, idle, kick, servos, tremor } from './servos';
import type { Servos } from './servos';
import { loosened, shedOn } from './shed';
import type { Plate } from './shed';
import { plus, through } from './stance';
import type { Bits, Stance } from './stance';

/** The Dreadnought's fight, on its runner (Runner.machine). */
export interface Machine {
  m: Moment;
  /** The scene: ACT, EXECUTION or DEAD. */
  scene: number;
  walk: Walk;
  s: Servos;
  held: Bits;
  /** The way its hull is sent and the way it faces, in the world, radians, not wrapped, and how fast. */
  goal: number;
  hull: [number, number];
  /** Its look last seen, and how fast it turns, radians a second. */
  yaw: number;
  veer: number;
  /** Its line as last told, and the seconds since. */
  line: [number, number];
  /** Its barrels: turned so far, turns a second. */
  spin: [number, number];
  /** Shots of the burst, or missiles, that have gone. */
  shots: number;
  /** What its last scene wanted of it, and what the one before did as it ended: it comes out of an act by its own weight. */
  was: Stance;
  from: Stance;
  /** The hits told (Struck.n). */
  hit?: number;
  /** Its plates torn off, and the seconds since the blow. */
  plates: Plate[];
  torn?: number;
  /** How much of its idling goes on, and of the engine's shake. */
  live: number;
  shake: number;
  /** An act holds a foot of it up. */
  raised: boolean;
  pose: DreadPose;
  look: DreadLook;
}

const WHOLE: DreadLook = { open: false, core: false, dead: false };
const fresh = (p: PlayerState, core: boolean): Machine => ({
  m: {
    ...{ t: 9, left: Infinity, early: 0, began: 0, T: 0, after: ACT.FIGHT, core, stand: STANDS },
    ...{ heat: 0, twin: false, way: 1, line: p.yaw, yaw: p.yaw, e: 0, felled: false },
  },
  ...{ scene: ACT.FIGHT, walk: walk(), s: servos(core ? LIMPS : STANDS), held: {} },
  ...{ goal: p.yaw, hull: [p.yaw, 0], yaw: p.yaw, veer: 0, line: [p.yaw, 0], spin: [0, 0] },
  ...{
    was: STANDS,
    from: STANDS,
    shots: 0,
    plates: [],
    live: 1,
    shake: 1,
    raised: false,
    pose: { rot: [] },
    look: WHOLE,
  },
});

/** What an act knocks it with as it starts, after the act `was`. */
const BLOW: Record<number, Bits> = {
  // The stamp and the fist come down.
  [ACT.STOMP]: {
    py: -1.5,
    pp: -30,
    hp: -60,
    hr: 34,
    ex: -260,
    rx: -70,
    fx: -170,
    lx: 90,
    nx: -110,
    kr: 130,
    kl: -110,
    dr: 200,
    dl: 260,
    vr: 160,
    vl: 190,
  },
  [ACT.SLAM]: {
    py: -1.1,
    pp: 40,
    hp: 90,
    hr: -40,
    ex: -220,
    rx: 120,
    nx: -120,
    kr: 150,
    kl: -120,
    dr: 220,
    dl: 300,
    vr: 220,
    vl: 260,
  },
  [ACT.VENT]: { py: -0.4, hp: -30, vr: 420, vl: 360, kr: 40, kl: -40 },
  [ACT.BROKEN]: {
    py: -0.7,
    hp: 90,
    hr: 60,
    hy: 90,
    nx: 160,
    ny: 120,
    rx: -120,
    lx: -140,
    kr: 160,
    kl: -140,
    dr: 240,
    dl: 260,
    vr: 200,
    vl: 240,
  },
};
/** Met head on: a wall. */
const RAMMED: Bits = {
  py: -1,
  pz: 1.4,
  pp: 130,
  hp: 210,
  hr: 60,
  hy: -90,
  nx: -260,
  rx: 240,
  ex: -200,
  lx: -260,
  fx: 130,
  kr: -200,
  kl: -240,
  dr: 300,
  dl: 340,
  vr: 260,
  vl: 300,
};
const CUT: Bits = {
  hy: 130,
  hr: 60,
  hp: 60,
  nx: 120,
  ny: 160,
  lx: -120,
  ex: 160,
  vl: 200,
  dl: 200,
};
const OPENED: Bits = {
  hp: 170,
  pp: 60,
  nx: 180,
  rx: -140,
  ex: 200,
  lx: -160,
  vr: 260,
  vl: 300,
  dr: 260,
  dl: 320,
};
const BLOWN: Bits = {
  py: 1.6,
  hp: 120,
  pp: 90,
  hr: -90,
  nx: 220,
  ny: 160,
  ex: 260,
  fx: 260,
  dr: 420,
  dl: 480,
  vr: 420,
  vl: 420,
  kr: 200,
  kl: 220,
};

/** What it is posed with beside its own state: the execution's ticks, its killer's feet. */
export interface With {
  doom?: number;
  killer?: Vec3;
}

/** The way of its line now: run on since it was told, as fast as the rules turn it (BEAM's own pace, what is left of the gun's arc). */
const lineOn = (g: Machine, told: Told, p: PlayerState, dt: number): void => {
  const { m } = g;
  const to = told.line ?? p.yaw;
  g.line = to === g.line[0] ? [to, Math.min(0.1, g.line[1] + dt)] : [to, 0];
  const arc = told.arc ?? 0;
  if (arc) {
    m.way = Math.sign(arc);
  }
  const beam = told.act === ACT.BEAM;
  const long = (told.twin ? BEAM.slow : BEAM.ticks) / TICK_HZ;
  const rate = beam
    ? (m.way * 2 * Math.PI) / long
    : told.act === ACT.SPRAY && told.left
      ? arc / (told.left / TICK_HZ)
      : 0;
  const on = m.line + rate * dt;
  const off = wrap(to + rate * g.line[1] - on);
  m.line = on + (Math.abs(off) > 0.6 ? off : off * (1 - Math.exp(-14 * dt)));
  m.twin = !!told.twin;
};

/** Its fight `dt` seconds on, as `p` and the last word on it say. */
export const machineOn = (
  was: Machine | undefined,
  p: PlayerState,
  dt: number,
  w: With,
): Machine => {
  const told: Told = toldOf() ?? { act: ACT.FIGHT, left: 0, phase: PHASE.FORTRESS };
  const g = was ?? fresh(p, told.phase === PHASE.CORE);
  const { m } = g;
  const doomed = p.exec === EXEC.VICTIM && !!p.lock;
  // An execution under way is played to its end whatever the act says by then (jarl/acts/deed.ts).
  const taken = doomed && [ACT.BROKEN, EXECUTION].some(a => a === told.act || a === g.scene);
  const scene = p.down ? DEAD : taken ? EXECUTION : told.act;
  const ends = told.left > 0 ? told.left / TICK_HZ : Infinity;
  m.T += dt;
  const e = m.e;
  m.e = w.doom ?? EXEC.TICKS - (p.lock ?? EXEC.TICKS);
  if (scene !== DEAD) {
    m.core = told.phase === PHASE.CORE;
  }
  m.heat = told.heat ?? 0;
  // It stands as it does in CORE once it is up again.
  m.stand = m.core ? LIMPS : STANDS;
  m.yaw = p.yaw;
  lineOn(g, told, p, dt);
  const before = g.scene;
  if (scene === before && was) {
    ticks(m, ends, dt);
  } else {
    [m.after, g.scene, g.shots, g.from] = [before, scene, 0, g.was];
    m.felled = scene === ACT.RISE && before === EXECUTION;
    starts(m, ends, dt);
    if (was) {
      const wall = before === ACT.RAM && scene === ACT.KNEEL;
      const by = wall ? RAMMED : BLOW[scene];
      if (by && (scene !== ACT.STOMP || before === ACT.STOMP_WIND)) {
        kick(g.s, by);
      }
    }
  }
  const limp = m.core ? 1 : 0;
  const o = sceneOf(scene)(m);
  blows(g, scene, e);

  // Its feet, and what they do to the rest of it.
  const landed = walkOn(g.walk, p, dt, limp, o.feet ?? {});
  for (const [foot, force] of landed) {
    const sd = foot ? -1 : 1;
    const { hr, ...jolt } = GAIT.jolt;
    kick(g.s, { ...jolt, hr: hr! * sd }, force * (0.9 + 0.2 * drift(g.walk.n, 48, 1)));
  }
  const live =
    scene === DEAD || scene === EXECUTION
      ? 0
      : scene === ACT.FIGHT || scene === ACT.REST
        ? 1
        : 0.35;
  g.live += (live - g.live) * (1 - Math.exp(-dt * 5));
  g.shake += ((o.shake ?? 1 + 0.35 * m.heat) - g.shake) * (1 - Math.exp(-dt * 9));

  // The hull on its ring: to its look, or where the act has it.
  const rate = was && dt ? wrap(p.yaw - g.yaw) / dt : 0;
  g.yaw = p.yaw;
  g.veer += ((Math.abs(rate) < 9 ? rate : 0) - g.veer) * (1 - Math.exp(-dt * 12));
  const own = scene === ACT.BEAM || scene === ACT.BEAM_WIND || scene === ACT.SPRAY;
  const aim =
    scene === EXECUTION && w.killer
      ? Math.atan2(p.x - w.killer[0], p.z - w.killer[2])
      : scene === DEAD
        ? g.goal
        : (o.hull ?? p.yaw);
  let off = wrap(aim - g.goal);
  // Half a turn off, it goes on the way it was going.
  if (Math.abs(off) > 2.7 && off * g.hull[1] < 0) {
    off -= Math.sign(off) * 2 * Math.PI;
  }
  const most = (own ? 9 : 3.1) * dt;
  const step = Math.max(-most, Math.min(most, off));
  g.goal += step;
  // Sent ahead by what the servo is late, so that its beam and its gun are on their line.
  const speed = own && dt ? step / dt : g.veer;
  const [stiff, damping] = [13, 0.62];
  sway(g.hull, 0, g.goal + (speed * 2 * damping) / stiff, stiff, dt, damping);

  // What its servos are sent to.
  const rests = scene === ACT.FIGHT || scene === ACT.REST;
  const b0 =
    rests && was && m.t < RECOVERS
      ? through(
          [
            [0, g.from],
            [RECOVERS, o.b],
          ],
          m.t,
          ease,
        )
      : o.b;
  g.was = b0;
  if (!was) {
    // Met in an act (the fight starts with it shut down), it is in it already.
    g.s = servos(b0);
  }
  let to: Stance = plus(b0, idle(m.T, m.core), g.live);
  to = plus(to, striding(g, limp));
  const b = chase(g.s, caught(g.held, to), dt, limp);
  const shown = plus(b, tremor(m.T, g.shake * (1 + limp * 0.4)));

  // The barrels.
  const turns = Math.max(SPIN.idle * g.live, (o.spin ?? 0) * SPIN.fires);
  g.spin[1] +=
    (turns - g.spin[1]) * (1 - Math.exp(-dt * (turns > g.spin[1] ? SPIN.up : SPIN.down)));
  g.spin[0] = (g.spin[0] + g.spin[1] * dt) % 1;

  const { pose } = posed(shown, g.walk, p, g.hull[0], g.spin[0], o.feet?.raise);
  g.pose = pose;
  g.raised = !!o.feet?.raise;
  // Its front goes with the last blow of the execution, or with the shock of its rise.
  const goes =
    (scene === EXECUTION && !m.core && m.e >= EXEC.CUTS[1]) || (scene === ACT.RISE && m.left < 0.5);
  if (goes && g.torn === undefined && !g.look.core) {
    [g.torn, g.plates] = [0, loosened(p.y)];
  }
  if (g.torn !== undefined) {
    g.torn += dt;
    shedOn(g.plates, g.torn, dt, solveDread(pose, [p.x, p.y, p.z], p.yaw));
    pose.shed = g.plates;
  }
  const core = g.torn !== undefined || (m.core && scene !== ACT.RISE) || g.look.core;
  const dead = scene === DEAD && m.t > BLOWS + 0.12;
  g.look = { open: scene === ACT.VENT && !dead, core, dead };
  return g;
};

/** The blows inside an act: the burst's shots, the missiles, the second pound, the execution's cuts, its reactor. */
const blows = (g: Machine, scene: number, e: number): void => {
  const { m, s } = g;
  if (scene === ACT.SPRAY) {
    const n = Math.floor(m.t / SHOT.every);
    for (; g.shots < n; g.shots++) {
      kick(s, SHOT.kick, 0.8 + 0.5 * drift(g.shots * 1.3, 49, 1));
    }
  } else if (scene === ACT.MISSILES) {
    const t = Number.isFinite(m.left) ? 1.2 - m.left : m.t;
    while (g.shots < SALVO.n && t >= SALVO.from + g.shots * SALVO.gap) {
      const { k, ...by } = SALVO.kick;
      const right = g.shots % 2 === 0;
      kick(
        s,
        { ...by, hr: right ? 26 : -26, [right ? 'kr' : 'kl']: -k, [right ? 'dr' : 'dl']: k },
        1,
      );
      g.shots++;
    }
  } else if (scene === ACT.SLAM && !g.shots && m.began > 1 && m.left <= 0.5) {
    g.shots = 1;
    kick(s, BLOW[ACT.SLAM]);
  } else if (scene === EXECUTION) {
    EXEC.CUTS.forEach((at, i) => {
      if (e < at && m.e >= at) {
        kick(s, i ? OPENED : CUT);
      }
    });
  } else if (scene === ACT.RISE && !g.shots && m.left <= 0.5) {
    g.shots = 1;
    kick(s, OPENED, 0.7);
  } else if (scene === DEAD && !g.shots && m.t >= BLOWS) {
    g.shots = 1;
    kick(s, BLOWN);
  } else if (scene === DEAD && g.shots === 1 && m.t >= BLOWS + 0.46) {
    g.shots = 2;
    kick(s, BLOW[ACT.STOMP], 0.9);
  }
  struck(g, scene);
};

/** Hit: thrown off by what came through its armour, from where it came. */
const struck = (g: Machine, scene: number): void => {
  const hit = toldOf()?.hit;
  if (!hit) {
    return;
  }
  const seen = g.hit;
  g.hit = hit.n;
  if (seen === undefined || seen === hit.n || scene === DEAD) {
    return;
  }
  // `yaw` is a bearing in the world: over its hull, ahead and to its left.
  const at = hit.yaw - g.hull[0];
  const [ahead, left] = [Math.cos(at), Math.sin(at)];
  const k = [0.45, 0.8, 1.25][hit.plate];
  kick(
    g.s,
    {
      ...{
        hp: 26 * ahead,
        pp: 8 * ahead,
        hr: -24 * left,
        hy: 20 * left * ahead,
        nx: 40 * ahead,
        ny: -46 * left,
      },
      ...{
        rx: 14 * ahead,
        lx: 16 * ahead,
        kr: 30,
        kl: -30,
        dr: 40,
        dl: 50,
        vr: ahead < -0.4 ? 90 : 20,
        vl: ahead < -0.4 ? 90 : 20,
      },
      py: -0.09,
    },
    k,
  );
};

/** What its walk moves in it: over the foot that carries it, lower the faster, the arms against the legs, its hull after what it gains. */
const striding = (g: Machine, limp: number): Bits => {
  const { walk: w } = g;
  const v = Math.hypot(...w.v);
  const [r, l] = w.feet.map(f => (f.u < 1 ? Math.sin(Math.PI * f.u) : 0));
  const fast = Math.min(1, v / 4);
  const [sn, cs] = [Math.sin(w.way), Math.cos(w.way)];
  // How far its right foot is ahead of its left.
  const ahead = -(sn * (w.feet[0].x - w.feet[1].x) + cs * (w.feet[0].z - w.feet[1].z));
  const on = ease(v / 1.2);
  const gain = Math.max(-1, Math.min(1, w.gain / 9));
  const run = ease((v - 5) / 4);
  const most = GAIT.over * (1 - 0.6 * run);
  return {
    ...{ px: most * (l - r), pr: GAIT.roll * (r - l) * (1 + 0.5 * limp), hr: -1.5 * (r - l) },
    py: -GAIT.low * fast * (1 - run) + 0.05 * on * (r + l) - 0.09 * limp * l * on,
    ...{ pp: -2.5 * on - 6 * gain, hp: -2 * on - 9 * gain - 2 * limp * l, nx: 3 * on + 4 * gain },
    ...{ hy: 4.5 * ahead * on, ny: -4 * ahead * on },
    ...{
      lx: 13 * ahead * on - 8 * gain,
      fx: 9 * ahead * on,
      rx: -6 * ahead * on - 6 * gain,
      ex: 5 * ahead * on,
    },
    ...{ lz: -3 * on * l, rz: 3 * on * r },
  };
};
