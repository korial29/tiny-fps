// The Dictator's last phase in the room (docs/BOSS.md "SHELL"; the user, 2026-12-25): in his shell of
// stones he throws balls of energy (boss/attack.ts, boss/orbs.ts), then gathers his energy, open to
// every shot; who touches the shell is thrown off it.
import { lairOf } from '../../boss';
import {
  GATHER,
  ORB_HIT,
  SEQUENCE,
  SEQUENCE_LOW,
  SHOVE_FROM,
  SHOVE_GAP,
  SHOVE_PUSH,
  SHOVE_R,
  SHOVE_WIND,
  SPIRAL,
} from '../../boss/acts';
import { attack, thrown } from '../../boss/attack';
import { ACT } from '../../boss/data';
import type { Seat } from '../../boss/data';
import { flight, fly, stopped } from '../../boss/flights';
import type { Flight } from '../../boss/flights';
import type { Throne } from '../../boss/match';
import { BURST, burst, lifeOf, orbsOf, touches } from '../../boss/orbs';
import type { Orb } from '../../boss/orbs';
import { STUMBLE_TICKS } from '../../constants/movement';
import { heightOf } from '../../physics/state';
import { ARM } from '../../protocol/arm';
import { BURSTS_MAX } from '../../protocol/boss';
import { FRAG } from '../../protocol/text';
import type { Room } from '../../room';
import type { Player } from '../shared';
import { apart, choose, take, throwOff, wound } from './body';

/** Metres over the arena's floor past which the spirals, the rings and the waves do not reach a red. */
const HIGH_UP = 1.5;
/** Metres over or under his feet a red still touches the shell. */
const LEVEL = 2.5;
/** The most a ball and a body come together between two looks, metres; and a step longer than JUMPED is no step but a respawn. */
const [SWEEP, JUMPED] = [0.25, 3];

/** Whether ball `a` to `b` met the body `p`, which came from `was`, in the tick. */
const meets = (
  a: Orb,
  b: Orb,
  p: Player['state'],
  was: readonly [number, number, number],
): boolean => {
  const tall = heightOf(p);
  const [dx, dy, dz] = [p.x - was[0], p.y - was[1], p.z - was[2]];
  const [ex, ey, ez] = [b.x - a.x, b.y - a.y, b.z - a.z];
  const looks = Math.max(1, Math.ceil(Math.hypot(ex - dx, ey - dy, ez - dz) / SWEEP));
  for (let i = 1; i <= looks; i++) {
    const u = i / looks;
    const at = [was[0] + dx * u, was[1] + dy * u, was[2] + dz * u];
    if (touches(a.x + ex * u, a.y + ey * u, a.z + ez * u, at[0], at[1], at[2], tall)) {
      return true;
    }
  }
  return false;
};

/** One tick of the balls of `f`: on their way, and into whoever stands or runs there; a ball that touched one goes on. */
const move = (
  room: Room,
  boss: Player,
  up: readonly Player[],
  f: Flight,
  o: Seat,
  were: Throne['shell']['were'],
): void => {
  const t = ++f.burst.t;
  fly(room.world, f, t, o);
  const [from, to] = [orbsOf(f.burst, t - 1, o), orbsOf(f.burst, t, o)];
  for (const foe of up) {
    const q = foe.state;
    const last = were.get(foe.info.id);
    const was =
      last && Math.hypot(q.x - last[0], q.y - last[1], q.z - last[2]) < JUMPED
        ? last
        : ([q.x, q.y, q.z] as const);
    const i = to.findIndex(
      (b, k) =>
        b.s >= 1 &&
        !stopped(f, k, t) &&
        Math.abs(b.x - q.x) < JUMPED &&
        Math.abs(b.z - q.z) < JUMPED &&
        meets(from[k], b, q, was),
    );
    if (i >= 0) {
      const [dx, dz] = [to[i].x - from[i].x, to[i].z - from[i].z];
      const v = Math.hypot(dx, dz) || 1;
      wound(room, boss, foe, ORB_HIT, FRAG.RAIL, dx / v, dz / v, ARM.RAIL);
    }
  }
};

/** The shove: told as a burst with no ball once a red touches the shell, then whoever is by it is thrown off. */
const shove = (throne: Throne, boss: Player, up: readonly Player[]): void => {
  const [s, p] = [throne.shell, boss.state];
  const within = (r: number) =>
    up.filter(q => apart(p, q.state) <= r && Math.abs(q.state.y - p.y) < LEVEL);
  s.shoved = Math.max(0, s.shoved - 1);
  if (s.flights.some(f => f.burst.kind === BURST.PUSH && f.burst.t === SHOVE_WIND)) {
    within(SHOVE_R).forEach(q => throwOff(p, q.state, STUMBLE_TICKS, SHOVE_PUSH));
  }
  if (!s.shoved && s.flights.length < BURSTS_MAX && within(SHOVE_FROM).length) {
    s.shoved = SHOVE_WIND + SHOVE_GAP;
    s.flights.push(flight(burst(BURST.PUSH, 0, 0, 0)));
  }
};

/** One tick in his shell, `ended` the act that has just run out. */
export const shell = (
  room: Room,
  throne: Throne,
  boss: Player,
  reds: readonly Player[],
  ended: number | undefined,
): void => {
  if (throne.act !== ACT.ORBS && throne.act !== ACT.GATHER) {
    return;
  }
  const s = throne.shell;
  const o = lairOf(room.mapName, room.world.def).arena;
  const up = reds.filter(r => !r.state.down);
  if (ended === ACT.ORBS) {
    throne.go(ACT.GATHER, GATHER);
  } else if (ended === ACT.GATHER) {
    throne.resume();
  }
  if (throne.act === ACT.ORBS && !throne.t) {
    take(throne, choose(throne, boss, up)?.info.id ?? -1);
    const far = up.some(
      ({ state: q }) => q.y - o[1] > HIGH_UP || Math.hypot(q.x - o[0], q.z - o[2]) > SPIRAL.range,
    );
    const n = throne.enraged() ? SEQUENCE_LOW : SEQUENCE;
    throne.go(ACT.ORBS, attack(s.attack, throne.seed, n, far));
  }
  for (const f of s.flights) {
    move(room, boss, up, f, o, s.were);
  }
  s.flights = s.flights.filter(f => f.burst.t < lifeOf(f.burst.kind));
  if (throne.act === ACT.ORBS) {
    // His mark first, then the others in turn: each fan is another's.
    const foe = up.find(r => r.info.id === throne.foe) ?? up[0];
    const turns = [foe, ...up.filter(r => r !== foe)];
    const { attack: a } = s;
    while (a.shots.length && a.shots[0].at <= a.t && s.flights.length < BURSTS_MAX) {
      const shot = a.shots.shift()!;
      const q = shot.kind === BURST.FAN ? turns[shot.k % turns.length] : foe;
      s.flights.push(flight(thrown(a, shot, o, q?.state)));
    }
    a.t++;
  }
  shove(throne, boss, up);
  s.were = new Map(up.map(({ info, state: q }) => [info.id, [q.x, q.y, q.z] as const]));
};
