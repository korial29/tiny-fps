// The guards' chief alone against those he meets, a tick at a time (docs/CAVES.md "The chief"; the user, 2026-12-30: "do it like a boss with
// special attacks"): which he does and when, what his body does in it, and whom its ring, its crescent or his whirl meets. One man in the
// caves (room/caves/chief.ts), several in the Dictator's palace (room/boss/captain.ts; the user, 2026-12-31). Its
// moments and its geometry are caves/chief/'s; between two of them he fights as before (bot/halberd/chief.ts).
import { ringMeets } from '../../boss/dread/ring';
import { keysFor, toward, turn } from '../../bot/geometry';
import type { Intent } from '../../bot/types';
import { staysIn } from '../../caves/arena';
import { KEEPS } from '../../caves/data';
import { CRESCENT, EVERY, RING, SLAM, SPECIAL, WHIRL } from '../../caves/chief/data';
import {
  RING_TICKS,
  blowsOf,
  choices,
  crescentAt,
  cuts,
  flightOf,
  flown,
  landed,
  leftTo,
  lengthOf,
  noPlan,
  ringAt,
} from '../../caves/chief/state';
import type { Crescent, Duel } from '../../caves/chief/state';
import { GUARD_PUSH, OPEN_KNOCK, OPEN_TICKS } from '../../constants/blade';
import { TICK_HZ } from '../../constants/core';
import { felled } from '../../gun';
import { parries, wards } from '../../gun/guard';
import { hash } from '../../maths/hash';
import { forward, norm, stumble } from '../../physics';
import { FRAG } from '../../protocol/text';
import type { Room } from '../../room';
import { FALL, KEY, MODE } from '../../types';
import type { PlayerState, Ring } from '../../types';
import { hidden, ray } from '../../world';
import { apart, sees, throwOff } from '../boss/body';
import type { Player } from '../shared';
import { aloft, thrown } from '../caves/perch';
import { arenaOf, captaincyOf, opens, spent, tellFend } from '../caves/ward';

/** Metres over the ground a ring and a crescent are stopped at: a rock as high shelters. */
const LOW = 0.3;
/** Whom each ring has met: once each. */
const met = new WeakMap<Ring, Set<Player>>();
/** Who sent each crescent back at him. */
const sent = new WeakMap<Crescent, Player>();

/** Whether a special attack of his is due: in the caves he takes his place for it. */
export const due = (room: Room): boolean => {
  const { duel, plan } = captaincyOf(room) ?? {};
  return !!duel && room.ticks >= plan!.next && plan!.struck;
};

/** Whether a special attack has a way to `man`: one that reaches so far, in his sight, and not from a rock over him, whence no jump would clear the ring. */
export const open = (room: Room, p: Player, man: Player): boolean =>
  choices(
    captaincyOf(room)!.plan.last,
    apart(p.state, man.state),
    aloft(room.world, p.state, man.state),
  ).length > 0 &&
  p.state.y < man.state.y + RING.h &&
  sees(room, p.state, man.state);

const wound = (room: Room, p: Player, man: Player, hp: number, dx: number, dz: number): void => {
  const d = Math.hypot(dx, dz) || 1;
  room.harm(man, hp, p, FRAG.BLADE, felled(FALL.STRUCK, dx / d, dz / d));
};

/** Whether something as high as LOW stands between where `from` left and `q`. */
const sheltered = (room: Room, from: Ring, q: PlayerState): boolean =>
  hidden(room.world, [from.x, from.y + LOW, from.z], [q.x, from.y + LOW, q.z]);

const rings = (room: Room, d: Duel, p: Player, men: readonly Player[]): void => {
  for (const r of d.rings) {
    r.t++;
    const had = met.get(r) ?? new Set();
    met.set(r, had);
    for (const man of men) {
      const q = man.state;
      if (!had.has(man) && !q.down && ringMeets(r, r.t, q, RING) && !sheltered(room, r, q)) {
        had.add(man);
        wound(room, p, man, SLAM.hit, q.x - r.x, q.z - r.z);
      }
    }
  }
  d.rings = d.rings.filter(r => r.t < RING_TICKS);
};

/** His special is over; the next in a while. */
const ends = (room: Room, d: Duel): void => {
  const { plan } = captaincyOf(room)!;
  const [least, spread] = d.hp <= d.of / 2 ? EVERY.low : EVERY.full;
  [d.act, d.t, plan.struck, plan.ended] = [SPECIAL.NONE, 0, false, room.ticks];
  plan.next = room.ticks + least + Math.floor(spread * hash(room.ticks, plan.last, 71));
};

