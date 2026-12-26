// The bots in the Dictator's fight (mode 'boss', boss/): pure choices the bots make by its phase.
// Red's spots round him in the duel and round his shell, his choice of a foe and the cut his katana makes at a distance, the guards' posts. The bot goes by them (boss/goal.ts).
import type { Lair } from '../../boss/data';
import type { Dread } from '../../boss/dread/state';
import type { Raid } from '../../boss/jarl/state';
import type { Kaze } from '../../boss/kaze/state';
import type { BossKind } from '../../boss/kinds';
import { WARD_R } from '../../boss/ward';
import type { Vec3 } from '../../nav';
import { forward, norm } from '../../physics/maths';
import { swingOf } from '../../blade';
import { CUTS, LOCK_WINDOW } from '../../constants/blade';
import { hash } from '../../maths/hash';
import { CUT } from '../../types';
import { FIRE, LEFT, RIGHT, SPECIAL, LOW } from '../constants';
import { flat, toward, turn } from '../geometry';
import type { Burst, PlayerState, Strike } from '../../types';
import type { Seen } from '../types';
import {
  ARC_FROM,
  ARC_GAP,
  ARC_SHARE,
  ARC_TO,
  ARC_UP,
  CUT_GAP,
  CROWD_R,
  DANGER,
  DANGER_CONE,
  DANGER_R,
  DUEL_MAX,
  DUEL_MIN,
  DUEL_R,
  DUEL_SPREAD,
  GROUNDS,
  LOW_PULL,
  MELEE_R,
  MELEE_SPREAD,
  NEMESIS,
  NEMESIS_SHARE,
  NEMESIS_TICKS,
  REACH,
  RETREAT,
  SKIRT_R,
  SKIRT_TURN,
  STORM_WAIT,
  SURROUND,
} from './data';
import type { Ground } from './data';

/**
 * What a bot knows of the fight: its phase and what he does (boss/data.ts PHASE, ACT, `t` its ticks left,
 * `aim` the way of the blow he tells), his mark, his lightning on the floor, his
 * balls of energy, who he is, his places and the map's spots.
 */
export interface BossSight {
  phase: number;
  act: number;
  t: number;
  aim: number;
  foe: number;
  strikes: readonly Strike[];
  bursts: readonly Burst[];
  /** This bot may execute him now (room/boss/execute.ts mayTake()). */
  take: boolean;
  /** Who is fought, and the Jarl's axe, mark and held red (boss/jarl/state.ts). */
  kind: BossKind;
  raid: Raid;
  /** The Dreadnought's lines and rings (boss/dread/state.ts). */
  dread: Dread;
  /** Kazehime's shrines, blades, wind, eye and lane (boss/kaze/state.ts). */
  kaze: Kaze;
  /** The boss's id, -1 before he is chosen. */
  boss: number;
  lair: Lair;
  ground: Ground;
  /** The match's seed (Throne.seed): his nemesis windows are drawn from it. */
  seed: number;
}

/** The map `key`'s ground (GROUNDS), else the guards' one lane to his arena. */
export const groundOf = (key: string | undefined, lair: Lair): Ground =>
  key !== undefined && Object.hasOwn(GROUNDS, key)
    ? GROUNDS[key]
    : { lanes: [[[lair.arena[0], lair.arena[1], lair.arena[2]]]] };

/** Whether the tick `t` falls in a window where he goes for the person on purpose (NEMESIS_SHARE of them). */
export const nemesisOn = (seed: number, t: number): boolean =>
  hash(seed, Math.floor(t / NEMESIS_TICKS), 7) < NEMESIS_SHARE;

/**
 * How much nearer the Dictator counts red `o` in the duel, in metres: DANGER when `o` aims at him
 * within DANGER_R, LOW_PULL when `o` is low, NEMESIS for the person in a nemesis window.
 */
export const duelPull = (me: Seen, o: Seen, nemesis: boolean): number => {
  const [p, q] = [me.state, o.state];
  const d = flat(p.x, p.z, q.x, q.z);
  const aims = d < DANGER_R && Math.abs(turn(q.yaw, toward(q.x, q.z, p.x, p.z))) < DANGER_CONE;
  return (aims ? DANGER : 0) + (q.hp <= LOW ? LOW_PULL : 0) + (nemesis && !o.bot ? NEMESIS : 0);
};

