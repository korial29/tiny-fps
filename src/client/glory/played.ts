// The fists' glory kill as everyone but its killer sees it (the user, 2026-12-26): the same move as in
// his eyes (glory.ts), picked by the kill's own seed, so every client plays the same one with nothing
// on the wire. A runner of either of the two (soldier/) keeps a Played: its clock, smoothed between
// the snapshots and running on past the kill, and where it stands. Pure, no DOM.
import { EXEC } from '../../shared/constants/health';
import { TICK_HZ } from '../../shared/constants/core';
import { clamp } from '../../shared/maths/clamp';
import type { PlayerState } from '../../shared/types';
import { isBoss, nearer, standIn } from './boss/marks';
import type { Marks } from './boss/marks';
import { add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, axis, mul, rest, solve, turn } from '../rig';
import type { Pose, Quat } from '../rig';
import type { Lash } from '../xeno/tail';
import { drift, fateOf } from '../xeno/feast/flex';
import { KILL, LED, LOOSE, SEEN, SPIT } from './data';
import { blended, figure, spot, way } from './figure';
import type { Stage } from './figure';
import { holding } from './grip';
import { armOf, armed, pick, pickBoss } from './moves';
import { wield } from './hilt';
import { thrown } from './room';
import type { Room } from './room';
import { nearing } from './boss/lean';
import { kinOf, longOf, run, seenBlades } from './steel';
import type { Hold } from './steel';
import { at, over } from './track';
import { carried, clutch, headOf, headless, since } from './trophy';
import { stageOn } from './stage';
import type { Held } from './trophy';
import type { Move } from './types';

export interface Played {
  move: Move;
  fate: number;
  /** Ticks into the lock, and on past it. */
  e: number;
  /** The foe's feet and the way to him, followed through the lock (stage.ts). */
  g: Stage;
  /** This body is the killer's, and the id of the other of the two. */
  killer: boolean;
  other: number;
  /** The foe's skeleton (Pose.rest), for where the killer's limbs meet him. */
  bones?: Vec3[];
  /** Where the foe's joints are drawn, if not there. */
  drawn?: Drawn;
  /** Where a boss is struck, as he was last drawn (Move.boss). */
  marks?: () => Marks | undefined;
  /** How thick a helmet the foe wears, metres (trophy.ts helmOf()). */
  helm: number;
  /** Of the way the move throws him (Move.fly), how much the map leaves him, 0 to 1. */
  room: number;
  /** The pose he was last drawn in when the lock found him. */
  was?: Pose;
  /** Where he stood at the kill, and how far he has gone from there: he is free to walk. */
  from?: Vec3;
  gone: Vec3;
  /** How far the killer is back in his own pose after it, 0 to 1. */
  out: number;
  /** Where the foe's lips were, his head turned so, as his cigar left them (Move.spits). */
  lips?: { at: Vec3; q: Quat };
  /** The drops each spurt has let out. */
  shed: number[];
  /** The foe's head off his body, on the kill's tick (Move.trophy); and the tick its killer let go of it, on its foe's side. */
  head?: Held;
  dropped?: number;
  /** The lock let go of before the kill: ticks since. */
  cut?: number;
}

/** The move of the execution of `foe` by `by`, a `hunter` or not, if it is one of these for what he has in hand. */
export const moveOf = (
  by: PlayerState,
  foe: PlayerState,
  hunter = false,
  sabre = false,
): Move | undefined =>
  by.exec === EXEC.KILLER && by.lock && !foe.shrine
    ? isBoss(foe)
      ? pickBoss(armOf(by, hunter, sabre))
      : pick(fateOf(by.id, foe.id, by.hits), undefined, armOf(by, hunter, sabre))
    : undefined;

/**
 * `k` a frame of `dt` seconds later for the body of `p`, `find` giving the other of the two, `last` his pose as last drawn:
 * started by the lock, let go of with it, and over once the killer is back in his own pose, or the
 * foe up again.
 */