/** What becomes on its thrower of a crescent `man` sent back: true, it is spent. */
const returns = (room: Room, d: Duel, c: Crescent, p: Player, man: Player): boolean => {
  if (!cuts(c, p.state)) {
    return false;
  }
  man.state.hits = (man.state.hits + 1) & 255;
  const [dx, dz] = forward(c.yaw);
  if (
    !room.harm(p, CRESCENT.returned, man, FRAG.BLADE, felled(FALL.STRUCK, dx, dz)) &&
    !spent(room, p)
  ) {
    stumble(p.state, dx, dz, OPEN_TICKS, OPEN_KNOCK);
    [p.state.zap, p.by] = [true, man.info.id];
    opens(room, p, OPEN_TICKS);
    if (d.act) {
      ends(room, d);
    }
  }
  return true;
};

/** What becomes of a crescent on `man`: true, it is spent; sent back, another flies in its place. */
const meets = (room: Room, d: Duel, c: Crescent, p: Player, man: Player): boolean => {
  const q = man.state;
  if (q.down || !cuts(c, q) || sheltered(room, c, q)) {
    return false;
  }
  if (!wards(q, c)) {
    wound(room, p, man, CRESCENT.hit, ...forward(c.yaw));
    return true;
  }
  // The katana's guard: fresh, it sends the blade back at him.
  const parry = parries(q);
  if (parry) {
    const back = crescentAt(q, toward(q.x, q.z, p.state.x, p.state.z), true);
    sent.set(back, man);
    d.blades.push(back);
  } else {
    const [dx, dz] = forward(c.yaw);
    [q.vx, q.vz] = [Math.fround(dx * GUARD_PUSH), Math.fround(dz * GUARD_PUSH)];
  }
  tellFend(room, p, man, parry);
  return true;
};

const blades = (room: Room, d: Duel, p: Player, men: readonly Player[]): void => {
  for (const c of [...d.blades]) {
    if (p.state.down || spent(room, p)) {
      return;
    }
    c.t++;
    const [fx, fz] = forward(c.yaw);
    const r = flown(c.t, c.back);
    const over =
      c.t >= flightOf(c.back) || ray(room.world, [c.x, c.y + LOW, c.z], [fx, 0, fz], r) < r - 1e-3;
    const spentOn = c.back
      ? returns(room, d, c, p, sent.get(c) ?? men[0])
      : men.some(m => meets(room, d, c, p, m));
    if (spentOn || over) {
      d.blades = d.blades.filter(o => o !== c);
    }
  }
};

/** His body through the whirl: its way, its turn, and who is in it. */
const whirls = (room: Room, d: Duel, p: Player, men: readonly Player[], man: Player): void => {
  const { plan } = captaincyOf(room)!;
  const [q, on] = [man.state, d.t - WHIRL.warn];
  if (on >= WHIRL.ticks) {
    if (on === WHIRL.ticks) {
      const to = toward(p.state.x, p.state.z, q.x, q.z);
      [plan.from, plan.left] = [plan.turned, leftTo(plan.aim + plan.turned, to)];
    }
    plan.turned = plan.from + landed(on - WHIRL.ticks + 1, plan.left);
    return;
  }
  // Round once on the spot as he gathers speed, then at full speed.
  plan.turned += (WHIRL.spin * Math.min(1, d.t / WHIRL.warn)) / TICK_HZ;
  const to = toward(p.state.x, p.state.z, q.x, q.z);
  if (on < 0) {
    plan.way = to;
    return;
  }
  const most = WHIRL.turn / TICK_HZ;
  plan.way = norm(plan.way + Math.max(-most, Math.min(most, turn(plan.way, to))));
  for (const one of men) {
    const { state: s, info } = one;
    if (
      !s.down &&
      room.ticks >= (plan.spared.get(info.id) ?? 0) &&
      apart(p.state, s) <= WHIRL.r &&
      Math.abs(s.y - p.state.y) < RING.level &&
      sees(room, p.state, s)
    ) {
      plan.spared.set(info.id, room.ticks + WHIRL.spare);
      wound(room, p, one, WHIRL.hit, s.x - p.state.x, s.z - p.state.z);
      const d = apart(p.state, s) || 1;
      const away = [(s.x - p.state.x) / d, (s.z - p.state.z) / d] as const;
      const [dx, dz, push] = thrown(room, p, one, away, WHIRL.push);
      throwOff(p, one, WHIRL.stun, push, [dx, dz]);
    }
  }
};

