// The Dreadnought's fight as the snapshots tell it to what is drawn round it (battle.ts): its act and since when, its
// line run on between two of them, the missiles told and those that struck, the rings of its fist, the hits it takes,
// its end. No GL.
import { ACT, PHASE } from '../../../shared/boss/data';
import { BEAM, HEAT_MAX, MISSILES } from '../../../shared/boss/dread/data';
import { TICK_HZ } from '../../../shared/constants/core';
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState, Snapshot } from '../../../shared/types';
import { LAUNCH } from '../../dread/data/pace';
import { BLOWS } from '../beats';
import { LASER, RING } from './data';

/** What it reads of a snapshot. */
export type Told = Pick<Snapshot, 'tick' | 'over' | 'boss'> & {
  players: readonly Pick<
    PlayerState,
    'id' | 'x' | 'y' | 'z' | 'yaw' | 'hp' | 'down' | 'exec' | 'lock'
  >[];
};

/** How much of a clock each snapshot sets right: it runs on through the network's jitter. */
const PULL = 0.25;
/** Seconds a mark may have left as it goes and still have been struck: the snapshots' step, two of them lost. */
const LAST = 0.12;
/** Marks kept: a salvo, and the one before it. */
const SLOTS = 2 * MISSILES.n;

/** A missile: its mark, when it strikes, the k-th of its salvo; `on` it is told, `fell` when it struck, `rose` it has left its rack, there. */
export interface Shell {
  on: boolean;
  x: number;
  y: number;
  z: number;
  due: number;
  k: number;
  fell: number;
  rose: boolean;
  from: [number, number, number];
}
/** A ring of its fist: from where, when it left; `fresh` till its reach is measured. */
export interface Round {
  x: number;
  y: number;
  z: number;
  at: number;
  fresh: boolean;
}