export const played = (
  k: Played | undefined,
  p: PlayerState,
  find: (id: number) => PlayerState | undefined,
  dt: number,
  bones?: (id: number) => Vec3[],
  last?: Pose,
  drawn?: (id: number) => Drawn | undefined,
  hunter: (id: number) => boolean = () => false,
  room: Room = () => 1,
  helm: (id: number) => number = () => 0,
  /** Whose blade is the marine's sabre. */
  sabre: (p: PlayerState) => boolean = () => false,
  marks?: (id: number) => Marks | undefined,
): Played | undefined => {
  // The lock let go of, the other one is no longer named.
  const foe = find((p.lock ? p.foe : k?.other) ?? -1);
  if (p.exec && p.lock && !p.down && foe) {
    const e = EXEC.TICKS - p.lock;
    const killer = p.exec === EXEC.KILLER;
    const [by, on] = killer ? [p, foe] : [foe, p];
    if (!killer && isBoss(p)) {
      // His own act has him.
      return undefined;
    }
    if (k && !k.from && k.cut === undefined) {
      // The snapshots bring every second tick: smoothed.
      k.e = Math.abs(k.e - e) > 6 ? e : Math.min(Math.max(k.e + dt * TICK_HZ, e - 1), e + 1);
      const g = stageOn(by, nearer(by, on), k.g);
      if (g !== k.g) {
        [k.g, k.room] = [g, thrown(k.move, g, room)];
      }
      return k;
    }
    const move = moveOf(by, on, hunter(by.id), sabre(by));
    const g = stageOn(by, nearer(by, on));
    return (
      move && {
        move,
        fate: fateOf(by.id, on.id, by.hits),
        e,
        g,
        helm: killer ? helm(foe.id) : 0,
        room: thrown(move, g, room),
        killer,
        other: foe.id,
        bones: killer ? bones?.(foe.id) : undefined,
        drawn: killer ? drawn?.(foe.id) : undefined,
        marks: move.boss && (() => marks?.(foe.id)),
        gone: [0, 0, 0],
        out: 0,
        shed: [],
        was: last && e < SEEN.FRESH ? { ...last, rot: [...last.rot] } : undefined,
      }
    );
  }
  if (!k) {
    return undefined;
  }
  const dead = !!(k.killer ? foe : p)?.down;
  const on =
    k.cut === undefined &&
    !(k.killer && p.down) &&
    (!!k.from || k.e >= KILL - (dead ? LED.LATE : 3));
  if (!on) {
    // Let go of, or the killer put down: back in his own body, or limp from where he is (ragdoll/).
    k.cut = (k.cut ?? 0) + dt * TICK_HZ;
    return k.cut > LED.CUT ? undefined : k;
  }
  k.e = Math.max(k.e, KILL - 3) + dt * TICK_HZ;
  const by = k.killer ? p : foe;
  k.from ??= by && [by.x, by.y, by.z];
  if (by && k.from) {
    k.gone = since(by, k.from);
  }
  const walks = !!by && Math.hypot(by.vx, by.vz) > SEEN.WALK;
  if (!k.killer) {
    if (k.move.trophy && lets(k, by, walks)) {
      k.dropped ??= k.e;
    }
    return p.down || k.e < KILL + SEEN.WAIT ? k : undefined;
  }
  if (k.out > 0 || k.e > (walks ? KILL + SEEN.LEAVE : (k.move.stay ?? KILL + SEEN.STAY))) {
    k.out += (dt * TICK_HZ) / (walks ? SEEN.QUICK : SEEN.SLOW);
  }
  return k.out >= 1 ? undefined : k;
};

/** Whether the killer `by` lets go of his trophy at `e`: its time is up, or he walks off, falls or puts his weapon away. */
export const lets = (
  { move, e }: Pick<Played, 'move' | 'e'>,
  by: PlayerState | undefined,
  walks: boolean,
): boolean =>
  e >= move.trophy!.drop || !by || !!by.down || !by.wield || (walks && e > KILL + SEEN.LEAVE);

/**
 * Where the head cut off the foe `k` hangs in his killer's hand, his body's own pose being `own` and his
 * joints `drawn` elsewhere than the runner's or not; none once it is let go of, or in any other move.
 */
