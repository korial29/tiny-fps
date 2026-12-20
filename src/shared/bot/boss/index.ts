// The bots in the Dictator's fight (mode 'boss', boss/): pure choices the bots make by its phase.
// Red's spots round him in the duel and round his bunker, his choice of a foe and the cut his
// katana makes at a distance, the guards' posts. The bot goes by them (boss/goal.ts).
import type { Lair } from '../../boss/data';
import type { Vec3 } from '../../nav';
import { forward, norm } from '../../physics/maths';
import { swingOf } from '../../blade';
import { CUTS, LOCK_WINDOW } from '../../constants/blade';
import { hash } from '../../maths/hash';
import { CUT } from '../../types';
import { FIRE, FORWARD, LEFT, RIGHT, SPECIAL, DASH, LOW } from '../constants';
import { flat, toward, turn } from '../geometry';
import type { PlayerState } from '../../types';
import type { Seen } from '../types';
import {
  ARC_FROM,
  ARC_GAP,
  ARC_SHARE,
  ARC_TO,
  CLOSE_FAR,
  CLOSE_GAP,
  CLOSE_TO,
  CLUSTER,
  CLUSTER_R,
  COMBO,
  COMBO_REST,
  CROWD_R,
  DANGER,
  DANGER_CONE,
  DANGER_R,
  DUEL_MAX,
  DUEL_MIN,
  DUEL_R,
  DUEL_SPREAD,
  GROUNDS,
  DOOR_AT,
  DOOR_IN,
  INSIDE,
  LOW_PULL,
  LUNGE_FROM,
  LUNGE_GAP,
  LUNGE_TO,
  MELEE_R,
  MELEE_SPREAD,
  NEMESIS,
  NEMESIS_SHARE,
  NEMESIS_TICKS,
  REACH,
  RETREAT,
  RING,
  RING_R,
  SURROUND,
} from './data';
import type { Ground } from './data';

/** What a bot knows of the fight: its phase (boss/data.ts PHASE), who he is, his places and the map's spots. */
export interface BossSight {
  phase: number;
  /** The Dictator's id, -1 before he is chosen. */
  boss: number;
  lair: Lair;
  ground: Ground;
  /** The match's seed (Throne.seed): his nemesis windows are drawn from it. */
  seed: number;
}

/** RING points RING_R about `at` on its floor, round from the east. */
const ring = ([x, y, z]: readonly number[]): Vec3[] =>
  Array.from({ length: RING }, (_, k): Vec3 => {
    const a = (2 * Math.PI * k) / RING;
    return [x + RING_R * Math.cos(a), y, z + RING_R * Math.sin(a)];
  });

/**
 * The map `key`'s ground (GROUNDS), else rings about his places: the guards' one lane from his arena
 * toward red, the flanks and the covers about his bunker.
 */
export const groundOf = (key: string | undefined, lair: Lair): Ground =>
  key !== undefined && Object.hasOwn(GROUNDS, key)
    ? GROUNDS[key]
    : {
        lanes: [[[lair.arena[0], lair.arena[1], lair.arena[2]]]],
        flanks: ring(lair.bunker).map(at => ({ at, cost: 0 })),
        covers: ring(lair.arena),
      };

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

/** How much nearer his rockets count red `o`: CLUSTER metres a red beside him within CLUSTER_R. */
export const clusterPull = (o: Seen, reds: readonly Seen[]): number =>
  CLUSTER *
  reds.filter(
    r =>
      r.id !== o.id &&
      !r.state.down &&
      flat(r.state.x, r.state.z, o.state.x, o.state.z) < CLUSTER_R,
  ).length;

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