/** A tick of the special he is in. */
const goes = (room: Room, d: Duel, p: Player, men: readonly Player[], man: Player): void => {
  const { plan } = captaincyOf(room)!;
  const [{ x, y, z }, q] = [p.state, man.state];
  d.t++;
  const blows = blowsOf(d.act, d.low);
  const next = blows.find(b => b >= d.t);
  // A crescent's aim is set a moment before it leaves.
  const set = d.act === SPECIAL.CRESCENT ? CRESCENT.warn - CRESCENT.set : 0;
  if (next !== undefined && d.t <= next - set) {
    plan.aim = toward(x, z, q.x, q.z);
  }
  if (next === d.t) {
    if (d.act === SPECIAL.SLAM) {
      d.rings.push(ringAt(p.state));
    } else {
      d.blades.push(crescentAt({ x, y, z }, plan.aim));
    }
  }
  if (d.act === SPECIAL.WHIRL) {
    whirls(room, d, p, men, man);
  }
  if (d.t >= lengthOf(d.act, d.low)) {
    ends(room, d);
  }
};

/** The special he starts at a man `far` metres off, `up` on a trunk or not. */
const pick = (room: Room, last: number, far: number, up: boolean): number => {
  const may = choices(last, far, up);
  return may[Math.floor(hash(room.ticks, last, 72) * may.length)] ?? SPECIAL.NONE;
};

/** What his body does this tick in a special (Room.minds): undefined out of one, his own mind's again. */
const mind = (room: Room, p: Player): Intent | undefined => {
  const { duel: d, plan } = captaincyOf(room) ?? {};
  if (spent(room, p) && plan?.who === p.info.id) {
    return { keys: 0, yaw: p.state.yaw, pitch: 0 };
  }
  if (!d?.act || plan?.who !== p.info.id) {
    return undefined;
  }
  const t = d.t + 1;
  if (d.act === SPECIAL.WHIRL) {
    const yaw = norm(plan.aim + plan.turned);
    // On the spot at the edge of his ground.
    const arena = arenaOf(room, p);
    const on =
      t > WHIRL.warn &&
      t <= WHIRL.warn + WHIRL.ticks &&
      (!arena || staysIn(arena, p.state, plan.way, 1, KEEPS.edge));
    return { keys: on ? keysFor(yaw, plan.way) : 0, yaw, pitch: 0 };
  }
  const leap = d.act === SPECIAL.SLAM ? t - SLAM.warn : Infinity;
  return { keys: leap < 0 ? KEY.CROUCH : leap < 3 ? KEY.JUMP : 0, yaw: plan.aim, pitch: 0 };
};

/**
 * One tick of his fight alone, `p`'s, his men down, against `men`, of whom he goes for `man`; `may` whether a special attack may start there,
 * `late` when one is long overdue.
 */
export const fights = (
  room: Room,
  p: Player,
  men: readonly Player[],
  man: Player,
  may: (late: boolean) => boolean,
): void => {
  const his = captaincyOf(room)!;
  const { hp, stun, swing, lock, ground, mode } = p.state;
  if (!his.duel) {
    his.duel = {
      ...{ hp, of: room.kit(p).hp, act: SPECIAL.NONE, t: 0, low: false },
      ...{ rings: [], blades: [] },
    };
    his.plan = {
      ...noPlan(),
      ...{ who: p.info.id, mark: man.info.id, struck: true },
      ...{ next: room.ticks + EVERY.first, ended: room.ticks },
    };
    room.minds.set(p.info.id, () => mind(room, p));
  }
  const [d, { plan }] = [his.duel, his];
  d.hp = hp;
  if (lock) {
    // In the hands of a glory kill: nothing of his goes on.
    [d.act, d.t, d.rings, d.blades] = [SPECIAL.NONE, 0, [], []];
    return;
  }
  rings(room, d, p, men);
  blades(room, d, p, men);
  if (p.state.down || spent(room, p)) {
    return;
  }
  if (d.act) {
    goes(room, d, p, men, man);
  } else {
    plan.struck ||= !!swing;
    const late = room.ticks >= plan.next && room.ticks >= plan.ended + EVERY.most;
    if (
      may(late) &&
      !swing &&
      !stun &&
      ground &&
      mode === MODE.GROUND &&
      !man.state.down &&
      open(room, p, man)
    ) {
      d.act = pick(
        room,
        plan.last,
        apart(p.state, man.state),
        aloft(room.world, p.state, man.state),
      );
      if (d.act) {
        [d.t, d.low, plan.last] = [0, hp <= d.of / 2, d.act];
        plan.aim = toward(p.state.x, p.state.z, man.state.x, man.state.z);
        [plan.way, plan.turned] = [plan.aim, 0];
        plan.spared.clear();
      }
    }
  }
  d.hp = p.state.hp;
};
