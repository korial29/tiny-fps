// The Jarl's fight as the snapshots tell it to what is drawn round him (raid.ts): his leap's mark
// and when he lands on it, his throw told, his howl, his cuts that fed him, each once. No GL.
import { ACT, PHASE } from '../../../shared/boss/data';
import { FEED_MAX } from '../../../shared/boss/jarl/data';
import { TICK_HZ } from '../../../shared/constants/core';
import type { PlayerState, Snapshot } from '../../../shared/types';
import { FEED, MARK } from './data';

/** What it reads of a snapshot. */
export type Told = Pick<Snapshot, 'tick' | 'over' | 'boss'> & {
  players: readonly Pick<PlayerState, 'id' | 'x' | 'y' | 'z' | 'yaw' | 'hp' | 'down'>[];
};

/** How much of the mark's clock each snapshot sets right: its fill runs on through the network's jitter. */
const PULL = 0.25;
/** The ticks a mark may have left as it goes and still be landed on: the snapshots' step, one of them lost. */
const LAST = 7;

/** A streak from the red it was cut from; `at` when, none before. */
export interface Fed {
  x: number;
  y: number;
  z: number;
  at: number;
  n: number;
}

export const createTrack = () => {
  let seen: Told | undefined;
  let fed = 0;
  let cuts = 0;
  const hp = new Int16Array(256);
  const T = {
    /** The mark: `on` it is told, `over` its whole time and `due` when he lands, s on the drawn clock. */
    mark: { on: false, x: 0, z: 0, t: 0, over: 1, due: 0 },
    /** The mark he is about to touch, its time run out at `since`; Infinity with none. */
    lands: { x: 0, z: 0, since: Infinity },
    /** His throw told: his place, his way, when it began. */
    throws: { on: false, x: 0, y: 0, z: 0, yaw: 0, since: 0 },
    /** His last howl: where and when. */
    howl: { x: 0, z: 0, at: -Infinity },
    feeds: Array.from({ length: FEED.slots }, (): Fed => ({
      x: 0,
      y: 0,
      z: 0,
      at: -Infinity,
      n: 0,
    })),
    act: -1,
    /** Reads `s`, him being `id`, at `now` (s): true the first time it sees it. */
    see(s: Told | undefined, id: number | undefined, now: number): boolean {
      const b = s?.boss;
      if (!s || !b?.jarl || s.over) {
        [T.mark.on, T.throws.on, T.act, T.lands.since, seen, fed] = [
          ...([false, false, -1, Infinity] as const),
          ...([undefined, 0] as const),
        ];
        return false;
      }
      if (s === seen) {
        return false;
      }
      const first = !seen;
      seen = s;
      let him: Told['players'][number] | undefined;
      for (const p of s.players) {
        him = p.id === id ? p : him;
      }
      const { mark: m, throws, howl, lands } = T;
      const told = b.jarl.mark;
      if (m.on && (!told || told.x !== m.x || told.z !== m.z)) {
        // It goes as he lands, or earlier with his act: then nobody comes down on it.
        if (m.t <= LAST && b.act !== ACT.KNEEL && b.act !== ACT.BROKEN) {
          [lands.x, lands.z, lands.since] = [m.x, m.z, now];
        }
        m.on = false;
      }
      if (told) {
        const due = now + told.t / TICK_HZ;
        if (!m.on) {
          [m.on, m.x, m.z, m.over, m.due] = [true, told.x, told.z, told.t / TICK_HZ || 1, due];
        }
        m.t = told.t;
        m.due += (due - m.due) * PULL;
      }
      if (him) {
        const wind = b.act === ACT.THROW_WIND;
        if (wind) {
          throws.since = throws.on ? throws.since : now;
          [throws.x, throws.y, throws.z, throws.yaw] = [him.x, him.y, him.z, him.yaw];
        }
        throws.on = wind;
        if (b.act === ACT.HOWL && T.act !== ACT.HOWL && !first) {
          [howl.x, howl.z, howl.at] = [him.x, him.z, now];
        }
        if (b.phase === PHASE.RAGE && !first && b.jarl.fed > fed && fed < FEED_MAX) {
          bled(s, him, now);
        }
      }
      for (const p of s.players) {
        hp[p.id & 255] = p.down ? 0 : p.hp;
      }
      fed = b.jarl.fed;
      T.act = b.act;
      return true;
    },
  };

  /** A streak from each red near `him` whose health went down; from the nearest, should none have. */
  const bled = (s: Told, him: Told['players'][number], now: number): void => {
    let [near, best, some] = [undefined as Told['players'][number] | undefined, Infinity, false];
    for (const p of s.players) {
      const d = Math.hypot(p.x - him.x, p.z - him.z);
      if (p.id === him.id || d > FEED.within) {
        continue;
      }
      if (d < best) {
        [near, best] = [p, d];
      }
      if ((p.down ? 0 : p.hp) < hp[p.id & 255]) {
        some = true;
        streak(p, now);
      }
    }
    if (!some && near) {
      streak(near, now);
    }
  };
  const streak = (p: Told['players'][number], now: number): void => {
    const f = T.feeds[cuts % FEED.slots];
    [f.x, f.y, f.z, f.at, f.n] = [p.x, p.y + FEED.chest, p.z, now, cuts++];
  };
  return T;
};
export type Track = ReturnType<typeof createTrack>;

/** How far the mark's time has run at `now`, 0 as it is told to 1 as he lands. */
export const ran = (m: Track['mark'], now: number): number =>
  Math.min(1, Math.max(0, 1 - (m.due - now) / m.over));

/** Whether he touches the sand now, `ground` his feet as drawn: at once as they do, or once he has waited long enough. */
export const touches = (l: Track['lands'], ground: boolean, now: number): boolean =>
  now - l.since >= (ground ? 0.03 : MARK.waits);
