// Kazehime's fight as her runner plays it (acts/): which scene she is in, its clock run on between two snapshots, her
// body after what the scene wants of it, what knocks her, then her circle, her cloth and her hair in the wind.
// Moved on by soldier/animate.ts, drawn by draw.ts, for her alone.
import { ACT, PHASE } from '../../../shared/boss/data';
import { GUST } from '../../../shared/boss/kaze/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import { biteOn, unbitten } from '../../boss/bite/bite';
import type { Bitten } from '../../boss/bite/bite';
import { BLOWS as BEATS } from '../../boss/beats';
import { chase, kick, mixed, plus, springs } from '../../boss/channels';
import { starts, ticks } from '../../boss/clock';
import { gaze, gazeOn } from '../../boss/gaze';
import { drift } from '../../dictator/acts/life';
import { sway } from '../../gait/spring';
import type { Vec3 } from '../../mesh';
import { toldOf } from '../state';
import type { Told } from '../state';
import { DARK } from './beaten';
import { BURSTS, CUTS, LANDS, STARTS, buffet, force } from './blows';
import { cameRound, throws } from './casts';
import { LEAN, STRUCK, WIND, rates } from './data';
import { fit, floats, stands } from './dance';
import { cloth, drape } from './drape';
import type { Goddess } from './goddess';
import { DEAD, EXECUTION } from './moment';
import { onFloor, posed, solved } from './posed';
import { hoop, hung } from './ring';
import { sceneOf } from './scenes';
import { AT, KEYS } from './stance';
import type { Bits, Stance } from './stance';

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const RATES = rates(KEYS);
/** The acts that put her on the floor (room/boss/kaze/flight.ts). */
const DOWN: ReadonlySet<number> = new Set([ACT.FALLEN, ACT.KNEEL, ACT.BROKEN, EXECUTION, DEAD]);
/** The acts her throws are laid over. */
const THROWS: ReadonlySet<number> = new Set([ACT.FIGHT, ACT.CRESCENTS, ACT.FEATHERS, ACT.WHEEL]);

const fresh = (p: PlayerState, stand: Stance, eye: boolean): Goddess => ({
  m: {
    ...{ t: 9, left: Infinity, early: 0, began: 0, T: 0, after: ACT.FIGHT, eye, sealed: true },
    ...{ down: 0, stand, toward: 0, e: 0, look: gaze().at, bite: unbitten() },
  },
  ...{ scene: ACT.FIGHT, s: springs(KEYS, stand), at: [p.x, p.y, p.z], v: [0, 0, 0, 0, 0, 0] },
  ...{ yaw: p.yaw, floor: -Infinity, down: 0, wind: [0, 0, 0, 0], hoop: hoop(), cloth: cloth() },
  hung: { at: [0, 0, 0], rot: [0, 0, 0, 1], upon: true, ring: [0, 0, 0] },
  ...{ live: 1, hits: 0, since: 9, torn: eye, pose: { rot: [] }, deg: [] },
  look: { spirit: false, torn: eye, dead: false },
  gaze: gaze(),
});

/** She has gone round: the same way again, counted from nought. */
const unwind = (g: Goddess): void => {
  if (g.s[AT.pt] > 180) {
    g.s[AT.pt] -= 360;
  }
};
/** What she throws: the last told of the snapshot's gales, its clock run on by itself, past the wall that stops it. */
const casting = (g: Goddess, told: Told, dt: number): void => {
  const last = told.kaze?.gales.at(-1);
  const key = last && `${last.kind} ${last.x} ${last.z} ${last.yaw}`;
  const age = last ? last.t / TICK_HZ : 0;
  if (last && key !== g.thrown && age < 0.5) {
    unwind(g);
    [g.thrown, g.cast] = [key, { kind: last.kind, t: age, n: (g.cast?.n ?? -1) + 1 }];
    return;
  }
  if (!last) {
    g.thrown = undefined;
  }
  if (!g.cast) {
    return;
  }
  const before = cameRound(g.cast);
  g.cast.t += dt;
  if (last && key === g.thrown && Math.abs(age - g.cast.t) > 0.09) {
    g.cast.t = age;
  }
  if (!before && cameRound(g.cast)) {
    unwind(g);
  }
};

