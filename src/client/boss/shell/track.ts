// The shell as the snapshots tell it (Snapshot.boss): the smooth tick his stones and his balls are
// placed at, how far his act has run, the stones that broke since the last one, each once, and the
// balls' flights through the hall (shared/boss/flights.ts), so that a wall stops the drawn ball where it stops the
// room's. Outside his last phase it keeps nothing and works nothing out. No DOM, no GL.
import { GATHER, RISE } from '../../../shared/boss/acts';
import { ACT, PHASE } from '../../../shared/boss/data';
import { flight, fly } from '../../../shared/boss/flights';
import type { Flight } from '../../../shared/boss/flights';
import { BURST, bornAt } from '../../../shared/boss/orbs';
import { STONES, WHOLE } from '../../../shared/boss/stones';
import { TICK_HZ } from '../../../shared/constants/core';
import { BURSTS_MAX } from '../../../shared/protocol/boss';
import type { Snapshot } from '../../../shared/types';
import type { World } from '../../../shared/world';
import { BALL } from './data';

/** What the shell reads of a snapshot. */
export type Told = Pick<Snapshot, 'tick' | 'over' | 'boss'>;

type Point = readonly [number, number, number];

/** The snapshots' tick is a u16. */
const WRAP = 0x10000;
/** `a` ticks after `b` on the clock that wraps: -32768 to 32768. */
export const since = (a: number, b: number): number => {
  const d = (((a - b) % WRAP) + WRAP) % WRAP;
  return d > WRAP / 2 ? d - WRAP : d;
};

/** How much of its lag each snapshot takes off the clock; past JUMP ticks of it, all; and how far it runs on past the last snapshot. */
const [PULL, JUMP, LEAD] = [0.12, 20, 12];

/** A burst in the hall as it is drawn: `gone` the tick the host took it back at, with balls still up. */
export interface Thrown {
  f: Flight | undefined;
  born: number;
  gone: number;
}

export const createTrack = (world: World, arena: Point) => {
  let seen: number | undefined;
  let last = 0;
  const T = {
    /** Whether his last phase is on: nothing else here means anything when it is not. */
    on: false,
    /** The snapshots' tick, smooth. */
    clock: 0,
    /** What he does (ACT), and the tick it ends at. */
    act: ACT.FIGHT as number,
    ends: 0,
    /** The stones in place. */
    stones: 0,
    /** The tick each stone broke at, -1 while it stands or if it went unseen; and whether it went with all the rest, at the empty bar. */
    broke: new Array<number>(STONES).fill(-1),
    blown: new Array<boolean>(STONES).fill(false),
    /** The bursts in the hall, in slots kept for the match. */
    thrown: Array.from({ length: BURSTS_MAX }, (): Thrown => ({ f: undefined, born: 0, gone: -1 })),
    /** The tick the last shove was told at, -1 with none. */
    pushed: -1,
    /** The ticks left of his act. */
    left: (): number => Math.max(0, since(T.ends, T.clock)),
    /** Ticks into his RISE; past it, RISE. */
    risen: (): number => (T.act === ACT.RISE ? Math.max(0, RISE - T.left()) : RISE),
    /** Ticks into GATHER, -1 out of it. */
    gathered: (): number => (T.act === ACT.GATHER ? Math.max(0, GATHER - T.left()) : -1),
    /** Reads `s` at `now` (s, the drawn clock): once each, the clock on each frame. Whether his last phase is on. */
    see(s: Told | undefined, now: number): boolean {
      const b = s?.boss;
      if (!s || !b || b.phase !== PHASE.SHELL) {
        if (T.on) {
          [T.on, T.stones, T.pushed, seen] = [false, 0, -1, undefined];
          T.broke.fill(-1);
          T.thrown.forEach(h => (h.f = undefined));
        }
        return false;
      }
      const fresh = seen === undefined;
      if (fresh) {
        [T.on, T.clock, T.stones] = [true, s.tick, b.stones];
      } else {
        // On with the frame's time, never far past what the host told: a pause holds it.
        const on = Math.max(0, now - last) * TICK_HZ;
        T.clock += Math.max(0, Math.min(on, LEAD - since(T.clock, seen!)));
      }
      last = now;
      if (s.tick !== seen) {
        seen = s.tick;
        const lag = since(s.tick, T.clock);
        T.clock += Math.abs(lag) > JUMP ? lag : lag * PULL;
        T.clock = ((T.clock % WRAP) + WRAP) % WRAP;
        read(b, s.tick, fresh, s.over);
      }
      for (const h of T.thrown) {
        if (h.f && h.gone >= 0 && since(T.clock, h.gone) > BALL.pop) {
          h.f = undefined;
        }
        if (h.f && h.f.burst.kind !== BURST.PUSH) {
          fly(world, h.f, Math.max(0, since(T.clock, h.born)), arena);
        }
      }
      return true;
    },
  };

  const read = (b: NonNullable<Told['boss']>, tick: number, fresh: boolean, over: boolean) => {
    // The wire rounds his act's time up (protocol/boss.ts T_STEP): the soonest end told is the true one.
    const ends = tick + b.t;
    if (fresh || b.act !== T.act || since(ends, T.ends) < 0 || since(ends, T.ends) > JUMP) {
      T.ends = ends;
    }
    T.act = b.act;
    const lost = T.stones & ~b.stones;
    if (b.stones === WHOLE && T.stones !== WHOLE) {
      // A new shell.
      T.broke.fill(-1);
    }
    T.stones = b.stones;
    if (lost) {
      for (let k = 0; k < STONES; k++) {
        if (lost & (1 << k)) {
          T.broke[k] = T.clock;
          // At the empty bar what is left goes at once.
          T.blown[k] = b.act === ACT.BROKEN;
        }
      }
    }
    let told = 0;
    for (const q of over ? [] : b.bursts) {
      const born = bornAt(tick, q);
      let i = T.thrown.findIndex(
        h => h.f && h.born === born && h.f.burst.kind === q.kind && h.f.burst.seed === q.seed,
      );
      if (i < 0) {
        // A free slot, else one whose balls are only bursting.
        i = T.thrown.findIndex(h => !h.f);
        i = i < 0 ? T.thrown.findIndex((_, j) => !(told & (1 << j))) : i;
        Object.assign(T.thrown[i], { f: flight(q), born, gone: -1 });
        if (q.kind === BURST.PUSH) {
          T.pushed = born;
        }
      }
      told |= 1 << i;
    }
    T.thrown.forEach((h, i) => {
      if (h.f && !(told & (1 << i)) && h.gone < 0) {
        h.gone = T.clock;
      }
    });
  };
  return T;
};

export type Track = ReturnType<typeof createTrack>;