export const trophyAt = (k: Played | undefined, own: Pose, drawn?: Drawn): Held | undefined => {
  if (!k || k.killer || !k.move.trophy || !k.from || k.cut !== undefined || k.dropped) {
    return undefined;
  }
  k.head ??= headOf(foeLaid(own, { ...k, e: KILL }, 1, !!drawn), drawn);
  return carried(k.move, k.e, k.g, k.head, k.gone);
};

/**
 * Whether the body of `k` keeps its head, its neck broken or not (Move.snapped, whole): the host tells
 * every kill of the fists as a head burst, and the seed that picks the move is known here alone.
 */
export const keeps = (k: Played | undefined): boolean =>
  !!k && !k.killer && k.cut === undefined && (!!k.move.whole || k.move.snapped !== undefined);

/** From the tick his neck breaks, or his kill where it is whole: he stares, and his cigar is gone. */
export const snapped = (k: Played | undefined): boolean =>
  keeps(k) && k!.e >= (k!.move.snapped ?? EXEC.TICKS);

/** The cigar is out of the mouth of the foe of `k`: spat (Move.spits) or his head snapped. */
export const spat = (k: Played | undefined): boolean =>
  snapped(k) || (!!k && !k.killer && k.cut === undefined && k.e >= (k.move.spits ?? Infinity));
/**
 * While the cigar of the foe of `k` falls: the place and the turn of a head that would hold it there; his own is at
 * `at`, turned by `q`.
 */
export const falling = (k: Played | undefined, at: Vec3, q: Quat): [Vec3, Quat] | undefined => {
  const t = k && spat(k) && k.move.spits !== undefined ? (k.e - k.move.spits) / TICK_HZ : -1;
  if (t < 0 || t > SPIT.gone) {
    return undefined;
  }
  // From where his lips were as it left them, not with his head on.
  const from = (k!.lips ??= { at: add(at, turn(q, SPIT.lips)), q: [...q] });
  const [x, y, z] = turn(from.q, SPIT.way);
  const rot = mul(axis(unit(turn(from.q, SPIT.about)), SPIT.spin * t), from.q);
  const spot = add(from.at, [x * t, y * t - 0.5 * SPIT.pull * t * t, z * t]);
  return [sub(spot, turn(rot, SPIT.lips)), rot];
};

/** `k` is its killer's, whose weapon stays in his hand: the host's own cuts are not drawn over the move. */
export const wielding = (k: Played | undefined): boolean => !!k?.killer && armed(k.move);

/** How far the foe of `k` cries out, 0 to 1. */
export const crying = (k: Played | undefined): number =>
  k && !k.killer && k.cut === undefined && k.move.cry ? at(k.move.cry, k.e)[0] : 0;

/** By how much the body is the move's. */
export const share = (k: Played): number =>
  over(k.killer ? LED.IN : LED.FOE, k.e) *
  (1 - over([0, 1], k.out)) *
  (k.cut === undefined ? 1 : 1 - over([0, LED.CUT], k.cut));

/**
 * What the move comes in over: the pose the lock found him in, on his place, since his own drops his
 * weapon's hold and his stance at once.
 */
export const before = (own: Pose, k: Played): Pose =>
  k.was && k.cut === undefined && k.e < (k.killer ? LED.IN : LED.FOE)[1]
    ? { ...k.was, at: own.at, yaw: own.yaw }
    : own;

/** The foe's own pose with the move's laid over it, `tall` where he is drawn on a Hunter's bones. */
export const foeLaid = (
  own: Pose,
  { move, g, e, fate, room }: Pick<Played, 'move' | 'fate' | 'e' | 'g' | 'room'>,
  w: number,
  tall = false,
): Pose => {
  const o = move.fly ? add(own.at, way(g, [0, at(move.fly, e)[0] * room, 0])) : own.at;
  return blended(
    own,
    figure(move.foe!, Math.min(e, LED.LIES), { ...g, o }, own, fate, { back: true, tall }),
    w,
  );
};

/** Where a pose's joints are drawn, when they are not the runner's: the Hunter's longer bones under his turns. */
export type Drawn = (s: ReturnType<typeof solve>, q: Pose) => Vec3[];