/** The red up the Dictator duels: the least of his distance less duelPull(). */
export const duelFoe = (me: Seen, reds: readonly Seen[], nemesis: boolean): Seen | undefined => {
  const p = me.state;
  let best: Seen | undefined;
  let score = Infinity;
  for (const o of reds) {
    if (o.state.down) {
      continue;
    }
    const s = flat(p.x, p.z, o.state.x, o.state.z) - duelPull(me, o, nemesis);
    if (s < score) {
      [best, score] = [o, s];
    }
  }
  return best;
};

/**
 * Where he steps back to when SURROUND reds or more stand within CROWD_R of him: RETREAT metres
 * away from their middle. Undefined when he is not surrounded.
 */
export const retreatOf = (me: Seen, reds: readonly Seen[]): Vec3 | undefined => {
  const p = me.state;
  const near = reds.filter(o => !o.state.down && flat(p.x, p.z, o.state.x, o.state.z) < CROWD_R);
  if (near.length < SURROUND) {
    return undefined;
  }
  const [cx, cz] = [
    near.reduce((a, o) => a + o.state.x, 0) / near.length,
    near.reduce((a, o) => a + o.state.z, 0) / near.length,
  ];
  const d = Math.hypot(p.x - cx, p.z - cz);
  // Their middle on him: back the way he faces from.
  const [ux, uz] = d > 0.1 ? [(p.x - cx) / d, (p.z - cz) / d] : forward(norm(p.yaw + Math.PI));
  return [p.x + ux * RETREAT, p.y, p.z + uz * RETREAT];
};

/** The ticks of his last arc and cut, and the cuts done: they go across from the left, then the right. */
export interface Blade {
  arced: number;
  cut: number;
  cuts: number;
}

/** Ticks to the strike of the katana cut `q` swings (blade.ts swingOf()), undefined with none to come. */
export const strikeIn = (q: PlayerState): number | undefined => {
  if (!q.swing || !q.wield) {
    return undefined;
  }
  const c = swingOf(q);
  const left = q.swing - (c.ticks - c.strike);
  return left >= 0 ? left : undefined;
};

/** A fresh Blade: nothing yet. */
export const blade = (): Blade => ({ arced: -Infinity, cut: -Infinity, cuts: 0 });

/**
 * The Dictator's katana at a foe `d` metres off, `dy` over or under him, at tick `t`, `swinging`
 * while a cut runs, `ready` once his reaction is over and his aim on, with a roll `r` in [0, 1):
 * the keys, and `b` updated. In reach, a light cut across, from one side then the other, CUT_GAP
 * after the last; from ARC_FROM to ARC_TO, now and then, the arc of energy. 0: he only walks at him.
 */
export const duelKeys = (
  b: Blade,
  d: number,
  dy: number,
  t: number,
  swinging: boolean,
  ready: boolean,
  r: number,
  foeStrike?: number,
): number => {
  if (!ready || swinging || Math.abs(dy) > ARC_UP) {
    return 0;
  }
  if (d < REACH && Math.abs(dy) < 2) {
    const left = b.cuts % 2 === 0;
    // A cut that would strike within LOCK_WINDOW of his foe's would lock blades (room/duel.ts): he
    // waits a tick or two instead, a duellist's timing.
    const { strike } = CUTS[left ? CUT.LEFT : CUT.RIGHT];
    const locks = foeStrike !== undefined && Math.abs(strike - foeStrike) <= LOCK_WINDOW + 1;
    if (locks || t - b.cut < CUT_GAP) {
      return 0;
    }
    [b.cut, b.cuts] = [t, b.cuts + 1];
    return FIRE | (left ? LEFT : RIGHT);
  }
  if (d >= ARC_FROM && d < ARC_TO && t - b.arced >= ARC_GAP && r < ARC_SHARE) {
    b.arced = t;
    return SPECIAL;
  }
  return 0;
};

/**
 * Where red's bot `me` stands `r` metres from the arena's middle, by home, DUEL_SPREAD from the next
 * of its kind (blade or gun): round the storm, till he sinks within its blades' reach, and round his shell.
 */
export const waitSpot = (
  me: Seen,
  reds: readonly Seen[],
  arena: Vec3,
  home: Vec3,
  r: number = STORM_WAIT,
): Vec3 => {
  const mine = dealt(reds, closeIn(me.state));
  const off = mine.findIndex(o => o.id === me.id) - (mine.length - 1) / 2;
  const [fx, fz] = forward(norm(toward(arena[0], arena[2], home[0], home[2]) + off * DUEL_SPREAD));
  return [arena[0] + fx * r, arena[1], arena[2] + fz * r];
};