/** The ticks of his last lunge, dash and arc, and his combo: the cuts done and the rest after it. */
export interface Blade {
  lunged: number;
  closed: number;
  arced: number;
  cuts: number;
  rest: number;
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
export const blade = (): Blade => ({
  lunged: -Infinity,
  closed: -Infinity,
  arced: -Infinity,
  cuts: 0,
  rest: 0,
});

/**
 * The Dictator's katana at a foe `d` metres off, `dy` over or under him, at tick `t`, `swinging`
 * while a cut runs, `ready` once his reaction is over and his aim on, with a roll `r` in [0, 1):
 * the keys, and `b` updated. In reach, the combo: across from the left, from the right, then down,
 * a rest of COMBO_REST after; from LUNGE_FROM to LUNGE_TO, the lunge; from CLOSE_TO to CLOSE_FAR,
 * a dash at him; from ARC_FROM to ARC_TO, now and then, the arc of energy. Each once its gap is
 * over. 0: he only closes on him.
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
  if (b.rest > 0) {
    b.rest--;
  }
  if (!ready || swinging || Math.abs(dy) > 2) {
    return 0;
  }
  // A cut that would strike within LOCK_WINDOW of his foe's would lock blades (room/duel.ts): he
  // waits a tick or two instead, a duellist's timing.
  const locks = (cut: number) =>
    foeStrike !== undefined && Math.abs(CUTS[cut].strike - foeStrike) <= LOCK_WINDOW + 1;
  if (d < REACH) {
    const cut = [CUT.LEFT, CUT.RIGHT, CUT.SLASH][b.cuts % COMBO];
    if (b.rest > 0 || locks(cut)) {
      return 0;
    }
    const keys = [FIRE | LEFT, FIRE | RIGHT, FIRE][b.cuts % COMBO];
    b.cuts++;
    if (b.cuts % COMBO === 0) {
      b.rest = COMBO_REST;
    }
    return keys;
  }
  if (d >= LUNGE_FROM && d < LUNGE_TO && t - b.lunged >= LUNGE_GAP && !locks(CUT.LUNGE)) {
    b.lunged = t;
    return FIRE | SPECIAL | FORWARD;
  }
  if (d >= ARC_FROM && d < ARC_TO && t - b.arced >= ARC_GAP && r < ARC_SHARE) {
    b.arced = t;
    return SPECIAL;
  }
  if (d >= CLOSE_TO && d < CLOSE_FAR && t - b.closed >= CLOSE_GAP) {
    b.closed = t;
    return FORWARD | DASH;
  }
  return 0;
};

/**
 * Whether `p` fights hand to hand: its katana out, or no gun loaded (the xenomorph's claws, the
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
 * Where red's bot `me` stands in the duel round `him`: a blade (its katana out) MELEE_R behind
 * him, MELEE_SPREAD from the next; a gun at its distance from him (DUEL_R when out of DUEL_MIN to
 * DUEL_MAX), at its own angle about the way from him to `home`, DUEL_SPREAD from the next.
 */
export const ringSpot = (me: Seen, reds: readonly Seen[], him: Seen, home: Vec3): Vec3 => {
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
    ? [norm(q.yaw + Math.PI + off * MELEE_SPREAD), MELEE_R]
    : [
        norm(toward(q.x, q.z, home[0], home[2]) + off * DUEL_SPREAD),
        d >= DUEL_MIN && d <= DUEL_MAX ? d : DUEL_R,
      ];
  const [fx, fz] = forward(yaw);
  return [q.x + fx * r, q.y, q.z + fz * r];
};

/**
 * The bunker's spots dealt to red's ranged bots up (by id): each pair of a bot and a spot weighs
 * its distance and the spot's cost (a slit's angle more than a flank), the lightest pairs first,
 * one bot a spot; a bot left over when they are all taken goes to the lightest for it.
 */
export const flanksOf = (reds: readonly Seen[], ground: Ground): Map<number, Vec3> => {
  const guns = dealt(reds, false);
  const pairs = guns.flatMap((o, i) =>
    ground.flanks.map((f, j) => ({
      i,
      j,
      w: Math.hypot(f.at[0] - o.state.x, f.at[1] - o.state.y, f.at[2] - o.state.z) + f.cost,
    })),
  );
  // A tie goes to the lower id, then to the spot listed first: the same in every bot's head.
  pairs.sort((a, b) => a.w - b.w || a.i - b.i || a.j - b.j);
  const out = new Map<number, Vec3>();
  const taken = new Set<number>();
  for (const { i, j } of pairs) {
    const id = guns[i].id;
    if (!out.has(id) && !taken.has(j)) {
      out.set(id, ground.flanks[j].at);
      taken.add(j);
    }
  }
  for (const { i, j } of pairs) {
    if (!out.has(guns[i].id)) {
      out.set(guns[i].id, ground.flanks[j].at);
    }
  }
  return out;
};

/** The cover nearest `me` (Ground.covers). */
export const coverOf = (me: Seen, ground: Ground): Vec3 | undefined => {
  const p = me.state;
  return ground.covers.reduce<Vec3 | undefined>(
    (a, c) => (!a || flat(p.x, p.z, c[0], c[2]) < flat(p.x, p.z, a[0], a[2]) ? c : a),
    undefined,
  );
};

/** Guard `id`'s post at `stage` of its lane (Ground.lanes), undefined past the last. */
export const postOf = (ground: Ground, id: number, stage: number): Vec3 | undefined =>
  ground.lanes[id % ground.lanes.length]?.[stage];

/**
 * Where a red blade goes in the bunker phase: to the entry spot nearest it (a flank: a door on his
 * floor, or for a `climber` the roof by the hatch: the xenomorph does not stoop through a door, it
 * hangs from its lintel), through it (a door: on to INSIDE metres from his `seat`), then at him
 * once within the walls (DOOR_IN metres nearer his seat across than the door spot) or on the roof.
 */
export const stormOf = (me: Seen, seat: Vec3, him: Seen, ground: Ground, climber = false): Vec3 => {
  const p = me.state;
  const nearest = (floor: boolean) =>
    ground.flanks
      .filter(f => !f.cost && Math.abs(f.at[1] - seat[1]) < 1 === floor)
      .reduce<Vec3 | undefined>(
        (a, f) => (!a || flat(p.x, p.z, f.at[0], f.at[2]) < flat(p.x, p.z, a[0], a[2]) ? f.at : a),
        undefined,
      );
  const [floor, door] = [nearest(true), nearest(!climber)];
  // Within its walls: nearer his seat across than a door spot on his floor, by DOOR_IN.
  const across = floor ? Math.abs(floor[0] - seat[0]) : 0;
  const within =
    Math.abs(p.x - seat[0]) < across - DOOR_IN &&
    Math.abs(p.z - seat[2]) < DOOR_IN &&
    Math.abs(p.y - seat[1]) < 1;
  // A climber on the roof by its spot drops down the hatch at him (goal.ts hatch()).
  const up = !!door && Math.abs(p.y - door[1]) < 1 && flat(p.x, p.z, door[0], door[2]) < DOOR_AT;
  if (!door || within || (climber && up)) {
    return [him.state.x, him.state.y, him.state.z];
  }
  if (
    climber ||
    (flat(p.x, p.z, door[0], door[2]) > DOOR_AT && Math.abs(p.x - seat[0]) > across - 1)
  ) {
    return door;
  }
  return [seat[0] + Math.sign(door[0] - seat[0]) * INSIDE, seat[1], door[2]];
};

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