export const createTrack = () => {
  let seen: Told | undefined;
  let hits: number | undefined;
  const T = {
    /** It is in its fight; it lies dead since `died`. */
    on: false,
    died: Infinity,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    phase: 0,
    heat: 0,
    /** Its act, the one before, when it started, the seconds it was told to have. */
    act: -1,
    before: -1,
    since: 0,
    long: 0,
    /** Its line as last told and when, how fast it turns, radians a second, and what it still turns by. */
    line: 0,
    told: 0,
    rate: 0,
    arc: 0,
    twin: false,
    /** Where its mark stands. */
    foe: { on: false, x: 0, z: 0 },
    shells: Array.from({ length: SLOTS }, (): Shell => ({
      ...{ on: false, x: 0, y: 0, z: 0, due: 0, k: 0, fell: -Infinity, rose: false },
      from: [0, 0, 0],
    })),
    rings: Array.from({ length: RING.slots }, (): Round => ({
      ...{ x: 0, y: 0, z: 0, at: -Infinity, fresh: false },
    })),
    /** The last hit it took: its PLATE, its bearing, when. */
    hit: { plate: 0, yaw: 0, at: -Infinity, n: 0 },
    /** When its front plates went. */
    torn: Infinity,
    /** Reads `s`, it being `id`, at `now` (s): true the first time it sees it. */
    see(s: Told | undefined, id: number | undefined, now: number): boolean {
      const b = s?.boss;
      const d = b?.dread;
      let it: Told['players'][number] | undefined;
      if (s && d) {
        for (const p of s.players) {
          it = p.id === id ? p : it;
        }
      }
      if (!s || !b || !d || !it) {
        // Dead, it is told no more after a while: what it left burns out.
        if (T.on) {
          [T.on, T.act, T.before, seen, hits] = [false, -1, -1, undefined, undefined];
          for (const m of T.shells) {
            m.on = false;
          }
        }
        return false;
      }
      if (s === seen) {
        return false;
      }
      const first = !T.on;
      seen = s;
      if (first) {
        [T.on, T.died, T.torn] = [true, Infinity, b.phase === PHASE.CORE ? -Infinity : Infinity];
      }
      [T.x, T.y, T.z, T.yaw] = [it.x, it.y, it.z, it.yaw];
      [T.phase, T.heat] = [b.phase, Math.min(HEAT_MAX, d.heat)];
      if (it.down && T.died === Infinity) {
        T.died = now;
      } else if (!it.down) {
        T.died = Infinity;
      }
      const act = it.down || s.over ? ACT.BROKEN : b.act;
      if (act !== T.act) {
        [T.before, T.act, T.since, T.long] = [T.act, act, now, b.t / TICK_HZ];
      }
      [T.line, T.told, T.arc, T.twin] = [d.line, now, d.arc, d.twin];
      T.rate =
        act === ACT.BEAM
          ? (Math.sign(d.arc) * 2 * Math.PI * TICK_HZ) / (d.twin ? BEAM.slow : BEAM.ticks)
          : act === ACT.SPRAY && b.t
            ? (d.arc * TICK_HZ) / b.t
            : 0;
      T.foe.on = false;
      for (const p of s.players) {
        if (p.id === b.foe && !p.down) {
          [T.foe.on, T.foe.x, T.foe.z] = [true, p.x, p.z];
        }
      }
      strikes(b.strikes, now);
      rings(d.rings, now);
      if (d.hit) {
        if (hits !== undefined && d.hit.n !== hits) {
          [T.hit.plate, T.hit.yaw, T.hit.at] = [d.hit.plate, d.hit.yaw, now];
          T.hit.n++;
        }
        hits = d.hit.n;
      } else {
        hits = 0;
      }
      // With the execution's last blow, or the shock of its rise (dread/acts/deed.ts).
      const cut = it.exec === EXEC.VICTIM && !!it.lock && EXEC.TICKS - it.lock >= BLOWS.LAST;
      if (T.phase === PHASE.FORTRESS && !cut) {
        T.torn = Infinity;
      } else if (T.torn === Infinity && (cut || act !== ACT.RISE || b.t <= TICK_HZ / 2)) {
        T.torn = now;
      }
      return true;
    },
    /** The way of its line at `now`, run on since it was told. */
    way: (now: number): number => T.line + T.rate * Math.min(LASER.ahead, now - T.told),
  };

  /** The marks told: each keeps its own; the ones no longer told have struck. */
  const strikes = (
    told: readonly { x: number; y: number; z: number; t: number }[],
    now: number,
  ): void => {
    let k = 0;
    for (const m of T.shells) {
      if (m.on && !told.some(q => q.x === m.x && q.z === m.z)) {
        [m.on, m.fell] = [false, m.due - now < LAST ? now : -Infinity];
      }
    }
    for (const q of told) {
      const due = now + q.t / TICK_HZ;
      let mine: Shell | undefined;
      let free = T.shells[0];
      for (const m of T.shells) {
        if (m.on && m.x === q.x && m.z === q.z) {
          mine = m;
        } else if (!m.on && (free.on || m.fell < free.fell)) {
          free = m;
        }
      }
      if (mine) {
        mine.due += (due - mine.due) * PULL;
      } else {
        [free.on, free.x, free.y, free.z, free.due] = [true, q.x, q.y, q.z, due];
        [free.k, free.fell, free.rose] = [k++, -Infinity, false];
      }
    }
  };
  const rings = (
    told: readonly { x: number; y: number; z: number; t: number }[],
    now: number,
  ): void => {
    for (const q of told) {
      const at = now - q.t / TICK_HZ;
      let mine: Round | undefined;
      let old = T.rings[0];
      for (const r of T.rings) {
        if (r.x === q.x && r.z === q.z && Math.abs(r.at - at) < 0.3) {
          mine = r;
        }
        old = r.at < old.at ? r : old;
      }
      if (mine) {
        mine.at += (at - mine.at) * PULL;
      } else {
        [old.x, old.y, old.z, old.at, old.fresh] = [q.x, q.y, q.z, at, true];
      }
    }
  };
  return T;
};
export type Track = ReturnType<typeof createTrack>;

/** Seconds a mark is told before its missile leaves the rack (LAUNCH: the k-th goes `gap` later, as its mark does). */
export const FLIES = MISSILES.wind / TICK_HZ - LAUNCH.from;

/** How far the time of the mark `m` has run at `now`, 0 as it is told to 1 as it is struck. */
export const ran = (m: Shell, now: number): number => {
  const over = (MISSILES.wind + m.k * MISSILES.gap) / TICK_HZ;
  return Math.min(1, Math.max(0, 1 - (m.due - now) / over));
};