/**
 * Whether `p` fights hand to hand: its katana out, or no gun loaded (the xeno's claws, the
 * fists).
 */
export const closeIn = (p: PlayerState): boolean =>
  !!p.wield ||
  !(
    p.ammo > 0 ||
    (p.rail ?? -1) > 0 ||
    (p.rifle ?? -1) > 0 ||
    (p.flak ?? -1) > 0 ||
    (p.rockets ?? -1) > 0
  );

/** The red bots up who fight hand to hand (`blades`) or not, by id: the order their spots are dealt in. */
const dealt = (reds: readonly Seen[], blades: boolean): Seen[] =>
  reds
    .filter(o => o.bot && !o.state.down && closeIn(o.state) === blades)
    .sort((a, b) => a.id - b.id);

/**
 * Where red's bot `me` stands in the duel round `him`: a blade (its katana out) `melee` metres (MELEE_R) behind
 * him, MELEE_SPREAD from the next; a gun at its distance from him (DUEL_R when out of DUEL_MIN to
 * DUEL_MAX), at its own angle about the way from him to `home`, DUEL_SPREAD from the next.
 */
export const ringSpot = (
  me: Seen,
  reds: readonly Seen[],
  him: Seen,
  home: Vec3,
  melee: number = MELEE_R,
): Vec3 => {
  const [p, q] = [me.state, him.state];
  const blades = closeIn(p);
  const mine = dealt(reds, blades);
  const k = Math.max(
    0,
    mine.findIndex(o => o.id === me.id),
  );
  const off = k - (mine.length - 1) / 2;
  const d = flat(p.x, p.z, q.x, q.z);
  const [yaw, r] = blades
    ? [norm(q.yaw + Math.PI + off * MELEE_SPREAD), melee]
    : [
        norm(toward(q.x, q.z, home[0], home[2]) + off * DUEL_SPREAD),
        d >= DUEL_MIN && d <= DUEL_MAX ? d : DUEL_R,
      ];
  const [fx, fz] = forward(yaw);
  return [q.x + fx * r, q.y, q.z + fz * r];
};

/** Radians round the shell past which one side is as good as the other. */
const FACING = 2.4;

/**
 * The way to `to` round the shell at `arena`: `to` itself when the straight line from `p` keeps off
 * the stones, else a corner on the shorter side of them, or by its `id` when both are about as long: it must not change its mind.
 */
export const skirt = (p: PlayerState, to: Vec3, arena: Vec3, id: number): Vec3 => {
  const [ax, , az] = arena;
  const [ux, uz] = [to[0] - p.x, to[2] - p.z];
  const l2 = ux * ux + uz * uz;
  const u = l2 ? Math.max(0, Math.min(1, ((ax - p.x) * ux + (az - p.z) * uz) / l2)) : 0;
  // Past its nearest point to him, or stopping there (a blade by the stones), the line is clear.
  if (u <= 0 || u >= 1 || flat(p.x + ux * u, p.z + uz * u, ax, az) >= WARD_R + 0.1) {
    return to;
  }
  const from = toward(ax, az, p.x, p.z);
  const off = turn(from, toward(ax, az, to[0], to[2]));
  const side = Math.abs(off) > FACING ? (id & 1 ? 1 : -1) : Math.sign(off);
  const [fx, fz] = forward(norm(from + side * SKIRT_TURN));
  return [ax + fx * SKIRT_R, arena[1], az + fz * SKIRT_R];
};

/** Guard `id`'s post at `stage` of its lane (Ground.lanes), undefined past the last. */
export const postOf = (ground: Ground, id: number, stage: number): Vec3 | undefined =>
  ground.lanes[id % ground.lanes.length]?.[stage];

/** A spot `r` metres from `foe` on `me`'s side of him: where a gun shoots him from. */
export const standoff = (me: Seen, foe: Seen, r: number): Vec3 => {
  const [p, q] = [me.state, foe.state];
  const d = flat(p.x, p.z, q.x, q.z);
  if (d <= r) {
    return [p.x, p.y, p.z];
  }
  const k = r / d;
  return [q.x + (p.x - q.x) * k, q.y, q.z + (p.z - q.z) * k];
};