/** Hit: her health as told has gone down. */
const struck = (g: Goddess, told: Told, dt: number): void => {
  g.since += dt;
  const was = g.hp;
  if (g.since < STRUCK.every && was !== undefined) {
    return;
  }
  g.hp = told.hp;
  if (was === undefined || told.hp === undefined || told.hp >= was) {
    return;
  }
  g.since = 0;
  g.hits++;
  kick(g.s, AT, buffet(g.hits), force(was - told.hp) * (g.down ? 0.6 : 1));
};

/** Her speed, from where she was: a client sees her between two snapshots. */
const moving = (g: Goddess, p: PlayerState, dt: number): Vec3 => {
  const to: Vec3 = [p.x, p.y, p.z];
  if (dt > 0) {
    to.forEach((x, i) => {
      const v = (x - g.at[i]) / dt;
      sway(g.v, 2 * i, Math.abs(v) > 30 ? 0 : v, 13, dt, 0.8);
    });
  }
  g.at = to;
  return [g.v[0], g.v[2], g.v[4]];
};

/** She leans into the way she flies, the more the faster. */
const leaning = (g: Goddess, [vx, vy, vz]: Vec3): Bits => {
  const [sn, cs] = [Math.sin(g.yaw), Math.cos(g.yaw)];
  const most = (v: number) => LEAN.most * Math.tanh(v / LEAN.most);
  const ahead = most(LEAN.ahead * -(sn * vx + cs * vz));
  const aside = most(LEAN.aside * (cs * vx - sn * vz));
  return {
    ...{ pp: -ahead, cp: -0.45 * ahead - 1.4 * vy, np: 0.5 * ahead, hp: 0.65 * ahead + 1.6 * vy },
    ...{ pr: -aside, cr: -0.5 * aside, hr: 0.8 * aside },
  };
};

/** The eye's jerks, over all else: a shoulder, her head, a wrist, each in its own time. */
const twitching = (T: number): Bits => ({
  ...{ hr: 15 * fit(T, 0), ht: 13 * fit(T, 1), np: 7 * fit(T, 0), lsz: 13 * fit(T, 2) },
  ...{ lwx: 26 * fit(T + 0.05, 2), rwz: 20 * fit(T, 4), rex: 13 * fit(T, 5), cr: 6 * fit(T, 6) },
  ...{ pr: 5 * fit(T + 0.08, 6), ol: 0.35 * fit(T, 7) },
});

/** The wind on her: the air's own, the gust's as it is told and as it blows, the storm's round her. */
const blowing = (g: Goddess, told: Told, dt: number): Vec3 => {
  const { T, eye } = g.m;
  const gust = told.kaze?.gust;
  const to: [number, number] = [0.5 * drift(T, 451, 0.21), 0.5 * drift(T, 452, 0.17)];
  if (gust) {
    const by = gust.t <= GUST.ticks ? WIND.blown * (1 + 0.16 * drift(T, 453, 1.4)) : WIND.told;
    to[0] -= Math.sin(gust.yaw) * by;
    to[1] -= Math.cos(gust.yaw) * by;
  }
  if (eye) {
    const way = 0.7 * T + 1.6 * drift(T, 454, 0.3);
    const by = WIND.eye * (1 + 0.5 * drift(T, 455, 0.5)) * (g.down ? 0.4 : 1);
    to[0] += Math.sin(way) * by;
    to[1] += Math.cos(way) * by;
  }
  return [sway(g.wind, 0, to[0], 7, dt, 0.8), 0, sway(g.wind, 2, to[1], 7, dt, 0.8)];
};

/** Which scene she is in, and its clock, `dt` seconds on. */
const stage = (
  g: Goddess,
  p: PlayerState,
  told: Told,
  dt: number,
  first: boolean,
  by: Bitten,
): void => {
  const { m } = g;
  const doomed = p.exec === EXEC.VICTIM && !!p.lock;
  // An execution under way is played to its end whatever the act says by then (jarl/acts/deed.ts).
  const taken = doomed && [ACT.BROKEN, EXECUTION].some(a => a === told.act || a === g.scene);
  // So is a xeno's bite.
  const bites = biteOn(m.bite, p, by, dt) && g.scene === ACT.BROKEN;
  const scene = p.down ? DEAD : taken ? EXECUTION : bites ? ACT.BROKEN : told.act;
  const ends = told.left > 0 ? told.left / TICK_HZ : Infinity;
  m.T += dt;
  if (scene !== DEAD) {
    m.eye = told.phase === PHASE.EYE;
    m.sealed = !m.eye && !!told.kaze?.shrines.some(s => s.id >= 0);
  }
  if (scene === g.scene && !first) {
    ticks(m, ends, dt);
  } else {
    [m.after, g.scene] = [g.scene, scene];
    starts(m, ends, dt);
    const by = STARTS[scene];
    if (!first && by && !g.down) {
      kick(g.s, AT, by);
    }
  }
  // The floor she falls on.
  if (p.ground) {
    g.floor = p.y;
  }
  if (!DOWN.has(scene)) {
    g.down = 0;
  } else if (p.ground) {
    if (!g.down && !first) {
      kick(g.s, AT, LANDS, Math.min(1.2, Math.max(0.25, -g.v[2] / 7)));
    }
    g.down += dt || 1e-3;
  }
  m.down = g.down;
  g.yaw += wrap(p.yaw - g.yaw);
  m.stand = stands(m.T, m.eye && g.torn, m.sealed);
  if (told.kaze?.gust) {
    m.toward = (wrap(told.kaze.gust.yaw - p.yaw) * 180) / Math.PI;
  }
};

