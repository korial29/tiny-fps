// The Dreadnought's fight as its runner plays it (acts/): which scene it is in, its clock run on between two
// snapshots, its servos after what the scene wants of them, its feet, what knocks it, its plates torn off.
// Moved on by soldier/animate.ts, drawn by draw.ts, for it alone.
import { ACT, PHASE } from '../../../shared/boss/data';
import { BEAM } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { BLOWS as BEATS } from '../../boss/beats';
import { starts, ticks } from '../../boss/clock';
import { gaze, gazeOn } from '../../boss/gaze';
import { drift } from '../../dictator/acts/life';
import { sway } from '../../gait/spring';
import type { Vec3 } from '../../mesh';
import { ease } from '../../shape/ease';
import { solveDread } from '../pose';
import { toldOf } from '../state';
import type { DreadLook, Told } from '../state';
import { BLOWS } from '../data/pace';
import { GAIT, LIMPS, RECOVERS, SPIN, STANDS } from './data';
import { walk, walkOn, wrap } from './gait';
import { biteOn, unbitten } from '../../boss/bite/bite';
import type { Bitten } from '../../boss/bite/bite';
import { DEAD, EXECUTION } from './moment';
import { posed } from './posed';
import { sceneOf } from './scenes';
import { caught, chase, idle, kick, servos, tremor } from './servos';
import { loosened, shedOn } from './shed';
import { plus, through } from './stance';
import type { Bits, Stance } from './stance';
import { BLOW, RAMMED, blows } from './blows';
import type { Machine } from './machine';

const WHOLE: DreadLook = { open: false, core: false, dead: false };
const fresh = (p: PlayerState, core: boolean): Machine => ({
  m: {
    ...{ t: 9, left: Infinity, early: 0, began: 0, T: 0, after: ACT.FIGHT, core, stand: STANDS },
    ...{ heat: 0, twin: false, way: 1, line: p.yaw, yaw: p.yaw, e: 0, felled: false },
    look: gaze().at,
    bite: unbitten(),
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
    gaze: gaze(),
  },
});

/** What it is posed with beside its own state: the execution's ticks, its killer's feet. */
export interface With extends Bitten {
  doom?: number;
  killer?: Vec3;
  /** Everyone drawn, itself among them: the fight it watches. */
  crowd?: readonly PlayerState[];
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
  // So is a xeno's bite.
  const bites = biteOn(m.bite, p, w, dt) && g.scene === ACT.BROKEN;
  const scene = p.down ? DEAD : taken ? EXECUTION : bites ? ACT.BROKEN : told.act;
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
  if (scene === ACT.WATCH) {
    gazeOn(g.gaze, m.T, p, dt, w.crowd);
    m.look = g.gaze.at;
  }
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
    (scene === EXECUTION || bites) && w.killer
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
    (scene === EXECUTION && !m.core && m.e >= BEATS.LAST) || (scene === ACT.RISE && m.left < 0.5);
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