/** By how much the sabre lies on the slant of the hand of the killer of `k` (types.ts Hilt.lean). */
export const leaning = (k: Played | undefined): number =>
  k?.killer && k.move.hilt?.lean ? at(k.move.hilt.lean, k.e)[0] * share(k) : 0;

/** How long the blades of a killer's move are, to what they are in a fight. */
export const slid = (k: Played): number => longOf(k.move, k.e, kinOf(k.bones, !!k.drawn));

/** The foe as the killer of `k` meets him: his joints as drawn and their turns, and the runner's under them; a boss's places (boss/marks.ts). */
const foeOf = (k: Played): { his: Vec3[]; rot: Quat[]; like: Vec3[] } => {
  const { move, e, g, bones, drawn } = k;
  if (move.boss) {
    const { pos, rot } = k.marks?.() ?? standIn(g);
    return { his: pos, rot, like: pos };
  }
  const base = rest(g.o, g.yaw + Math.PI);
  const laid = foeLaid(bones ? { ...base, rest: bones } : base, k, 1, !!drawn);
  const { pos, rot } = solve(laid);
  const his = [...(drawn?.({ pos, rot }, laid) ?? pos)];
  if (headless(move, e)) {
    // It is in his hand, no longer on the body.
    k.head ??= headOf(foeLaid(laid, { ...k, e: KILL }, 1, !!drawn), drawn);
    const off = carried(move, e, g, k.head, k.gone);
    [his[J.HEAD], rot[J.HEAD]] = [off.at, off.q];
  }
  return { his, rot, like: pos };
};

/** The pose `now` of the body of one of the two, with the move's over it, his own joints `drawn` there. */
export const seen = (now: Pose, k: Played, drawn?: Drawn): Pose => {
  const w = share(k);
  const own = before(now, k);
  if (w <= 0) {
    return own;
  }
  if (!k.killer) {
    return foeLaid(own, k, w, !!drawn);
  }
  const { move, fate, e, g } = k;
  const { his, rot, like } = foeOf(k);
  // The kick's blows keep the spots they had, and so do a move's that stands off a taller foe (Move.taller).
  const size = move.follow && !move.taller ? larger(his, like) : 1;
  // His feet stay where they stood until he goes.
  const stage = { ...g, o: add(g.o, k.gone) };
  const meets = move.touches.filter(t => at(t.on, e)[0] > 0);
  /** What each limb that meets the foe is sent past its spot by, for his own bones to be there. */
  const past = meets.map((): Vec3 => [0, 0, 0]);
  const kin = kinOf(k.bones, !!k.drawn);
  const grasp = clutch(move, e, { pos: his, rot, kin }, k.helm);
  const wide: Vec3 = [0, 0, 0];
  /** On a boss, what his hips go to him by for his arms to reach. */
  let lean: Vec3 | undefined;
  const pose = (arm?: Hold, left?: Hold) =>
    figure({ ...move.killer, ...move.outside }, e, stage, own, fate, {
      back: false,
      shift:
        lean ?? (k.drawn && move.follow && move.taller?.hips.map(c => c * at(move.follow!, e)[0])),
      held: root => {
        if ((arm && root === J.ARM_R) || (left && root === J.ARM_L)) {
          return root === J.ARM_R ? arm : left;
        }
        if (grasp && root === J.ARM_L) {
          return [add(grasp[0], wide), ...grasp.slice(1)] as unknown as Hold;
        }
        const i = meets.findIndex(t => t.limb === root);
        const t = meets[i];
        if (!t) {
          return undefined;
        }
        const [to, hand] = holding(t, e, g, { pos: his, rot, kin }, size);
        return [add(to, past[i]), at(t.on, e)[0], undefined, undefined, hand];
      },
    });
  let q = pose();
  if (move.boss && meets.length) {
    const sent = meets.map(t => ({
      limb: t.limb,
      to: holding(t, e, g, { pos: his, rot, kin }, size)[0],
      share: at(t.on, e)[0],
    }));
    lean = nearing(solve(q).pos, sent, g);
    q = pose();
  }
  for (let n = 0; drawn && (meets.length || grasp) && n < SEEN.PASSES; n++) {
    const got = drawn(solve(q), q);
    grasp?.[0].forEach((c, i) => (wide[i] += (c - got[J.HAND_L][i]) * grasp[1]));
    meets.forEach((t, i) => {
      // Of the runner's hand or foot sent there, only its share goes to the foe: the same of the gap.
      const gap = sub(holding(t, e, g, { pos: his, rot, kin }, size)[0], got[t.limb + 2]);
      past[i] = add(past[i], gap.map(c => c * at(t.on, e)[0]) as Vec3);
    });
    q = pose();
  }
  const foe = () => ({ pos: his, rot, kin });
  if (move.hilt) {
    q = wield(move, e, stage, foe, pose);
  } else if (move.steel) {
    q = run(
      move,
      e,
      foe,
      pose,
      p => {
        const s = solve(p);
        return { own: s, shown: { pos: drawn?.(s, p) ?? s.pos, rot: s.rot } };
      },
      seenBlades,
      g,
    );
  }
  return blended(own, q, w);
};