/** Her fight `dt` seconds on, as `p` and the last word on her say; `doom`: the execution's ticks; `crowd`: everyone drawn, the fight she watches; `by`: the glory kill she is in. */
export const goddessOn = (
  was: Goddess | undefined,
  p: PlayerState,
  dt: number,
  doom?: number,
  crowd?: readonly PlayerState[],
  by: Bitten = {},
): Goddess => {
  const told: Told = toldOf() ?? { act: ACT.FIGHT, left: 0, phase: PHASE.SUMMONING };
  const eye = told.phase === PHASE.EYE;
  const g = was ?? fresh(p, stands(0, eye, true), eye);
  const { m } = g;
  const e = m.e;
  m.e = doom ?? EXEC.TICKS - (p.lock ?? EXEC.TICKS);
  stage(g, p, told, dt, !was, by);
  const { scene } = g;

  if (scene === ACT.WATCH) {
    gazeOn(g.gaze, m.T, p, dt, crowd);
    m.look = g.gaze.at;
  }
  const o = sceneOf(scene)(m);
  // A tick after the blow: her killer's eyes have her as the frame before drew her (glory/boss/).
  [BEATS.HOME + 1, BEATS.LAST + 1].forEach((at, i) => {
    if (scene === EXECUTION && e < at && m.e >= at) {
      kick(g.s, AT, CUTS[i]);
    }
  });
  if (m.eye && !g.torn && (scene !== ACT.RISE || m.left <= 0.5)) {
    g.torn = true;
    kick(g.s, AT, BURSTS);
  }
  casting(g, told, dt);
  struck(g, told, dt);
  const cast = g.cast && THROWS.has(scene) ? throws(g.cast) : undefined;
  const live = (o.live ?? 1) * (cast ? 1 - 0.6 * cast.w : 1);
  g.live += (live - g.live) * (1 - Math.exp(-dt * 5));

  let to = cast ? mixed(o.b, cast.b, cast.w) : o.b;
  to = plus(to, floats(m.T, m.eye), 0.12 + 0.88 * g.live);
  const v = moving(g, p, dt);
  if (!DOWN.has(scene) && scene !== ACT.DIVE) {
    to = plus(to, leaning(g, v));
  }
  if (m.eye && g.torn && scene !== DEAD) {
    to = plus(to, twitching(m.T), g.live);
  }
  const b = chase(KEYS, g.s, to, RATES, dt, cast?.brisk ?? o.brisk ?? 1);

  const { rot, deg } = posed(b);
  const lift: Vec3 = [b.px, b.py, b.pz];
  const s = solved(rot, lift, [p.x, p.y, p.z], p.yaw);
  const { yaw, floor } = g;
  onFloor(rot, s, floor);
  const { T } = m;
  const wind = blowing(g, told, dt);
  g.hung = hung(g.hoop, s, rot, { yaw, floor, T, eye: g.torn, r: cast?.ring ?? o.ring ?? {}, dt });
  const landed = Math.min(1, 8 * g.down);
  const laid = Math.max(0, Math.min(1, b.laid));
  drape(g.cloth, s, rot, deg, { T, wind, floor, laid, landed, ring: g.hung }, dt);
  g.deg = deg;
  const open = (k: number) => Math.max(0, Math.min(1.04, k));
  g.pose = { rot, lift, ring: g.hung.ring, fan: [open(b.or), open(b.ol)] };
  const dead = scene === DEAD && m.t > DARK;
  g.look = { spirit: !g.torn && scene !== DEAD && !!told.spirit, torn: g.torn, dead };
  return g;
};
