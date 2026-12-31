// The chief of the guards as he fights alone (docs/CAVES.md "The chief"): his health for the bar, the special attack he is in and
// what it has left on the ground, as the snapshots carry them: whoever comes in the middle of it has all of it. Pure: the
// room hits with it (room/caves/specials.ts), the page draws and sounds with it.
import { ringLife } from '../../boss/dread/ring';
import { cm, crosses } from '../../boss/kaze/gales';
import { yawOff, yawOn } from '../../boss/orbs';
import { TICK_HZ } from '../../constants/core';
import type { Ring } from '../../types';
import { CRESCENT, RING, SLAM, SPECIAL, WHIRL } from './data';

/** A blade of light in flight, thrown from (x, y, z), a place on the ground, along `yaw`, `t` ticks ago; `back`, a parry's: it goes for him. */
export interface Crescent extends Ring {
  yaw: number;
  back: boolean;
}

export interface Duel {
  /** His health, and what he had. */
  hp: number;
  of: number;
  /** SPECIAL, and the ticks since it started (data.ts has its moments); 0 out of one. */
  act: number;
  t: number;
  /** Below half his health: a second ring, a second crescent. */
  low: boolean;
  rings: Ring[];
  blades: Crescent[];
}

/** The host's own: whose it is, an id; the special before, the tick of the next, the last one's end, whether he has struck a plain blow since and is on his way back to his place; his aim, his way, his turn, and until when his whirl spares him. */
export const noPlan = () => ({
  ...{ who: -1, last: SPECIAL.NONE as number, next: 0, ended: 0, struck: false, away: false },
  ...{ aim: 0, way: 0, turned: 0, from: 0, left: 0 },
  /** Whom he goes for, an id, where there are several (the palace); until when his whirl spares each man, by id. */
  mark: -1,
  spared: new Map<number, number>(),
});

/**
 * What a room keeps of him, wherever he is met: in the caves (caves/match.ts Caves) and, the user, 2026-12-31, in the Dictator's palace
 * (boss/match.ts Throne.captain).
 */
export interface Captaincy {
  /** The ticks until which nothing makes him stumble, a parry of his attack has him open, and the last block of his was told at. */
  chief: { firm: number; open: number; told: number };
  /** His fight alone, as the snapshots have it, and what he means to do next (room/chief/specials.ts); none while he hangs back or is not there. */
  duel?: Duel;
  plan: ReturnType<typeof noPlan>;
}
export const captaincy = (): Captaincy => ({
  chief: { firm: 0, open: 0, told: 0 },
  plan: noPlan(),
});

/** The specials that reach a man `far` metres off, `aloft` on a trunk or not, never the `last` one again: none at times. */
export const choices = (last: number, far: number, aloft = false): number[] =>
  [
    // The ring and the crescent go by under one who is up on something.
    !aloft && far <= SLAM.far && SPECIAL.SLAM,
    !aloft && far >= CRESCENT.near && far <= CRESCENT.far && SPECIAL.CRESCENT,
    far <= WHIRL.far && SPECIAL.WHIRL,
  ].filter((k): k is 1 | 2 | 3 => !!k && k !== last);

/** What is left to turn, on the same way round, for a chief looking along `yaw` as his whirl is over to face `to`; radians. */
export const leftTo = (yaw: number, to: number): number => {
  const round = 2 * Math.PI;
  const off = (to - yaw + WHIRL.short) % round;
  return (off < 0 ? off + round : off) - WHIRL.short;
};
/** How much of `left` he has turned `n` ticks after his whirl: on from its own speed, never faster, then still. */
export const landed = (n: number, left: number): number => {
  const u = Math.min(1, Math.max(0, n / WHIRL.lands));
  const run = (WHIRL.spin * WHIRL.lands) / TICK_HZ;
  return run * u * (1 - u) * (1 - u) + left * u * u * (3 - 2 * u);
};

/** Ticks each lasts in all. */
export const lengthOf = (act: number, low: boolean): number =>
  act === SPECIAL.SLAM
    ? SLAM.strike + (low ? SLAM.gap : 0) + SLAM.after
    : act === SPECIAL.CRESCENT
      ? CRESCENT.warn + (low ? CRESCENT.gap : 0) + CRESCENT.after
      : act === SPECIAL.WHIRL
        ? WHIRL.warn + WHIRL.ticks + WHIRL.after
        : 0;

/** The tick from which he is open, in each: nothing more comes. */
export const opensAt = (act: number, low: boolean): number =>
  lengthOf(act, low) - ([0, SLAM.after, CRESCENT.after, WHIRL.after][act] ?? 0);

/** Whether he is in one and not yet open after it. */
export const busy = (d: Pick<Duel, 'act' | 't' | 'low'> | undefined): boolean =>
  !!d?.act && d.t < opensAt(d.act, d.low);

/** The blows of the special `act`, ticks from its start: a ring or a crescent leaves at each. */
export const blowsOf = (act: number, low: boolean): number[] => {
  const [at, gap] =
    act === SPECIAL.SLAM
      ? [SLAM.strike, SLAM.gap]
      : act === SPECIAL.CRESCENT
        ? [CRESCENT.warn, CRESCENT.gap]
        : [];
  return at === undefined ? [] : low ? [at, at + gap!] : [at];
};

export const RING_TICKS = ringLife(RING);

/** A place as the snapshots have it: the room plays by it too. */
const placed = ({ x, y, z }: Omit<Ring, 't'>) => ({ x: cm(x), y: cm(y), z: cm(z), t: 0 });
export const ringAt = (from: Omit<Ring, 't'>): Ring => placed(from);
export const crescentAt = (from: Omit<Ring, 't'>, yaw: number, back = false): Crescent => ({
  ...placed(from),
  yaw: yawOff(yawOn(yaw)),
  back,
});

/** How far a crescent is from where it was thrown, `t` ticks after (any fraction); how long it flies. */
export const flown = (t: number, back: boolean): number =>
  (CRESCENT.v * (back ? CRESCENT.back : 1) * t) / TICK_HZ;
export const flightOf = (back: boolean): number =>
  Math.ceil((CRESCENT.range * TICK_HZ) / (CRESCENT.v * (back ? CRESCENT.back : 1)));

/** Whether the crescent `c` meets a body whose feet are at (x, y, z): not over it, nor aside. No wall here. */
export const cuts = (c: Crescent, { x, y, z }: { x: number; y: number; z: number }): boolean =>
  y < c.y + CRESCENT.h &&
  y > c.y - RING.level &&
  crosses(c.yaw, flown(c.t, c.back), CRESCENT.half, x - c.x, z - c.z);