/**
 * The tail's pose `lash` of a xeno foe: once killed it comes down on the floor and curls along it to
 * his side, whichever way he lies, never through it.
 */
export const trail = (lash: Lash, k: Played | undefined): Lash => {
  const w = k && !k.killer && k.from ? over(SEEN.LIMP, k.e - KILL) : 0;
  if (!k || w <= 0) {
    return lash;
  }
  const to = (k.move.trail ?? SEEN.TRAIL).map((c, i) => {
    const from = lash[i] ?? 0;
    return from + (c - from) * w;
  });
  return [...to, k.g.o[1]] as unknown as Lash;
};

/** How much larger than a man's a foe drawn at `his` is, on the runner's joints `own`: by his shin's length. */
export const larger = (his: readonly Vec3[], own: readonly Vec3[]): number => {
  const long = (p: readonly Vec3[]) => Math.hypot(...sub(p[J.SHIN_L], p[J.THIGH_L]));
  return long(his) / long(own);
};

/** Drops of blood thrown out of a place, as the tracer's (beams/). */
export type Gore = (at: Vec3, n: number, speed: number, dir: Vec3, near?: number) => void;

/**
 * The move's blood since the last call, out of the foe's joints as drawn (`pos`): in his killer's
 * eyes, or as the others see it (`far`), out of his head and thrown as wide as they need to see it.
 */
export const spurt = (
  k: Pick<Played, 'fate' | 'e' | 'g' | 'from' | 'shed'> & { move: Pick<Move, 'spurts'> },
  pos: () => readonly Vec3[],
  gore: Gore,
  far = false,
) => {
  const { move, fate, e, g, from, shed } = k;
  move.spurts.forEach((s, i) => {
    // The kill's own wait for it: the ticks run a little ahead of the snapshots.
    if (e < s.at || (s.at >= KILL && !from)) {
      return;
    }
    const due = Math.round(s.drops * clamp((e - s.at + 1) / s.over, 0, 1));
    const wide = far ? SEEN.WIDE[s.joint === undefined ? 0 : 1] : 1;
    for (let n = shed[i] ?? 0; n < due; n += LOOSE.clot) {
      const u = n / s.drops;
      const off = s.path[0].map((a, c) => a + (s.path[1][c] - a) * u) as Vec3;
      // No two clots go the same way.
      const by = wide * (1 + 0.45 * drift(7 * n, fate, 70 + i));
      const out =
        s.joint !== undefined
          ? add(pos()[s.joint], way(g, off))
          : far
            ? pos()[SEEN.HEAD]
            : spot(g, off);
      gore(
        out,
        Math.min(LOOSE.clot, due - n),
        s.scatter * wide,
        way(
          g,
          s.way.map(c => c * by),
        ),
        far || !s.near
          ? undefined
          : s.near[0] + (s.near[1] - s.near[0]) * drift(5 * n, fate, 80 + i) ** 2,
      );
    }
    shed[i] = due;
  });
};
